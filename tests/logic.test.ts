// 기능 로직 테스트. 비교 로직 검증에 쓰는 제품 객체는 테스트 전용 가상 값이며 앱 DB에 들어가지 않는다.
import { describe, expect, it } from 'vitest';
import type { MoaGroup, Product } from '../src/data/types';
import { compareMoa } from '../src/logic/moa';
import { evaluateHarvest, validateHarvestDate } from '../src/logic/harvest';
import { diffDays, addDays } from '../src/logic/dates';
import { matchOcr, searchProducts, extractFromOcr } from '../src/logic/search';
import { findRepeats, countUses } from '../src/logic/records';
import { validateBackup, makeBackup } from '../src/store/backup';
import { josa } from '../src/logic/text';
import type { SprayRecord } from '../src/store/types';
import raw from '../src/data/db.json';
import type { Db } from '../src/data/types';

const db = raw as unknown as Db;

// ---- 테스트 전용 가상 제품 ----
const mk = (id: string, system: Product['system'], domestic: string, intl: string | null, status: Product['mapping']['status'] = 'linked'): Product => ({
  id, registrationNo: id, brandName: id, itemName: '', activeIngredient: '', activeIngredientKey: '', formulation: '', isSingle: true, company: '',
  content: { pct: null, original: '', display: '' }, use: '', system, domesticCode: domestic, siteOfAction: '', moaName: '', toxicityHuman: '', toxicityFish: '',
  registeredDate: null, features: { original: '', sections: [] }, cautions: { original: '', sections: [] }, surveyor: '', source: { sheet: 't', row: 0 }, sourceRows: [],
  mapping: { status, internationalCode: intl, description: null, mapSiteOfAction: null, mapSystem: null, codeSame: null, source: null },
  moaGroupId: system ? `${system}-${domestic}` : null,
});
const groups = new Map<string, MoaGroup>();
const lookup = (id: string | null | undefined) => {
  if (!id) return undefined;
  if (!groups.has(id)) groups.set(id, { id, system: id.split('-')[0] as MoaGroup['system'], domesticCode: id.split('-')[1], internationalCodes: [], names: [], sitesOfAction: [], descriptions: [], area: 'unknown', productIds: [], color: '#000', verification: { status: 'pending' }, mappingComplete: true });
  return groups.get(id);
};

describe('작용기작 비교', () => {
  it('국내 코드가 같으면 같은 그룹(국제 코드가 달라도)', () => {
    expect(compareMoa(mk('a', 'FRAC', '카', 'M09'), mk('b', 'FRAC', '카', 'M04'), lookup).relation).toBe('same');
  });
  it('국내·국제 코드가 모두 다르고 매핑이 확인되면 다른 그룹', () => {
    expect(compareMoa(mk('a', 'FRAC', '카', 'M09'), mk('b', 'FRAC', '다3', 'C3'), lookup).relation).toBe('different');
  });
  it('국제 코드 미확인이면 문자열이 달라도 판단 보류', () => {
    expect(compareMoa(mk('a', 'FRAC', '카', 'M09'), mk('b', 'FRAC', '다3', null, 'missing'), lookup).relation).toBe('check');
  });
  it('국내 코드는 다른데 국제 코드가 같으면 확인 필요', () => {
    expect(compareMoa(mk('a', 'FRAC', '다3', 'C3'), mk('b', 'FRAC', '다4', 'C3'), lookup).relation).toBe('check');
  });
  it('IRAC 같은 주 그룹의 하위 그룹은 확인 필요', () => {
    expect(compareMoa(mk('a', 'IRAC', '4a', '4A'), mk('b', 'IRAC', '4c', '4C'), lookup).relation).toBe('check');
    expect(compareMoa(mk('a', 'IRAC', '4a', '4A'), mk('b', 'IRAC', '28', '28'), lookup).relation).toBe('different');
  });
  it('분류체계가 다르면 비교하지 않음', () => {
    expect(compareMoa(mk('a', 'FRAC', '카', 'M09'), mk('b', 'IRAC', '4a', '4A'), lookup).relation).toBe('check');
  });
  it('공식 대조에서 불일치로 기록된 그룹은 확인 필요', () => {
    lookup('FRAC-나1')!.verification = { status: 'mismatch' };
    expect(compareMoa(mk('a', 'FRAC', '나1', 'B1'), mk('b', 'FRAC', '다3', 'C3'), lookup).relation).toBe('check');
  });
  it('실제 DB: 보양진·부패왕 같음, 보양진·균메카 다름', () => {
    const by = (n: string) => db.products.find((p) => p.brandName === n)!;
    const L = (id: string | null | undefined) => db.moaGroups.find((g) => g.id === id);
    expect(compareMoa(by('보양진'), by('부패왕'), L).relation).toBe('same');
    expect(compareMoa(by('보양진'), by('균메카'), L).relation).toBe('different');
    expect(compareMoa(by('균메카'), by('만데스'), L).relation).toBe('same');
  });
});

describe('수확 예정일', () => {
  const reg = (d: number | null, status: 'parsed' | 'unparsed' = 'parsed') => ({ usageLimit: { original: 'x', preHarvestDays: d, maxApplications: 3, status } });
  it('남은 일수 ≥ 수확 전 일수 → 충족', () => {
    const r = evaluateHarvest(reg(21), '2026-12-28', '2026-12-07');
    expect(r).toMatchObject({ status: 'ok', daysLeft: 21, margin: 0, lastDate: '2026-12-07' });
  });
  it('부족하면 미충족', () => expect(evaluateHarvest(reg(21), '2026-12-20', '2026-12-07')).toMatchObject({ status: 'no', margin: -8 }));
  it('일수 정보가 없으면 추가 확인 필요', () => expect(evaluateHarvest(reg(null, 'unparsed'), '2026-12-20', '2026-12-07').status).toBe('check'));
  it('과거 날짜 오류', () => {
    expect(validateHarvestDate('2026-12-06', '2026-12-07')).toMatch(/이전/);
    expect(validateHarvestDate('2026-12-07', '2026-12-07')).toBeNull();
  });
  it('날짜 계산(월·연 경계)', () => {
    expect(diffDays('2026-12-25', '2027-01-04')).toBe(10);
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });
});

describe('검색·포장지 인식 매칭', () => {
  it('상표명·성분·등록번호 검색', () => {
    expect(searchProducts(db.products, '보양진')[0].product.brandName).toBe('보양진');
    expect(searchProducts(db.products, 'captan')[0].product.brandName).toBe('부패왕');
    expect(searchProducts(db.products, '69-살균-34')[0].product.brandName).toBe('보양진');
  });
  it('OCR 텍스트에서 등록번호·코드 추출', () => {
    expect(extractFromOcr('등록번호 : 69 - 살균 - 34\n살균제 카').regNos).toEqual(['69-살균-34']);
  });
  it('OCR 결과(오인식 포함)로 후보를 찾는다', () => {
    expect(matchOcr(db.products, '살균제 카\n보양진\n디티아논 수화제')[0].product.brandName).toBe('보양진');
    expect(matchOcr(db.products, '모스피린 아세타미프리드 수화제')[0].product.brandName).toBe('모스피란');
  });
  it('관계없는 글자는 후보를 만들지 않는다', () => expect(matchOcr(db.products, '사용 전 표기사항을 잘 읽을 것')).toEqual([]));
});

describe('방제 기록', () => {
  const rec = (id: string, date: string, pid: string, field = '윗밭'): SprayRecord => ({ id, date, crop: '사과', field, target: 't', productId: pid, brandName: pid, registrationNo: null, season: '2026년', memo: '', createdAt: date, updatedAt: date });
  const g = (pid: string) => ({ A: 'G1', B: 'G1', C: 'G2' } as Record<string, string>)[pid];
  it('같은 구역에서 같은 그룹 연속 기록을 찾는다', () => {
    const rs = [rec('1', '2026-05-01', 'A'), rec('2', '2026-05-10', 'B'), rec('3', '2026-05-20', 'A'), rec('4', '2026-05-30', 'C')];
    const m = findRepeats(rs, g);
    expect(m.get('2')?.streak).toBe(2);
    expect(m.get('3')?.streak).toBe(3);
    expect(m.has('4')).toBe(false);
  });
  it('구역이 다르면 연속으로 보지 않는다', () => {
    expect(findRepeats([rec('1', '2026-05-01', 'A', '윗밭'), rec('2', '2026-05-02', 'B', '아랫밭')], g).size).toBe(0);
  });
  it('제품별 시즌 사용 횟수', () => expect(countUses([rec('1', '2026-05-01', 'A'), rec('2', '2026-05-02', 'A')], 'A', '사과', '2026년')).toBe(2));
});

describe('백업', () => {
  it('내보낸 파일을 다시 검증하면 통과', () => {
    const b = makeBackup({ schemaVersion: 1, inventory: [{ id: 'i1', productId: 'p', brandName: 'x', registrationNo: null, memo: '', addedAt: 'now' }], records: [], prefs: {} as never });
    const v = validateBackup(JSON.parse(JSON.stringify(b)));
    expect(v.ok && v.inventory.length).toBe(1);
  });
  it('다른 형식은 거부', () => {
    expect(validateBackup({ app: 'other' }).ok).toBe(false);
    expect(validateBackup({ app: 'farm-moa', schemaVersion: 2, inventory: [], records: [] }).ok).toBe(false);
  });
  it('형식이 틀린 항목은 제외 개수로 알린다', () => {
    const v = validateBackup({ app: 'farm-moa', schemaVersion: 1, inventory: [{ id: 1 }], records: [{ id: 'r', date: '2026/1/1', productId: 'p', crop: 'c', brandName: 'b' }] });
    expect(v.ok && v.skipped).toBe(2);
  });
});

describe('조사', () => {
  it('받침에 맞춘다', () => {
    expect(josa('균메카', '은/는')).toBe('균메카는');
    expect(josa('보양진', '을/를')).toBe('보양진을');
    expect(josa('만데스', '과/와')).toBe('만데스와');
    expect(josa('보양진', '으로/로')).toBe('보양진으로');
    expect(josa('ABC', '은/는')).toBe('ABC은(는)');
  });
});

describe('화면 문구 지침', () => {
  it('수확 일수 결과 표현', async () => {
    const { harvestLabel } = await import('../src/logic/harvest');
    expect(Object.values(harvestLabel)).toEqual(['수확 전 사용일수 조건 충족', '수확 전 사용일수 조건 미충족', '추가 확인 필요']);
  });
  it('금지 표현을 화면 코드에 쓰지 않는다', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const files: string[] = [];
    const walk = (d: string) => readdirSync(d, { withFileTypes: true }).forEach((e) => (e.isDirectory() ? walk(join(d, e.name)) : /\.(tsx?|css)$/.test(e.name) && files.push(join(d, e.name))));
    walk('src');
    const banned = ['지금 사용 가능한 농약', '안전한 농약', '추천 농약', '반드시 효과가 있는', '저항성이 없는'];
    const hits = files.flatMap((f) => banned.filter((b) => readFileSync(f, 'utf8').includes(b)).map((b) => `${f}: ${b}`));
    expect(hits).toEqual([]);
  });
});

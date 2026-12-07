// 데이터 테스트: 원본 Excel을 독립적으로 다시 읽어 변환 결과(db.json)와 대조한다.
import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import raw from '../src/data/db.json';
import type { Db } from '../src/data/types';
// @ts-expect-error JS 모듈
import { parseDilution, parseUsageLimit, splitNumbered } from '../scripts/parsers.mjs';

const db = raw as unknown as Db;
const SRC = join(__dirname, '../data/source');
const file = join(SRC, readdirSync(SRC).find((f) => f.endsWith('.xlsx'))!);

async function excelRows() {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(file);
  const ws = wb.worksheets[0];
  let hdrRow = 0; const col: Record<string, number> = {};
  ws.eachRow((row, r) => { if (!hdrRow) row.eachCell((c) => { if (c.value === '상표명') hdrRow = r; }); });
  ws.getRow(hdrRow).eachCell((c, i) => { col[String(c.value)] = i; });
  const rows: { r: number; brand: string; regNo: string; usage: string; crop: string; target: string }[] = [];
  for (let r = hdrRow + 1; r <= ws.rowCount; r++) {
    const g = (h: string) => String(ws.getRow(r).getCell(col[h]).value ?? '').trim();
    if (g('상표명')) rows.push({ r, brand: g('상표명'), regNo: g('등록번호'), usage: g('사용시기(~까지)'), crop: g('작물명'), target: g('방제대상') });
  }
  return rows;
}

describe('Excel ↔ db.json', () => {
  it('상표명이 있는 Excel 행수와 등록정보 행수가 같다', async () => {
    const rows = await excelRows();
    expect(db.registrations.length).toBe(rows.length);
    expect(db.meta.rowStats.dataRows).toBe(rows.length);
  });
  it('모든 Excel 행이 원본 행 번호로 추적된다', async () => {
    const rows = await excelRows();
    for (const x of rows) {
      const reg = db.registrations.find((g) => g.source.row === x.r)!;
      expect(reg, `${x.r}행`).toBeTruthy();
      expect(reg.crop).toBe(x.crop);
      expect(reg.target).toBe(x.target);
      expect(reg.usageLimit.original).toBe(x.usage);
      expect(db.products.find((p) => p.id === reg.productId)!.brandName).toBe(x.brand);
    }
  });
  it('제품 ID·등록정보 ID가 중복되지 않는다', () => {
    expect(new Set(db.products.map((p) => p.id)).size).toBe(db.products.length);
    expect(new Set(db.registrations.map((r) => r.id)).size).toBe(db.registrations.length);
  });
  it('등록번호 충돌 오류가 없다', () => {
    expect(db.issues.filter((i) => i.code === 'REGNO_CONFLICT' || i.code === 'REG_DUPLICATE')).toEqual([]);
  });
  it('등록정보의 제품 연결이 모두 유효하다', () => {
    for (const r of db.registrations) expect(db.products.some((p) => p.id === r.productId)).toBe(true);
  });
  it('코드 매핑은 상표명+유효성분+국내코드가 모두 맞을 때만 연결된다', () => {
    for (const p of db.products.filter((x) => x.mapping.status === 'linked')) {
      expect(p.mapping.internationalCode).toBeTruthy();
    }
    expect(db.products.find((p) => p.brandName === '보양진')!.mapping.internationalCode).toBe('M09');
    expect(db.products.find((p) => p.brandName === '모스피란')!.mapping.internationalCode).toBe('4A');
  });
  it('그룹의 제품 목록과 제품의 그룹이 일치한다', () => {
    for (const g of db.moaGroups) for (const id of g.productIds) expect(db.products.find((p) => p.id === id)!.moaGroupId).toBe(g.id);
  });
  it('AI·스크립트가 공식 검증 완료를 임의로 부여하지 않는다(verification.json 기본값)', () => {
    expect(db.moaGroups.every((g) => g.verification.status === 'pending')).toBe(true);
  });
});

describe('원문 해석', () => {
  it('수확 전 사용일수·최대 횟수 분리', () => {
    expect(parseUsageLimit('수확 21일 전, 5회')).toMatchObject({ preHarvestDays: 21, maxApplications: 5, status: 'parsed' });
    expect(parseUsageLimit('수확14일전 3회 이내')).toMatchObject({ preHarvestDays: 14, maxApplications: 3, status: 'parsed' });
    expect(parseUsageLimit('정식 전')).toMatchObject({ preHarvestDays: null, status: 'unparsed' });
    expect(parseUsageLimit('발생초, 3회')).toMatchObject({ preHarvestDays: null, maxApplications: 3, status: 'partial' });
    expect(parseUsageLimit('')).toMatchObject({ status: 'missing' });
  });
  it('희석배수', () => {
    expect(parseDilution('1000배').factor).toBe(1000);
    expect(parseDilution('1,000배').factor).toBe(1000);
    expect(parseDilution('원액').factor).toBeNull();
  });
  it('특징·주의사항 번호 분리와 원문 보존', () => {
    const t = splitNumbered('【특 징】1.이 농약은 A입니다.2. 이 농약은 B 0.5% 입니다.');
    expect(t.original).toContain('【특 징】');
    expect(t.sections[0].heading).toBe('특 징');
    expect(t.sections[0].items).toEqual(['이 농약은 A입니다.', '이 농약은 B 0.5% 입니다.']);
    expect(splitNumbered('없음').sections).toEqual([]);
  });
  it('변환된 모든 등록정보 사용시기가 해석되었다(현재 DB)', () => {
    expect(db.registrations.every((r) => r.usageLimit.status === 'parsed')).toBe(true);
  });
});

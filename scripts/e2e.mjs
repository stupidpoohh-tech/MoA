#!/usr/bin/env node
/**
 * 브라우저 기능·반응형 점검 (Playwright)
 *   1) npm run build && npx vite preview --port 4173
 *   2) node scripts/e2e.mjs            (BASE_URL 로 주소 변경 가능)
 * 결과: reports/e2e-results.md, docs/screenshots/*.png
 */
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const SHOTS = join(ROOT, 'docs/screenshots/flow');
const TMP = join(ROOT, 'screenshots/tmp');
mkdirSync(SHOTS, { recursive: true });
mkdirSync(TMP, { recursive: true });

const results = [];
const errors = [];
async function step(name, fn) {
  try { await fn(); results.push({ name, ok: true }); console.log('✓', name); }
  catch (e) { results.push({ name, ok: false, err: String(e.message || e).split('\n')[0] }); console.log('✗', name, e.message); }
}
const assert = (c, m) => { if (!c) throw new Error(m); };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => errors.push(e.message));
const go = (hash) => page.goto(`${BASE}#${hash}`, { waitUntil: 'networkidle' });
const text = () => page.evaluate(() => document.body.innerText);
const shot = async (name) => { await page.addStyleTag({ content: '.toast{display:none!important}' }); return page.screenshot({ path: join(SHOTS, `${name}.png`), fullPage: false }); };

// 시험용 라벨 이미지(실제 포장지가 아닌 글자 이미지)
await page.setContent('<div id="l" style="width:600px;padding:30px;background:#fff;font-family:sans-serif"><div style="font-size:30px;color:#c00">살균제 카</div><div style="font-size:80px;font-weight:900">보양진</div><div style="font-size:34px">디티아논 수화제</div><div style="font-size:26px">등록번호 69-살균-34</div></div>');
const label = join(TMP, 'label.png');
await (await page.$('#l')).screenshot({ path: label });

await go('/');
await page.evaluate(() => localStorage.clear());
await go('/');
await shot('01-home');

await step('시나리오 A: 작물 → 병해충 → 상세 → 내 농약 추가', async () => {
  await page.getByRole('link', { name: /내 작물에 맞는 약 찾기/ }).click();
  await page.getByRole('button', { name: /사과/ }).first().click();
  await page.getByRole('button', { name: /겹무늬썩음병/ }).click();
  await shot('02-find');
  await page.getByRole('button', { name: '농약 2개 확인하기' }).click();
  await page.waitForSelector('text=현재 DB 등록 약제');
  assert((await text()).includes('현재 DB 등록 약제 2개'), '결과 수 표시');
  await shot('03-results');
  await page.getByRole('link', { name: '보양진 상세정보' }).click();
  await page.waitForSelector('text=사용 제한 및 주의사항');
  await shot('04-detail');
  await page.getByRole('button', { name: '창고에 저장' }).click();
  await page.waitForSelector('text=창고에 있음');
  await go('/inventory');
  assert((await text()).includes('보양진'), '창고에 보양진');
});

await step('뒤로 가기 시 검색 조건 유지', async () => {
  await go('/results?crop=사과&target=겹무늬썩음병&mine=1&view=map');
  await page.getByRole('link', { name: '보양진' }).first().click();
  await page.waitForSelector('text=사용 제한 및 주의사항');
  await page.goBack();
  await page.waitForTimeout(300);
  const u = decodeURIComponent(page.url());
  assert(u.includes('mine=1') && u.includes('view=map') && u.includes('겹무늬썩음병'), `URL ${u}`);
});

await step('시나리오 D: 내 농약 창고 → 상세 → 방제 기록 추가', async () => {
  await go('/inventory');
  await shot('05-inventory');
  await page.getByRole('link', { name: '방제 기록' }).first().click();
  await page.fill('input[type=date]', '2026-05-10');
  await page.fill('input[list=fields]', '윗밭');
  await page.getByRole('button', { name: '기록 저장' }).click();
  await page.waitForURL(/#\/records\?/);
  assert((await text()).includes('보양진'), '기록 표시');
});

await step('시나리오 B: 반복 기록 안내 → 다른 농약 찾기 → 수확 예정일 필터', async () => {
  await go('/records/new?pid=reg%3A73-살균-18&crop=사과&target=겹무늬썩음병&date=2026-05-20');
  await page.fill('input[list=fields]', '윗밭');
  await page.getByRole('button', { name: '기록 저장' }).click();
  await page.waitForURL(/#\/records\?/);
  await page.waitForSelector('text=같은 계열 연속 2회째 >> visible=true');
  await shot('06-records');
  await page.getByRole('link', { name: '다른 약 찾기' }).first().click();
  await page.waitForSelector('text=지난번에 쓴 농약');
  const t = await text();
  assert(t.includes('부패왕') && t.includes('지난번과 같은 작용기작'), '지난 약·같은 그룹 표시');
  assert(t.includes('현재 DB에서는 다른 그룹의 약제를 찾지 못했습니다.') && t.includes('공식 등록정보에서 추가로 확인할 수 있습니다.') && (t.match(/찾지 못했습니다/g) || []).length === 1, '빈 상태 안내');
  assert(t.includes('DB 기재 코드 기준 · 공식 자료 대조 전'), '판단 근거 표시');
  await shot('07-alternatives');
  await page.goto(page.url() + '&harvest=2099-01-01');
  await page.waitForTimeout(200);
  assert((await text()).includes('수확 전 사용일수 조건 충족'), '수확 필터 결과');
});

await step('시나리오 C: 포장지 촬영(사진 업로드) → 인식 → 확인 → 비교', async () => {
  await go('/scan');
  const inputs = await page.$$('input[type=file]');
  await inputs[1].setInputFiles(label);
  await page.waitForFunction(() => /찾으시는 농약이 맞나요|일치하는 농약을|글자를 읽지 못/.test(document.body.innerText), null, { timeout: 150000 });
  assert((await text()).includes('찾으시는 농약이 맞나요'), 'OCR 후보');
  assert((await page.locator('.found .nm').innerText()).includes('보양진'), '첫 후보가 보양진');
  await page.getByRole('button', { name: '네, 이 농약입니다' }).first().click();
  await shot('08-scan');
  await page.getByRole('link', { name: '비교하기' }).click();
  await page.waitForSelector('text=두 번째 농약');
  await page.getByRole('tab', { name: /이름/ }).click();
  await page.locator('.sheet .target-item', { hasText: '부패왕' }).click();
  await page.waitForSelector('text=핵심 비교');
  assert((await page.locator('.fold').count()) === 4, '비교 항목 4개 묶음');
});

await step('OCR 실패 시 직접 입력 검색', async () => {
  await go('/scan');
  await page.getByRole('button', { name: '직접 이름 입력하기' }).click();
  await page.fill('input[aria-label="포장지 글자"]', '모스피란');
  await page.getByRole('button', { name: '찾기', exact: true }).click();
  await page.waitForSelector('text=찾으시는 농약이 맞나요?');
  assert((await page.locator('.found .nm').innerText()).includes('모스피란'), '직접 입력 후보');
});

await step('농약 비교: 같은/다른 작용기작 요약', async () => {
  await go('/compare?a=reg%3A69-살균-34&b=reg%3A73-살균-18');
  assert((await text()).includes('두 농약은 작용기작 그룹이 같습니다'), '같음');
  await go('/compare?a=reg%3A69-살균-34&b=reg%3A76-살균-28');
  assert((await text()).includes('두 농약의 작용기작 그룹이 다릅니다'), '다름');
  await shot('09-compare');
});

await step('시나리오 E: 작용기작별 보기 → 그룹 상세 → 약제 선택', async () => {
  await go('/results?crop=사과&target=점무늬낙엽병&view=map');
  await page.locator('.moa-zone-head').first().click();
  await shot('10-moa-map');
  await page.getByRole('link', { name: /작용기작 자세히 보기/ }).click();
  await page.waitForSelector('text=쉽게 말하면');
  await shot('11-moa-group');
  await page.getByRole('link', { name: '균메카 상세정보' }).click();
  await page.waitForSelector('text=사용 제한 및 주의사항');
});

await step('수확 예정일: 과거 날짜 오류', async () => {
  await go('/harvest?crop=사과&target=점무늬낙엽병');
  await page.fill('input[type=date]', '2020-01-01');
  await page.waitForSelector('text=오늘보다 이전');
});

await step('저장 유지: 새로고침·브라우저 재시작', async () => {
  await page.reload({ waitUntil: 'networkidle' });
  await go('/inventory');
  assert((await text()).includes('보양진'), '새로고침 후');
  const state = await ctx.storageState();
  const ctx2 = await browser.newContext({ storageState: state });
  const p2 = await ctx2.newPage();
  await p2.goto(`${BASE}#/records?date=2026-05-20&m=2026-05`, { waitUntil: 'networkidle' });
  assert((await p2.evaluate(() => document.body.innerText)).includes('부패왕'), '재시작 후 기록');
  await ctx2.close();
});

await step('백업 내보내기 → 초기화 → 가져오기(덮어쓰기 없이 병합)', async () => {
  await go('/more');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '파일로 내보내기' }).click()]);
  const f = join(TMP, 'backup.json');
  await dl.saveAs(f);
  const json = JSON.parse(readFileSync(f, 'utf8'));
  assert(json.records.length === 2, '백업 기록 2건');
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('input[type=file]').setInputFiles(f);
  await page.getByRole('button', { name: '가져오기', exact: true }).click();
  await page.waitForTimeout(200);
  assert((await text()).includes('방제 기록 2건'), '가져온 뒤 2건');
  await page.locator('input[type=file]').setInputFiles(f);
  await page.getByRole('button', { name: '가져오기', exact: true }).click();
  await page.waitForTimeout(200);
  assert((await text()).includes('방제 기록 2건'), '중복 가져오기 시에도 2건');
});

await step('창고 삭제', async () => {
  await go('/inventory');
  await page.getByRole('button', { name: '보양진 더보기' }).click();
  await page.getByRole('button', { name: '창고에서 빼기' }).click();
  await page.getByRole('button', { name: '빼기', exact: true }).click();
  assert((await text()).includes('아직 넣어 둔 농약이 없습니다'), '빈 상태');
});

// ---------- 반응형 ----------
const WIDTHS = [360, 390, 430, 768, 1440];
const ROUTES = ['/', '/find?crop=사과', '/results?crop=사과&target=겹무늬썩음병', '/product/reg%3A76-살균-28?crop=사과&target=점무늬낙엽병', '/compare?a=reg%3A69-살균-34&b=reg%3A76-살균-28', '/alternatives?crop=사과&target=겹무늬썩음병&prev=reg%3A69-살균-34', '/records?date=2026-05-20&m=2026-05', '/moa', '/inventory', '/verify'];
const responsive = [];
for (const w of WIDTHS) {
  const c = await browser.newContext({ viewport: { width: w, height: w > 1000 ? 900 : 844 }, storageState: await ctx.storageState() });
  const p = await c.newPage();
  for (const r of ROUTES) {
    await p.goto(`${BASE}#${r}`, { waitUntil: 'networkidle' });
    const m = await p.evaluate(() => {
      const sw = document.documentElement.scrollWidth;
      const nav = document.querySelector('.bottom-nav')?.getBoundingClientRect();
      // 글자가 잘리는 요소(ellipsis 제외) 확인
      const clipped = [...document.querySelectorAll('button, a, .tag, .chip')].filter((e) => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== 'auto').length;
      return { sw, navOk: !!nav, clipped };
    });
    responsive.push({ w, r, ...m, ok: m.sw <= w && m.clipped === 0 });
  }
  await c.close();
}
results.push({ name: `반응형 ${WIDTHS.join('/')}px × ${ROUTES.length}개 화면: 가로 스크롤·글자 잘림 없음`, ok: responsive.every((x) => x.ok), err: responsive.filter((x) => !x.ok).map((x) => `${x.w}px ${x.r} sw=${x.sw} clipped=${x.clipped}`).join('; ') });

// ---------- 필수 화면 캡처(5개 크기) + 첫 화면 발견성 ----------
const SIZES = [[360, 800], [390, 844], [430, 932], [768, 1024], [1440, 900]];
const iso = (d) => new Date(Date.now() + d * 864e5 + 9 * 36e5).toISOString().slice(0, 10);
const now = new Date().toISOString();
const rec = (id, date, pid, brand) => ({ id, date, crop: '사과', field: '윗밭', target: '겹무늬썩음병', productId: pid, brandName: brand, registrationNo: null, season: `${date.slice(0, 4)}년`, memo: '', createdAt: now, updatedAt: now });
const demo = {
  schemaVersion: 1,
  inventory: [
    { id: 'i1', productId: 'reg:69-살균-34', brandName: '보양진', registrationNo: '69-살균-34', memo: '', addedAt: now },
    { id: 'i2', productId: 'reg:76-살균-28', brandName: '균메카', registrationNo: '76-살균-28', memo: '반 병 남음', addedAt: now },
  ],
  records: [rec('r1', iso(-17), 'reg:69-살균-34', '보양진'), rec('r2', iso(-6), 'reg:73-살균-18', '부패왕')],
  prefs: { lastCrop: '사과', lastTarget: '겹무늬썩음병', harvestDate: null, recentQueries: [], fields: ['윗밭'], seenIntro: true },
};
const P = 'reg%3A69-살균-34';
const SCREENS = [
  ['01-home-new', '/', false],
  ['02-home-records', '/', true],
  ['03-find', '/find?crop=사과&target=겹무늬썩음병', true],
  ['04-results', '/results?crop=사과&target=겹무늬썩음병', true],
  ['05-detail', `/product/${P}?crop=사과&target=겹무늬썩음병`, true],
  ['06-alternatives', `/alternatives?crop=사과&target=겹무늬썩음병&prev=${P}`, true],
  ['07-compare', `/compare?a=${P}&b=reg%3A76-살균-28`, true],
  ['08-scan', '/scan', true],
  ['09-harvest', `/harvest?crop=사과&target=겹무늬썩음병&harvest=${iso(25)}`, true],
  ['10-inventory', '/inventory', true],
  ['11-records-list', '/records', true],
  ['12-records-calendar', `/records?v=cal&date=${iso(-6)}`, true],
  ['13-moa-map', '/moa?crop=사과&target=점무늬낙엽병', true],
  ['14-moa-group', '/moa/FRAC-%EC%B9%B4?crop=사과&target=겹무늬썩음병', true],
];
const AFTER = join(ROOT, 'docs/screenshots/after');
const disc = [];
const inView = (sel, vh) => page2 => page2.evaluate(([s, h]) => {
  const nav = document.querySelector('.bottom-nav');
  const navTop = window.innerWidth >= 960 || !nav || nav.getBoundingClientRect().height === 0 ? h : nav.getBoundingClientRect().top;
  // 의도적으로 숨긴 요소(예: 데스크톱의 홈 버튼)는 제외하고, 보이는 요소가 모두 첫 화면 안에 있어야 한다
  return [...document.querySelectorAll(s)].filter((e) => e.getBoundingClientRect().width > 0).map((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= navTop + 0.5; });
}, [sel, vh]);
for (const [w, h] of SIZES) {
  const dir = join(AFTER, `${w}x${h}`);
  mkdirSync(dir, { recursive: true });
  for (const withData of [false, true]) {
    const c = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(`${w}px ${e.message}`));
    await p.goto(`${BASE}#/`, { waitUntil: 'networkidle' });
    await p.evaluate((d) => { localStorage.clear(); if (d) localStorage.setItem('farmmoa:v1', JSON.stringify(d)); }, withData ? demo : null);
    for (const [name, route, data] of SCREENS) {
      if (data !== withData) continue;
      await p.goto(`${BASE}#${route}`, { waitUntil: 'networkidle' });
      await p.reload({ waitUntil: 'networkidle' });
      if (name === '13-moa-map') await p.locator('.moa-zone-head').first().click();
      await p.waitForTimeout(150);
      await p.screenshot({ path: join(dir, `${name}.png`) });
      if (w === 390) { mkdirSync(join(AFTER, 'full-390'), { recursive: true }); await p.screenshot({ path: join(AFTER, 'full-390', `${name}.png`), fullPage: true }); }
      // 첫 화면 발견성
      const checks = {
        '01-home-new': ['.search-input input', '.hero-card', '.tile'],
        '04-results': ['.cond-btn', '.toolbar .seg', w < 1200 ? '.filter-btn' : 'aside .filter-group'],
        '03-find': ['.bottom-actions .btn'],
        '05-detail': ['.bottom-actions .btn', '.core-kv .kv'],
        '08-scan': ['.scan-stage', '.btn-primary'],
        '10-inventory': ['.stats', '.seg'],
        '11-records-list': ['.filter-btn', '.topbar .btn'],
      }[name];
      if (checks) for (const sel of checks) {
        const vis = await inView(sel, h)(p);
        disc.push({ w, h, name, sel, ok: vis.length > 0 && vis.every(Boolean), n: vis.length });
      }
    }
    await c.close();
  }
}
results.push({ name: `필수 화면 ${SCREENS.length}개 × ${SIZES.length}개 크기 캡처`, ok: true, err: 'docs/screenshots/after/' });
results.push({ name: '첫 화면 발견성: 홈(검색·핵심 2·보조 2), 결과(조건·보기·필터), 찾기 CTA, 상세 하단 버튼, 촬영, 창고, 기록', ok: disc.every((d) => d.ok), err: disc.filter((d) => !d.ok).map((d) => `${d.w}x${d.h} ${d.name} ${d.sel}`).join('; ') });
results.push({ name: '페이지 스크립트 오류 없음', ok: errors.length === 0, err: errors.join('; ') });
await browser.close();

const md = [
  '# 팜모아 브라우저 기능 점검 결과',
  '',
  `> \`node scripts/e2e.mjs\` 실행 결과 (${new Date().toISOString().slice(0, 10)}, Chromium, 기준 화면 390×844)`,
  '',
  '| 점검 항목 | 결과 | 비고 |',
  '|---|---|---|',
  ...results.map((r) => `| ${r.name} | ${r.ok ? '통과' : '**실패**'} | ${r.err ?? ''} |`),
  '',
  '## 반응형 세부',
  '',
  '| 너비 | 화면 | 문서 너비 | 잘린 요소 | 결과 |',
  '|---|---|---|---|---|',
  ...responsive.map((x) => `| ${x.w} | \`${decodeURIComponent(x.r)}\` | ${x.sw} | ${x.clipped} | ${x.ok ? '통과' : '실패'} |`),
  '',
  '## 첫 화면 발견성 세부',
  '',
  '| 크기 | 화면 | 요소 | 개수 | 첫 화면 안(하단 메뉴와 겹치지 않음) |',
  '|---|---|---|---|---|',
  ...disc.map((d) => `| ${d.w}×${d.h} | ${d.name} | \`${d.sel}\` | ${d.n} | ${d.ok ? '예' : '**아니오**'} |`),
  '',
  '포장지 인식 점검에는 상표명·품목명·등록번호를 글자로 렌더링한 시험용 이미지를 사용했습니다(실제 포장지 사진 아님).',
  '',
];
mkdirSync(join(ROOT, 'reports'), { recursive: true });
writeFileSync(join(ROOT, 'reports/e2e-results.md'), md.join('\n'));
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} 통과 → reports/e2e-results.md`);
process.exitCode = failed ? 1 : 0;

#!/usr/bin/env node
/**
 * 팜모아 DB 변환기
 * data/source/*.xlsx (원본, 변경하지 않음) → src/data/db.json (정규화) + reports/data-validation.*
 *
 * 원칙
 *  - 원본에 없는 값을 만들지 않는다. 해석할 수 없는 값은 원문을 보존하고 status를 'unparsed'로 둔다.
 *  - 모든 가공 레코드는 원본 시트·행 번호(source)를 가진다.
 *  - 두 시트 연결은 상표명 + 유효성분 + 국내 코드가 모두 일치할 때만 'linked'로 둔다.
 *
 * 옵션: --inline-media  이미지 파일을 data URL로 db.json에 내장(제출용 단일 HTML 빌드)
 */
import ExcelJS from 'exceljs';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC_DIR = join(ROOT, 'data/source');
const INLINE = process.argv.includes('--inline-media');

const sourceFile = process.env.FARM_MOA_XLSX
  ? resolve(process.env.FARM_MOA_XLSX)
  : join(SRC_DIR, readdirSync(SRC_DIR).find((f) => f.endsWith('.xlsx')));

const areasRef = JSON.parse(readFileSync(join(ROOT, 'data/reference/moa-areas.json'), 'utf8'));
const mediaRef = JSON.parse(readFileSync(join(ROOT, 'data/media.json'), 'utf8'));
const verification = JSON.parse(readFileSync(join(ROOT, 'data/verification.json'), 'utf8'));

const issues = [];
const issue = (level, code, message, source) => issues.push({ level, code, message, ...(source ? { source } : {}) });

// ---------- 정규화 유틸 ----------
const str = (v) => {
  if (v === null || v === undefined) return '';
  if (typeof v === 'object' && v.richText) return v.richText.map((t) => t.text).join('').trim();
  if (typeof v === 'object' && 'result' in v) return str(v.result);
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v).replace(/ /g, ' ').trim();
};
const isBlank = (v) => { const s = str(v); return s === '' || s === '-'; };
const key = (s) => str(s).toLowerCase().replace(/[\s·・\-_()（）]/g, '');
const romanMap = { I: 'Ⅰ', II: 'Ⅱ', III: 'Ⅲ', IV: 'Ⅳ' };
const normRoman = (s) => str(s).replace(/\b(IV|III|II|I)(?=급)/g, (m) => romanMap[m]);
const normCode = (s) => str(s).replace(/\s+/g, '');
import { parseUsageLimit, parseDilution, splitNumbered } from './parsers.mjs';

/** 유효성분함량: 엑셀 백분율 서식(0.75) → 75 */
function parseContent(cell) {
  const v = cell?.value;
  if (typeof v === 'number') {
    const pct = /%/.test(cell.numFmt || '') || v <= 1 ? Math.round(v * 10000) / 100 : v;
    return { pct, original: String(v), display: `${pct}%` };
  }
  const s = str(v);
  const m = s.match(/([\d.]+)\s*%/);
  return { pct: m ? Number(m[1]) : null, original: s, display: s || '' };
}
const systemFromUse = (use) => ({ 살균: 'FRAC', 살충: 'IRAC', 제초: 'HRAC' })[use] || null;
const targetTypeFromUse = (use) => ({ 살균: '병해', 살충: '해충', 제초: '잡초' })[use] || '미분류';

function areaFor(system, code) {
  if (!code) return 'unknown';
  if (system === 'FRAC') return areasRef.frac[code.replace(/[0-9]+$/, '')] || 'unknown';
  if (system === 'IRAC') return areasRef.irac[(code.match(/^\d+/) || [''])[0]] || 'unknown';
  if (system === 'HRAC') return areasRef.hrac[code] || 'unknown';
  return 'unknown';
}

// ---------- 시트 읽기 ----------
function findHeader(ws, mustHave) {
  for (let r = 1; r <= Math.min(ws.rowCount, 15); r++) {
    const vals = [];
    ws.getRow(r).eachCell({ includeEmpty: true }, (c, col) => { vals[col] = str(c.value); });
    if (mustHave.every((h) => vals.includes(h))) {
      const map = {};
      vals.forEach((v, col) => { if (v) map[v] = col; });
      return { row: r, map };
    }
  }
  return null;
}

const wb = new ExcelJS.Workbook();
await wb.xlsx.readFile(sourceFile);
const sheetNames = wb.worksheets.map((w) => w.name);
const infoSheet = wb.worksheets.find((w) => findHeader(w, ['상표명', '작물명', '방제대상']));
const mapSheet = wb.worksheets.find((w) => findHeader(w, ['상표명', '국내 코드']));
if (!infoSheet) throw new Error('농약정보 시트(상표명·작물명·방제대상 헤더)를 찾지 못했습니다.');

const EXPECTED_INFO = ['조사자', '작물명', '방제대상', '상표명', '품목명', '유효성분', '제형', '단제 여부', '국내 작용그룹 코드', '작용점', '작용기작', '사용적기 및 방법', '사용시기(~까지)', '약제 특징', '주의사항', '회사', '유효성분함량', '용도', '물 20L당 사용약량(g/ml)', '희석배수', '인축독성', '어독성', '등록번호', '등록일', '사용량'];
const EXPECTED_MAP = ['조사자', '상표명', '유효성분', '분류(FRAC/IRAC)', '국내 코드', '국제 코드(2026)', '코드 동일 여부', '작용기작 설명', '작용점'];

const infoHdr = findHeader(infoSheet, ['상표명', '작물명', '방제대상']);
for (const h of EXPECTED_INFO) if (!(h in infoHdr.map)) issue('warn', 'HEADER_MISSING', `농약정보 시트에 '${h}' 열이 없습니다.`);
for (const h of Object.keys(infoHdr.map)) if (!EXPECTED_INFO.includes(h)) issue('info', 'HEADER_EXTRA', `농약정보 시트에 예상 외 열 '${h}'이 있습니다.`);

const cellOf = (ws, r, hdr, name) => (hdr.map[name] ? ws.getRow(r).getCell(hdr.map[name]) : null);
const valOf = (ws, r, hdr, name) => str(cellOf(ws, r, hdr, name)?.value);

// ---------- 농약정보 → products / registrations ----------
const products = new Map();
const registrations = [];
const rowStats = { totalRowsAfterHeader: 0, emptyRows: 0, placeholderRows: 0, dataRows: 0, incompleteRows: 0, excludedRows: [] };

for (let r = infoHdr.row + 1; r <= infoSheet.rowCount; r++) {
  rowStats.totalRowsAfterHeader++;
  const row = infoSheet.getRow(r);
  const raw = {};
  for (const [h, col] of Object.entries(infoHdr.map)) raw[h] = row.getCell(col).value;
  const nonBlank = Object.entries(raw).filter(([, v]) => !isBlank(v));
  const hasDash = Object.values(raw).some((v) => str(v) === '-');
  if (nonBlank.length === 0) { hasDash ? rowStats.placeholderRows++ : rowStats.emptyRows++; continue; }

  const src = { sheet: infoSheet.name, row: r };
  const brand = valOf(infoSheet, r, infoHdr, '상표명');
  if (!brand) {
    rowStats.incompleteRows++;
    rowStats.excludedRows.push({ row: r, reason: '상표명이 비어 있어 제품을 식별할 수 없음', filled: nonBlank.map(([h]) => h) });
    issue('warn', 'ROW_INCOMPLETE', `${r}행: 상표명이 없어 제외했습니다(입력된 열: ${nonBlank.map(([h]) => h).join(', ')}).`, src);
    continue;
  }
  rowStats.dataRows++;

  const regNo = valOf(infoSheet, r, infoHdr, '등록번호');
  const active = valOf(infoSheet, r, infoHdr, '유효성분');
  const domesticCode = normCode(valOf(infoSheet, r, infoHdr, '국내 작용그룹 코드'));
  const use = valOf(infoSheet, r, infoHdr, '용도');
  const single = valOf(infoSheet, r, infoHdr, '단제 여부');
  const system = systemFromUse(use);

  const required = ['작물명', '방제대상', '품목명', '유효성분', '국내 작용그룹 코드', '사용시기(~까지)', '등록번호', '용도'];
  for (const h of required) if (!valOf(infoSheet, r, infoHdr, h)) issue('warn', 'VALUE_MISSING', `${r}행 '${brand}': '${h}' 값이 비어 있습니다.`, src);
  if (single !== 'O') issue('warn', 'NOT_SINGLE', `${r}행 '${brand}': 단제 여부가 'O'가 아닙니다(${single || '빈칸'}). 과제 기준상 혼합제는 제외 대상입니다.`, src);
  if (!system) issue('warn', 'USE_UNKNOWN', `${r}행 '${brand}': 용도 '${use}'로 분류체계(FRAC/IRAC/HRAC)를 정할 수 없습니다.`, src);

  const productId = regNo ? `reg:${regNo}` : `row:${infoSheet.name}:${r}`;
  if (!regNo) issue('warn', 'NO_REGNO', `${r}행 '${brand}': 등록번호가 없어 행 기반 임시 ID를 사용합니다.`, src);

  const regDateCell = cellOf(infoSheet, r, infoHdr, '등록일')?.value;
  const registeredDate = regDateCell instanceof Date ? regDateCell.toISOString().slice(0, 10) : str(regDateCell) || null;
  const content = parseContent(cellOf(infoSheet, r, infoHdr, '유효성분함량'));

  const productFields = {
    id: productId,
    registrationNo: regNo || null,
    brandName: brand,
    itemName: valOf(infoSheet, r, infoHdr, '품목명'),
    activeIngredient: active,
    activeIngredientKey: key(active),
    formulation: valOf(infoSheet, r, infoHdr, '제형'),
    isSingle: single === 'O',
    company: valOf(infoSheet, r, infoHdr, '회사'),
    content,
    use,
    system,
    domesticCode,
    siteOfAction: valOf(infoSheet, r, infoHdr, '작용점'),
    moaName: valOf(infoSheet, r, infoHdr, '작용기작'),
    toxicityHuman: normRoman(valOf(infoSheet, r, infoHdr, '인축독성')),
    toxicityFish: normRoman(valOf(infoSheet, r, infoHdr, '어독성')),
    registeredDate,
    features: splitNumbered(cellOf(infoSheet, r, infoHdr, '약제 특징')?.value),
    cautions: splitNumbered(cellOf(infoSheet, r, infoHdr, '주의사항')?.value),
    surveyor: valOf(infoSheet, r, infoHdr, '조사자'),
  };

  if (products.has(productId)) {
    const prev = products.get(productId);
    for (const f of ['brandName', 'itemName', 'activeIngredientKey', 'domesticCode', 'company']) {
      if (prev[f] !== productFields[f]) issue('error', 'REGNO_CONFLICT', `등록번호 ${regNo}: ${prev.source.row}행과 ${r}행의 '${f}' 값이 다릅니다(${prev[f]} / ${productFields[f]}).`, src);
    }
    prev.sourceRows.push(r);
  } else {
    products.set(productId, { ...productFields, source: src, sourceRows: [r] });
  }

  const usage = parseUsageLimit(cellOf(infoSheet, r, infoHdr, '사용시기(~까지)')?.value);
  if (usage.status !== 'parsed') issue('warn', 'USAGE_UNPARSED', `${r}행 '${brand}': 사용시기 '${usage.original}'를 자동 해석하지 못해 '추가 확인 필요'로 표시합니다.`, src);
  const dil = parseDilution(cellOf(infoSheet, r, infoHdr, '희석배수')?.value);
  const doseRaw = cellOf(infoSheet, r, infoHdr, '물 20L당 사용약량(g/ml)')?.value;
  const usageAmount = valOf(infoSheet, r, infoHdr, '사용량');

  registrations.push({
    id: `${productId}|${key(valOf(infoSheet, r, infoHdr, '작물명'))}|${key(valOf(infoSheet, r, infoHdr, '방제대상'))}`,
    productId,
    crop: valOf(infoSheet, r, infoHdr, '작물명'),
    target: valOf(infoSheet, r, infoHdr, '방제대상'),
    targetType: targetTypeFromUse(use),
    timingMethod: valOf(infoSheet, r, infoHdr, '사용적기 및 방법'),
    usageLimit: usage,
    dosePer20L: { original: str(doseRaw), value: typeof doseRaw === 'number' ? doseRaw : null, unit: 'g/ml' },
    dilution: dil,
    usageAmount: usageAmount === '-' ? null : usageAmount || null,
    source: src,
  });
}

// 등록정보 ID 중복
const regIds = new Map();
for (const g of registrations) {
  if (regIds.has(g.id)) issue('error', 'REG_DUPLICATE', `같은 제품·작물·방제대상 등록정보가 중복됩니다(${regIds.get(g.id)}행, ${g.source.row}행).`, g.source);
  else regIds.set(g.id, g.source.row);
}

// ---------- 코드 매핑 시트 ----------
const mappings = [];
if (mapSheet) {
  const hdr = findHeader(mapSheet, ['상표명', '국내 코드']);
  for (const h of EXPECTED_MAP) if (!(h in hdr.map)) issue('warn', 'HEADER_MISSING', `코드 매핑 시트에 '${h}' 열이 없습니다.`);
  const sysCol = Object.keys(hdr.map).find((h) => h.startsWith('분류'));
  const intlCol = Object.keys(hdr.map).find((h) => h.startsWith('국제 코드'));
  for (let r = hdr.row + 1; r <= mapSheet.rowCount; r++) {
    const brand = valOf(mapSheet, r, hdr, '상표명');
    if (!brand) {
      const any = Object.values(hdr.map).some((c) => !isBlank(mapSheet.getRow(r).getCell(c).value));
      if (any) issue('warn', 'MAP_ROW_INCOMPLETE', `코드 매핑 ${r}행: 상표명이 없어 제외했습니다.`, { sheet: mapSheet.name, row: r });
      continue;
    }
    mappings.push({
      source: { sheet: mapSheet.name, row: r },
      brandName: brand,
      activeIngredient: valOf(mapSheet, r, hdr, '유효성분'),
      system: valOf(mapSheet, r, hdr, sysCol).toUpperCase(),
      domesticCode: normCode(valOf(mapSheet, r, hdr, '국내 코드')),
      internationalCode: normCode(valOf(mapSheet, r, hdr, intlCol)),
      codeSame: valOf(mapSheet, r, hdr, '코드 동일 여부'),
      description: valOf(mapSheet, r, hdr, '작용기작 설명'),
      siteOfAction: valOf(mapSheet, r, hdr, '작용점'),
      linkedProductIds: [],
      linkStatus: 'unlinked',
    });
  }
} else {
  issue('error', 'MAP_SHEET_MISSING', '코드 매핑 시트를 찾지 못했습니다. 모든 국제 코드가 미확인 상태가 됩니다.');
}

// 연결: 상표명 + 유효성분 + 국내 코드
for (const m of mappings) {
  const byBrand = [...products.values()].filter((p) => key(p.brandName) === key(m.brandName));
  const full = byBrand.filter((p) => p.activeIngredientKey === key(m.activeIngredient) && p.domesticCode === m.domesticCode);
  if (full.length) {
    m.linkStatus = 'linked';
    m.linkedProductIds = full.map((p) => p.id);
  } else if (byBrand.length) {
    m.linkStatus = 'conflict';
    issue('error', 'MAP_CONFLICT', `코드 매핑 ${m.source.row}행 '${m.brandName}': 상표명은 같지만 유효성분 또는 국내 코드가 농약정보 시트와 다릅니다.`, m.source);
  } else {
    issue('warn', 'MAP_UNLINKED', `코드 매핑 ${m.source.row}행 '${m.brandName}': 농약정보 시트에 같은 상표명이 없습니다.`, m.source);
  }
  if (m.codeSame && m.codeSame !== 'O') issue('info', 'CODE_NOT_SAME', `코드 매핑 ${m.source.row}행 '${m.brandName}': 국내·국제 코드 동일 여부가 '${m.codeSame}'입니다.`, m.source);
}

// 제품에 매핑 결합
for (const p of products.values()) {
  const ms = mappings.filter((m) => m.linkedProductIds.includes(p.id));
  if (ms.length === 0) {
    p.mapping = { status: 'missing', internationalCode: null, description: null, mapSiteOfAction: null, mapSystem: null, codeSame: null, source: null };
    issue('warn', 'PRODUCT_NO_MAPPING', `'${p.brandName}'(${p.source.row}행): 코드 매핑 행이 없어 국제 코드를 '미확인'으로 둡니다.`, p.source);
    continue;
  }
  const codes = [...new Set(ms.map((m) => m.internationalCode))];
  if (codes.length > 1) issue('error', 'MAP_MULTI_CODE', `'${p.brandName}': 코드 매핑 행마다 국제 코드가 다릅니다(${codes.join(', ')}).`, p.source);
  const m = ms[0];
  p.mapping = {
    status: codes.length > 1 ? 'conflict' : 'linked',
    internationalCode: codes.length > 1 ? null : m.internationalCode || null,
    description: m.description || null,
    mapSiteOfAction: m.siteOfAction || null,
    mapSystem: m.system || null,
    codeSame: m.codeSame || null,
    source: m.source,
  };
  if (m.system && p.system && m.system !== p.system) issue('warn', 'SYSTEM_MISMATCH', `'${p.brandName}': 용도(${p.use})로 본 분류(${p.system})와 매핑 시트 분류(${m.system})가 다릅니다.`, p.source);
  if (m.siteOfAction && key(m.siteOfAction) !== key(p.siteOfAction)) {
    issue('info', 'SITE_TEXT_DIFF', `'${p.brandName}': 작용점 표기가 시트마다 다릅니다(농약정보: '${p.siteOfAction}' / 코드 매핑: '${m.siteOfAction}'). 원문을 모두 보존합니다.`, p.source);
  }
}

// ---------- 작용기작 그룹 ----------
const PALETTE = ['#2F6FB0', '#8A4FB8', '#0E8580', '#B5487A', '#6B7A1E', '#8A5A2B', '#3F5C88', '#5E4BA8', '#1E7F55', '#A34E2C', '#4C6E7A', '#7C3F62'];
const groups = new Map();
for (const p of products.values()) {
  if (!p.system || !p.domesticCode) { p.moaGroupId = null; continue; }
  const gid = `${p.system}-${p.domesticCode}`;
  p.moaGroupId = gid;
  if (!groups.has(gid)) {
    groups.set(gid, {
      id: gid,
      system: p.system,
      domesticCode: p.domesticCode,
      internationalCodes: [],
      names: [],
      sitesOfAction: [],
      descriptions: [],
      area: areaFor(p.system, p.domesticCode),
      productIds: [],
    });
  }
  const g = groups.get(gid);
  g.productIds.push(p.id);
  if (p.mapping.internationalCode && !g.internationalCodes.includes(p.mapping.internationalCode)) g.internationalCodes.push(p.mapping.internationalCode);
  if (p.moaName && !g.names.includes(p.moaName)) g.names.push(p.moaName);
  for (const s of [p.siteOfAction, p.mapping.mapSiteOfAction]) if (s && !g.sitesOfAction.some((x) => key(x) === key(s))) g.sitesOfAction.push(s);
  if (p.mapping.description && !g.descriptions.some((d) => d.text === p.mapping.description)) g.descriptions.push({ text: p.mapping.description, productIds: [p.id] });
  else if (p.mapping.description) g.descriptions.find((d) => d.text === p.mapping.description).productIds.push(p.id);
}
const groupList = [...groups.values()].sort((a, b) => a.id.localeCompare(b.id, 'ko'));
groupList.forEach((g, i) => {
  g.color = PALETTE[i % PALETTE.length];
  const v = verification.groups?.[g.id];
  g.verification = v && v.status ? { status: v.status, checkedBy: v.checkedBy || null, checkedAt: v.checkedAt || null, source: v.source || null, memo: v.memo || '' } : { status: 'pending' };
  g.mappingComplete = g.productIds.every((id) => products.get(id).mapping.status === 'linked');
  if (g.area === 'unknown') issue('info', 'AREA_UNKNOWN', `그룹 ${g.id}: 상위 작용 영역 참조표에 없는 코드입니다.`);
  if (g.internationalCodes.length > 1) issue('info', 'GROUP_MULTI_INTL', `그룹 ${g.id}: 국내 코드는 같지만 국제 코드가 여러 개입니다(${g.internationalCodes.join(', ')}). 국내 코드 기준으로 같은 그룹으로 묶고 국제 코드를 함께 표시합니다.`);
});

// ---------- 작물 / 방제대상 ----------
const crops = [...new Set(registrations.map((g) => g.crop).filter(Boolean))].map((name) => ({ id: name, name }));
const targetsMap = new Map();
for (const g of registrations) {
  const id = `${g.crop}|${g.target}`;
  if (!targetsMap.has(id)) targetsMap.set(id, { id, crop: g.crop, name: g.target, type: g.targetType, registrationIds: [] });
  targetsMap.get(id).registrationIds.push(g.id);
}
const targets = [...targetsMap.values()];

// ---------- 미디어 ----------
const MEDIA_DIR = join(ROOT, 'data/media');
const PUBLIC_MEDIA = join(ROOT, 'public/media');
const mime = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
function resolveMedia(section) {
  const out = {};
  for (const [k, v] of Object.entries(mediaRef[section] || {})) {
    if (k.startsWith('_')) continue;
    const file = join(MEDIA_DIR, v.file || '');
    if (!v.file || !existsSync(file)) { issue('warn', 'MEDIA_MISSING', `이미지 파일이 없습니다: ${section}/${k} → data/media/${v.file}`); continue; }
    if (section !== 'moaDiagrams' && !v.source) { issue('warn', 'MEDIA_NO_SOURCE', `출처가 없는 이미지는 표시하지 않습니다: ${section}/${k}`); continue; }
    if (section !== 'moaDiagrams' && !v.license) { issue('warn', 'MEDIA_NO_LICENSE', `사용 권한(license)이 없는 이미지는 표시하지 않습니다: ${section}/${k}`); continue; }
    // 병해충 사진은 전문가 또는 공식 자료로 확인된 경우에만 표시한다(사진은 진단 근거가 아님)
    if (section === 'targets' && v.status !== 'verified') { issue('warn', 'MEDIA_UNVERIFIED', `확인 전 병해충 사진은 표시하지 않습니다: ${section}/${k} (status: ${v.status || '미기재'})`); continue; }
    let src;
    if (INLINE) src = `data:${mime[extname(file).toLowerCase()] || 'application/octet-stream'};base64,${readFileSync(file).toString('base64')}`;
    else { const dest = join(PUBLIC_MEDIA, v.file); mkdirSync(dirname(dest), { recursive: true }); copyFileSync(file, dest); src = `media/${v.file}`; }
    out[k] = { ...v, src };
  }
  return out;
}
const media = { crops: resolveMedia('crops'), targets: resolveMedia('targets'), moaDiagrams: resolveMedia('moaDiagrams') };
for (const g of groupList) if (!media.moaDiagrams[g.id]) issue('info', 'DIAGRAM_PENDING', `그룹 ${g.id}: 수기 도식화 이미지가 아직 연결되지 않았습니다(준비 중으로 표시).`);

// ---------- PDF 과제 조건 점검 ----------
const setChecks = targets.map((t) => {
  const regs = registrations.filter((g) => g.crop === t.crop && g.target === t.name);
  const pids = [...new Set(regs.map((g) => g.productId))];
  const gids = [...new Set(pids.map((id) => products.get(id).moaGroupId).filter(Boolean))];
  return { crop: t.crop, target: t.name, products: pids.length, groups: gids.length, meetsProducts: pids.length >= 8, meetsGroups: gids.length >= 4 };
});
const requirements = [
  { id: 'sets', label: '작물-방제대상 세트 3개 이상', actual: `${setChecks.length}세트`, ok: setChecks.length >= 3 },
  { id: 'productsPerSet', label: '세트당 약제 8~10개 이상', actual: setChecks.map((s) => `${s.crop}-${s.target} ${s.products}개`).join(', '), ok: setChecks.length > 0 && setChecks.every((s) => s.meetsProducts) },
  { id: 'groupsPerSet', label: '세트당 작용기작 그룹 4개 이상', actual: setChecks.map((s) => `${s.crop}-${s.target} ${s.groups}개`).join(', '), ok: setChecks.length > 0 && setChecks.every((s) => s.meetsGroups) },
  { id: 'singleOnly', label: '혼합제 제외(단제만)', actual: [...products.values()].every((p) => p.isSingle) ? '모두 단제' : '단제가 아닌 행 있음', ok: [...products.values()].every((p) => p.isSingle) },
  { id: 'intlCode', label: '2026 국제 코드 기재', actual: `${[...products.values()].filter((p) => p.mapping.internationalCode).length}/${products.size}개 제품`, ok: [...products.values()].every((p) => p.mapping.internationalCode) },
  { id: 'site', label: '작용점 기재', actual: `${[...products.values()].filter((p) => p.siteOfAction).length}/${products.size}개 제품`, ok: [...products.values()].every((p) => p.siteOfAction) },
  { id: 'features', label: '약제 특징 기재', actual: `${[...products.values()].filter((p) => p.features.sections.length).length}/${products.size}개 제품(‘없음’ 기재는 미기재로 셈)`, ok: [...products.values()].every((p) => p.features.sections.length) },
  { id: 'cautions', label: '주요 주의사항 기재', actual: `${[...products.values()].filter((p) => p.cautions.sections.length).length}/${products.size}개 제품`, ok: [...products.values()].every((p) => p.cautions.sections.length) },
  { id: 'diagrams', label: '작용기작별 수기 도식화 이미지', actual: `${Object.keys(media.moaDiagrams).length}/${groupList.length}개 그룹`, ok: groupList.length > 0 && groupList.every((g) => media.moaDiagrams[g.id]) },
  { id: 'rowMatch', label: 'Excel 행수 = 앱 등록정보 행수', actual: `Excel ${rowStats.dataRows}행 / 앱 ${registrations.length}행`, ok: rowStats.dataRows === registrations.length },
];
for (const q of requirements) if (!q.ok) issue('warn', 'REQ_UNMET', `과제 조건 미충족: ${q.label} — 현재 ${q.actual}`);

// ---------- 출력 ----------
const sha256 = createHash('sha256').update(readFileSync(sourceFile)).digest('hex');
const db = {
  meta: {
    schemaVersion: 1,
    sourceFile: sourceFile.replace(ROOT + '/', ''),
    sourceSha256: sha256,
    sheets: sheetNames,
    generatedAt: new Date().toISOString(),
    dataCheckedAt: verification.dataCheckedAt || null,
    dataSource: verification.dataSource || null,
    rowStats,
    counts: { products: products.size, registrations: registrations.length, moaGroups: groupList.length, crops: crops.length, targets: targets.length, mappings: mappings.length },
  },
  areas: areasRef.areas,
  products: [...products.values()],
  registrations,
  moaGroups: groupList,
  crops,
  targets,
  mappings,
  media,
  requirements,
  setChecks,
  issues,
};

mkdirSync(join(ROOT, 'src/data'), { recursive: true });
writeFileSync(join(ROOT, 'src/data/db.json'), JSON.stringify(db, null, 1));

// 보고서(미디어 내장 여부와 무관하므로 일반 빌드에서만 갱신)
if (!INLINE) {
  mkdirSync(join(ROOT, 'reports'), { recursive: true });
  const { generatedAt, ...stableMeta } = db.meta;
  writeFileSync(join(ROOT, 'reports/data-validation.json'), JSON.stringify({ meta: stableMeta, requirements, setChecks, issues, rowStats }, null, 2));
  const lv = { error: '오류', warn: '경고', info: '참고' };
  const md = [
    '# 팜모아 데이터 변환·검증 보고서',
    '',
    '> `npm run data` 실행 시 자동 생성됩니다. 원본 Excel은 변경하지 않습니다.',
    '',
    '## 1. 원본',
    '',
    `- 파일: \`${db.meta.sourceFile}\``,
    `- SHA-256: \`${sha256}\``,
    `- 시트: ${sheetNames.map((s) => `\`${s}\``).join(', ')}`,
    '',
    '## 2. 행수 대조 (Excel ↔ 앱 내장 DB)',
    '',
    '| 항목 | 값 |',
    '|---|---|',
    `| 헤더 아래 전체 행 | ${rowStats.totalRowsAfterHeader} |`,
    `| 빈 행 | ${rowStats.emptyRows} |`,
    `| 자리표시 행('-'만 있음) | ${rowStats.placeholderRows} |`,
    `| 상표명이 있는 등록정보 행 | **${rowStats.dataRows}** |`,
    `| 앱 내장 등록정보 행 | **${registrations.length}** |`,
    `| 제외한 미완성 행 | ${rowStats.incompleteRows} |`,
    `| 일치 여부 | ${rowStats.dataRows === registrations.length ? '일치' : '불일치'} |`,
    '',
    ...(rowStats.excludedRows.length ? ['제외 행:', '', ...rowStats.excludedRows.map((x) => `- ${x.row}행 — ${x.reason} (입력된 열: ${x.filled.join(', ')})`), ''] : []),
    '## 3. 변환 결과',
    '',
    `- 제품 ${products.size}개 / 등록정보 ${registrations.length}건 / 작용기작 그룹 ${groupList.length}개 / 작물 ${crops.length}개 / 작물-방제대상 ${targets.length}세트 / 코드 매핑 ${mappings.length}행`,
    '',
    '| 제품 | 등록번호 | 국내 코드 | 국제 코드 | 매핑 연결 | 수확 전 일수 | 최대 횟수 | 원본 행 |',
    '|---|---|---|---|---|---|---|---|',
    ...registrations.map((g) => { const p = products.get(g.productId); return `| ${p.brandName} | ${p.registrationNo ?? '-'} | ${p.domesticCode} | ${p.mapping.internationalCode ?? '미확인'} | ${p.mapping.status} | ${g.usageLimit.preHarvestDays ?? '확인 필요'} | ${g.usageLimit.maxApplications ?? '확인 필요'} | ${g.source.row} |`; }),
    '',
    '## 4. 작용기작 그룹',
    '',
    '| 그룹 | 분류 | 국내 코드 | 국제 코드 | 상위 영역 | 제품 수 | 공식 자료 대조 |',
    '|---|---|---|---|---|---|---|',
    ...groupList.map((g) => `| ${g.id} | ${g.system} | ${g.domesticCode} | ${g.internationalCodes.join(', ') || '미확인'} | ${areasRef.areas[g.area].name} | ${g.productIds.length} | ${g.verification.status === 'pending' ? '대조 전' : g.verification.status} |`),
    '',
    '## 5. 과제(PDF) 조건 점검',
    '',
    '| 조건 | 현재 | 충족 |',
    '|---|---|---|',
    ...requirements.map((q) => `| ${q.label} | ${q.actual} | ${q.ok ? '충족' : '**미충족**'} |`),
    '',
    '세트별:',
    '',
    '| 작물 | 방제대상 | 약제 수 | 작용기작 그룹 수 |',
    '|---|---|---|---|',
    ...setChecks.map((s) => `| ${s.crop} | ${s.target} | ${s.products} | ${s.groups} |`),
    '',
    '## 6. 검토 항목',
    '',
    ...['error', 'warn', 'info'].flatMap((l) => {
      const list = issues.filter((i) => i.level === l);
      return list.length ? [`### ${lv[l]} (${list.length})`, '', ...list.map((i) => `- \`${i.code}\` ${i.message}`), ''] : [];
    }),
    '## 7. 사람이 확인해야 할 항목',
    '',
    '- 각 그룹의 국내·국제 코드와 작용점을 IRAC/FRAC/HRAC 2026 공식 원본과 대조한 뒤 `data/verification.json`에 기록',
    '- 데이터 확인일(`dataCheckedAt`)을 `data/verification.json`에 기록',
    '- 수기 도식화 이미지를 `data/media/`에 넣고 `data/media.json`의 `moaDiagrams`에 그룹 ID로 연결',
    '',
  ].join('\n');
  writeFileSync(join(ROOT, 'reports/data-validation.md'), md);
}

const counts = issues.reduce((a, i) => ((a[i.level] = (a[i.level] || 0) + 1), a), {});
console.log(`[data] ${db.meta.sourceFile} → src/data/db.json${INLINE ? ' (미디어 내장)' : ''}`);
console.log(`[data] 제품 ${products.size} · 등록정보 ${registrations.length} · 그룹 ${groupList.length} · 세트 ${targets.length} · 검토 ${JSON.stringify(counts)}`);
if (issues.some((i) => i.level === 'error')) process.exitCode = 0; // 오류도 보고서로 남기고 빌드는 계속

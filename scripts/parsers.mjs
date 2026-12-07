// 원본 문자열 해석기 — build-data.mjs와 테스트에서 함께 사용
const str = (v) => {
  if (v === null || v === undefined) return '';
  if (typeof v === 'object' && v.richText) return v.richText.map((t) => t.text).join('').trim();
  if (typeof v === 'object' && 'result' in v) return str(v.result);
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v).replace(/\u00a0/g, ' ').trim();
};
/** "수확 21일 전, 5회" → { preHarvestDays: 21, maxApplications: 5 } */
export function parseUsageLimit(raw) {
  const original = str(raw);
  const out = { original, preHarvestDays: null, maxApplications: null, status: 'unparsed' };
  if (!original) { out.status = 'missing'; return out; }
  const d = original.match(/수확\s*(\d+)\s*일\s*전/);
  const n = original.match(/(\d+)\s*회(?:\s*이내)?/);
  if (d) out.preHarvestDays = Number(d[1]);
  if (n) out.maxApplications = Number(n[1]);
  const rest = original.replace(/수확\s*\d+\s*일\s*전/, '').replace(/\d+\s*회(\s*이내)?/, '').replace(/[,\s(~까지)]/g, '');
  if (d && n && rest === '') out.status = 'parsed';
  else if (d || n) out.status = 'partial';
  return out;
}
/** "1000배" → 1000 */
export function parseDilution(raw) {
  const original = str(raw);
  const m = original.match(/^([\d,]+)\s*배$/);
  return { original, factor: m ? Number(m[1].replace(/,/g, '')) : null };
}
/** 【특 징】1. ... 2. ... → { heading, items[] } 원문은 별도 보존 */
export function splitNumbered(raw) {
  const original = str(raw);
  if (!original || original === '없음') return { original, sections: [] };
  const sections = [];
  const parts = original.split(/(【[^】]+】)/).filter((p) => p.trim());
  let heading = null;
  for (const p of parts) {
    if (/^【[^】]+】$/.test(p)) { heading = p.replace(/[【】]/g, '').replace(/\s+/g, ' ').trim(); continue; }
    const items = p
      .split(/(?:^|(?<=[.。\s]))\d{1,2}\.(?=\s*[^\d\s])/)
      .map((t) => t.trim())
      .filter(Boolean);
    sections.push({ heading, items: items.length ? items : [p.trim()] });
    heading = null;
  }
  if (heading) sections.push({ heading, items: [] });
  return { original, sections };
}

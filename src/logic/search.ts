// 통합 검색 · 포장지 인식 후보 매칭
import type { Product, Registration, Target } from '../data/types';
import { bestWindowSimilarity, norm, similarity } from './text';

export interface ProductHit { product: Product; score: number; reasons: string[] }

/** 제품명·품목명·유효성분·등록번호·코드 텍스트 검색 */
export function searchProducts(products: Product[], q: string): ProductHit[] {
  const nq = norm(q);
  if (!nq) return [];
  const hits: ProductHit[] = [];
  for (const p of products) {
    const reasons: string[] = [];
    let score = 0;
    const check = (val: string | null | undefined, label: string, w: number) => {
      const nv = norm(val);
      if (!nv) return;
      if (nv === nq) { score = Math.max(score, w + 20); reasons.push(label); }
      else if (nv.includes(nq) || (nq.length >= 2 && nq.includes(nv) && nv.length >= 2)) { score = Math.max(score, w); reasons.push(label); }
      else if (nq.length >= 2 && similarity(nv, nq) >= 0.5) { score = Math.max(score, w * 0.6); reasons.push(`${label}(비슷함)`); }
    };
    check(p.brandName, '상표명', 80);
    check(p.itemName, '품목명', 60);
    check(p.activeIngredient, '유효성분', 60);
    check(p.registrationNo, '등록번호', 70);
    check(p.company, '회사', 30);
    if (norm(p.domesticCode) === nq || norm(p.mapping.internationalCode) === nq) { score = Math.max(score, 50); reasons.push('작용기작 코드'); }
    if (score > 0) hits.push({ product: p, score, reasons: [...new Set(reasons)] });
  }
  return hits.sort((a, b) => b.score - a.score || a.product.brandName.localeCompare(b.product.brandName, 'ko'));
}

export function searchTargets(targets: Target[], q: string) {
  const nq = norm(q);
  if (!nq) return [];
  return targets.filter((t) => norm(t.name).includes(nq) || norm(t.crop).includes(nq) || (nq.length >= 2 && norm(`${t.crop}${t.name}`).includes(nq)));
}

export function filterByText(items: { product: Product; reg: Registration }[], q: string) {
  const nq = norm(q);
  if (!nq) return items;
  return items.filter(({ product: p }) => [p.brandName, p.itemName, p.activeIngredient, p.registrationNo, p.company].some((v) => norm(v).includes(nq)));
}

// ---------------- 포장지 인식(OCR) 결과 매칭 ----------------

export interface OcrCandidate { product: Product; score: number; matched: { field: string; value: string; how: 'exact' | 'similar' }[] }

const REGNO_RE = /(\d{1,3})\s*[-–—~]\s*(살균|살충|제초|생조|살균살충)\s*[-–—~]\s*(\d{1,4})/g;
const CODE_RE = /(살균제|살충제|제초제)\s*[:：]?\s*([가-하]\s?\d{0,2}|\d{1,2}\s?[a-zA-Z]?|[A-Z]\d{0,2})/g;

export function extractFromOcr(text: string) {
  const regNos = [...text.matchAll(REGNO_RE)].map((m) => `${m[1]}-${m[2]}-${m[3]}`);
  const codes = [...text.matchAll(CODE_RE)].map((m) => ({ use: m[1], code: m[2].replace(/\s/g, '') }));
  return { regNos, codes };
}

/** OCR 텍스트로 후보를 찾는다. 확정은 반드시 사용자가 한다. */
export function matchOcr(products: Product[], text: string): OcrCandidate[] {
  const { regNos, codes } = extractFromOcr(text);
  const out: OcrCandidate[] = [];
  for (const p of products) {
    const matched: OcrCandidate['matched'] = [];
    let score = 0;
    if (p.registrationNo && regNos.some((r) => norm(r) === norm(p.registrationNo))) { score += 60; matched.push({ field: '등록번호', value: p.registrationNo, how: 'exact' }); }
    const fields: [string, string, number][] = [
      ['상표명', p.brandName, 50],
      ['품목명', p.itemName, 30],
      ['유효성분', p.activeIngredient, 25],
    ];
    for (const [label, value, w] of fields) {
      if (!value || norm(value).length < 2) continue;
      const s = bestWindowSimilarity(text, value);
      if (s === 1) { score += w; matched.push({ field: label, value, how: 'exact' }); }
      else if (s >= 0.6) { score += w * s * 0.7; matched.push({ field: label, value, how: 'similar' }); }
    }
    if (codes.some((c) => norm(c.code) === norm(p.domesticCode))) { score += 8; matched.push({ field: '작용기작 코드', value: p.domesticCode, how: 'exact' }); }
    if (score >= 15) out.push({ product: p, score: Math.round(score), matched });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 6);
}

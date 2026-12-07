// 검색·OCR 공통 텍스트 처리

export const norm = (s: string | null | undefined) =>
  (s ?? '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\s·・\-_()（）[\]【】.,'"`/\\:;|]/g, '');

/** 글자 2-gram Dice 유사도 (0~1) */
export function similarity(a: string, b: string) {
  const x = norm(a), y = norm(b);
  if (!x || !y) return 0;
  if (x === y) return 1;
  if (x.length < 2 || y.length < 2) return x === y ? 1 : 0;
  const grams = (s: string) => { const m = new Map<string, number>(); for (let i = 0; i < s.length - 1; i++) { const g = s.slice(i, i + 2); m.set(g, (m.get(g) || 0) + 1); } return m; };
  const gx = grams(x), gy = grams(y);
  let inter = 0;
  for (const [g, c] of gx) inter += Math.min(c, gy.get(g) || 0);
  return (2 * inter) / (x.length - 1 + y.length - 1);
}

/** 긴 문자열 안에서 짧은 단어와 가장 비슷한 구간의 유사도 */
export function bestWindowSimilarity(haystack: string, needle: string) {
  const h = norm(haystack), n = norm(needle);
  if (!h || !n) return 0;
  if (h.includes(n)) return 1;
  let best = 0;
  for (const len of [n.length - 1, n.length, n.length + 1]) {
    if (len < 2) continue;
    for (let i = 0; i + len <= h.length; i++) best = Math.max(best, similarity(h.slice(i, i + len), n));
  }
  return best;
}

/** 받침에 맞는 조사: josa('균메카', '은/는') → '균메카는' */
export function josa(w: string | null | undefined, pair: '은/는' | '이/가' | '을/를' | '과/와' | '으로/로') {
  const word = w ?? '';
  const ch = word.trim().slice(-1);
  const code = ch.charCodeAt(0) - 0xac00;
  const [withB, withoutB] = pair.split('/');
  if (Number.isNaN(code) || code < 0 || code > 11171) return pair === '으로/로' ? `${word}(으)로` : `${word}${withB}(${withoutB})`;
  const jong = code % 28;
  if (pair === '으로/로') return word + (jong === 0 || jong === 8 ? '로' : '으로');
  return word + (jong ? withB : withoutB);
}

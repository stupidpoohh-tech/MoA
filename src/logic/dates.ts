// 날짜 유틸 — 모든 계산은 기기 현지 날짜(자정 기준) 문자열 YYYY-MM-DD로 처리한다.

export const pad = (n: number) => String(n).padStart(2, '0');
export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => toISO(new Date());

export function parseISO(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.getMonth() === Number(m[2]) - 1 ? d : null;
}

/** b - a (일) */
export function diffDays(aISO: string, bISO: string): number {
  const a = parseISO(aISO), b = parseISO(bISO);
  if (!a || !b) return NaN;
  return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);
}

export function addDays(iso: string, n: number): string {
  const d = parseISO(iso)!;
  d.setDate(d.getDate() + n);
  return toISO(d);
}

const WD = ['일', '월', '화', '수', '목', '금', '토'];
export function formatKo(iso: string, withYear = false) {
  const d = parseISO(iso);
  if (!d) return iso;
  return `${withYear ? `${d.getFullYear()}년 ` : ''}${d.getMonth() + 1}월 ${d.getDate()}일 (${WD[d.getDay()]})`;
}

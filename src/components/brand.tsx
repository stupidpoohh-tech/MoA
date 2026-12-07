/** 팜모아 심볼: 'M'자 이랑 위의 새싹 — 작용기작(MoA)과 '모아'를 함께 상징 */
export function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      <rect width="40" height="40" rx="11" fill="#245D40" />
      <path d="M10 29V16.5l10 8.2 10-8.2V29" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 17.5c0-4 2.4-6.6 6.4-7-.2 4-2.6 6.4-6.4 7Z" fill="#B8CCA6" />
    </svg>
  );
}

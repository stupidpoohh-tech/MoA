import { Link } from 'react-router-dom';
import { ChevronRight, ShieldAlert, ShieldCheck, ShieldQuestion } from 'lucide-react';
import type { MoaGroup, Product } from '../data/types';
import { areaName, diagramOf, groupOf } from '../data/repo';

/** 작용기작 그룹 칩 — 국내 코드를 우선 표시하고 색은 보조 수단으로만 쓴다 */
export function GroupChip({ product, group, size }: { product?: Product; group?: MoaGroup; size?: 'lg' }) {
  const g = group ?? groupOf(product);
  const domestic = product?.domesticCode || g?.domesticCode;
  const intl = product ? product.mapping.internationalCode : g?.internationalCodes.join('·');
  if (!domestic) return <span className={`grp ${size ?? ''}`} aria-label="작용기작 그룹 미확인">그룹 미확인</span>;
  return (
    <span className={`grp ${size ?? ''}`} style={{ ['--g' as string]: g?.color ?? '#8a948d' }} aria-label={`작용기작 ${domestic} 그룹, 국제 코드 ${intl || '미확인'}`}>
      {domestic} 그룹
    </span>
  );
}

/** 그룹 노드(원) — 타임라인·지도에서 쓰는 국내 코드 표시. 색만으로 뜻을 전하지 않도록 코드를 함께 쓴다 */
export function GroupNode({ product, group, size }: { product?: Product; group?: MoaGroup; size?: 'sm' | 'lg' }) {
  const g = group ?? groupOf(product);
  const domestic = product?.domesticCode || g?.domesticCode;
  return (
    <span className={`gnode ${size ?? ''}`} style={{ ['--g' as string]: g?.color ?? '#8a948d' }} aria-label={domestic ? `작용기작 ${domestic} 그룹` : '작용기작 그룹 미확인'}>
      {domestic ?? '?'}
    </span>
  );
}

/** 그룹 색 변수 */
export const gvar = (color?: string) => ({ ['--g' as string]: color ?? '#8a948d' });

/** 국제 코드 — 보조 정보로 작게 */
export function IntlCode({ product, group }: { product?: Product; group?: MoaGroup }) {
  const g = group ?? groupOf(product);
  const intl = product ? product.mapping.internationalCode : g?.internationalCodes.join('·');
  const sys = product?.system ?? g?.system;
  return <span className="xs muted num">국제 코드 {intl || '미확인'}{sys ? ` · ${sys}` : ''}</span>;
}

/** 이전 화면 호환용: 그룹 칩 + 국제 코드 */
export function MoaBadge({ product, group, size }: { product?: Product; group?: MoaGroup; size?: 'lg' }) {
  return (
    <span style={{ display: 'inline-grid', gap: 2, justifyItems: 'end', flex: 'none' }}>
      <GroupChip product={product} group={group} size={size} />
      <IntlCode product={product} group={group} />
    </span>
  );
}

/** 공식 자료 대조 상태 — 미확인 상태에 녹색·체크를 쓰지 않는다 */
export function VerificationTag({ group }: { group?: MoaGroup }) {
  if (group?.verification.status === 'verified')
    return <span className="tag line"><ShieldCheck size={15} />공식 자료 대조 완료</span>;
  if (group?.verification.status === 'mismatch')
    return <span className="tag no"><ShieldAlert size={15} />공식 자료와 불일치</span>;
  return <span className="tag"><ShieldQuestion size={15} />공식 자료 대조 전</span>;
}

export const BASIS = 'DB 기재 코드 기준 · 공식 자료 대조 전';

export function MoaGroupCard({ group, query, count }: { group: MoaGroup; query?: string; count?: number }) {
  return (
    <Link to={`/moa/${encodeURIComponent(group.id)}${query ?? ''}`} className="row-link">
      <GroupChip group={group} />
      <span className="grow">
        <span className="ttl" style={{ fontSize: 17 }}>{group.names[0] ?? '작용기작 이름 미기재'}</span>
        <span className="sub">{areaName(group.area)} · 약제 {count ?? group.productIds.length}개</span>
      </span>
      <ChevronRight className="chev" size={22} />
    </Link>
  );
}

export function DiagramSlot({ groupId, compact }: { groupId: string; compact?: boolean }) {
  const d = diagramOf(groupId);
  if (d) {
    return (
      <figure style={{ margin: 0 }}>
        <img src={d.src} alt={`${groupId} 작용기작 수기 도식`} style={{ borderRadius: 12, border: '1px solid var(--border)', background: '#fff', width: '100%' }} />
        <figcaption className="xs muted" style={{ marginTop: 6 }}>수기 도식화 · {d.author ?? '작성자 미기재'} · {d.date ?? '날짜 미기재'}</figcaption>
      </figure>
    );
  }
  return (
    <div className="diagram-slot" style={compact ? { padding: 14 } : undefined}>
      <b>작용기작 도식 이미지 준비 중</b>
      <div className="small" style={{ marginTop: 4 }}>직접 작성한 수기 도식이 연결되면 이곳에 표시됩니다.</div>
    </div>
  );
}

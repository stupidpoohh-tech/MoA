import { Link } from 'react-router-dom';
import { ChevronRight, ShieldCheck, ShieldQuestion } from 'lucide-react';
import type { MoaGroup, Product } from '../data/types';
import { areaName, diagramOf, groupOf } from '../data/repo';

/** 작용기작 배지 — 색은 보조 수단, 국내 코드와 국제 코드를 항상 글자로 함께 표시 */
export function MoaBadge({ product, group, size }: { product?: Product; group?: MoaGroup; size?: 'lg' }) {
  const g = group ?? groupOf(product);
  const domestic = product?.domesticCode ?? g?.domesticCode ?? '?';
  const intl = product ? product.mapping.internationalCode : g?.internationalCodes.join('·');
  const sys = product?.system ?? g?.system;
  return (
    <span className={`moa-badge ${size ?? ''}`} style={{ ['--g' as string]: g?.color ?? '#7a847d' }} aria-label={`작용기작 국내 코드 ${domestic}, 국제 코드 ${intl || '미확인'}`}>
      <span className="code">{domestic}</span>
      <span className="intl">
        <small>{sys ?? '분류'} 국제</small>
        {intl || '미확인'}
      </span>
    </span>
  );
}

export function VerificationTag({ group }: { group?: MoaGroup }) {
  if (group?.verification.status === 'verified')
    return <span className="tag ok"><ShieldCheck size={15} />공식 자료 대조 완료</span>;
  if (group?.verification.status === 'mismatch')
    return <span className="tag no"><ShieldQuestion size={15} />공식 자료와 불일치</span>;
  return <span className="tag check"><ShieldQuestion size={15} />공식 자료 대조 전</span>;
}

export function MoaGroupCard({ group, query, count }: { group: MoaGroup; query?: string; count?: number }) {
  return (
    <Link to={`/moa/${encodeURIComponent(group.id)}${query ?? ''}`} className="card tap" style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
      <MoaBadge group={group} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 800, fontSize: 18 }}>{group.names[0] ?? '작용기작 이름 미기재'}</div>
        <div className="muted small">{areaName(group.area)} 영역 · 약제 {count ?? group.productIds.length}개</div>
      </div>
      <ChevronRight size={22} color="#59665D" />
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

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { MoaGroup, Product } from '../data/types';
import { areaEasy, areaName, getGroup } from '../data/repo';
import { MoaBadge, VerificationTag } from './moa';

/**
 * 작용기작 지도: 상위 작용 영역 → 작용기작 그룹(색 영역) → 약제 상표명.
 * 영역과 그룹을 섞지 않도록 영역은 제목줄로만, 그룹은 색 테두리 상자로 표시한다.
 */
export function MoaGroupedView({ products, productLink, groupQuery, highlight }: {
  products: Product[]; productLink: (p: Product) => string; groupQuery: string; highlight?: string | null;
}) {
  const byGroup = new Map<string, Product[]>();
  const nogroup: Product[] = [];
  for (const p of products) {
    if (!p.moaGroupId) { nogroup.push(p); continue; }
    if (!byGroup.has(p.moaGroupId)) byGroup.set(p.moaGroupId, []);
    byGroup.get(p.moaGroupId)!.push(p);
  }
  const groups = [...byGroup.keys()].map((id) => getGroup(id)!).filter(Boolean);
  const byArea = new Map<string, MoaGroup[]>();
  for (const g of groups) { if (!byArea.has(g.area)) byArea.set(g.area, []); byArea.get(g.area)!.push(g); }
  const [open, setOpen] = useState<string | null>(null);

  return (
    <div className="moa-map">
      {[...byArea.entries()].map(([area, gs]) => (
        <div key={area} style={{ display: 'grid', gap: 10 }}>
          <div className="area-row">작용 영역 · {areaName(area)}</div>
          {gs.map((g) => {
            const ps = byGroup.get(g.id)!;
            const isOpen = open === g.id;
            return (
              <div key={g.id} className="moa-zone" style={{ ['--g' as string]: g.color, outline: highlight === g.id ? `3px solid ${g.color}` : undefined }}>
                <button type="button" className="moa-zone-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : g.id)}>
                  <MoaBadge group={g} />
                  <span className="meta">
                    <b>{g.names[0] ?? '작용기작 이름 미기재'}</b>
                    <span>약제 {ps.length}개{highlight === g.id ? ' · 지난번 사용 계열' : ''}</span>
                  </span>
                  <ChevronDown size={22} style={{ transform: isOpen ? 'rotate(180deg)' : undefined, flex: 'none' }} />
                </button>
                <div className="moa-zone-body">
                  {ps.map((p) => (
                    <Link key={p.id} className="moa-pill" to={productLink(p)} style={{ ['--g' as string]: g.color }}>{p.brandName}</Link>
                  ))}
                </div>
                {isOpen && (
                  <div style={{ padding: '0 16px 16px', display: 'grid', gap: 8 }}>
                    <div className="small">{areaEasy(g.area)}</div>
                    <div className="small"><b>작용점</b> · {g.sitesOfAction.join(' / ') || '미기재'}</div>
                    <div><VerificationTag group={g} /></div>
                    <Link className="link-btn" to={`/moa/${encodeURIComponent(g.id)}${groupQuery}`}>작용기작 자세히 보기<ChevronRight size={18} /></Link>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
      {nogroup.length > 0 && (
        <div className="card">
          <b>작용기작 코드 미확인</b>
          <div className="chips" style={{ marginTop: 8 }}>{nogroup.map((p) => <Link key={p.id} className="moa-pill" to={productLink(p)}>{p.brandName}</Link>)}</div>
        </div>
      )}
    </div>
  );
}

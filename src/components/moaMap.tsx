import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { MoaGroup, Product } from '../data/types';
import { areaEasy, areaName, getGroup } from '../data/repo';
import { GroupNode, VerificationTag, gvar } from './moa';

/**
 * 작용기작 지도: 상위 작용 영역(제목줄) → 작용기작 그룹(왼쪽 색 띠 상자) → 약제 상표명.
 * 같은 영역이라도 같은 작용기작이 아니므로 영역은 제목으로만, 그룹은 상자로 구분한다.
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
    <div style={{ marginTop: 8 }}>
      {[...byArea.entries()].map(([area, gs]) => (
        <div key={area} className="area">
          <div className="area-name">{areaName(area)} · 그룹 {gs.length}개</div>
          {gs.map((g) => {
            const ps = byGroup.get(g.id)!;
            const isOpen = open === g.id;
            return (
              <div key={g.id} className="tree" style={{ ...gvar(g.color), outline: highlight === g.id ? '2px solid var(--warning)' : undefined, outlineOffset: 2 }}>
                <div className="hd">
                  <GroupNode group={g} />
                  <span style={{ minWidth: 0, flex: 1 }}>
                    <b>{g.names[0] ?? '작용기작 이름 미기재'}</b>
                    <span className="num">{g.domesticCode} 그룹 · 약제 {ps.length}개 · 국제 코드 {g.internationalCodes.join('·') || '미확인'}{highlight === g.id ? ' · 지난번에 쓴 농약과 같은 그룹' : ''}</span>
                  </span>
                </div>
                <ul className="leaves" aria-label={`${g.domesticCode} 그룹 약제`}>
                  {ps.map((p) => <li key={p.id}><Link className="pill" to={productLink(p)}>{p.brandName}<span className="xs muted" style={{ fontWeight: 400 }}>{p.itemName}</span></Link></li>)}
                </ul>
                <div className="ft">
                  <span />
                  <button type="button" className="link-btn moa-zone-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : g.id)}>
                    {isOpen ? '설명 접기' : '쉬운 설명 보기'}<ChevronDown size={18} style={{ transform: isOpen ? 'rotate(180deg)' : undefined }} aria-hidden />
                  </button>
                </div>
                {isOpen && (
                  <div className="more">
                    <div className="small">{areaEasy(g.area)}</div>
                    <div className="small"><b>작용점</b> · {g.sitesOfAction.join(' / ') || '미기재'}</div>
                    <div><VerificationTag group={g} /></div>
                    <Link className="link-btn" to={`/moa/${encodeURIComponent(g.id)}${groupQuery}`}>작용기작 자세히 보기<ChevronRight size={18} aria-hidden /></Link>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
      {nogroup.length > 0 && (
        <div className="area" style={{ marginTop: 24 }}>
          <div className="area-name">작용기작 코드 미확인</div>
          <div className="tree"><ul className="leaves" style={{ marginTop: 0 }}>{nogroup.map((p) => <li key={p.id}><Link className="pill" to={productLink(p)}>{p.brandName}</Link></li>)}</ul></div>
        </div>
      )}
      <p className="xs muted" style={{ marginTop: 14 }}>같은 작용 영역에 있어도 같은 작용기작은 아닙니다. 그룹(코드) 단위로 구분해 보세요.</p>
    </div>
  );
}

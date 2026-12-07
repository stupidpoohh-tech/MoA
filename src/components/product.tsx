import { Link } from 'react-router-dom';
import { Apple, Bug, Carrot, Cherry, Citrus, Grape, Leaf, Package, Sprout, Wheat, Check, type LucideIcon } from 'lucide-react';
import type { Product, Registration, Target } from '../data/types';
import { cropMedia, targetMedia } from '../data/repo';
import { MoaBadge } from './moa';
import type { ReactNode } from 'react';

const CROP_ICON: Record<string, LucideIcon> = { 사과: Apple, 포도: Grape, 체리: Cherry, 벼: Wheat, 밀: Wheat, 보리: Wheat, 당근: Carrot, 감귤: Citrus, 귤: Citrus };
export const cropIcon = (name: string) => CROP_ICON[name] ?? Sprout;
export const targetIcon = (type: string) => (type === '해충' ? Bug : type === '잡초' ? Sprout : Leaf);

export function CropCard({ name, pressed, count, onClick, disabled }: { name: string; pressed: boolean; count?: number; onClick: () => void; disabled?: boolean }) {
  const m = cropMedia(name);
  const Ic = cropIcon(name);
  return (
    <button type="button" className="crop-card" aria-pressed={pressed} onClick={onClick} disabled={disabled}>
      <span className="pic">{m ? <img src={m.src} alt="" /> : <Ic size={36} strokeWidth={1.8} aria-hidden />}</span>
      <span>{name}</span>
      {count !== undefined && <span className="cnt">방제대상 {count}</span>}
    </button>
  );
}

export function TargetCard({ target, pressed, count, onClick }: { target: Target; pressed: boolean; count: number; onClick: () => void }) {
  const m = targetMedia(target.name);
  const Ic = targetIcon(target.type);
  return (
    <button type="button" className="target-item" aria-pressed={pressed} onClick={onClick}>
      <span className="pic">{m ? <img src={m.src} alt="" /> : <Ic size={28} aria-hidden />}</span>
      <span style={{ minWidth: 0 }}>
        <span className="nm" style={{ display: 'block' }}>{target.name}</span>
        <span className="sub">{target.type} · 등록 약제 {count}개</span>
      </span>
      {pressed && <Check className="chk" size={26} strokeWidth={3} />}
    </button>
  );
}

/** 검색 결과 카드 — 카드 전체가 상세정보 링크 */
export function ProductCard({ product, reg, to, owned, extra, footer }: { product: Product; reg?: Registration; to: string; owned?: boolean; extra?: ReactNode; footer?: ReactNode }) {
  const u = reg?.usageLimit;
  return (
    <div className="card product-card">
      <Link to={to} className="tap" style={{ display: 'grid', gap: 10 }} aria-label={`${product.brandName} 상세정보`}>
        <div className="top">
          <div style={{ minWidth: 0 }}>
            <div className="name">{product.brandName}</div>
            <div className="item">{product.itemName} · {product.activeIngredient}</div>
          </div>
          <MoaBadge product={product} />
        </div>
        {reg && (
          <div className="facts num">
            <span>수확 <b>{u?.preHarvestDays ?? '?'}일 전</b>까지</span>
            <span>최대 <b>{u?.maxApplications ?? '?'}회</b></span>
            {reg.dilution.original && <span><b>{reg.dilution.original}</b> 희석</span>}
          </div>
        )}
        {(owned || extra) && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {owned && <span className="tag green"><Package size={15} />내 농약 창고에 있음</span>}
            {extra}
          </div>
        )}
      </Link>
      {footer}
    </div>
  );
}

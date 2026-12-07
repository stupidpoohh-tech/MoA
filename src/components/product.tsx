import { Link } from 'react-router-dom';
import { Apple, ArrowLeftRight, Bug, Carrot, Cherry, ChevronRight, Citrus, Grape, Leaf, Package, Repeat, CircleHelp, Sprout, Wheat, Check, type LucideIcon } from 'lucide-react';
import type { Product, Registration, Target } from '../data/types';
import { cropMedia, targetMedia } from '../data/repo';
import { GroupChip, IntlCode } from './moa';
import type { ReactNode } from 'react';
import type { Relation } from '../logic/moa';

const CROP_ICON: Record<string, LucideIcon> = { 사과: Apple, 포도: Grape, 체리: Cherry, 벼: Wheat, 밀: Wheat, 보리: Wheat, 당근: Carrot, 감귤: Citrus, 귤: Citrus };
export const cropIcon = (name: string) => CROP_ICON[name] ?? Sprout;
export const targetIcon = (type: string) => (type === '해충' ? Bug : type === '잡초' ? Sprout : Leaf);

/** 작물 사진(출처 있는 사진이 있을 때만) 또는 아이콘 */
export function CropPic({ name, size = 32 }: { name: string; size?: number }) {
  const m = cropMedia(name);
  const Ic = cropIcon(name);
  return m ? <img src={m.src} alt="" /> : <Ic size={size} strokeWidth={1.8} aria-hidden />;
}

export function CropCard({ name, pressed, count, onClick, disabled }: { name: string; pressed: boolean; count?: number; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" className="crop-card" aria-pressed={pressed} onClick={onClick} disabled={disabled}>
      <span className="pic"><CropPic name={name} size={36} /></span>
      <span>{name}</span>
      {count !== undefined && <span className="cnt">병해충 {count}개</span>}
    </button>
  );
}

/** 작물이 하나뿐일 때 쓰는 가로형 카드 */
export function CropRow({ name, pressed, count, onClick }: { name: string; pressed: boolean; count?: number; onClick: () => void }) {
  return (
    <button type="button" className="crop-row" aria-pressed={pressed} onClick={onClick}>
      <span className="pic"><CropPic name={name} size={36} /></span>
      <span>
        <span className="nm">{name}</span>
        {count !== undefined && <span className="sub">등록된 병해충 {count}개</span>}
      </span>
      {pressed && <span className="sel-mark" aria-hidden><Check size={18} strokeWidth={3} /></span>}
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
        <span className="nm">{target.name}</span>
        <span className="sub">{target.type} · 등록 약제 {count}개</span>
      </span>
      {pressed && <span className="sel-mark chk" aria-hidden><Check size={18} strokeWidth={3} /></span>}
    </button>
  );
}

/** 지난번 농약과의 관계 — 녹색 체크를 쓰지 않고 글자로 표시 */
export function RelTag({ relation }: { relation: Relation }) {
  const Ic = relation === 'different' ? ArrowLeftRight : relation === 'same' ? Repeat : CircleHelp;
  const label = relation === 'different' ? '지난번과 다른 그룹' : relation === 'same' ? '지난번과 같은 그룹' : '비교 확인 필요';
  return <span className={`rel ${relation}`}><Ic size={16} aria-hidden />{label}</span>;
}

export const usageText = (reg?: Registration) => {
  const u = reg?.usageLimit;
  if (!u) return null;
  const a = u.preHarvestDays != null ? `수확 ${u.preHarvestDays}일 전까지` : '수확 전 일수 추가 확인 필요';
  const b = u.maxApplications != null ? `최대 ${u.maxApplications}회` : '횟수 추가 확인 필요';
  return `${a} · ${b}`;
};

/** 검색 결과 행 — 행 전체가 상세정보 링크 */
export function ProductRow({ product, reg, to, owned, relation, extra }: {
  product: Product; reg?: Registration; to: string; owned?: boolean; relation?: Relation | null; extra?: ReactNode;
}) {
  return (
    <Link to={to} className="p-row" aria-label={`${product.brandName} 상세정보`}>
      <div className="p-top">
        <div style={{ minWidth: 0 }}>
          <div className="p-name">{product.brandName}</div>
          <div className="p-item">{product.itemName}</div>
        </div>
        <GroupChip product={product} />
      </div>
      {relation && <div style={{ marginTop: 6 }}><RelTag relation={relation} /></div>}
      {reg && <div className="p-facts num">{usageText(reg)}</div>}
      {extra && <div className="p-extra">{extra}</div>}
      <div className="p-meta">
        {owned && <span className="tag owned"><Package size={14} aria-hidden />내 농약 창고에 있음</span>}
        <IntlCode product={product} />
        <span className="p-more">상세보기<ChevronRight size={17} aria-hidden /></span>
      </div>
    </Link>
  );
}

/** 이전 이름 호환 */
export const ProductCard = ProductRow;

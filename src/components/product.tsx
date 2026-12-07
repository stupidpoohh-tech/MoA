import { Link } from 'react-router-dom';
import { Apple, ArrowLeftRight, Bug, Carrot, Cherry, ChevronRight, Citrus, Grape, History, Leaf, Package, Repeat, CircleHelp, Sprout, Wheat, Check, type LucideIcon } from 'lucide-react';
import type { Product, Registration, Target } from '../data/types';
import { cropMedia, targetMedia } from '../data/repo';
import { GroupChip, IntlCode } from './moa';
import { Metric, Photo } from './ui';
import type { ReactNode } from 'react';
import type { Relation } from '../logic/moa';

const CROP_ICON: Record<string, LucideIcon> = { 사과: Apple, 포도: Grape, 체리: Cherry, 벼: Wheat, 밀: Wheat, 보리: Wheat, 당근: Carrot, 감귤: Citrus, 귤: Citrus };
export const cropIcon = (name: string) => CROP_ICON[name] ?? Sprout;
export const targetIcon = (type: string) => (type === '해충' ? Bug : type === '잡초' ? Sprout : Leaf);

/** 작물 사진(출처·사용 권한이 확인된 사진이 있을 때만) 또는 같은 비율의 아이콘 */
export function CropPic({ name, size = 32 }: { name: string; size?: number }) {
  const m = cropMedia(name);
  const Ic = cropIcon(name);
  return m ? <img src={m.src} alt={m.alt ?? ''} /> : <Ic size={size} strokeWidth={1.7} aria-hidden />;
}

export function CropPhoto({ name, size = 56 }: { name: string; size?: 40 | 48 | 56 | 64 }) {
  const m = cropMedia(name);
  const Ic = cropIcon(name);
  return <Photo src={m?.src} alt={m?.alt} size={size} icon={<Ic size={Math.round(size * 0.5)} strokeWidth={1.6} aria-hidden />} />;
}

export function TargetPhoto({ target, size = 56 }: { target: Target; size?: 40 | 48 | 56 | 64 }) {
  const m = targetMedia(target.name);
  const Ic = targetIcon(target.type);
  return <Photo src={m?.src} alt={m?.alt} size={size} kind="pest" icon={<Ic size={Math.round(size * 0.45)} strokeWidth={1.6} aria-hidden />} />;
}

export function CropCard({ name, pressed, count, onClick, disabled }: { name: string; pressed: boolean; count?: number; onClick: () => void; disabled?: boolean }) {
  const m = cropMedia(name);
  const Ic = cropIcon(name);
  return (
    <button type="button" className="crop-card" aria-pressed={pressed} onClick={onClick} disabled={disabled}>
      <Photo src={m?.src} alt={m?.alt} icon={<Ic size={40} strokeWidth={1.5} aria-hidden />} />
      <span>{name}</span>
      {count !== undefined && <span className="cnt">병해충 {count}개</span>}
    </button>
  );
}

/** 작물 가로형 카드: 왼쪽 사진, 가운데 이름·대상 수, 오른쪽 선택 표시 */
export function CropRow({ name, pressed, count, onClick }: { name: string; pressed: boolean; count?: number; onClick: () => void }) {
  return (
    <button type="button" className="crop-row" aria-pressed={pressed} onClick={onClick}>
      <CropPhoto name={name} size={64} />
      <span style={{ minWidth: 0 }}>
        <span className="nm">{name}</span>
        {count !== undefined && <span className="sub">등록된 병해충 {count}개</span>}
      </span>
      {pressed ? <span className="sel-mark" aria-hidden><Check size={17} strokeWidth={3} /></span> : <span className="sel-ring" aria-hidden />}
    </button>
  );
}

export function TargetCard({ target, pressed, count, onClick }: { target: Target; pressed: boolean; count: number; onClick: () => void }) {
  return (
    <button type="button" className="target-item" aria-pressed={pressed} onClick={onClick}>
      <TargetPhoto target={target} size={56} />
      <span style={{ minWidth: 0 }}>
        <span className="nm">{target.name}</span>
        <span className="sub"><span className="type-tag">{target.type}</span>등록 약제 {count}개</span>
      </span>
      {pressed ? <span className="sel-mark chk" aria-hidden><Check size={17} strokeWidth={3} /></span> : <span className="sel-ring chk" aria-hidden />}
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

/** 수확 전 일수·최대 횟수 — 숫자와 단위를 분리 */
export function UsageMetrics({ reg }: { reg?: Registration }) {
  const u = reg?.usageLimit;
  if (!u) return null;
  return (
    <>
      <Metric size="sm" pre="수확" value={u.preHarvestDays} unit="일 전까지" na="수확 전 일수 확인 필요" />
      <Metric size="sm" pre="최대" value={u.maxApplications} unit="회" na="횟수 확인 필요" />
    </>
  );
}

/** 검색 결과 행 — 1행 상표명+국내 그룹, 2행 품목, 3행 수확 전 일수·최대 횟수, 4행 보유·이력·상세보기 */
export function ProductRow({ product, reg, to, owned, relation, extra, usedAt }: {
  product: Product; reg?: Registration; to: string; owned?: boolean; relation?: Relation | null; extra?: ReactNode; usedAt?: string | null;
}) {
  return (
    <Link to={to} className="p-row" aria-label={`${product.brandName} 상세정보`}>
      <div className="p-top">
        <div className="p-name" style={{ minWidth: 0 }}>{product.brandName}</div>
        <GroupChip product={product} />
      </div>
      <div className="p-item">{product.itemName}</div>
      {relation && <div className="p-rel"><RelTag relation={relation} /></div>}
      {reg && <div className="p-facts"><UsageMetrics reg={reg} /></div>}
      {extra && <div className="p-extra">{extra}</div>}
      <div className="p-meta">
        {owned && <span className="status owned"><Package size={15} aria-hidden />내 농약 창고에 있음</span>}
        {usedAt && <span className="status"><History size={15} aria-hidden />{usedAt} 사용</span>}
        {!owned && !usedAt && <IntlCode product={product} />}
        <span className="p-more">상세보기<ChevronRight size={17} aria-hidden /></span>
      </div>
    </Link>
  );
}

/** 이전 이름 호환 */
export const ProductCard = ProductRow;

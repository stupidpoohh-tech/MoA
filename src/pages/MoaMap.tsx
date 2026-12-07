import { Link } from 'react-router-dom';
import { allProducts, db, getProduct, registrationsFor } from '../data/repo';
import { MoaGroupedView } from '../components/moaMap';
import { CropPic } from '../components/product';
import { TopBar } from '../components/ui';
import { qs, useQueryState } from '../hooks';
import { CROSS_RESISTANCE_NOTE, VERIFY_NOTE } from '../logic/moa';

export default function MoaMap() {
  const { get, set } = useQueryState();
  const crop = get('crop');
  const target = get('target');
  const prev = getProduct(get('prev'));
  const products = crop && target ? registrationsFor(crop, target).map((x) => x.product) : allProducts();
  const groupCount = new Set(products.map((p) => p.moaGroupId).filter(Boolean)).size;
  const ctx = qs({ crop, target });

  return (
    <>
      <TopBar title="농약 계열별 보기" />
      <div className="page narrow">
        <div className="cond">
          <span className="pic"><CropPic name={crop ?? ''} size={24} /></span>
          <span className="what">
            <b>{crop && target ? `${crop} · ${target}` : '전체 농약'}</b>
            <span>약제 {products.length}개 · 작용기작 그룹 {groupCount}개</span>
          </span>
          <Link className="btn btn-secondary btn-sm" to={`/find${qs({ crop, target, next: 'moa' })}`}>{crop ? '변경' : '작물 고르기'}</Link>
        </div>
        {!crop && db.targets.length > 0 && (
          <div className="chips" style={{ marginBottom: 8 }} aria-label="작물·병해충 바로 고르기">
            {db.targets.map((t) => <button key={t.id} type="button" className="chip" aria-pressed={false} onClick={() => set({ crop: t.crop, target: t.name })}>{t.crop} · {t.name}</button>)}
          </div>
        )}
        <p className="small muted" style={{ margin: '4px 0 0' }}>같은 상자 안의 농약은 <b style={{ color: 'var(--text)' }}>같은 작용기작 그룹</b>입니다. 번갈아 쓸 때는 다른 상자의 약을 먼저 살펴보세요.</p>
        <MoaGroupedView products={products} productLink={(p) => `/product/${encodeURIComponent(p.id)}${ctx}`} groupQuery={ctx} highlight={prev?.moaGroupId} />
        <p className="xs muted" style={{ marginTop: 10 }}>색은 구분을 돕는 보조 표시입니다. 코드와 이름으로 확인해 주세요. {VERIFY_NOTE} {CROSS_RESISTANCE_NOTE}</p>
      </div>
    </>
  );
}

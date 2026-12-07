import { Link } from 'react-router-dom';
import { Pencil } from 'lucide-react';
import { allProducts, db, getProduct, registrationsFor } from '../data/repo';
import { MoaGroupedView } from '../components/moaMap';
import { FilterChip, TopBar, WarningNotice } from '../components/ui';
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
      <TopBar title="농약 계열 지도" />
      <div className="page" style={{ paddingTop: 16 }}>
        <p className="muted" style={{ marginTop: 0 }}>같은 색 상자 안의 농약은 <b style={{ color: 'var(--text)' }}>같은 작용기작 그룹</b>입니다. 번갈아 뿌릴 때는 다른 상자의 약을 먼저 살펴보세요. 상자를 누르면 설명이 열립니다.</p>
        <div className="context-bar">
          <div className="what">
            <b>{crop && target ? `${crop} · ${target}` : '전체 농약'}</b>
            <div>작용기작 그룹 {groupCount}개 · 농약 {products.length}개</div>
          </div>
          <Link className="btn btn-secondary btn-sm" to={`/find${qs({ crop, target, next: 'moa' })}`}><Pencil size={16} />{crop ? '변경' : '작물 고르기'}</Link>
        </div>
        {!crop && db.targets.length > 0 && (
          <div className="chips scroll" style={{ marginTop: 12 }}>
            {db.targets.map((t) => <FilterChip key={t.id} pressed={false} onClick={() => set({ crop: t.crop, target: t.name })}>{t.crop} · {t.name}</FilterChip>)}
          </div>
        )}
        <div style={{ marginTop: 16 }}>
          <MoaGroupedView products={products} productLink={(p) => `/product/${encodeURIComponent(p.id)}${ctx}`} groupQuery={ctx} highlight={prev?.moaGroupId} />
        </div>
        <div style={{ marginTop: 18, display: 'grid', gap: 8 }}>
          <WarningNotice tone="info">색은 구분을 돕는 보조 표시입니다. 반드시 코드(국내·국제)와 이름으로 확인해 주세요.</WarningNotice>
          <p className="xs muted" style={{ margin: 0 }}>{VERIFY_NOTE} {CROSS_RESISTANCE_NOTE}</p>
        </div>
      </div>
    </>
  );
}

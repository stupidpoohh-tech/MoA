import { Link } from 'react-router-dom';
import { ChevronRight, Search } from 'lucide-react';
import { allProducts, db } from '../data/repo';
import { searchProducts, searchTargets } from '../logic/search';
import { ProductCard, targetIcon } from '../components/product';
import { EmptyState, SearchInput, Section, TopBar } from '../components/ui';
import { qs, useOwned, useQueryState } from '../hooks';
import { store } from '../store/useStore';

export default function SearchPage() {
  const { get, set } = useQueryState();
  const q = get('q') ?? '';
  const owned = useOwned();
  const products = searchProducts(allProducts(), q);
  const targets = searchTargets(db.targets, q);

  return (
    <>
      <TopBar title="농약 검색" />
      <div className="page" style={{ paddingTop: 16 }}>
        <SearchInput value={q} onChange={(v) => set({ q: v })} onSubmit={() => store.pushQuery(q)} placeholder="농약 이름으로 검색" label="농약 이름, 성분, 병해충으로 검색" autoFocus={!q} />
        {!q.trim() ? (
          <p className="muted" style={{ marginTop: 16 }}>상표명(예: 보양진), 성분명(예: 캡탄), 병해충 이름(예: 겹무늬썩음병), 등록번호로 찾을 수 있습니다.</p>
        ) : products.length === 0 && targets.length === 0 ? (
          <div style={{ marginTop: 20 }}>
            <EmptyState icon={<Search size={26} />} title={`‘${q}’에 맞는 결과가 현재 DB에 없습니다.`} action={<Link className="btn btn-secondary" to="/find">작물·병해충으로 찾기</Link>}>
              글자를 줄이거나 다른 이름으로 찾아보세요.
            </EmptyState>
          </div>
        ) : (
          <>
            {targets.length > 0 && (
              <Section title={`병해충·잡초 (${targets.length})`}>
                <div className="target-list">
                  {targets.map((t) => {
                    const Ic = targetIcon(t.type);
                    return (
                      <Link key={t.id} to={`/results${qs({ crop: t.crop, target: t.name })}`} className="target-item" style={{ textDecoration: 'none' }}>
                        <span className="pic"><Ic size={26} /></span>
                        <span><span className="nm">{t.crop} · {t.name}</span><span className="sub">{t.type} · 등록 약제 {t.registrationIds.length}개</span></span>
                        <ChevronRight className="chk" size={22} />
                      </Link>
                    );
                  })}
                </div>
              </Section>
            )}
            {products.length > 0 && (
              <Section title={`농약 (${products.length})`}>
                <div className="divided">
                  {products.map(({ product, reasons }) => (
                    <ProductCard key={product.id} product={product} to={`/product/${encodeURIComponent(product.id)}`} owned={owned(product.id)}
                      extra={<span className="tag">{reasons.slice(0, 2).join(' · ')} 일치</span>} />
                  ))}
                </div>
              </Section>
            )}
          </>
        )}
      </div>
    </>
  );
}

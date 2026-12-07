import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, BookOpen, Camera, ChevronRight, ClipboardList, Layers, Package, Scale, Search, Timer } from 'lucide-react';
import { BrandMark } from '../components/brand';
import { SearchInput } from '../components/ui';
import { CropPic } from '../components/product';
import { GroupChip } from '../components/moa';
import { db, findTarget, getProduct } from '../data/repo';
import { useUserData, store } from '../store/useStore';
import { formatKo } from '../logic/dates';
import { qs } from '../hooks';

export default function Home() {
  const [q, setQ] = useState('');
  const nav = useNavigate();
  const { records, inventory, prefs } = useUserData();
  const sorted = [...records].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const last = sorted[0];
  const lastProduct = getProduct(last?.productId);
  const submit = () => { if (q.trim()) { store.pushQuery(q); nav(`/search${qs({ q: q.trim() })}`); } };
  const recentCond = prefs.lastCrop && prefs.lastTarget && findTarget(prefs.lastCrop, prefs.lastTarget) ? { crop: prefs.lastCrop, target: prefs.lastTarget } : null;

  return (
    <div className="page">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10 }}>
        <Link to="/" className="brand home-brand" aria-label="팜모아 홈">
          <BrandMark size={36} />
          <span><span className="brand-name" style={{ display: 'block' }}>팜모아</span><span className="brand-en" style={{ display: 'block' }}>FARM MOA</span></span>
        </Link>
        <Link to="/more" className="btn btn-ghost btn-sm" style={{ borderColor: 'transparent' }}><BookOpen size={19} aria-hidden />이용 안내</Link>
      </div>

      <div className="split home-split" style={{ marginTop: 14 }}>
        <div>
          <h1 className="h-hero">어떤 농약을 찾으세요?</h1>
          <div style={{ marginTop: 14 }}>
            <SearchInput value={q} onChange={setQ} onSubmit={submit} onCamera={() => nav('/scan')} placeholder="농약 이름으로 검색" label="농약 이름, 성분, 병해충으로 검색" />
          </div>
          {prefs.recentQueries.length > 0 && !q && (
            <div className="chips" style={{ marginTop: 10 }} aria-label="최근 검색어">
              {prefs.recentQueries.slice(0, 4).map((r) => (
                <Link key={r} className="chip" to={`/search${qs({ q: r })}`} style={{ minHeight: 40, fontSize: 15, fontWeight: 500 }}>{r}</Link>
              ))}
            </div>
          )}

          <div style={{ display: 'grid', gap: 10, marginTop: 18 }}>
            <Link to="/find" className="hero-card a">
              <span className="ic"><Search size={24} aria-hidden /></span>
              <span><span className="t">내 작물에 맞는 약 찾기</span><span className="d">작물과 병해충을 고르면 등록 약제를 보여 드립니다</span></span>
            </Link>
            <Link to={`/alternatives${recentCond ? qs(recentCond) : ''}`} className="hero-card b">
              <span className="ic"><ArrowLeftRight size={24} aria-hidden /></span>
              <span><span className="t">지난번과 다른 약 찾기</span><span className="d">지난번에 쓴 약과 계열이 다른 약을 먼저 보여 드립니다</span></span>
            </Link>
          </div>
          <div className="tiles" style={{ marginTop: 10 }}>
            <Link to="/compare" className="tile"><Scale size={22} aria-hidden />농약 비교하기</Link>
            <Link to="/scan" className="tile"><Camera size={22} aria-hidden />포장지 찍어서 찾기</Link>
          </div>

          {recentCond && (
            <div className="recent-crop" style={{ marginTop: 16 }}>
              <span className="pic"><CropPic name={recentCond.crop} size={26} /></span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span className="xs muted" style={{ display: 'block', fontWeight: 600 }}>최근 찾은 작물·병해충</span>
                <b style={{ fontSize: 17 }}>{recentCond.crop} · {recentCond.target}</b>
                <span style={{ display: 'flex', gap: 16 }}>
                  <Link className="link-btn" style={{ minHeight: 36, padding: '4px 0' }} to={`/results${qs(recentCond)}`}>바로 보기</Link>
                  <Link className="link-btn" style={{ minHeight: 36, padding: '4px 0', color: 'var(--text-2)' }} to={`/find${qs({ crop: recentCond.crop })}`}>다른 조건으로</Link>
                </span>
              </span>
            </div>
          )}
        </div>

        <div>
          <section className="section" style={{ marginTop: 28 }}>
            <h2 className="h-sec" style={{ marginBottom: 6 }}>나의 방제 관리</h2>
            <div className="divided">
              <Link to="/inventory" className="row-link">
                <Package size={24} color="#216B45" aria-hidden />
                <span className="grow"><span className="ttl">내 농약 창고</span><span className="sub">{inventory.length ? `농약 ${inventory.length}개 보관 중` : '가진 농약을 넣어 두면 빠르게 찾을 수 있습니다'}</span></span>
                <ChevronRight className="chev" size={22} />
              </Link>
              <Link to="/records" className="row-link">
                <ClipboardList size={24} color="#216B45" aria-hidden />
                <span className="grow">
                  <span className="ttl">방제 기록</span>
                  <span className="sub">{last ? `최근 ${formatKo(last.date)} · ${last.brandName}` : '사용한 농약을 기록해 두세요'}</span>
                </span>
                <ChevronRight className="chev" size={22} />
              </Link>
            </div>
            {last && (
              <div className="box" style={{ marginTop: 12, display: 'grid', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
                  <div style={{ minWidth: 0 }}>
                    <div className="xs muted" style={{ fontWeight: 600 }}>지난번 방제 · {formatKo(last.date)}</div>
                    <div style={{ fontWeight: 700, fontSize: 18 }}>{last.brandName}</div>
                    <div className="small muted">{last.crop} · {last.target}{last.field ? ` · ${last.field}` : ''}</div>
                  </div>
                  {lastProduct && <GroupChip product={lastProduct} />}
                </div>
                <Link className="btn btn-secondary btn-block" to={`/alternatives${qs({ crop: last.crop, target: last.target, prev: last.productId })}`}><ArrowLeftRight size={19} aria-hidden />이 약과 다른 약 찾기</Link>
              </div>
            )}
          </section>

          <section className="section">
            <h2 className="h-sec" style={{ marginBottom: 6 }}>더 알아보기</h2>
            <div className="divided">
              <Link to="/harvest" className="row-link"><Timer size={22} color="#59665D" aria-hidden /><span className="grow"><span className="ttl" style={{ fontSize: 17 }}>수확 날짜에 맞춰 찾기</span></span><ChevronRight className="chev" size={20} /></Link>
              <Link to="/moa" className="row-link"><Layers size={22} color="#59665D" aria-hidden /><span className="grow"><span className="ttl" style={{ fontSize: 17 }}>농약 계열 한눈에 보기</span></span><ChevronRight className="chev" size={20} /></Link>
              <Link to="/more" className="row-link"><BookOpen size={22} color="#59665D" aria-hidden /><span className="grow"><span className="ttl" style={{ fontSize: 17 }}>이용 안내 · 데이터 백업</span></span><ChevronRight className="chev" size={20} /></Link>
            </div>
          </section>
          <p className="xs muted" style={{ marginTop: 20 }}>
            현재 DB: 작물 {db.crops.length}종 · 병해충 {db.targets.length}개 · 농약 {db.products.length}개. 정보 검색 서비스이며 처방이 아닙니다.
          </p>
        </div>
      </div>
    </div>
  );
}

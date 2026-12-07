import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, BookOpen, Camera, ChevronRight, ClipboardList, Layers, Package, Scale, Search, Timer } from 'lucide-react';
import { BrandMark } from '../components/brand';
import { SearchInput } from '../components/ui';
import { CropPhoto } from '../components/product';
import { GroupChip, gvar } from '../components/moa';
import { db, findTarget, getProduct, groupOf } from '../data/repo';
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
  const returning = Boolean(last || recentCond);

  const brandPanel = (
    <section className="brand-panel" aria-labelledby="home-title">
      <h1 id="home-title" className="display">내 작물에 맞는 농약을 찾아보세요.</h1>
      <p className="lead-text">검색부터 방제 기록까지, 한곳에서.</p>
      <div style={{ marginTop: 16 }}>
        <SearchInput value={q} onChange={setQ} onSubmit={submit} onCamera={() => nav('/scan')} placeholder="농약 이름, 성분, 병해충" label="농약 이름, 성분, 병해충으로 검색" />
      </div>
      {prefs.recentQueries.length > 0 && !q && (
        <div className="chips" style={{ marginTop: 10 }} aria-label="최근 검색어">
          <span className="xs muted" style={{ alignSelf: 'center' }}>최근 검색</span>
          {prefs.recentQueries.slice(0, 4).map((r) => (
            <Link key={r} className="chip" to={`/search${qs({ q: r })}`} style={{ minHeight: 38, fontSize: 14.5, background: '#fff' }}>{r}</Link>
          ))}
        </div>
      )}
      <Link to="/moa" className="spectrum" style={{ textDecoration: 'none' }} aria-label={`작용기작 그룹 ${db.moaGroups.length}개 보기`}>
        <span className="bar" aria-hidden>{db.moaGroups.map((g) => <i key={g.id} style={{ background: g.color }} />)}</span>
        <span>작용기작 그룹 {db.moaGroups.length}개 · 색은 구분용</span>
      </Link>
    </section>
  );

  const recent = recentCond && (
    <div className="recent-strip">
      <CropPhoto name={recentCond.crop} size={48} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <span className="xs muted" style={{ display: 'block' }}>최근 찾은 작물·병해충</span>
        <b style={{ fontSize: 17, fontWeight: 650 }}>{recentCond.crop} · {recentCond.target}</b>
      </span>
      <span style={{ display: 'grid', justifyItems: 'end' }}>
        <Link className="link-btn" style={{ minHeight: 34, padding: '2px 0' }} to={`/results${qs(recentCond)}`}>바로 보기<ChevronRight size={16} aria-hidden /></Link>
        <Link className="link-btn" style={{ minHeight: 30, padding: '0', color: 'var(--muted)', fontWeight: 500, fontSize: 14 }} to={`/find${qs({ crop: recentCond.crop })}`}>다른 조건으로</Link>
      </span>
    </div>
  );

  const lastSpray = last && (
    <section className="last-spray" style={gvar(groupOf(lastProduct)?.color)} aria-label="지난번 방제">
      <div>
        <div className="eyebrow" style={{ margin: 0 }}>지난번 방제</div>
        <div className="when num">{formatKo(last.date)} · {last.crop}{last.field ? ` · ${last.field}` : ''} · {last.target}</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <span className="nm">{last.brandName}</span>
        {lastProduct && <GroupChip product={lastProduct} />}
      </div>
      <Link className="btn btn-secondary btn-block" to={`/alternatives${qs({ crop: last.crop, target: last.target, prev: last.productId })}`}><ArrowLeftRight size={19} aria-hidden />이 약과 다른 약 찾기</Link>
    </section>
  );

  const actions = (
    <div style={{ display: 'grid', gap: 8 }}>
      <Link to="/find" className="hero-card a">
        <span className="ic"><Search size={23} aria-hidden /></span>
        <span><span className="t">내 작물에 맞는 약 찾기</span><span className="d">작물과 병해충을 고르면 등록 약제를 보여 드립니다</span></span>
        <ChevronRight className="go" size={22} aria-hidden />
      </Link>
      <Link to={`/alternatives${recentCond ? qs(recentCond) : ''}`} className="hero-card b">
        <span className="ic"><ArrowLeftRight size={21} aria-hidden /></span>
        <span><span className="t">지난번과 다른 약 찾기</span><span className="d">작용기작 그룹이 다른 약을 먼저 보여 드립니다</span></span>
        <ChevronRight className="go chev" size={20} aria-hidden />
      </Link>
      <div className="tiles">
        <Link to="/compare" className="tile"><Scale size={21} aria-hidden />농약 비교하기</Link>
        <Link to="/scan" className="tile"><Camera size={21} aria-hidden />포장지로 찾기</Link>
        <Link to="/harvest" className="tile"><Timer size={21} aria-hidden />수확일로 찾기</Link>
        <Link to="/moa" className="tile"><Layers size={21} aria-hidden />농약 계열 보기</Link>
      </div>
    </div>
  );

  const manage = (
    <section>
      <h2 className="h-sec" style={{ marginBottom: 6 }}>나의 방제 관리</h2>
      <div className="divided status-rows">
        <Link to="/inventory" className="row-link">
          <span className="pic"><Package size={22} aria-hidden /></span>
          <span className="grow"><span className="ttl">내 농약 창고</span>{!inventory.length && <span className="sub">가진 농약을 넣어 두면 빠르게 찾을 수 있습니다</span>}</span>
          {inventory.length > 0 && <span className="val num">보유 농약 <b>{inventory.length}</b>개</span>}
          <ChevronRight className="chev" size={20} />
        </Link>
        <Link to="/records" className="row-link">
          <span className="pic"><ClipboardList size={22} aria-hidden /></span>
          <span className="grow"><span className="ttl">방제 기록</span>{!last && <span className="sub">사용한 농약을 기록해 두세요</span>}</span>
          {last && <span className="val num">최근 기록 {formatKo(last.date).replace(/ \(.\)$/, '')}</span>}
          <ChevronRight className="chev" size={20} />
        </Link>
      </div>
    </section>
  );

  return (
    <div className="page">
      <div className="home-top" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10 }}>
        <Link to="/" className="brand home-brand" aria-label="팜모아 홈">
          <BrandMark size={34} />
          <span><span className="brand-name" style={{ display: 'block' }}>팜모아</span><span className="brand-en" style={{ display: 'block' }}>FARM MOA</span></span>
        </Link>
        <Link to="/more" className="btn btn-ghost btn-sm" style={{ borderColor: 'transparent' }}><BookOpen size={19} aria-hidden />이용 안내</Link>
      </div>

      <div className="split home-split">
        <div style={{ display: 'grid', gap: 20, alignContent: 'start' }}>
          {brandPanel}
          {returning && <div className="mobile-only" style={{ display: 'grid', gap: 10 }}>{recent}{lastSpray}</div>}
          {actions}
        </div>
        <div style={{ display: 'grid', gap: 24, alignContent: 'start' }} className="home-right">
          {returning && <div className="desktop-only" style={{ display: 'grid', gap: 10 }}><h2 className="h-sec">최근 방제</h2>{recent}{lastSpray}</div>}
          {manage}
          <p className="xs muted" style={{ margin: 0 }}>
            현재 DB: 작물 {db.crops.length}종 · 병해충 {db.targets.length}개 · 농약 {db.products.length}개. 정보 검색 서비스이며 처방이 아닙니다.
          </p>
        </div>
      </div>
    </div>
  );
}

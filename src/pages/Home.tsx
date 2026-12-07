import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, CalendarDays, Camera, ChevronRight, CircleHelp, Layers, Package, Scale, Search, Timer } from 'lucide-react';
import { BrandMark } from '../components/brand';
import { SearchInput, Section } from '../components/ui';
import { MoaBadge } from '../components/moa';
import { db, getProduct } from '../data/repo';
import { useUserData, store } from '../store/useStore';
import { formatKo } from '../logic/dates';
import { qs } from '../hooks';

const TILES = [
  { to: '/find', t: '내 작물에 맞는 약 찾기', d: '작물·병해충 고르기', Icon: Search, primary: true },
  { to: '/alternatives', t: '지난번과 다른 약 찾기', d: '농약 계열 바꿔 쓰기', Icon: ArrowLeftRight },
  { to: '/compare', t: '농약 두 개 비교하기', d: '공통점·차이점', Icon: Scale },
  { to: '/scan', t: '포장지 찍어서 찾기', d: '사진으로 바로 찾기', Icon: Camera },
  { to: '/inventory', t: '내 농약 창고', d: '가진 농약 관리', Icon: Package },
  { to: '/records', t: '방제 달력', d: '뿌린 날 기록', Icon: CalendarDays },
];

export default function Home() {
  const [q, setQ] = useState('');
  const nav = useNavigate();
  const { records, prefs } = useUserData();
  const recent = [...records].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)).slice(0, 3);
  const submit = () => { if (q.trim()) { store.pushQuery(q); nav(`/search${qs({ q: q.trim() })}`); } };

  return (
    <div className="page">
      <div className="home-hero">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div className="brand">
            <BrandMark />
            <div>
              <div className="brand-name">팜모아</div>
              <div className="brand-en">FARM MOA</div>
            </div>
          </div>
          <Link to="/more" className="icon-btn" aria-label="이용 안내 및 데이터 백업"><CircleHelp size={26} /></Link>
        </div>
        <p className="h-sub" style={{ margin: '18px 0 14px', fontWeight: 650, color: 'var(--text-2)' }}>내 작물에 맞는 농약, 쉽고 정확하게.</p>
        <SearchInput value={q} onChange={setQ} onSubmit={submit} onCamera={() => nav('/scan')} placeholder="농약 이름, 성분, 병해충 검색" />
        {prefs.recentQueries.length > 0 && !q && (
          <div className="chips scroll" style={{ marginTop: 10 }} aria-label="최근 검색어">
            {prefs.recentQueries.slice(0, 6).map((r) => (
              <Link key={r} className="chip" to={`/search${qs({ q: r })}`} style={{ textDecoration: 'none', minHeight: 40, fontSize: 15 }}>{r}</Link>
            ))}
          </div>
        )}
      </div>

      <div className="home-grid" style={{ marginTop: 22 }}>
        {TILES.map(({ to, t, d, Icon, primary }) => (
          <Link key={to} to={to} className={`home-tile ${primary ? 'primary' : ''}`}>
            <span className="ic"><Icon size={24} aria-hidden /></span>
            <span><span className="t" style={{ display: 'block' }}>{t}</span><span className="d">{d}</span></span>
          </Link>
        ))}
      </div>

      <div className="list" style={{ marginTop: 12 }}>
        <Link to="/harvest" className="card tap" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px' }}>
          <Timer size={22} color="#216B45" aria-hidden />
          <span style={{ flex: 1, fontWeight: 700 }}>수확 날짜에 맞춰 약 고르기</span>
          <ChevronRight size={20} color="#59665D" />
        </Link>
        <Link to="/moa" className="card tap" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px' }}>
          <Layers size={22} color="#216B45" aria-hidden />
          <span style={{ flex: 1, fontWeight: 700 }}>농약 계열(작용기작) 한눈에 보기</span>
          <ChevronRight size={20} color="#59665D" />
        </Link>
      </div>

      {recent.length > 0 && (
        <Section title="최근 방제 기록" action={<Link className="link-btn" to="/records">전체 보기<ChevronRight size={18} /></Link>}>
          <div className="list">
            {recent.map((r) => {
              const p = getProduct(r.productId);
              return (
                <Link key={r.id} to={`/records${qs({ date: r.date })}`} className="card tap" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 800 }}>{r.brandName}</div>
                    <div className="muted small">{formatKo(r.date)} · {r.crop} {r.target}{r.field ? ` · ${r.field}` : ''}</div>
                  </div>
                  {p && <MoaBadge product={p} />}
                </Link>
              );
            })}
          </div>
        </Section>
      )}

      <p className="xs muted" style={{ marginTop: 28, textAlign: 'center' }}>
        현재 DB: 작물 {db.crops.length}종 · 방제대상 {db.targets.length}개 · 농약 {db.products.length}개 · <Link to="/more">이용 안내</Link>
      </p>
    </div>
  );
}

import { useEffect } from 'react';
import { createHashRouter, NavLink, Outlet, RouterProvider, ScrollRestoration, useLocation } from 'react-router-dom';
import { BookOpen, ClipboardList, House, Layers, Package, Search } from 'lucide-react';
import { ToastHost } from './components/ui';
import { BrandMark } from './components/brand';
import Home from './pages/Home';
import Find from './pages/Find';
import Results from './pages/Results';
import SearchPage from './pages/SearchPage';
import ProductDetail from './pages/ProductDetail';
import Alternatives from './pages/Alternatives';
import Compare from './pages/Compare';
import Scan from './pages/Scan';
import Harvest from './pages/Harvest';
import Inventory from './pages/Inventory';
import Records from './pages/Records';
import RecordForm from './pages/RecordForm';
import MoaMap from './pages/MoaMap';
import MoaGroupPage from './pages/MoaGroupPage';
import More from './pages/More';
import Verify from './pages/Verify';

const FIND_PATHS = ['/find', '/results', '/search', '/product', '/alternatives', '/compare', '/scan', '/harvest', '/moa'];

function BottomNavigation() {
  const { pathname } = useLocation();
  const findActive = FIND_PATHS.some((p) => pathname.startsWith(p));
  const items = [
    { to: '/', label: '홈', Icon: House, active: pathname === '/' || pathname.startsWith('/more') || pathname.startsWith('/verify') },
    { to: '/find', label: '농약 찾기', Icon: Search, active: findActive },
    { to: '/inventory', label: '내 농약', Icon: Package, active: pathname.startsWith('/inventory') },
    { to: '/records', label: '방제 기록', Icon: ClipboardList, active: pathname.startsWith('/records') },
  ];
  return (
    <nav className="bottom-nav" aria-label="주요 메뉴">
      <a href="#/" className="nav-brand"><BrandMark size={34} /><span>팜모아<span className="brand-en" style={{ display: 'block' }}>FARM MOA</span></span></a>
      <ul>
        {items.map(({ to, label, Icon, active }) => (
          <li key={to}>
            <NavLink to={to} className={() => (active ? 'active' : '')} aria-current={active ? 'page' : undefined}>
              <Icon size={24} strokeWidth={active ? 2.2 : 1.9} aria-hidden />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
      <div className="nav-foot">
        <a href="#/moa"><Layers size={19} aria-hidden />농약 계열 한눈에 보기</a>
        <a href="#/more"><BookOpen size={19} aria-hidden />이용 안내 · 데이터 백업</a>
        <small>정보 검색 서비스이며 처방이 아닙니다.</small>
      </div>
    </nav>
  );
}

function Layout() {
  const { pathname } = useLocation();
  useEffect(() => { document.title = pathname === '/' ? '팜모아 FARM MOA' : '팜모아'; }, [pathname]);
  return (
    <div className={`app ${pathname.startsWith('/product/') ? 'no-nav' : ''}`}>
      <main className="main"><Outlet /></main>
      <BottomNavigation />
      <ToastHost />
      <ScrollRestoration />
    </div>
  );
}

const router = createHashRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/find', element: <Find /> },
      { path: '/results', element: <Results /> },
      { path: '/search', element: <SearchPage /> },
      { path: '/product/:id', element: <ProductDetail /> },
      { path: '/alternatives', element: <Alternatives /> },
      { path: '/compare', element: <Compare /> },
      { path: '/scan', element: <Scan /> },
      { path: '/harvest', element: <Harvest /> },
      { path: '/inventory', element: <Inventory /> },
      { path: '/records', element: <Records /> },
      { path: '/records/new', element: <RecordForm /> },
      { path: '/records/:id/edit', element: <RecordForm /> },
      { path: '/moa', element: <MoaMap /> },
      { path: '/moa/:gid', element: <MoaGroupPage /> },
      { path: '/more', element: <More /> },
      { path: '/verify', element: <Verify /> },
      { path: '*', element: <Home /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}

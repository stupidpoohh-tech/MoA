import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Camera, ChevronRight, ClipboardList, Package, Search } from 'lucide-react';
import { allProducts, getProduct, registrationFor } from '../data/repo';
import { searchProducts } from '../logic/search';
import { useUserData } from '../store/useStore';
import { BottomSheet, SearchInput } from './ui';
import { MoaBadge } from './moa';
import { formatKo } from '../logic/dates';

type Tab = 'search' | 'inventory' | 'records';

/**
 * 농약 하나를 고르는 공통 시트. 상표명 검색 · 내 농약 창고 · 방제 기록 · 포장지 촬영.
 * 촬영은 /scan 으로 이동한 뒤 returnParam 으로 현재 화면에 돌아온다.
 */
export function ProductPicker({ open, onClose, onPick, title, returnParam, crop, target, excludeId, initialTab = 'search' }: {
  open: boolean; onClose: () => void; onPick: (productId: string) => void; title: string; returnParam: string; crop?: string | null; target?: string | null; excludeId?: string | null; initialTab?: Tab;
}) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [q, setQ] = useState('');
  const { inventory, records } = useUserData();
  const nav = useNavigate();
  const loc = useLocation();

  const list = useMemo(() => {
    const base = q.trim() ? searchProducts(allProducts(), q).map((h) => h.product) : allProducts();
    const reg = (id: string) => (crop && target && registrationFor(id, crop, target) ? 0 : 1);
    return [...base].filter((p) => p.id !== excludeId).sort((a, b) => reg(a.id) - reg(b.id));
  }, [q, crop, target, excludeId]);

  const recentRecords = useMemo(() => {
    const seen = new Set<string>();
    return [...records].sort((a, b) => b.date.localeCompare(a.date)).filter((r) => (seen.has(r.productId) || r.productId === excludeId ? false : (seen.add(r.productId), true))).slice(0, 12);
  }, [records, excludeId]);

  const pick = (id: string) => { onPick(id); onClose(); setQ(''); };
  const toScan = () => {
    const ret = `${loc.pathname}${loc.search}`;
    nav(`/scan?return=${encodeURIComponent(ret)}&param=${encodeURIComponent(returnParam)}`);
  };

  const Row = ({ id, sub }: { id: string; sub?: string }) => {
    const p = getProduct(id);
    if (!p) return <div className="card small muted">현재 DB에 없는 농약입니다({id}).</div>;
    const registered = crop && target ? !!registrationFor(id, crop, target) : null;
    return (
      <button type="button" className="target-item" onClick={() => pick(id)}>
        <span style={{ minWidth: 0, flex: 1 }}>
          <span className="nm" style={{ display: 'block' }}>{p.brandName}</span>
          <span className="sub">{sub ?? `${p.itemName}`}{registered === false ? ' · 이 작물·방제대상 미등록' : ''}</span>
        </span>
        <MoaBadge product={p} />
      </button>
    );
  };

  return (
    <BottomSheet open={open} onClose={onClose} title={title}>
      <div className="seg" role="tablist" style={{ marginBottom: 14 }}>
        <button role="tab" aria-pressed={tab === 'search'} onClick={() => setTab('search')}><Search size={17} />이름</button>
        <button role="tab" aria-pressed={tab === 'inventory'} onClick={() => setTab('inventory')}><Package size={17} />내 농약</button>
        <button role="tab" aria-pressed={tab === 'records'} onClick={() => setTab('records')}><ClipboardList size={17} />기록</button>
      </div>
      <button type="button" className="target-item" onClick={toScan} style={{ marginBottom: 14 }}>
        <span className="pic" style={{ background: 'var(--primary-light)', color: 'var(--primary)' }}><Camera size={26} /></span>
        <span><span className="nm" style={{ display: 'block' }}>포장지 찍어서 고르기</span><span className="sub">사진 속 글자로 찾아 드립니다</span></span>
        <ChevronRight className="chk" size={22} />
      </button>

      {tab === 'search' && (
        <div style={{ display: 'grid', gap: 10 }}>
          <SearchInput value={q} onChange={setQ} placeholder="상표명, 성분명으로 찾기" />
          {list.length === 0 && <p className="muted">‘{q}’에 맞는 농약이 현재 DB에 없습니다.</p>}
          {list.map((p) => <Row key={p.id} id={p.id} />)}
        </div>
      )}
      {tab === 'inventory' && (
        <div style={{ display: 'grid', gap: 10 }}>
          {inventory.length === 0 && <p className="muted">내 농약 창고가 비어 있습니다.</p>}
          {inventory.filter((i) => i.productId !== excludeId).map((i) => <Row key={i.id} id={i.productId} sub={i.memo || undefined} />)}
        </div>
      )}
      {tab === 'records' && (
        <div style={{ display: 'grid', gap: 10 }}>
          {recentRecords.length === 0 && <p className="muted">방제 기록이 없습니다.</p>}
          {recentRecords.map((r) => <Row key={r.id} id={r.productId} sub={`${formatKo(r.date)} · ${r.crop} ${r.target}`} />)}
        </div>
      )}
    </BottomSheet>
  );
}

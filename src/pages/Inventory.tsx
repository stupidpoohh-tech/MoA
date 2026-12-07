import { useEffect, useState } from 'react';
import { josa } from '../logic/text';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, CalendarPlus, FileText, Package, Pencil, Plus, Scale, Trash2 } from 'lucide-react';
import { db, getGroup, getProduct, registrationsOf } from '../data/repo';
import type { InventoryItem } from '../store/types';
import { MoaBadge } from '../components/moa';
import { ProductPicker } from '../components/ProductPicker';
import { BottomSheet, EmptyState, FilterChip, TopBar, showToast } from '../components/ui';
import { addToInventory, qs, useQueryState } from '../hooks';
import { store, useUserData } from '../store/useStore';

const USES = ['전체', '살균', '살충', '제초'] as const;

export default function Inventory() {
  const { inventory } = useUserData();
  const { get, set } = useQueryState();
  const [picker, setPicker] = useState(false);
  const [use, setUse] = useState<(typeof USES)[number]>('전체');
  const [ct, setCt] = useState('');
  const [moa, setMoa] = useState<string | null>(null);
  const [del, setDel] = useState<InventoryItem | null>(null);

  // 포장지 촬영에서 돌아왔을 때(add=제품ID) 창고에 추가
  const addParam = get('add');
  useEffect(() => {
    if (!addParam) return;
    const p = getProduct(addParam);
    if (p) { const r = addToInventory(p.id, p.brandName, p.registrationNo); showToast(r ? `${josa(p.brandName, '을/를')} 창고에 넣었습니다.` : `${josa(p.brandName, '은/는')} 이미 창고에 있습니다.`); }
    set({ add: null });
  }, [addParam, set]);

  const items = inventory.map((i) => ({ i, p: getProduct(i.productId) }));
  const groups = [...new Set(items.map((x) => x.p?.moaGroupId).filter(Boolean))] as string[];
  const ctxOptions = [...new Map(items.flatMap((x) => (x.p ? registrationsOf(x.p.id) : [])).map((r) => [`${r.crop}|${r.target}`, r])).keys()];

  const shown = items.filter(({ p }) => {
    if (use !== '전체' && p?.use !== use) return false;
    if (moa && p?.moaGroupId !== moa) return false;
    if (ct && !(p && registrationsOf(p.id).some((r) => `${r.crop}|${r.target}` === ct))) return false;
    return true;
  });

  return (
    <>
      <TopBar title="내 농약 창고" back={false} />
      <div className="page" style={{ paddingTop: 16 }}>
        <div className="kv-grid">
          <div className="kv"><div className="k">보유 농약</div><div className="v num">{inventory.length}개</div></div>
          <div className="kv"><div className="k">작용기작 그룹</div><div className="v num">{groups.length}종</div></div>
        </div>
        <button className="btn btn-primary btn-block" style={{ marginTop: 14 }} onClick={() => setPicker(true)}><Plus size={22} />보유 농약 추가하기</button>

        {inventory.length === 0 ? (
          <div style={{ marginTop: 20 }}>
            <EmptyState icon={<Package size={28} />} title="아직 넣어 둔 농약이 없습니다." action={<button className="btn btn-secondary" onClick={() => setPicker(true)}><Plus size={18} />첫 농약 넣기</button>}>
              창고에 넣어 두면 검색 결과에서 ‘내 농약만 보기’와 비교·기록을 바로 할 수 있습니다.
            </EmptyState>
          </div>
        ) : (
          <>
            <div className="chips scroll" style={{ marginTop: 18 }}>
              {USES.map((u) => <FilterChip key={u} pressed={use === u} onClick={() => setUse(u)}>{u === '전체' ? '전체' : `${u}제`} {u === '전체' ? inventory.length : items.filter((x) => x.p?.use === u).length}</FilterChip>)}
            </div>
            {groups.length > 1 && (
              <div className="chips scroll" style={{ marginTop: 8 }}>
                {groups.map((gid) => { const g = getGroup(gid)!; return <FilterChip key={gid} color={g.color} pressed={moa === gid} onClick={() => setMoa(moa === gid ? null : gid)}>{g.domesticCode} · {g.names[0]}</FilterChip>; })}
              </div>
            )}
            {ctxOptions.length > 1 && (
              <select className="select" style={{ marginTop: 10 }} value={ct} onChange={(e) => setCt(e.target.value)} aria-label="작물·방제대상으로 거르기">
                <option value="">모든 작물·방제대상</option>
                {ctxOptions.map((k) => <option key={k} value={k}>{k.replace('|', ' · ')}</option>)}
              </select>
            )}
            <div className="list" style={{ marginTop: 14 }}>
              {shown.map(({ i, p }) => <InventoryCard key={i.id} item={i} onDelete={() => setDel(i)} missing={!p} />)}
              {shown.length === 0 && <p className="muted">조건에 맞는 보유 농약이 없습니다.</p>}
            </div>
          </>
        )}
        <p className="xs muted" style={{ marginTop: 20 }}>창고 정보는 이 기기의 브라우저에만 저장됩니다. 브라우저 데이터를 지우면 사라지므로 <Link to="/more">백업</Link>을 권장합니다. 현재 DB 농약 {db.products.length}개 중에서 추가할 수 있습니다.</p>
      </div>

      <ProductPicker open={picker} onClose={() => setPicker(false)} title="보유 농약 추가" returnParam="add"
        onPick={(id) => { const p = getProduct(id)!; const r = addToInventory(p.id, p.brandName, p.registrationNo); showToast(r ? `${josa(p.brandName, '을/를')} 창고에 넣었습니다.` : `${josa(p.brandName, '은/는')} 이미 창고에 있습니다.`); }} />
      <BottomSheet open={!!del} onClose={() => setDel(null)} title="창고에서 뺄까요?">
        <p style={{ marginTop: 0 }}><b>{del?.brandName}</b>{del ? josa(del.brandName, '을/를').slice(del.brandName.length) : ''} 내 농약 창고에서 뺍니다. 방제 기록은 그대로 남습니다.</p>
        <div className="btn-row">
          <button className="btn btn-ghost" onClick={() => setDel(null)}>취소</button>
          <button className="btn btn-danger" onClick={() => { if (del) store.removeInventory(del.id); setDel(null); showToast('창고에서 뺐습니다.'); }}><Trash2 size={18} />빼기</button>
        </div>
      </BottomSheet>
    </>
  );
}

function InventoryCard({ item, onDelete, missing }: { item: InventoryItem; onDelete: () => void; missing: boolean }) {
  const p = getProduct(item.productId);
  const [editing, setEditing] = useState(false);
  const [memo, setMemo] = useState(item.memo);
  const reg = p ? registrationsOf(p.id)[0] : undefined;
  const ctx = qs({ crop: reg?.crop, target: reg?.target });
  return (
    <div className="card" style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 21, fontWeight: 800 }}>{item.brandName}</div>
          <div className="small muted">{p ? `${p.itemName} · ${p.use}제` : `현재 DB에서 찾을 수 없음 (${item.registrationNo ?? item.productId})`}</div>
        </div>
        {p && <MoaBadge product={p} />}
      </div>
      {editing ? (
        <div style={{ display: 'grid', gap: 8 }}>
          <textarea className="textarea" style={{ minHeight: 72 }} value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="예: 창고 선반 2칸, 반 병 남음" aria-label="메모" />
          <div className="btn-row"><button className="btn btn-ghost btn-sm" onClick={() => { setMemo(item.memo); setEditing(false); }}>취소</button><button className="btn btn-primary btn-sm" onClick={() => { store.updateInventory(item.id, { memo }); setEditing(false); }}>메모 저장</button></div>
        </div>
      ) : (
        <button className="link-btn" style={{ justifySelf: 'start', color: item.memo ? 'var(--text)' : undefined, fontWeight: item.memo ? 500 : 700 }} onClick={() => setEditing(true)}>
          <Pencil size={16} />{item.memo || '메모 남기기'}
        </button>
      )}
      {!missing && p && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
          <Link className="btn btn-secondary btn-sm" to={`/product/${encodeURIComponent(p.id)}${ctx}`}><FileText size={17} />상세정보</Link>
          <Link className="btn btn-secondary btn-sm" to={`/alternatives${qs({ crop: reg?.crop, target: reg?.target, prev: p.id })}`}><ArrowLeftRight size={17} />다른 농약</Link>
          <Link className="btn btn-secondary btn-sm" to={`/compare${qs({ a: p.id, crop: reg?.crop, target: reg?.target })}`}><Scale size={17} />비교하기</Link>
          <Link className="btn btn-secondary btn-sm" to={`/records/new${qs({ pid: p.id, crop: reg?.crop, target: reg?.target })}`}><CalendarPlus size={17} />방제 기록</Link>
        </div>
      )}
      <button className="btn btn-danger btn-sm" onClick={onDelete}><Trash2 size={17} />창고에서 빼기</button>
    </div>
  );
}

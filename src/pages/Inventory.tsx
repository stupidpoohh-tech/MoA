import { useEffect, useState } from 'react';
import { josa } from '../logic/text';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, CalendarPlus, MoreHorizontal, Package, Pencil, Plus, Scale, Trash2 } from 'lucide-react';
import { db, getGroup, getProduct, registrationsOf } from '../data/repo';
import type { InventoryItem } from '../store/types';
import { GroupChip, gvar } from '../components/moa';
import { formatKo } from '../logic/dates';
import type { SprayRecord } from '../store/types';
import { ProductPicker } from '../components/ProductPicker';
import { BottomSheet, EmptyState, FilterChip, TopBar, showToast, Metric } from '../components/ui';
import { useNavigate } from 'react-router-dom';
import { addToInventory, qs, useQueryState } from '../hooks';
import { store, useUserData } from '../store/useStore';

const USES = ['전체', '살균', '살충', '제초'] as const;

export default function Inventory() {
  const { inventory, records } = useUserData();
  const [menu, setMenu] = useState<InventoryItem | null>(null);
  const [memoOf, setMemoOf] = useState<InventoryItem | null>(null);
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

  const lastUse = (pid: string) => records.filter((r: SprayRecord) => r.productId === pid).map((r) => r.date).sort().pop();

  return (
    <>
      <TopBar title="내 농약 창고" back={false} />
      <div className="page narrow" style={{ paddingTop: 14 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'stretch' }}>
          <div className="stats" style={{ flex: 1 }}>
            <div><div className="k">보유 농약</div><Metric size="md" value={inventory.length} unit="개" /></div>
            <div>
              <div className="k">보유 그룹</div><Metric size="md" value={groups.length} unit="개" />
              {groups.length > 0 && <div className="gbar" aria-hidden>{groups.map((gid) => <i key={gid} style={{ background: getGroup(gid)?.color, flex: items.filter((x) => x.p?.moaGroupId === gid).length }} />)}</div>}
            </div>
          </div>
          <button className="btn btn-primary" style={{ flex: 'none', minHeight: 'auto' }} onClick={() => setPicker(true)} aria-label="보유 농약 추가하기"><Plus size={22} aria-hidden />추가</button>
        </div>

        {inventory.length === 0 ? (
          <div style={{ marginTop: 20 }}>
            <EmptyState icon={<Package size={28} />} title="아직 넣어 둔 농약이 없습니다." action={<button className="btn btn-primary" onClick={() => setPicker(true)}><Plus size={18} aria-hidden />첫 농약 넣기</button>}>
              창고에 넣어 두면 검색 결과에서 ‘내 농약만’ 보기와 비교·기록을 바로 할 수 있습니다.
            </EmptyState>
          </div>
        ) : (
          <>
            <div className="seg" style={{ marginTop: 16 }} aria-label="용도">
              {USES.map((u) => <button key={u} type="button" aria-pressed={use === u} onClick={() => setUse(u)}>{u === '전체' ? '전체' : `${u}제`} {u === '전체' ? inventory.length : items.filter((x) => x.p?.use === u).length}</button>)}
            </div>
            {(groups.length > 1 || ctxOptions.length > 1) && (
              <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
                {groups.length > 1 && (
                  <div className="chips" aria-label="작용기작 그룹">
                    {groups.map((gid) => { const g = getGroup(gid)!; return <FilterChip key={gid} color={g.color} pressed={moa === gid} onClick={() => setMoa(moa === gid ? null : gid)}>{g.domesticCode} 그룹</FilterChip>; })}
                  </div>
                )}
                {ctxOptions.length > 1 && (
                  <select className="select" value={ct} onChange={(e) => setCt(e.target.value)} aria-label="작물·병해충으로 거르기">
                    <option value="">모든 작물·병해충</option>
                    {ctxOptions.map((k) => <option key={k} value={k}>{k.replace('|', ' · ')}</option>)}
                  </select>
                )}
              </div>
            )}
            <div className="divided" style={{ marginTop: 12 }}>
              {shown.map(({ i, p }) => <InventoryRow key={i.id} item={i} lastUse={lastUse(i.productId)} onMenu={() => setMenu(i)} missing={!p} />)}
            </div>
            {shown.length === 0 && <p className="muted">조건에 맞는 보유 농약이 없습니다.</p>}
          </>
        )}
        <p className="xs muted" style={{ marginTop: 20 }}>창고 정보는 이 기기의 브라우저에만 저장됩니다. 브라우저 데이터를 지우면 사라지므로 <Link to="/more">백업</Link>을 권장합니다. 현재 DB 농약 {db.products.length}개 중에서 추가할 수 있습니다.</p>
      </div>

      <InventoryMenu item={menu} onClose={() => setMenu(null)} onMemo={(i) => { setMenu(null); setMemoOf(i); }} onDelete={(i) => { setMenu(null); setDel(i); }} />
      <MemoSheet item={memoOf} onClose={() => setMemoOf(null)} />
      <ProductPicker open={picker} onClose={() => setPicker(false)} title="보유 농약 추가" returnParam="add"
        onPick={(id) => { const p = getProduct(id)!; const r = addToInventory(p.id, p.brandName, p.registrationNo); showToast(r ? `${josa(p.brandName, '을/를')} 창고에 넣었습니다.` : `${josa(p.brandName, '은/는')} 이미 창고에 있습니다.`); }} />
      <BottomSheet open={!!del} onClose={() => setDel(null)} title="창고에서 뺄까요?">
        <p style={{ marginTop: 0 }}><b>{del?.brandName}</b>{del ? josa(del.brandName, '을/를').slice(del.brandName.length) : ''} 내 농약 창고에서 뺍니다. 방제 기록은 그대로 남습니다.</p>
        <div className="btn-row">
          <button className="btn btn-ghost" onClick={() => setDel(null)}>취소</button>
          <button className="btn btn-danger" onClick={() => { if (del) store.removeInventory(del.id); setDel(null); showToast('창고에서 뺐습니다.'); }}><Trash2 size={18} aria-hidden />빼기</button>
        </div>
      </BottomSheet>
    </>
  );
}

function InventoryRow({ item, lastUse, onMenu, missing }: { item: InventoryItem; lastUse?: string; onMenu: () => void; missing: boolean }) {
  const p = getProduct(item.productId);
  const reg = p ? registrationsOf(p.id)[0] : undefined;
  const ctx = qs({ crop: reg?.crop, target: reg?.target });
  return (
    <div className="rec inv-row" style={gvar(getGroup(p?.moaGroupId)?.color)}>
      <div className="top">
        {p ? (
          <Link to={`/product/${encodeURIComponent(p.id)}${ctx}`} style={{ textDecoration: 'none', minWidth: 0, flex: 1 }} aria-label={`${item.brandName} 상세정보`}>
            <div className="nm">{item.brandName}</div>
            <div className="meta">{p.itemName} · {p.use}제</div>
          </Link>
        ) : (
          <div style={{ minWidth: 0, flex: 1 }}><div className="nm">{item.brandName}</div><div className="small muted">현재 DB에서 찾을 수 없음 ({item.registrationNo ?? item.productId})</div></div>
        )}
        {p && <GroupChip product={p} />}
      </div>
      <div className="acts">
        <span className="meta" style={{ flex: 1, minWidth: 0 }}>최근 사용 <span className="num">{lastUse ? formatKo(lastUse).replace(/ \(.\)$/, '') : '기록 없음'}</span>{item.memo ? ` · ${item.memo}` : ''}</span>
        {!missing && p && <Link className="btn btn-secondary btn-sm" to={`/records/new${qs({ pid: p.id, crop: reg?.crop, target: reg?.target })}`}><CalendarPlus size={17} aria-hidden />방제 기록</Link>}
        <button className="icon-btn" style={{ width: 44, height: 44 }} onClick={onMenu} aria-label={`${item.brandName} 더보기`}><MoreHorizontal size={22} aria-hidden /></button>
      </div>
    </div>
  );
}

function InventoryMenu({ item, onClose, onMemo, onDelete }: { item: InventoryItem | null; onClose: () => void; onMemo: (i: InventoryItem) => void; onDelete: (i: InventoryItem) => void }) {
  const nav = useNavigate();
  const p = getProduct(item?.productId);
  const reg = p ? registrationsOf(p.id)[0] : undefined;
  return (
    <BottomSheet open={!!item} onClose={onClose} title={item?.brandName ?? ''}>
      <div className="menu">
        {p && <button onClick={() => { onClose(); nav(`/alternatives${qs({ crop: reg?.crop, target: reg?.target, prev: p.id })}`); }}><ArrowLeftRight size={20} aria-hidden />다른 작용기작 검색</button>}
        {p && <button onClick={() => { onClose(); nav(`/compare${qs({ a: p.id, crop: reg?.crop, target: reg?.target })}`); }}><Scale size={20} aria-hidden />농약 비교</button>}
        <button onClick={() => item && onMemo(item)}><Pencil size={20} aria-hidden />메모 수정</button>
        <button className="danger" onClick={() => item && onDelete(item)}><Trash2 size={20} aria-hidden />창고에서 빼기</button>
      </div>
    </BottomSheet>
  );
}

function MemoSheet({ item, onClose }: { item: InventoryItem | null; onClose: () => void }) {
  const [memo, setMemo] = useState('');
  useEffect(() => { setMemo(item?.memo ?? ''); }, [item]);
  return (
    <BottomSheet open={!!item} onClose={onClose} title="메모 수정">
      <textarea className="textarea" value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="예: 창고 선반 2칸, 반 병 남음" aria-label="메모" />
      <div className="btn-row" style={{ marginTop: 12 }}>
        <button className="btn btn-ghost" onClick={onClose}>취소</button>
        <button className="btn btn-primary" onClick={() => { if (item) store.updateInventory(item.id, { memo }); onClose(); showToast('메모를 저장했습니다.'); }}>메모 저장</button>
      </div>
    </BottomSheet>
  );
}

import { useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ArrowLeftRight, CalendarDays, History, Layers, SlidersHorizontal } from 'lucide-react';
import { findTarget, getGroup, getProduct, registrationsFor } from '../data/repo';
import { CropPhoto, ProductRow } from '../components/product';
import { AppliedChip, BottomSheet, EmptyState, SearchInput, TopBar, WarningNotice } from '../components/ui';
import { MoaGroupedView } from '../components/moaMap';
import { DateSelector } from '../components/DateSelector';
import { HarvestLine } from '../components/harvest';
import { ProductPicker } from '../components/ProductPicker';
import { qs, useOwned, useQueryState } from '../hooks';
import { filterByText } from '../logic/search';
import { evaluateHarvest } from '../logic/harvest';
import { formatKo, todayISO } from '../logic/dates';
import { useUserData, store } from '../store/useStore';
import { compareMoa, CROSS_RESISTANCE_NOTE, type Relation } from '../logic/moa';
import { Search } from 'lucide-react';

const REL_ORDER: Record<Relation, number> = { different: 0, check: 1, same: 2 };

export default function Results() {
  const { get, set } = useQueryState();
  const crop = get('crop');
  const target = get('target');
  const view = get('view') === 'map' ? 'map' : 'list';
  const moa = get('moa');
  const mine = get('mine') === '1';
  const used = get('used') === '1';
  const harvest = get('harvest');
  const okOnly = get('ok') === '1';
  const q = get('q') ?? '';
  const prev = getProduct(get('prev'));
  const [sheet, setSheet] = useState<null | 'harvest' | 'filter'>(null);
  const [picker, setPicker] = useState(false);
  const owned = useOwned();
  const { records } = useUserData();
  const today = todayISO();

  const base = useMemo(() => (crop && target ? registrationsFor(crop, target) : []), [crop, target]);
  if (!crop || !target) return <Navigate to="/find" replace />;
  const t = findTarget(crop, target);

  const usedIds = new Set(records.filter((r) => r.crop === crop).map((r) => r.productId));
  const lastUse = (pid: string) => { const d = records.filter((r) => r.crop === crop && r.productId === pid).map((r) => r.date).sort().pop(); return d ? formatKo(d).replace(/ \(.\)$/, '') : null; };
  const groupIds = [...new Set(base.map((x) => x.product.moaGroupId).filter(Boolean))] as string[];

  let items = filterByText(base, q);
  if (moa) items = items.filter((x) => x.product.moaGroupId === moa);
  if (mine) items = items.filter((x) => owned(x.product.id));
  if (used) items = items.filter((x) => usedIds.has(x.product.id));
  const enriched = items.map((x) => ({
    ...x,
    h: harvest ? evaluateHarvest(x.reg, harvest, today) : null,
    rel: prev && prev.id !== x.product.id ? compareMoa(prev, x.product, getGroup).relation : prev ? ('same' as Relation) : null,
  }));
  const shown = (okOnly ? enriched.filter((x) => x.h?.status === 'ok') : enriched)
    .sort((a, b) => (a.rel && b.rel ? REL_ORDER[a.rel] - REL_ORDER[b.rel] : 0));
  const ctx = qs({ crop, target });
  const keep = qs({ crop, target, prev: prev?.id, harvest });

  const applied: { label: string; clear: Record<string, null> }[] = [];
  if (q) applied.push({ label: `‘${q}’ 포함`, clear: { q: null } });
  if (moa) applied.push({ label: `${getGroup(moa)?.domesticCode ?? ''} 그룹만`, clear: { moa: null } });
  if (mine) applied.push({ label: '내 농약만', clear: { mine: null } });
  if (used) applied.push({ label: '이전에 쓴 약만', clear: { used: null } });
  if (okOnly) applied.push({ label: '일수 조건 충족만', clear: { ok: null } });
  const clearAll = { q: null, moa: null, mine: null, used: null, ok: null };

  const filterBody = (
    <>
      <div className="filter-group">
        <b>검색 결과에서 찾기</b>
        <SearchInput value={q} onChange={(v) => set({ q: v })} placeholder="상표명·성분으로 찾기" />
      </div>
      {groupIds.length > 0 && (
        <div className="filter-group">
          <b>작용기작 그룹</b>
          <div className="chips">
            <button type="button" className="chip" aria-pressed={!moa} onClick={() => set({ moa: null })}>전체</button>
            {groupIds.map((gid) => {
              const g = getGroup(gid)!;
              return (
                <button key={gid} type="button" className="chip" aria-pressed={moa === gid} onClick={() => set({ moa: moa === gid ? null : gid })}>
                  <span className="dot" style={{ background: moa === gid ? '#fff' : g.color }} aria-hidden />{g.domesticCode} 그룹
                </button>
              );
            })}
          </div>
          {groupIds.length === 1 && <span className="xs muted">현재 DB에서 이 조건의 약제는 모두 같은 그룹입니다.</span>}
        </div>
      )}
      <div className="filter-group">
        <b>내 기록</b>
        <label className="check-row"><input type="checkbox" checked={mine} onChange={(e) => set({ mine: e.target.checked ? '1' : null })} />내 농약 창고에 있는 약만</label>
        <label className="check-row"><input type="checkbox" checked={used} onChange={(e) => set({ used: e.target.checked ? '1' : null })} />이 작물에 기록한 적 있는 약만</label>
        {harvest && <label className="check-row"><input type="checkbox" checked={okOnly} onChange={(e) => set({ ok: e.target.checked ? '1' : null })} />수확 전 사용일수 조건 충족만</label>}
      </div>
    </>
  );

  const list = shown.length === 0 ? (
    base.length === 0 ? (
      <EmptyState icon={<Search size={26} />} title="현재 DB에서 해당 작물·방제대상의 등록정보를 확인할 수 없습니다." action={<Link className="btn btn-secondary" to={`/find${ctx}`}>조건 바꾸기</Link>}>
        실제 등록 농약이 없다는 뜻은 아닙니다. 최신 등록정보는 농약 라벨과 공식 자료로 확인해 주세요.
      </EmptyState>
    ) : (
      <EmptyState icon={<SlidersHorizontal size={26} />} title="필터에 맞는 약제가 없습니다." action={<button className="btn btn-secondary" onClick={() => set(clearAll)}>필터 모두 해제</button>} />
    )
  ) : view === 'map' ? (
    <MoaGroupedView products={shown.map((x) => x.product)} productLink={(p) => `/product/${encodeURIComponent(p.id)}${ctx}`} groupQuery={ctx} highlight={prev?.moaGroupId} />
  ) : (
    <div className="divided">
      {shown.map(({ product, reg, h, rel }) => (
        <ProductRow key={reg.id} product={product} reg={reg} to={`/product/${encodeURIComponent(product.id)}${ctx}`} owned={owned(product.id)}
          relation={prev ? (product.id === prev.id ? null : rel) : null}
          usedAt={lastUse(product.id)}
          extra={(prev && product.id === prev.id) || h ? <>
            {prev && product.id === prev.id && <span className="tag">지난번에 쓴 농약</span>}
            {h && <div style={{ marginTop: 6 }}><HarvestLine r={h} /></div>}
          </> : undefined} />
      ))}
    </div>
  );

  return (
    <>
      <TopBar title="검색 결과" />
      <div className="page">
        <div className="cond">
          <CropPhoto name={crop} size={48} />
          <span className="what">
            <b>{crop} · {target}</b>
            <span>현재 DB 등록 약제 {base.length}개{shown.length !== base.length ? ` 중 ${shown.length}개 표시` : ''}{t ? ` · ${t.type}` : ''}</span>
          </span>
          <Link className="btn btn-secondary btn-sm" to={`/find${keep}`}>변경</Link>
        </div>

        <div className="cond-btns">
          <button type="button" className={`cond-btn ${prev ? 'set' : ''}`} onClick={() => setPicker(true)}>
            <span className="l"><History size={15} aria-hidden />지난번에 쓴 농약</span>
            <span className="v">{prev ? prev.brandName : '고르기'}</span>
          </button>
          <button type="button" className={`cond-btn ${harvest ? 'set' : ''}`} onClick={() => setSheet('harvest')}>
            <span className="l"><CalendarDays size={15} aria-hidden />수확 예정일</span>
            <span className="v">{harvest ? formatKo(harvest) : '고르기'}</span>
          </button>
        </div>

        <div className="split aside-left" style={{ marginTop: 4 }}>
          <aside className="desktop-only sticky-col" aria-label="필터">
            <div className="box" style={{ marginTop: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <b style={{ fontSize: 18 }}>필터</b>
                {applied.length > 0 && <button className="link-btn" onClick={() => set(clearAll)}>모두 해제</button>}
              </div>
              {filterBody}
            </div>
          </aside>
          <div style={{ minWidth: 0 }}>
            <div className="toolbar">
              <div className="seg" aria-label="보기 방식">
                <button type="button" aria-pressed={view === 'list'} onClick={() => set({ view: null })}>약제 목록</button>
                <button type="button" aria-pressed={view === 'map'} onClick={() => set({ view: 'map' })}>작용기작별 보기</button>
              </div>
              <button type="button" className="filter-btn mobile-only" onClick={() => setSheet('filter')} aria-label={`필터${applied.length ? `, ${applied.length}개 적용 중` : ''}`}>
                <SlidersHorizontal size={19} aria-hidden />필터{applied.length > 0 && <span className="n">{applied.length}</span>}
              </button>
            </div>
            {applied.length > 0 && (
              <div className="chips" style={{ marginTop: 10 }} aria-label="적용된 필터">
                {applied.map((a) => <AppliedChip key={a.label} onRemove={() => set(a.clear)}>{a.label}</AppliedChip>)}
              </div>
            )}
            {prev && <p className="xs muted" style={{ margin: '10px 0 0' }}>{prev.brandName}({prev.domesticCode} 그룹)과의 작용기작 관계는 DB 기재 코드 기준이며 공식 자료 대조 전입니다. <button className="link-btn" style={{ minHeight: 32, padding: 0, fontSize: 14 }} onClick={() => set({ prev: null })}>지난번 농약 지우기</button></p>}

            <div style={{ marginTop: 8 }}>{list}</div>

            {groupIds.length === 1 && base.length > 1 && (
              <div style={{ marginTop: 14 }}>
                <WarningNotice tone="info">이 작물·병해충에 등록된 약제는 현재 DB에서 모두 같은 작용기작 그룹({getGroup(groupIds[0])?.domesticCode} 그룹)입니다. 번갈아 쓸 다른 계열 약은 공식 등록정보에서도 확인해 주세요.</WarningNotice>
              </div>
            )}

            <div className="divided" style={{ marginTop: 20 }}>
              <Link className="row-link" to={`/alternatives${qs({ crop, target, prev: prev?.id, harvest })}`}><ArrowLeftRight size={22} color="#245D40" aria-hidden /><span className="grow"><span className="ttl" style={{ fontSize: 17 }}>지난번과 다른 약 찾기</span></span></Link>
              <Link className="row-link" to={`/moa${ctx}`}><Layers size={22} color="#245D40" aria-hidden /><span className="grow"><span className="ttl" style={{ fontSize: 17 }}>농약 계열별 보기</span></span></Link>
            </div>
            <p className="xs muted" style={{ marginTop: 14 }}>{CROSS_RESISTANCE_NOTE}</p>
          </div>
        </div>
      </div>

      <BottomSheet open={sheet === 'filter'} onClose={() => setSheet(null)} title="필터">
        {filterBody}
        <div className="btn-row" style={{ marginTop: 12 }}>
          <button className="btn btn-ghost" onClick={() => set(clearAll)}>모두 해제</button>
          <button className="btn btn-primary" onClick={() => setSheet(null)}>약제 {shown.length}개 보기</button>
        </div>
      </BottomSheet>
      <BottomSheet open={sheet === 'harvest'} onClose={() => setSheet(null)} title="수확 예정일">
        <DateSelector value={harvest} onChange={(iso) => { set({ harvest: iso }); if (iso) store.setPrefs({ harvestDate: iso }); }} />
        <div className="btn-row" style={{ marginTop: 16 }}>
          {harvest && <button className="btn btn-ghost" onClick={() => { set({ harvest: null, ok: null }); setSheet(null); }}>날짜 지우기</button>}
          <button className="btn btn-primary" onClick={() => setSheet(null)}>적용</button>
        </div>
      </BottomSheet>
      <ProductPicker open={picker} onClose={() => setPicker(false)} onPick={(id) => set({ prev: id })} title="지난번에 쓴 농약" returnParam="prev" crop={crop} target={target} initialTab={records.length ? 'records' : 'search'} />
    </>
  );
}

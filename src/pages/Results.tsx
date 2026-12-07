import { useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ArrowLeftRight, CalendarDays, LayoutGrid, List, Pencil, Search } from 'lucide-react';
import { findTarget, getGroup, registrationsFor } from '../data/repo';
import { ProductCard } from '../components/product';
import { BottomSheet, EmptyState, FilterChip, SearchInput, TopBar, WarningNotice } from '../components/ui';
import { MoaGroupedView } from '../components/moaMap';
import { DateSelector } from '../components/DateSelector';
import { HarvestLine } from '../components/harvest';
import { qs, useOwned, useQueryState } from '../hooks';
import { filterByText } from '../logic/search';
import { evaluateHarvest } from '../logic/harvest';
import { formatKo, todayISO } from '../logic/dates';
import { useUserData, store } from '../store/useStore';
import { CROSS_RESISTANCE_NOTE } from '../logic/moa';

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
  const [sheet, setSheet] = useState(false);
  const owned = useOwned();
  const { records } = useUserData();
  const today = todayISO();

  const base = useMemo(() => (crop && target ? registrationsFor(crop, target) : []), [crop, target]);
  if (!crop || !target) return <Navigate to="/find" replace />;
  const t = findTarget(crop, target);

  const usedIds = new Set(records.filter((r) => r.crop === crop).map((r) => r.productId));
  const groupIds = [...new Set(base.map((x) => x.product.moaGroupId).filter(Boolean))] as string[];

  let items = filterByText(base, q);
  if (moa) items = items.filter((x) => x.product.moaGroupId === moa);
  if (mine) items = items.filter((x) => owned(x.product.id));
  if (used) items = items.filter((x) => usedIds.has(x.product.id));
  const withH = items.map((x) => ({ ...x, h: harvest ? evaluateHarvest(x.reg, harvest, today) : null }));
  const shown = okOnly ? withH.filter((x) => x.h?.status === 'ok') : withH;
  const ctx = qs({ crop, target });

  return (
    <>
      <TopBar title="검색 결과" />
      <div className="page" style={{ paddingTop: 16 }}>
        <div className="context-bar">
          <div className="what">
            <b>{crop} · {target}</b>
            <div>{t?.type ?? ''} · 등록 약제 {base.length}개{shown.length !== base.length ? ` 중 ${shown.length}개 표시` : ''}</div>
          </div>
          <Link className="btn btn-secondary btn-sm" to={`/find${ctx}`}><Pencil size={16} />조건 변경</Link>
        </div>

        <div style={{ marginTop: 14 }}>
          <SearchInput value={q} onChange={(v) => set({ q: v })} placeholder="결과 안에서 상표명·성분 찾기" />
        </div>

        <div className="chips scroll" style={{ marginTop: 12 }} aria-label="필터">
          <FilterChip pressed={!!harvest} onClick={() => setSheet(true)}><CalendarDays size={17} />{harvest ? `수확 ${formatKo(harvest)}` : '수확 예정일'}</FilterChip>
          <FilterChip pressed={mine} onClick={() => set({ mine: mine ? null : '1' })}>내 농약만</FilterChip>
          <FilterChip pressed={used} onClick={() => set({ used: used ? null : '1' })}>이전에 쓴 약</FilterChip>
          {groupIds.length > 1 && groupIds.map((gid) => {
            const g = getGroup(gid)!;
            return <FilterChip key={gid} color={g.color} pressed={moa === gid} onClick={() => set({ moa: moa === gid ? null : gid })}>{g.domesticCode} · {g.internationalCodes.join('/') || '국제 미확인'}</FilterChip>;
          })}
        </div>

        {harvest && (
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12, fontWeight: 700 }}>
            <input type="checkbox" checked={okOnly} onChange={(e) => set({ ok: e.target.checked ? '1' : null })} style={{ width: 22, height: 22 }} />
            일수 조건을 충족하는 약만 보기
          </label>
        )}

        <div className="seg" style={{ marginTop: 14 }}>
          <button type="button" aria-pressed={view === 'list'} onClick={() => set({ view: null })}><List size={18} />목록</button>
          <button type="button" aria-pressed={view === 'map'} onClick={() => set({ view: 'map' })}><LayoutGrid size={18} />작용기작별</button>
        </div>

        <div style={{ marginTop: 16 }}>
          {shown.length === 0 ? (
            base.length === 0 ? (
              <EmptyState icon={<Search size={26} />} title="해당 조건의 약제가 현재 DB에 없습니다." action={<Link className="btn btn-secondary" to={`/find${ctx}`}>조건 바꾸기</Link>}>
                실제 등록 농약이 없다는 뜻은 아닙니다. 최신 등록정보는 농약 라벨과 공식 자료로 확인해 주세요.
              </EmptyState>
            ) : (
              <EmptyState icon={<Search size={26} />} title="필터에 맞는 약제가 없습니다." action={<button className="btn btn-secondary" onClick={() => set({ q: null, moa: null, mine: null, used: null, ok: null })}>필터 모두 해제</button>} />
            )
          ) : view === 'map' ? (
            <MoaGroupedView products={shown.map((x) => x.product)} productLink={(p) => `/product/${encodeURIComponent(p.id)}${ctx}`} groupQuery={ctx} />
          ) : (
            <div className="list">
              {shown.map(({ product, reg, h }) => (
                <ProductCard key={reg.id} product={product} reg={reg} to={`/product/${encodeURIComponent(product.id)}${ctx}`} owned={owned(product.id)}
                  extra={usedIds.has(product.id) ? <span className="tag">이전에 사용</span> : null}
                  footer={h ? <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}><HarvestLine r={h} /></div> : null} />
              ))}
            </div>
          )}
        </div>

        {groupIds.length === 1 && base.length > 1 && (
          <div style={{ marginTop: 14 }}>
            <WarningNotice tone="info">이 작물·방제대상에 등록된 약제는 현재 DB에서 모두 같은 작용기작 그룹({getGroup(groupIds[0])?.domesticCode})입니다.</WarningNotice>
          </div>
        )}

        <div className="btn-row" style={{ marginTop: 18 }}>
          <Link className="btn btn-secondary" to={`/alternatives${ctx}`}><ArrowLeftRight size={18} />지난번과 다른 약 찾기</Link>
          <Link className="btn btn-secondary" to={`/moa${ctx}`}><LayoutGrid size={18} />작용기작 지도</Link>
        </div>
        <p className="xs muted" style={{ marginTop: 16 }}>{CROSS_RESISTANCE_NOTE}</p>
      </div>

      <BottomSheet open={sheet} onClose={() => setSheet(false)} title="수확 예정일">
        <DateSelector value={harvest} onChange={(iso) => { set({ harvest: iso }); if (iso) store.setPrefs({ harvestDate: iso }); }} />
        <div className="btn-row" style={{ marginTop: 16 }}>
          {harvest && <button className="btn btn-ghost" onClick={() => { set({ harvest: null, ok: null }); setSheet(false); }}>날짜 지우기</button>}
          <button className="btn btn-primary" onClick={() => setSheet(false)}>적용</button>
        </div>
      </BottomSheet>
    </>
  );
}

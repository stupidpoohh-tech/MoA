import { Link } from 'react-router-dom';
import { Pencil } from 'lucide-react';
import { registrationsFor } from '../data/repo';
import { evaluateHarvest, harvestLabel, type HarvestStatus } from '../logic/harvest';
import { todayISO } from '../logic/dates';
import { DateSelector } from '../components/DateSelector';
import { HarvestLine } from '../components/harvest';
import { ProductCard } from '../components/product';
import { EmptyState, FilterChip, Section, TopBar, WarningNotice } from '../components/ui';
import { qs, useOwned, useQueryState } from '../hooks';
import { store, useUserData } from '../store/useStore';
import { CalendarDays } from 'lucide-react';

const ORDER: HarvestStatus[] = ['ok', 'check', 'no'];

export default function Harvest() {
  const { get, set } = useQueryState();
  const { prefs } = useUserData();
  const crop = get('crop');
  const target = get('target');
  const harvest = get('harvest') ?? prefs.harvestDate;
  const only = get('only') as HarvestStatus | null;
  const owned = useOwned();
  const today = todayISO();
  const valid = harvest && harvest >= today ? harvest : null;

  const items = crop && target && valid ? registrationsFor(crop, target).map((x) => ({ ...x, h: evaluateHarvest(x.reg, valid, today) })) : [];
  const ctx = qs({ crop, target });

  return (
    <>
      <TopBar title="수확 날짜에 맞춰 찾기" />
      <div className="page" style={{ paddingTop: 16 }}>
        <p className="muted" style={{ marginTop: 0 }}>농약마다 <b style={{ color: 'var(--text)' }}>수확 며칠 전까지</b> 쓸 수 있는지 정해져 있습니다. 수확 날짜를 알려주시면 오늘 뿌린다고 가정하고 일수 조건을 확인해 드립니다.</p>

        <div className="step-label" style={{ marginTop: 8 }}><b>1</b>작물·방제대상</div>
        {crop && target ? (
          <div className="context-bar" style={{ marginTop: 10 }}>
            <div className="what"><b>{crop} · {target}</b></div>
            <Link className="btn btn-secondary btn-sm" to={`/find${qs({ crop, target, next: 'harvest' })}`}><Pencil size={16} />변경</Link>
          </div>
        ) : (
          <Link className="btn btn-primary btn-block" style={{ marginTop: 10 }} to={`/find${qs({ next: 'harvest' })}`}>작물·방제대상 고르기</Link>
        )}

        <div className="step-label" style={{ marginTop: 24 }}><b>2</b>수확 예정일</div>
        <div className="card" style={{ marginTop: 10 }}>
          <DateSelector value={valid} onChange={(iso) => { set({ harvest: iso }); if (iso) store.setPrefs({ harvestDate: iso }); }} />
        </div>

        {crop && target && valid && (
          <>
            <div className="chips" style={{ marginTop: 20 }}>
              <FilterChip pressed={!only} onClick={() => set({ only: null })}>전체 {items.length}</FilterChip>
              {ORDER.map((s) => {
                const n = items.filter((x) => x.h.status === s).length;
                return <FilterChip key={s} pressed={only === s} onClick={() => set({ only: only === s ? null : s })}>{harvestLabel[s]} {n}</FilterChip>;
              })}
            </div>
            {ORDER.filter((s) => !only || only === s).map((s) => {
              const list = items.filter((x) => x.h.status === s);
              if (!list.length) return null;
              return (
                <Section key={s} title={`${harvestLabel[s]} (${list.length})`}>
                  <div className="list">
                    {list.map(({ product, reg, h }) => (
                      <ProductCard key={reg.id} product={product} reg={reg} owned={owned(product.id)} to={`/product/${encodeURIComponent(product.id)}${ctx}`}
                        footer={<div style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}><HarvestLine r={h} /></div>} />
                    ))}
                  </div>
                </Section>
              );
            })}
            {items.length === 0 && <div style={{ marginTop: 16 }}><EmptyState icon={<CalendarDays size={26} />} title="해당 조건의 약제가 현재 DB에 없습니다." /></div>}
            <div style={{ marginTop: 18 }}>
              <WarningNotice>수확 전 사용일수만 비교한 결과입니다. 일수 조건을 충족해도 사용 가능하거나 안전하다는 뜻은 아닙니다. 최대 사용 횟수, 희석배수, 주의사항을 함께 확인하고 라벨을 따라 주세요.</WarningNotice>
            </div>
          </>
        )}
      </div>
    </>
  );
}

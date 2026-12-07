import { Link } from 'react-router-dom';
import { CalendarDays, TriangleAlert } from 'lucide-react';
import { registrationsFor } from '../data/repo';
import { evaluateHarvest, harvestLabel, type HarvestStatus } from '../logic/harvest';
import { diffDays, formatKo, todayISO } from '../logic/dates';
import { DateSelector } from '../components/DateSelector';
import { HarvestLine } from '../components/harvest';
import { CropPhoto, ProductRow } from '../components/product';
import { EmptyState, TopBar } from '../components/ui';
import { qs, useOwned, useQueryState } from '../hooks';
import { store, useUserData } from '../store/useStore';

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
      <div className="page narrow">
        {crop && target ? (
          <div className="cond">
            <CropPhoto name={crop} size={48} />
            <span className="what"><b>{crop} · {target}</b><span>작물·병해충</span></span>
            <Link className="btn btn-secondary btn-sm" to={`/find${qs({ crop, target, next: 'harvest', harvest: valid })}`}>변경</Link>
          </div>
        ) : (
          <div style={{ paddingTop: 16 }}>
            <h2 className="question">어떤 작물에 어떤 병해충이 발생했나요?</h2>
            <Link className="btn btn-primary btn-block" to={`/find${qs({ next: 'harvest', harvest: valid })}`}>작물·병해충 고르기</Link>
          </div>
        )}

        <section className="section" style={{ marginTop: 20 }}>
          {valid ? (
            <div className="dday" aria-label={`수확까지 ${diffDays(today, valid)}일 남음`}>
              <div className="eyebrow" style={{ margin: 0 }}>수확까지</div>
              <div className="d num">D-{diffDays(today, valid)}</div>
              <div className="when">{formatKo(valid, true).replace(/ \(.\)$/, '')} 예정</div>
            </div>
          ) : <h2 className="question">수확까지 며칠 남았나요?</h2>}
          <DateSelector value={valid} onChange={(iso) => { set({ harvest: iso }); if (iso) store.setPrefs({ harvestDate: iso }); }} />
        </section>

        {crop && target && valid && (
          <>
            <div className="chips" style={{ marginTop: 24 }} aria-label="결과 거르기">
              <button type="button" className="chip" aria-pressed={!only} onClick={() => set({ only: null })}>전체 {items.length}</button>
              {ORDER.map((s) => {
                const n = items.filter((x) => x.h.status === s).length;
                return <button key={s} type="button" className="chip" aria-pressed={only === s} onClick={() => set({ only: only === s ? null : s })}>{s === 'ok' ? '충족' : s === 'no' ? '미충족' : '확인 필요'} {n}</button>;
              })}
            </div>
            {ORDER.filter((s) => !only || only === s).map((s) => {
              const list = items.filter((x) => x.h.status === s);
              if (!list.length) return null;
              return (
                <section key={s} className="section" style={{ marginTop: 22 }}>
                  <h2 className="h-sub" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span className={`hdot ${s}`} aria-hidden />{harvestLabel[s]} <span className="muted num">{list.length}</span></h2>
                  <div className="divided" style={{ marginTop: 6 }}>
                    {list.map(({ product, reg, h }) => (
                      <ProductRow key={reg.id} product={product} reg={reg} owned={owned(product.id)} to={`/product/${encodeURIComponent(product.id)}${ctx}`}
                        extra={<HarvestLine r={h} />} />
                    ))}
                  </div>
                </section>
              );
            })}
            {items.length === 0 && <div style={{ marginTop: 16 }}><EmptyState icon={<CalendarDays size={26} />} title="현재 DB에서 해당 작물·방제대상의 등록정보를 확인할 수 없습니다." /></div>}
            <section className="section">
              <div className="caution">
                <h3><TriangleAlert size={22} aria-hidden />이렇게 계산했습니다</h3>
                <p style={{ margin: 0 }}><b>오늘 {formatKo(today)}에 뿌린다고 가정</b>하고 수확 전 사용일수만 비교했습니다.</p>
                <p className="small" style={{ margin: '6px 0 0' }}>조건을 충족해도 사용 가능하거나 안전하다는 뜻은 아닙니다. 최대 사용 횟수, 품종별 사용 제한, 희석배수, 주의사항을 함께 확인하고 라벨을 따라 주세요.</p>
              </div>
            </section>
          </>
        )}
      </div>
    </>
  );
}

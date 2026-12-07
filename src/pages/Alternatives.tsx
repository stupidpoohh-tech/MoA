import { useState } from 'react';
import { josa } from '../logic/text';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, CalendarDays, CircleCheck, CircleHelp, Pencil, Repeat } from 'lucide-react';
import { getGroup, getProduct, registrationFor, registrationsFor } from '../data/repo';
import { compareMoa, CROSS_RESISTANCE_NOTE, relationLabel, VERIFY_NOTE, type Relation } from '../logic/moa';
import { evaluateHarvest } from '../logic/harvest';
import { formatKo, todayISO } from '../logic/dates';
import { ProductCard } from '../components/product';
import { MoaBadge, VerificationTag } from '../components/moa';
import { ProductPicker } from '../components/ProductPicker';
import { BottomSheet, EmptyState, FilterChip, Section, TopBar, WarningNotice } from '../components/ui';
import { DateSelector } from '../components/DateSelector';
import { HarvestLine } from '../components/harvest';
import { qs, useOwned, useQueryState } from '../hooks';
import { useUserData } from '../store/useStore';

const ORDER: Relation[] = ['different', 'check', 'same'];
const ICON = { different: CircleCheck, check: CircleHelp, same: Repeat };

export default function Alternatives() {
  const { get, set } = useQueryState();
  const crop = get('crop');
  const target = get('target');
  const prevId = get('prev');
  const harvest = get('harvest');
  const okOnly = get('ok') === '1';
  const [picker, setPicker] = useState(false);
  const [dateSheet, setDateSheet] = useState(false);
  const owned = useOwned();
  const { records } = useUserData();
  const prev = getProduct(prevId);
  const ctx = qs({ crop, target });

  const recentHere = [...records].filter((r) => r.crop === crop && r.target === target).sort((a, b) => b.date.localeCompare(a.date));
  const quick = [...new Map(recentHere.map((r) => [r.productId, r])).values()].slice(0, 4);

  const candidates = crop && target && prev
    ? registrationsFor(crop, target)
        .filter((x) => x.product.id !== prev.id)
        .map((x) => ({ ...x, cmp: compareMoa(prev, x.product, getGroup), h: harvest ? evaluateHarvest(x.reg, harvest, todayISO()) : null }))
        .filter((x) => !okOnly || x.h?.status === 'ok')
    : [];
  const prevReg = prev && crop && target ? registrationFor(prev.id, crop, target) : undefined;

  return (
    <>
      <TopBar title="지난번과 다른 약 찾기" />
      <div className="page" style={{ paddingTop: 16 }}>
        <p className="muted" style={{ marginTop: 0 }}>같은 계열 약을 계속 쓰면 약이 잘 듣지 않게 될 수 있습니다. 지난번에 쓴 약과 <b style={{ color: 'var(--text)' }}>작용기작(농약 계열)</b>이 다른 약을 먼저 보여 드립니다.</p>

        <div className="step-label" style={{ marginTop: 8 }}><b>1</b>작물·방제대상</div>
        {crop && target ? (
          <div className="context-bar" style={{ marginTop: 10 }}>
            <div className="what"><b>{crop} · {target}</b></div>
            <Link className="btn btn-secondary btn-sm" to={`/find${qs({ crop, target, next: 'alternatives', prev: prevId })}`}><Pencil size={16} />변경</Link>
          </div>
        ) : (
          <Link className="btn btn-primary btn-block" style={{ marginTop: 10 }} to={`/find${qs({ next: 'alternatives', prev: prevId })}`}>작물·방제대상 고르기</Link>
        )}

        <div className="step-label" style={{ marginTop: 24 }}><b>2</b>지난번에 쓴 농약</div>
        {prev ? (
          <div className="card" style={{ marginTop: 10, display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 22, fontWeight: 800 }}>{prev.brandName}</div>
                <div className="muted small">{prev.activeIngredient} · {prev.moaName}</div>
              </div>
              <MoaBadge product={prev} size="lg" />
            </div>
            <div className="small num">국내 코드 <b>{prev.domesticCode}</b> · 국제 코드 <b>{prev.mapping.internationalCode ?? '미확인'}</b></div>
            {crop && target && !prevReg && <WarningNotice tone="info">이 농약은 현재 DB에서 {crop} · {target}에 등록정보가 없습니다. 작용기작 비교만 참고하세요.</WarningNotice>}
            <button className="btn btn-ghost btn-sm" onClick={() => setPicker(true)}>다른 농약으로 바꾸기</button>
          </div>
        ) : (
          <div style={{ marginTop: 10, display: 'grid', gap: 10 }}>
            {quick.length > 0 && (
              <>
                <div className="small muted">최근 이 작물·방제대상에 기록한 농약</div>
                <div className="chips">{quick.map((r) => <FilterChip key={r.id} pressed={false} onClick={() => set({ prev: r.productId })}>{r.brandName} · {formatKo(r.date)}</FilterChip>)}</div>
              </>
            )}
            <button className="btn btn-primary btn-block" onClick={() => setPicker(true)}>지난번 농약 고르기</button>
            <div className="small muted">상표명 검색, 포장지 촬영, 내 농약 창고, 방제 기록에서 고를 수 있습니다.</div>
          </div>
        )}

        {prev && crop && target && (
          <>
            <div className="chips" style={{ marginTop: 20 }}>
              <FilterChip pressed={!!harvest} onClick={() => setDateSheet(true)}><CalendarDays size={17} />{harvest ? `수확 ${formatKo(harvest)}` : '수확 예정일로 거르기'}</FilterChip>
              {harvest && <FilterChip pressed={okOnly} onClick={() => set({ ok: okOnly ? null : '1' })}>일수 조건 충족만</FilterChip>}
            </div>
            {ORDER.map((rel) => {
              const list = candidates.filter((c) => c.cmp.relation === rel);
              const Ic = ICON[rel];
              if (rel !== 'different' && list.length === 0) return null;
              return (
                <Section key={rel} title={<span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}><Ic size={22} color={rel === 'different' ? '#1F7A45' : rel === 'check' ? '#B45309' : '#59665D'} />{relationLabel[rel]} ({list.length})</span>}>
                  {rel === 'same' && <p className="small muted" style={{ marginTop: -6 }}>지난번과 같은 계열이라 이어서 쓰면 저항성 관리에 불리할 수 있습니다.</p>}
                  {list.length === 0 ? (
                    <EmptyState icon={<ArrowLeftRight size={26} />} title="다른 작용기작의 약제가 현재 DB에 없습니다.">
                      {crop} · {target}에 등록된 약제 중 {josa(prev.brandName, '과/와')} 작용기작 그룹이 다른 약제가 현재 DB에 없습니다{okOnly ? '(수확일 필터 적용 중)' : ''}. 실제 등록 농약이 없다는 뜻은 아니며, DB가 보강되면 이곳에 표시됩니다.
                    </EmptyState>
                  ) : (
                    <div className="list">
                      {list.map(({ product, reg, cmp, h }) => (
                        <ProductCard key={reg.id} product={product} reg={reg} owned={owned(product.id)}
                          to={`/product/${encodeURIComponent(product.id)}${ctx}`}
                          footer={
                            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10, display: 'grid', gap: 8 }}>
                              <div className="small">{cmp.reasons.join(' ')}</div>
                              {h && <HarvestLine r={h} />}
                              <Link className="link-btn" to={`/compare${qs({ a: prev.id, b: product.id, crop, target })}`}>{josa(prev.brandName, '과/와')} 자세히 비교</Link>
                            </div>
                          } />
                      ))}
                    </div>
                  )}
                </Section>
              );
            })}
            <div style={{ marginTop: 20, display: 'grid', gap: 10 }}>
              <WarningNotice>{CROSS_RESISTANCE_NOTE}</WarningNotice>
              <div className="small muted" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><VerificationTag group={getGroup(prev.moaGroupId)} />{VERIFY_NOTE}</div>
            </div>
          </>
        )}
      </div>

      <ProductPicker open={picker} onClose={() => setPicker(false)} onPick={(id) => set({ prev: id })} title="지난번에 쓴 농약" returnParam="prev" crop={crop} target={target} />
      <BottomSheet open={dateSheet} onClose={() => setDateSheet(false)} title="수확 예정일">
        <DateSelector value={harvest} onChange={(iso) => set({ harvest: iso })} />
        <div className="btn-row" style={{ marginTop: 16 }}>
          {harvest && <button className="btn btn-ghost" onClick={() => { set({ harvest: null, ok: null }); setDateSheet(false); }}>날짜 지우기</button>}
          <button className="btn btn-primary" onClick={() => setDateSheet(false)}>적용</button>
        </div>
      </BottomSheet>
    </>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, CalendarDays, CircleHelp, ExternalLink, History, Repeat, TriangleAlert } from 'lucide-react';
import { getGroup, getProduct, groupOf, registrationFor, registrationsFor } from '../data/repo';
import { compareMoa, CROSS_RESISTANCE_NOTE, VERIFY_NOTE, type Relation } from '../logic/moa';
import { evaluateHarvest } from '../logic/harvest';
import { formatKo, todayISO } from '../logic/dates';
import { josa } from '../logic/text';
import { CropPhoto, ProductRow } from '../components/product';
import { BASIS, GroupChip, GroupNode, VerificationTag, gvar } from '../components/moa';
import { ProductPicker } from '../components/ProductPicker';
import { BottomSheet, Fold, TopBar, WarningNotice } from '../components/ui';
import { DateSelector } from '../components/DateSelector';
import { HarvestLine } from '../components/harvest';
import { qs, useOwned, useQueryState } from '../hooks';
import { useUserData } from '../store/useStore';

export const OFFICIAL_URL = 'https://psis.rda.go.kr/';
const ORDER: Relation[] = ['different', 'check', 'same'];
const TITLE: Record<Relation, string> = { different: '지난번과 다른 작용기작', check: '비교 확인이 필요한 약', same: '지난번과 같은 작용기작' };
const ICON = { different: ArrowLeftRight, check: CircleHelp, same: Repeat };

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
  const diff = candidates.filter((c) => c.cmp.relation === 'different');
  const diffGroups = new Set(diff.map((c) => c.product.moaGroupId)).size;

  return (
    <>
      <TopBar title="지난번과 다른 약 찾기" />
      <div className="page narrow">
        {/* 조건 블록 */}
        {crop && target ? (
          <div className="cond">
            <CropPhoto name={crop} size={48} />
            <span className="what"><b>{crop} · {target}</b><span>작물·병해충</span></span>
            <Link className="btn btn-secondary btn-sm" to={`/find${qs({ crop, target, next: 'alternatives', prev: prevId, harvest })}`}>변경</Link>
          </div>
        ) : (
          <div style={{ paddingTop: 16 }}>
            <h2 className="question">어떤 작물에 어떤 병해충이 발생했나요?</h2>
            <Link className="btn btn-primary btn-block" to={`/find${qs({ next: 'alternatives', prev: prevId })}`}>작물·병해충 고르기</Link>
          </div>
        )}

        {prev ? (
          <section className="prev-hero" style={gvar(groupOf(prev)?.color)} aria-label="지난번에 쓴 농약">
            <div className="row">
              <GroupNode product={prev} size="lg" />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="eyebrow" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 5 }}><History size={14} aria-hidden />지난번에 쓴 농약</div>
                <div className="nm">{prev.brandName}</div>
                <GroupChip product={prev} />
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPicker(true)} aria-label={`지난번에 쓴 농약 ${prev.brandName}, 바꾸기`}>바꾸기</button>
            </div>
            {crop && target && (
              <button type="button" className={`cond-btn ${harvest ? 'set' : ''}`} onClick={() => setDateSheet(true)} style={{ width: '100%', minHeight: 50 }}>
                <span className="l"><CalendarDays size={15} aria-hidden />수확 예정일</span>
                <span className="v">{harvest ? formatKo(harvest) : '고르기'}</span>
              </button>
            )}
          </section>
        ) : (
          <div style={{ marginTop: 18, display: 'grid', gap: 10 }}>
            <h2 className="question" style={{ marginBottom: 0 }}>지난번에 쓴 농약은 무엇인가요?</h2>
            {quick.length > 0 && (
              <>
                <div className="small muted">최근 이 작물·병해충에 기록한 농약</div>
                <div className="chips">{quick.map((r) => <button key={r.id} type="button" className="chip" aria-pressed={false} onClick={() => set({ prev: r.productId })}>{r.brandName} · {formatKo(r.date)}</button>)}</div>
              </>
            )}
            <button className="btn btn-primary btn-block" onClick={() => setPicker(true)}>지난번 농약 고르기</button>
            <div className="small muted">상표명 검색, 포장지 촬영, 내 농약 창고, 방제 기록에서 고를 수 있습니다.</div>
          </div>
        )}

        {prev && crop && target && !prevReg && <div style={{ marginTop: 10 }}><WarningNotice tone="info">현재 DB에서 {prev.brandName}의 {crop} · {target} 등록정보를 확인할 수 없습니다. 작용기작 비교만 참고해 주세요.</WarningNotice></div>}

        {prev && crop && target && (
          <>
            <section className={`alt-summary ${diff.length === 0 ? 'none' : ''}`} aria-live="polite">
              <div className="cnt-line"><span>다른 작용기작 그룹</span><span className="metric md"><b>{diffGroups}</b><span>개</span></span>{diff.length > 0 && <span className="muted small">· 약제 {diff.length}개</span>}</div>
              {diff.length === 0 && (
                <>
                  <p style={{ margin: '6px 0 0', fontSize: 16.5, fontWeight: 600 }}>현재 DB에서는 다른 그룹의 약제를 찾지 못했습니다.</p>
                  <p className="small muted" style={{ margin: '2px 0 12px' }}>공식 등록정보에서 추가로 확인할 수 있습니다.</p>
                  <a className="btn btn-secondary btn-sm" href={OFFICIAL_URL} target="_blank" rel="noreferrer">공식 등록정보 확인<ExternalLink size={16} aria-hidden /></a>
                </>
              )}
              <div className="basis" style={{ marginTop: 10 }}>{BASIS}</div>
              {okOnly && <div className="xs muted" style={{ marginTop: 4 }}>수확 전 사용일수 조건 충족 약만 보는 중</div>}
            </section>

            {ORDER.map((rel) => {
              const list = candidates.filter((c) => c.cmp.relation === rel);
              const Ic = ICON[rel];
              if (list.length === 0) return null;
              return (
                <section key={rel} className="section alt-sec" style={rel === 'different' ? undefined : gvar(rel === 'same' ? groupOf(prev)?.color : undefined)}>
                  <h2 className="h-sec" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Ic size={22} aria-hidden color={rel === 'same' ? '#8a3f05' : '#5B665E'} />{TITLE[rel]} <span className="muted num" style={{ fontWeight: 600 }}>{list.length}</span></h2>
                  {rel === 'same' && <p className="small muted" style={{ margin: '4px 0 0' }}>이어서 쓰면 저항성 관리에 불리할 수 있습니다.</p>}
                  {(
                    <div className="divided" style={{ marginTop: 6 }}>
                      {list.map(({ product, reg, cmp, h }) => (
                        <ProductRow key={reg.id} product={product} reg={reg} owned={owned(product.id)} relation={rel}
                          to={`/product/${encodeURIComponent(product.id)}${ctx}`}
                          extra={<>
                            <div className="small muted">{cmp.reasons[0]}</div>
                            {h && <div style={{ marginTop: 6 }}><HarvestLine r={h} /></div>}
                          </>} />
                      ))}
                    </div>
                  )}
                  {(
                    <div className="chips" style={{ marginTop: 8 }}>
                      {list.map(({ product }) => <Link key={product.id} className="link-btn" to={`/compare${qs({ a: prev.id, b: product.id, crop, target })}`}>{josa(prev.brandName, '과/와')} {product.brandName} 자세히 비교</Link>)}
                    </div>
                  )}
                </section>
              );
            })}

            <section className="section">
              <div className="caution">
                <h3><TriangleAlert size={22} aria-hidden />교차저항성 예외</h3>
                <p style={{ margin: 0 }}>작용기작 그룹이 달라도 저항성이 함께 나타날 수 있고, 같아도 나타나지 않을 수 있습니다.</p>
              </div>
              <div style={{ marginTop: 12 }}>
                <Fold title="판단 기준 자세히 보기">
                  <p className="small" style={{ marginTop: 0 }}>{CROSS_RESISTANCE_NOTE}</p>
                  <p className="small">국내 코드가 같으면 같은 그룹, 국내·국제 코드가 모두 다르고 연결이 확인되면 다른 그룹으로 봅니다. 국제 코드가 확인되지 않았거나 하위 그룹 관계인 경우에는 ‘비교 확인 필요’로 표시합니다.</p>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><VerificationTag group={getGroup(prev.moaGroupId)} /><span className="xs muted">{VERIFY_NOTE}</span></div>
                </Fold>
              </div>
            </section>
          </>
        )}
      </div>

      <ProductPicker open={picker} onClose={() => setPicker(false)} onPick={(id) => set({ prev: id })} title="지난번에 쓴 농약" returnParam="prev" crop={crop} target={target} initialTab={records.length ? 'records' : 'search'} />
      <BottomSheet open={dateSheet} onClose={() => setDateSheet(false)} title="수확 예정일">
        <DateSelector value={harvest} onChange={(iso) => set({ harvest: iso })} />
        <label className="check-row" style={{ marginTop: 8 }}><input type="checkbox" checked={okOnly} disabled={!harvest} onChange={(e) => set({ ok: e.target.checked ? '1' : null })} />수확 전 사용일수 조건 충족 약만 보기</label>
        <div className="btn-row" style={{ marginTop: 12 }}>
          {harvest && <button className="btn btn-ghost" onClick={() => { set({ harvest: null, ok: null }); setDateSheet(false); }}>날짜 지우기</button>}
          <button className="btn btn-primary" onClick={() => setDateSheet(false)}>적용</button>
        </div>
      </BottomSheet>
    </>
  );
}

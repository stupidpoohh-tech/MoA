import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, CalendarDays, ChevronLeft, ChevronRight, ClipboardList, List, Pencil, Plus, Repeat, SlidersHorizontal, Trash2 } from 'lucide-react';
import { getGroup, getProduct } from '../data/repo';
import type { SprayRecord } from '../store/types';
import { findRepeats, type RepeatNotice } from '../logic/records';
import { formatKo, pad, todayISO } from '../logic/dates';
import { GroupChip } from '../components/moa';
import { AppliedChip, BottomSheet, EmptyState, Fold, Section, TopBar, showToast } from '../components/ui';
import { qs, useQueryState } from '../hooks';
import { store, useUserData } from '../store/useStore';

const WD = ['일', '월', '화', '수', '목', '금', '토'];
const groupOfPid = (pid: string) => getProduct(pid)?.moaGroupId;

export default function Records() {
  const { records } = useUserData();
  const { get, set } = useQueryState();
  const today = todayISO();
  const sel = get('date') ?? today;
  const month = get('m') ?? sel.slice(0, 7);
  const f = { crop: get('fc') ?? '', field: get('ff') ?? '', target: get('ft') ?? '', season: get('fs') ?? '' };
  const [del, setDel] = useState<SprayRecord | null>(null);
  const [fsheet, setFsheet] = useState(false);
  const view = get('v') === 'cal' ? 'cal' : 'list';

  const filtered = records.filter((r) => (!f.crop || r.crop === f.crop) && (!f.field || r.field === f.field) && (!f.target || r.target === f.target) && (!f.season || r.season === f.season));
  const repeats = useMemo(() => findRepeats(records, groupOfPid), [records]);
  const byDate = new Map<string, SprayRecord[]>();
  for (const r of filtered) { if (!byDate.has(r.date)) byDate.set(r.date, []); byDate.get(r.date)!.push(r); }

  const [y, m] = month.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const startPad = first.getDay();
  const daysIn = new Date(y, m, 0).getDate();
  const cells: (string | null)[] = [...Array(startPad).fill(null), ...Array.from({ length: daysIn }, (_, i) => `${y}-${pad(m)}-${pad(i + 1)}`)];
  while (cells.length % 7) cells.push(null);
  const moveMonth = (d: number) => { const t = new Date(y, m - 1 + d, 1); set({ m: `${t.getFullYear()}-${pad(t.getMonth() + 1)}` }); };

  const opts = (k: keyof SprayRecord) => [...new Set(records.map((r) => String(r[k] ?? '')).filter(Boolean))].sort();
  const chrono = [...filtered].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
  const counts = [...chrono.reduce((acc, r) => acc.set(r.productId, { n: (acc.get(r.productId)?.n ?? 0) + 1, name: r.brandName }), new Map<string, { n: number; name: string }>())].sort((a, b) => b[1].n - a[1].n);
  const dayList = byDate.get(sel) ?? [];
  const dates = [...byDate.keys()].sort().reverse();

  // 작물 + 구역 + 방제대상 + 시즌별 작용기작 사용 흐름
  const chains = new Map<string, SprayRecord[]>();
  for (const r of chrono) { const k = [r.crop, r.field || '', r.target, r.season || ''].join('|'); if (!chains.has(k)) chains.set(k, []); chains.get(k)!.push(r); }

  const applied: { label: string; key: string }[] = [];
  if (f.crop) applied.push({ label: `작물: ${f.crop}`, key: 'fc' });
  if (f.field) applied.push({ label: `구역: ${f.field}`, key: 'ff' });
  if (f.target) applied.push({ label: `병해충: ${f.target}`, key: 'ft' });
  if (f.season) applied.push({ label: `시즌: ${f.season}`, key: 'fs' });

  const calendar = (
    <div>
      <div className="cal">
        <div className="cal-head">
          <button className="icon-btn" aria-label="이전 달" onClick={() => moveMonth(-1)}><ChevronLeft size={26} /></button>
          <b className="num">{y}년 {m}월</b>
          <button className="icon-btn" aria-label="다음 달" onClick={() => moveMonth(1)}><ChevronRight size={26} /></button>
        </div>
        <div className="cal-grid" role="grid" aria-label={`${y}년 ${m}월 방제 달력`}>
          {WD.map((w, i) => <div key={w} className={`wd ${i === 0 ? 'sun' : ''}`}>{w}</div>)}
          {cells.map((d, i) => d ? (
            <button key={d} className={`cal-day ${d === today ? 'today' : ''}`} aria-pressed={d === sel} onClick={() => set({ date: d })}
              aria-label={`${formatKo(d)}${byDate.get(d) ? `, 기록 ${byDate.get(d)!.length}건` : ''}`}>
              <span className="num">{Number(d.slice(8))}</span>
              {byDate.get(d) && <span className="dots">{byDate.get(d)!.slice(0, 3).map((r) => <i key={r.id} style={{ background: d === sel ? undefined : getGroup(groupOfPid(r.productId))?.color }} />)}</span>}
            </button>
          ) : <span key={`e${i}`} />)}
        </div>
      </div>
      <div className="section-head" style={{ marginTop: 16 }}>
        <h2 className="h-sub">{formatKo(sel, true)}</h2>
        <Link className="link-btn" to={`/records/new${qs({ date: sel })}`}><Plus size={18} aria-hidden />이 날 기록</Link>
      </div>
      {dayList.length ? <div className="divided">{dayList.map((r) => <SprayRecordCard key={r.id} r={r} rep={repeats.get(r.id)} onDelete={() => setDel(r)} />)}</div> : <p className="muted" style={{ margin: 0 }}>이 날 기록이 없습니다.</p>}
    </div>
  );

  const listView = (
    <div>
      {dates.length === 0 && records.length > 0 && <p className="muted">조건에 맞는 기록이 없습니다.</p>}
      {dates.map((d) => (
        <div key={d}>
          <div className="date-head">{formatKo(d, true)}</div>
          <div className="divided">{byDate.get(d)!.map((r) => <SprayRecordCard key={r.id} r={r} rep={repeats.get(r.id)} onDelete={() => setDel(r)} />)}</div>
        </div>
      ))}
    </div>
  );

  return (
    <>
      <TopBar title="방제 기록" back={false} right={<Link className="btn btn-primary btn-sm" to={`/records/new${qs({ date: view === 'cal' ? sel : null })}`}><Plus size={18} aria-hidden />기록 추가</Link>} />
      <div className="page" style={{ paddingTop: 14 }}>
        {records.length === 0 ? (
          <EmptyState icon={<ClipboardList size={28} />} title="아직 방제 기록이 없습니다." action={<Link className="btn btn-primary" to="/records/new"><Plus size={18} aria-hidden />사용한 농약 기록하기</Link>}>
            뿌린 날과 농약을 남겨 두면 같은 계열을 연속으로 썼는지 한눈에 볼 수 있습니다.
          </EmptyState>
        ) : (
          <>
            <div className="toolbar" style={{ marginTop: 0 }}>
              <div className="seg mobile-only" aria-label="보기 방식">
                <button type="button" aria-pressed={view === 'list'} onClick={() => set({ v: null })}><List size={18} aria-hidden />기록 목록</button>
                <button type="button" aria-pressed={view === 'cal'} onClick={() => set({ v: 'cal' })}><CalendarDays size={18} aria-hidden />달력</button>
              </div>
              <span className="desktop-only" style={{ flex: 1 }} />
              <button type="button" className="filter-btn" onClick={() => setFsheet(true)} aria-label={`필터${applied.length ? `, ${applied.length}개 적용 중` : ''}`}>
                <SlidersHorizontal size={19} aria-hidden />필터{applied.length > 0 && <span className="n">{applied.length}</span>}
              </button>
            </div>
            {applied.length > 0 && <div className="chips" style={{ marginTop: 10 }}>{applied.map((a) => <AppliedChip key={a.key} onRemove={() => set({ [a.key]: null })}>{a.label}</AppliedChip>)}</div>}

            <div className="split" style={{ marginTop: 6 }}>
              <div className={view === 'cal' ? '' : 'desktop-only'} style={{ minWidth: 0 }}>{calendar}</div>
              <div className={view === 'list' ? '' : 'desktop-only'} style={{ minWidth: 0 }}>{listView}</div>
            </div>

            <Section title="작용기작 사용 흐름">
              <p className="small muted" style={{ margin: '0 0 6px' }}>작물·구역·병해충·시즌이 같은 기록을 날짜순으로 이었습니다.</p>
              <div className="divided">
                {[...chains.entries()].map(([k, list]) => {
                  const [c, fld, tg, ss] = k.split('|');
                  let streak = 1; let maxStreak = 1;
                  for (let i = 1; i < list.length; i++) { const g = groupOfPid(list[i].productId); if (g && g === groupOfPid(list[i - 1].productId)) { streak++; maxStreak = Math.max(maxStreak, streak); } else streak = 1; }
                  return (
                    <div key={k} className="rec">
                      <b style={{ fontSize: 17 }}>{c} · {tg}{fld ? ` · ${fld}` : ''}{ss ? ` · ${ss}` : ''}</b>
                      <div className="chain">
                        {list.map((r, i) => (
                          <span key={r.id} style={{ display: 'contents' }}>
                            {i > 0 && <ChevronRight className="arrow" size={18} aria-hidden />}
                            <span className="chain-step">{getProduct(r.productId) ? <GroupChip product={getProduct(r.productId)} /> : <span className="grp">미확인</span>}<small>{formatKo(r.date)} {r.brandName}</small></span>
                          </span>
                        ))}
                      </div>
                      {maxStreak > 1 && <div className="small" style={{ color: 'var(--warning-text)', fontWeight: 700 }}><Repeat size={15} style={{ verticalAlign: -2 }} aria-hidden />{` 같은 작용기작 그룹을 연속 ${maxStreak}회 기록했습니다.`}</div>}
                    </div>
                  );
                })}
              </div>
              <p className="xs muted">기록된 정보만으로 표시하며 실제 저항성 발생 여부를 진단하지 않습니다.</p>
            </Section>

            <div className="section">
              <Fold title="농약별 사용 횟수" count={`${counts.length}종`}>
                <dl className="rows">{counts.map(([pid, c]) => <div key={pid}><dt style={{ color: 'var(--text)' }}>{c.name}</dt><dd className="num" style={{ textAlign: 'right' }}>{c.n}회</dd></div>)}</dl>
                <p className="xs muted">현재 거르기 조건에 해당하는 기록 기준입니다. 등록된 최대 사용 횟수는 농약 상세정보에서 확인하세요.</p>
              </Fold>
            </div>
          </>
        )}
      </div>

      <BottomSheet open={fsheet} onClose={() => setFsheet(false)} title="기록 거르기">
        <div className="form-grid">
          <label className="field"><span>작물</span><select className="select" value={f.crop} onChange={(e) => set({ fc: e.target.value })}><option value="">모든 작물</option>{opts('crop').map((o) => <option key={o}>{o}</option>)}</select></label>
          <label className="field"><span>재배 구역</span><select className="select" value={f.field} onChange={(e) => set({ ff: e.target.value })}><option value="">모든 구역</option>{opts('field').map((o) => <option key={o}>{o}</option>)}</select></label>
          <label className="field"><span>병해충</span><select className="select" value={f.target} onChange={(e) => set({ ft: e.target.value })}><option value="">모든 병해충</option>{opts('target').map((o) => <option key={o}>{o}</option>)}</select></label>
          <label className="field"><span>재배 시즌</span><select className="select" value={f.season} onChange={(e) => set({ fs: e.target.value })}><option value="">모든 시즌</option>{opts('season').map((o) => <option key={o}>{o}</option>)}</select></label>
        </div>
        <div className="btn-row" style={{ marginTop: 16 }}>
          <button className="btn btn-ghost" onClick={() => set({ fc: null, ff: null, ft: null, fs: null })}>모두 해제</button>
          <button className="btn btn-primary" onClick={() => setFsheet(false)}>기록 {filtered.length}건 보기</button>
        </div>
      </BottomSheet>
      <BottomSheet open={!!del} onClose={() => setDel(null)} title="기록을 지울까요?">
        <p style={{ marginTop: 0 }}>{del && `${formatKo(del.date)} ${del.brandName} 기록을 지웁니다. 되돌릴 수 없습니다.`}</p>
        <div className="btn-row">
          <button className="btn btn-ghost" onClick={() => setDel(null)}>취소</button>
          <button className="btn btn-danger" onClick={() => { if (del) store.removeRecord(del.id); setDel(null); showToast('기록을 지웠습니다.'); }}><Trash2 size={18} />지우기</button>
        </div>
      </BottomSheet>
    </>
  );
}

export function SprayRecordCard({ r, rep, onDelete, showDate }: { r: SprayRecord; rep?: RepeatNotice; onDelete: () => void; showDate?: boolean }) {
  const p = getProduct(r.productId);
  return (
    <div className="rec">
      <div className="top">
        <div style={{ minWidth: 0 }}>
          {showDate && <div className="small muted">{formatKo(r.date, true)}</div>}
          <Link to={p ? `/product/${encodeURIComponent(p.id)}${qs({ crop: r.crop, target: r.target })}` : '#'} className="nm">{r.brandName}</Link>
          <div className="small muted">{r.crop}{r.field ? ` · ${r.field}` : ''} · {r.target}{r.season ? ` · ${r.season}` : ''}</div>
        </div>
        {p && <GroupChip product={p} />}
      </div>
      {r.memo && <div className="small">{r.memo}</div>}
      {rep && <div className="small" style={{ color: 'var(--warning-text)', fontWeight: 700 }}><Repeat size={15} style={{ verticalAlign: -2 }} aria-hidden />{` 직전 기록과 같은 그룹 · 같은 계열 연속 ${rep.streak}회째`}</div>}
      <div className="acts">
        <Link className="btn btn-secondary btn-sm" to={`/alternatives${qs({ crop: r.crop, target: r.target, prev: r.productId })}`}><ArrowLeftRight size={17} aria-hidden />다른 약 찾기</Link>
        <span style={{ flex: 1 }} />
        <Link className="icon-btn" to={`/records/${encodeURIComponent(r.id)}/edit`} aria-label="기록 수정"><Pencil size={20} aria-hidden /></Link>
        <button className="icon-btn" style={{ color: 'var(--text-2)' }} aria-label="기록 지우기" onClick={onDelete}><Trash2 size={20} aria-hidden /></button>
      </div>
    </div>
  );
}

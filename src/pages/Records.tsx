import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, ChevronLeft, ChevronRight, ClipboardList, Pencil, Plus, Repeat, Trash2 } from 'lucide-react';
import { getGroup, getProduct } from '../data/repo';
import type { SprayRecord } from '../store/types';
import { findRepeats, type RepeatNotice } from '../logic/records';
import { formatKo, pad, todayISO } from '../logic/dates';
import { MoaBadge } from '../components/moa';
import { BottomSheet, EmptyState, Section, TopBar, showToast } from '../components/ui';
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
  const recent = [...chrono].reverse().slice(0, 10);
  const counts = [...chrono.reduce((acc, r) => acc.set(r.productId, { n: (acc.get(r.productId)?.n ?? 0) + 1, name: r.brandName }), new Map<string, { n: number; name: string }>())].sort((a, b) => b[1].n - a[1].n);
  const dayList = byDate.get(sel) ?? [];

  return (
    <>
      <TopBar title="방제 기록" back={false} right={<Link className="btn btn-primary btn-sm" to={`/records/new${qs({ date: sel })}`}><Plus size={18} />기록</Link>} />
      <div className="page" style={{ paddingTop: 16 }}>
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

        {records.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8, marginTop: 12 }}>
            <select className="select" value={f.crop} onChange={(e) => set({ fc: e.target.value })} aria-label="작물로 거르기"><option value="">모든 작물</option>{opts('crop').map((o) => <option key={o}>{o}</option>)}</select>
            <select className="select" value={f.field} onChange={(e) => set({ ff: e.target.value })} aria-label="재배 구역으로 거르기"><option value="">모든 구역</option>{opts('field').map((o) => <option key={o}>{o}</option>)}</select>
            <select className="select" value={f.target} onChange={(e) => set({ ft: e.target.value })} aria-label="방제대상으로 거르기"><option value="">모든 방제대상</option>{opts('target').map((o) => <option key={o}>{o}</option>)}</select>
            <select className="select" value={f.season} onChange={(e) => set({ fs: e.target.value })} aria-label="재배 시즌으로 거르기"><option value="">모든 시즌</option>{opts('season').map((o) => <option key={o}>{o}</option>)}</select>
          </div>
        )}

        <Section title={formatKo(sel)} action={<Link className="link-btn" to={`/records/new${qs({ date: sel })}`}><Plus size={18} />이 날 기록</Link>}>
          {dayList.length ? <div className="list">{dayList.map((r) => <SprayRecordCard key={r.id} r={r} rep={repeats.get(r.id)} onDelete={() => setDel(r)} />)}</div> : <p className="muted" style={{ margin: 0 }}>이 날 기록이 없습니다.</p>}
        </Section>

        {records.length === 0 ? (
          <div style={{ marginTop: 24 }}>
            <EmptyState icon={<ClipboardList size={28} />} title="아직 방제 기록이 없습니다." action={<Link className="btn btn-primary" to={`/records/new${qs({ date: sel })}`}><Plus size={18} />첫 기록 남기기</Link>}>
              뿌린 날과 농약을 남겨 두면 같은 계열을 연속으로 썼는지 한눈에 볼 수 있습니다.
            </EmptyState>
          </div>
        ) : (
          <>
            <Section title="작용기작 사용 순서">
              <p className="small muted" style={{ marginTop: -6 }}>같은 작물·재배 구역에서 날짜순으로 이어 본 계열입니다. 색과 코드가 같으면 같은 작용기작 그룹입니다.</p>
              <div className="timeline">
                {chrono.map((r) => {
                  const g = getGroup(groupOfPid(r.productId));
                  const rep = repeats.get(r.id);
                  return (
                    <div key={r.id} className="tl-item" style={{ ['--g' as string]: g?.color }}>
                      <div className="rail"><i /><span /></div>
                      <div className="body">
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                          <b>{formatKo(r.date, true)}</b>
                          <span className="tag">{g ? `${g.domesticCode} · ${g.internationalCodes.join('/') || '?'}` : '코드 미확인'}</span>
                        </div>
                        <div className="small">{r.brandName} · {r.crop}{r.field ? ` ${r.field}` : ''} · {r.target}</div>
                        {rep && <div className="small" style={{ color: 'var(--warning)', fontWeight: 700, marginTop: 2 }}><Repeat size={14} style={{ verticalAlign: -2 }} /> 같은 작용기작 연속 {rep.streak}회째</div>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Section>

            <Section title="농약별 사용 횟수">
              <div className="card" style={{ padding: '4px 16px' }}>
                <dl className="rows">{counts.map(([pid, c]) => <div key={pid}><dt style={{ color: 'var(--text)' }}>{c.name}</dt><dd className="num" style={{ textAlign: 'right' }}>{c.n}회</dd></div>)}</dl>
              </div>
              <p className="xs muted">현재 거르기 조건에 해당하는 기록 기준입니다. 등록된 최대 사용 횟수는 농약 상세정보에서 확인하세요.</p>
            </Section>

            <Section title="최근 기록">
              <div className="list">{recent.map((r) => <SprayRecordCard key={r.id} r={r} rep={repeats.get(r.id)} onDelete={() => setDel(r)} showDate />)}</div>
            </Section>
            <p className="xs muted" style={{ marginTop: 16 }}>연속 사용 안내는 기록된 정보만으로 표시하며 실제 저항성 발생 여부를 진단하지 않습니다.</p>
          </>
        )}
      </div>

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
    <div className="card" style={{ display: 'grid', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          {showDate && <div className="small muted">{formatKo(r.date, true)}</div>}
          <Link to={p ? `/product/${encodeURIComponent(p.id)}${qs({ crop: r.crop, target: r.target })}` : '#'} style={{ fontSize: 20, fontWeight: 800, textDecoration: 'none' }}>{r.brandName}</Link>
          <div className="small muted">{r.crop} · {r.target}{r.field ? ` · ${r.field}` : ''}{r.season ? ` · ${r.season}` : ''}</div>
        </div>
        {p && <MoaBadge product={p} />}
      </div>
      {r.memo && <div className="small">{r.memo}</div>}
      {rep && <div className="notice warn" style={{ padding: '10px 12px' }}><Repeat size={18} /><div className="small">직전 기록과 같은 작용기작 그룹({getGroup(rep.groupId)?.domesticCode})입니다. 같은 계열 연속 {rep.streak}회째 기록입니다.</div></div>}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8 }}>
        <Link className="btn btn-secondary btn-sm" to={`/alternatives${qs({ crop: r.crop, target: r.target, prev: r.productId })}`}><ArrowLeftRight size={17} />다른 농약</Link>
        <Link className="btn btn-secondary btn-sm" to={`/records/${encodeURIComponent(r.id)}/edit`}><Pencil size={17} />수정</Link>
        <button className="btn btn-danger btn-sm" aria-label="기록 지우기" onClick={onDelete}><Trash2 size={17} /></button>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Printer, Shuffle } from 'lucide-react';
import { db, getGroup, registrationsOf } from '../data/repo';
import type { Product } from '../data/types';
import { MoaBadge } from '../components/moa';
import { Section, TopBar, WarningNotice } from '../components/ui';
import { useQueryState } from '../hooks';

// 사람이 IRAC/FRAC/HRAC 원본과 대조한 결과를 적는 화면(브라우저에만 저장).
const KEY = 'farmmoa:verify-sheet';
type Mark = { result: '' | '일치' | '불일치'; source: string; memo: string };

function pickRandom(n: number) {
  const ids = db.products.map((p) => p.id);
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  return ids.slice(0, n);
}

export default function Verify() {
  const { get, set } = useQueryState();
  const picked = (get('ids')?.split(',') ?? []).map((id) => db.products.find((p) => p.id === id)).filter(Boolean) as Product[];
  const [marks, setMarks] = useState<Record<string, Mark>>(() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } });
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(marks)); } catch { /* noop */ } }, [marks]);
  useEffect(() => { if (!picked.length && db.products.length) set({ ids: pickRandom(3).join(',') }); }, [picked.length, set]);
  const mk = (id: string): Mark => marks[id] ?? { result: '', source: '', memo: '' };
  const upd = (id: string, patch: Partial<Mark>) => setMarks((m) => ({ ...m, [id]: { ...mk(id), ...patch } }));
  const rs = db.meta.rowStats;

  return (
    <>
      <TopBar title="데이터 검증" right={<button className="icon-btn" aria-label="인쇄" onClick={() => window.print()}><Printer size={24} /></button>} />
      <div className="page" style={{ paddingTop: 16 }}>
        <WarningNotice tone="info">이 화면은 과제 검증용입니다. 앱이 보여 주는 값을 IRAC·FRAC·HRAC 2026 공식 원본과 사람이 직접 대조해 기록합니다. 앱은 검증 완료 여부를 스스로 판정하지 않습니다.</WarningNotice>

        <Section title="1. Excel ↔ 앱 행수 대조">
          <table className="table num">
            <tbody>
              <tr><th>Excel 등록정보 행(상표명 기재)</th><td>{rs.dataRows}</td></tr>
              <tr><th>앱 내장 등록정보 행</th><td>{db.registrations.length}</td></tr>
              <tr><th>일치 여부</th><td><b>{rs.dataRows === db.registrations.length ? '일치' : '불일치'}</b></td></tr>
              <tr><th>제외한 미완성 행</th><td>{rs.excludedRows.map((x) => `${x.row}행(${x.reason})`).join(', ') || '없음'}</td></tr>
              <tr><th>원본 SHA-256</th><td style={{ wordBreak: 'break-all' }} className="xs">{db.meta.sourceSha256}</td></tr>
            </tbody>
          </table>
        </Section>

        <Section title="2. 무작위 3개 약제" action={<button className="btn btn-secondary btn-sm no-print" onClick={() => set({ ids: pickRandom(3).join(',') })}><Shuffle size={17} />다시 뽑기</button>}>
          <div className="list">
            {picked.map((p, i) => {
              const g = getGroup(p.moaGroupId);
              const m = mk(p.id);
              return (
                <div key={p.id} className="card" style={{ display: 'grid', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                    <div><div className="xs muted">약제 {i + 1}</div><b style={{ fontSize: 20 }}>{p.brandName}</b><div className="small muted">{p.itemName} · {p.registrationNo}</div></div>
                    <MoaBadge product={p} />
                  </div>
                  <table className="table">
                    <tbody>
                      <tr><th>유효성분</th><td>{p.activeIngredient}</td></tr>
                      <tr><th>분류</th><td>{p.system}</td></tr>
                      <tr><th>국내 코드</th><td>{p.domesticCode}</td></tr>
                      <tr><th>국제 코드(2026)</th><td>{p.mapping.internationalCode ?? '미확인'}</td></tr>
                      <tr><th>작용기작</th><td>{p.moaName}</td></tr>
                      <tr><th>작용점</th><td>{p.siteOfAction}{p.mapping.mapSiteOfAction && p.mapping.mapSiteOfAction !== p.siteOfAction ? ` / ${p.mapping.mapSiteOfAction}` : ''}</td></tr>
                      <tr><th>같은 그룹 약제</th><td>{g?.productIds.length ?? 0}개</td></tr>
                      <tr><th>등록정보</th><td>{registrationsOf(p.id).map((r) => `${r.crop}·${r.target} (${r.usageLimit.original})`).join(', ')}</td></tr>
                      <tr><th>원본 위치</th><td>{p.source.sheet} {p.sourceRows.join(', ')}행</td></tr>
                    </tbody>
                  </table>
                  <div style={{ display: 'grid', gap: 8 }}>
                    <div className="seg">
                      {(['일치', '불일치'] as const).map((r) => <button key={r} type="button" aria-pressed={m.result === r} onClick={() => upd(p.id, { result: m.result === r ? '' : r })}>공식 자료와 {r}</button>)}
                    </div>
                    <input className="input" value={m.source} onChange={(e) => upd(p.id, { source: e.target.value })} placeholder="대조한 자료 (예: FRAC Code List 2026, p.3)" aria-label="대조 자료" />
                    <input className="input" value={m.memo} onChange={(e) => upd(p.id, { memo: e.target.value })} placeholder="메모" aria-label="메모" />
                  </div>
                </div>
              );
            })}
          </div>
        </Section>

        <Section title="3. 과제 조건 점검">
          <table className="table">
            <thead><tr><th>조건</th><th>현재</th><th>충족</th></tr></thead>
            <tbody>{db.requirements.map((r) => <tr key={r.id}><td>{r.label}</td><td className="small">{r.actual}</td><td><b style={{ color: r.ok ? 'var(--success)' : 'var(--danger)' }}>{r.ok ? '충족' : '미충족'}</b></td></tr>)}</tbody>
          </table>
        </Section>

        <Section title="4. 데이터 검토 항목">
          <ul className="prose-list small">{db.issues.map((x, i) => <li key={i}><b>[{x.level === 'error' ? '오류' : x.level === 'warn' ? '경고' : '참고'}]</b> {x.message}</li>)}</ul>
        </Section>
      </div>
    </>
  );
}

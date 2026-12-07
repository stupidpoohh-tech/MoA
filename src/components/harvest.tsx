import { CircleHelp, CircleMinus, Clock } from 'lucide-react';
import type { HarvestResult } from '../logic/harvest';
import { harvestLabel } from '../logic/harvest';
import { formatKo } from '../logic/dates';

/** 일수 조건 결과 — 충족도 녹색 체크로 표시하지 않는다(사용 가능 판정이 아니므로) */
export function HarvestTag({ r }: { r: HarvestResult }) {
  const cls = r.status === 'ok' ? 'line' : r.status === 'no' ? 'no' : 'warn';
  const Ic = r.status === 'ok' ? Clock : r.status === 'no' ? CircleMinus : CircleHelp;
  return <span className={`tag ${cls}`}><Ic size={15} aria-hidden />{harvestLabel[r.status]}</span>;
}

export function HarvestLine({ r }: { r: HarvestResult }) {
  return (
    <div className="small" style={{ display: 'grid', gap: 4 }}>
      <div><HarvestTag r={r} /></div>
      <div className="num">
        수확까지 <b>{r.daysLeft}일</b> · 이 약은 수확 <b>{r.preHarvestDays ?? '?'}일 전</b>까지
        {r.lastDate && <> · 마지막 사용일 <b>{formatKo(r.lastDate)}</b></>}
      </div>
      <div className="muted">{r.message}</div>
    </div>
  );
}

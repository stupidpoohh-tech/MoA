import { CircleCheck, CircleHelp, CircleX } from 'lucide-react';
import type { HarvestResult } from '../logic/harvest';
import { harvestLabel } from '../logic/harvest';
import { formatKo } from '../logic/dates';

export function HarvestTag({ r }: { r: HarvestResult }) {
  const cls = r.status === 'ok' ? 'ok' : r.status === 'no' ? 'no' : 'check';
  const Ic = r.status === 'ok' ? CircleCheck : r.status === 'no' ? CircleX : CircleHelp;
  return <span className={`tag ${cls}`}><Ic size={15} />{harvestLabel[r.status]}</span>;
}

export function HarvestLine({ r }: { r: HarvestResult }) {
  return (
    <div className="small" style={{ display: 'grid', gap: 2 }}>
      <div><HarvestTag r={r} /></div>
      <div className="num">
        수확까지 <b>{r.daysLeft}일</b> · 이 약은 수확 <b>{r.preHarvestDays ?? '?'}일 전</b>까지
        {r.lastDate && <> · 마지막 사용일 <b>{formatKo(r.lastDate)}</b></>}
      </div>
      <div className="muted">{r.message}</div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { addDays, diffDays, formatKo, todayISO } from '../logic/dates';
import { validateHarvestDate } from '../logic/harvest';
import { WarningNotice } from './ui';

/** 수확 예정일 입력: 달력 선택 또는 남은 일수 직접 입력 */
export function DateSelector({ value, onChange }: { value: string | null; onChange: (iso: string | null) => void }) {
  const today = todayISO();
  const [mode, setMode] = useState<'date' | 'days'>('date');
  const [date, setDate] = useState(value ?? '');
  const [days, setDays] = useState(value ? String(diffDays(today, value)) : '');
  useEffect(() => { setDate(value ?? ''); if (value) setDays(String(diffDays(today, value))); }, [value, today]);

  const err = date ? validateHarvestDate(date, today) : null;
  const apply = (iso: string) => { setDate(iso); const e = validateHarvestDate(iso, today); onChange(e ? null : iso); };

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div className="seg">
        <button type="button" aria-pressed={mode === 'date'} onClick={() => setMode('date')}>달력에서 고르기</button>
        <button type="button" aria-pressed={mode === 'days'} onClick={() => setMode('days')}>남은 일수 입력</button>
      </div>
      {mode === 'date' ? (
        <label className="field">
          <span>수확 예정일</span>
          <input className="input" type="date" value={date} min={today} onChange={(e) => (e.target.value ? apply(e.target.value) : (setDate(''), onChange(null)))} />
        </label>
      ) : (
        <label className="field">
          <span>수확까지 남은 날</span>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input className="input" inputMode="numeric" pattern="[0-9]*" value={days} placeholder="예: 25" style={{ maxWidth: 160 }}
              onChange={(e) => {
                const v = e.target.value.replace(/[^0-9]/g, '');
                setDays(v);
                if (v === '') { setDate(''); onChange(null); } else apply(addDays(today, Number(v)));
              }} />
            <span style={{ fontWeight: 700 }}>일 남음</span>
          </div>
        </label>
      )}
      {err ? <WarningNotice tone="danger">{err}</WarningNotice> : date ? (
        <div className="notice green"><div><b>{formatKo(date, true)}</b> 수확 · <b>D-{diffDays(today, date)}</b><div className="small">오늘({formatKo(today)}) 뿌린다고 가정하고 계산합니다.</div></div></div>
      ) : null}
    </div>
  );
}

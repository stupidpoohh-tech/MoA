import { useEffect, useState } from 'react';
import { addDays, diffDays, formatKo, todayISO } from '../logic/dates';
import { validateHarvestDate } from '../logic/harvest';
import { DateField, WarningNotice } from './ui';

/** 수확 예정일 입력: 달력 선택 또는 남은 일수 직접 입력 */
export function DateSelector({ value, onChange, compactSummary = false }: { value: string | null; onChange: (iso: string | null) => void; compactSummary?: boolean }) {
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
        <div className="field">
          <span>수확 예정일</span>
          <DateField label="수확 예정일" value={date} min={today} onChange={(v) => (v ? apply(v) : (setDate(''), onChange(null)))} />
        </div>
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
            <span style={{ fontWeight: 600 }}>일 남음</span>
          </div>
        </label>
      )}
      {err ? <WarningNotice tone="danger">{err}</WarningNotice> : date ? (
        <p className="small muted" style={{ margin: 0 }}>{!compactSummary && <><span className="num">{formatKo(date, true)} 수확 · D-{diffDays(today, date)}</span> · </>}{compactSummary && mode === 'days' && <><span className="num">{formatKo(date, true)} 수확 예정</span> · </>}오늘 {formatKo(today)}에 뿌린다고 가정하고 계산합니다.</p>
      ) : null}
    </div>
  );
}

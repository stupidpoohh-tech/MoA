import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, CalendarDays, CircleAlert, House, Info, Search, TriangleAlert, X } from 'lucide-react';
import { formatKo } from '../logic/dates';

export function TopBar({ title, back = true, right, home }: { title: string; back?: boolean | string; right?: ReactNode; home?: boolean }) {
  const nav = useNavigate();
  return (
    <header className="topbar">
      <div className="inner">
        {back && (
          <button className="icon-btn" aria-label="뒤로 가기" onClick={() => (typeof back === 'string' ? nav(back) : window.history.length > 1 ? nav(-1) : nav('/'))}>
            <ArrowLeft size={26} />
          </button>
        )}
        <h1 style={back ? undefined : { paddingLeft: 8 }}>{title}</h1>
        {right}
        {home && <Link to="/" className="icon-btn" aria-label="홈으로"><House size={23} /></Link>}
      </div>
    </header>
  );
}

export function PrimaryButton(props: React.ButtonHTMLAttributes<HTMLButtonElement> & { block?: boolean }) {
  const { block, className, ...rest } = props;
  return <button {...rest} className={`btn btn-primary ${block ? 'btn-block' : ''} ${className ?? ''}`} />;
}
export function SecondaryButton(props: React.ButtonHTMLAttributes<HTMLButtonElement> & { block?: boolean }) {
  const { block, className, ...rest } = props;
  return <button {...rest} className={`btn btn-secondary ${block ? 'btn-block' : ''} ${className ?? ''}`} />;
}

export function SearchInput({ value, onChange, placeholder, onSubmit, onCamera, autoFocus, label }: {
  value: string; onChange: (v: string) => void; placeholder: string; onSubmit?: () => void; onCamera?: () => void; autoFocus?: boolean; label?: string;
}) {
  return (
    <form className="search-input" role="search" onSubmit={(e) => { e.preventDefault(); onSubmit?.(); }}>
      <Search className="lead" size={22} aria-hidden />
      <input
        type="search" value={value} placeholder={placeholder} aria-label={label ?? placeholder} autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)} enterKeyHint="search"
      />
      <div className="trail">
        {value ? (
          <button type="button" className="icon-btn" aria-label="검색어 지우기" onClick={() => onChange('')}><X size={22} /></button>
        ) : onCamera ? (
          <button type="button" className="icon-btn cam" aria-label="포장지 찍어서 찾기" onClick={onCamera}><Camera size={23} /></button>
        ) : null}
      </div>
    </form>
  );
}

export function FilterChip({ pressed, onClick, children, color }: { pressed: boolean; onClick: () => void; children: ReactNode; color?: string }) {
  return (
    <button type="button" className="chip" aria-pressed={pressed} onClick={onClick}>
      {color && <span className="dot" style={{ background: pressed ? '#fff' : color }} aria-hidden />}
      {children}
    </button>
  );
}

export function WarningNotice({ children, tone = 'warn', icon }: { children: ReactNode; tone?: 'warn' | 'info' | 'danger' | 'green'; icon?: ReactNode }) {
  const Ic = tone === 'info' || tone === 'green' ? Info : tone === 'danger' ? CircleAlert : TriangleAlert;
  return (
    <div className={`notice ${tone}`} role={tone === 'danger' ? 'alert' : undefined}>
      {icon ?? <Ic size={20} aria-hidden />}
      <div>{children}</div>
    </div>
  );
}

export function EmptyState({ icon, title, children, action }: { icon: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <div className="ic">{icon}</div>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function LoadingState({ label, progress }: { label: string; progress?: number }) {
  return (
    <div className="box" style={{ display: 'grid', gap: 12, justifyItems: 'center', textAlign: 'center' }} aria-live="polite">
      <div className="spinner" aria-hidden />
      <div style={{ fontWeight: 700 }}>{label}</div>
      {progress !== undefined && (
        <div className="progress" style={{ width: '100%' }} role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
          <i style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
      )}
    </div>
  );
}

export function ErrorState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="notice danger" style={{ display: 'grid', gap: 10 }}>
      <div style={{ display: 'flex', gap: 10 }}><CircleAlert size={20} /><b>{title}</b></div>
      {children && <div>{children}</div>}
      {action}
    </div>
  );
}

export function BottomSheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; prev?.focus?.(); };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" aria-hidden />
        <div className="sheet-head">
          <h2 className="h-sec">{title}</h2>
          <button className="icon-btn" aria-label="닫기" onClick={onClose}><X size={24} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;
type ToastMsg = { text: string; to?: string; toLabel?: string } | null;
const toastListeners = new Set<(m: ToastMsg) => void>();
export function showToast(text: string, to?: string, toLabel?: string) {
  toastListeners.forEach((l) => l({ text, to, toLabel }));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastListeners.forEach((l) => l(null)), 3600);
}
export function ToastHost() {
  const [m, setM] = useState<ToastMsg>(null);
  useEffect(() => { toastListeners.add(setM); return () => { toastListeners.delete(setM); }; }, []);
  if (!m) return null;
  return (
    <div className="toast" role="status" aria-live="polite">
      <span>{m.text}</span>
      {m.to && <Link to={m.to} onClick={() => setM(null)}>{m.toLabel ?? '보기'}</Link>}
    </div>
  );
}

export function Section({ title, action, children, id }: { title: ReactNode; action?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section className="section" id={id}>
      <div className="section-head"><h2 className="h-sec">{title}</h2>{action}</div>
      {children}
    </section>
  );
}

/** 펼침 영역(접힌 상태가 기본) */
export function Fold({ title, count, children, open, id }: { title: ReactNode; count?: ReactNode; children: ReactNode; open?: boolean; id?: string }) {
  return (
    <details className="fold" open={open} id={id}>
      <summary><span>{title}{count != null && <span className="cnt">{count}</span>}</span></summary>
      <div className="fold-body">{children}</div>
    </details>
  );
}

/** 적용된 필터 — 눌러서 해제 */
export function AppliedChip({ children, onRemove }: { children: ReactNode; onRemove: () => void }) {
  return (
    <button type="button" className="chip applied" onClick={onRemove} aria-label={`필터 해제: ${typeof children === 'string' ? children : ''}`}>
      {children}<X size={18} aria-hidden />
    </button>
  );
}

/** 숫자 + 단위: 숫자를 크게, 단위는 작게. 값이 없으면 '확인 필요' */
export function Metric({ value, unit, pre, size, na = '확인 필요' }: { value: ReactNode; unit?: ReactNode; pre?: ReactNode; size?: 'sm' | 'md' | 'lg'; na?: string }) {
  if (value == null || value === '') return <span className={`metric na ${size ?? ''}`}><b>{na}</b></span>;
  return <span className={`metric ${size ?? ''}`}>{pre && <span>{pre}</span>}<b>{value}</b>{unit && <span>{unit}</span>}</span>;
}

/** 사진 자리: 출처가 확인된 사진이 있을 때만 이미지, 없으면 같은 비율의 아이콘 대체 이미지 */
export function Photo({ src, alt = '', icon, size = 56, kind }: { src?: string; alt?: string; icon: ReactNode; size?: 40 | 48 | 56 | 64; kind?: 'pest' }) {
  return (
    <span className={`photo s${size} ${src ? '' : `fallback ${kind ?? ''}`}`} aria-hidden={src && alt ? undefined : true}>
      {src ? <img src={src} alt={alt} loading="lazy" /> : icon}
    </span>
  );
}

/** 날짜 입력: 한국어 날짜로 보여 주고, 누르면 기기 날짜 선택기를 연다 */
export function DateField({ value, onChange, min, max, label, placeholder = '날짜 고르기' }: { value: string; onChange: (v: string) => void; min?: string; max?: string; label: string; placeholder?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="date-field" onClick={() => { try { ref.current?.showPicker?.(); } catch { /* 지원하지 않는 브라우저 */ } }}>
      <CalendarDays size={20} aria-hidden />
      <span className={`val ${value ? '' : 'ph'}`} aria-hidden>{value ? formatKo(value, true) : placeholder}</span>
      <input ref={ref} type="date" value={value} min={min} max={max} aria-label={label} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

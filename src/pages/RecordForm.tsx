import { useEffect, useState } from 'react';
import { josa } from '../logic/text';
import { useNavigate, useParams } from 'react-router-dom';
import { Package } from 'lucide-react';
import { crops, getProduct, registrationFor, targetsOf } from '../data/repo';
import { GroupChip, IntlCode } from '../components/moa';
import { ProductPicker } from '../components/ProductPicker';
import { TopBar, WarningNotice, showToast } from '../components/ui';
import { qs, useQueryState } from '../hooks';
import { defaultSeason } from '../logic/records';
import { todayISO } from '../logic/dates';
import { store, useUserData } from '../store/useStore';

export default function RecordForm() {
  const { id } = useParams();
  const { get, set } = useQueryState();
  const nav = useNavigate();
  const { records, prefs } = useUserData();
  const editing = id ? records.find((r) => r.id === decodeURIComponent(id)) : undefined;

  const [date, setDate] = useState(editing?.date ?? get('date') ?? todayISO());
  // 빠른 입력: 최근 기록·검색 조건으로 미리 채우고 모두 고칠 수 있게 둔다
  const lastRec = [...records].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))[0];
  const initCrop = editing?.crop ?? get('crop') ?? prefs.lastCrop ?? lastRec?.crop ?? crops()[0]?.name ?? '';
  const [crop, setCrop] = useState(initCrop);
  const [target, setTarget] = useState(editing?.target ?? get('target') ?? (initCrop === prefs.lastCrop ? prefs.lastTarget : null) ?? '');
  const [field, setField] = useState(editing?.field ?? lastRec?.field ?? prefs.fields[0] ?? '');
  const [season, setSeason] = useState(editing?.season ?? (lastRec?.season && lastRec.season.startsWith(date.slice(0, 4)) ? lastRec.season : defaultSeason(date)));
  const auto = !editing;
  const [memo, setMemo] = useState(editing?.memo ?? '');
  const [pid, setPid] = useState(editing?.productId ?? get('pid') ?? '');
  const [picker, setPicker] = useState(false);
  const [touched, setTouched] = useState(false);

  // 포장지 촬영에서 돌아온 제품
  const pidParam = get('pid');
  useEffect(() => { if (pidParam && !editing) setPid(pidParam); }, [pidParam, editing]);

  // 촬영 화면에 다녀와도 입력이 유지되도록 주요 값을 주소에 반영
  useEffect(() => { if (!editing) set({ date, crop, target: target || null }); }, [date, crop, target, editing, set]);

  const p = getProduct(pid);
  const targets = targetsOf(crop);
  useEffect(() => {
    if (!target && p) { const r = targets.find((t) => registrationFor(p.id, crop, t.name)); if (r) setTarget(r.name); }
  }, [p, crop, target, targets]);
  const registered = p && crop && target ? !!registrationFor(p.id, crop, target) : null;
  const errors = { date: !/^\d{4}-\d{2}-\d{2}$/.test(date), crop: !crop, target: !target, product: !p };
  const invalid = Object.values(errors).some(Boolean);

  const save = () => {
    setTouched(true);
    if (invalid || !p) return;
    const data = { date, crop, target, field: field.trim(), season: season.trim(), memo: memo.trim(), productId: p.id, brandName: p.brandName, registrationNo: p.registrationNo };
    if (editing) { store.updateRecord(editing.id, data); showToast('기록을 고쳤습니다.'); }
    else { store.addRecord(data); showToast('방제 기록을 남겼습니다.'); }
    store.setPrefs({ lastCrop: crop, lastTarget: target });
    nav(`/records${qs({ date, m: date.slice(0, 7) })}`, { replace: true });
  };

  if (id && !editing) return (<><TopBar title="기록 수정" /><div className="page" style={{ paddingTop: 16 }}><WarningNotice>기록을 찾을 수 없습니다.</WarningNotice></div></>);

  return (
    <>
      <TopBar title={editing ? '방제 기록 고치기' : '사용한 농약 기록하기'} />
      <div className="page narrow" style={{ paddingTop: 16 }}>
        <form className="form-grid" onSubmit={(e) => { e.preventDefault(); save(); }}>
          <label className="field">
            <span>뿌린 날 {auto && date === todayISO() && <span className="autofill">· 오늘</span>}</span>
            <input className="input" type="date" value={date} onChange={(e) => { setDate(e.target.value); if (!editing) setSeason(defaultSeason(e.target.value || todayISO())); }} required />
          </label>

          <div className="field">
            <span>사용한 농약</span>
            {p ? (
              <div className="box" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 19 }}>{p.brandName}</div>
                  <div className="small muted">{p.itemName}</div>
                  <IntlCode product={p} />
                </div>
                <GroupChip product={p} />
              </div>
            ) : null}
            <button type="button" className={`btn ${p ? 'btn-ghost btn-sm' : 'btn-secondary'}`} onClick={() => setPicker(true)}><Package size={18} />{p ? '다른 농약으로 바꾸기' : '농약 고르기'}</button>
            {touched && errors.product && <span style={{ color: 'var(--danger)' }}>농약을 골라 주세요.</span>}
            {p && <span className="xs muted">상표명·성분·작용기작은 농약 DB에서 자동으로 연결됩니다.</span>}
          </div>

          <label className="field">
            <span>작물</span>
            <select className="select" value={crop} onChange={(e) => { setCrop(e.target.value); setTarget(''); }}>
              {crops().map((c) => <option key={c.id}>{c.name}</option>)}
            </select>
          </label>

          <label className="field">
            <span>병해충{auto && target && target === prefs.lastTarget && !get('target') && <span className="autofill"> · 최근 검색에서 채움</span>}</span>
            <select className="select" value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value="">병해충을 고르세요</option>
              {targets.map((t) => <option key={t.id} value={t.name}>{t.name} ({t.type})</option>)}
            </select>
            {touched && errors.target && <span style={{ color: 'var(--danger)' }}>병해충을 골라 주세요.</span>}
          </label>
          {registered === false && <WarningNotice>{josa(p?.brandName, '은/는')} 현재 DB에서 {crop} · {target} 등록정보가 없습니다. 기록은 남길 수 있지만 라벨의 적용 대상을 꼭 확인해 주세요.</WarningNotice>}

          <label className="field">
            <span>재배 구역·필지 <span className="muted small">(선택)</span>{auto && lastRec?.field && field === lastRec.field && <span className="autofill"> · 최근 기록에서 채움</span>}</span>
            <input className="input" list="fields" value={field} onChange={(e) => setField(e.target.value)} placeholder="예: 윗밭, 2번 하우스" />
            <datalist id="fields">{prefs.fields.map((f) => <option key={f} value={f} />)}</datalist>
          </label>

          <label className="field">
            <span>재배 시즌{auto && lastRec?.season && season === lastRec.season && <span className="autofill"> · 최근 기록에서 채움</span>}</span>
            <input className="input" value={season} onChange={(e) => setSeason(e.target.value)} placeholder="예: 2026년" />
          </label>

          <label className="field">
            <span>메모 <span className="muted small">(선택)</span></span>
            <textarea className="textarea" value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="예: 비 온 뒤 살포, 1000배" />
          </label>

          <div className="bottom-actions one">
            <button className="btn btn-primary btn-block" type="submit">{editing ? '고친 내용 저장' : '기록 저장'}</button>
          </div>
        </form>
      </div>
      <ProductPicker open={picker} onClose={() => setPicker(false)} onPick={(x) => { setPid(x); set({ pid: x }); }} title="사용한 농약" returnParam="pid" crop={crop} target={target} />
    </>
  );
}

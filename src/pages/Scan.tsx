import { useEffect, useRef, useState } from 'react';
import { josa } from '../logic/text';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, Camera, CalendarPlus, Check, FileText, ImageUp, Keyboard, Package, RotateCcw, Scale, Search, X } from 'lucide-react';
import { allProducts } from '../data/repo';
import { matchOcr, searchProducts, type OcrCandidate } from '../logic/search';
import { prepareImage, recognize } from '../logic/ocr';
import { GroupChip, IntlCode } from '../components/moa';
import { EmptyState, ErrorState, Fold, LoadingState, TopBar, WarningNotice, showToast } from '../components/ui';
import { addToInventory, qs, useOwned, useQueryState } from '../hooks';

type Phase = 'start' | 'camera' | 'working' | 'result' | 'failed';

export default function Scan() {
  const { get } = useQueryState();
  const ret = get('return');
  const param = get('param');
  const nav = useNavigate();
  const owned = useOwned();

  const [phase, setPhase] = useState<Phase>('start');
  const [preview, setPreview] = useState<string | null>(null);
  const [stage, setStage] = useState('');
  const [progress, setProgress] = useState(0);
  const [text, setText] = useState('');
  const [cands, setCands] = useState<OcrCandidate[]>([]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [camError, setCamError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const camInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const runId = useRef(0);
  const [manual, setManual] = useState(false);
  const [showOthers, setShowOthers] = useState(false);

  const stopCamera = () => { streamRef.current?.getTracks().forEach((t) => t.stop()); streamRef.current = null; };
  useEffect(() => stopCamera, []);

  const runMatch = (t: string) => {
    let c = matchOcr(allProducts(), t);
    if (c.length === 0 && t.trim().length <= 30) c = searchProducts(allProducts(), t).slice(0, 6).map((h) => ({ product: h.product, score: Math.round(h.score / 2), matched: h.reasons.map((r) => ({ field: r, value: '', how: 'similar' as const })) }));
    setCands(c);
    setChosen(null);
  };

  const process = async (src: Blob | HTMLCanvasElement) => {
    const my = ++runId.current;
    setPhase('working'); setError(null); setProgress(0); setStage('사진 정리 중');
    try {
      const canvas = await prepareImage(src);
      const r = await recognize(canvas, (s, p) => { if (runId.current === my) { setStage(s); setProgress(p); } });
      if (runId.current !== my) return;
      setText(r.text.trim());
      runMatch(r.text);
      setPhase('result');
    } catch (e) {
      if (runId.current !== my) return;
      const msg = String((e as Error)?.message ?? e);
      setError(msg === 'timeout' ? '글자 인식이 너무 오래 걸려 중단했습니다.' : '글자 인식 기능을 불러오지 못했습니다. 처음 사용할 때는 인터넷 연결이 필요합니다.');
      setPhase('failed');
    }
  };

  const onFile = (f: File | undefined) => {
    if (!f) return;
    setPreview(URL.createObjectURL(f));
    void process(f);
  };

  const openCamera = async () => {
    setCamError(null);
    if (!navigator.mediaDevices?.getUserMedia) { camInput.current?.click(); return; }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 } }, audio: false });
      streamRef.current = s;
      setPhase('camera');
      requestAnimationFrame(() => { if (videoRef.current) { videoRef.current.srcObject = s; void videoRef.current.play(); } });
    } catch {
      setCamError('카메라를 열 수 없습니다. 권한을 허용하거나 아래 ‘사진 불러오기’를 이용해 주세요.');
      camInput.current?.click();
    }
  };

  const capture = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement('canvas');
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d')!.drawImage(v, 0, 0);
    setPreview(c.toDataURL('image/jpeg', 0.85));
    stopCamera();
    void process(c);
  };

  const reset = () => { runId.current++; stopCamera(); setPhase('start'); setShowOthers(false); setPreview(null); setText(''); setCands([]); setChosen(null); setError(null); };
  const confirm = (pid: string) => {
    if (ret && param) {
      const [path, search = ''] = ret.split('?');
      const sp = new URLSearchParams(search);
      sp.set(param, pid);
      nav(`${path}?${sp.toString()}`, { replace: true });
      return;
    }
    setChosen(pid);
  };

  const chosenProduct = cands.find((c) => c.product.id === chosen)?.product;
  const top = cands[0];
  const others = cands.slice(1);
  const onManual = (t: string) => { setText(t); runMatch(t); setPhase('result'); };

  const Candidate = ({ c, big }: { c: OcrCandidate; big?: boolean }) => (
    <div className={big ? 'found' : 'rec'}>
      <div style={{ display: 'grid', gap: 4 }}>
        <div className={big ? 'nm' : 'nm'} style={big ? undefined : { fontSize: 20 }}>{c.product.brandName}</div>
        <div style={{ fontSize: big ? 17 : 16 }}>{c.product.itemName}</div>
        <div className="small muted">{c.product.company || '회사 미기재'} · 등록번호 {c.product.registrationNo ?? '미기재'}</div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginTop: 4 }}><GroupChip product={c.product} /><IntlCode product={c.product} /></div>
      </div>
      {chosen === c.product.id ? (
        <span className="tag owned" style={{ justifySelf: 'start' }}><Check size={15} aria-hidden />선택한 농약</span>
      ) : big ? (
        <button className="btn btn-primary btn-block" onClick={() => confirm(c.product.id)}><Check size={20} aria-hidden />네, 이 농약입니다</button>
      ) : (
        <button className="btn btn-secondary btn-sm" style={{ justifySelf: 'start' }} onClick={() => confirm(c.product.id)}>네, 이 농약입니다</button>
      )}
    </div>
  );

  return (
    <>
      <TopBar title="포장지 찍어서 찾기" />
      <div className="page narrow" style={{ paddingTop: 14 }}>
        <input ref={camInput} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        <input ref={fileInput} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />

        {(phase === 'start' || phase === 'camera') && (
          <div style={{ display: 'grid', gap: 12 }}>
            {phase === 'camera' ? (
              <div className="camera-box">
                <video ref={videoRef} playsInline muted />
                <div className="camera-guide" />
                <div className="camera-hint">농약 이름이 잘 보이도록 찍어주세요.</div>
              </div>
            ) : (
              <div className="scan-stage camera-box-idle">
                <div className="scan-art" aria-hidden>
                  <div className="frame"><i /><i /><i /><i /></div>
                  <div className="lines"><b /><span /><span /></div>
                </div>
                <div>
                  <div className="t">농약 이름이 잘 보이도록 찍어주세요.</div>
                  <div className="small muted" style={{ marginTop: 4 }}>상표명과 등록번호가 틀 안에 들어오면 더 정확합니다.</div>
                </div>
              </div>
            )}
            {camError && <WarningNotice>{camError}</WarningNotice>}
            {phase === 'camera' ? (
              <div className="btn-row">
                <button className="btn btn-ghost" onClick={reset}>취소</button>
                <button className="btn btn-primary" style={{ flexGrow: 2 }} onClick={capture}><Camera size={22} aria-hidden />찍기</button>
              </div>
            ) : (
              <>
                <button className="btn btn-primary btn-block" onClick={openCamera}><Camera size={22} aria-hidden />카메라로 찍기</button>
                <div style={{ display: 'grid', gap: 8 }}>
                  <button className="btn btn-secondary" onClick={() => fileInput.current?.click()}><ImageUp size={20} aria-hidden />사진 불러오기</button>
                  <button className="btn btn-secondary" aria-expanded={manual} onClick={() => setManual(!manual)}><Keyboard size={20} aria-hidden />직접 이름 입력하기</button>
                </div>
                {manual && <ManualSearch onSearch={onManual} />}
                <p className="xs muted" style={{ margin: 0 }}>등록번호 예: 69-살균-34. 사진은 기기 안에서만 처리되며 서버로 전송되지 않습니다. 처음 사용할 때 글자 인식 데이터를 내려받습니다.</p>
              </>
            )}
          </div>
        )}

        {phase === 'working' && (
          <div style={{ display: 'grid', gap: 12 }}>
            {preview && <div className="camera-box" style={{ aspectRatio: '4 / 3' }}><img src={preview} alt="찍은 포장지" /></div>}
            <LoadingState label={stage || '글자 읽는 중'} progress={progress} />
            <div className="btn-row">
              <button className="btn btn-ghost" onClick={reset}><X size={18} aria-hidden />취소</button>
              <button className="btn btn-secondary" onClick={() => { reset(); setManual(true); }}><Keyboard size={18} aria-hidden />직접 입력하기</button>
            </div>
          </div>
        )}

        {phase === 'failed' && (
          <div style={{ display: 'grid', gap: 12 }}>
            <ErrorState title="사진에서 글자를 읽지 못했습니다" action={<button className="btn btn-secondary" onClick={reset}><RotateCcw size={18} aria-hidden />다시 찍기</button>}>{error}</ErrorState>
            <ManualSearch onSearch={onManual} />
          </div>
        )}

        {phase === 'result' && (
          <div style={{ display: 'grid', gap: 14 }}>
            {cands.length === 0 ? (
              <>
                {preview && <div className="camera-box" style={{ aspectRatio: '4 / 3', maxHeight: 240 }}><img src={preview} alt="찍은 포장지" /></div>}
                <EmptyState icon={<Search size={26} />} title="일치하는 농약을 찾지 못했습니다."
                  action={<div className="btn-row"><button className="btn btn-secondary" onClick={reset}><RotateCcw size={18} aria-hidden />다시 찍기</button><Link className="btn btn-secondary" to="/search">이름으로 찾기</Link></div>}>
                  현재 DB에 없는 농약이거나 글자가 잘 읽히지 않았을 수 있습니다.
                </EmptyState>
              </>
            ) : (
              <>
                <h2 className="h-page">찾으시는 농약이 맞나요?</h2>
                <p className="small muted" style={{ margin: '-6px 0 0' }}>포장지와 같은 제품인지 직접 확인해 주세요. 확인 전에는 제품이 정해지지 않습니다.</p>
                <Candidate c={top} big />
                {!chosen && (
                  <button className="btn btn-secondary btn-block" aria-expanded={showOthers} onClick={() => setShowOthers(!showOthers)}>다른 농약 찾아보기</button>
                )}
                {(showOthers || chosen) && (
                  <div>
                    {others.length > 0 && <>
                      <div className="small" style={{ fontWeight: 700 }}>비슷한 다른 후보 {others.length}개</div>
                      <div className="divided" style={{ marginTop: 6 }}>{others.map((c) => <Candidate key={c.product.id} c={c} />)}</div>
                    </>}
                    {others.length === 0 && <p className="small muted">다른 후보가 없습니다.</p>}
                    <div className="btn-row" style={{ marginTop: 10 }}>
                      <button className="btn btn-ghost" onClick={reset}><RotateCcw size={18} aria-hidden />다시 찍기</button>
                      <Link className="btn btn-ghost" to="/search">이름으로 찾기</Link>
                    </div>
                  </div>
                )}
              </>
            )}

            {chosenProduct && (
              <div className="box" style={{ display: 'grid', gap: 10 }}>
                <b style={{ fontSize: 18 }}>{josa(chosenProduct.brandName, '으로/로')} 무엇을 할까요?</b>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <Link className="btn btn-primary btn-sm" to={`/product/${encodeURIComponent(chosenProduct.id)}`}><FileText size={18} aria-hidden />상세정보</Link>
                  <Link className="btn btn-secondary btn-sm" to={`/alternatives${qs({ prev: chosenProduct.id, crop: undefined })}`}><ArrowLeftRight size={18} aria-hidden />다른 약 찾기</Link>
                  <Link className="btn btn-secondary btn-sm" to={`/compare${qs({ a: chosenProduct.id, pick: 'b' })}`}><Scale size={18} aria-hidden />비교하기</Link>
                  {owned(chosenProduct.id) ? (
                    <Link className="btn btn-ghost btn-sm" to="/inventory"><Check size={18} aria-hidden />창고에 있음</Link>
                  ) : (
                    <button className="btn btn-secondary btn-sm" onClick={() => { addToInventory(chosenProduct.id, chosenProduct.brandName, chosenProduct.registrationNo); showToast('내 농약 창고에 넣었습니다.', '/inventory', '창고 보기'); }}><Package size={18} aria-hidden />창고에 추가</button>
                  )}
                  <Link className="btn btn-secondary btn-sm" style={{ gridColumn: '1 / -1' }} to={`/records/new${qs({ pid: chosenProduct.id })}`}><CalendarPlus size={18} aria-hidden />방제 기록 추가</Link>
                </div>
              </div>
            )}

            <Fold title="인식 정보 자세히 보기" open={cands.length === 0}>
              {preview && cands.length > 0 && <div className="camera-box" style={{ aspectRatio: '4 / 3', maxHeight: 220, marginBottom: 10 }}><img src={preview} alt="찍은 포장지" /></div>}
              {top && <div className="chips" style={{ marginBottom: 10 }}>{top.matched.map((m, i) => <span key={i} className="tag">{m.field} {m.how === 'exact' ? '일치' : '비슷함'}</span>)}</div>}
              <textarea className="textarea" value={text} onChange={(e) => setText(e.target.value)} aria-label="인식한 글자" />
              <button className="btn btn-secondary btn-sm" style={{ marginTop: 8 }} onClick={() => runMatch(text)}><Search size={16} aria-hidden />이 글자로 다시 찾기</button>
            </Fold>
          </div>
        )}
      </div>
    </>
  );
}

function ManualSearch({ onSearch }: { onSearch: (t: string) => void }) {
  const [t, setT] = useState('');
  return (
    <form className="box" style={{ display: 'grid', gap: 8 }} onSubmit={(e) => { e.preventDefault(); if (t.trim()) onSearch(t); }}>
      <label className="field"><span>포장지에 적힌 이름이나 등록번호</span>
        <input className="input" value={t} onChange={(e) => setT(e.target.value)} placeholder="예: 보양진, 69-살균-34" aria-label="포장지 글자" autoFocus />
      </label>
      <button className="btn btn-primary btn-sm" type="submit"><Search size={16} aria-hidden />찾기</button>
    </form>
  );
}

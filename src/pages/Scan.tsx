import { useEffect, useRef, useState } from 'react';
import { josa } from '../logic/text';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, Camera, CalendarPlus, Check, FileText, ImageUp, Package, RotateCcw, Scale, ScanText, Search } from 'lucide-react';
import { allProducts } from '../data/repo';
import { matchOcr, searchProducts, type OcrCandidate } from '../logic/search';
import { prepareImage, recognize } from '../logic/ocr';
import { MoaBadge } from '../components/moa';
import { EmptyState, ErrorState, LoadingState, TopBar, WarningNotice, showToast } from '../components/ui';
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

  const stopCamera = () => { streamRef.current?.getTracks().forEach((t) => t.stop()); streamRef.current = null; };
  useEffect(() => stopCamera, []);

  const runMatch = (t: string) => {
    let c = matchOcr(allProducts(), t);
    if (c.length === 0 && t.trim().length <= 30) c = searchProducts(allProducts(), t).slice(0, 6).map((h) => ({ product: h.product, score: Math.round(h.score / 2), matched: h.reasons.map((r) => ({ field: r, value: '', how: 'similar' as const })) }));
    setCands(c);
    setChosen(null);
  };

  const process = async (src: Blob | HTMLCanvasElement) => {
    setPhase('working'); setError(null); setProgress(0); setStage('사진 정리 중');
    try {
      const canvas = await prepareImage(src);
      const r = await recognize(canvas, (s, p) => { setStage(s); setProgress(p); });
      setText(r.text.trim());
      runMatch(r.text);
      setPhase('result');
    } catch (e) {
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

  const reset = () => { stopCamera(); setPhase('start'); setPreview(null); setText(''); setCands([]); setChosen(null); setError(null); };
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

  return (
    <>
      <TopBar title="포장지 찍어서 찾기" />
      <div className="page" style={{ paddingTop: 16 }}>
        <input ref={camInput} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        <input ref={fileInput} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />

        {phase === 'start' && (
          <div style={{ display: 'grid', gap: 14 }}>
            <div className="card" style={{ display: 'grid', gap: 8 }}>
              <b style={{ fontSize: 19 }}>이렇게 찍어 주세요</b>
              <ul className="prose-list" style={{ marginTop: 0 }}>
                <li>상표명과 품목명이 보이는 앞면을 화면 가득 찍어 주세요.</li>
                <li>빛 반사가 없도록 비스듬히 찍으면 더 잘 읽힙니다.</li>
                <li>등록번호(예: 69-살균-34)가 보이면 더 정확합니다.</li>
              </ul>
            </div>
            {camError && <WarningNotice>{camError}</WarningNotice>}
            <button className="btn btn-primary btn-block" onClick={openCamera}><Camera size={22} />카메라로 찍기</button>
            <button className="btn btn-secondary btn-block" onClick={() => fileInput.current?.click()}><ImageUp size={22} />사진 불러오기</button>
            <ManualSearch onSearch={(t) => { setText(t); runMatch(t); setPhase('result'); }} />
            <p className="xs muted">사진은 기기 안에서만 처리되며 서버로 전송되지 않습니다. 처음 사용할 때 글자 인식 데이터(약 수 MB)를 내려받습니다.</p>
          </div>
        )}

        {phase === 'camera' && (
          <div style={{ display: 'grid', gap: 12 }}>
            <div className="camera-box">
              <video ref={videoRef} playsInline muted />
              <div className="camera-guide" />
              <div className="camera-hint">상표명이 네모 안에 들어오게 맞춰 주세요</div>
            </div>
            <button className="btn btn-primary btn-block" onClick={capture}><Camera size={22} />찍기</button>
            <button className="btn btn-ghost btn-block" onClick={reset}>취소</button>
          </div>
        )}

        {phase === 'working' && (
          <div style={{ display: 'grid', gap: 12 }}>
            {preview && <div className="camera-box" style={{ aspectRatio: '4 / 3' }}><img src={preview} alt="찍은 포장지" /></div>}
            <LoadingState label={stage || '글자 읽는 중'} progress={progress} />
          </div>
        )}

        {phase === 'failed' && (
          <div style={{ display: 'grid', gap: 12 }}>
            <ErrorState title="사진에서 글자를 읽지 못했습니다" action={<button className="btn btn-secondary" onClick={reset}><RotateCcw size={18} />다시 찍기</button>}>{error}</ErrorState>
            <ManualSearch onSearch={(t) => { setText(t); runMatch(t); setPhase('result'); }} open />
          </div>
        )}

        {phase === 'result' && (
          <div style={{ display: 'grid', gap: 14 }}>
            {preview && <div className="camera-box" style={{ aspectRatio: '4 / 3', maxHeight: 260 }}><img src={preview} alt="찍은 포장지" /></div>}
            <details className="card" open={cands.length === 0}>
              <summary style={{ fontWeight: 700, cursor: 'pointer', minHeight: 32 }}><ScanText size={18} style={{ verticalAlign: -3 }} /> 읽은 글자 확인·고치기</summary>
              <textarea className="textarea" style={{ marginTop: 10 }} value={text} onChange={(e) => setText(e.target.value)} aria-label="인식한 글자" />
              <button className="btn btn-secondary btn-sm" style={{ marginTop: 8 }} onClick={() => runMatch(text)}><Search size={16} />이 글자로 다시 찾기</button>
            </details>

            {cands.length === 0 ? (
              <EmptyState icon={<Search size={26} />} title="일치하는 농약을 찾지 못했습니다."
                action={<div className="btn-row"><button className="btn btn-secondary" onClick={reset}><RotateCcw size={18} />다시 찍기</button><Link className="btn btn-secondary" to="/search">이름으로 찾기</Link></div>}>
                현재 DB에 없는 농약이거나 글자가 잘 읽히지 않았을 수 있습니다.
              </EmptyState>
            ) : (
              <>
                <h2 className="h-sec">이 농약이 맞나요?</h2>
                <p className="small muted" style={{ marginTop: -8 }}>사진 속 글자와 비슷한 순서입니다. 포장지와 같은 제품을 직접 골라 주세요.</p>
                <div className="list">
                  {cands.map((c) => (
                    <div key={c.product.id} className="card" style={{ display: 'grid', gap: 10, borderColor: chosen === c.product.id ? 'var(--primary)' : undefined, borderWidth: chosen === c.product.id ? 2 : 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 21, fontWeight: 800 }}>{c.product.brandName}</div>
                          <div className="small muted">{c.product.itemName} · {c.product.registrationNo}</div>
                        </div>
                        <MoaBadge product={c.product} />
                      </div>
                      <div className="chips">{c.matched.map((m, i) => <span key={i} className={`tag ${m.how === 'exact' ? 'green' : ''}`}>{m.field} {m.how === 'exact' ? '일치' : '비슷함'}</span>)}</div>
                      {chosen === c.product.id ? (
                        <span className="tag ok" style={{ justifySelf: 'start' }}><Check size={15} />선택한 농약</span>
                      ) : (
                        <button className="btn btn-primary btn-sm" onClick={() => confirm(c.product.id)}><Check size={18} />네, 이 농약입니다</button>
                      )}
                    </div>
                  ))}
                </div>
                <button className="btn btn-ghost" onClick={reset}><RotateCcw size={18} />목록에 없어요 · 다시 찍기</button>
              </>
            )}

            {chosenProduct && (
              <div className="card" style={{ display: 'grid', gap: 10, background: 'var(--primary-light)', borderColor: 'var(--primary-line)' }}>
                <b style={{ fontSize: 18 }}>{josa(chosenProduct.brandName, '으로/로')} 무엇을 할까요?</b>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <Link className="btn btn-primary btn-sm" to={`/product/${encodeURIComponent(chosenProduct.id)}`}><FileText size={18} />상세정보</Link>
                  <Link className="btn btn-secondary btn-sm" to={`/alternatives${qs({ prev: chosenProduct.id, crop: undefined })}`}><ArrowLeftRight size={18} />다른 농약 찾기</Link>
                  <Link className="btn btn-secondary btn-sm" to={`/compare${qs({ a: chosenProduct.id, pick: 'b' })}`}><Scale size={18} />비교하기</Link>
                  {owned(chosenProduct.id) ? (
                    <Link className="btn btn-ghost btn-sm" to="/inventory"><Check size={18} />창고에 있음</Link>
                  ) : (
                    <button className="btn btn-secondary btn-sm" onClick={() => { addToInventory(chosenProduct.id, chosenProduct.brandName, chosenProduct.registrationNo); showToast('내 농약 창고에 넣었습니다.', '/inventory', '창고 보기'); }}><Package size={18} />창고에 추가</button>
                  )}
                  <Link className="btn btn-secondary btn-sm" style={{ gridColumn: '1 / -1' }} to={`/records/new${qs({ pid: chosenProduct.id })}`}><CalendarPlus size={18} />방제 기록 추가</Link>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}

function ManualSearch({ onSearch, open }: { onSearch: (t: string) => void; open?: boolean }) {
  const [t, setT] = useState('');
  return (
    <details className="card" open={open}>
      <summary style={{ fontWeight: 700, cursor: 'pointer', minHeight: 32 }}>사진 없이 포장지 글자 직접 입력하기</summary>
      <form style={{ display: 'grid', gap: 8, marginTop: 10 }} onSubmit={(e) => { e.preventDefault(); if (t.trim()) onSearch(t); }}>
        <input className="input" value={t} onChange={(e) => setT(e.target.value)} placeholder="예: 보양진, 69-살균-34" aria-label="포장지 글자" />
        <button className="btn btn-secondary btn-sm" type="submit"><Search size={16} />찾기</button>
      </form>
    </details>
  );
}

declare const __BUILD_TARGET__: string;
// 브라우저 OCR (Tesseract.js). 인식 엔진과 한국어 학습 데이터는 처음 사용할 때 CDN에서 내려받는다.
// 네트워크가 없거나 불러오기에 실패하면 호출부에서 직접 입력 검색으로 전환한다.
type Worker = { recognize: (img: HTMLCanvasElement) => Promise<{ data: { text: string; confidence: number } }>; terminate: () => Promise<unknown> };

let workerPromise: Promise<Worker> | null = null;
let progressCb: ((stage: string, p: number) => void) | null = null;

const STAGE: Record<string, string> = {
  'loading tesseract core': '인식 엔진 불러오는 중',
  'initializing tesseract': '인식 엔진 준비 중',
  'loading language traineddata': '한국어 글자 데이터 불러오는 중',
  'initializing api': '인식 준비 중',
  'recognizing text': '글자 읽는 중',
};

function getWorker() {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { createWorker } = await import('tesseract.js');
      // 웹 배포판: 함께 배포한 ./ocr/ 사용. 제출용 단일 HTML: 라이브러리 기본 CDN 사용(인터넷 필요)
      const local = __BUILD_TARGET__ === 'web' ? { workerPath: new URL('ocr/worker.min.js', document.baseURI).href, corePath: new URL('ocr/core/', document.baseURI).href, langPath: new URL('ocr/lang/', document.baseURI).href } : {};
      const w = await createWorker(['kor', 'eng'], 1, {
        ...local,
        logger: (m: { status: string; progress: number }) => progressCb?.(STAGE[m.status] ?? '처리 중', m.progress ?? 0),
      });
      return w as unknown as Worker;
    })().catch((e) => { workerPromise = null; throw e; });
  }
  return workerPromise;
}

/** 큰 사진을 줄이고 흑백·대비를 높여 인식률을 올린다 */
export async function prepareImage(src: Blob | HTMLCanvasElement): Promise<HTMLCanvasElement> {
  let source: CanvasImageSource;
  let w: number, h: number;
  if (src instanceof HTMLCanvasElement) { source = src; w = src.width; h = src.height; }
  else {
    const bmp = await createImageBitmap(src);
    source = bmp; w = bmp.width; h = bmp.height;
  }
  const scale = Math.min(1, 1800 / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.round(w * scale); c.height = Math.round(h * scale);
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(source, 0, 0, c.width, c.height);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const v = Math.max(0, Math.min(255, (y - 128) * 1.35 + 128));
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export async function recognize(canvas: HTMLCanvasElement, onProgress: (stage: string, p: number) => void, timeoutMs = 90000) {
  progressCb = onProgress;
  const timer = new Promise<never>((_, rej) => setTimeout(() => rej(new Error('timeout')), timeoutMs));
  const w = await Promise.race([getWorker(), timer]);
  const r = await Promise.race([w.recognize(canvas), timer]);
  progressCb = null;
  return { text: r.data.text, confidence: r.data.confidence };
}

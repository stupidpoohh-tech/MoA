// 웹 배포판에 OCR 엔진·학습 데이터를 함께 싣는다(외부 CDN 없이 동작). 결과: public/ocr/ (git 제외)
import { cpSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const NM = join(ROOT, 'node_modules');
const OUT = join(ROOT, 'public/ocr');
mkdirSync(join(OUT, 'core'), { recursive: true });
mkdirSync(join(OUT, 'lang'), { recursive: true });
cpSync(join(NM, 'tesseract.js/dist/worker.min.js'), join(OUT, 'worker.min.js'));
for (const v of ['lstm', 'simd-lstm', 'relaxedsimd-lstm']) {
  for (const ext of ['.js', '.wasm', '.wasm.js']) {
    const f = `tesseract-core-${v}${ext}`;
    if (existsSync(join(NM, 'tesseract.js-core', f))) cpSync(join(NM, 'tesseract.js-core', f), join(OUT, 'core', f));
  }
}
for (const l of ['kor', 'eng']) cpSync(join(NM, `@tesseract.js-data/${l}/4.0.0_best_int/${l}.traineddata.gz`), join(OUT, 'lang', `${l}.traineddata.gz`));
console.log('[ocr] public/ocr 에 OCR 엔진·한국어/영어 데이터 복사 완료');

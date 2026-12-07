// 단일 HTML 빌드 결과를 release/farm-moa.html 로 정리
import { copyFileSync, mkdirSync, statSync, readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(ROOT, 'release/single/index.html');
const dest = join(ROOT, 'release/farm-moa.html');
mkdirSync(dirname(dest), { recursive: true });
copyFileSync(src, dest);
const html = readFileSync(dest, 'utf8');
const external = [...html.matchAll(/(?:src|href)="(https?:[^"]+)"/g)].map((m) => m[1]);
console.log(`[single] ${dest.replace(ROOT + '/', '')} (${(statSync(dest).size / 1024).toFixed(0)} KB)`);
console.log(`[single] 외부 참조: ${external.length ? external.join(', ') : '없음'}`);

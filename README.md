# 팜모아 FARM MOA

**내 작물에 맞는 농약, 쉽고 정확하게.**
농업인을 위한 작용기작(MoA) 기반 농약 검색 및 방제관리 웹서비스입니다. 회원가입 없이 바로 쓰며, 보유 농약과 방제 기록은 기기 안에 저장됩니다.

| 홈 | 검색 결과 | 농약 상세 | 지난번과 다른 약 |
|---|---|---|---|
| ![](docs/screenshots/after/390x844/01-home-new.png) | ![](docs/screenshots/after/390x844/04-results.png) | ![](docs/screenshots/after/390x844/05-detail.png) | ![](docs/screenshots/after/390x844/06-alternatives.png) |

화면 디자인과 변경 내역은 [`docs/design-v2.md`](docs/design-v2.md)(2차 고도화: 디자인 시스템, 평가, 필요한 사진 목록)와 [`docs/design-changes.md`](docs/design-changes.md)(1차 개선)에 정리했습니다.

## 주요 기능

| 기능 | 화면 경로 | 내용 |
|---|---|---|
| 내 작물에 맞는 약 찾기 | `#/find` → `#/results` | 작물 → 병해충 → 등록 약제. ‘지난번에 쓴 농약’·‘수확 예정일’ 조건 버튼, 필터 시트(검색 결과에서 찾기·작용기작 그룹·내 농약·기록한 약·일수 충족), 약제 목록/작용기작별 보기 |
| 지난번과 다른 약 찾기 | `#/alternatives` | 이전 약을 상표명·포장지 촬영·창고·방제 기록에서 고르면 ‘다른 작용기작 / 확인 필요 / 같은 작용기작’ 순으로 표시 |
| 농약 비교하기 | `#/compare` | 핵심 비교(등록 여부·작용기작 그룹·성분·수확 전 일수·최대 횟수·주요 제한) 후 22개 항목을 4개 묶음으로 접어 비교, 공통 등록 작물·병해충 우선 |
| 포장지 찍어서 찾기 | `#/scan` | 카메라(가이드 프레임)·갤러리 → 기기 내 OCR(한/영) → 후보 제시 → 사용자 확인 → 상세·다른 약·비교·창고·기록으로 연결. 실패 시 직접 입력 |
| 수확 날짜에 맞춰 찾기 | `#/harvest` | 달력 또는 남은 일수 입력 → D-숫자, ‘수확 전 사용일수 조건 충족 / 미충족 / 추가 확인 필요’, 마지막 사용일 표시(오늘 사용 가정) |
| 내 농약 창고 | `#/inventory` | 추가(검색·촬영), 최근 사용일, 방제 기록 바로가기, 더보기(다른 작용기작 검색·비교·메모·빼기), 용도·그룹·작물 필터 |
| 방제 기록 | `#/records` | 기록 목록(기본)/달력, 날짜별 묶음, 추가(최근 값 미리 채움)·수정·삭제, 필터 시트, 작물·구역·병해충·시즌별 작용기작 사용 흐름, 같은 계열 연속 기록 안내, 제품별 사용 횟수 |
| 농약 계열별 보기 | `#/moa`, `#/moa/:그룹` | 작용 영역 → 그룹(‘카 그룹’, 이름, 약제 수, 상표명) → 상세. 그룹 상세: 국내·국제 코드, 작용점, 쉬운 설명, 전문 설명, 수기 도식 자리, 교차저항성 안내 |
| 이용 안내·백업 | `#/more` | 서비스 범위·주의, JSON 내보내기/가져오기(검증 후 병합), 데이터 출처 |
| 데이터 검증 | `#/verify` | Excel↔앱 행수 대조, 무작위 3개 약제 결과와 공식 자료 대조 기록란, 과제 조건 점검(인쇄 가능) |

## 빠른 시작

```bash
npm install
```

```bash
npm run dev
```

| 명령 | 하는 일 |
|---|---|
| `npm run data` | `data/source/*.xlsx` → `src/data/db.json` 변환, `reports/data-validation.md` 생성 |
| `npm run dev` | OCR 자원 복사 + 변환 + 개발 서버 |
| `npm run build` | 웹 배포판 → `dist/` (Cloudflare Pages용) |
| `npm run build:single` | 제출용 단일 HTML → `release/farm-moa.html` (DB·코드·스타일 내장) |
| `npm test` | 데이터·로직 단위 테스트(Vitest) |
| `npm run e2e` | 브라우저 시나리오·반응형·첫 화면 발견성 점검, 14개 화면 × 5개 크기 캡처(`docs/screenshots/after/`). 먼저 `npm run build` 후 `npx vite preview --port 4173` 실행 |

개발 환경: Node 22, React 19, TypeScript, Vite 8, React Router(해시 라우팅), Lucide 아이콘, Tesseract.js 7, ExcelJS(변환 전용).

## 데이터

### 업데이트 방법
1. 새 Excel을 `data/source/`에 넣습니다(파일은 하나만 둡니다. 다른 경로는 `FARM_MOA_XLSX=경로 npm run data`).
2. `npm run data` 실행 → `reports/data-validation.md`에서 행수 대조·경고를 확인합니다.
3. `npm test`로 Excel 재판독 대조 테스트를 돌립니다.
4. 빌드합니다.

시트 이름이 아니라 **헤더**(상표명·작물명·방제대상 / 상표명·국내 코드)로 시트를 찾습니다. 열 순서가 바뀌어도 됩니다.

### 정규화 구조 (`src/data/db.json`)
- `products` — 제품(등록번호 기준 ID `reg:69-살균-34`), 특징·주의사항 원문 보존 + 번호별 분리
- `registrations` — 작물·방제대상별 등록정보. `수확 21일 전, 5회` → `preHarvestDays 21`, `maxApplications 5`, 원문 보존. 해석 불가 시 `status: unparsed` → 화면에 ‘추가 확인 필요’
- `moaGroups` — `분류체계-국내코드`(예: `FRAC-카`) 단위 그룹, 국제 코드 목록, 작용점, 설명, 고정 색상, 공식 대조 상태
- `crops`, `targets`, `mappings`, `media`, `requirements`, `issues`
- 모든 레코드에 원본 시트·행 번호(`source`)가 있습니다.
- 사용자 데이터(`inventory`, `sprayRecords`, `preferences`)는 브라우저 `localStorage`(`farmmoa:v1`)에 저장됩니다.

두 시트 연결은 **상표명 + 유효성분 + 국내 코드**가 모두 맞을 때만 이뤄지며, 그렇지 않으면 국제 코드가 ‘미확인’으로 남습니다.

### 사람이 채우는 파일
| 파일 | 용도 |
|---|---|
| `data/verification.json` | 그룹별 IRAC/FRAC/HRAC 공식 원본 대조 결과(`verified`/`mismatch`, 확인자·날짜·출처), 데이터 확인일. **AI·스크립트는 채우지 않습니다.** 비어 있으면 앱에 ‘공식 자료 대조 전’ 표시 |
| `data/media.json` + `data/media/` | 수기 작용기작 도식(`moaDiagrams`에 그룹 ID로), 작물·병해충 사진(출처 필수). 없으면 ‘준비 중’ 표시 |
| `data/reference/moa-areas.json` | 코드 → 상위 작용 영역(호흡·신경 등)과 쉬운 설명 문구 |

## 작용기작 비교 규칙 (`src/logic/moa.ts`)
1. 국내 코드가 같으면 **같은 그룹**(국제 코드가 M04/M09처럼 달라도 국내 코드 기준)
2. 국내 코드가 다르지만 국제 코드 연결이 없으면 **확인 필요**
3. 국내 코드는 다른데 국제 코드가 같으면 **확인 필요**(자료 불일치)
4. IRAC 같은 주 그룹의 하위 그룹(4a/4c 등)은 **확인 필요**
5. 분류체계(FRAC/IRAC/HRAC)가 다르면 비교하지 않음
6. 공식 대조에서 `mismatch`로 기록된 그룹이 끼면 **확인 필요**
7. 위에 해당하지 않고 국내·국제 코드가 모두 다르면 **다른 그룹**

모든 판정에 「DB 기재 코드 기준 · 공식 자료 대조 전」 근거 표시와 교차저항성 예외(같은 그룹이라도 없을 수 있고, 다른 그룹이라도 대사 저항성으로 생길 수 있음)와 공식 대조 상태를 함께 표시합니다.

## 배포

### Cloudflare Pages
- 빌드 명령 `npm run build`, 출력 디렉터리 `dist`, Node 22
- 해시 라우팅이라 리다이렉트 설정이 필요 없습니다. `public/_headers`로 OCR 자원을 캐시합니다.
- 가장 큰 파일은 OCR 엔진(약 4.7MB)으로 Pages의 파일당 25MiB 제한 안입니다.

### 제출용 단일 HTML (`release/farm-moa.html`)
- DB(Excel 전 행), 코드, 스타일, (있다면) 수기 도식 이미지를 한 파일에 담습니다. 더블클릭으로 `file://`에서 열립니다.
- 검색·비교·작용기작 지도·수확일·창고·방제 기록·백업·검증 화면은 **인터넷 없이** 동작합니다(오프라인 시험 완료).

## OCR 의존성과 오프라인 범위

| 항목 | 웹 배포판(`dist`) | 제출용 단일 HTML |
|---|---|---|
| OCR 엔진·한국어/영어 학습 데이터 | 함께 배포(`/ocr/`, 약 25MB, 첫 사용 시 내려받고 브라우저가 캐시) | 첫 사용 시 jsDelivr CDN에서 내려받음 → **인터넷 필요** |
| 오프라인에서 OCR 실패 시 | ‘직접 입력하기’로 전환 | 동일 |
| 글꼴 | Pretendard(CDN). 실패 시 기기 기본 한글 글꼴 | 동일 |
| 카메라 실시간 미리보기 | HTTPS 또는 localhost에서만 가능. 그 외 기기 카메라 앱 촬영(`capture`)으로 전환 | `file://`에서는 촬영 앱/사진 불러오기 사용 |

사진은 기기 안에서만 처리하며 서버로 보내지 않습니다. OCR 결과는 후보일 뿐이며, 사용자가 ‘네, 이 농약입니다’를 눌러야 제품이 정해집니다.

## 알려진 제한사항
- **현재 DB는 과제 조건을 채우지 못합니다.** 사과 3세트, 세트당 약제 1~2개·그룹 1개입니다. 그래서 ‘지난번과 다른 약 찾기’의 다른 작용기작 후보가 현재는 비어 있습니다(로직은 테스트로 검증됨). 자세한 목록은 [`docs/outstanding.md`](docs/outstanding.md).
- 사용자 데이터는 기기 브라우저에만 저장되어, 브라우저 데이터 삭제 시 사라집니다(백업 기능 제공). 기기 간 동기화는 없습니다.
- 작물·병해충 사진은 출처 있는 자료가 없어 아이콘으로 대신합니다.
- 상위 작용 영역 표(`moa-areas.json`)는 코드 체계 구조를 정리한 것으로 사람의 확인이 필요합니다.

## 문서·보고서
- [`reports/data-validation.md`](reports/data-validation.md) — 데이터 변환·검증(행수 대조, 과제 조건, 검토 항목)
- [`reports/unit-test-results.md`](reports/unit-test-results.md) — 단위 테스트 38개
- [`reports/e2e-results.md`](reports/e2e-results.md) — 브라우저 시나리오 A~E, 저장·백업, 반응형 5개 너비, 첫 화면 발견성
- [`docs/design-v2.md`](docs/design-v2.md) — 2차 디자인 고도화: 디자인 시스템, 화면별 변경, 평가, 필요한 사진·데이터
- [`docs/design-changes.md`](docs/design-changes.md) — 1차 UI/UX 개선 내역, 전후 비교
- [`docs/outstanding.md`](docs/outstanding.md) — 미구현·추가 확인 필요 항목

## 폴더 구조
```
data/            원본 Excel, 사람이 채우는 검증·이미지 목록, 참조표
scripts/         build-data(변환·검증) · parsers · copy-ocr-assets · finalize-single · e2e
src/data/        db.json(생성) · types · repo(데이터 접근 계층 — 서버 API 전환 지점)
src/logic/       작용기작 비교 · 수확일 · 검색/OCR 매칭 · 방제 기록 분석 · 날짜
src/store/       기기 내 저장소 · 백업 검증
src/components/  공통 UI(GroupChip, ProductRow, Fold, BottomSheet, ProductPicker, DateSelector …)
src/pages/       화면
tests/           Vitest
release/         제출용 단일 HTML
```

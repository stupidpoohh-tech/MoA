# 팜모아 브라우저 기능 점검 결과

> `node scripts/e2e.mjs` 실행 결과 (2026-12-07, Chromium, 기준 화면 390×844)

| 점검 항목 | 결과 | 비고 |
|---|---|---|
| 시나리오 A: 작물 → 병해충 → 상세 → 내 농약 추가 | 통과 |  |
| 뒤로 가기 시 검색 조건 유지 | 통과 |  |
| 시나리오 D: 내 농약 창고 → 상세 → 방제 기록 추가 | 통과 |  |
| 시나리오 B: 반복 기록 안내 → 다른 농약 찾기 → 수확 예정일 필터 | 통과 |  |
| 시나리오 C: 포장지 촬영(사진 업로드) → 인식 → 확인 → 비교 | 통과 |  |
| OCR 실패 시 직접 입력 검색 | 통과 |  |
| 농약 비교: 같은/다른 작용기작 요약 | 통과 |  |
| 시나리오 E: 작용기작별 보기 → 그룹 상세 → 약제 선택 | 통과 |  |
| 수확 예정일: 과거 날짜 오류 | 통과 |  |
| 저장 유지: 새로고침·브라우저 재시작 | 통과 |  |
| 백업 내보내기 → 초기화 → 가져오기(덮어쓰기 없이 병합) | 통과 |  |
| 창고 삭제 | 통과 |  |
| 반응형 360/390/430/768/1440px × 10개 화면: 가로 스크롤·글자 잘림 없음 | 통과 |  |
| 필수 화면 14개 × 5개 크기 캡처 | 통과 | docs/screenshots/after/ |
| 첫 화면 발견성: 홈(검색·핵심 2·보조 2), 결과(조건·보기·필터), 찾기 CTA, 상세 하단 버튼, 촬영, 창고, 기록 | 통과 |  |
| 페이지 스크립트 오류 없음 | 통과 |  |

## 반응형 세부

| 너비 | 화면 | 문서 너비 | 잘린 요소 | 결과 |
|---|---|---|---|---|
| 360 | `/` | 360 | 0 | 통과 |
| 360 | `/find?crop=사과` | 360 | 0 | 통과 |
| 360 | `/results?crop=사과&target=겹무늬썩음병` | 360 | 0 | 통과 |
| 360 | `/product/reg:76-살균-28?crop=사과&target=점무늬낙엽병` | 360 | 0 | 통과 |
| 360 | `/compare?a=reg:69-살균-34&b=reg:76-살균-28` | 360 | 0 | 통과 |
| 360 | `/alternatives?crop=사과&target=겹무늬썩음병&prev=reg:69-살균-34` | 360 | 0 | 통과 |
| 360 | `/records?date=2026-05-20&m=2026-05` | 360 | 0 | 통과 |
| 360 | `/moa` | 360 | 0 | 통과 |
| 360 | `/inventory` | 360 | 0 | 통과 |
| 360 | `/verify` | 360 | 0 | 통과 |
| 390 | `/` | 390 | 0 | 통과 |
| 390 | `/find?crop=사과` | 390 | 0 | 통과 |
| 390 | `/results?crop=사과&target=겹무늬썩음병` | 390 | 0 | 통과 |
| 390 | `/product/reg:76-살균-28?crop=사과&target=점무늬낙엽병` | 390 | 0 | 통과 |
| 390 | `/compare?a=reg:69-살균-34&b=reg:76-살균-28` | 390 | 0 | 통과 |
| 390 | `/alternatives?crop=사과&target=겹무늬썩음병&prev=reg:69-살균-34` | 390 | 0 | 통과 |
| 390 | `/records?date=2026-05-20&m=2026-05` | 390 | 0 | 통과 |
| 390 | `/moa` | 390 | 0 | 통과 |
| 390 | `/inventory` | 390 | 0 | 통과 |
| 390 | `/verify` | 390 | 0 | 통과 |
| 430 | `/` | 430 | 0 | 통과 |
| 430 | `/find?crop=사과` | 430 | 0 | 통과 |
| 430 | `/results?crop=사과&target=겹무늬썩음병` | 430 | 0 | 통과 |
| 430 | `/product/reg:76-살균-28?crop=사과&target=점무늬낙엽병` | 430 | 0 | 통과 |
| 430 | `/compare?a=reg:69-살균-34&b=reg:76-살균-28` | 430 | 0 | 통과 |
| 430 | `/alternatives?crop=사과&target=겹무늬썩음병&prev=reg:69-살균-34` | 430 | 0 | 통과 |
| 430 | `/records?date=2026-05-20&m=2026-05` | 430 | 0 | 통과 |
| 430 | `/moa` | 430 | 0 | 통과 |
| 430 | `/inventory` | 430 | 0 | 통과 |
| 430 | `/verify` | 430 | 0 | 통과 |
| 768 | `/` | 768 | 0 | 통과 |
| 768 | `/find?crop=사과` | 768 | 0 | 통과 |
| 768 | `/results?crop=사과&target=겹무늬썩음병` | 768 | 0 | 통과 |
| 768 | `/product/reg:76-살균-28?crop=사과&target=점무늬낙엽병` | 768 | 0 | 통과 |
| 768 | `/compare?a=reg:69-살균-34&b=reg:76-살균-28` | 768 | 0 | 통과 |
| 768 | `/alternatives?crop=사과&target=겹무늬썩음병&prev=reg:69-살균-34` | 768 | 0 | 통과 |
| 768 | `/records?date=2026-05-20&m=2026-05` | 768 | 0 | 통과 |
| 768 | `/moa` | 768 | 0 | 통과 |
| 768 | `/inventory` | 768 | 0 | 통과 |
| 768 | `/verify` | 768 | 0 | 통과 |
| 1440 | `/` | 1440 | 0 | 통과 |
| 1440 | `/find?crop=사과` | 1440 | 0 | 통과 |
| 1440 | `/results?crop=사과&target=겹무늬썩음병` | 1440 | 0 | 통과 |
| 1440 | `/product/reg:76-살균-28?crop=사과&target=점무늬낙엽병` | 1440 | 0 | 통과 |
| 1440 | `/compare?a=reg:69-살균-34&b=reg:76-살균-28` | 1440 | 0 | 통과 |
| 1440 | `/alternatives?crop=사과&target=겹무늬썩음병&prev=reg:69-살균-34` | 1440 | 0 | 통과 |
| 1440 | `/records?date=2026-05-20&m=2026-05` | 1440 | 0 | 통과 |
| 1440 | `/moa` | 1440 | 0 | 통과 |
| 1440 | `/inventory` | 1440 | 0 | 통과 |
| 1440 | `/verify` | 1440 | 0 | 통과 |

## 첫 화면 발견성 세부

| 크기 | 화면 | 요소 | 개수 | 첫 화면 안(하단 메뉴와 겹치지 않음) |
|---|---|---|---|---|
| 360×800 | 01-home-new | `.search-input input` | 1 | 예 |
| 360×800 | 01-home-new | `.hero-card` | 2 | 예 |
| 360×800 | 01-home-new | `.tile` | 2 | 예 |
| 360×800 | 03-find | `.bottom-actions .btn` | 1 | 예 |
| 360×800 | 04-results | `.cond-btn` | 2 | 예 |
| 360×800 | 04-results | `.toolbar .seg` | 1 | 예 |
| 360×800 | 04-results | `.filter-btn` | 1 | 예 |
| 360×800 | 05-detail | `.bottom-actions .btn` | 2 | 예 |
| 360×800 | 05-detail | `.core-kv .kv` | 4 | 예 |
| 360×800 | 08-scan | `.camera-box` | 1 | 예 |
| 360×800 | 08-scan | `.btn-primary` | 1 | 예 |
| 360×800 | 10-inventory | `.stats` | 1 | 예 |
| 360×800 | 10-inventory | `.seg` | 1 | 예 |
| 360×800 | 11-records-list | `.filter-btn` | 1 | 예 |
| 360×800 | 11-records-list | `.topbar .btn` | 1 | 예 |
| 390×844 | 01-home-new | `.search-input input` | 1 | 예 |
| 390×844 | 01-home-new | `.hero-card` | 2 | 예 |
| 390×844 | 01-home-new | `.tile` | 2 | 예 |
| 390×844 | 03-find | `.bottom-actions .btn` | 1 | 예 |
| 390×844 | 04-results | `.cond-btn` | 2 | 예 |
| 390×844 | 04-results | `.toolbar .seg` | 1 | 예 |
| 390×844 | 04-results | `.filter-btn` | 1 | 예 |
| 390×844 | 05-detail | `.bottom-actions .btn` | 2 | 예 |
| 390×844 | 05-detail | `.core-kv .kv` | 4 | 예 |
| 390×844 | 08-scan | `.camera-box` | 1 | 예 |
| 390×844 | 08-scan | `.btn-primary` | 1 | 예 |
| 390×844 | 10-inventory | `.stats` | 1 | 예 |
| 390×844 | 10-inventory | `.seg` | 1 | 예 |
| 390×844 | 11-records-list | `.filter-btn` | 1 | 예 |
| 390×844 | 11-records-list | `.topbar .btn` | 1 | 예 |
| 430×932 | 01-home-new | `.search-input input` | 1 | 예 |
| 430×932 | 01-home-new | `.hero-card` | 2 | 예 |
| 430×932 | 01-home-new | `.tile` | 2 | 예 |
| 430×932 | 03-find | `.bottom-actions .btn` | 1 | 예 |
| 430×932 | 04-results | `.cond-btn` | 2 | 예 |
| 430×932 | 04-results | `.toolbar .seg` | 1 | 예 |
| 430×932 | 04-results | `.filter-btn` | 1 | 예 |
| 430×932 | 05-detail | `.bottom-actions .btn` | 2 | 예 |
| 430×932 | 05-detail | `.core-kv .kv` | 4 | 예 |
| 430×932 | 08-scan | `.camera-box` | 1 | 예 |
| 430×932 | 08-scan | `.btn-primary` | 1 | 예 |
| 430×932 | 10-inventory | `.stats` | 1 | 예 |
| 430×932 | 10-inventory | `.seg` | 1 | 예 |
| 430×932 | 11-records-list | `.filter-btn` | 1 | 예 |
| 430×932 | 11-records-list | `.topbar .btn` | 1 | 예 |
| 768×1024 | 01-home-new | `.search-input input` | 1 | 예 |
| 768×1024 | 01-home-new | `.hero-card` | 2 | 예 |
| 768×1024 | 01-home-new | `.tile` | 2 | 예 |
| 768×1024 | 03-find | `.bottom-actions .btn` | 1 | 예 |
| 768×1024 | 04-results | `.cond-btn` | 2 | 예 |
| 768×1024 | 04-results | `.toolbar .seg` | 1 | 예 |
| 768×1024 | 04-results | `.filter-btn` | 1 | 예 |
| 768×1024 | 05-detail | `.bottom-actions .btn` | 2 | 예 |
| 768×1024 | 05-detail | `.core-kv .kv` | 4 | 예 |
| 768×1024 | 08-scan | `.camera-box` | 1 | 예 |
| 768×1024 | 08-scan | `.btn-primary` | 1 | 예 |
| 768×1024 | 10-inventory | `.stats` | 1 | 예 |
| 768×1024 | 10-inventory | `.seg` | 1 | 예 |
| 768×1024 | 11-records-list | `.filter-btn` | 1 | 예 |
| 768×1024 | 11-records-list | `.topbar .btn` | 1 | 예 |
| 1440×900 | 01-home-new | `.search-input input` | 1 | 예 |
| 1440×900 | 01-home-new | `.hero-card` | 2 | 예 |
| 1440×900 | 01-home-new | `.tile` | 2 | 예 |
| 1440×900 | 03-find | `.bottom-actions .btn` | 1 | 예 |
| 1440×900 | 04-results | `.cond-btn` | 2 | 예 |
| 1440×900 | 04-results | `.toolbar .seg` | 1 | 예 |
| 1440×900 | 04-results | `aside .filter-group` | 3 | 예 |
| 1440×900 | 05-detail | `.bottom-actions .btn` | 2 | 예 |
| 1440×900 | 05-detail | `.core-kv .kv` | 4 | 예 |
| 1440×900 | 08-scan | `.camera-box` | 1 | 예 |
| 1440×900 | 08-scan | `.btn-primary` | 1 | 예 |
| 1440×900 | 10-inventory | `.stats` | 1 | 예 |
| 1440×900 | 10-inventory | `.seg` | 1 | 예 |
| 1440×900 | 11-records-list | `.filter-btn` | 1 | 예 |
| 1440×900 | 11-records-list | `.topbar .btn` | 1 | 예 |

포장지 인식 점검에는 상표명·품목명·등록번호를 글자로 렌더링한 시험용 이미지를 사용했습니다(실제 포장지 사진 아님).

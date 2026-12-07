# 팜모아 단위 테스트 결과

> `npm test` (Vitest) 실행 결과 · 2026-12-07 (UI/UX 개선 후 재실행)

**38개 중 38개 통과**

| 결과 | 파일 | 묶음 | 항목 |
|---|---|---|---|
| 통과 | tests/data.test.ts | Excel ↔ db.json | 상표명이 있는 Excel 행수와 등록정보 행수가 같다 |
| 통과 | tests/data.test.ts | Excel ↔ db.json | 모든 Excel 행이 원본 행 번호로 추적된다 |
| 통과 | tests/data.test.ts | Excel ↔ db.json | 제품 ID·등록정보 ID가 중복되지 않는다 |
| 통과 | tests/data.test.ts | Excel ↔ db.json | 등록번호 충돌 오류가 없다 |
| 통과 | tests/data.test.ts | Excel ↔ db.json | 등록정보의 제품 연결이 모두 유효하다 |
| 통과 | tests/data.test.ts | Excel ↔ db.json | 코드 매핑은 상표명+유효성분+국내코드가 모두 맞을 때만 연결된다 |
| 통과 | tests/data.test.ts | Excel ↔ db.json | 그룹의 제품 목록과 제품의 그룹이 일치한다 |
| 통과 | tests/data.test.ts | Excel ↔ db.json | AI·스크립트가 공식 검증 완료를 임의로 부여하지 않는다(verification.json 기본값) |
| 통과 | tests/data.test.ts | 원문 해석 | 수확 전 사용일수·최대 횟수 분리 |
| 통과 | tests/data.test.ts | 원문 해석 | 희석배수 |
| 통과 | tests/data.test.ts | 원문 해석 | 특징·주의사항 번호 분리와 원문 보존 |
| 통과 | tests/data.test.ts | 원문 해석 | 변환된 모든 등록정보 사용시기가 해석되었다(현재 DB) |
| 통과 | tests/logic.test.ts | 작용기작 비교 | 국내 코드가 같으면 같은 그룹(국제 코드가 달라도) |
| 통과 | tests/logic.test.ts | 작용기작 비교 | 국내·국제 코드가 모두 다르고 매핑이 확인되면 다른 그룹 |
| 통과 | tests/logic.test.ts | 작용기작 비교 | 국제 코드 미확인이면 문자열이 달라도 판단 보류 |
| 통과 | tests/logic.test.ts | 작용기작 비교 | 국내 코드는 다른데 국제 코드가 같으면 확인 필요 |
| 통과 | tests/logic.test.ts | 작용기작 비교 | IRAC 같은 주 그룹의 하위 그룹은 확인 필요 |
| 통과 | tests/logic.test.ts | 작용기작 비교 | 분류체계가 다르면 비교하지 않음 |
| 통과 | tests/logic.test.ts | 작용기작 비교 | 공식 대조에서 불일치로 기록된 그룹은 확인 필요 |
| 통과 | tests/logic.test.ts | 작용기작 비교 | 실제 DB: 보양진·부패왕 같음, 보양진·균메카 다름 |
| 통과 | tests/logic.test.ts | 수확 예정일 | 남은 일수 ≥ 수확 전 일수 → 충족 |
| 통과 | tests/logic.test.ts | 수확 예정일 | 부족하면 미충족 |
| 통과 | tests/logic.test.ts | 수확 예정일 | 일수 정보가 없으면 추가 확인 필요 |
| 통과 | tests/logic.test.ts | 수확 예정일 | 과거 날짜 오류 |
| 통과 | tests/logic.test.ts | 수확 예정일 | 날짜 계산(월·연 경계) |
| 통과 | tests/logic.test.ts | 검색·포장지 인식 매칭 | 상표명·성분·등록번호 검색 |
| 통과 | tests/logic.test.ts | 검색·포장지 인식 매칭 | OCR 텍스트에서 등록번호·코드 추출 |
| 통과 | tests/logic.test.ts | 검색·포장지 인식 매칭 | OCR 결과(오인식 포함)로 후보를 찾는다 |
| 통과 | tests/logic.test.ts | 검색·포장지 인식 매칭 | 관계없는 글자는 후보를 만들지 않는다 |
| 통과 | tests/logic.test.ts | 방제 기록 | 같은 구역에서 같은 그룹 연속 기록을 찾는다 |
| 통과 | tests/logic.test.ts | 방제 기록 | 구역이 다르면 연속으로 보지 않는다 |
| 통과 | tests/logic.test.ts | 방제 기록 | 제품별 시즌 사용 횟수 |
| 통과 | tests/logic.test.ts | 백업 | 내보낸 파일을 다시 검증하면 통과 |
| 통과 | tests/logic.test.ts | 백업 | 다른 형식은 거부 |
| 통과 | tests/logic.test.ts | 백업 | 형식이 틀린 항목은 제외 개수로 알린다 |
| 통과 | tests/logic.test.ts | 조사 | 받침에 맞춘다 |
| 통과 | tests/logic.test.ts | 화면 문구 지침 | 수확 일수 결과 표현 |
| 통과 | tests/logic.test.ts | 화면 문구 지침 | 금지 표현을 화면 코드에 쓰지 않는다 |

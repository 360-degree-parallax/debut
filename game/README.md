# DEBUT 게임 (시험판)
웹 텍스트 매니저 게임의 첫 개발 뼈대. 기술 사양: [docs/tech-spec.md](docs/tech-spec.md). 개발 기준: DEC(`../06-decisions/decision-log.md`) > 08-spec > 기획 문서.

## 돌리기
```bash
cd game
npm install
npm run dev          # http://localhost:5173  (주소 뒤에 ?dev 를 붙이면 개발자 도구)
npm run check        # 타입 검사 + 테스트 + config 검사(커밋 전에)
npm run build        # dist/ 정적 파일
npm run sync-data    # 07-ideation/data의 글 데이터 원본 → game/data 복사
```

## 웹페이지
https://claude.ai/artifact/XeQ9t2U7A7ZgBMjpUvZ8G7 (Claude 아티팩트, 처음엔 소유자만 봄; slug `f82af2a9-2d89-46bd-b7fd-bc83ca207358`). 주소 끝에 `#dev`를 붙이면 개발자 도구. 다시 올릴 때는 `npm run build` 뒤 `dist/` 파일을 같은 slug로 게시.

## 지금 되는 것 (2026-12-11)
- 하루 루프: 아침 브리핑 → 업무 큐 짜기 → 진행(게임 1시간 = 실제 1분) → 밤 정산 → 다음 날. 브라우저에 자동 저장, 창을 닫았다 열면 지난 시간만큼 따라잡음.
- 시험 업무 3종: 일정 조율 · 합동 연습 · 갈등 중재 → 관계 변화 · 기억 · 꼬리표 · 멤버 톡 · 결과 줄.
- 관계 8축(숨김) · 한줄평 87개 · 조사 · 목소리 카드(기질 · 화법 · 관계 · 상태로 말높이 · 웃음 · 덧붙임).
- 포텐(DEC-064 · 065) · 센스 · 기질 · 화법은 뽑기, 관계 시작값은 공통.
- 개발자 도구(`?dev`): 숨김 값 · 즉시 진행 · 하루/7일 넘기기 · 배속 · 새 판.

## 값의 상태
| 층 | 어디 | 예 |
|---|---|---|
| 확정(DEC) | 코드 타입 · `config/rules.json` status 확정 | 관계 8축 · 자연 변동률(DEC-069) · 계약 5년 |
| 가안 | `config/rules.json` status 가안 | 띠 경계 · 기억 수명 · 성장식 · 업무 시간 |
| 시험 전용 | `fixtures/test-start.json` | 관계 시작값 · 업무 변화량 · 성공 확률 · 시험 멤버 3명 |
`npm run check`가 status 없는 값을 막는다.

## 아직 아님 (결정 대기 · 후속)
- 미정 결정: 서바이벌 편입 · 데뷔조 인원 · 관계 비중(결정 자료 2) · 매니저/회사 M1~C5(결정 자료 1) · 관계 공통 시작값 · 하트 대상 · 매니저 나이(호칭은 늘 '매니저님').
- 후속 기능: 공백기 주 단위 루틴(DEC-059, Codex 공백기 결과 대기) · 나머지 업무 영역 · 기사/SNS · 회사 정산 · 계약 · 세대교체 · 3급 틀 본작업 · AI 채팅.
- 개발자 도구는 지금 `?dev` 주소로만 숨김. 출시 빌드에서 빼는 일은 남음.

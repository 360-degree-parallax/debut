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
플레이 주소(GitHub Pages): https://360-degree-parallax.github.io/debut/play/ — main에 합쳐져야 뜸. 게임을 고치면 `npm run build-play`로 저장소 맨 위 `play/`를 다시 만들어 같이 커밋.

https://claude.ai/artifact/XeQ9t2U7A7ZgBMjpUvZ8G7 (Claude 아티팩트, 처음엔 소유자만 봄; slug `f82af2a9-2d89-46bd-b7fd-bc83ca207358`). 주소 끝에 `#dev`를 붙이면 개발자 도구. 다시 올릴 때는 `npm run build` 뒤 `dist/` 파일을 같은 slug로 게시.

## 지금 되는 것 (v0.2, 2026-12-11)
기획 대조와 빠진 것: [docs/plan-gap-2026-12-11.md](docs/plan-gap-2026-12-11.md).
- 하루 루프: 아침 브리핑 → 업무 큐 → 진행 → 밤 정산 → 다음 날. 시험판 속도는 게임 1시간 = 실제 3초(DEC-073, 제품 기준은 1분 그대로). 자동 저장, 창을 다시 열면 지난 시간만큼 따라잡음.
- 업무 16개(8영역 × 2, `data/tasks.json`). 업무마다 방식 2~4개를 고르고, 일부 방식은 매니저 기술 단계가 있어야 열림(「조율 2 필요」).
- 판정(DEC-073): 성공 가능성 %를 미리 보여 주고, 주사위(d100) → 대성공 · 성공 · 실패 · 대실패. 결과 카드에 주사위 · 변화 칩(실력 · 상태 · 인기 · 잔고 · 기력 · 경험), 관계는 숫자 대신 바뀐 한줄평.
- 사건 · 연락 7종(`data/incidents.json`): 값이 문턱을 넘으면 열림(체력 ≤25 → 아프다는 톡 등) · 가벼운 것은 가끔. 선택지로 답하고 일부는 판정. 급한 사건은 시계를 멈춤. 시한이 지나면 멤버가 기질대로 정함.
- 매니저: 역량 5 × 세부 기술 15(경험 → 단계 0~3, 이름 가안) · 자질 4 · 기력. 회사 잔고 · 신임(가안), 그룹 인기 · 팬덤 · 여론.
- 목표: 27일째 「첫 월말 평가」(멤버 실력 평균 ≥ 45, 시험값).
- 관계 8축(숨김) · 한줄평 87개 · 조사 · 목소리 카드.
- 개발자 도구(`#dev`): 숨김 값 · 즉시 진행 · 하루/7일 넘기기 · 기술 경험 +6 · 사건 시험 · 배속 · 새 판.

## 값의 상태
| 층 | 어디 | 예 |
|---|---|---|
| 확정(DEC) | 코드 타입 · `config/rules.json` status 확정 | 관계 8축 · 자연 변동률(DEC-069) · 계약 5년 |
| 가안 | `config/rules.json` status 가안 | 띠 경계 · 기억 수명 · 성장식 · 업무 시간 |
| 가안 데이터 | `data/tasks.json` · `data/incidents.json` (파일 status 가안) | 업무 · 방식 · 효과량 · 사건 문턱 |
| 시험 전용 | `fixtures/test-start.json` | 관계 시작값 · 매니저 시작 경험 · 시험판 속도 · 평가 기준 · 시험 멤버 3명 |
`npm run check`가 status 없는 값을 막는다.

## 아직 아님 (결정 대기 · 후속)
- 미정 결정: 서바이벌 편입 · 데뷔조 인원 · 관계 비중(결정 자료 2) · 매니저/회사 M1~C5(결정 자료 1) · 관계 공통 시작값 · 하트 대상 · 매니저 나이(호칭은 늘 '매니저님').
- 후속 기능: 공백기 주 단위 루틴(DEC-059, Codex 공백기 결과 대기) · 사건 카드 연출 · 감지 예보 · 기사/SNS · 회사 정산 · 계약 · 세대교체 · 3급 틀 본작업 · AI 채팅.
- 개발자 도구는 지금 `?dev` 주소로만 숨김. 출시 빌드에서 빼는 일은 남음.

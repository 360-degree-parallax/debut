# 실제 플레이 기록

한 번의 첫 달 플레이에서 실제로 고른 경로다. 다른 선택지로 들어가는 화면은 [화면 키](../../../01-database/screens.md)로 따로 찾는다.

새 게임을 처음부터 첫 달 끝까지 직접 눌러 본 기록이다. [유저 플로우와 화면 지도](user-flow.md)의 그림과 실제 길이 같은지 대조하려고 만들었다.

- 기준 커밋: main 5e01b1b
- 화면: Chromium 1024×480, 모션 줄이기 켬
- 시드: 12345 (`?dev&layoutProbe&freeze&seed=12345`)
- 기록한 날: 2026-12-21
- 다시 돌리기: `cd game && node tests/play-walk.mjs` (약 2분 40초. 캡처와 `walk.json`을 다시 쓴다)
- 원자료: [walk.json](play-walk/walk.json) · 캡처 27장 [play-walk/](play-walk/)
- 페이지 오류: 0건

## 어떻게 눌렀나

- 우선순위가 정해진 규칙으로 눌렀다. 선택지는 늘 첫 번째, 검수는 「원문 유지」(단서 대조 화면이 열리면 한 번은 「게시 반려」), 일정은 빈 칸마다 첫 활동 배정이다.
- 개발 서랍(`.devdock`)은 한 번도 누르지 않았다. 저장 불러오기·건너뛰기도 쓰지 않았다.
- `?freeze` 때문에 게임 시계가 멈춘다. 시계가 필요한 화면(연습 응답 대기, 답장 대기)에서만 1.5초 동안 아무 동작이 없으면 `window.__debutClock.step(20)`으로 20분을 흘렸다. 표에는 「시계 20분 흘림」으로 남겼다.
- 종료 조건은 첫 월말 평가와 월말 결재 보고서를 닫는 순간이다. 그 뒤 주말 일정(28일 일요일)으로 자동 전환되는 것까지 보고 멈췄다.
- 화면 ID는 제보 키(`page/scene`)를 [map.mjs](../../infra/feedback/admin/map.mjs)의 `locatePage`로 바꾼 값이다. 상위 화면과만 맞으면 「지도에 없음」이라고 적었다.

## 실제로 간 길

```mermaid
flowchart TD
  A[시작 양식: 이름 · 성별] --> V1[프롤로그 대본 6장면]
  V1 --> G[그룹 이름 정하기]
  G --> H1[HOME]
  H1 --> W1[주간표: 칸 열기 → 배정 ×3 → 확정]
  W1 --> V2[퇴근 대본 → LINK 첫 대화]
  V2 --> D1[평일 진행: 아픈 톡 · 주말 약속 제안 · 전화]
  D1 --> WE1[1주 토 주말 방]
  WE1 -->|오전 · 오후 담기 → 대본| WE1
  WE1 -->|월요일 출근| T2[WEEK 02 제목 카드]
  T2 --> R1[노트북 보고 → 이번 주 평일 결과]
  R1 --> M[이번 주 목표 고르기]
  M --> W2[주간표 확정]
  W2 --> S[오늘의 정산]
  S -->|검수할 글 있음| F[오늘 마감 → 글 검수 · 단서 대조]
  F --> F2[오늘 마감 → 하루 마치기]
  S -->|없음| E[하루를 마치기 전에 확인창]
  E --> F2
  F2 -->|평일| HR[HOME: 이번 주 평일 진행하기]
  HR --> S
  F2 -->|토| WE2[주말 방]
  WE2 --> S
  F2 -->|일: 주간 평가| NX[다음 주로 → WEEK 제목 카드]
  NX --> M
  S -->|4주 일요일| EV[첫 월말 평가]
  EV --> MR[월말 결재 보고서]
  MR --> WE3[28일 주말 방: 여기서 멈춤]
```

한 주 안에서는 「정산 → 오늘 마감 → 하루 마치기」가 요일마다 돈다. 4주에 걸쳐 같은 모양이 세 번 되풀이됐고, 4주 일요일에 월말 평가로 빠졌다.

## 순서대로 본 화면

같은 화면에서 한 동작 안에 끝난 연속 단계는 한 줄로 묶었다. 주간표는 한 번 편성한 것을 한 줄로 묶었다. 게임 날짜는 화면 머리글에서 읽은 값이고, 읽지 못한 줄은 `-`다.

| 순서 | 게임 날짜 | 화면 ID | 키 | 제목 | 한 행동 | 캡처 |
|---|---|---|---|---|---|---|
| 1 | - | onboarding | `onboarding` | 매니저 | 이름 입력(한서) · 여성 선택 → 사원증 확인 → | [01](play-walk/01-onboarding.webp) |
| 2 | - | 지도에 없음 (상위 visual-novel) | `visual-novel/d1.pro-a` | WEEK 0108:00 · 저희 친한데요? | 다음 › ×2 | [02](play-walk/02-visual-novel-d1proa.webp) |
| 3 | - | 지도에 없음 (상위 visual-novel) | `visual-novel/d1.pro-b` | WEEK 0108:00 · 저희 친한데요? | 다음 › ×2 → 선택지 「“대표님은 하실 수 있겠어요?”」 → 선택지 「연습실로 가기」 |  |
| 4 | 1주 월 · DAY 2 | 지도에 없음 (상위 visual-novel) | `visual-novel/d1.door` | WEEK 01상가 2층08:00 · 저희 친한데요? | 다음 › ×2 → 선택지 「1연습실 문 열기」 | [03](play-walk/03-visual-novel-d1door.webp) |
| 5 | 1주 월 · DAY 2 | 지도에 없음 (상위 visual-novel) | `visual-novel/d1.call` | WEEK 01연습실08:00 · 저희 친한데요? | 다음 › ×2 |  |
| 6 | 1주 월 · DAY 2 | 지도에 없음 (상위 visual-novel) | `visual-novel/d1.call-b` | WEEK 01연습실08:00 · 저희 친한데요? | 다음 › ×2 |  |
| 7 | 1주 월 · DAY 2 | 지도에 없음 (상위 visual-novel) | `visual-novel/d1.meet` | WEEK 01첫 만남08:00 · 저희 친한데요? | 다음 › ×2 → 선택지 「1첫 일정 잡기」 |  |
| 8 | - | onboarding | `onboarding` | 그룹 이름 정하기 | 그룹 이름 입력(새벽넷) → 시작하기 → | [04](play-walk/04-onboarding.webp) |
| 9 | - | home | `home` | - | HOME 큰 버튼 「주간 일정 편성하기」 | [05](play-walk/05-home.webp) |
| 10 | 1주 월 | weekly-blocks ↔ weekly-activity | `weekly-planner/blocks` | 주간 일정 | 빈 칸 열기 → 활동 배정하기 ×3 → 「이번 주 일정 확정」 | [06](play-walk/06-weekly-blocks-blocks.webp) |
| 11 | 1주 월 · DAY 1 | 지도에 없음 (상위 visual-novel) | `visual-novel/d1.leave` | WEEK 01퇴근16:00 · 저희 친한데요? | 다음 › ×2 → 선택지 「LINK 열기」 |  |
| 12 | 1주 월 | 지도에 없음 (상위 link) | `link/d1.dm` | LINK | 바로 보기 › ×2 → 답장 칩 「원래는 뭐였는데?」 → 답장 보내기 | [08](play-walk/08-link-d1dm.webp) |
| 13 | 1주 월 | 지도에 없음 (상위 link) | `link/d1.group` | LINK | 바로 보기 › ×2 |  |
| 14 | 1주 목 · DAY 4 | visual-novel | `visual-novel` | DAY 04아프다는 톡14:00 | 선택지 「오늘은 쉬어체력 ↑ · 신뢰도 ↑ · 인지도 ↓」 | [09](play-walk/09-visual-novel.webp) |
| 15 | - | home | `home` | 아프다는 톡 — 남도하 | 모달 「확인」 | [10](play-walk/10-home.webp) |
| 16 | - | home | `home` | - | HOME 큰 버튼 「주말 약속 제안에 답해 주세요」 | [11](play-walk/11-home.webp) |
| 17 | - | overlay | `overlay` | 주말 약속 제안 | 주말 약속 제안 「약속 잡기」 | [12](play-walk/12-overlay.webp) |
| 18 | 1주 금 · DAY 5 | visual-novel | `visual-novel` | DAY 05아프다는 톡10:00 | 선택지 「오늘은 쉬어체력 ↑ · 신뢰도 ↑ · 인지도 ↓」 |  |
| 19 | 1주 금 · DAY 5 | home | `home` | 아프다는 톡 — 진태건 | 모달 「확인」 |  |
| 20 | 1주 금 · DAY 5 | call | `call` | 안준희 전화 | 전화 「받기」 → 전화 「계속 듣기」 ×2 → 전화 「내일 잘할 거야. 숨 크게 쉬고 누워」 → 전화 「이렇 | [13](play-walk/13-call.webp) |
| 21 | 1주 토 | weekend-room | `weekend/room` | - | 주말 「오전에 담기 →」 → 주말 「오전 시작하기 →」 | [14](play-walk/14-weekend-room-room.webp) |
| 22 | 1주 토 · DAY 6 | visual-novel | `visual-novel` | DAY 06토요일 · 음반점08:00 | 주말 일정으로 → | [15](play-walk/15-visual-novel.webp) |
| 23 | 1주 토 | weekend-room | `weekend/room` | - | 주말 「최현우 만나러 가기 →」 | [16](play-walk/16-weekend-room-room.webp) |
| 24 | 1주 토 · DAY 6 | visual-novel | `visual-novel` | DAY 06토요일 · 최현우 · 가편집 영상 같이 보기08:00 | 주말 일정으로 → |  |
| 25 | 1주 토 | weekend-room | `weekend/room` | - | 주말 「일요일로 →」 → 주말 「오전에 담기 →」 → 주말 「오전 시작하기 →」 | [17](play-walk/17-weekend-room-room.webp) |
| 26 | 1주 일 · DAY 7 | visual-novel | `visual-novel` | DAY 07일요일 · 음반점08:00 | 주말 일정으로 → |  |
| 27 | 1주 일 | weekend-room | `weekend/room` | - | 주말 「오후에 담기 →」 → 주말 「오후 시작하기 →」 |  |
| 28 | 1주 일 · DAY 7 | visual-novel | `visual-novel` | DAY 07일요일 · 음반점08:00 | 주말 일정으로 → |  |
| 29 | 1주 일 | weekend-room | `weekend/room` | - | 주말 「월요일 출근 →」 |  |
| 30 | 2주 월 · DAY 1 | overlay | `overlay` | WEEK 02 저만 일찍 오면 안 돼요? | 회차 제목 건너뛰기 | [18](play-walk/18-overlay.webp) |
| 31 | 2주 월 · DAY 1 | home | `home` | 노트북 · 대표에게 첫 주 보고 | 다음 › ×2 → 모달 「보고 마치기」 |  |
| 32 | 2주 월 · DAY 1 | home | `home` | 이번 주 평일 결과 | 시트 큰 버튼 「주말 일정 정하기›」 |  |
| 33 | 2주 월 · DAY 8 | home | `home` | 이번 주 목표 | 이번 주 목표 하나 고르기 → 목표 「합동 영상 선택하기」 |  |
| 34 | 2주 월 · DAY 8 | visual-novel | `visual-novel` | DAY 08누구 찍으세요? | 다음 › ×2 |  |
| 35 | - | home | `home` | - | HOME 큰 버튼 「주간 일정 편성하기」 |  |
| 36 | 2주 월 | weekly-blocks ↔ weekly-activity | `weekly-planner/blocks` | 주간 일정 | 빈 칸 열기 → 활동 배정하기 ×3 → 「이번 주 일정 확정」 |  |
| 37 | 2주 월 · DAY 8 | 지도에 없음 (상위 visual-novel) | `visual-novel/d2.junhee` | 오늘의 정산 | 다음 › ×2 → 선택지 「그럼. 내가 전화해 볼게.신뢰도 ↑」 → 선택지 「다음」 |  |
| 38 | 2주 월 · DAY 8 | home | `home` | 오늘의 정산 | 시트 큰 버튼 「게시물 검수하기 ›」 |  |
| 39 | 2주 월 · DAY 8 | overlay | `overlay` | 오늘의 정산 | wf-next 「게시물 검수하기 →」 | [19](play-walk/19-overlay.webp) |
| 40 | 2주 월 | home-review | `home/review` | - | 원문 유지 → 검수 확정 「원문 게시하기」 | [20](play-walk/20-home-review-review.webp) |
| 41 | 2주 월 · DAY 8 | overlay | `overlay` | 오늘의 정산 | wf-next 「하루 마치기 →」 |  |
| 42 | - | 지도에 없음 (상위 visual-novel) | `visual-novel/d3.time-a` | WEEK 02아침07:00 · 저만 일찍 오면 안 돼요? | 다음 › ×2 |  |
| 43 | - | home | `home` | - | HOME 큰 버튼 「이번 주 평일 진행하기」 |  |
| 44 | 2주 화 · DAY 9 | call | `call` | 안준희 전화 | 전화 「받기」 → 전화 「계속 듣기」 ×2 → 전화 「나도 못 간 지 오래야. 우리 둘 다 이번 달엔 가 보 |  |
| 45 | 2주 화 · DAY 9 | home | `home` | 오늘의 정산 | 시트 큰 버튼 「하루 마치기 ›」 |  |
| 46 | 2주 화 · DAY 9 | overlay | `overlay` | 하루를 마치기 전에 | 그대로 하루 마치기 › |  |
| 47 | 2주 화 · DAY 8 | overlay | `overlay` | 오늘의 정산 | wf-next 「하루 마치기 →」 |  |
| 48 | - | visual-novel | `visual-novel` | DAY 10기사 알림 · 모니터링 급증08:00 | 선택지 「덮는다인맥 소모 · 재확산 시 피해 ↑」 |  |
| 49 | - | home | `home` | 기사 알림 · 모니터링 급증 | 모달 「확인」 |  |
| 50 | - | home | `home` | - | HOME 큰 버튼 「이번 주 평일 진행하기」 → 응답 선택 「삼각대를 그대로 두고 넷이 한 번 더 맞추자.1 |  |
| 51 | 2주 수 · DAY 10 | visual-novel | `visual-novel` | DAY 10아프다는 톡18:00 | 선택지 「오늘은 쉬어체력 ↑ · 신뢰도 ↑ · 인지도 ↓」 |  |
| 52 | 2주 수 · DAY 10 | home | `home` | 아프다는 톡 — 남도하 | 모달 「확인」 |  |
| 53 | 2주 수 · DAY 10 | home | `home` | 오늘의 정산 | 시트 큰 버튼 「게시물 검수하기 ›」 |  |
| 54 | 2주 수 · DAY 8 | overlay | `overlay` | 오늘의 정산 | wf-next 「게시물 검수하기 →」 |  |
| 55 | 2주 수 | home-review | `home/review` | - | 구절 하나 짚기 → 근거 「준희의 부탁」 열기 |  |
| 56 | 2주 수 | home-compare | `home/compare` | - | 기억할 한 줄 고르기 → pd-main 「기록하고 대조하기」 → pd-main 「구절과 대조하기」 ×2 →  | [21](play-walk/21-home-compare-compare.webp) |
| 57 | 2주 수 | home-review | `home/review` | - | 반려하기 확인 |  |
| 58 | 2주 수 · DAY 8 | overlay | `overlay` | 오늘의 정산 | wf-next 「하루 마치기 →」 |  |
| 59 | 2주 목 · DAY 11 | visual-novel | `visual-novel` | DAY 11아프다는 톡10:00 | 선택지 「오늘은 쉬어체력 ↑ · 신뢰도 ↑ · 인지도 ↓」 |  |
| 60 | 2주 목 | home | `home` | 아프다는 톡 — 안준희 | 모달 「확인」 |  |
| 61 | 2주 목 | home | `home` | - | 시계 20분 흘림(__debutClock.step) ×2 |  |
| 62 | 2주 목 · DAY 11 | call | `call` | 안준희 전화 | 전화 「받기」 → 전화 「계속 듣기」 ×2 → 전화 「내일 잘할 거야. 숨 크게 쉬고 누워」 → 전화 「이렇 |  |
| 63 | 2주 목 · DAY 11 | home | `home` | 오늘의 정산 | 시트 큰 버튼 「하루 마치기 ›」 |  |
| 64 | 2주 목 · DAY 11 | overlay | `overlay` | 하루를 마치기 전에 | 그대로 하루 마치기 › |  |
| 65 | 2주 목 · DAY 8 | overlay | `overlay` | 오늘의 정산 | wf-next 「하루 마치기 →」 |  |
| 66 | - | visual-novel | `visual-novel` | DAY 12아프다는 톡08:00 | 선택지 「오늘은 쉬어체력 ↑ · 신뢰도 ↑ · 인지도 ↓」 |  |
| 67 | - | home | `home` | 아프다는 톡 — 진태건 | 모달 「확인」 |  |
| 68 | - | home | `home` | - | HOME 큰 버튼 「주말 약속 제안에 답해 주세요」 |  |
| 69 | - | overlay | `overlay` | 주말 약속 제안 | 주말 약속 제안 「약속 잡기」 |  |
| 70 | 2주 토 · DAY 12 | visual-novel | `visual-novel` | DAY 13아프다는 톡08:00 | 선택지 「오늘은 쉬어체력 ↑ · 신뢰도 ↑ · 인지도 ↓」 |  |
| 71 | 2주 토 · DAY 12 | home | `home` | 아프다는 톡 — 표승재 | 모달 「확인」 |  |
| 72 | 2주 토 · DAY 12 | home | `home` | 이번 주 평일 결과 | 시트 큰 버튼 「주말 일정 정하기›」 |  |
| 73 | 2주 토 | weekend-room | `weekend/room` | - | 주말 「한유리 만나러 가기 →」 |  |
| 74 | 2주 토 · DAY 13 | visual-novel | `visual-novel` | DAY 13토요일 · 한유리 · 성수동에서 커피08:00 | 주말 일정으로 → |  |
| 75 | 2주 토 | weekend-room | `weekend/room` | - | 주말 「오늘의 정산 →」 |  |
| 76 | 2주 토 · DAY 13 | home | `home` | 오늘의 정산 | 시트 큰 버튼 「하루 마치기 ›」 |  |
| 77 | 2주 토 · DAY 13 | overlay | `overlay` | 하루를 마치기 전에 | 그대로 하루 마치기 › |  |
| 78 | 2주 토 · DAY 8 | overlay | `overlay` | 오늘의 정산 | wf-next 「하루 마치기 →」 |  |
| 79 | 2주 일 | weekend-room | `weekend/room` | - | 주말 「일요일에 담기 →」 → 주말 「오늘 시작하기 →」 |  |
| 80 | 2주 일 · DAY 14 | visual-novel | `visual-novel` | DAY 14일요일 · 음반점08:00 | 주말 일정으로 → |  |
| 81 | 2주 일 | weekend-room | `weekend/room` | - | 주말 「오늘의 정산 →」 |  |
| 82 | 2주 일 · DAY 14 | home | `home` | 주간 평가 | 시트 큰 버튼 「게시물 검수하기 ›」 | [22](play-walk/22-home.webp) |
| 83 | 2주 일 · DAY 8 | overlay | `overlay` | 주간 평가 | wf-next 「게시물 검수하기 →」 | [23](play-walk/23-overlay.webp) |
| 84 | 2주 일 | home-review | `home/review` | - | 원문 유지 → 검수 확정 「원문 게시하기」 |  |
| 85 | 2주 일 · DAY 8 | overlay | `overlay` | 주간 평가 | wf-next 「다음 주로 →」 |  |
| 86 | 3주 월 · DAY 15 | overlay | `overlay` | WEEK 03 한 명이 없는데요 | 회차 제목 건너뛰기 |  |
| 87 | 3주 월 · DAY 15 | 지도에 없음 (상위 visual-novel) | `visual-novel/d1.greet` | 이번 주 목표 | 다음 › ×2 → 선택지 「그럼 오늘은 그냥 넷이서 인사만 해 줘.」 |  |
| 88 | 3주 월 · DAY 15 | 지도에 없음 (상위 visual-novel) | `visual-novel/d3.files` | 이번 주 목표 | 다음 › ×2 → 선택지 「승재 개인 영상“응. 네가 제일 잘한 걸로 줘.”」 |  |
| 89 | 3주 월 · DAY 15 | home | `home` | 이번 주 목표 | 이번 주 목표 하나 고르기 → 목표 「팬 소통 선택하기」 |  |
| 90 | - | home | `home` | - | HOME 큰 버튼 「주간 일정 편성하기」 |  |
| 91 | 3주 월 | weekly-blocks ↔ weekly-activity | `weekly-planner/blocks` | 주간 일정 | 빈 칸 열기 → 활동 배정하기 ×3 → 「이번 주 일정 확정」 |  |
| 92 | 3주 월 · DAY 15 | 지도에 없음 (상위 visual-novel) | `visual-novel/d3.night` | 오늘의 정산 | 다음 › ×2 |  |
| 93 | 3주 월 · DAY 15 | home | `home` | 오늘의 정산 | 시트 큰 버튼 「하루 마치기 ›」 |  |
| 94 | 3주 월 · DAY 15 | overlay | `overlay` | 하루를 마치기 전에 | 그대로 하루 마치기 › |  |
| 95 | 3주 월 · DAY 15 | overlay | `overlay` | 오늘의 정산 | wf-next 「하루 마치기 →」 |  |
| 96 | 3주 화 · DAY 16 | call | `call` | 진태건 전화 | 전화 「받기」 → 전화 「계속 듣기」 ×2 → 전화 「나도 먹고 갈게. 가면서 뭐 사 갈까?」 → 전화 「이 | [24](play-walk/24-call.webp) |
| 97 | 3주 화 · DAY 16 | home | `home` | 오늘의 정산 | 시트 큰 버튼 「게시물 검수하기 ›」 |  |
| 98 | 3주 화 · DAY 15 | overlay | `overlay` | 오늘의 정산 | wf-next 「게시물 검수하기 →」 |  |
| 99 | 3주 화 | home-review | `home/review` | - | 원문 유지 → 검수 확정 「원문 게시하기」 |  |
| 100 | 3주 화 · DAY 15 | overlay | `overlay` | 오늘의 정산 | wf-next 「하루 마치기 →」 |  |
| 101 | 3주 목 · DAY 18 | visual-novel | `visual-novel` | DAY 18아프다는 톡10:00 | 선택지 「오늘은 쉬어체력 ↑ · 신뢰도 ↑ · 인지도 ↓」 |  |
| 102 | - | home | `home` | 아프다는 톡 — 안준희 | 모달 「확인」 |  |
| 103 | - | home | `home` | - | HOME 큰 버튼 「주말 약속 제안에 답해 주세요」 |  |
| 104 | - | overlay | `overlay` | 주말 약속 제안 | 주말 약속 제안 「약속 잡기」 |  |
| 105 | 3주 금 · DAY 19 | visual-novel | `visual-novel` | DAY 19아프다는 톡10:00 | 선택지 「오늘은 쉬어체력 ↑ · 신뢰도 ↑ · 인지도 ↓」 |  |
| 106 | 3주 금 · DAY 19 | home | `home` | 아프다는 톡 — 진태건 | 모달 「확인」 |  |
| 107 | 3주 금 · DAY 19 | call | `call` | 안준희 전화 | 전화 「받기」 → 전화 「계속 듣기」 ×2 → 전화 「내일 잘할 거야. 숨 크게 쉬고 누워」 → 전화 「이렇 |  |
| 108 | 3주 토 · DAY 17 | home | `home` | 이번 주 평일 결과 | 시트 큰 버튼 「주말 일정 정하기›」 |  |
| 109 | 3주 토 | weekend-room | `weekend/room` | - | 주말 「강재욱 만나러 가기 →」 |  |
| 110 | 3주 토 · DAY 20 | visual-novel | `visual-novel` | DAY 20토요일 · 강재욱 · 연습실에서 동선 맞춰보기08:00 | 주말 일정으로 → |  |
| 111 | 3주 토 | weekend-room | `weekend/room` | - | 주말 「오늘의 정산 →」 |  |
| 112 | 3주 토 · DAY 20 | home | `home` | 오늘의 정산 | 시트 큰 버튼 「게시물 검수하기 ›」 |  |
| 113 | 3주 토 · DAY 15 | overlay | `overlay` | 오늘의 정산 | wf-next 「게시물 검수하기 →」 |  |
| 114 | 3주 토 | home-review | `home/review` | - | 원문 유지 → 검수 확정 「원문 게시하기」 |  |
| 115 | 3주 토 · DAY 15 | overlay | `overlay` | 오늘의 정산 | wf-next 「하루 마치기 →」 |  |
| 116 | 3주 일 · DAY 21 | visual-novel | `visual-novel` | DAY 21할 얘기 있어요08:00 | 다음 › ×2 → 선택지 「좀 쉬자. 일정은 내가 뺄게.」 → 선택지 「정산 비율을 올려 줄게.매달 40만원 |  |
| 117 | 3주 일 | weekend-room | `weekend/room` | - | 주말 「일요일에 담기 →」 → 주말 「오늘 시작하기 →」 |  |
| 118 | 3주 일 · DAY 21 | visual-novel | `visual-novel` | DAY 21일요일 · 음반점08:00 | 주말 일정으로 → |  |
| 119 | 3주 일 | weekend-room | `weekend/room` | - | 주말 「오늘의 정산 →」 |  |
| 120 | 3주 일 · DAY 21 | home | `home` | 주간 평가 | 시트 큰 버튼 「하루 마치기 ›」 |  |
| 121 | 3주 일 · DAY 21 | overlay | `overlay` | 하루를 마치기 전에 | 그대로 하루 마치기 › |  |
| 122 | 3주 일 · DAY 15 | overlay | `overlay` | 주간 평가 | wf-next 「다음 주로 →」 |  |
| 123 | 4주 월 · DAY 22 | overlay | `overlay` | WEEK 04 형이라고 불러도 돼요? | 회차 제목 건너뛰기 |  |
| 124 | 4주 월 · DAY 22 | 지도에 없음 (상위 visual-novel) | `visual-novel/d4.morning` | 이번 주 목표 | 다음 › ×2 → 선택지 「도하와 드라마 이야기하기」 |  |
| 125 | 4주 월 · DAY 22 | visual-novel | `visual-novel` | 이번 주 목표 | 다음 › ×2 |  |
| 126 | 4주 월 · DAY 22 | 지도에 없음 (상위 visual-novel) | `visual-novel/d2.doha` | 이번 주 목표 | 다음 › ×2 → 선택지 「솔직히 말하면 나도 기범이야.마음 ↑신뢰도 ↑」 → 선택지 「다음」 |  |
| 127 | 4주 월 · DAY 22 | home | `home` | 이번 주 목표 | 이번 주 목표 하나 고르기 → 목표 「개인 면담 선택하기」 |  |
| 128 | - | home | `home` | - | HOME 큰 버튼 「주간 일정 편성하기」 |  |
| 129 | 4주 월 | weekly-blocks ↔ weekly-activity | `weekly-planner/blocks` | 주간 일정 | 빈 칸 열기 → 활동 배정하기 ×3 → 「이번 주 일정 확정」 |  |
| 130 | 4주 월 · DAY 22 | 지도에 없음 (상위 visual-novel) | `visual-novel/d4.junhee-a` | 오늘의 정산 | 다음 › |  |
| 131 | 4주 월 · DAY 22 | 지도에 없음 (상위 visual-novel) | `visual-novel/d4.group` | 오늘의 정산 | 다음 › ×2 |  |
| 132 | 4주 월 · DAY 22 | home | `home` | 오늘의 정산 | 시트 큰 버튼 「게시물 검수하기 ›」 |  |
| 133 | 4주 월 · DAY 22 | overlay | `overlay` | 오늘의 정산 | wf-next 「게시물 검수하기 →」 |  |
| 134 | 4주 월 | home-review | `home/review` | - | 구절 하나 짚기 → 근거 「준희의 부탁」 열기 |  |
| 135 | 4주 월 | home-compare | `home/compare` | - | pd-main 「구절과 대조하기」 ×2 → 게시 반려 |  |
| 136 | 4주 월 | home-review | `home/review` | - | 반려하기 확인 |  |
| 137 | 4주 월 · DAY 22 | overlay | `overlay` | 오늘의 정산 | wf-next 「하루 마치기 →」 |  |
| 138 | 4주 화 · DAY 23 | call | `call` | 안준희 전화 | 전화 「받기」 → 전화 「계속 듣기」 ×2 → 전화 「나도 못 간 지 오래야. 우리 둘 다 이번 달엔 가 보 |  |
| 139 | 4주 화 · DAY 23 | home | `home` | 오늘의 정산 | 시트 큰 버튼 「하루 마치기 ›」 |  |
| 140 | 4주 화 · DAY 23 | overlay | `overlay` | 하루를 마치기 전에 | 그대로 하루 마치기 › |  |
| 141 | 4주 화 · DAY 22 | overlay | `overlay` | 오늘의 정산 | wf-next 「하루 마치기 →」 |  |
| 142 | - | visual-novel | `visual-novel` | DAY 24기사 알림 · 모니터링 급증08:00 | 선택지 「덮는다인맥 소모 · 재확산 시 피해 ↑」 |  |
| 143 | - | home | `home` | 기사 알림 · 모니터링 급증 | 모달 「확인」 |  |
| 144 | - | home | `home` | - | HOME 큰 버튼 「이번 주 평일 진행하기」 |  |
| 145 | 4주 수 · DAY 24 | visual-novel | `visual-novel` | DAY 24아프다는 톡14:00 | 선택지 「오늘은 쉬어체력 ↑ · 신뢰도 ↑ · 인지도 ↓」 |  |
| 146 | 4주 수 · DAY 24 | home | `home` | 아프다는 톡 — 표승재 | 모달 「확인」 |  |
| 147 | 4주 수 · DAY 24 | home | `home` | 오늘의 정산 | 시트 큰 버튼 「게시물 검수하기 ›」 |  |
| 148 | 4주 수 · DAY 22 | overlay | `overlay` | 오늘의 정산 | wf-next 「게시물 검수하기 →」 |  |
| 149 | 4주 수 | home-review | `home/review` | - | 원문 유지 → 검수 확정 「원문 게시하기」 |  |
| 150 | 4주 수 · DAY 22 | overlay | `overlay` | 오늘의 정산 | wf-next 「하루 마치기 →」 |  |
| 151 | 4주 목 · DAY 25 | visual-novel | `visual-novel` | DAY 25아프다는 톡10:00 | 선택지 「오늘은 쉬어체력 ↑ · 신뢰도 ↑ · 인지도 ↓」 |  |
| 152 | 4주 목 | home | `home` | 아프다는 톡 — 안준희 | 모달 「확인」 |  |
| 153 | 4주 목 | home | `home` | - | 시계 20분 흘림(__debutClock.step) ×2 |  |
| 154 | 4주 목 · DAY 25 | call | `call` | 표승재 전화 | 전화 「받기」 → 전화 「계속 듣기」 ×2 → 전화 「도하 옆에 있어? 직접 물어보자.」 → 전화 「이렇게  | [25](play-walk/25-call.webp) |
| 155 | 4주 목 · DAY 25 | visual-novel | `visual-novel` | DAY 25일정 근거를 묻는 톡14:00 | 선택지 「자료를 보내 준다경계심 ↓ · 신뢰도 ↑」 |  |
| 156 | 4주 목 · DAY 25 | home | `home` | 일정 근거를 묻는 톡 — 남도하 | 모달 「확인」 |  |
| 157 | 4주 목 · DAY 25 | home | `home` | 오늘의 정산 | 시트 큰 버튼 「하루 마치기 ›」 |  |
| 158 | 4주 목 · DAY 25 | overlay | `overlay` | 하루를 마치기 전에 | 그대로 하루 마치기 › |  |
| 159 | 4주 목 · DAY 22 | overlay | `overlay` | 오늘의 정산 | wf-next 「하루 마치기 →」 |  |
| 160 | - | home | `home` | - | HOME 큰 버튼 「주말 약속 제안에 답해 주세요」 |  |
| 161 | - | overlay | `overlay` | 주말 약속 제안 | 주말 약속 제안 「약속 잡기」 |  |
| 162 | 4주 금 · DAY 26 | visual-novel | `visual-novel` | DAY 26아프다는 톡10:00 | 선택지 「오늘은 쉬어체력 ↑ · 신뢰도 ↑ · 인지도 ↓」 |  |
| 163 | 4주 금 | home | `home` | 아프다는 톡 — 진태건 | 모달 「확인」 |  |
| 164 | 4주 금 | home | `home` | - | 시계 20분 흘림(__debutClock.step) ×2 |  |
| 165 | 4주 금 · DAY 26 | call | `call` | 안준희 전화 | 전화 「받기」 → 전화 「계속 듣기」 ×2 → 전화 「나도 못 간 지 오래야. 우리 둘 다 이번 달엔 가 보 |  |
| 166 | 4주 금 · DAY 26 | home | `home` | 오늘의 정산 | 시트 큰 버튼 「게시물 검수하기 ›」 |  |
| 167 | 4주 금 · DAY 22 | overlay | `overlay` | 오늘의 정산 | wf-next 「게시물 검수하기 →」 |  |
| 168 | 4주 금 | home-review | `home/review` | - | 원문 유지 → 검수 확정 「원문 게시하기」 |  |
| 169 | 4주 금 · DAY 22 | overlay | `overlay` | 오늘의 정산 | wf-next 「하루 마치기 →」 |  |
| 170 | 4주 토 | weekend-room | `weekend/room` | - | 주말 「윤세진 만나러 가기 →」 |  |
| 171 | 4주 토 · DAY 27 | visual-novel | `visual-novel` | DAY 27토요일 · 윤세진 · 다음 촬영 헤어 상담08:00 | 주말 일정으로 → |  |
| 172 | 4주 토 | weekend-room | `weekend/room` | - | 주말 「오늘의 정산 →」 |  |
| 173 | 4주 토 · DAY 27 | home | `home` | 오늘의 정산 | 시트 큰 버튼 「하루 마치기 ›」 |  |
| 174 | 4주 토 · DAY 27 | overlay | `overlay` | 하루를 마치기 전에 | 그대로 하루 마치기 › |  |
| 175 | 4주 토 · DAY 22 | overlay | `overlay` | 오늘의 정산 | wf-next 「하루 마치기 →」 |  |
| 176 | 4주 일 · DAY 28 | evaluation-monthly | `evaluation/monthly` | DAY 28첫 월말 평가08:00 | 평가 「평가 결과 보기 ›」 → 평가 「확인 ›」 | [26](play-walk/26-evaluation-monthly-monthly.webp) |
| 177 | 4주 일 · DAY 28 | home | `home` | 월말 결재 보고서 | 보고 항목 고르기 ×2 → 모달 「결재 올리기 3 / 3」 → 모달 「노트북 닫기」 | [27](play-walk/27-home.webp) |
| 178 | 4주 일 | weekend-room | `weekend/room` | - | (자동 전환) |  |

## 지도와 다른 점

user-flow.md의 「일상과 주간 운영」 그림, 「검수 분기」 그림, 「지도 밖에서 들어오는 흐름」 표와 비교했다. 이 길에서 눈으로 확인한 것만 적는다. 다른 선택을 하면 달라질 수 있다.

### 그림에 없는 화면이 나왔다

1. **프롤로그 대본이 시작 양식 사이에 끼었다.** 그림은 「이름 · 성별 · 그룹명」이 한 상자다. 실제로는 이름·성별 → 대본 6장면(`d1.pro-a` · `pro-b` · `door` · `call` · `call-b` · `meet`) → 그룹 이름 정하기 → HOME 순서였다. 회사 이름 칸은 나오지 않았다(기본값 사용).
2. **「이번 주 목표 고르기」가 그림에 없다.** 2주차 월요일부터 매주 나왔다(목표 고르기 → 소개 대본). 1주차에는 없었다. 「지도 밖」 표에도 없다. 화면 ID는 상위 `home`뿐이다.
3. **월말 결재 보고서가 지도에 없다.** 월말 평가를 확인하면 「월말 결재 보고서」(항목 3개 고르기 → 결재 올리기 → 노트북 닫기)가 먼저 나왔다. 제보 키는 `home`이다.
4. **「하루를 마치기 전에」 확인창이 없다.** 정산에서 「하루 마치기」를 누르면 이 창이 8번 떴다(「그대로 하루 마치기」로 통과). 그림에는 정산 → 하루 마치기가 바로 이어진다.
5. **「아프다는 톡」 · 「기사 알림」 · 「일정 근거를 묻는 톡」 사건 대본과 확인 모달**이 평일 진행 도중 자주 멈춘다. 대본 장면은 모두 상위 `visual-novel`로만 맞는다.
6. **연습 응답 대기(RunA2) 화면**은 제보 키가 `home`이고 장면이 없다. 지도에 따로 없다.
7. **전화창은 평일 진행 중에 걸려 왔다.** `call`은 지도에 있다. 그림의 아침 창 상자와는 다른 시점(낮 · 저녁)에도 떴다.
8. **LINK 첫 대화**(`d1.dm` · `d1.group`)는 `link`로만 맞고, 장면 단위 ID는 없다.

### 순서가 다르다

9. **1주차 평일 결과 카드가 주말 뒤에 나왔다.** 그림은 평일이 끝나면 주간 결과 카드를 거쳐 주말로 간다. 1주차는 금요일 전화 뒤 바로 토요일 주말 방이었다. 「이번 주 평일 결과」 카드는 2주차 월요일(WEEK 02 제목 카드 → 노트북 보고 뒤)에 「금요일까지 마쳤어요. 주말 일정을 확인해 주세요」라고 떴다. 2주차와 3주차는 토요일 주말 방 바로 앞에 나왔다.
10. **확정 뒤에도 월요일 정산이 먼저 나왔다.** 2주차부터는 주간표를 확정하면 월요일 대본 → 정산 → 오늘 마감 → 하루 마치기를 거친 뒤에야 HOME에 「이번 주 평일 진행하기」가 다시 나왔다. 그림은 「확정 · 평일 진행하기」가 한 버튼이다. 1주차는 확정 바로 뒤 퇴근 대본 → LINK로 이어졌다.
11. **주간 성적표 위치.** 그림은 금요일 정산에서 주간 성적표로 간다. 이 길의 금요일 정산(2~4주)은 모두 「오늘의 정산」이었다. 제목이 「주간 평가」인 정산은 일요일(2·3주)에 나왔다.
12. **약속 제안 위치.** 금요일 약속 제안(`overlay`)은 그림대로였다. 다만 1~4주차 모두 HOME 큰 단추가 「주말 약속 제안에 답해 주세요」로 바뀐 뒤에 열렸다.
13. **주말 방이 일요일 정산에도 걸렸다.** 토요일 주말 방의 「오늘의 정산 →」 단추로 정산에 들어갔다. 그림은 주말 활동 → 정산 한 줄이다. 주말 방에서는 오전 · 오후를 따로 「담기 → 시작하기」로 눌러야 했다.

### 맞았던 것

- 검수 분기: 「원문 유지」는 좌우 교정(`home-review`), 구절 선택 후 근거 열기는 단서 대조(`home-compare`)로 갔다. 그림의 두 갈래와 같다.
- 정산 → 오늘 마감 → 하루 마치기 순서(2주차 이후), 주간표 3칸 편성, 금요일 주말 약속 제안, 평가 진입이 평일 진행 중단으로 이어지는 것은 그림과 맞았다.
- 제보 키 불일치는 없었다. 지도에 없다고 표시한 줄은 모두 상위 화면(`visual-novel` · `link`)에만 맞은 경우다.

### 화면에서 본 문제

- **단서 대조 화면 아래 줄이 탭 바에 가린다.** 1024×480에서 「보류 · 게시 반려 · 공개 미리보기」 줄(y 약 431~475)이 하단 탭 바와 겹쳤다. [캡처 21](play-walk/21-home-compare-compare.webp)을 보면 줄 일부만 보인다.

### 도달 못 함

| 화면 | 까닭 |
|---|---|
| `evaluation-result` (데뷔 평가 결과) | 이 기록에서는 월말 평가(`evaluation-monthly`)만 나왔다. 데뷔 평가는 나오지 않았다 |
| PULSE · STORE · TEAM · 수첩 · 전체 메뉴 | 규칙이 한 번도 이 탭을 열지 않았다 |
| 활동기 주말(데뷔 뒤) | 데뷔 전에 멈췄다 |
| 5주차 이후 | 첫 월말 평가 뒤에서 멈췄다 |
| `post-detail` · `save-recovery` · `link-gallery` | 규칙이 열지 않았다 |

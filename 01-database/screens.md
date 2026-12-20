# 제보 화면 키

[원본](../game/infra/feedback/admin/map.mjs) · [DB 목록](README.md) · 기준 8be1c67

대시는 값이 없다는 뜻이다. 분류용 항목에는 제보 값을 새로 부여하지 않는다. 이 표는 화면 분류이며 실제 방문 기록이나 캡처 완료 목록으로 사용하지 않는다.

| id | 화면 | 상위 id | page | scene | 진입 경로 |
|---|---|---|---|---|---|
| onboarding | 시작·튜토리얼 | — | onboarding | — | App / FirstWeek |
| save-recovery | 저장 복구 | — | save-recovery | — | App / SaveRecovery |
| home | HOME | — | home | — | App → Today |
| home-review | 글 검수 | home | home | review | Today → WordReview |
| home-compare | 단서 대조 | home-review | home | compare | WordReview → 단서 대조 |
| weekly-planner | 주간표 | home | weekly-planner | — | Today → Week / WeekBlocks |
| weekly-blocks | 블록 편성 | weekly-planner | weekly-planner | blocks | WeekBlocks |
| weekly-activity | 활동 고르기 | weekly-planner | weekly-planner | activity | WeekBlocks → 활동 선택 |
| weekly-grid | 칸별 편집 | weekly-planner | weekly-planner | grid | WeekBlocks → 주간 일정 상세 |
| weekend | 매니저의 방 | home | weekend | — | Today → PersonalWeekend |
| weekend-room | 방 메인 | weekend | weekend | room | PersonalWeekend |
| weekend-activity | 개인 일정 선택 | weekend | weekend | activity | PersonalWeekend → 활동 |
| weekend-evidence | 검수 자료 | weekend | weekend | evidence | PersonalWeekend → 검수 자료 |
| evaluation | 평가 | home | evaluation | — | App → EvalScene |
| evaluation-monthly | 월말 평가 | evaluation | evaluation | monthly | EvalScene → 월말 |
| evaluation-result | 평가 결과 | evaluation | evaluation | result | EvalScene → 공개된 판정 |
| visual-novel | 비주얼노벨 | home | visual-novel | — | App / Today → VnStage |
| call | 전화 | home | call | — | App → Call |
| overlay | 공통 팝업 | home | overlay | — | App → 활성 팝업 |
| link | LINK | — | link | — | App → Chat |
| link-chats | 대화 목록 | link | link | chats | Chat → 대화 |
| link-room | 대화방 | link | link | room | Chat → 대화 상세 |
| link-friends | 친구 | link | link | friends | Chat → 친구 |
| link-gallery | 사진첩 | link | link | gallery | Chat → 사진첩 |
| pulse | PULSE | — | pulse | — | App → Feed |
| pulse-feed | 피드 | pulse | pulse | feed | PULSE → 피드 |
| pulse-buzz | BUZZ | pulse | pulse | buzz | PULSE → BUZZ |
| pulse-scoop | SCOOP | pulse | pulse | scoop | PULSE → SCOOP |
| pulse-review | 글 검수 | pulse | pulse | review | PULSE → WordReview |
| pulse-compare | 단서 대조 | pulse-review | pulse | compare | WordReview → 단서 대조 |
| post | POST | — | post | — | App → POST |
| post-inbox | 업무 메일함 | post | post | inbox | POST → 목록 |
| post-detail | 메일 본문 | post | post | detail | POST → 본문 |
| post-review | 글 검수 | post | post | review | POST → WordReview |
| post-compare | 단서 대조 | post-review | post | compare | WordReview → 단서 대조 |
| team | TEAM | — | team | — | App → MePane |
| settings | 설정 | team | settings | — | TEAM → 설정 |
| store | STORE | — | store | — | App → Storefront |
| store-shop | 상품 목록 | store | store | shop | STORE → shop |
| store-attend | 출석 달력 | store | store | attend | STORE → attend |
| store-gacha | 뽑기 | store | store | gacha | STORE → gacha |
| store-pass | 매니저 패스 | store | store | pass | STORE → pass |
| store-costume | 코스튬 | store | store | costume | STORE → costume |
| store-tickets | 대화권 | store | store | tickets | STORE → tickets |
| store-topup | 충전 | store | store | topup | STORE → topup |
| notebook | 수첩 | — | notebook | — | App → Notebook |
| menu | 전체 메뉴 | — | menu | — | App → StatusBar |

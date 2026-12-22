# DEBUT 화면 DB

[캡처가 있는 UX 맵](../game/docs/plans/user-flow.md) · [JSON](screens.json) · [관리자 분류](../game/infra/feedback/admin/map.mjs) · [제보 판정](../game/src/feedback.ts)

분류 47개 중 실화면 39장, 상위 분류 7개, 미연결 1개다. 화면 ID를 누르면 해당 캡처 또는 대표 화면으로 이동한다. 상위 분류의 관측값은 비워 둔다. 기대 키와 실제 키 표기는 page / scene 순서다.

| 화면 ID | 이름 | 상위 ID | 기대 키 | 관측 키 | 상태 | 코드 경로 |
|---|---|---|---|---|---|---|
| [onboarding](../game/docs/plans/user-flow.md#view-onboarding) | 시작·튜토리얼 | — | onboarding / — | onboarding / — | 일치 | App / FirstWeek |
| [save-recovery](../game/docs/plans/user-flow.md#view-save-recovery) | 저장 복구 | — | save-recovery / — | save-recovery / — | 일치 | App / SaveRecovery |
| [home](../game/docs/plans/user-flow.md#view-home) | HOME | — | home / — | home / — | 일치 | App → Today |
| [home-review](../game/docs/plans/user-flow.md#view-home-review) | 글 검수 | home | home / review | home / review | 일치 | Today → WordReview |
| [home-compare](../game/docs/plans/user-flow.md#view-home-compare) | 단서 대조 | home-review | home / compare | home / compare | 일치 | WordReview → 단서 대조 |
| [weekly-planner](../game/docs/plans/user-flow.md#view-weekly-planner) | 주간표 | home | weekly-planner / — | — | 대표 연결 | Today → WeekBlocks |
| [weekly-blocks](../game/docs/plans/user-flow.md#view-weekly-blocks) | 블록 편성 | weekly-planner | weekly-planner / blocks | weekly-planner / blocks | 일치 | WeekBlocks |
| [weekly-activity](../game/docs/plans/user-flow.md#view-weekly-activity) | 활동 고르기 | weekly-planner | weekly-planner / activity | weekly-planner / activity | 일치 | WeekBlocks → 활동 선택 |
| [weekly-grid](../game/docs/plans/user-flow.md#view-weekly-grid) | 칸별 편집 | weekly-planner | weekly-planner / grid | weekly-planner / grid | 일치 | WeekBlocks → 주간 일정 상세 |
| [weekend](../game/docs/plans/user-flow.md#view-weekend) | 주말 일정 | home | weekend / — | — | 대표 연결 | Today → PersonalWeekend |
| [weekend-room](../game/docs/plans/user-flow.md#view-weekend-room) | 주말 일정 메인 | weekend | weekend / room | weekend / room | 일치 | PersonalWeekend |
| [weekend-activity](../game/docs/plans/user-flow.md#view-weekend-activity) | 주말 일정 상세 | weekend | weekend / activity | weekend / activity | 일치 | PersonalWeekend → 활동 |
| [weekend-evidence](../game/docs/plans/user-flow.md#view-weekend-evidence) | 검수 자료 | weekend | weekend / evidence | weekend / evidence | 일치 | PersonalWeekend → 검수 자료 |
| [evaluation](../game/docs/plans/user-flow.md#view-evaluation) | 평가 | home | evaluation / — | — | 대표 연결 | App → EvalScene |
| [evaluation-monthly](../game/docs/plans/user-flow.md#view-evaluation-monthly) | 월말 평가 | evaluation | evaluation / monthly | evaluation / monthly | 일치 | EvalScene → 월말 |
| [evaluation-result](../game/docs/plans/user-flow.md#view-evaluation-result) | 평가 결과 | evaluation | evaluation / result | evaluation / result | 일치 | EvalScene → 공개된 판정 |
| [visual-novel](../game/docs/plans/user-flow.md#view-visual-novel) | 비주얼노벨 | home | visual-novel / — | visual-novel / d1.pro-a | 일치 | App / Today → VnStage |
| [call](../game/docs/plans/user-flow.md#view-call) | 전화 | home | call / — | call / — | 일치 | App → Call |
| [overlay](../game/docs/plans/user-flow.md#view-overlay) | 공통 팝업 | home | overlay / — | overlay / — | 일치 | App → 활성 팝업 |
| [link](../game/docs/plans/user-flow.md#view-link) | LINK | — | link / — | — | 대표 연결 | App → Chat |
| [link-chats](../game/docs/plans/user-flow.md#view-link-chats) | 대화 목록 | link | link / chats | link / chats | 일치 | Chat → 대화 |
| [link-room](../game/docs/plans/user-flow.md#view-link-room) | 대화방 | link | link / room | link / room | 일치 | Chat → 대화 상세 |
| [link-friends](../game/docs/plans/user-flow.md#view-link-friends) | 친구 | link | link / friends | link / friends | 일치 | Chat → 친구 |
| [link-gallery](../game/docs/plans/user-flow.md#view-link-gallery) | 사진첩 | link | link / gallery | link / gallery | 일치 | Chat → 사진첩 |
| [pulse](../game/docs/plans/user-flow.md#view-pulse) | PULSE | — | pulse / — | — | 대표 연결 | App → Feed |
| [pulse-feed](../game/docs/plans/user-flow.md#view-pulse-feed) | 피드 | pulse | pulse / feed | pulse / feed | 일치 | PULSE → 피드 |
| [pulse-buzz](../game/docs/plans/user-flow.md#view-pulse-buzz) | BUZZ | pulse | pulse / buzz | pulse / buzz | 일치 | PULSE → BUZZ |
| [pulse-scoop](../game/docs/plans/user-flow.md#view-pulse-scoop) | SCOOP | pulse | pulse / scoop | pulse / scoop | 일치 | PULSE → SCOOP |
| [pulse-review](../game/docs/plans/user-flow.md#view-pulse-review) | 글 검수 | pulse | pulse / review | pulse / review | 일치 | PULSE → WordReview |
| [pulse-compare](../game/docs/plans/user-flow.md#view-pulse-compare) | 단서 대조 | pulse-review | pulse / compare | pulse / compare | 일치 | WordReview → 단서 대조 |
| [post](../game/docs/plans/user-flow.md#view-post) | POST | — | post / — | — | 대표 연결 | App → POST |
| [post-inbox](../game/docs/plans/user-flow.md#view-post-inbox) | 업무 메일함 | post | post / inbox | post / inbox | 일치 | POST → 목록 |
| [post-detail](../game/docs/plans/user-flow.md#view-post-detail) | 메일 본문 | post | post / detail | post / detail | 일치 | POST → 본문 |
| [post-review](../game/docs/plans/user-flow.md#view-post-review) | 글 검수 | post | post / review | post / review | 일치 | POST → WordReview |
| [post-compare](../game/docs/plans/user-flow.md#view-post-compare) | 단서 대조 | post-review | post / compare | post / compare | 일치 | WordReview → 단서 대조 |
| [team](../game/docs/plans/user-flow.md#view-team) | TEAM | — | team / — | team / — | 일치 | App → MePane |
| [settings](../game/docs/plans/user-flow.md#view-settings) | 설정 | team | settings / — | settings / — | 일치 | TEAM → 설정 |
| [store](../game/docs/plans/user-flow.md#view-store) | STORE | — | store / — | — | 대표 연결 | App → Storefront |
| [store-shop](../game/docs/plans/user-flow.md#view-store-shop) | 상품 목록 | store | store / shop | store / shop | 일치 | STORE → shop |
| [store-attend](../game/docs/plans/user-flow.md#view-store-attend) | 출석 달력 | store | store / attend | store / attend | 일치 | STORE → attend |
| [store-gacha](../game/docs/plans/user-flow.md#view-store-gacha) | 뽑기 | store | store / gacha | — | 미연결 | STORE → gacha |
| [store-pass](../game/docs/plans/user-flow.md#view-store-pass) | 매니저 패스 | store | store / pass | store / pass | 일치 | STORE → pass |
| [store-costume](../game/docs/plans/user-flow.md#view-store-costume) | 코스튬 | store | store / costume | store / costume | 일치 | STORE → costume |
| [store-tickets](../game/docs/plans/user-flow.md#view-store-tickets) | 대화권 | store | store / tickets | store / tickets | 일치 | STORE → tickets |
| [store-topup](../game/docs/plans/user-flow.md#view-store-topup) | 충전 | store | store / topup | store / topup | 일치 | STORE → topup |
| [notebook](../game/docs/plans/user-flow.md#view-notebook) | 수첩 | — | notebook / — | notebook / — | 일치 | App → Notebook |
| [menu](../game/docs/plans/user-flow.md#view-menu) | 전체 메뉴 | — | menu / — | menu / — | 일치 | App → StatusBar |

## 판정 방법

이미지 기준은 5e01b1b이다. 다시 찍기: `cd game && node tests/map-captures.mjs [id,id]`. 관측 키는 최초 검사와 수정 후 재검사를 합친 결과다. 기존 불일치 9건은 `game/`에서 Playwright와 Chromium을 준비하고 `node tests/feedback-routes.mjs`로 확인한다. [검사 원본](../game/tests/feedback-routes.mjs)은 1024×480과 844×390에서 이동·복귀까지 검증한다.

1024×480 Chromium 개발판에서 격리된 테스트 저장으로 화면을 열었다. 각 캡처 직전 reportPage()의 반환값을 읽고 관리자 locatePage()의 상세 우선·상위 대체 규칙으로 대조했다. 비주얼노벨의 d1.pro-a는 visual-novel에 귀속된다. 제보 전송과 실제 결제는 실행하지 않았다.

JSON의 capture는 저장소 루트 기준이며 group은 representative를 따라간다. unavailable은 대체 이미지가 없다. 새 캡처를 추가할 때 원본 분류의 id·parent·page·scene·route를 대조하고 관측 키와 캡처를 함께 갱신한다. 화면 키가 달라도 실제 화면 이름을 바꾸지 않는다.

# DEBUT 유저 플로우와 화면 지도

**47개 분류 · 실화면 39장 · 대표 화면 연결 7개 · 미연결 1개**

[화면 DB](../../../01-database/screens.md) · [JSON](../../../01-database/screens.json) · [현행 UX/BX](../../../00-bible/04-ux-bx.md) · [제보 키 점검](#issues) · [캡처 목록](#gallery)

[시작과 복구](#view-onboarding) · [HOME과 검수](#view-home) · [주간 일정](#view-weekly-planner) · [주말](#view-weekend) · [평가](#view-evaluation) · [대본과 알림](#view-visual-novel) · [LINK](#view-link) · [PULSE](#view-pulse) · [POST](#view-post) · [TEAM](#view-team) · [STORE](#view-store) · [수첩과 메뉴](#view-notebook)

main 8be1c67 · Chromium 1024×480 · 테스트 저장과 개발용 사건을 사용했다. 서로 다른 상태에서 촬영한 화면으로, 한 번의 플레이를 그대로 이어 붙인 기록은 아니다. 사진을 누르면 원본이 열린다.

## 기존 자료의 범위

- [첫 출근부터 데뷔까지](../../../07-ideation/flow-to-debut-2026-12-12.md)에서 초기 설계의 분기를 확인한다.
- [주간 일정과 마감](weekly-flow.md)은 일정과 마감 규칙을 설명한다.
- [UX·BX 바이블](../../../00-bible/04-ux-bx.md)은 각 서비스의 화면·조작 기준이다.
- 이 지도는 [App](../../src/ui/App.tsx)의 화면 연결, [HOME](../../src/ui/PhotoHome.tsx), [오늘 마감](../../src/ui/WeeklyFlow.tsx)을 기준으로 일상 복귀 경로를 살핀다.

## 일상과 주간 운영

```mermaid
flowchart TD
  A[시작] -->|새 게임| B[도입과 첫 주]
  A -->|이어하기| C[저장 시점 복원]
  B --> H[HOME]
  C --> H
  H --> W[주간표]
  W -->|주간 확정| P[평일 자동 진행]
  P -->|필수 응답| Q[사건 선택]
  Q --> P
  P --> J[주간 결과]
  J --> S
  H -->|일일 경로| D[일정 진행]
  D --> E[연습 결과와 사건 선택]
  E --> F[오늘 마감 확인]
  F -->|검수 요청| R[게시물 검수]
  R -->|보류 또는 처리| F
  F -->|하루 마치기| N[정산과 밤 연락]
  N -->|평일| H
  N -->|주말| S[매니저의 방]
  S --> T[주말 활동과 정산]
  T --> H
```

저장 복원은 진행 중인 장면과 선택이 있으면 해당 장면이 먼저다. 주간 마감 목록의 보류 항목은 남는다. 미사용 카드 만료와 미처리 게시물은 서로 다른 결과를 가진다.

## 탭과 복귀

| 출발점 | 할 일 | 취소·완료 때 확인할 것 |
|---|---|---|
| HOME | 월간 목표, 주간표, 오늘 진행 | 일정을 열어 보기만 해도 시간이 흐르는지 검사 |
| LINK | 연락방, 통화, 약속 | 미해금 알림과 실제 진입 가능 여부 대조. 통화 뒤 HOME 할 일 중복 확인 |
| PULSE | 피드, 팬 반응, 멤버 원고 | 검수 뒤 게시물이 하나만 생기고 원래 위치로 복귀하는지 검사 |
| POST | 메일 상세, 제안 답변, 검수 | 같은 요청을 PULSE에서 먼저 처리하면 중복 확정을 막는지 확인 |
| TEAM | 그룹, 멤버, 매니저, 회사, 설정 | 설정 닫기와 기기 데이터 초기화 분리 |
| STORE | 출석, 패스, 대화권 | 출석 수령 뒤 잔액 갱신. 닫으면 storeOrigin으로 복귀 |
| 공통 수첩 | 업무, 단서, 관련 기록 | noteOrigin으로 복귀. 기록을 읽기만 해도 승인이 되는지 검사 |

## 검수 분기

[현재 입구](../../src/ui/pulse/WordReview.tsx)는 word 원고 중 전용 컷이 없는 경우와 나머지 원고를 분리한다. #220은 이 기준 커밋에 포함되지 않았다. 병합 후 실제 분기를 다시 확인한다.

```mermaid
flowchart LR
  A[HOME · POST · PULSE] --> B{원고 종류}
  B -->|word 원고| C[좌우 교정 화면]
  B -->|그 외| D[기존 단서 대조창]
  C --> E{처리}
  D --> E
  E -->|보류| F[마감 목록에 유지]
  E -->|게시| G[PULSE 반영]
  E -->|미게시| H[검수 종료]
```

<a id="issues"></a>

## 제보 키 점검

실화면 39개 중 30개는 관리자 분류와 일치했다. 아래 9개는 화면과 다른 키로 기록됐다. 이 표는 캡처 시점의 관측 결과다.

| 화면 | 실제 분류 | 확인 사항 |
|---|---|---|
| [home-compare](#view-home-compare) | home-review | 좌우 교정 화면에서 단서를 선택해도 글 검수로 기록된다. |
| [weekend-evidence](#view-weekend-evidence) | overlay | 검수 자료 창은 .wr-weekend로 열려 공통 팝업으로 기록된다. |
| [pulse-buzz](#view-pulse-buzz) | pulse-feed | BUZZ 탭에서도 피드로 기록된다. |
| [pulse-scoop](#view-pulse-scoop) | pulse-feed | SCOOP 탭에서도 피드로 기록된다. |
| [pulse-compare](#view-pulse-compare) | pulse-review | 좌우 교정 화면에서 단서를 선택해도 글 검수로 기록된다. |
| [post-compare](#view-post-compare) | post-review | 좌우 교정 화면에서 단서를 선택해도 글 검수로 기록된다. |
| [store-pass](#view-store-pass) | overlay | 실버 패스 확인창을 열면 공통 팝업으로 기록된다. |
| [store-costume](#view-store-costume) | store-shop | 코스튬을 열어도 상품 목록으로 기록된다. |
| [store-topup](#view-store-topup) | overlay | 대화권 팩을 누른 구매 확인창이다. 독립 충전 탭은 없다. |

[STORE 뽑기](#view-store-gacha)는 관리자 지도에만 남아 있다. [상점](../../src/ui/Shop.tsx)과 [진입 요청](../../src/ui/me-nav.ts)에 뽑기 경로가 없어 이미지를 비워 뒀다.

## 개선 순서와 통과 기준

| 순위 | 지점 | 변경 제안 | 확인 기준 |
|---|---|---|---|
| P0 | 원고 검수 | #220의 공통 검수기와 표현 교정 반영 | 재하 원고는 단서 탐색 없이 진행. 낮잠 사진은 본문과 사진 처리 전 게시 불가 |
| P0 | 하루 종료 | 만료되는 카드와 자동 공개될 원고를 각각 별도 행에 표시 | 마감 전 결과를 알고 해당 요청으로 바로 이동 |
| P0 | 미결정 복귀 | 보류 시 남은 마감과 재진입 위치 안내 | 새로고침 후에도 같은 원고와 선택을 복원 |
| P1 | HOME | 진행 버튼 옆에 가장 급한 미처리 한 건만 노출 | 일정 시작과 검수 중 무엇을 먼저 해야 하는지 첫 화면에서 판별 |
| P1 | 주간표 | 비어 있는 필수 칸과 의도한 개인 시간 구분 | 빈칸으로 돌아갈 때 날짜·오전/오후 유지 |
| P1 | 수첩 | 기록에서 발생 업무까지 왕복 연결 | 원래 화면의 스크롤과 선택 유지 |
| P1 | LINK | 잠김 이유와 해금 계기, 무료 약속과 유료 대화 구분 | 보내기 전에 차감량 확인 |
| P1 | POST·PULSE | 동일 요청에 처리 상태 공유 | 한쪽에서 승인하면 다른 쪽 배지와 버튼도 즉시 변경 |
| P1 | 주말 | 토·일 카드와 확정 약속을 한 번에 확인 | 확정 약속은 덮어쓰지 못하게 보호 |
| P2 | 정산 | 변동 수치에서 원인 일정으로 연결 | 수치 하나를 눌러 원인과 대상 멤버 확인 |
| P2 | TEAM | 멤버 상세에서 다음 편성으로 연결 | 돌아오면 동일 멤버가 선택됨 |
| P2 | STORE | 출석 완료를 공통 잔액과 연결 | 중복 지급 없이 기기 재접속 후 동일 잔액 |
| 개발 전용 | DEV | 이동, 검색, 실행 종류 구분 | 끌기 후 도구가 열리지 않고 닫았다 열면 검색 초기화 |

후속 검증은 가로폰 568×320과 844×390, 회전 전후, 데스크톱을 나누고 새 게임·이어하기·보류 복원 세 저장 상태에서 수행한다.

<a id="gallery"></a>

## 실화면 목록

[시작과 복구](#view-onboarding) · [HOME과 검수](#view-home) · [주간 일정](#view-weekly-planner) · [주말](#view-weekend) · [평가](#view-evaluation) · [대본과 알림](#view-visual-novel) · [LINK](#view-link) · [PULSE](#view-pulse) · [POST](#view-post) · [TEAM](#view-team) · [STORE](#view-store) · [수첩과 메뉴](#view-notebook)

<a id="view-onboarding"></a>

### 시작과 복구

**시작·튜토리얼** · `onboarding` · 새 게임 → 사원증

[![시작·튜토리얼 · onboarding](screens/onboarding.webp)](screens/onboarding.webp)

<a id="view-save-recovery"></a>

**저장 복구** · `save-recovery` · 손상된 테스트 저장 · 백업 없음

[![저장 복구 · save-recovery](screens/save-recovery.webp)](screens/save-recovery.webp)

<a id="view-home"></a>

### HOME과 검수

**HOME** · `home` · 자유 편성 → 월요일

[![HOME · home](screens/home.webp)](screens/home.webp)

<a id="view-home-review"></a>

**글 검수** · `home-review` · 정산 → 오늘 마감 → 검수 요청

[![글 검수 · home-review](screens/home-review.webp)](screens/home-review.webp)

<a id="view-home-compare"></a>

**단서 대조** · `home-compare` · 구절 선택 → 준희의 부탁

[![단서 대조 · home-compare](screens/home-compare.webp)](screens/home-compare.webp)

좌우 교정 화면에서 단서를 선택해도 글 검수로 기록된다.

<a id="view-weekly-planner"></a>

### 주간 일정

**주간표** · `weekly-planner` · HOME → 주간표

[대표 화면 보기](#view-weekly-blocks)

<a id="view-weekly-blocks"></a>

**블록 편성** · `weekly-blocks` · 주간표 → 주간 일정

[![블록 편성 · weekly-blocks](screens/weekly-blocks.webp)](screens/weekly-blocks.webp)

<a id="view-weekly-activity"></a>

**활동 고르기** · `weekly-activity` · 수·목 빈칸 선택

[![활동 고르기 · weekly-activity](screens/weekly-activity.webp)](screens/weekly-activity.webp)

<a id="view-weekly-grid"></a>

**칸별 편집** · `weekly-grid` · 주간표 → 칸별 편집

[![칸별 편집 · weekly-grid](screens/weekly-grid.webp)](screens/weekly-grid.webp)

<a id="view-weekend"></a>

### 주말

**매니저의 방** · `weekend` · 평일 종료 → 토요일

[대표 화면 보기](#view-weekend-room)

<a id="view-weekend-room"></a>

**방 메인** · `weekend-room` · 토요일 → 매니저의 방

[![방 메인 · weekend-room](screens/weekend-room.webp)](screens/weekend-room.webp)

<a id="view-weekend-activity"></a>

**개인 일정 선택** · `weekend-activity` · 오늘 활동 고르기

[![개인 일정 선택 · weekend-activity](screens/weekend-activity.webp)](screens/weekend-activity.webp)

<a id="view-weekend-evidence"></a>

**검수 자료** · `weekend-evidence` · 검수 자료 → 자료 목록

[![검수 자료 · weekend-evidence](screens/weekend-evidence.webp)](screens/weekend-evidence.webp)

검수 자료 창은 .wr-weekend로 열려 공통 팝업으로 기록된다.

<a id="view-evaluation"></a>

### 평가

**평가** · `evaluation` · 평가 사건 열기

[대표 화면 보기](#view-evaluation-monthly)

<a id="view-evaluation-monthly"></a>

**월말 평가** · `evaluation-monthly` · 월말 평가 시작

[![월말 평가 · evaluation-monthly](screens/evaluation-monthly.webp)](screens/evaluation-monthly.webp)

<a id="view-evaluation-result"></a>

**평가 결과** · `evaluation-result` · 데뷔 평가 → 결과 보기

[![평가 결과 · evaluation-result](screens/evaluation-result.webp)](screens/evaluation-result.webp)

<a id="view-visual-novel"></a>

### 대본과 알림

**비주얼노벨** · `visual-novel` · 사원증 발급 → 프롤로그

[![비주얼노벨 · visual-novel](screens/visual-novel.webp)](screens/visual-novel.webp)

장면별 ID가 붙는다. 상위 분류로 연결한다.

<a id="view-call"></a>

**전화** · `call` · 승재의 전화 수신

[![전화 · call](screens/call.webp)](screens/call.webp)

<a id="view-overlay"></a>

**공통 팝업** · `overlay` · 오늘의 정산 → 게시물 검수하기

[![공통 팝업 · overlay](screens/overlay.webp)](screens/overlay.webp)

<a id="view-link"></a>

### LINK

**LINK** · `link` · 하단 LINK

[대표 화면 보기](#view-link-friends)

<a id="view-link-chats"></a>

**대화 목록** · `link-chats` · LINK → 대화

[![대화 목록 · link-chats](screens/link-chats.webp)](screens/link-chats.webp)

<a id="view-link-room"></a>

**대화방** · `link-room` · 대화 → 표승재

[![대화방 · link-room](screens/link-room.webp)](screens/link-room.webp)

<a id="view-link-friends"></a>

**친구** · `link-friends` · 친구 → 표승재

[![친구 · link-friends](screens/link-friends.webp)](screens/link-friends.webp)

<a id="view-link-gallery"></a>

**사진첩** · `link-gallery` · 사진첩 → 첫 합동 연습

[![사진첩 · link-gallery](screens/link-gallery.webp)](screens/link-gallery.webp)

<a id="view-pulse"></a>

### PULSE

**PULSE** · `pulse` · 하단 PULSE

[대표 화면 보기](#view-pulse-feed)

<a id="view-pulse-feed"></a>

**피드** · `pulse-feed` · 피드 → 남도하 글

[![피드 · pulse-feed](screens/pulse-feed.webp)](screens/pulse-feed.webp)

<a id="view-pulse-buzz"></a>

**BUZZ** · `pulse-buzz` · PULSE → BUZZ

[![BUZZ · pulse-buzz](screens/pulse-buzz.webp)](screens/pulse-buzz.webp)

BUZZ 탭에서도 피드로 기록된다.

<a id="view-pulse-scoop"></a>

**SCOOP** · `pulse-scoop` · PULSE → SCOOP

[![SCOOP · pulse-scoop](screens/pulse-scoop.webp)](screens/pulse-scoop.webp)

SCOOP 탭에서도 피드로 기록된다.

<a id="view-pulse-review"></a>

**글 검수** · `pulse-review` · 멤버 글 검수 → 남도하

[![글 검수 · pulse-review](screens/pulse-review.webp)](screens/pulse-review.webp)

<a id="view-pulse-compare"></a>

**단서 대조** · `pulse-compare` · 구절 선택 → 준희의 부탁

[![단서 대조 · pulse-compare](screens/pulse-compare.webp)](screens/pulse-compare.webp)

좌우 교정 화면에서 단서를 선택해도 글 검수로 기록된다.

<a id="view-post"></a>

### POST

**POST** · `post` · 하단 POST

[대표 화면 보기](#view-post-inbox)

<a id="view-post-inbox"></a>

**업무 메일함** · `post-inbox` · 검수 요청 메일 선택

[![업무 메일함 · post-inbox](screens/post-inbox.webp)](screens/post-inbox.webp)

<a id="view-post-detail"></a>

**메일 본문** · `post-detail` · 메일 선택 → 본문 확대

[![메일 본문 · post-detail](screens/post-detail.webp)](screens/post-detail.webp)

<a id="view-post-review"></a>

**글 검수** · `post-review` · 검수 요청 → 원문 검수하기

[![글 검수 · post-review](screens/post-review.webp)](screens/post-review.webp)

<a id="view-post-compare"></a>

**단서 대조** · `post-compare` · 구절 선택 → 준희의 부탁

[![단서 대조 · post-compare](screens/post-compare.webp)](screens/post-compare.webp)

좌우 교정 화면에서 단서를 선택해도 글 검수로 기록된다.

<a id="view-team"></a>

### TEAM

**TEAM** · `team` · 하단 TEAM → 그룹

[![TEAM · team](screens/team.webp)](screens/team.webp)

<a id="view-settings"></a>

**설정** · `settings` · TEAM → 설정

[![설정 · settings](screens/settings.webp)](screens/settings.webp)

<a id="view-store"></a>

### STORE

**STORE** · `store` · 하단 STORE

[대표 화면 보기](#view-store-shop)

<a id="view-store-shop"></a>

**상품 목록** · `store-shop` · STORE → 매니저 패스

[![상품 목록 · store-shop](screens/store-shop.webp)](screens/store-shop.webp)

<a id="view-store-attend"></a>

**출석 달력** · `store-attend` · STORE → 출석 달력

[![출석 달력 · store-attend](screens/store-attend.webp)](screens/store-attend.webp)

<a id="view-store-gacha"></a>

**뽑기** · `store-gacha` · 진입 경로 없음

**미연결**

관리자 분류에만 등록. 현재 STORE에 뽑기 진입 버튼이 없다.

<a id="view-store-pass"></a>

**매니저 패스** · `store-pass` · 실버 매니저 패스 선택

[![매니저 패스 · store-pass](screens/store-pass.webp)](screens/store-pass.webp)

실버 패스 확인창을 열면 공통 팝업으로 기록된다.

<a id="view-store-costume"></a>

**코스튬** · `store-costume` · STORE → 코스튬 상점

[![코스튬 · store-costume](screens/store-costume.webp)](screens/store-costume.webp)

코스튬을 열어도 상품 목록으로 기록된다.

<a id="view-store-tickets"></a>

**대화권** · `store-tickets` · LINK → 대화권 잔액

[![대화권 · store-tickets](screens/store-tickets.webp)](screens/store-tickets.webp)

<a id="view-store-topup"></a>

**충전** · `store-topup` · STORE → LINK 대화권 → 40장 팩

[![충전 · store-topup](screens/store-topup.webp)](screens/store-topup.webp)

대화권 팩을 누른 구매 확인창이다. 독립 충전 탭은 없다.

<a id="view-notebook"></a>

### 수첩과 메뉴

**수첩** · `notebook` · 상단 수첩 → 업무

[![수첩 · notebook](screens/notebook.webp)](screens/notebook.webp)

<a id="view-menu"></a>

**전체 메뉴** · `menu` · 상단 메뉴 → 전체 메뉴

[![전체 메뉴 · menu](screens/menu.webp)](screens/menu.webp)

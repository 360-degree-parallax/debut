# DEBUT 유저 플로우와 화면 지도

**47개 분류 · 실화면 39장 · 대표 화면 연결 7개 · 미연결 1개**

[화면 DB](../../../01-database/screens.md) · [JSON](../../../01-database/screens.json) · [현행 UX/BX](../../../00-bible/04-ux-bx.md) · [제보 키 점검](#issues) · [캡처 목록](#gallery)

[시작과 복구](#view-onboarding) · [HOME과 검수](#view-home) · [주간 일정](#view-weekly-planner) · [주말](#view-weekend) · [평가](#view-evaluation) · [대본과 알림](#view-visual-novel) · [LINK](#view-link) · [PULSE](#view-pulse) · [POST](#view-post) · [TEAM](#view-team) · [STORE](#view-store) · [수첩과 메뉴](#view-notebook)

main 5e01b1b · Chromium 1024×480 · 테스트 저장과 개발용 사건을 사용했다. 다시 찍기는 `cd game && node tests/map-captures.mjs`(약 40초). 서로 다른 상태에서 촬영한 화면으로, 한 번의 플레이를 그대로 이어 붙인 기록은 아니다. 사진을 누르면 원본이 열린다.

## 기존 자료의 범위

- [첫 출근부터 데뷔까지](../../../07-ideation/flow-to-debut-2026-12-12.md)에서 초기 설계의 분기를 확인한다.
- [주간 일정과 마감](weekly-flow.md)은 일정과 마감 규칙을 설명한다.
- [UX·BX 바이블](../../../00-bible/04-ux-bx.md)은 각 서비스의 화면·조작 기준이다.
- 이 지도는 [App](../../src/ui/App.tsx)의 화면 연결, [HOME](../../src/ui/PhotoHome.tsx), [오늘 마감](../../src/ui/WeeklyFlow.tsx)을 기준으로 일상 복귀 경로를 살핀다.

## 일상과 주간 운영

2026-12-21 main 484470a 코드와 대조해 고쳤다. 아래 그림의 화살표마다 코드 위치를 [근거 표](#flow-proof)에 적었다. 캡처는 [실화면 목록](#gallery)의 촬영 시점을 따른다.

```mermaid
flowchart TD
  A[시작] -->|새 게임| B0[이름 · 성별]
  B0 --> B1[프롤로그 대본]
  B1 --> B[그룹 이름 정하기]
  A -->|이어하기| C[저장 시점 복원]
  A -->|손상 저장| X[저장 복구]
  B --> H[HOME]
  C -->|아침 창이 있으면 먼저| M[아침 창 · 사건 · 전화 · 평가 · 제안 · 회의]
  M --> H
  C --> H
  H -->|2주차부터 · 주 시작| O[이번 주 목표 고르기]
  O --> W
  H --> W[주간표]
  W -->|금요일 주말 약속 제안| I[약속 제안에 답하기]
  I --> W
  W -->|이번 주 일정 확정| W2[확정된 주간표 · HOME]
  W2 -->|이번 주 평일 진행하기| P[평일 자동 진행]
  P -->|선택 · 사건 · 한도| Q[멈춤 화면에서 고르기]
  Q --> P
  P -->|프롤로그 장면이 있는 날| V[대본 장면]
  V --> P
  P --> J[주간 결과 카드]
  J -->|주말 · 데뷔 전 또는 공백기| S[주말 일정]
  J -->|주말 · 데뷔 뒤 활동기| D
  J -->|평일에 멈춤 · 활력 부족 등| H
  S --> T[주말 활동]
  T --> N
  H -->|확정 안 한 주 · 이번 주 시작| D[하루 일정 진행]
  D --> E[연습 결과와 사건 선택]
  E --> N[오늘의 정산과 밤 연락]
  N -->|금요일 · 주간 성적표 단추| K[주간 성적표]
  N -->|일요일 · 주간 평가 전환| K2[주간 평가]
  K2 --> F
  K --> F
  N -->|마감할 것이 있을 때| F[오늘 마감]
  N -->|마감할 것이 없을 때| Y[하루를 마치기 전에 확인창]
  Y --> Z[하루 마치기]
  N -->|오늘 마감 · PULSE 링크| R
  F -->|검수 요청| R[게시물 검수]
  R -->|보류 또는 처리| F
  F --> Y
  Z --> H
```

- 실제로 첫 달을 끝까지 눌러 본 기록은 [실제 플레이 기록](play-walk.md)에 있다. 이 그림은 그 기록과 코드를 함께 대조해 그렸다.
- 시작 양식(이름·성별)과 그룹 이름 사이에 프롤로그 대본이 먼저 나온다. 2주차부터는 주 시작에 「이번 주 목표 고르기」가 나온다.
- 주간표는 「이번 주 일정 확정」과 「이번 주 평일 진행하기」가 두 번의 누름이다. 확정 뒤 그날 정산이 먼저 올 수 있고, HOME에도 「이번 주 평일 진행하기」가 뜬다.
- 금요일 정산의 마지막 단추는 「주간 성적표」, 일요일 정산은 「주간 평가」로 바꿔 볼 수 있다. 답장 대기 · 검수 · 미처리 사건이 남아 있으면 「하루를 마치기 전에」 확인창을 거친다.
- 새 게임의 도입은 따로 떨어진 구간이 아니다. 프롤로그 장면이 0~48일, 7주에 걸쳐 주간 진행 사이에 끼어든다. 장면이 있는 날은 자동 진행이 장면에서 멈춘다.
- 하루의 끝은 **정산 → 오늘 마감 → 하루 마치기** 순서다. 오늘 마감은 첫 주가 끝난 뒤(또는 자유 편성)이고 마감할 것이 있을 때만 뜬다.
- 주말 일정 화면은 데뷔 전 운영 기간과 데뷔 뒤 공백기에만 뜬다. 데뷔 뒤 활동기 주말은 음악방송·현장 일정이 있어 팀 일정을 그대로 진행한다.
- 주간 결과 카드는 선택·사건·한도로 멈출 때는 뜨지 않는다. 그 밖의 이유(주말, 활력 부족, 막힘, 빈 일정, 목표, 미확정)로 멈출 때 뜬다.
- 저장 복원은 진행 중인 장면과 선택이 있으면 해당 장면이 먼저다. 보류한 마감 항목은 남는다. 미사용 카드 만료와 미처리 게시물은 서로 다른 결과를 가진다.

### 지도 밖에서 들어오는 흐름

| 흐름 | 들어오는 곳 | 코드 |
|---|---|---|
| 월말·데뷔 평가 | 아침 창. 평가가 대기 중이면 자동 진행이 멈춘다 | [App](../../src/ui/App.tsx) · [week-auto](../../src/core/week-auto.ts) |
| POST 섭외 | 주간표 카드의 「POST · …」. 확정한 섭외는 주간표에서 못 바꾸고 POST에서 조정·불참 처리 | [MemberWeek](../../src/ui/MemberWeek.tsx) · [Post](../../src/ui/Post.tsx) |
| 이야기 읽기 | LINK 개인 대화 · PULSE 팬 이야기 · 수첩 활동과 일상 | [Series](../../src/ui/Series.tsx) |
| 공백기 작업실 | 공백기도 같은 주간 블록으로 돈다. 작업실 블록에서 바로 들어감 | [Studio](../../src/ui/Studio.tsx) |
| 졸업 · 한 곡만요 · 연말 정리 · 공연 정리 | 아침 창 또는 모달 | [App](../../src/ui/App.tsx) · [GroupLevel](../../src/ui/GroupLevel.tsx) |

<a id="flow-proof"></a>

### 근거 표

| 화살표 | 코드 위치 (484470a) |
|---|---|
| 아침 창 우선순위 | `game/src/ui/App.tsx` 아침 모달 분기 · `game/src/core/morning.ts` |
| 약속 제안 관문 | `game/src/core/week-auto.ts` `needsChoice` 'invite' |
| 확정과 진행이 한 버튼 | `game/src/ui/WeekGrid.tsx` · `game/src/ui/week-run.ts` `runWeek` |
| 멈춤 종류 | `game/src/ui/week-run.ts` `PAUSE` · `game/src/core/week-auto.ts` `AutoStop` |
| 프롤로그 7주 | `game/src/core/weekly-prologue.ts` · `game/data/weekly-prologue.json` |
| 주말 일정 조건 | `game/src/core/week-plan.ts` `personalDay` |
| 정산 → 오늘 마감 → 하루 마치기 | `game/src/ui/DayHand.tsx` `NightSummary finish` · `finishDay` · `game/src/ui/WeeklyFlow.tsx` |
| 금요일 주간 성적표 · 정산 안 검수 링크 | `game/src/ui/WorkSummary.tsx` |

## 탭과 복귀

아래 탭은 HOME · LINK · PULSE · POST · TEAM · STORE 여섯 개다. 수첩은 탭이 아니고 상단·HOME·전체 메뉴·LINK 프로필·TEAM 멤버 크게에서 연다.

| 출발점 | 할 일 | 취소·완료 때 확인할 것 |
|---|---|---|
| HOME | 월간 목표(수첩으로 감), 주간표, 오늘 진행 | 일정을 열어 보기만 해도 시간이 흐르는지 검사 |
| LINK | 친구 · 대화(기본 탭) · 사진첩. 통화는 걸려 오는 창 | 미해금 알림과 실제 진입 가능 여부 대조. 통화 뒤 HOME 할 일 중복 확인 |
| PULSE | PULSE · BUZZ · SCOOP, 관심 팬, 사진첩, 글쓰기, 검수 | 검수 뒤 게시물이 하나만 생기고 원래 위치로 복귀하는지 검사 |
| POST | 메일 상세, 제안 답변, 섭외 일정 조정·불참, 검수 | 같은 요청을 PULSE에서 먼저 처리하면 중복 확정을 막는지 확인 |
| TEAM | 멤버(크게 → 수첩), 관계, 지나온 길(컬렉션 → 공연 준비), 나와 회사(주간표 · 회사 통장), 설정(톱니) | 설정 닫기와 기기 데이터 초기화 분리. 재화 시트는 resourceFrom으로 복귀 |
| STORE | 출석 달력, 패스, 대화권, 코스튬 | 출석 수령 뒤 잔액 갱신. 보는 동안 시계가 멈춤. 닫으면 storeOrigin으로 복귀 |
| 공통 수첩 | 업무, 단서, 관련 기록, 이야기 | noteOrigin으로 복귀. 기록을 읽기만 해도 승인이 되는지 검사 |

## 검수 분기

[현재 입구](../../src/ui/pulse/WordReview.tsx)는 word 원고 중 전용 컷이 없는 경우(좌우 교정)와 나머지 원고(단서 대조)를 나눈다. #220(공통 검수기)은 병합되지 않고 닫혔다.

```mermaid
flowchart LR
  A[HOME · 오늘의 정산 · POST · PULSE] --> B{원고 종류}
  B -->|word 원고 · 전용 컷 없음| C[좌우 교정 화면]
  B -->|그 외| D[단서 대조창]
  C --> E{처리}
  D --> E
  E -->|보류| F[마감 목록에 유지 · 기한이 지나면 원문 자동 게시 · 사진 원고는 미게시]
  E -->|게시| G[PULSE 반영]
  E -->|미게시 · 반려| H[검수 종료]
```

<a id="issues"></a>

## 제보 키 점검

실화면 39개의 제보 키가 관리자 분류와 일치한다. 초기 캡처에서 달랐던 9개는 [회귀 검사](../../tests/feedback-routes.mjs)로 수정 후 1024×480과 844×390에서 재검증했다. 이미지는 초기 캡처를 유지한다.

[STORE 뽑기](#view-store-gacha)는 관리자 지도에만 남아 있다. [상점](../../src/ui/Shop.tsx)과 [진입 요청](../../src/ui/me-nav.ts)에 뽑기 경로가 없어 이미지를 비워 뒀다.

## 개선 순서와 통과 기준

| 순위 | 지점 | 변경 제안 | 확인 기준 |
|---|---|---|---|
| P0 | 원고 검수 | 공통 검수기와 표현 교정 (#220은 닫힘 · 다시 기획 필요) | 재하 원고는 단서 탐색 없이 진행. 낮잠 사진은 본문과 사진 처리 전 게시 불가 |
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

**글 검수** · `home-review` · 정산 → 오늘 마감 → 검수 요청 (정산 안 「오늘 마감 · PULSE」 링크로도 들어감)

[![글 검수 · home-review](screens/home-review.webp)](screens/home-review.webp)

<a id="view-home-compare"></a>

**단서 대조** · `home-compare` · 구절 선택 → 준희의 부탁

[![단서 대조 · home-compare](screens/home-compare.webp)](screens/home-compare.webp)

검수에서 구절과 근거를 함께 선택하면 compare, 수첩 목록으로 돌아가면 review로 기록한다.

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

**주말 일정** · `weekend` · 평일 종료 → 토요일

[대표 화면 보기](#view-weekend-room)

<a id="view-weekend-room"></a>

**주말 일정 메인** · `weekend-room` · 토요일 → 주말 일정

[![주말 일정 메인 · weekend-room](screens/weekend-room.webp)](screens/weekend-room.webp)

<a id="view-weekend-activity"></a>

**주말 일정 상세** · `weekend-activity` · 주간표 또는 조사 열기

[![주말 일정 상세 · weekend-activity](screens/weekend-activity.webp)](screens/weekend-activity.webp)

<a id="view-weekend-evidence"></a>

**검수 자료** · `weekend-evidence` · 검수 자료 → 자료 목록

[![검수 자료 · weekend-evidence](screens/weekend-evidence.webp)](screens/weekend-evidence.webp)

주말 검수 자료 창을 열면 evidence로 기록한다.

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

상단에서 선택한 BUZZ 탭을 기록한다.

<a id="view-pulse-scoop"></a>

**SCOOP** · `pulse-scoop` · PULSE → SCOOP

[![SCOOP · pulse-scoop](screens/pulse-scoop.webp)](screens/pulse-scoop.webp)

상단에서 선택한 SCOOP 탭을 기록한다.

<a id="view-pulse-review"></a>

**글 검수** · `pulse-review` · 멤버 글 검수 → 남도하

[![글 검수 · pulse-review](screens/pulse-review.webp)](screens/pulse-review.webp)

<a id="view-pulse-compare"></a>

**단서 대조** · `pulse-compare` · 구절 선택 → 준희의 부탁

[![단서 대조 · pulse-compare](screens/pulse-compare.webp)](screens/pulse-compare.webp)

검수에서 구절과 근거를 함께 선택하면 compare, 수첩 목록으로 돌아가면 review로 기록한다.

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

검수에서 구절과 근거를 함께 선택하면 compare, 수첩 목록으로 돌아가면 review로 기록한다.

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

매니저 패스 확인창을 닫으면 상품 목록으로 돌아간다.

<a id="view-store-costume"></a>

**코스튬** · `store-costume` · STORE → 코스튬 상점

[![코스튬 · store-costume](screens/store-costume.webp)](screens/store-costume.webp)

코스튬 상점 진입 시 costume으로 기록한다.

<a id="view-store-tickets"></a>

**대화권** · `store-tickets` · LINK → 대화권 잔액

[![대화권 · store-tickets](screens/store-tickets.webp)](screens/store-tickets.webp)

<a id="view-store-topup"></a>

**충전** · `store-topup` · STORE → LINK 대화권 → 40장 팩

[![충전 · store-topup](screens/store-topup.webp)](screens/store-topup.webp)

대화권 팩 구매 확인창이다. 닫으면 대화권 목록으로 돌아간다.

<a id="view-notebook"></a>

### 수첩과 메뉴

**수첩** · `notebook` · 상단 수첩 → 업무

[![수첩 · notebook](screens/notebook.webp)](screens/notebook.webp)

<a id="view-menu"></a>

**전체 메뉴** · `menu` · 상단 메뉴 → 전체 메뉴

[![전체 메뉴 · menu](screens/menu.webp)](screens/menu.webp)

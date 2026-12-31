# DEBUT 게임 기술 사양
작성: Claude, 2026-12-11. 갱신: 2026-12-14(§42~§56 추가, DEC-139~158 구현 반영 · DEC-159 7차 밸런스는 진행 중). 상태: **기술 선택 확정(사용자 선택지, 2026-12-11) · 엔진 세부는 [제안]. §10~§41은 2026-12-11~13 구현 기준, §42~§56은 2026-12-14 구현 기준(코드와 맞춤).**
근거: 개발 착수 인계(지움 — git 기록)(Codex, `codex/con05-relations`) · DEC-041~068 · 관계 원문(`08-spec/systems/con-05-relations-*.md`).

**2026-12-16 신규 플레이 기준** · 네 명을 직접 배정하는 [첫 팀](text-handoff/fixed-quartet.md), [주간 편성](plans/week-ac.md), [화면과 서비스](plans/ux-bx-bible.md#screens), [1부 졸업](../../08-spec/systems/graduation-level.md)을 먼저 확인한다. 아래 구현 시점별 표에 남은 선발 명단과 임시 테마는 당시 테스트와 이전 저장을 위한 기록이다.

**2026-12-14 추가 절 목차**: §42 계정 지갑 / §43 활력(삭제) / §44 다시 들어오게 하는 고리 / §45 AI 자유 대화(삭제) / §46 대본 로그 / §47 매니저 수첩 고도화 / §48 LINK 멤버 사연 · 연락 습관 / §49 LINK 첫 팀 화법 / §50 수첩 관계 지도 / §51 실력 등급 9단 / §52 첫 주 튜토리얼 B / §53 주간 계획 / §54 주말 · 매니저의 방 / §55 PULSE 말 리뷰 / §56 밸런스 시뮬 / §57 주간 일정 A+B(2026-12-17, DEC-173). 값이 바뀐 옛 줄: §40 · §41의 데뷔 평가 인기 기준 26은 DEC-157로 **20**(`rules.opening.debutStage.popularity`).

## 0. 한 줄
**화면 없이 돌아가는 게임 엔진을 먼저 만들고, 화면은 엔진의 결과를 보여 주기만 한다.** 같은 시드 + 같은 행동이면 언제 다시 돌려도 같은 결과가 나온다.

## 1. 첫 개발 범위 (인계 P0-0 ~ P0-4)
| 단계 | 만드는 것 | 끝난 기준 |
|---|---|---|
| P0-0 | 저장소 구조 · 값 분류표(확정 / 승인·DEC 대기 / 가안 / 보류) | `game/config/` 모든 값에 상태 · 근거가 붙음 |
| P0-1 | 도메인 모델 · 엔진 뼈대(날짜, 저장/불러오기, 사건 ID, 멤버·그룹·회사·매니저, 관계·기억, 기질·화법) | 단위 테스트 통과 · 인원 수 자유 |
| P0-2 | 사건 처리 → 관계 변화 → 기억 → 분류·꼬리표 → 저장 | 중복 사건 변화 0 · 모든 축 0~100 · 7일 일괄 = 하루씩 |
| P0-3 | 글 엔진: 한줄평 87개 · 조사 · 목소리 카드 계산 | 29셀 모두 fallback · 숫자 노출 0 · 미인지 기억 누출 0 |
| P0-4 | 최소 화면: 아침 브리핑 → 업무 큐 → 결과 → 밤 정산 → 다음 날 | 브라우저에서 1일 → 7일, 새로고침해도 같은 상태 |
- 초기 시험용 3인 데이터는 신규 게임의 첫 팀과 분리한다. 결제의 실제 연결 여부는 해당 기능별 구현을 확인한다.

## 2. 기술 선택 [제안]
| 칸 | 안 | 까닭 |
|---|---|---|
| 언어 | TypeScript | 지표 · 사건 타입이 많음. 이름 틀림을 컴파일 때 잡음 |
| 빌드 | Vite | 웹 표준, 설정이 가볍고 정적 배포(GitHub Pages 등)가 쉬움 |
| 테스트 | Vitest | Vite와 같은 설정. 엔진을 브라우저 없이 시험 |
| 화면 | **Preact**(사용자 선택) | React와 같은 쓰는 법, 가벼움. 화면이 늘어도 관리 쉬움 |
| 저장 | 브라우저 localStorage(JSON) → 커지면 IndexedDB | 서버 없이 시작. 버전 번호 + 이전 판 변환 함수 |
| 난수 | 시드 고정 난수(mulberry32), 상태에 시드 · 횟수 저장 | 저장 · 다시 돌리기 결과 일치 |
| 외부 API · AI | 없음(P1 뒤) | AI는 엔진 결과를 '말로 옮기는' 층만. 값 · 사건을 바꾸지 못함 |

## 3. 폴더
```
game/
  docs/            기술 사양 · 작업 표시(claims) · text-handoff/ · assets/ · plans/ (README 참고)
  config/          rules.json: 값마다 status(확정|가안|…) · source
  data/            글 · 틀 데이터(한줄평 · 업무 · 사건 · 손패 · 셀렉 · 노트북 · 유형 · 후보 씨앗)
  src/core/        엔진(화면 · 브라우저 API 사용 금지)
    model.ts       타입 · SAVE_VERSION       rng.ts        시드 난수
    config.ts      규칙 · 시험 fixture 불러오기
    calendar.ts    게임 날짜 · 활동기/공백기    day.ts        하루 루프(큐 · 진행 · 밤)
    week-plan.ts   주간 계획 · 개인 일정 날     tasks.ts      업무 · 방식 · 판정 입력
    judge.ts       d100 판정                  effects.ts    효과 문자열 → 변화
    events.ts      사건 처리 파이프라인        incidents.ts  사건 · 연락(§13)
    relations.ts   관계 · 유형 · 꼬리표         memory.ts     기억 태그
    manager.ts     매니저 역량 · 기술          idol.ts       아이돌 유형(§14)
    opening.ts     창업 시작 · 셀렉(§11)       hand.ts       하루 손패(§10)
    company.ts     회사 운영 월말(§12)         notebook.ts   월말 노트북
    ledger.ts      장부                       report.ts     보고
    save.ts        직렬화 · 변환 · 내보내기(§15)  setup.ts      새 판
    labels.ts · tags.ts
    life.ts · exit.ts · press.ts · annual.ts · life-night.ts   탈퇴 · 기사 대응 · 연례 행사(§19)
    team.ts · concept.ts   팀 역할 · 콘셉트 회의(§23)
  src/text/        조사(josa) · 한줄평 · 목소리 카드
  src/ui/          화면(App · Opening · DayHand · MonthBook · Week · StatusBar · tokens.css)
  src/dev/         개발자 도구(DevPanel, #dev)
  tools/           check-config.mjs · sync-data.mjs · layout-check.mjs(§17)
  tests/           Vitest
  fixtures/        시험용 값(test-start.json)
```

## 4. 값 세 층 — 확정과 임시값을 섞지 않기
| 층 | 예 | 코드에서 |
|---|---|---|
| 확정(DEC) | 관계 8축 · 0~100 · 숨김 · 지표 이름 · 5년 같은 날 만료 · 활동기 하루/공백기 주 | 타입 · 상수. 바꾸려면 DEC부터 |
| 승인 · DEC 대기 | 자연 변동률 · 꼬리표 이름 · 화법 4축 | config, `status: "승인대기"` |
| 가안 | 띠 경계(50 · 55/45 · 30/70) · 단계 20 폭 · 기억 수명 · 사건별 변화량 · 업무 시간 | config, `status: "가안"` — 바꿔 끼우기 쉽게 |
| 시험 전용 | 관계 시작값 · 시험 멤버 3명 · 난이도 | `fixtures/`만. 제품 config에 넣지 않음 |
- 모든 config 값은 `{ "value": …, "status": …, "source": … }` 모양. 검사 도구가 status 없는 값을 막는다.
- 공통 관계 시작값은 아직 미정 → 엔진은 값을 **주입**받는다. 코드에 숫자를 박지 않는다.

## 5. 엔진 원칙
1. **엔진은 순수 함수**: `다음 상태 = step(상태, 입력)`. 화면 · 시계 · 저장소를 직접 부르지 않는다.
2. **사건 한 번 = 반영 한 번**: 모든 사건은 결정적 `event_id`(날짜 + 종류 + 당사자 + 원인 기억). 처리한 ID 목록을 상태에 둬서 다시 와도 변화 0.
3. **스냅샷 판정**: 사건 판정은 처리 전 관계 값으로. 효과가 같은 사건 안에서 다시 효과를 부르지 않는다(후속 사건은 큐로).
4. **값 범위**: 모든 축은 반영 직후 0~100으로 자름. 소수점은 안에서 보존.
5. **자연 변동**: 축마다 '마지막 접점일'을 저장. 무접점 기간이 지나면 하루씩 줄이고, 하한 아래로는 줄지도 오르지도 않음.
6. **하루 단위**: 활동기와 공백기 모두 하루씩 돈다(PR #237). 주는 화면에서 묶는 단위일 뿐(§57 · §58).
7. **숨김**: 관계 숫자 · 꼬리표 이름 · 포텐/센스/기질/화법은 플레이어 화면에 나가지 않는다. 화면 층은 글 엔진의 결과 문장만 받는다. 개발자 도구만 예외.
8. **하트**: 대상이 아니거나 미정이면 `null`(0이 아님). 일반 계산에 넣지 않음.
9. **AI 층은 나중**: 엔진 결과(사실 · 문장 조건)를 받아 표현만 바꾼다.

## 6. 시간
- 게임 시각 = `day`(0부터) + `minute`(0~1439). 활동기 하루 업무 시간 약 14시간(가안).
- 실제 대기(게임 1시간 = 실제 1분, day-loop §1-2)는 **화면 층의 시계**가 맡는다. 엔진은 '몇 분 지났다'만 받는다. 개발용 즉시 진행 버튼과 가상 시계로 테스트.
- 창을 닫았다 열면 지난 실제 시간 → 게임 분으로 바꿔 엔진에 넣는다(한도: 지금 업무 끝 + 그날 밤, day-loop §1-7).

## 7. 글 엔진
- 조사: `{이름:은/는}` 같은 칸을 받침으로 고름. 으로/로는 ㄹ 받침 예외.
- 한줄평: 대상(매니저 · 쌍 · 회사) → 유형 · 띠 셀 → 기억 조건 맞는 문장 우선 → 없으면 기본 2개 중 결정적 선택 → **선택 결과를 저장**(새로고침 재추첨 없음).
- 목소리 카드: 발화 때 계산(기질 + 화법 + 관계 + 상태 + 채널 + 실제 기억). 인물별 손으로 쓴 값 없음(DEC-060).

## 8. 시험(완료 기준, 인계 §5)
- 저장 → 불러오기 → 같은 입력이면 같은 결과.
- 같은 사건 두 번 → 두 번째 변화 0.
- 모든 축 0~100 유지(무작위 사건 1만 번 돌려 확인).
- 자연 변동: 하한 아래 자동 상승 없음.
- 7일 일괄 = 하루씩 7번(같은 사건 순서).
- 하트 비대상은 `null`, 계산 제외.
- 한줄평 87개 전부 호출 · 29셀 모두 fallback · 해결 · 만료 · 미인지 기억 누출 없음 · 플레이어 글에 숫자 없음.
- 화법 독립: 같은 관계 · 다른 화법 / 같은 화법 · 관계 변화 비교.

## 9. 사용자 선택 (2026-12-11)
| 질문 | 답 |
|---|---|
| 화면 방식 | Preact |
| Codex 관계 결과물 | 이 브랜치에 합침(커밋 8afd682) |
| 승인 · DEC 대기 항목 | DEC-069(자연 변동률) · 070(꼬리표 이름) · 071(쌍 유형 · 로열 5단계 이름) · 072(화법 4축)로 등록 |
| 미정 값 | 시험용 임시값(`fixtures/`, `status: "시험전용"`), 결정 자료가 오면 교체 |
| 작업 분담 | 뼈대는 Claude. 이후 분담은 진행하며 정함 |

## 10. 하루 손패 — `src/core/hand.ts` (DEC-078)

> DEC-101(§30)이 이 절의 고정 메뉴(연습 맡기기 · 쉬게 하기)를 「직접 일정 잡기」의 기본 프로그램으로 바꾸고, 손패를 조건 카드만으로 줄임. 아래는 DEC-078 때 설명.
기준 문서: 08-spec/systems/con-05-task-cards.md §6. 값: `config/rules.json` hand · `data/hand.json`(모두 가안).
| 항목 | 내용 |
|---|---|
| 입력 | `GameState`(`st.hand`: day · seq · cards · rerolls · slots · played), `Rules` |
| 출력 | 손패 카드(`HandCard`: kind 급한 일/키우기/기회 · task · approach · members · reason · need · expires), 칸 채움, 큐에 걸린 업무, 아침 알림(`MorningNote` lines · news) |
| 쓸 수 있나 | `handActive`: 첫 주에 업무 큐가 열린 뒤(`featureOpen('queue')`) · 하루 모드. PR #237부터 공백기도 하루 모드라 같은 손패를 씀 |
| 아침 | `ensureHand`: 그날 처음이면 시한 지난 카드 정리 → 새 카드. 첫날 3장 · 이후 하루 2장 · 최대 5장. 같은 날 다시 불러도 새로 안 받음 |
| 급한 일 | `urgentNeeds`: 지표가 사건 문턱 + 여유(`urgentMargin`) 안이면 카드. 정산은 데뷔 뒤 손익 마이너스 멤버. 시한은 틀마다 1~2일 |
| 키우기 · 기회 | 키우기 = 약한 축 · 유형 직전(`nearGap`) · 포텐까지 남은 폭(`gapMin`) · 짝 연습(`pairMin`). 기회 = 5틀. 시한 키우기 3일 · 기회 2일 |
| 꽉 찼을 때 | 가장 오래된 키우기부터 밀림. 급한 일은 남음 |
| 시한 지남 | 급한 일: 아직 선 너머면 그 사건을 `forceIncident`로 바로 엶(사건 해금 전엔 미룸 글만). 기회: 소식 기사 한 줄. 키우기: 조용히 삭제 |
| 다시 뽑기 | `reroll`: 급한 일이 아닌 카드를 버리고 같은 수만큼 새로. 하루 `base` 1 + 운영력(내부 id `schedule`) 역량 `scheduleLevel` 3단계면 +1. 해금 전(첫 주 0~2일)엔 0 |
| 칸 | `placeCard` · `placeFixed`(연습 맡기기 · 쉬게 하기 방식 dorm/one/out) · `setApproach`(방식 해금 전엔 기본 방식만) · `clearSlot` |
| 하루 시작 | `startHandDay`: 두 칸을 큐에 걸음. 칸에 건 카드는 손패에서 빠짐. 못 거는 칸 = 연습 맡기기 |
| 사건이 칸을 씀 | `slotTakenByIncident`(`incidentUsesSlot`): 급한 사건이 칸 시작에 열리면 그 칸을 사건 대응으로 쓰고 카드는 손패로 돌려놓음. 결과 카드 한 장 |
| 숨김 | 카드 글에 숫자 · 관계 · 포텐 값을 넣지 않음 |
| 개발용 | `devRedraw` · `devUrgent` |
- 카드 한 장 = 칸 시간(240분)만큼 업무 하나를 큐에 거는 것. 판정 · 효과 · 결과 카드는 기존 `day.ts` 그대로.
- 안 고른 칸의 남는 시간에 따로 주는 효과는 없다.

## 11. 첫 팀 배정과 선발형 저장의 호환

신규 시작은 [fixed4](../src/core/fixed4.ts)에서 [assignment](../data/first-cast.json)의 네 ID를 사용한다. 면접·선발 단계를 건너뛰며, 다른 20명은 라이벌 편성을 따른다.

### DEC-081 선발형 저장·회귀 시험 전용
기준 문서: 08-spec/systems/con-05-opening.md §2-2. 값: `config/rules.json` opening · `data/opening.json`.
| 항목 | 내용 |
|---|---|
| 선발형 시험 초기화 | `newOpeningGame(seed, R, F)`: 멤버 0명 · 프롤로그. 후보 8명을 시드로 뽑고(`makeSelectCand`) 나머지 씨앗은 길마다 보충 풀로 나눔(`routeShares`) |
| 단계 | `stage`: prologue → select → play → done. 셀렉 전에는 `featureOpen`이 모두 닫힘 |
| 프롤로그 | `finishPrologue(name, gender, answer)`: 이름 · 성별 · 대답 하나(자질 +`prologueAptBonus`) |
| 셀렉 입력 | `askQuestion(id, qId)`: 질문권 3번을 8명이 나눠 씀. 막힘 사유 = 단계 · 없는 후보 · 없는 질문 · 질문권 · 이미 물음. `togglePick(id)`: 5명까지 고르기 · 빼기 |
| 셀렉 출력 | `selectViews` → `SelectView`: 이름 · 얼굴(`faceSpec(id)`, §11-1) · 첫인상 단어 · 받은 면접 답 · 골랐는지. **포텐 · 실력 · 기질 · 화법 값은 내보내지 않음** |
| 어긋남 | `selectSkew` = max(floor, base − perLevel × (발굴 + 통찰력(관찰) 단계)). `perceived`: 면접이라 잘 보이려는 쪽(`bias`) + 시드 어긋남(후보마다 −1~1을 저장, 새로고침해도 같음). 첫인상은 `impressionExtra` 더 |
| 첫인상 · 답 | `impressionWords`: 50에서 먼 축부터 3~4개. `answerText`: 읽는 축의 띠(낮음 42 미만 · 높음 58 이상)로 문장 틀 + 화법 몸짓 한 줄 |
| 확정 | `confirmTeam`: 5명이 연습생으로 들어옴. 나머지는 `st.otherCompany`에 「셀렉 탈락」으로 기록. 이때 `weekStart`(날 · 잔고) · `firstLook`(셀렉 때 본 첫인상 단어) · `baseline`(공개 실력 7축, 첫 주 보고 성장 기준) 저장. 막힘 = 단계 · 인원(두 번째 확정 = 단계, 아무것도 안 바뀜) |
| 기능 해금 | `featureOpen(st, f)` · `unlockedToday`. 날 = `unlocks`: 큐 1 · 방식 2 · 다시 뽑기 3 · 사건 3 · 사회(관계 · 단톡) 4 · 보충 캐스팅 5. `skipTips`면 모두 열림 |
| 보충 캐스팅 | `routeBlock` · `castRoute` · `signCandidate` · `passCandidate`: 빈자리가 있을 때만. 길마다 시간 · 잔고 · 기술 조건. 방출 연습생은 상처 기억 하나를 갖고 옴. 오늘 못 정한 후보는 밤에 떠남 |
| 7일째 보고 | `buildWeekReport`(`weekReport.day` 6, 한 번) · `openWeekReport` · `closeWeekReport` · `weekReportText(st, rep, R)`. 신임 변화는 월말 식 × `trustScale`, 최대 `trustMax`. 성장(`weekGrowth`): `baseline` → 보고 날 공개 실력, 멤버마다 바뀐 축 많이 오른 것부터 3개(0.05 미만은 뺌, 비면 「변화 없음」, 움직임 연출 없음). `baseline`이 없는 옛 저장은 `growth = null` → 「기록 없음」(지금 값으로 지어내지 않음). 목표 줄 = `st.checkpoint` 이름 · 남은 날 + rules `checkpoints[step].target` + 지금 본업 평균 |
| 첫 주 장면 줄 | `openingScene(st, R)`(game.ts 아침 브리핑 첫 줄): 날짜가 아니라 상태 — 오늘 실제로 열린 기능(`unlockedToday`, unlocks 순서 첫 글) + 보고 전날(`weekReport.day − 1`, 보고 아직 없음)이면 `scenes.reportEve`, 보고 날이면 `scenes.reportDay`. 건너뛰기면 기능 줄 없음 |
| 첫날 팀 소개 | `teamIntroView(st, R)`: 셀렉 확정 날(큐 열리기 전)만. 5명 얼굴 · 이름 · 포지션 · `firstLook` · 첫인사(`select.teamCard.greet[id]` 없으면 `default`) · 짚는 멤버(`nudge`, 해시). `meetMember(id)`(= `act.meet`, 팀 카드에서 프로필 열기)가 `met`에 적으면 유도 끝. 효과 없음 · 강제 아님. 화면 `Opening.tsx FirstDayTeam` |
| 밤 | `openingNight`: 안 정한 후보 떠남 → 첫 주 보고 → 평가. 월말 평가(27 · 55일)는 연습생 전체 본업 평균 ≥ 기준이면 통과(통과해도 안 해도 다음으로) |
| 데뷔 평가 | 83일. `topCoreAverage(5)` ≥ 기준이면 통과 → `finishDebut`(데뷔일 · 첫 활동기 달력). 미달이거나 5명 미만이면 `extension.days` 28일 연장 + 신임 −`trustPenalty`. 끝에서 다시 고르지 않음 |
| 옛 판 | 셀렉 전 저장에서 연습생이 5명보다 많으면 `finishDebut`가 본업 합 상위 5명만 남김 |
- 평가 기준(45 · 52 · 58)은 시험값, 재조정 중. [확인 필요] 확정 값.
- 셀렉 화면(DEC-100 P0-1): 위 5명 칸(`.sel-tray`, 누르면 면접) · 목록 줄마다 얼굴 · 이름 · 첫인상 · 「선발/해제」 버튼(상세 안 열고) · 면접은 큰 얼굴 + 말풍선(질문 = 내 말, 답 = 후보 말, 몸짓은 아래 작은 글 — 답 글 「…」 몸짓을 나눈 것, 새 글 없음). 질문권 3 · 숨김 값 비공개 그대로. 새 글 자리: [text-handoff/p0-1-selection.md](text-handoff/p0-1-selection.md).

### 11-1. 얼굴 — `src/core/face.ts` · `src/ui/Face.tsx` (DEC-100 P0-1)
- 한 사람 = 한 얼굴: `faceSpec(id, mood?)` = 도트(`faceOf(faceSeedOf(id))`, 시드 = `hashStr(id)` — 예전 LINK · 프로필 값 그대로) + `portrait`(roster-profile, 지금 모두 null). 셀렉 · 보충 후보 · 팀 소개 · LINK 방 · 전화(표정 `withMood`) · 수첩 · 프로필 · 결과 카드 멤버 줄이 모두 이것만 씀. 예전 버그: 셀렉 목록은 판마다 뽑은 시드(`SelectCand.face`), LINK · 프로필은 id 해시라 같은 사람이 달라 보였음. `SelectCand.face`는 이제 첫인상 · 면접 글 고르기에만 씀.
- 화면: `<MemberFace id size mood>` · `<Face face>`. `portrait`가 있으면 `<img>`(상대 경로는 vite base 기준, `public/`), 못 불러오면 도트로. 시험 `tests/p0-1-selection.test.ts`가 화면 코드의 `faceOf(` 직접 호출을 막음.
- 멤버가 빠지는 장치: 탈퇴(§19, DEC-093). 데뷔 뒤 빈자리면 `castStage`가 보충 캐스팅을 다시 엶(`life.refill`). 옛 다섯 명 저장만이고 새 저장(fixed4)은 떠나지 않는다(DEC-485). 해지 · 방출 버튼은 없음.

## 12. 회사 운영 — `src/core/company.ts`
값: `config/rules.json` company(가안, 체급 이름만 확정). 월말에 한 번 부른다.
| 항목 | 내용 |
|---|---|
| 입력 | `GameState`, `Rules`, 월(`month`), 이룬 목표 id 집합(`goalsDone`) |
| 순수 계산 | `monthlyIncome`(음원 · 행사 · 굿즈 = base + 인기 · 팬덤 × 단가, 굿즈는 팬덤 `minFandom` 이상, × 체급 배율 `tierIncome` × 여론 배율 `opinionFactor`) · `fixedPerMonth`(체급 고정비 × 구조조정 배율) · `tierUpCheck`(다음 체급 조건 + 못 채운 것 글) |
| 월말 | `runCompanyMonth`: 데뷔 뒤 수입 − 활동비(`activityPerMonth`) − 대출 상환 → 월 손익 → 연속 플러스 · 잔고 마이너스 달 기록 → 승급 제안 · 구조조정 · 투자 제안. 줄 글을 돌려줌 |
| 승급 | 조건 = 연속 플러스 달 · 여론 · 고정비 감당 달 · 목표(`tierUp`). `answerTier(accept)`: 미루면 대표 성향 점수(`tierDelay`)에 따라 신임 변화. 체급은 한 번 오르면 안 내려감 |
| 구조조정 | 잔고 마이너스가 이어지면. `cutOptions` · `chooseCut`: 연습실 0.5 · 숙소 0.6 · 스태프 0.5배 |
| 돈 구하기 | `financeOptions` · `takeFinance('loan'|'invest')` · `declineOffer`. 대출 300만 원 · 12달 · 이자 10%, 투자 1,000만 원(대표 성향을 돈 쪽으로, 숨김 값) |
| 밤 | `noteBreakdown`: 체력 · 멘탈이 `breakdown` 미만이면 무너짐 기록(목표 「무너짐 없이 84일」) |
| 숨김 | 대표 성향 이름은 글에 쓰지 않음 |

## 13. 사건 — `src/core/incidents.ts` (게이트 · 묶음 간격)
데이터: `data/incidents.json`(39종, 가안).
- **시기 게이트** `t.period`: `pre`(데뷔 전) · `post`(데뷔 뒤) · 없으면 둘 다. `periodOf(st)` = 데뷔일(`company.debutDay`)이 정해졌고 그날이 지났으면 post. `periodOk`가 검사.
- **대표 성향 게이트** `t.ceo`: 성향(실리 · 인정 · 명분)별 확률 배율을 `p`에 곱함. 없는 성향 1, 0이면 안 열림. `ceoScale`이 읽음. 대표 지시 묶음 9종이 쓴다.
- **묶음 간격** `family` + `familyGap`(데이터 파일 맨 위, `_`로 시작하는 키는 설명): 같은 묶음이 마지막으로 열린 날부터 gap일 안에는 다시 안 열림(`familyResting`). 지금 「대표 지시」 9일. 후보를 고른 뒤에도 같은 묶음 후보를 뺌.
- 하루 상한 등: rules `incidents.limits`(하루 4 · 가벼운 것 2 · 같은 사건 1 · 최근 7일 · 최근 벌점 1).
- `forceIncident(st, id, members)`: 손패의 미룬 급한 일이 사건을 바로 엶.
- 대표 지시 9종 중 데뷔 전에 열리는 것: `ceo_trainee_warn`(pre) + 시기 없는 3종(`ceo_order` · `ceo_private` · `ceo_rest_order`). 나머지 5종은 post.

## 14. 아이돌 유형 — `src/core/idol.ts` (DEC-074)
데이터: `data/idol-types.json`(경쟁력 유형 23종 · 성장 유형 16종 · 가안), rules `idol`(월 28일 · 유지 여유 5 · 확정 2달 · 교체 간격 5 · 창 28일).
| 항목 | 내용 |
|---|---|
| 입력 | 실력 7축 · 활동 기록(업무 · 자기 연습 · 성공 · 대성공) |
| 출력 | 멤버마다 프로필(유형 이름표 · 성장 배지) · 수첩 관찰 문장(`observationLine`) · `idolBadge(id)` |
| 규칙 | 조건 `each`(축마다 이상) · `avg`(평균 이상)의 AND, `priority` 높은 것 먼저, 같은 가족(본업 · 현장력 · 스타성)에서 고름. `enabled: false`는 안 보임 |
| 판정 시점 | `initIdol`(새 판 1회) · `evaluateMonth`(월말) |
| 성장 | `noteGrowth` · `noteTraining` · `noteSelfTraining` · `noteActivity`가 기록. 부정 힌트(정체 · 미완 · 묻힘)는 배지 없이 수첩 글만 |
| 숨김 | 포텐 · 센스 · 기질 · 화법은 읽지 않음. 문턱 숫자는 글에 안 나감 |
| 효과 | 표시만. 성장 · 판정 보너스 없음 |

## 15. 저장 — `src/core/save.ts`
| 항목 | 내용 |
|---|---|
| `SAVE_VERSION` | [model.ts](../src/core/model.ts)의 상수를 따른다. 2026-12-16 대조값은 14다. 변환 범위는 [save.ts](../src/core/save.ts)를 확인한다. |
| `serialize` · `deserialize` · `clone` | JSON 글 ↔ 판. 불러올 때 버전이 낮으면 `MIGRATIONS`를 차례로 거침. 번호가 없거나 더 새 버전이면 오류 |
| 변환 3→4 | `opening` null · `otherCompany` [] · `calendar` null · `debutDay`(없으면 0 = 이미 데뷔한 팀) · 매니저 성별 null |
| 변환 4→5 | 끝의 데뷔조 고르기(`debutPick`) 단계를 없앰: 그 단계였으면 `play`로 돌리고 평가를 다음 날 밤으로 다시 돌림(통과하면 본업 상위 5명으로 바로 데뷔). `select` · `weekStart` · `weekReport`는 빈 값 |
| 변환 5→6 | 채팅 칸(`chat`)은 비워 둠 → 처음 쓸 때 오늘부터 만듦. 지난 연락(inbox)은 그대로 |
| `exportSave(st)` | 판 → 글 한 덩어리. 봉투 `{game:"DEBUT", format, version, sum, state}`. `sum` = 판 JSON 해시 8자리 |
| `importSave(text)` | 글 → `{ok:true, state, edited, from, notes}` 또는 `{ok:false, error}`. 봉투 없이 저장 JSON만 와도 받음(검사합 없음 → edited false). 오류: 빈 글 · 읽을 수 없음 · 다른 게임 · 형식 번호 없음/더 새 형식(`EXPORT_FORMAT` 1) · 내용 없음 · 더 새 버전 · 너무 옛 버전 · 변환 중 멈춤 · 빠진 부분 |
| 빠진 부분 검사 | 날짜 · 시각(0~1439) · 난수 · 멤버 · 회사(잔고 · 신임) · 그룹(인기 · 팬덤 · 여론) · 매니저(양심 · 인지도) · 관계 · 처리한 사건. 한국어 이름으로 알림 |
| 검사합 | 손으로 고친 흔적만 알림(`edited`). 막지 않음 |
| 화면 층 | 글을 파일 · 클립보드로 옮기는 일은 화면이 함(엔진은 DOM 없음) |

**25판(DEC-204)** · `activity.today`(오늘 보여 줄 무대와 진행 단계) · `activity.endings`(엔딩에 잡은 기록) · `lockerWeek` · `boardWeek` · `WeekRank`의 `parts` · `total` · `podium` · `fans` · `first`. 24판까지의 순위 기록은 본 것으로 옮긴다. 음악방송 날 규칙은 `src/core/stage-day.ts`(화면 · 브라우저 API 없음), 화면은 `pendingActivity`의 `show` · `rank`를 `ui/StageDay.tsx`가 그린다.

## 16. 시험 fixture · 값 상태
- 시험용 값은 `fixtures/test-start.json`만(멤버 3명 · 관계 시작값 · 시험판 속도). 창업 판은 fixture의 멤버를 쓰지 않음(옛 시작은 개발자 도구 「빠른 시작」 · 테스트).
- `npm run check` = 타입 검사 + Vitest + `tools/check-config.mjs`(status 없는 값 차단).

## 17. 화면 검사 · [검사 도구](../tools/layout-check.mjs)
| 항목 | 내용 |
|---|---|
| 입력 | 주소(기본 `http://localhost:4173/`). 먼저 `npm run build` 뒤 `npx vite preview --port 4173`. Playwright 필요(없으면 전역 설치를 찾음) |
| 구분 | 도구의 회귀 검사와 실제 가로 화면 검수를 구분한다. |
| 가로 화면 검수 | 568×320, 667×375, 844×390, 932×430, 1024×768, 1363×800 |
| 화면 | 프롤로그 · 회사 이름 · 4인 인사 · 합동 연습 · 업무 탭 · 수첩 · 주간표. 선발은 별도 호환 시험이다. |
| 출력 | 바깥 넘침과 내부 스크롤 영역을 구분한다. |
| 규칙 | 페이지 전체가 가로 · 세로로 넘치면 안 됨. 안쪽 작은 영역의 스크롤만 허용 |
| 누르는 칸 44px | 화면마다 보이는 `button` · `summary` · `a[href]` · `[role=tab]` · 입력 칸의 작은 쪽이 44px 미만이면 모아서 마지막에 「종류 · 최소 px · 몇 번 · 어느 화면」으로 보고. **실패로 세는 곳** = 새 화면(소식 `.newspane`)과 메인 내비 `.mtabs` · 고르기 `.choices .choice` · `.modal .opt` · `.pf-choice`(`STRICT`). 나머지는 보고만(다른 화면이 고쳐지면 `STRICT`에 더함). 공유 단추는 `tokens.css --tap: 44px` + `.wrap.app button, summary { min-height: var(--tap) }` |
| 고정 줄 | 탭 화면마다 위 줄(`header.sbar`)은 맨 위, 아래 내비(`.mtabs`, 보이는 크기에서)는 맨 아래에 붙어 있어야 함 |
- 안 맞는 화면이 있으면 종료 코드 1, 모두 통과하면 0. [확인 필요] CI 연결 여부(`npm run check`에는 안 들어 있음).

## 18. 공통 화면

[UX·BX 바이블](plans/ux-bx-bible.md#fanlight)에서 색·글꼴·여백을 확인한다. 가로 운영 화면은 상하단을 고정하고, 수첩은 위에서 열며 STORE는 하단 여섯째 탭이다. 옛 테마 이름만 보고 새 화면의 색을 정하지 않는다.

## 19. 멤버 프로필 놀이 · 이름 짓기 — `src/core/bonds.ts` · `src/core/naming.ts` (DEC-092 · DEC-091)
| 항목 | 내용 |
|---|---|
| 프로필 사실 값 | `data/roster-profile.json`(24인 가안) · `profile.ts`(`profileOf` · `birthdaysOn` · `GIFT_TAGS`). 판정에 안 씀 |
| 달력(가안) | 게임 날짜에 실제 날짜가 없어 rules `profile.calendar`로 정함: 0일째 = 1월 1일(화면 요일 목요일과 맞음), 한 해 364일(활동기 시상식 해와 같게, 해 끝 12-31은 건너뜀). `dateOf(day)` |
| 생일 사건 | 아침(`act.endDay`)에 `birthdayMorning`: 오늘 생일인 멤버마다 브리핑 한 줄 + 단톡 사건 `birthday`(깜짝 파티 준비 · 축하 톡만 · 바빠서 못 챙김, `forceIncident`). 한 해 한 번(`st.bonds.birthdays`). 못 챙기면(시한 지남 포함) 기억 태그 `생일_잊음` → 채팅 `mem_bday_forgot`이 나중에 꺼냄. 데뷔 뒤엔 팬 생일 카페(`feedBirthday`: BUZZ 신호 + 팬 PULSE 글). 무작위 발생은 없앰(조건 함수는 주사위만 굴리고 버림 — 난수 흐름 유지) |
| 프로필 화면 | 수첩 멤버 이름을 누르면 카드: 도트 얼굴 · 이름 · 나이(있으면) · 생일 · 고향 · 할 줄 아는 말 · 키 · 취미 · 특기 · 처음 만난 길 · 알아낸 좋아함/싫어함 · 팀 역할(DEC-095 역할 회의로 정함: 리더 · 센터 · 메인보컬 등, §23). 값은 `profileView`만 — 숨김 값 · 모르는 좋아함/싫어함 없음(시험이 막음) |
| 선물 | 선물 메뉴(프로필 카드 「선물하기」)는 **DEC-368로 뺌(2026-12-25).** 좋아함 · 싫어함은 채팅 힌트로만 알아냄(`st.bonds.known`) → 프로필 · 수첩 한 줄 |
| 채팅 끼움 칸 | `chat.ts` 멤버 조건이 `profileVars`를 붙임: {취미}(날마다 하나) · {특기} · {고향} · {좋아함} · {싫어함}(아직 모르는 것 먼저). 새 틀: `lf_hobby` · `lf_hobby_photo` · `lf_specialty` · `lf_home_food` · 힌트 `lk_like` · `dk_dislike`(방을 읽으면 알아냄, `discoverFromChat`) · `mem_bday_forgot` |
| 회사 이름 | 창업 판은 짓기 전 말(rules `naming.placeholder`). 프롤로그 셋째 장면: 대표 「아직 못 정했어」 → 보기 3(world-baseline 가안) + 직접 쓰기 → `company.name` |
| 그룹 이름 | DAY 1에 매니저가 직접 씀(`nameGroup` → `group.name`). 데뷔 뒤 단톡 그룹명 투표는 **DEC-368로 뺌(2026-12-25).** 팬덤명은 나중 |
| 이름 검사 | `cleanName`: 앞뒤 공백 빼고 가운데 공백은 하나, 1~12글자. 꺾쇠 · 중괄호 · 대괄호 · 세로줄 · 역슬래시 · 백틱 · 제어 문자 · 주소는 막음(글 칸 `{}` · 말풍선 나눔 기호와 겹치지 않게) |
| 글 칸 | `{회사}` = `company.name`, `{그룹}` = `group.name`(채팅 · 소식 · 사건 · 활동기가 이미 읽음) |
| 저장 | `st.bonds` · `st.naming` 선택 칸(판 번호 6 그대로, 없으면 처음 쓸 때 만듦) |


## 20. 시험 플레이 기록 — `src/core/playlog.ts` (2026-12-11)
| 항목 | 내용 |
|---|---|
| 어디에 | 엔진: 형식 · 고리 버퍼 · 내보내기(DOM 없음). 화면 층 `src/ui/playlog-store.ts`가 `localStorage` `debut-playlog`(끄기 `debut-playlog-off`)에 둠. **게임 저장과 따로** — 저장 글이 커지지 않고 저장 옮기기에 기록이 섞이지 않음. 새 판(저장 없음 · 개발자 새 판 · 빠른 시작)이면 기록도 새로, 저장 불러오기는 같은 기록에 `load` 한 줄 |
| 모으는 길 | `game.ts`의 `act`를 통째로 감쌈(`logged`): 행동마다 `setPlayLogSink`로 한 줄. 시계(`tick`) · 자동 뽑기(`chat.pulse` · `hand.ensure` · `feed.seen` · `chat.read`)는 안 적음. 화면은 App이 `screenOf`(맨 위 창 > 탭)가 바뀔 때 한 줄. 기록이 판을 바꾸지 않음(시험) |
| 한 줄 | `{i 순번, s 기록 시작부터 실제 초, d 날, m 분, p 단계(prologue · select · trainee(-week) · gap(-week) · prep · live), k act/screen/day/new/load, a 행동 경로 · 화면 이름, x 고른 id들, r 보이는 결과, dev?}`. `r` = 잔고 `bal` · 기력 `en` · 멤버 수 `n` · 열린 연락 `open` + 결과 등급 `g` · 새로 열린 사건 `opened` · 답한 사건 `inc` · 카드 업무 `card` · 막힘 `err` · 결과 한 줄 `say` |
| 숨김 | `dev` 칸(신임 · 대표 성향 · 체급 · 그룹 인기/팬덤/여론 · 멤버 상태 바닥 · 앨범 완성도 · 난수)은 개발자 모드일 때만 적음. `exportPlayLog`는 기본으로 `dev`를 뺌 |
| 크기 | `PLAYLOG_CAP` 3,000줄. 넘으면 오래된 줄부터 버리고 `dropped`에 셈 |
| 내보내기 | `{game:"DEBUT", kind:"playlog", format:1, seed, started, exported, dev, cap, dropped, entries}` JSON(파일 · 글 복사 같음) |
| 요약 | `node tools/playlog-report.mjs 기록.json [--idle 초]`: 기록 요약 · 어디서 멈췄나 · 단계별 시간(손 뗀 틈은 300초까지만) · 화면별 방문 · 고른 것 분포 · 행동 종류(막힘) · 본 사건. 시험 `tests/playlog.test.ts`(fixture `fixtures/playlog-sample.json`, 다시 만들기 `PLAYLOG_FIXTURE=1`) |

## 21. 회사 돈 균형 · 1년 시뮬 (2026-12-11)
- `tests/year-sim.ts`: debut-sim(셀렉 → 데뷔 평가) 뒤 같은 판을 활동 순환으로 이어 돌림(하루 = 손패, 데뷔 뒤 공백기 주말 = 매니저 개인 일정 날로 밤만 넘김, PR #237). 회사 제안 · 대출 · 투자에 정해진 규칙으로 답함. 표: `tests/year-sim.print.test.ts`(`YEAR_SIM` · `YEAR_SIM_DAYS` · `YEAR_SIM_OUT`) → `tools/year-report.mjs`.
- 새 값 둘: `company.workIncome`(업무 · 사건 · 공백기 행동이 버는 돈 배율, `events.ts`에서 분류 없는 + 잔고 변화에 곱함) · `activity.settle.debutProduction`(데뷔 앨범 제작비 배율, `activity.ts` 쇼케이스). 나머지는 값만 바꿈(활동비 · 앨범 단가 · 제작비 · 데뷔 앨범 공제).
- 지킴이 `tests/money-balance.test.ts`(시드 30 × 방식 셋 · 470일). 결과 · 남은 문제: `docs/balance-report-2026-12-11.md` (지움 — git 기록).
- 2026-12-12 손질(DEC-094, 값은 모두 가안): ① 연장한 데뷔 평가 기준 낮추기 `opening.extension.ease` · `easeMax`(`opening.ts` `debutTarget`, 연장 한 번마다 −2 · 최대 −8) ② 사건 그룹 쉼 `incidents.limits.restById`(`incidents.ts` `idResting`, 그 사건이 누구에게든 열리면 n일 동안 다시 안 열림, 미룬 급한 일 포함. `guard_check` 14일) ③ 1위 · 시상 값만(`activity.ranking.rivalComebackChance` 0.3 · `life.awards` 2 · 0.35) ④ 흑자 두 가지: 목표 장부 「회사 첫 월 흑자」(`first_plus`, `company.goalNeeds` plusMonths 1)와 「첫 정산 흑자(멤버 몫)」를 따로, 노트북 정산서 탭 · 회사 손익 탭에 한 줄(`notebook.ts` `blackPair`, 보이는 돈 숫자와 흑자 멤버 수만). 저장 판 그대로 6(새 저장 칸 없음). `year-sim`의 첫 1위 날은 활동마다 순위 기록이 비워지므로 그날그날 적게 고침. 지킴이 `tests/dec094.test.ts` · `money-balance.test.ts` 「1년 손질」.
- 2026-12-12 손질 2(값은 모두 가안): ① 코어팬 바닥 `company.coreFloor`(`company.ts incomeGroup`: 월 수입 계산에만 인기 · 팬덤 = max(그 값, 코어팬 1000명당 15). 코어팬 = `activity.core` 합 × `fans.perCore`. 화면 값은 안 바뀜) ② 데뷔 앨범 제작비를 첫 결산 날로 `activity.settle.debutPayAtSettle`(`activity.ts`: 쇼케이스 때 `ActivityState.productionDue` 표시 → `settleCycle`에서 앨범 수입과 함께 냄. 선택 칸이라 저장 판 6 그대로, 옛 저장은 표시가 없어 두 번 안 냄. 컴백 앨범은 그대로 쇼케이스 날) ③ `incidents.limits.restById` settle_q 21일. 까닭 · 전후 표: `docs/balance-report-2026-12-11.md` (지움 — git 기록) 「2026-12-12 손질 2」. 지킴이 `money-balance.test.ts` 「1년 손질 2」.
## 22. 탈퇴 · 기사 대응 · 연례 행사 — `src/core/life.ts` · `exit.ts` · `press.ts` · `annual.ts` (DEC-093)
기준: 08-spec/systems/con-05-activity.md §5-1 · §5-2 · §8-1. 값: `config/rules.json` life · `data/life.json`(모두 가안). 상태: `GameState.life`(저장 6판 선택 칸, 옛 판은 처음 쓸 때 만듦). 밤: `day.ts endDay` → `lifeNight`(활동 밤 바로 뒤). 난수는 `life.seed` + 날짜 · id(게임 난수 안 건드림).
| 항목 | 내용 |
|---|---|
| 탈퇴 조건 | 밤마다 멤버별 `low` +1(의욕 또는 멘탈 < bottom 35 · 라포 < 45), 아니면 −2. `exitNeedDays` = 10 × 0.6^약한 고리(최소 7). 붙잡은 뒤(대화 · 돈) `cooldown` 28일은 그 멤버를 세지 않음(`life.calm`), 「할 얘기 있어요」 사이 팀 간격 `teamGap` 14일(`life.lastExit`, 그 안엔 다음 신호 바로 앞에서 멈춤). 둘 다 저장 선택 칸 |
| 신호 | need × 0.33 · 0.6 · 0.85에 하나씩: ① 채팅방에 짧은 답 + 읽음 표시만(`ChatThread` tpl `life_quiet`, `chat.sulk`) ② 브리핑 「연습에 안 나왔다」 ③ 피드 신호 `exit_face`(BUZZ). 세 신호 뒤 need일이면 `life.exit`(「할 얘기 있어요」, 한 번에 한 명) |
| 붙잡기 | `exitTalk`: 이유 2개(`exitReasons`, 상태 · 라포 · 가드 · 본업 꼴찌) → 첫 이유에 맞는 답 0.8 · 다른 맞는 답 0.4 · 틀린 답 0.1 + 말발 · 마음 단계. 성공 = 라포 · 의욕 · 멘탈 ↑, 약속이면 `promises`(21일 뒤 바닥 + 10 이상이면 지킴, 아니면 깨짐 → 기억 「약속_깨짐」 · 약한 고리 +1). 실패 → `exitMoney`(share · rest · solo, 월 비용 · 6달, 받아들일 확률 0.85 − 전에 돈으로 잡은 횟수 × 0.35, 가드 · 라포 안 바뀜, 약한 고리 +1) 또는 `let` |
| 나감 | `removeMember` + 손패 · 큐 · 열린 사건 · 글 검수 · 공백 주 계획 정리, 그룹 팬덤 · 인기 · 여론 −, 남은 멤버 의욕 · 멘탈 −, 기사 · `exit_leave` 신호, 사건 `exit_after`(빈자리), `life.refill` |
| 약속 · 비밀 · 개인 목표 | 조건과 값 `rules.worldAsk · worldMemo · worldStory`, 글 `data/world-*.json`. 밤 LINK 차례는 `link-life.ts regularLife`: 약속 시간 묻기(`sendAsk due`) → 원래 연락 → 날짜를 정한 연락 → 지난 일(`life/memo.ts`) → 대표의 질문 · 지친 멤버(`life/ask.ts`) → 개인 목표(`life/story-link.ts`). 하루 한 통이고 원고 연락의 주 두 통 몫은 쓰지 않음. 약속은 LINK에서 잡고(`makePromise`) 시간을 묻기 전에는 하루씩 미룸. 저장 42판 `keepOldPromises`가 옛 약속도 같은 규칙으로 옮김. 함께한 날은 `day.ts`가 `worldMemo.share` 업무에서 셈 |
| HOME 시계 판(DEC-486) | 자리 계산 `ui/day-dial-view.ts`, 돌리기 `ui/DayDial.tsx useDial`(밀기 · 이름 누르기 · 흔들어 알리기), 판 `DialStage`. `SunHome` · `ArcRunning`(저절로만 돎)이 쓰고, `MorningDetail`은 제 길에 눈금 띠만 얹는다(`paintTurn`). 돌리기는 저장을 바꾸지 않는다. 저녁 칸은 #525의 셋째 일정(`day.ts` 큐)이고, 비면 `core/life/evening-slot.ts eveningPlan`이 약속이나 쉼을 알린다. 글 · 움직임 값 `data/home-dial.json` |
| 초대 · 만남 · 장소 | 조건과 값 `rules.worldInvite · worldPlace`, 글 `data/world-invite.json · world-place.json`. 멤버 초대 `life/invite.ts`(원고 연락이 없는 목요일부터 주 두 번 안, 주말 · 주말 약속을 물은 금요일 제외, 미룬 답은 다음 날 다시). 찾아가기 `life/place.ts`(LINK 「먼저 연락하기」의 만나기 단추 → `startVisit` → 그 자리의 두 말 `replySpot` → 다음 날 톡 `sendPlaceNext`). 효과와 교류도 적립(`exchange.ts earn`)은 둘 다 `life/shared.ts meet()`을 지나며 하루 한 번(`life/meet/날`). 최근 7일 방문 수로 100 · 80 · 50 · 20%, 다섯째부터 막음 |
| 저절로 생기는 만남(DEC-488) | `life/drop-in.ts`. 밤이 되면 `startDrop`이 `dropMember`(오래 못 본 순 · 만난 지 `worldPlace.drop.gap`일 · 한 주 `perWeek`번)를 골라 `chooseLife('visit')`로 한 번 반영하고, 화면 `ui/MeetScene.tsx`가 비주얼노벨로 보인다. 답 `answerDrop` → 닫기 `endDrop`, 저장해도 이어진다. 저녁 일정 `slot_walk · slot_talk`은 `countEvening`이 그날의 만남으로 세어 겹치지 않는다. 초대가 온 밤 · 주말 · `worldInvite.when.fromDay` 전에는 생기지 않는다 |
| 다른 회사 네 팀(DEC-469) | NHF = `life/nova.ts`(#450), 세 팀 = `life/rivals.ts`. 둘 다 `nextWeek`로 한 주에 한 번 움직이고 `teamOps.nova · rivals`에 최근 16주를 저장한다(옛 저장은 첫 밤에 지금 주까지 채우고 지난 소식은 보내지 않음). `activity.ts weekRanking`이 `novaScore · rivalScore`를 쓰고, 값이 없으면 이전 식. 대응은 `life/rival-post.ts replyRival` → `postOfficial` + `chooseLife`로 한 번에, 배율은 `pushOf`(순위와 무대 점수표가 같은 값). 값 `rules.worldRival`, 글 `data/world-rival.json` |
| 업무 묶기와 맡긴 일(DEC-470) | `life/workload.ts`. `checkIncidents`가 열기 직전에 `roomFor`(하루 · 주 상한) → `followOf`(지난 답으로 해결됨) → `bundled`(일주일 안 같은 종류) 순으로 본다. 묶인 자리도 `takeSlot`으로 하루 몫을 쓰고, 문턱을 넘은 위기는 이어서 연다. `movedAt`(이벤트맵에서 옮긴 사건)과 `introduced`(처음 꺼내는 개인 이야기)는 셋 모두에서 빠진다. 지난 답은 `settle` → `noteWork`가 적고 `followText`가 다음 글을 고른다. 기록 `teamOps.work`는 최근 20줄. 맡기기는 `life/delegate.ts entrusted · setEntrust`(옛 `numbers.delegate`는 둘 다 맡긴 것으로 읽음). 화면 `ui/record/EntrustTab.tsx`, 값 `rules.worldWork`, 글 `data/world-work.json` |
| 멤버 사이 · 맞는 훈련(DEC-471) | `life/bond.ts together`를 `effects.ts buildEvent`가 성장에 한 번 곱한다(실제 진행과 주간 예상이 같은 함수). `tieOf` = 회복 → 갈등 → 겨루기 → 경쟁 → 서먹함 · 가까움. 회복과 겨루기는 `incidents.ts settle` → `solvePair`가 `rules.worldPair.solve`의 답에서만, 문턱 이상일 때 적는다. 센터는 `concept.ts pickCenter` → `centerRivals`(새 센터의 질투는 기존 `centerSeed`). 적성은 `life/aptitude.ts` 한 곳에서 판단하고 성장은 `fit`(effects), 체력은 `matched`(tasks)로 한 번씩. `day.ts` → `learnFit`이 횟수를 세고 메일을 보낸다. 평가 전 메일은 `pairMail`. 값 `rules.worldPair · worldFit`, 글 `data/world-pair.json` |
| 끝낸 일의 기록(DEC-472) | `path.ts`, 표 `data/work-log.json`. `story-mark.ts note` → `recordEvent`(이벤트 답 · 끝, 기록마다 한 번) · `day.ts completeOrder` → `recordWork`(끝낸 업무만). 저장 `GameState.path`(선택 칸 — `from`은 적기 시작한 주). 읽기 `marks · score · tagged · owes`는 저장을 바꾸지 않는다. 이야기 주차 `story-week.ts`(데뷔 전 12주에서 멈춤, 데뷔한 날부터 13주)는 이벤트 조건 `v.week`로 읽는다. 팀 밖의 사람 `outside.ts`는 `GameState.outside`에 따로 적고, 장면에서 연락처를 받아야 LINK가 온다. 화면은 7단계에서 붙인다. |
| 녹음 · 안무 채택본(DEC-473) | `core/album-take.ts`, 글 `data/album-take.json`. `takeView`는 그날 `act_prep_record · act_prep_dance`가 `processed`에 있을 때만 장면을 낸다(취소된 업무에는 없음). `pickTake`가 `producing[컴백].takes`(선택 칸)에 적고 `note(RECORD/…)`를 남긴다. `album-spots.ts recordedPre`가 녹음을 마친 타이틀곡의 후렴 직전을 고정하고, 발매 때 `album-shelf.ts`가 `AlbumEntry.takes`로 복사한다. 컴백 날이 바뀌면 `relinkComeback`이 프로듀싱 기록째 옮긴다. 화면은 `MeetScene` · 티저 고르기 · `RecordShop`. |
| 팀 밖 사람(DEC-474) | `core/outside.ts`, 표 `data/outside.json`(간격 `pace` · 처음 값 `start` · 단계 · 얼굴 위치 `face`). `event-run.ts free()`가 팀 밖 사람의 이벤트를 `paceOk`로 거르고, 시작과 답에서 `mark`가 날짜를 적는다(`GameState.outside[id].last · later`, 선택 칸). 미루기는 답 id가 `later`일 때다. 연락처는 `data/work-log.json`의 `met.*` 표시로 열린다. 지금 만나는 사람은 이벤트 지표 `v.lover`(인물 번호, 없으면 0). 그림은 `ui/guest-art.ts` → `VnStage` · `LinkSide` · `link-contacts`. |
| 네 칸 주말(DEC-487 · DEC-488) | 규칙 `life/weekend-own.ts`, 값 `rules.worldWeekend`, 글 `data/weekend-own.json`. `openRoom`이 토요일에 `planFour`로 넷의 할 일을 정해 `weekendRoom.now.four`에 저장한다. 차례: 잡힌 일정(`urgentBooked`) → 약속(`due`) → 체력 → 마음에 걸린 일 · 멘탈 → 지난주에 못 한 연습 → 둘 → 취미. 토 · 일은 `ui/WeekendFree.tsx FreeDay`에서 매니저가 갈 곳만 고른다(`switchPlace` · `stayIn` · `sundayTrip`). 일요일에 `settleFour`가 한 번(`life/weekend/날`) 넷의 결과를 반영하면서 `meetFour`(약속한 멤버, 없으면 `when.every`주에 한 번)로 마주칠 멤버를 정한다. 마주친 장면(`four.scene`, `MeetScene`) → 네 칸 결과(`ui/WeekendFour.tsx`) → 월요일. 약속은 `runLife('keep')`, 토요일 밤 카페(`outing.ts`)는 네 칸 주말이면 건너뛴다. `wish`는 다음 주말의 까닭과 월요일 소식 한 줄에 쓴다. 네 칸이 없는 주말(원고가 오는 주)의 일요일은 #511의 `WeekendPlan` |
| 고정 네 명(DEC-485) | `team-care.ts`: 새 저장(`flow fixed4`)은 「나감」 대신 `leaveRift`(결과 `rift`, 신뢰 · 경계 변화, `life.rifts`) → 며칠 뒤 `care_talk` · `rel_meal`을 끝내면 `mendRift`. `castStage` · `refillOpen` 늘 닫힘. 저장 41판 `settleTeam`이 열려 있던 보충만 닫음. 불참 재발은 `absence.ts`(21일 기억 · 28일 쉼, 기록 칸 `teamOps`), 실패 뒤 부담과 준비는 `recovery.ts`(`Member.recovery`, 판정 `judge.ts chance` · `activity.ts stageChance`에 더함) |
| 계약 조건 | `chargeContracts`: 날마다 월 비용 ÷ 28을 장부 「계약 조건」으로. 한 사람에 하나: 같은 멤버를 다시 돈으로 잡으면 앞 계약은 그날 끝남 |
| 기사 대응 | 사건 정의 `press`(scandal · past · slip) 3종은 선택지 `cover · reveal · wait`, 기본 wait. `game.ts onIncident` → `pressOnIncident`: 사실 여부 `truth`(숨김) → 표 효과. 덮기 돈 300만 원(모자라면 신임 −3 · 기력 −10) · 가드 +4 → 10일 뒤 120일 안 하루 2%로 `resurface`(여론 −12 · 팬덤 −3 · 가드 · 멘탈, 「덮었다」 기사). 기다리기 = 3일 `waitDrift` |
| 운동대회 | `sportsDaysOf(year)` = 해(364일)마다 35 · 263일째. 10일 전 밤 초대(데뷔 뒤 · 2명 이상, 15%는 안 열림). `answerSports` 1~2명 · 빈 배열 = 쉼. 대회 날 밤 `runSports`: 3판 max(체력 × 0.5 + 의욕 × 0.5 + 운 ±15) ≥ 45 · 55 · 65. 메달 → 팬덤 · 인기 · 의욕, 꼴찌 → 의욕 −. 체력 35 미만이면 45%(아니면 3%) 다침 → `sports_injury` 사건 |
| 시상식 | `activity.ts judgeAwards`: 상 3종(`prizes`): 첫 해 신인상(`rookieNeed`) · 인기상(팬 1000명당 3 + 인기, `popNeed`) · 그 뒤 본상(`mainNeed`). `prize` = 첫 상(옛 화면 호환), `lines` = 멤버 반응 |
| 복면 예능 | 데뷔 뒤 공백기 하루 4%로 섭외(90일 간격, 3일 안에 답) → `answerMasked` → 4일 뒤 녹화 `recordMasked`: 4라운드 보컬 + 운 ±10 ≥ 40 · 52 · 62 · 72 → 7일 뒤 `airMasked`(인기 · 활동 pub · `masked_reveal` · 기사). 녹화 때 샐 확률 0.2 + (말수 − 50) × 0.005 → 공개 전 `maskedLeak` 장면(`answerLeak`: 입단속 0.9 · 모른 척 0.75 · 먼저 흘리기 0.5 배) |
| 화면 | `pendingLife`(탈퇴 → 비밀 유지 → 초대 → 섭외 → 결과) → `src/ui/Life.tsx` `LifeOverlay`(App 모달 줄에서 활동 모달 앞). 기사 사건 카드 위 `PressNote`. 글은 `exitView` · `annualView` · `pressHint`만(숫자 · 숨김 값 이름 없음, 테스트로 지킴) |
| 개발용 | `devOpenExit` · `devAnnual` · DEV 서랍 「탈퇴 대화 · 기사 대응 · 운동대회 · 복면 예능 시험」, 숨김 줄(바닥 날 · 약한 고리 · 기사 사실 여부) |
- 하지 않음: 방출 버튼 · 리듬 입력 미니게임 · 실제 방송 이름 · 돈으로 손해 없이 지우기. [확인 필요] 운동대회 · 복면 예능이 하루 칸(업무)을 쓰는지는 정하지 않음(지금은 장면 + 밤 판정만).

## 23. 팀 역할 · 콘셉트 회의 — `src/core/team.ts` · `concept.ts` (DEC-095)
기준: 08-spec/systems/con-05-debut-album.md(확정 DEC-095, 2026-12-12). 값: `config/rules.json` team · 글: `data/concepts.json`(모두 가안). 상태: `GameState.team`(선택 칸 — 저장 판 6 그대로). 자동으로 열리는 건 창업 판만, 빠른 시작 판은 개발자 도구로.
| 항목 | 내용 |
|---|---|
| 날짜 | 데뷔 평가 통과 → **1일 아침 역할 회의**. 그다음 아침의 단톡 그룹명 투표는 **DEC-368로 뺌(2026-12-25).** |
| 역할 회의 | 데뷔 평가를 통과한 다음 아침(`game.ts teamMorning` → `roleMeetingDue` → `openRoleMeeting`). 매니저 혼자: 리더 1 · 센터 1 · 보컬/댄스/랩 축마다 메인 1 · 리드 0~2 · 나머지 서브(`checkDraft` · `setRoles`). 힌트 = `roleHints`: 축마다 그 축 실력이 가장 높은 멤버, 센터 = 매혹 + 장악, 리더 = 근성 + 콤비 — 이름만, 숫자 없음 |
| 리더 | 짐: `incidents.ts openOne` → `leaderOnIncident`: 묶음 「대표 지시」 사건이 열리면 리더 멘탈 −2(기복 배율) + 리더 개인 톡 한 줄. 이득: `incidents.ts settle` → `teamOnResolve`: 팀 갈등 사건(rules `team.leaderConflict.ids` = 단톡이 조용하다 · 파트 분배 신경전)을 매니저가 직접 풀어 크랙이 줄면, 리더가 당사자가 아닐 때 크랙 감소 × (1 + 0.2 × k). k(0~1, 숨김) = 0.5 + (리더 ↔ 당사자 콤비 평균 − 크랙 평균) ÷ 60 → 관계가 차가운 리더는 도움 없음. 보이는 건 결과 카드 한 줄(「리더 OO가 먼저 둘 사이에서 말을 꺼내 줬다.」, `IncidentResult.note`) — 숫자 없음. 시한이 지나 멤버가 알아서 처리하면 없음. 리더 바꾸기는 없음 |
| 센터 | `activity.ts centerOf`가 정한 센터를 씀 → 대중 인지 보너스(`fans.centerBonus`) · 세 겹 「센터」 팬덤 이미지. 질투 씨앗 `centerSeed`: 센터보다 매혹 + 장악이 높은 멤버와 크랙 +3(없으면 고집이 가장 센 멤버와 +1.5) |
| 메인 파트 | `stageCore`: 무대 판정의 본업 점수 = 축마다 파트 가중 평균(메인 2 · 리드 1.4 · 서브 1). 역할이 없으면 예전 계산 그대로(`st.team`이 없을 때 같은 식) |
| 라이브 실수 | 메인의 짐(`team.ts liveMissMember` · 사건 `live_mistake_vocal` · `_dance` · `_rap`, 현장 · 급한 창). 열리는 조건: 역할을 정함 · 활동기(live) · 그 축 메인의 숨은 실력이 나머지 멤버 평균보다 `team.liveMiss.gap`(8) 이상 낮음 → 사건 검사마다 확률 p(0.02). 셋 중 하나가 열리면 그룹 전체 28일 쉼(+ 멤버마다 쿨다운 28일). 조건이 안 맞으면 난수를 쓰지 않음(옛 시드 · 밸런스 시뮬 그대로). 선택지: 감싸 준다(멘탈 + · 라포 + · 여론 조금 −) · 연습을 늘리자고 한다(그 축 성장 + · 체력 − · 멘탈 −) · 파트를 바꾸자고 말한다(그 축 메인을 가장 잘하는 다른 멤버와 맞바꿈, 의욕 값은 「파트 다시 나누기」와 같음 · 결과 카드 한 줄). 시한이 지나면 근성 높으면 연습, 낮으면 감싸기 쪽. 답하면 BUZZ 「실수」 글(`feed.ts INCIDENT_SIGNAL` → botch). 시뮬(tests/team.test.ts, 활동기 4주 × 3번 · 하루 검사 3번): 세 축 모두 안 맞는 팀 1년 3번, 맞는 팀 0번 [계산 · 시뮬, 가안] |
| 서브 | `concept.ts teamNight`(`day.ts endDay`, 활동 밤 다음): 활동 중, 모든 축 서브 · 리더/센터 아님 · 의욕 < 40이면 밤마다 8%로 「분량」 서운함 톡(개인 방, 순환마다 한 번) · 의욕 −1. 시드 난수(게임 난수 안 씀) |
| 콘셉트 회의 | 컴백 준비(하루 모드 · `activity.phase` prep)가 시작되는 아침(`conceptDue`, 주간 모드가 끝나는 `weekNext`에서도 봄). 단계 `center → concept → title → done`, 상태 `team.meeting` |
| ① 센터 | 곡마다 다시 고름(`pickCenter`). 바뀌면 새 센터 의욕 +2 · 멘탈 −2(압박) · 질투 씨앗, 내려온 센터 의욕 −3. 「파트 다시 나누기」(선택): 등급이 오른 멤버 의욕 +3 · 멘탈 −2, 내린 멤버 의욕 −4(근성 배율) |
| ② 카드 | 풀 5장(`data/concepts.json`)에서 시드로 3장. 대표 카드 = 숨은 대표 성향별 선호(`ceo`)가 가장 높은 것(대표가 말로 밝힘). 멤버마다 하고 싶은 카드 = 시드 취향 + 자기 실력 축 0.6(하고 싶은 것 ≠ 맞는 것). 단톡(`ChatThread` tpl `concept-meeting`)에 대표 · 프로듀서 · 멤버 말풍선 |
| 고르기 | `decideConcept`: 한 장 밀기 · 멤버 뜻 전하기(멤버 다수 카드, 신임 −2 · 전원 라포 +2) · 대표에 맡기기(신임 +1). **대표가 늘 최종**: 대표 카드와 다르면 대표가 `accept[성향][방식] + (신임 − 50) × 0.004` 확률로만 받아 줌. 대표와 다른 카드를 밀면 신임 −1, 그 카드를 원한 멤버 라포 +1 |
| ③ 타이틀곡 | `pickTitle`: 대중형 · 실력형 · 팬형(`team.title` 배율). 숨은 맞음 `conceptFit`(0~1) = 0.6 × 실력(콘셉트 축 평균 − 전체 실력 평균, ÷30, 0.5 중심) + 0.25 × 분위기(콤비 − 크랙 · 의욕) + 0.15 × 최근 7일 BUZZ 신호 중 콘셉트 `buzz` 종류 비율. 앨범 완성도 × (0.85 ~ 1.15) 바로 · 그 뒤 앨범이 쌓일 때마다도 같은 배율. 원한 멤버 의욕 +3, 맞음 낮으면 전원 체력 −4(+ 콘셉트 `stamina`) |
| 보이는 것 | 프로듀서 한 줄(맞음 낮음 · 보통 · 높음) · 티저 PULSE 공식 글(`feed.ts feedTeaser`, 좋아요 × 0.7~1.3, 연달아면 × 0.8) + BUZZ 한 글 · 결산 「이번 콘셉트 평」(`CycleRecord.concept`, `conceptReview`) |
| 활동 배율 | `conceptEffect`(`activity.ts noteAct`): 앨범 쌓임 × 맞음 배율 × 타이틀 · 대중 인지 × 콘셉트 pub × 타이틀 × (같은 콘셉트 연달아면 0.8) · 코어팬 × 콘셉트 core × 타이틀. 안 정했으면 모두 1(예전 결과 그대로) |
| 화면 | `src/ui/Team.tsx` `RoleMeeting` · `ConceptMeeting`(App 모달 줄: 첫 주 보고 → 역할 회의 → 콘셉트 회의 → 회사 제안. 그룹명 투표는 DEC-368로 뺌(2026-12-25)). 글은 `roleMeetingView` · `conceptMeetingView`만(숫자 · 숨김 값 이름 없음, `tests/team.test.ts`). 라이브 실수 글 · 리더 도움 한 줄 · 파트 바꿈 한 줄도 같은 누출 검사. 프로필 카드 「팀 역할」 = `roleWords` |
| 개발용 | DEV 서랍 「역할 회의 시험」 · 「콘셉트 회의 시험」(`devConceptMeeting`: 지금 컴백으로 다시 엶) · 「라이브 실수 시험」(멤버1 보컬 실수 창, `tools/layout-check.mjs`도 이 창을 잼), 숨김 줄(콘셉트 맞음) |
- 하지 않음(사용자 고르기): 콘셉트가 열리는 길(사연 · 1위 · 논란으로 새 카드) · 「보여 줄 얼굴」 · 리더 바꾸기 · 매니저가 대표를 이기기.

## 24. 떠난 멤버 근황 — `src/core/alumni.ts` · `alumni-night.ts` · `alumni-chat.ts` (DEC-098)
기준: 08-spec/systems/con-05-next-gen.md §3(DEC-098은 「떠난 멤버 근황」만 확정). 값: `config/rules.json` alumni · 글: `data/alumni.json`(모두 가안). 상태: `GameState.alumni`(선택 칸 — 저장 판 6 그대로, 옛 판은 처음 쓸 때 `otherCompany` · `life.left`에서 이름만으로 채움). 밤: `life-night.ts lifeNight` 끝에 `alumniNight`(공백기도 같은 하루 밤). 난수는 `alumni.seed` + id · 날짜(게임 난수 안 건드림).
| 항목 | 내용 |
|---|---|
| 기록 | 떠나는 순간 `noteAlumni(st, R, members, why, met)`: `exit.ts leave`(탈퇴, met = 남은 멤버) · `opening.ts confirmTeam`(셀렉에서 안 뽑음, met = 고른 5명) · `passCandidate`(보낸 후보) · `openingNight`(놓친 후보) · `finishDebut`(데뷔조에서 빠짐, met = 남는 멤버). 보낸 · 놓친 후보는 `track.others`(4)명까지만. 같은 id는 한 번만 |
| 숨은 갈 길 | `pathWeights`: base(솔로 1 · 배우 1 · 은퇴 0.8 · 라이벌 0.8) + 계수 × (값 − 50 위/아래). 솔로 = 본업 평균 · 매혹, 배우(예능) = 예능 · 매혹 · 말수, 은퇴 = 멘탈 · 의욕 바닥, 라이벌 = 고집 + (탈퇴면) 라포 낮음 · 가드 높음, 다른 회사로 간 연습생은 + `trainee`. 최소 `min`. 떠날 때 한 번 시드로 뽑고 값은 버림. `warm` = 떠날 때 라포 ≥ 60(숨김) |
| 소식 간격 | 첫 소식 = 떠난 날 + `firstNews`(30~60)일, 그다음 `every`(60~120)일마다. 하루 `perDayMax`(1)명, 밀린 사람은 다음 날 |
| 소식 한 번 | `alumniNews`: 소식 탭 기사 한 줄(id `alumni:사람:n`) + PULSE 팬 계정 글(`feed.ts feedAlumni`, 좋아요 × `pulse.likes`, 대표 댓글 3줄) + BUZZ 한 글. 글은 갈 길 · 단계(소식 수, 마지막 단계는 되풀이)마다. 은퇴는 「~라는 이야기가 들린다」처럼 기자 없이 |
| 라이벌과 이어짐 | 이미 있는 라이벌 명단(`feed.rival.members` · `activity.nova.members`)에 이름이 있으면 첫 소식 때 갈 길 = 라이벌(feed · activity와 같은 이야기). 그 그룹이 데뷔했으면 `group` = 그룹 이름 → 데뷔 소식, 그 뒤 최근 7일 음방 순위 카드 상위 3에 그 그룹이 있으면 순위 소식. 명단에 없는 라이벌 길 = 「노바 레이블 연습생」 소식 |
| LINK 톡 | 소식 날 `chance` 0.2(+ warm 0.2 · 은퇴 0.25)로 바깥 인물 톡 한 통(방 `alumni:id`, `chat.ts roomName`이 이름을 씀). 같은 사람 `minGap` 90일 · 전체 `globalGap` 28일, 함께 지낸 멤버가 남아 있고 채팅이 열려 있을 때만. 다음 날 11:30 도착. 틀은 `alumni-chat.ts alumniTpl`(`chat.ts tplOf`가 tpl `alumni:`를 넘김) — 답 셋: 그리움(함께 지낸 멤버 멘탈 +2) · 자극(의욕 +3 · 멘탈 −1) · 읽기만(효과 없음). 효과 크기는 만들 때 rules에서 `thread.vars._eff`로. 답은 `replyChat` 그대로, 안 답하면 읽씹(바깥 인물이라 벌 없음) |
| 목표 장부 | 월말 노트북 「목표 장부」 탭 아래 「거쳐 간 사람」(`alumniView` → `MonthBook.tsx Alumni`): 이름 · DAY n · 어떻게(탈퇴 · 셀렉에서 안 뽑음 · 보낸 후보 · 놓친 후보 · 데뷔조에서 빠짐) · 지금(첫 소식 뒤에만: 솔로 가수 · 배우 · 예능 · 연예계를 떠남 · 노바 레이블 연습생 / 노바 레이블 · 그룹). 소식 전엔 「아직 소식 없음」 |
| 숨김 | 화면 글은 `alumniView` · 기사 · PULSE · BUZZ · 톡 글만. 갈 길 id · warm · met · 숨김 값 이름이 없음을 `tests/alumni.test.ts`가 지킴 |
| 개발용 | DEV 서랍 「떠난 멤버 근황 시험」(`devAlumni`: 떠난 사람이 없으면 남은 24인에서 한 명 만들고, 첫 사람 소식 + 톡을 지금). 화면 검사 `tools/layout-check.mjs` 「떠난 멤버 톡」 · 「노트북 목표 장부(거쳐 간 사람)」 |
- 하지 않음(DEC-098 범위 밖): 재계약 시즌 · 2기 그룹 · 현장 매니저 · 파산 · 떠난 사람이 돕는 사건(피처링 · 예능 동반) · 떠난 사람이 셀렉 후보로 돌아오기. [확인 필요] 근황 소식이 그룹 여론 · 팬덤 숫자에 영향을 줄지(지금은 글만, 숫자 효과는 톡 답뿐).

## 25. 선택지 효과 한 줄 — `src/core/hint.ts` (DEC-099)
기준: DEC-099(확정 2026-12-12, 시안 D안 「한 줄 문장」). 글 조각: `data/hints.json`(자리글, DEC-100에 따라 Codex가 다시 씀 — 인계 [text-handoff/dec-099-hints.md](text-handoff/dec-099-hints.md)). 값: `config/rules.json` hint(가안). 엔진은 화면 · 난수를 쓰지 않음(같은 상태 → 같은 문장).
| 항목 | 내용 |
|---|---|
| 만드는 법 | `effectHint(st, effects, R, opts)`: 효과 키 · 부호 · 크기 띠(`hint.bands`, \|값\| < small = 「조금」, ≥ big = 「꽤」)로 조각을 고름. 앞 문장(멤버 · 쌍 · 팬 · 대표, 짐작 「~것 같다」)은 큰 것부터 `maxClauses`(2)개, 뒤 문장(나 · 돈, 사실 꼴)도 2개까지. 주어(이름 · 멤버들 · 대표 · 나)는 바뀔 때만. 기억 태그 · 모르는 키 · 효과 없음 → 빈 글(줄 안 그림) |
| 덧붙임 | 판정 → 성공 쪽만 + 앞에 「잘되면 」 · 매니저 기술 필요 → 「 · 필요: 협상」(이름만) · 먼저 보내기 연달아 → 「어제도 보내서 덜 …」 · 전화 걸기 → 「 · 밤에만」 |
| 숨김 규칙 | 숫자 · 숨김 값 이름(라포 · 가드 · 케미 · 콤비 · 크랙 · 충성 · 기질 · 화법 · 포텐) 없음. 관계는 느낌말(가까워진다 · 마음을 연다 · 벽이 생긴다), 실력은 축 느낌말(예능 감이 붙는다). 반응 차이(가드가 높으면 반쯤) · 기질 배율 같은 숨은 보정은 반영하지 않음 |
| 쓰는 곳 | `optionHint`(사건 · 공백기 사건: `App.tsx` 카드 · 메일 · 급한 창, `Chat.tsx` 방 안 사건) · `replyHint` · `callReplyHint`(채팅 답 · 단톡 끼어들기 · 통화 중) · `firstChoices` · `firstHint`(멤버 방 안 먼저 보내기) · `taskHint`(`DayHand.tsx` 손패 카드 · 방식 · 활동 고정 일정 방식, 성공 효과 × 방식 배율 + 늘 붙는 효과 + 기력) · `conceptHint`(`Team.tsx`) (그룹명 투표 힌트는 DEC-368로 뺌, 2026-12-25) · `leakHint`(`Life.tsx` 비밀 유지) · `shiftHint`(`Activity.tsx` 컴백 날짜, 예전 「신임 −n」 대신) |
| 화면 | `src/ui/Fx.tsx` → `<span class="fx">`(style.css: `--fs-xs` · `--t-muted` · 굵기 보통, 두 테마 같은 토큰). 손패 선택지에서 낮은 화면(≤760px)은 한 줄로 자름 |
| 먼저 보내기 자리 | 방 목록의 버튼 · 시트를 없앰 → 목록 위 흐린 줄 「먼저 보내기 · 오늘 남은 n번」. 멤버 방 안에서 답할 톡 · 사건이 없고 · 남은 횟수가 있고 · 방이 안 닫혔으면 종류 다섯이 선택지(효과 한 줄)로(`firstChoices`). 전화 걸기는 `callOpen`이고 오늘 안 걸었고 다른 통화가 없을 때만 누를 수 있음. 보내면 답 줄은 입력 중 연출 뒤 보임. 엔진 `sendFirst`는 그대로(연달아 반감은 `firstStreak`로 따로 뺌) |
| 시험 | `tests/hint.test.ts`: 예시 문장 · 덜 · 밤에만 · 빈 글 · 결정성, 훑기(모든 사건 · 공백기 사건 · 채팅 틀 답 · 통화 · 단톡 · 먼저 보내기 · 업무 방식에 숫자 · 숨김 이름 없음, 데이터의 효과 키 · 부호마다 조각 있음), 방 안 먼저 보내기 흐름(보이기 · 줄기 · 닫힘 · 다 씀 · 전화 막힘). 화면 검사 `tools/layout-check.mjs`: 채팅 방 안 먼저 보내기 · 보낸 뒤 · 사건 창(효과 한 줄), 모든 화면의 `.fx`에 숫자가 있으면 오류 |
- 하지 않음: 탈퇴 대화 답(맞는 답이 숨김이라 줄을 달면 정답이 드러남) · 회사 제안 · 정산서 바로잡기 · 운동대회 · 복면 섭외(효과가 사전 꼴이 아님) — 다음에 사전 꼴로 바꾸면 붙일 수 있음.

## 26. 결과를 후속 사건으로 — `src/core/followup.ts` (DEC-100 P0-3)
기준: 05-validation/codex-playtest-ux-code-improvements-2026-12-12.md (지움 — git 기록) P0-3 · codex-first-week-experience-2026-12-12.md (지움 — git 기록) §5(세 트랙 A 연습 · B 공개 활동 · C 합동 연습). 값: `config/rules.json` followup · 글: `data/followups.json`(모두 자리글 — Codex가 씀, 키 목록은 [text-handoff/p0-3-followups.md](text-handoff/p0-3-followups.md)). 상태: `GameState.followups`(선택 칸 — 저장 판 6 그대로) · `HandCard.follow`(선택 칸).
| 항목 | 내용 |
|---|---|
| 기록 | `day.ts advance`에서 판정 · 반영이 끝난 바로 뒤(`hooks.onTask` 전) `recordTask` 한 번 — 튜토리얼 해금과 상관없음. 기록 id `sourceEventId` = 업무 사건 id = `ResultCard.id`. 칸: day · members · task · approach · target · actualGrade · publicOutcomeTag(kinds id) · tier · causes(공개 원인) · eligibleChannel(internal 사내만 · link · public) · report · dm · reply · card · resolved · expiry. 보이는 변화(`ResultCard.changes`)와 공개 신호(`FeedSignal`)는 `followView`가 찾아 읽음(따로 저장 안 함). 최근 `keep`(60)건 |
| 무게 | rules `followup.kinds`(위에서 처음 맞는 줄): must 필수 대응(공개 활동 대실패) · option 선택 대응(공개 활동 실패 · 연습 실패 · 합동 연습 마찰) · obs 관찰(세 트랙의 성공) · 그 밖의 실패 = log 단순 기록. 성공은 트랙만 기록. 후속 카드로 한 업무는 원래 기록을 `resolved`로 하고 새 연쇄를 만들지 않음 |
| 공개 원인 | 보이는 값만: tired(체력 낮음) · shaken(멘탈 낮음) · behind(팀에서 본업 평균 최저) · first(이 업무 처음, `processed` 기록) · approach(기본보다 어려운 방식) · luck. 첫 태그에 맞는 답(`fit`)이면 답 효과 그대로, 아니면 절반(`fitScale`) — 탈퇴 대화 「맞는 답」 모양 |
| 사내 기록 | SNS(`feedOpen`) 전의 must · option만 소식 「메일」 한 통(id `fu:사건:report`). 열린 뒤엔 기존 `feedOnTask` 신호가 공개 쪽 — 열기 전 일을 팬 글 · BUZZ로 소급하지 않음 |
| LINK 톡 | 정식 LINK(`chatOpen`, DAY 4)부터 `chat.ts drawChat` 안 `followDraw`: 그날 몫 · 답할 것 · 한 사람 상한이 남을 때만, 센 만큼 그 뽑기 몫에서 뺌. 첫 7일(`dm.priorityDays`): must 하루 1 + 선택 대응(없으면 관찰, 아침 뽑기엔 관찰 안 씀) 하루 1. 그 뒤엔 must만. LINK 전 결과는 `waitDays`(2)일 안이면 열린 뒤 보냄. 대화 id `fu:사건:dm`, 틀은 `followTpl`(`tplOf`가 tpl `fu:`를 넘김), 효과는 만들 때 `vars._eff`. 답은 `replyChat` 그대로(라포 · 단절 누적 · 기억 태그 재사용). 그 뽑기에서 받은 멤버의 칸 결과 톡(trig slot)은 빼서 겹치지 않음. 답 효과는 관계 · 상태 · 기억만(업무 보상 이중 지급 없음) |
| 대응 카드 | `hand.ts ensureHand`가 아침에 `followCards` → 손패 뽑기 몫(2장 · 첫날 3장) 안에서 먼저, 하루 `card.perDay`(1)장. must = 답이 없어도(none) 급한 일 카드(`mustDays` 1일): 답 없음 · 선 긋기 → 모니터링 정리, 감싸기 → 면담, 원인 같이 보기 → 대응 문안. option = 그 답일 때만 키우기 카드(`optionDays` 2일): 연습 실패 「재연습 약속」 → 같은 업무 · 방식, 합동 연습 마찰 「둘이 같이 보기」 → 갈등 중재(그 쌍 숙소_마찰 미해결이 남아 있고 같은 쌍 중재 카드가 없을 때만). 답은 아침에 `reply`로 굳힘 |
| 미처리 알림 | `followPending`: 답 안 한 후속 톡(필수 먼저). 오늘 장면 밤 「하루 마치기」 위 링크(채팅으로) — 강제 아님 |
| 중복 없음 | 기록 · 메일 · 톡 · 카드가 채널마다 한 번(id · 칸이 차면 다시 안 함). 저장 · 불러오기 · 빨리 감기(`advance` 한 길) · 탭 이동 · 해금에도 같음 — `tests/followup.test.ts` |
| 순서 | `game.ts onTask`: 결과 카드 → SNS 신호 → 칸 끝 채팅 뽑기(결과가 다 정해진 뒤) |
| 개발용 | DEV 서랍 「후속 톡 시험」(`devFollow`: 첫 멤버 팬 소통 방송을 대실패로 기록 + 톡). 화면 검사 「후속 톡」 |
- 하지 않음 · [확인 필요]: 합동 연습 성공을 두 멤버 단톡으로(지금은 한 멤버 톡, `{상대}` 칸) · 결과 카드에 후속 상태 표시(오늘 화면 작업과 겹쳐 미룸) · 첫 7일 뒤 선택 대응 톡(지금은 필수만, 칸 결과 톡 `sl_bad_*`가 맡음).

## 27. 오늘 한 화면 · 미리 보기 · 관찰 · 밤 요약 — `src/core/today.ts` · `tasks.ts previewTask` (DEC-100 P0-2 · P0-4)
기준: 05-validation/codex-playtest-ux-code-improvements-2026-12-12.md (지움 — git 기록) P0-2 · P0-4, codex-first-week-experience-2026-12-12.md (지움 — git 기록) §3 · §4 · §6. 값: rules `hand.view`(가안). 글: `data/today.json`(자리글, Codex 인계 `docs/text-handoff/p0-2-4-today.md`).
| 항목 | 내용 |
|---|---|
| 미리 보기 | `previewTask(st, order, R)` 순수 함수(난수 · 상태 변경 없음). 가능성 = `chance(st, checkSpec(def, appr, members))` — `resolveTask`의 `rollCheck`와 같은 식이라 같은 상태면 `roll.target`과 같음. 활동 무대는 `hand.ts previewOrder`가 `stageChance`로 바꿈(`resolveOrder`와 같음, 방식 배율 안 씀). 돌려주는 칸은 `PREVIEW_FIELDS`뿐: 가능성 · 매니저 기술 단계 × perLevel · 기력 · 시간 · 자라는 축 · 효과 폭(체력 · 멘탈 · 의욕 · 기력 · 잔고 · 신임 · 인기 · 팬덤 · 여론, 대성공~대실패 네 결과의 최소~최대, 잔고 +는 workIncome 배율) · bond(관계에 닿는지 참/거짓) · risk(데뷔 뒤 덤). 멘탈 · 의욕은 기질이 크기를 바꾸므로 exact=false → 화면은 방향(↑↓)만. 자질 · 관계 몫 · 포텐 기준 성장량은 안 보냄 |
| 칸 모드 시간 | 칸에 걸면 시간 = 칸 시간(`startHandDay`가 `q.minutes`로 고정). `previewOrder(…, slot)`은 칸 시간을 돌려줌 → 방식의 「+30분」은 칸 모드에서 보이지 않음(보통 모드 `previewTask`는 업무 시간 그대로). 시험으로 지킴 |
| 칸 계획 | `slotPlans(st, R)`: 칸마다 kind(empty · card · practice · rest · fixed) · 잠김 · 실제로 걸 주문(`slotOrder`, 빈 칸 = 연습 맡기기) · 미리 보기 · 충돌(sameMember, shift = 같은 기술 경험 · 같은 멤버와 사이가 바뀔 수 있음 → 「오후 가능성은 오전 결과에 따라 달라질 수 있다」) |
| 아침 | `todayGoal`(평가 이름 · 남은 날 · 창업 판이면 공개 본업 평균(전원, 데뷔 평가는 상위 5명) / 기준(연장 완화 포함)) · `todayRisks`(urgentNeeds 중 보이는 지표 + 매니저 기력 · 잔고, 최대 `view.risks`) · `memberChips`(상태 띠 `band3` — 수첩과 같음) · `memberSkills`(실력 7축 + `recentGain`) |
| 진행 중 | `runView`: 칸 줄(끝남 = 결과 등급 · 지금 · 다음) · 업무 · 영역 · 멤버 · 관찰 줄(`run.obs.<영역>` · 루틴 · 강한 연출, 해시 = 날 · 주문 uid · 진행 3단 → 난수 없음, 같은 상태면 같은 줄). `runStrong`: 평가일 · 급한 일 카드 · 열린 급한 사건 · 이 판 첫 업무 · 처음 하는 `view.strongFirst` 업무 · 처음 하는 활동 무대. 강한 연출은 결과 카드 주사위를 길게(`ResultCard.strong`)만 — 시계 속도(DEC-073)는 그대로 |
| 결과 | `ResultCard.slot` · `strong`(선택 칸, 판 번호 그대로). `Change.from` = 멤버 실력의 이전 값(`report.ts` snapshot skill 표시). `rankChanges`: 실력 → 상태 → 그룹 · 회사 → 매니저, 위 `view.topChanges`개 + 나머지 펼침. `recentGain`: 같은 변화 이름의 최근 `view.gainDays`일 합(결과 카드에서, 숨김 값 없음). 주사위 글 순서 기준 → 굴림 → 단계 |
| 밤 | `nightView`: 칸 결과 줄(위 2개 변화) · 한 줄(대실패 → `night.note.botch`, 관계 한줄평이 바뀌었으면 그 줄, 대성공 → `night.note.great`) · `tomorrowGoal`(체력 낮은 멤버 → 평가 임박 → 급한 일 → 가장 낮은 본업). 아침 브리핑 `yesterdayLine`(칸 결과가 없으면 예전 「업무 n건」) |
| 같은 결과 | 화면은 엔진이 이미 낸 결과만 그림. 연출 건너뛰기 · 탭 바꾸기 · 움직임 줄이기와 상관없이 같음. 시계를 잘게(7분씩) 돌리든 한 번에 끝내든 난수 · 로그 · 실력이 같음(`tests/today.test.ts`) |
| 화면 | `DayHand.tsx` `TodayHead` · `FaceStrip` · `MemberPeek` · `SlotRows` · `Prev` · `RunPanel` · `NightPanel`. 선택지 몸통 = 이름표 · 이름 · 이유 · 미리 보기 · 숨은 영향 한 줄(`appr.<업무>.<방식>`) 차례 — 아래에 힌트 줄을 더 붙일 수 있음. 상태줄은 넓은 화면에서 평가 이름도 |
| 시험 | `tests/today.test.ts`: 미리 보기 = 실행 기준(전 업무 · 방식, 게임 층 칸) · 해금 전 기본 방식 · 칸 시간 · 50번 불러도 난수 · 저장 그대로 · allowlist · 합동 연습 순서/알아서 · 팬 방송 방식 차이 · 목표 · 위험 · 진행 · 밤 · 「어제」 줄 · 실력 from · 시계 단위 |
- 데이터 확인(지어내지 않음): 합동 연습 「파트 순서를 정해 준다」(+5) · 「둘이 알아서」(−5)는 보이는 보상 · 비용(댄스 성장 · 체력 · 기력 · 시간)이 같고, 차이는 가능성 10%p와 숨은 몫(m.guard +0.5 / pair.combi +0.5)뿐. 화면은 가능성 + 「관계 영향」 + `appr` 한 줄(Codex)만 보임. 보이는 보상 차이를 새로 넣을지는 제안(가안 결정 필요).

## 28. 소식 W04 — `src/core/feed.ts` 읽기 도우미 · `src/ui/Feed.tsx` (codex-ui-wireframes §W04)
기준: 05-validation/codex-ui-wireframes-2026-12-12.md (지움 — git 기록) 공통 화면 계약 · W04. 탭 넷(메일 · 기사 · PULSE · BUZZ)과 잠금 정책(PULSE · BUZZ는 `feedOpen` 전엔 안 보임)은 그대로. 새 문장 없음(DEC-100) — 짧은 이름표만, 글이 필요하면 `docs/text-handoff/w04-feed.md`.
| 항목 | 내용 |
|---|---|
| 안 읽은 수 | 메일 · 기사 = 받은 편지함 `read: false`(채널별). PULSE = 답할 일(`openTasks`) + 팬 계정 변화(`badge`) + 새 글(`feedUnread().posts`: 올라온 뒤 칸을 연 적 없는 글, 공식 글 · 예약 제외). BUZZ = 새 글(`feedUnread().buzz`, 같은 제목은 하나). 기준은 `FeedState.seen {pulse, buzz}`(절대 게임 분, 옵션 칸 — 옛 저장도 읽힘), 칸을 열고 있는 동안 `act.feed.tab`(`seenTab`)이 갱신(플레이 기록 안 남김). 내비 소식 숫자 = 메일 · 기사 + `feedBadge`(= PULSE + BUZZ) |
| 메일 · 기사 | `mailMeta(st, msg)`: `record`(= `fu:사건:report` 사내 기록) · `src`(그 후속 기록 sourceEventId가 있을 때만: 업무 이름 + 날) · `answer`(선택지 있는 연락만: need 답 필요 / done 답함 / expired 시한 지남) · `deadline`(답 필요일 때 절대 분). 편지함은 답할 일이 먼저, 그다음 새 것부터. 기사 줄은 제목 · 날짜 · 본문이 한 줄 글 하나뿐(본문 따로 없음) — 관련 대응 선택지는 `incident`가 붙은 실제 사건에만 |
| PULSE | 글 · 좋아요 · 댓글은 엔진이 만든 값(`pulseView`가 상태에서만 계산, 난수 · 시계 없음 — `tests/w04-feed.test.ts`가 반복 호출 · 저장 불러오기 뒤 같음을 검사). 글 밑 한 줄: 신호에 걸린 멤버 이름 + 실제 근원 |
| BUZZ | 실시간 = `trendsView`(최근 하루 신호의 키워드만 · 멤버 이름으로 메우지 않음 · 키워드에 걸린 멤버는 이름표로만) · 핫게 = 제목 · 말머리 · 추천 + 멤버 · 근원 한 줄. 멤버별 인기 순위 없음 |
| 실제 근원 | `FeedSignal.src { kind: task · incident, id, label }`(옵션): 업무 결과면 `feedOnTask`가 결과 id(= 후속 기록 `sourceEventId`), 사건이면 `feedOnIncident`가 사건 uid. 근원이 없는 글(공식 글 · 검수 · 악플 · 팬 생일 …)은 연결 안 함 |
| 소셜 전 | `feedOpen` 전 일은 `recordTask` 사내 기록 메일(`record` 이름표)로만 남고 PULSE · BUZZ 글은 만들지 않음(소급 없음) |

## 29. 수첩 · 나 개편 — `src/ui/Notebook.tsx` · `Me.tsx` · `notebook-view.ts` (W05 · W06, DEC-102)
| 항목 | 내용 |
|---|---|
| 구조 | 화면 층만 바뀜(엔진 변경 없음). 값은 `notebook-view.ts`의 순수 함수(상태를 안 바꿈)가 만들고, `Notebook.tsx` · `Me.tsx`는 그리기만. `App.tsx`는 `aside` 안에 `<MePane>` · `<Notebook>` 둘만 둠. 새 글 자리는 `data/notebook-ui.json`(`nbText(그룹, 키)`, 모두 자리글 · `_todo: codex`, 인계 `docs/text-handoff/w05-w06-notebook-me.md`) |
| 한 화면 | 안쪽 탭줄은 고정, 본문(`.nb-body`)만 안에서 스크롤. 터치 칸 44px · 가로 화면 568×320~1363×800 · 토큰만(`notebook.css`) |
| 수첩 · 멤버 | 카드 5장: 얼굴(`MemberFace`) · 이름 · 상태 말 셋 · 공개 실력 위 둘. 유형 배지(대표 · 보조 · 성장)는 이미 판정된 때만(`idol.profile.main`이 있을 때), 판정 전이면 배지 칸 자체가 없음. 카드를 누르면 같은 안쪽에서 상세: 프로필 사실 · 선물(`Profile.tsx ProfileBody`, 조건 그대로) · 알아낸 좋아함 · 실력 7개를 3묶음 · 활동 이력(연습 · 스스로 연습 · 활동 판정 횟수, 최근 후속 기록 4건) · 최근 성장(`opening.baseline` → 지금, 기준이 없으면 「기록 없음」) |
| 수첩 · 관계 | 묶음 [매니저][멤버 조합][회사]. 멤버 조합은 폭 640 이상이면 5×5 위 삼각 표(10칸), 좁으면 10쌍 줄(같은 데이터). 칸에는 이미 분류된 이름만(`rel.high`가 있을 때 `pairType` · `mgrType`, 회사는 `loyalStep`)과 꼬리표(앙숙 · 나홀로 라이벌은 보내는 쪽 → 받는 쪽, 경계심 · 정서적 의지는 멤버 → 매니저). 분류 전이면 「—」(만들어 내지 않음). 칸을 누르면 실제 한줄평(`pickOneLiner`, 저장 안 함) + 있었던 일(기억 `memories`, 한글 태그만 · 미해결 / 해결 / 남음) |
| 수첩 · 기록 | `s.results`(최근 30) + 기억(미해결 · 해결). 후속 기록(`followups`, `sourceEventId` = 결과 카드 id)이 필요한 일(must · option)만 미해결 / 해결 표시: 답 · 대응 카드를 마쳤으면 해결, 답 안 한 톡 · 카드 대기이거나 기한(`expiry`) 안이면 미해결. 원인은 지어내지 않음(결과 카드의 변화 · 관계 한 줄만). 아래에 「들은 것」 · 「팬 계정 메모」 그대로 |
| 나 · 현황 | 역량 5분야(이름은 `manager.ts COMPETENCES` 한 곳에서 읽음 — DEC-102 이름 바꿈이 그대로 따라옴) · 분야를 누르면 기술 셋: 단계 · 경험 / 다음 문턱 · 다음에 열리는 방식(`tasks.json`의 `need`에서 그 기술의 다음 단계 첫 방식) · 목표 장부(`goalMet`로 읽기만, `s.goals` 안 바꿈) · 돈(잔고 · 이달 손익 · 정산 흑자 수 = `blackPair`) · 「회사 자세히」 |
| 나 · 회사 · 설정 | 회사: 그룹 지표 · 체크포인트 결과 · `CompanyBook`(월별 손익 · 체급까지 남은 것) · `CompanyPanel`(고정비 · 빌린 돈 · 돈 구하기). 설정: `ThemeSwitch` · `SaveBox`(파일 · 글 내보내기 · 불러오기) · `PlayLogBox` — 저장 기능은 하나도 안 뺌. 자동 저장은 늘 켜짐(끄는 칸 없음) |
| 시험 | `tests/notebook-view.test.ts`: 카드 · 10쌍 · 분류 전 이름 없음 · 방향 꼬리표 · 기억 · 기록 상태 · 분야 이름 출처 · 목표 읽기만 · 숨김 낱말 · 키 · 긴 소수 값 누출 없음 · 자리글 규칙 |


## 30. 업무 카드 개편 — 직접 일정 잡기 · 조건 카드 (DEC-101)
기준: 05-validation/codex-card-system-manager-renaming-handoff-2026-12-12.md (지움 — git 기록) §1~§4(카드 부분). DEC-078의 고정 메뉴(연습 맡기기 · 쉬게 하기)를 대체. 엔진 `src/core/hand.ts`, 값 `config/rules.json hand.programs · hand.when`(가안), 글 · 표 `data/hand.json`(글 인계 `docs/text-handoff/dec-101-cards.md`), 시험 `tests/cards.test.ts`.
| 항목 | 내용 |
|---|---|
| 칸 | 오전 · 오후 두 칸 그대로. 칸마다 손패 카드 하나 또는 「직접 일정 잡기」의 기본 프로그램 하나. 안 고른 칸 = 연습 맡기기(그대로). 활동기 고정 일정(잠금) · 첫 주 해금 차례(`featureOpen`)는 그대로 |
| 직접 일정 잡기 | 목록 맨 아래 한 줄. 누르면 이 시기의 기본 프로그램 5개(`programsFor`). 시기 = `programPeriod`: 데뷔 전 `debutPrep` · 데뷔 뒤 활동기 `activity` · 공백기(`mode=offseason` 또는 활동 순환 gap) `offseason`. 늘 고를 수 있음 — 멤버가 모자란 것만 못 고름(`ok=false`). 목록은 rules `hand.programs`(`{id, task, approach}`), 코드에 박지 않음 |
| 시기별 목록(가안) | 데뷔 준비 = 연습 맡기기 · 개인 연습(보컬 위주) · 식사 자리 · 면담 · 쉬게 하기 / 활동기 = 연습 맡기기 · 예능 · 무대 연습(카메라) · 식사 자리 · 면담 · 쉬게 하기 / 공백기 = 연습 맡기기 · 합동 연습 · 식사 자리 · 면담 · 쉬게 하기 |
| 칸에 넣기 | `placeProgram(st, slot, id, members, R)`(`act.hand.program`). 연습 · 쉬게 하기는 예전 칸 모양(`{type:'practice'}` · `{type:'rest'}`)으로 둠 → 쉬게 하기 세 방식 · 시험 · 옛 저장 그대로. 나머지는 새 칸 모양 `{type:'program', id, task, approach, members}`(선택 칸이 아니라 칸의 새 종류, 옛 저장에는 안 나옴). 대상 수(`arity`)와 멤버 수가 맞아야 함. 방식은 첫 주 방식 해금 뒤에 고름(`setApproach`), 그 전엔 프로그램의 기본 방식 |
| 손패 | 조건이 맞을 때만. 제안 = 키우기(유형 문턱 앞 · 포텐까지 많이 남은 축 · 짝 연습 · 약한 축은 **멤버 평균보다 `when.weakBehind` 이상 뒤처질 때만**, 늘 한 장이던 것을 조건으로) + 기회(`hand.json chance[].when`: `debuted` = 데뷔한 뒤. 지금은 출연 제안만) / 급한 일(사건 문턱, 시한 · 미루면 사건) / 후속(`followCards`, P0-3). 출처는 저장하지 않고 계산(`originOf`: follow 필드 → 후속, kind urgent → 급한 일, 나머지 → 제안). 한도 최대 5 · 하루 2 · 첫날 3 · 다시 뽑기 규칙 · 시한 · 만료는 그대로. 조건이 안 맞으면 덜 받음(빈 손패 가능 — 직접 일정 잡기로 하루가 늘 찬다) |
| 카드 종류 6 | 트레이닝 · 프로듀싱 · 스케줄 · 케어 · 교류 · 매니지먼트. `hand.json kindOf`가 업무 id마다 하나(업무 18 · 고정 4 · 활동 17 모두). 분류 라벨일 뿐 능력치 · 재화 아님. `catOf(task)`로 찾고 카드에 저장하지 않음. 표에 없는 업무는 매니지먼트로 두고 시험이 빈 곳을 막음 |
| 카드 겉 | 종류 · 출처(급한 일 / 제안 / 후속) · 마감(`cardLeft`) / 상황 제목(`cardTitle` = `HandCard.title`, 없으면 업무 이름) / 대상 / 왜 지금(이유) / 공개 확률(P0-2 미리 보기 `prev`와 같은 값) / DEC-099 효과 한 줄(`fx`). 제목 · 이유에 숫자 · 숨김 값 이름 없음(글 전체 검사) |
| 저장 | `SAVE_VERSION` 6 그대로. 새 상태는 선택 칸뿐: `HandCard.title?`(옛 카드는 업무 이름으로 보임) · 칸 종류 `program`. 옛 손패 카드 · 옛 칸 모양 모두 그대로 불러와 놀 수 있음(시험) |
| 화면 | `DayHand.tsx`: 칸을 고르는 목록 = 손패 카드(겉 위 형식) + 「직접 일정 잡기」 한 줄 + 다시 뽑기. 한 줄을 누르면 기본 프로그램 목록(종류 이름표 · 설명 · 미리 보기 · 효과 한 줄) → 대상이 있으면 멤버 고르기 → (방식 해금 뒤) 방식. 레이아웃 검사 장면: 카드 겉 · 직접 일정 잡기 목록 · 다음 단계 |
| 숨김 값 | 대상 · 이유 · 제목 · 목록 어디에도 관계 숫자 · 기질 · 화법 · 포텐 · 실력 원숫자를 안 냄 |
- 밸런스: 균형 시험(`money-balance` 등)은 30시드 문턱이 얇아 카드 풀을 바꾸면 값이 출렁인다. 기회 카드 네 장(음방 대기실 · 섭외 미팅 · 출연 제안 · 팬 방송)을 모두 데뷔 뒤로 묶으면 연습 위주 대출 · 일정 근거 톡 시험이 깨졌고, 출연 제안만 묶으면 섞기 「첫 1위 · 연말 상」 문턱 하나(다른 담당이 손질 중)만 남았다. 나머지 기회 카드의 조건은 균형 손질 뒤에 다시 묶을 후보.

## 31. 첫 7일 대화형 튜토리얼 (DEC-100 · Codex 대본)
Codex `05-validation/codex-first-week-dialogue-tutorial-handoff-2026-12-12.md` (지움 — git 기록)의 DAY 1~7 대화를 말풍선으로 보여 주고, 끝 버튼으로 기존 화면을 연다. 글은 Codex 확정문 그대로(`data/firstweek.json`, 화자는 역할명만).
| 파일 | 일 |
|---|---|
| `data/firstweek.json` | 장면 `day1-intake` … `day7-report`(`id · day · variants`). 분기 = `phase`(day1 intake/confirmed · day7 open/close) · `when`(조건 이름, `!`로 부정) · `lines[{who,text,when?}]` · `actions[{label,go,when?}]` |
| `src/core/firstweek.ts` | 순수 함수: `fwPick`(장면·분기) · `fwResolve`(버튼 목적지) · `fwConds` · `fwMark`. 난수 · 효과 · DOM 없음 |
| `src/ui/FirstWeek.tsx` · `firstweek.css` | 말풍선을 `다음`으로 한 줄씩 → 끝에서 버튼(`.choices .choice`, 44px 이상) · `대화 건너뛰기` |
- 표시 DAY n = 내부 day n−1. **날이 정확히 맞을 때만** 뜬다 → 빨리 감기 · 이어하기로 지난 날을 건너뛰어도 지난 장면이 연달아 뜨지 않는다. 하루 한 장면(DAY 1 · 7만 단계 둘).
- 안 뜨는 때: `skipTips` · 창업 판 아님 · 연습생기 끝 · 급한 사건 · 전화 · 오늘 손패를 받기 전(분기를 못 고름) · 아침 계획 단계가 아님. DAY 7 앞 대화는 보고서 창보다 먼저(같은 창), 보고서를 닫으면 마무리 한 줄.
- 분기 조건(기존 상태만 읽음): DAY 2 `shoot` = 오늘 칸에 안 놓은 `field_shoot` 카드(기한 안) · DAY 3 `joint` = 안 놓은 `train_joint` 카드 + 방식 해금 + 열린 방식 · DAY 4 `reroll` = `featureOpen reroll` + `rerollsLeft>0` + 급하지 않은 카드(줄 하나만 붙임) · DAY 5 `chat`(`chatOpen`) · `feed`(`feedOpen`) · DAY 6 `vacancy` = `castStage` + 정원 미달, 아니면 `deadline` = 안 놓은 기회 카드의 기한이 오늘 · 내일.
- 버튼 이동(`go`): `close · today · offer · approach · chat · group · news · casting · report`. 누를 때 `fwResolve`가 조건을 다시 보고 막혔으면 그 탭의 기본 목록(오늘 · 채팅 방 목록 · 소식)으로. DAY 4 `chat`은 답을 기다리는 방(`waitingRoom`), 없으면 방 목록. 숫자는 실제로 있을 때만(`waitingCount` · `feedBadge`). 이동만 하고 슬롯 · 기력 · 제안을 쓰지 않는다.
- 저장: `OpeningState.fw?: { seen: string[] }`(선택 칸, `SAVE_VERSION` 6 그대로). 키 = 장면 id(단계가 있으면 `id.단계`). 마지막 버튼 · 건너뛰기에서만 저장 → 대화 도중 저장 · 불러오기는 처음부터. 옛 저장(`fw` 없음)은 기본 분기. `act.fw.seen`.
- 겹친 옛 안내: DAY 5 단톡 열림 안내(`unlockLines.social` · `scenes.unlock.social`)와 「내일은 첫 주 보고」(`scenes.reportEve`)는 대화가 켜진 판에서 뺀다(`openingScene(.., tutorial)` · `guideToday`). 셀렉 소개의 대표 인용 한 줄은 DAY 1 대화로 합침. 7일째 대표 반응 아홉 칸(성향 3 × 긍정·보통·부정)은 **키 그대로 글만** Codex 문장으로 교체(성향 이름 · 숨김 값은 화면에 안 나옴).
- 미연결(열린 질문): DAY 4 후속 톡 후보는 `followups.json`의 `practice_fail`이 멤버 답말 · 말투 4변형 · 효과 분기가 아직 자리글이라 싣지 않음. DAY 3 방식 화면 바로 열기(`DayHand` 안쪽 상태)와 소식 첫 열람 도움말(PULSE · BUZZ)도 후속.
- 시험: `tests/firstweek.test.ts` · 화면 검사 `tools/layout-check.mjs`(DAY 1 · 1 확정 뒤 · 2 · 4 · 7).

## 32. 아트 방향 B 「실버 수집 카드」 — `src/ui/tokens.css` · `silver.css` (DEC-107)
- 토큰(`tokens.css`, 다크 · 라이트 한 쌍): 다크 `--t-bg #0b0b0c` · 면 `#141517` / `#1d1e21` · 줄 `#2b2c30` · 글 `#ececee` · 흐린 글 `#9a9ca2`. 라이트는 종이 흰 바탕(`#f3f3f1` · 면 `#fff`) · 먹색 글. 강조는 따뜻한 한 가지(`--t-accent` 다크 `#e9e1c6` · 라이트 `#6b5a1e`) = 「답 필요 · 주의」. 좋음 · 나쁨 · 주의 색은 채도를 낮춰 유지. `--foil`(실버 포일 그라데이션)은 두 테마 같은 값, `--font-serif`(Noto Serif KR) · `--font-num`(JetBrains Mono 우선).
- `silver.css`는 `main.tsx`에서 맨 마지막에 불러와 덮음. 포일 틀 = 2px 투명 테두리 + 두 겹 배경(`padding-box` 면 + `border-box` `--foil`) → 감싸는 요소 없이 CSS만으로.
- 포일을 쓰는 곳(이 밖에는 쓰지 않음): 오늘 얼굴 줄 `.face` · 수첩 멤버 카드 `.nb-mcard` · 수첩 상세 얼굴 `.nb-dname .dotface` · 고른 일정 칸 `.slot.on` · 주 선택지 `.choice.k-go` · 대성공 결과 카드 `.rcard.g-great` · 7축 막대 채움 · 1등 배지.
- 글꼴: 장면 글 · 인용 한 줄은 세리프, 숫자는 모노. 구역 이름표는 글자 간격.
- 픽셀 그림 크기(CSS px, `image-rendering: pixelated`, 그림 둘레 빈 패딩 0 · 칸을 `object-fit: cover`로 꽉 채움, 폭을 채우면 정수배가 아니어도 됨): 오늘 얼굴 줄 = 줄 폭을 같은 폭 열(grid, 멤버 수만큼 1fr, 간격 5px, 한 장 최대 160)로 나누고 그림은 칸 폭 100% 정사각 · 선발 목록 폭 64 × 줄 높이(그림이 줄 왼쪽 끝 · 위아래 끝까지) · 선발 칸 48 · 선발 상세/면접 96(키 760+ 폭 360+ 이면 192) · 첫날 팀 소개 폭 96 × 카드 높이(최소 96) · 수첩 카드 폭 96 × 카드 높이(최소 96, 카드 둥근 모서리에 맞게 잘림) · 수첩 상세 192 · 채팅 방 목록 폭 64 × 줄 높이(최소 64) · 전화 96(키 큰 폰 192) · 주간 · 월간 변화 줄 48 · 오늘 장면 안 변화 줄 32 · 일정 칸 전신 64 · 진행 중 전신 128(한두 명) / 64(셋 이상). 그림 없는 멤버의 점 얼굴(`DotFace`)은 같은 칸을 `--t-surface-2` 바탕에 가운데로 채움.
- 초상 확대(`silver.css`): 96px 원본 초상은 그림이 x 17~78 · y 2~94에만 있어(둘레 투명) 칸에 넣으면 빈 여백이 남음 → `object-view-box`로 그림 안쪽 창만 보여 얼굴이 칸을 채움. 변수 `--face-zoom`(기본 1.35) · `--face-y`(.1, 0=맨 위). 작은 칸(채팅 목록 · 말풍선 얼굴 40 · 선발 칸 · 변화 줄 · 선발 목록)은 1.5 · 상세(192 · 면접 · 전화)는 1.2 · 전신(일정 칸 · 진행 중)은 상반신 쪽 1.5. 점 얼굴(`DotFace`)은 확대 안 함. 24명 모두 눈 · 입이 잘리지 않음을 대조표로 확인(1.4 · .1). 채팅방 말풍선: 멤버는 왼쪽 둥근 얼굴 40(묶음 첫 말풍선만 얼굴 · 이름, 시간은 묶음 끝 옆), 내 말풍선은 `--t-accent` 면 + `--t-accent-ink`. 아래 탭 바 위 8 · 아래 12 + 안전 영역, 높이 약 70.
- 픽셀 아이콘 12종(`public/icons/*.svg`, 16×16, CSS mask라 `currentColor`): `<i class="pxi" data-i="이름" aria-hidden>` — 탭 24px(오늘 `tab-today` · 채팅 `tab-link` · 소식 `tab-news` · 수첩 `tab-notebook` · 나 `tab-me`) · 상태줄 16px(`stat-dday` · `stat-money` · `stat-energy`) · 소식 칸 16px(`news-mail` · `news-article` · `news-pulse` · `news-buzz`). 글자 라벨은 그대로.

## 33. 그림 목록 · 표정 · NPC · 장면 배경 — `tools/art-plugin.mjs` · `src/art.ts` · `src/ui/Npc.tsx` (asset-plan 묶음 2 · 5)
> 2026-12-23 · DEC-224: 도트 전신(`fullbody` · `npc-fullbody`)과 진행 장면(`RunScene` · `Hero` · `SceneArt`의 전신 세우기)은 없앴다. 아래의 전신 · 진행 장면 설명은 지난 기록이다.
Codex가 그림을 멤버별로 순차로 넣으므로 파일 목록을 손으로 적지 않는다.
- **그림 목록**: Vite 플러그인(`tools/art-plugin.mjs`)이 가상 모듈 `virtual:art`를 만든다 = `public/roster/pixel/**` · `public/scene/*`의 png · webp 경로(public 기준) 정렬 목록. 빌드 · dev · vitest 모두 `vite.config.ts`의 같은 플러그인(dev는 파일을 넣고 빼면 바로 새로고침). 새 파일을 넣고 다시 빌드만 하면 반영. 코드는 `src/art.ts`의 `hasArt(경로)`만 부름(목록에 있는 것만 요청 → 404 · 콘솔 오류 없음). 타입은 `src/virtual-art.d.ts`.
- **표정**: `faceSpec(id, mood)`(`core/face.ts`)가 `Txx.png` → `Txx-smile.png` · `Txx-down.png`를 목록에서 찾고, 없으면 무표정 그림. 도트 얼굴(`withMood`)은 그대로.

| 통화 mood 값 | 그림 | 비고 |
|---|---|---|
| `smile` · `happy` · `joy` | `-smile` | `data/chat.json` face = smile(`call_good_news`) |
| `down` · `sad` | `-down` | face = down(`call_night_talk` · `call_homesick`) |
| `cry`(울먹) · `tear` | `-down` | 울먹 그림이 따로 생기면 표만 늘림(`call_urgent`) |
| `flat` · 그 밖 | 무표정 | `call_cant_sleep` 등 |

- **깜빡임 없게**: `Face`가 새 표정 그림을 미리 받은 뒤에 바꾼다(그동안 앞 그림 유지, `width/height` 고정, 같은 96 틀). 전화가 올 때 `PreloadArt`로 통화 중 쓸 그림을 미리 받음.
- **통화 창 시안**(`docs/plans/prototypes/link-call.html`): 받으면 얼굴이 사연 표정으로 바뀌고 없으면 무표정 — 지금 `.call-*`가 이미 같은 구조라 표정 바뀜만 반영(얼굴 크기 96 · 키 큰 폰 192는 그대로).
- **NPC 얼굴**: `NpcFace`(`ui/Npc.tsx`) — `roster/pixel/npc/<who>.png`(ceo · trainer · senior)가 목록에 있으면 48px(96 그림의 정수배, pixelated), 없거나 `manager`(나)면 아무것도 안 그림(이름표만). 첫 7일 말풍선(`FirstWeek`) 왼쪽 · 오프닝 LINK 「대표」 말풍선 · 7일째 보고서 대표 한 줄.
- **장면 배경**: `SCENE_ART`(`Npc.tsx`) `day1-intake` · `day7-report` → `scene/ceo-office.png`, `day2-schedule` · `day3-approach` → `scene/practice-room.png`(파일이 목록에 생기면 자동, 지금은 없어 안 보임). 대화 창 위 `.scene-art`: 폭에 맞춰 cover, 높이 `clamp(72px, 16dvh, 150px)`(한 화면 규칙), pixelated, 아래로 면 색(`--scene-fade`)으로 어둡게. 정지 그림이라 움직임 줄이기와 무관, 다크 · 라이트 모두 토큰 색.
- **NPC 전신**: `roster/pixel/npc-fullbody/<who>.png`(64×64)가 목록에 있으면 `SceneArt`가 배경 바닥선(y=160/180, cover 배율 s의 아래 20s)에 발을 맞춰 세움(1배, 키 큰 화면 min-height 1000px은 2배, pixelated). 장면 대사에 나온 NPC(매니저 제외)를 가로로 나눠 세우고 지금 말하는 사람은 앞 · 또렷, 나머지는 흐리게. 배경이 없는 장면은 안 서고, 움직임 줄이기면 전환 없음.
- **연습실 · 숙소 배경**: `scene/practice-room.png` · `dorm-lounge.png`가 목록에 있으면 튜토리얼 DAY 2~3(`SCENE_ART`)에 자동으로 뜸.
- **진행 중 칸 장면**(`DayHand.tsx` RunPanel 위, `Npc.tsx` `RunScene`): `data/scene-map.json`(업무 id → 장면, 없으면 영역 → 장면)이 한 곳의 표. 연습실 = 영역 「실력」 · `practice_group`, 숙소 = 영역 「컨디션」 · `rest_dorm` · `rest_one` · `rest_out`. 표에 없는 업무는 배경 없음. 인물 = 업무 대상 멤버(대상 없는 고정 일정은 팀 모두): 한 명 가운데, 둘 좌우(96px), 셋 이상 52px 간격 줄(겹침), 발은 바닥선. 전신(`roster/pixel/fullbody`, 64px 1배 · 키 큰 화면 2배)이 목록에 없으면 얼굴 48px로 대신. 칸 높이 `clamp(96px, 18dvh, 150px)`, 정지 그림. 장면이 있으면 아래 목록은 이름 · 상태만.
- 시험: `tests/p0-1-selection.test.ts`(표정 매핑 · 목록).

## 34. 멤버 컨셉 칩 · 한 줄 프로필 — `data/roster-profile.json` `concept` · `ui/Profile.tsx` `ConceptChips` (2026-12-12)
- 데이터: 멤버마다 `concept: [방송 이미지, 회사 포지션]`(낱말 2개, 각 8자 안팎). 파일 `_todo: "codex"`(Claude 가안, Codex가 다듬음 → `docs/text-handoff/concept-tags.md`). 숨김 값이 아니라 화면에 보여도 됨.
- 검사: `checkProfile`이 2개 · 빈 값 · 길이(`CONCEPT_MAX` 10)를 봄. 숨김 값 낱말은 `tests/text-sweep.test.ts`가 잡음.
- 화면: 수첩 멤버 카드 = 이름 줄 아래 은색 칩 2개 + 한 줄 「출신 · 특기 …」(`ORIGIN_LINE`로 사람이 읽는 말: 오디션 출신 · 이적생 …) · 수첩 상세 얼굴 줄 아래 칩 · 프로필 카드 머리 칩. 스타일은 `notebook.css`(`.concept-chip`).

## 35. 와이어프레임 v2 — 오늘 · 카드 · 결과 (DEC-108, 2026-12-12)
> 2026-12-23 · DEC-224: 도트 전신(`fullbody` · `npc-fullbody`)과 진행 장면(`RunScene` · `Hero` · `SceneArt`의 전신 세우기)은 없앴다. 아래의 전신 · 진행 장면 설명은 지난 기록이다.
사양: `docs/plans/wireframe-v2-2026-12-12.md` ①②③ + 상태줄. 엔진(`src/core`)은 바꾸지 않음(화면 글 표만 `data/hand.json` `home`, 타입 `HandData.home`). 숨김 값 · 숫자(관계 · 기질 …)는 화면에 안 나옴.
- **파일**: `ui/DayHand.tsx`(화면 상태 · 조립) · `ui/DayParts.tsx`(`Hero` · `FaceCrop` · `FacePh` · `Chips` · `PickHead` · `MainBar`) · `ui/wf2.css` · `ui/StatusBar.tsx` + `ui/statusbar.css`. 오늘 칸 가장자리 여백은 `.pane-today.is-scene`가 −10px 여백으로 장면을 끝까지 닿게 함(`silver.css`는 안 건드림 — `.wrap.app …` 선택자로 이김).
- **화면 상태**(`DayPick` · `day-pick-view.ts`, DEC-425. 엔진 결과와 무관): HOME에서 `planRows`가 오늘 카드 → 직접 잡는 일 순서의 줄을 만들고 세 장씩 보인다. 고른 줄 · 사람 · 방식은 화면에만 있고, `putPlan`이 넣을 때 `act.hand.place` · `program` · `approach`를 부른다. 빈 칸이 하나면 「하루 시작」이 넣고 바로 시작, 둘이면 「○○에 넣기」. 이미 넣은 칸의 방식 바꾸기는 `Choices` 목록 그대로.
- **① 홈**: 장면 히어로(높이 `clamp(150px, 28dvh, 236px)`, 배경 = 오늘 첫 일정 업무의 장면 `scene-map.json`, 없으면 연습실) · 장소 칩(`placeGoal`) · 오늘 일하는 멤버 전신 128px(팀 업무는 모두) · 누르면 멤버 상세(예전 얼굴 줄 `.faces` 대신). 「오늘 무엇을 할까」 명조 20px · 본업 평균/기준 · 오전/오후 타일 · 위험 줄 · 연락 줄(`.contact`, 답 기다리는 멤버 얼굴 · 수 → 채팅 탭, 긴 톡 알림도 한 줄) · 「방식 바꾸기」 · 「안내 건너뛰기」 링크 · 접힌 「오늘 아침 소식」(브리핑) · 아래 고정 주 버튼 「하루 시작」 56px.
- **② 카드**: 종류 거르기 칩(손패에 있는 종류만) · 카드 = 얼굴 72(여럿이면 첫 사람 + 모서리 「외 n」) · 종류 · 출처 · 마감 · 제목 · 대상 · 성공 큰 숫자 + 막대 · 효과 칩. 효과 칩은 한 줄 문장(DEC-099)을 자르지 않고 **미리 보기 구조**(`TaskPreview` 자라는 축 · 보이는 효과 부호 · 기력)에서 만든 `+보컬 · −체력`(이름만, 숫자 없음). 칩을 못 만들면 효과 한 줄 문장을 그대로 한 줄. 고른 카드만 펼쳐 이유 글 · 효과 한 줄 문장을 보임(긴 설명은 펼칠 때만). 직접 일정 잡기 · 다시 뽑기 · 비우기 줄은 목록 아래(`Choices`, 번호 없음).
- **③ 진행 · 결과**: 진행 장면 높이 `clamp(190px, 34dvh, 300px)` 폭 가득 + 전신 2배 + 진행 막대 · 업무 · 관찰 줄 · 두 칸 줄. 결과는 장면과 **분리**: 장면 아래 구분선 뒤 18px(`.rzone`)에 결과 도장(대성공 · 성공 · 실패 명조 24px, 대성공만 은박, 한 줄 설명 = 결과 카드 글 첫 문장) + 변화 줄(둥근 얼굴 40 · 이름 · 무엇 · +/−, 위 2개 + 「외 n」). 진행 중에는 끝난 칸의 결과가 아래에 쌓이고, 밤에는 두 칸 결과 · 반응 한 줄 · 내일 목표. 주 버튼은 밤의 「하루 마치기」(엔진이 오전 → 오후를 쉬지 않고 이어 가므로 시안의 「오후로」는 없음). 예전 결과 카드(주사위 · 변화 칩)는 「오늘 있었던 일 자세히」 접힘으로 남김.
- **상태줄**: 한 줄 `sb2` — D-day 칩 · 날짜 · 잔고(아이콘). 높이 44px, 날짜 칸만 줄임표 → 320px도 꺾이지 않음. `layout-check`가 높이 ≤ 48px · 가로 넘침을 검사.
- **검사**: `layout-check` 오늘 장면을 새 구조(`.wf-home` · `.hero-m` · `.tile` · `.wcard` · `.mainbtn`)로 고침. 누르는 칸 44px 엄격 검사에 타일 · 카드 · 주 버튼 · 연락 · 칩 · 뒤로를 더하고, 주 버튼이 화면 안 · 56px인지 봄. 화면 글(`home` 표)은 `_todo: codex`(시안 문구 그대로).

## 36. 새 저장(fixed4) 이름 짓기 · 네 명 합동 연습 (DEC-117, 2026-12-12)
- **그룹 이름(DAY 1)**: 단체 인사 다음 `FixedState.intro` = `'name'`(`door → greet → name → done`). 입력 칸 + 확인(`ui/Opening.tsx` `FixedIntro`, `core/fixed4.ts` `nameGroupFixed`)이 `cleanName`(앞뒤 공백 · 1~`naming.maxLen`자 · 기호 막기)을 거쳐 `nameGroup`으로 `st.group.name` · `naming.group = true`에 넣음 → `{그룹}` 글 칸 · PULSE · 뉴스가 그대로 씀. 이름 카드(`results` 한 장 `t4:name`, 본문 = `naming.json group.brief`)를 보여 준 뒤 「오늘 일정 열기」. 「안내 건너뛰기」도 이름 칸을 거침(이름 단계엔 건너뛰기 버튼 없음). 이름이 이미 있으므로 `groupVoteDue`가 false → 데뷔 뒤 단톡 투표는 새 저장에서 안 열림(이름 단계 전에 저장한 옛 fixed4 판은 투표 그대로). 큰 순간 S 카드는 나중에(지금은 일반 결과 카드).
- **팬덤 이름(DAY 5)**: `rules.opening.fixed4.fandomNameDay`(day 4, 가안). `fandomNameDue`(새 저장 · 소개 끝남 · 그 날 이후 · 미지음)이면 홈 「오늘 할 일」 줄(`DayHand` `FandomTodo`, 강제 창 아님)이 뜨고 누르면 입력 칸이 열림. 안 지어도 하루 마치기 가능, 줄은 남음. `nameFandom`은 한 번만 저장(`NamingState.fandomName`, 선택 칸). 읽는 곳: 사무실 「회사 · 그룹」 한 줄, feed 글 변수 `{팬덤}`(기본 「팬」, 아직 쓰는 글 없음).
- **네 명 합동 연습**: `data/tasks.json` `train_team4`(arity 4, `tutorial: true`, 방식 order · free 라벨 = 원고 문구). 효과 키 `team.*`(`effects.ts`, 대상끼리 모든 쌍 — 둘이면 `pair`와 같음), 기억 · 라이벌 효과는 뺌. 판정 글 = 원고 화면 4의 기록 줄. `hand.ts` `fixedJointCard`가 `rules.opening.fixed4.jointTeam`(T01 T02 T03 T20) · `jointTask`로 day 0 · 1에 한 장씩 보장(`jointPair` 삭제). `recordJoint`는 `train_joint` · `train_team4` 둘 다 기록. `train_joint`(2명)는 그대로(옛 저장 · 일반 손패).
- **옛 저장**: `flow` 없음 · `select` 판은 이름 단계 · 팬덤 줄 · 네 명 카드 모두 없음. 시험 `tests/fixed4.test.ts`(DEC-117 묶음).

## 37. 돈으로 사는 일 — 외부 레슨 · 멤버 케어 (DEC-129 ①, 2026-12-12)
기준: `07-ideation/money-recognition-uses-2026-12-12.md` 쓰임 2 · 6. 값 `config/rules.json` `support`(모두 가안) · 업무 틀 `data/tasks.json`(`paid` 표시) · 글 `data/support.json`(자리글, Codex). 시험 `tests/dec129.test.ts`.
| 항목 | 내용 |
|---|---|
| 어디서 고르나 | **손패 카드가 아니라 「직접 일정 잡기」 목록 끝 네 줄**(`rules.support.programs`: 외부 레슨 · 병원 동행 · 짧은 휴가 · 회식). 돈은 사람이 쓰기로 정한 곳에서만 나가야 해서 운(손패)에 안 맡김. 기능이 열린 뒤에만 보임(`support.openFeature` = reroll, 새 저장 DAY 4 · 안내 건너뛰기면 처음부터) → 첫 이틀 · 첫 주 튜토리얼을 안 건드림 |
| 업무 틀 | `lesson_ext`(arity 1, 판정 없음, 방식 = 실력 7축) · `care_leave`(arity 1) · `care_dinner`(arity 0 = 전원) · 기존 `care_clinic`에 `paid: 'clinic'`. 숫자는 `support-state.ts`가 규칙에서 읽어 `tasks.ts` 불러올 때 `success` · 방식 `always`(`co.balance` −비용, 판정과 상관없이 나감)에 채움 |
| 외부 레슨 | 성장 = 개인 연습 기준값(`support.lesson.grow` 1.2) × `growMult` 1.5, 판정 없이 성공, 체력 −12(개인 연습 −16보다 가벼움). **익숙함 벌 없음**: `raising.familiarity.skip`에 `lesson_ext`가 있어 배율도 안 받고 셈에도 안 넣음(다른 연습의 익숙함도 안 올림) |
| 멤버 케어 | 병원 동행 = 진료비만 더함(효과는 기존). 짧은 휴가 = 체력 +40 · 멘탈 +20(한 명 빼 주기 +22 · +8보다 크고 서운함 없음, 대신 휴가비) · 같은 날 다른 칸에 그 멤버를 못 넣음(`hand.ts leaveConflict`, 전원 업무는 해당 없음). 회식 = 전원 의욕 · 멘탈 조금 + 매니저와 관계(숨김) 조금 |
| 돈 막기 | `canAfford`: 잔고 − 오늘 칸에 이미 걸린 값 − 이 값 ≥ `support.minBalance`(0) 아니면 비활성(`ProgramView.why = 'money'`, 이유 글 `support.json ui.noMoney`). 하루 시작 때 그새 줄었으면(`startHandDay`) 그 칸은 연습 맡기기로 |
| 보이는 것 | 줄 오른쪽에 비용(예: 15만원), 미리 보기에 「잔고 −15만」. 숨김 값 · 성공 % 없음(판정 없는 업무라 `chance` null) |
| 되살린 카드 | `care_clinic`(병원 동행)은 `hand.json` 카드 틀 · 기본 프로그램 어디에도 없어 한 번도 안 나왔음(시뮬 보고서 §4) → 위 목록에 넣어 고를 수 있게 함. 급한 일 카드 틀(`urgent`)은 안 바꿈(아침 칸이 급한 일에 먹히는 DEC-126 문제 재발 방지) |
| 저장 | `SAVE_VERSION` 6 그대로. 새 저장 칸 없음(걸린 칸은 기존 `hand.slots`의 `program`). 옛 저장은 그대로 열리고 줄만 새로 보임 |

## 38. 컴백 제작 예산 · 대표 결재(품의) — `src/core/budget.ts` · `budget-state.ts` (DEC-129 ②, 2026-12-12)
기준: `07-ideation/money-recognition-uses-2026-12-12.md` 쓰임 1 · 「대표 결재(품의) 흐름」. 값 `config/rules.json` `budget`(모두 가안, 출처 DEC-129 ②) · 글 `data/budget.json`(자리글, Codex). 시험 `tests/dec129b.test.ts`. 큰돈(이 건)은 대표 결재, 작은 돈(①)은 매니저 재량.
| 항목 | 내용 |
|---|---|
| 어디서 고르나 | 컴백 콘셉트 회의: ① 센터 → **②' 제작 예산(기본 · 보통 · 크게)** → ② 콘셉트 → ③ 타이틀. `ConceptMeeting.step`에 `'budget'` 추가. 새 저장(fixed4, `budgetOn`)만 열림. 옛 저장 · 회의 중간 저장(`budgetOn` 없음)은 단계가 없고 늘 기본. 예산을 안 정하고 콘셉트로 넘어오면(`decideConcept`) 기본으로 막힘 없이 넘어감. 데뷔(첫 활동) 앨범은 콘셉트 회의가 없어 이번 범위 밖 |
| 제작비 | 쇼케이스 날 자동으로 나가던 값(`activity.settle.productionByTier` × 데뷔 배율) × `levels.*.costMult`. 기본 = 1 = 예전 그대로(안 싸짐). 보통 1.75 · 크게 3. 기본이 아닌 단계는 지금 잔고에서 바로 안 빼고 쇼케이스 날 같은 자리에서 나감(그 사이 DEC-128 돈 압박이 자연히 작동) |
| 효과 | 앨범 완성도 배율(타이틀 정할 때 한 번 + 준비 카드 쌓일 때마다) · 대중 인지 · 코어팬 오르는 양 배율 · 이번 컴백 무대 성공 % 가산(`stageChance`). 크게는 콘셉트 카드 한 장 더(풀의 네 번째, 회의를 열 때 시드로 정해 둠). 숨김 값 이름 없이 곱 · 더하기 |
| 결재 | `budgetVerdict`: 점수 = 성향 가중 × (남는 달 수 = (지금 잔고 − 그 단계 제작비) ÷ 한 달 고정비, 신임) + 규모 취향 + 최근 `co_report` · `co_ceo` 보너스. 잔고가 제작비도 못 채우면 늘 반려. 결재 · 보류 · 반려 |
| 반려 · 보류 | 반려 → 한 단계 낮춰 바로 다시 판정(크게 → 보통 → 기본). 보류 → 그 단계만 잠기고 낮은 단계를 다시 고름. 이유는 대표 말 한 줄(성향별 말투 + 이유 한 줄)로만. 점수 · 확률 · 신임 숫자는 화면에 안 나감(`budgetView`) |
| `co_report` · `co_ceo` | 결재 때 `support.reportDays`(14)일 안에 한 판이면 점수 + (업무 기록 `st.processed`만 봄). 죽은 카드를 「미리 올려 두면 품의가 쉬워짐」으로 이음. 화면에 힌트 한 줄 |
| 결과 | 결산(`settleCycle`)에서 결재받은 보통 · 크게만 한 번: 무대 성공 이상 비율 ≥ `goodRatio` 또는 1위 후보 → 대표 신임 +(크게가 더 큼), 후보도 없고 비율 < `badRatio` → 신임 −, 사이는 그대로. 브리핑에 한 줄 |
| 저장 | `SAVE_VERSION` 6 그대로. 새 선택 칸: `ConceptMeeting.budgetOn · extra · budget · budgetHeld`, `ConceptPlan.budget`. 옛 저장은 칸이 없으면 기본 · 단계 없음 |

## 39. 숙소 개선 · 팬 이벤트 · 공용 품의 — `src/core/dorm.ts` · `dorm-state.ts` · `dorm-night.ts` (DEC-129 ④, 2026-12-12)
기준: `07-ideation/money-recognition-uses-2026-12-12.md` 쓰임 3 · 4 · 「대표 결재(품의) 흐름」. 값 `config/rules.json` `dorm` · `fanEvent`(모두 가안, 출처 DEC-129 ④) · 글 `data/dorm.json`(자리글, Codex). 시험 `tests/dec129d.test.ts`.
| 항목 | 내용 |
|---|---|
| 어디서 | 「나」 → 회사 탭의 `DormPanel`(`src/ui/Dorm.tsx`, 숙소 칸 + 팬 이벤트 칸). 손패 카드 · `hand.ts` · `tasks.json`은 안 건드림(카드 개편과 안 겹침). 홈 목표 줄에도 안 나옴. 새 저장(fixed4) · 데뷔 뒤만 열림(`dormOn`). 데뷔 전엔 돈이 안 들어와서 |
| 숙소 단계 | 0(기본, 공짜) · 1 · 2 · 3(`dorm.levels[n]`). 올릴 때 구입비 1번(신생 150 · 400 · 900만) + 매달 유지비(15 · 35 · 70만). 체급 배율 `dorm.tierMult`(= `company.tierIncome`)를 곱함 |
| 효과 | 밤 회복 더함(체력 +2 · +4 · +6, 멘탈 +1 · +2 · +3, `day.ts`, 공백기 날도) · 지루함(DEC-128)이 오는 날 수 +2 · +4 · +7(`pressure.ts boredomNight`) · 유지비를 낸 달마다 전원 의욕 +0.5 · +1 · +1.5와 매니저와 케미(숨김) +0.2 · +0.4 · +0.6 |
| 월말 유지비 | `company.ts runCompanyMonth`가 `dormMonth`를 부름(대출 상환 뒤 · 이달 손익 계산 전, 장부 분류 「숙소 유지비」 — 정산서 「숙소」 공제와 따로). 잔고 − 유지비 < `dorm.minAfter`(0)이면 **못 낸 것**: 이번 달 유지비 없이 한 단계 내려감 + 신임 −(`trustBad`) + 월말 알림 + 밤에 대표 LINK 한 줄(`dorm-night.ts dormNotice`, 한 번). `fixedPerMonth` 호출 쪽(결재)은 숙소 유지비를 고정비에 더해 읽음 |
| 공용 품의 | `budget.ts ceoApprove(st, {cost, bias, extraFixed})`: 제작 예산의 `budgetVerdict`를 일반화한 것(점수 식 · 기준값 `rules.budget.approve` · 성향 가중 `style` · 보고서/면담 보너스 그대로). `budgetVerdict`는 이제 `ceoApprove`를 부름 — 값 · 결과는 예전과 같음(시험 `dec129b` 18개 변함없음, `dec129d`가 같은 점수인지 재확인). 숙소 · 팬 이벤트는 `bias` = 성향별 취향(`dorm.bias` · `fanEvent.bias`) + 규모(`size`), 숙소는 새 유지비를 `extraFixed`로 넘김 |
| 품의 기준 | 금액 ≥ `dorm.approvalFrom`(100만, 체급 배율 곱함)이면 대표 결재, 미만은 매니저 재량(잔고만 봄). 숙소는 모두 결재, 팬 이벤트는 소규모만 재량 |
| 반려 · 보류 | 반려 → 돈 · 단계 그대로, 이유 한 줄(잔고 / 고정비 버틸 날 / 믿음). 보류 → 같은 안이 `dorm.holdDays`(7)일 잠김. 결재 → 돈이 나가고 일이 일어남. 말 = 대표 한 줄 + 이유 한 줄(성향별 말투, 성향 이름 · 점수 · 신임은 화면에 없음). 마지막 말은 `dorm.say` · `fanEv.say`에 남아 다시 열어도 보임 |
| 팬 행사(우리가 여는 것) | id `host_small` · `host_event` · `host_big`. 소규모 30 · 행사 150 · 대형 500만(체급 배율). 열리는 문 = 인지도 단계(③ `recognition.gates`: low · mid · high). 멤버 코어팬(숨김) · 그룹 팬덤 · 인기 + 전원 의욕 +, 체력 −, 매니저 기력 −. 같은 이벤트는 `cooldown`(7 · 14 · 28일) 뒤에야 다시(하루 일정을 대신하는 쉼). 행사날 멤버 컨디션(체력 · 의욕 평균)으로 잘됨 ×1.25 · 보통 ×1 · 망함 ×0.5 — 잘됨 · 망함이 결재받은 이벤트의 결과로 대표 신임 +/− |
| ③ `fan_meeting` 카드와 | **둘 다 둠(사용자 확정 2026-12-12).** ③ 손패 업무 `fan_meeting`(자리 카드, 중간 문, 돈 +30만 · 팬덤 +2)은 **바깥에서 들어온 제안 — 돈을 버는 쪽**이고 그대로 둠. 이것(`host_*`, 이름 「우리가 여는 팬 행사」)은 **우리가 열고 돈을 쓰며 대표 품의가 필요한 회사 일**. 이름 · id가 다르고 카드 뽑기(`hand.ts` · `tasks.json`)는 안 건드림 |
| 결과 → 신임 | 숙소: 올린 뒤 처음 유지비를 낸 월말에 올린 뒤 무너진 멤버가 없으면(`ops.lastBreak`) 신임 +, 못 내서 내려가면 신임 −. 팬 이벤트: 위. 제작 예산 결산(②)과 같은 길(`company.trust`) |
| 저장 | `SAVE_VERSION` 6 그대로. 새 선택 칸 `GameState.dorm`(단계 · 올린 날 · 판정 여부 · 횟수 · 보류 날 · 알림 · 마지막 말) · `GameState.fanEv`(마지막 연 날 · 횟수 · 보류 · 잘됨/망함 · 마지막 말). 옛 저장은 칸이 없으면 단계 0 · 유지비 0 · 효과 0 |
| 개발자 도구 | 「숙소 · 팬 이벤트 시험(돈 · 데뷔 채움)」: 새 저장 규칙 · 데뷔 · 잔고 2천만 · 신임 70 · 인기 45(`devDorm`) |
## 40. 목표 미리 알기 — `src/core/signpost.ts` · `signpost-state.ts` (DEC-131, 2026-12-13)
기준: `07-ideation/goal-signposting-2026-12-13.md`. 값 `config/rules.json` `signpost`(모두 가안, 출처 DEC-131) · 글 `data/signpost.json`(자리글, Codex) · 시험 `tests/dec131.test.ts`. 새 저장(fixed4)만. **인기 목표 26 · 압박 세기(`pressure`)는 안 바꿈.** 보이는 값(인기 · 남은 날 · 잔고 · 고정비 · 본업 평균)만 읽고 숨김 값 · 확률 · 숫자 퍼센트는 화면에 안 냄.
| 항목 | 내용 |
|---|---|
| 저장 | `SAVE_VERSION` 6 그대로. 새 선택 칸 `GameState.signpost`(`SignpostState`: `pop` 최근 인기 기록 · `down` ↓ 이어진 날 · `ceoDay` · `mock` · `bigTold` · `bigFull` · `bigDone` · `promo`). 없으면 처음 쓸 때 만듦. 옛 저장 · 칸 없는 새 저장은 예보 · 막대 · 모의 평가가 조용히 빈 값 |
| ① 예보 줄 | `forecastBucket(st, R, day)`: 최근 `forecast.windowDays`(7)일 하루 평균 인기 증가(`popRate`, 기록이 `minSpanDays`(3)보다 짧으면 null = 예보 없음) × 평가까지 남은 날 ÷ (기준 − 지금 인기). `upRatio`(1.0) 이상 ↑ 닿을 듯 · `tightRatio`(0.5) 이상 → 빠듯함 · 그 아래 ↓ 이대로면 못 닿음. 이미 기준 이상이면 ↑, 줄어드는 인기는 0으로 봄. 인기 기록은 밤마다 `signpostNight`가 「다음 날 아침 값」으로 남김(최대 9개). 인기 줄이 보이는 때(`popGoal`: 데뷔 평가가 목표 · 아직 안 끝남)에만. 화면 `ui/Signpost.tsx` `ForecastTag`: 인기 줄 아래 꼬리표 하나(화살표 + 글, 숫자 없음), 누르면 한 줄 도움말 |
| ② 대표 · 멤버 | 밤에 ↓가 `ceoDown.days`(5)일 이어지면 대표 LINK(`forecast-down`) 한 번, `cooldown`(14)일 쉼(그래도 ↓면 그 뒤 다시). 멤버 지루함 톡(DEC-128, `pressure.ts`)은 ↓인 동안 `boredOut.every`(2)번 중 한 번 `boredOut` 줄(해시로 고름, 난수 아님) |
| ③ 모의 평가 | 데뷔 평가 `mock.daysBefore`(10)일 전 밤에 두 기준(본업 평균 · 인기)의 통과 / 모자람을 굳혀 `mock[평가 차례]`에 적음. 아침 창 새 종류 `mock`(`morning.ts`, 평가 다음 · 보고서 앞, 줄로 내려갈 수 있음). 화면 `ui/MockEval.tsx`(`VnStage`, 실장 말 + 통과 / 모자람 두 줄 + 확인). 확인(`act.closeMock`) 때 모자란 쪽 추천 카드 1장 손패에(인기 모자람 = `popTask` 그룹 촬영, 본업 모자람 = `skillTask` 네 명 합동 연습, 둘 다면 인기 먼저, 시한 `cardDays`일 · 평가 전날까지). **평가 차례마다 한 번**: 연장하면(+28일) 재평가 10일 전에도 다시 열림. 월말 평가에는 없음 |
| ④ 큰 예산 | 첫 콘셉트 회의가 끝나면(`pickTitle` → `signpostAfterConcept`) 대표 LINK(`saving-told`, 두 줄: 「다음엔 크게」 + 잔고가 차도 결재는 확정이 아님) 한 번. 목표 = `savingTarget` = 크게 제작비 + 고정비 `fixedMonths`(1)달(신생 컴백 약 1400만). 잔고가 처음 목표에 차면 대표 한마디(`saving-full`). 크게가 한 번 결재되면 끔(`bigDone`). 회의 예산 단계(`budgetView`): 잔고가 목표보다 적으면 크게가 `locked` + 이유 한 줄(화면만 잠그고 엔진 `submitBudget`은 그대로). **홈 저금 막대는 사용자 결정(2026-12-13)으로 뺌** — 막대는 Codex PR #14의 주간 스튜디오 화면 것만 씀 |
| ⑤ 튜토리얼 홍보 일 | 내부 날 4 · 5 · 6(DAY 5~7): 첫 아침에 홍보 카드(`tutPromo.tasks` 중 하나)가 손패에 없으면 `task` 카드 한 장 보장(`ensurePromoCard`, `handMorning`에서; DAY 6 섭외 제안 카드도 같은 목록이라 있으면 새로 안 줌). 안 했으면 홈에 안내 한 줄(`PromoNudge`). 마지막 날(DAY 7)엔 홍보 카드가 손패에 있는데 한 번도 안 했고 칸에도 안 넣었으면 「하루 시작」 버튼이 잠김(`promoGate`, 화면만 — 엔진 시작은 안 막음, 손패에 카드가 없으면 안 잠김). 했는지는 업무 기록(`st.processed`)만 봄 |
| 개발자 도구 | `devSignpost`: 예보 ↓ · 모의 평가 · 잔고 줄이기 · 잔고 채우기 |
| 시뮬 | `tests/year-balance-sim.ts`가 예보 칸별 날 수 · 모의 평가 결과 · 대표 알림 수를 `run.sp`로 남김(`SIGNPOST_MOCK=off`면 모의 평가 확인을 안 눌러 카드 효과를 뺌). 결과는 `07-ideation/year-balance-sim-2026-12-12.md` §13 |

### DEC-132 인지도 문 늦추기 (인기 오름 체감)
- 인기(`group.popularity`)가 바뀌는 길은 `events.ts` 그룹 변화 한 군데뿐이라 거기서 양수 변화에만 배수를 곱함(`recognition-state.ts` `adjustPopularity` · `popGainMult`). 값 `rules.recognition.postDebutGain`(가안, 출처 DEC-132): 인기 구간별 배수 점 `{at, mult}`(오름차순, 사이는 직선) — 0~26 = 1(데뷔 평가 기준 26까지는 그대로), 40 = 0.5, 52~80 = 0.19, 100 = 0.1. 내리는 변화 · 바닥 맞추기(`max(…, 45)` · 목표 도움 12 설정)는 그대로. 문 값(40 · 60 · 80)은 안 바꿈.
- **데뷔 날짜로 가르지 않음**: 균형 플레이는 데뷔(약 83일) 전에 이미 인기 60~80이라 「데뷔 뒤만」으로는 문이 안 늦춰짐. 대신 26 아래 배수가 1이라 데뷔 평가까지의 속도 · 첫 평가 통과율은 그대로(시뮬 확인).
- 시험 `tests/dec132.test.ts`. 전 · 후 표와 부작용: `07-ideation/year-balance-sim-2026-12-12.md` §16.

## 41. A1 옛 카드 방식 정리 — 손패에 넣던 것을 주간표(Studio)로 (DEC-131 · DEC-133 · DEC-134, 2026-12-13)
기준: `07-ideation/weekly-everywhere-plan-2026-12-13.md` A1. 시험 `tests/a1-studio.test.ts` · `tests/dec131.test.ts`. 저장 형식 변화 없음(`SAVE_VERSION` 6 그대로: `SignpostState.promo` · `mock[].card`만 뺌, 옛 값은 무시).

**주간표가 화면인 때** = `available(s,R)`: 새 저장(fixed4) · `handActive`(첫 주 큐가 열린 뒤 모든 날. PR #237로 공백기 주간 모드가 없어져 데뷔 뒤 공백기도 포함) · 아침 · 손패 칸이 비어 있음 · 큐 · 실행 없음. 그 밖은 옛 손패 화면(`DayHand.tsx` 카드 · 칸 · 방식 화면)이 남음: ① 활동기 고정 일정 · 특별 훈련 주간(`activityMorning` · `drillMorning`이 칸을 잠근 날) ② 개발자 도구 판(옛 셀렉 · 빠른 시작). 이 화면은 A2가 끝날 때까지 지우지 않음. 「기존 편성 열기」 · 「주간 운영으로 돌아가기」 버튼은 없앰(주간표가 화면인 날엔 옛 화면으로 못 나감).

| 기능 | 주간표에서 | 엔진 |
|---|---|---|
| DEC-128 돈 되는 일 | 「들어온 일」 맨 위 + 급함 표시(`proposals().urgent/paid`), 이번 주 목표 옆 대표 메모 한 줄(`ST.ceoMemo`, 돈 압박 둘째 단계에서만) | `studio.ts offerList` · `ceoPaid`. 카드 주입(`hand.ts pressureCards`)은 그대로 — 「들어온 일」 목록의 재료 |
| DEC-131 모의 평가 | 모의 평가 뒤 평가 날까지 모자란 쪽 목표 버튼 강조 + 한 줄(인기 모자람 → 외부 일정 `signpost.mock.popGoal`, 본업 모자람 → 합동 영상 `skillGoal`, 둘 다면 인기 먼저). 카드 없음 | `closeMock` → 'pop' \| 'skill'(카드를 안 넣음) · `mockRecommend` |
| DEC-131 튜토리얼 홍보 일 | 첫 주 일정표 DAY 5 칸에 홍보 일 예약(바꿀 수 있음). DAY 7 시작 잠금 · 손패 보장 카드 · 홈 안내 줄 없음. DAY 7 보고 장면에서 안 했으면 대표 한 줄 | `initialCalendar` · `promoReserve` · `promoJob`(issue 예외) · `promoPoint`(`Opening.tsx WeekBook`). `ensurePromoCard` · `promoGate` · `promoNudge` 삭제 |
| DEC-131 예보 꼬리표 | 주간표 머리(이번 주 목표 옆) 한 곳. 홈 목표 줄에서는 뺌(옛 손패 홈은 그대로) | `Studio.tsx` `<ForecastTag/>` |
| DEC-129 ③ | 「들어온 일」 순서: 급함 → 문이 여는 섭외 → 단골 일 → 나머지. 문이 오늘 열리면 알림 상자(`recognition.json open`) | `offerList`(`door` = 카드 틀에 `tier` 있음 · `client` = 단골 등급) · `doorNotices`(`recog.doors[문] === 오늘`) |
| DEC-129 ④ 팬 행사 | 일정 한 칸: 날짜 칸 예약 · 직접 일정 잡기에서 고름. 하루 하나 · 문 · 쉬는 날 · 보류 · 잔고 검사. 효과 · 돈 · 대표 결재는 업무를 마친 뒤 `openFanEvent`가 한 번(결과 글 끝에 행사 결과 줄). 「나」 탭 팬 행사 버튼은 하루 단위 때 잠기고 안내 | 업무 `fan_host`(`data/hand.json fixed`, 방식 id = 행사 id, 자리글) · `dorm.ts fanBlock` · `FAN_TASK` · `fanOffers` · `jobCost(s,j,R)` · `game.ts onTask` |
| DEC-129 ① 레슨 · 케어 | 「직접 일정 잡기」(`programsFor`)에 이미 있음 — 시험으로 고정 | 변경 없음 |

**DEC-133 4인 넘는 판**: 새 판은 `newStoryGame` 기본 fixed4뿐. 불러오기(앱 시작 · 「나」 탭 저장 불러오기)는 `closedFlowError`(fixed4 · 멤버 ≤ 4가 아니면 이유 글)로 막음. 개발자 모드(`?dev`)만 예외 — `DevPanel`의 「옛 셀렉 흐름」(`newStoryGame(…, 'select')`) · 「빠른 시작」(`newTestGame`)과 셀렉 화면(`Opening.tsx`)은 남김(시험 · `tools/layout-check.mjs`가 씀).

**DEC-134 ⑤**: `rules.signpost.ceoDown`에 `step`(7) · `max`(28) — 대표 「예보 ↓」 알림 뒤 쉬는 날수 = `min(max, cooldown + step × 데뷔 평가 연장 횟수)`(14 → 21 → 28) = `ceoDownCooldown`.

**#14 정리**: `rules.studio`가 `Rules.studio`(`StudioRules`)로 실림 — `studio.ts` · `studio-scenes.ts` · `opportunity.ts` · `incidents.ts` · `points.ts`는 `rules.json`을 직접 불러오지 않고 받은 `R`를 씀(`points(v,R)` · `gain(a,b,R)` · `displayChange(c,R)` · `diff(a,b,R)` · `dilemma/activity/examLead/independent/chooseRoute`에 `R`). 목표별 중심 멤버 id = `rules.studio.leadByGoal`(`['T20','T03','','T01']`) → `studio.ts lead(R,goal)`.

---
**§42 이후 (2026-12-14 추가)**: 코드를 읽고 맞춘 것. 값은 `config/rules.json`이 기준(여기 적힌 숫자는 2026-12-14 시점). **DEC-159 7차 밸런스는 진행 중**(`docs/claims.md`)이라 여론 · 인기 · 팬덤 · 관계 오름 · 체급 비용 값은 바뀔 수 있음. 숨김 값 이름이 나오지만 내부 문서라서 적음 — 화면에는 내지 않는다.

## 42. 계정 지갑 — `src/core/wallet.ts` · `src/ui/wallet-store.ts` (DEC-139 · 241 · 243)
[지갑 규칙](../config/rules.json) · [지갑 엔진](../src/core/wallet.ts). 실결제는 아직 없다.

| 항목 | 내용 |
|---|---|
| 게임 저장과 따로 | `Wallet`(`WALLET_VERSION` 2)은 `GameState`가 아니라 localStorage `debut-wallet`에 둠. 새 판을 시작해도 남음. 엔진은 시계를 안 읽음 — 오늘 날짜(YYYY-MM-DD)는 화면(`wallet-store.ts todayStr`)이 넘김 |
| 해금 | `unlocks`에 `full`(본편 구매, DEC-189)과 속도 영구 해금(`speedUnlock`, 가격 `null` = 미정, DEC-049 · 188). 유료판의 구매 경계는 `ui/edition-store.ts` · `PurchaseGate.tsx` |
| 스토리 재화 | `story`(무료) · `storyPaid`(유료). 쓸 때는 무료 → 유료 순(`spendStory`). DEC-145로 쓰는 곳이 뒤로 미뤄졌고 화면에는 지금 입구가 없음. `storyPacks` · `linkImageCost`는 값만 보존 |
| 옛 저장 | 지운 칸(패스 · 출석 · 대화권 · 나이)은 `parseWallet`이 버림. 판 번호는 그대로라 산 해금은 남음 |
| STORE | 무료판(개발용 `?edition=free`)의 하단 탭. 지금은 코스튬 상점(`ui/Office.tsx` → `Wardrobe.tsx`)만 |

## 43. 계정 활력 — 삭제 (DEC-241)
활력 · 출석 · 광고 자리 · 매니저 패스의 코드 · 화면 · 글 · 규칙값을 지웠다. 주간 진행은 활력을 쓰지 않는다. 무료 구간과 한 번 구매(DEC-189 · 190)는 그대로다.

## 44. 다시 들어오게 하는 고리 — `src/core/preview.ts` · `realtime-dm.ts` (DEC-152)
값 `rules.returnLoop`(가안) · 글 `data/return-loop.json`(모두 자리글 `_todo: codex`, 틀 칸 `{이름}` `{시각}`은 화면이 채움). 난수를 쓰지 않음 — 고르기는 모두 해시(`hashStr`) · 날짜로(같은 기록 = 같은 결과).
| 고리 | 내용 |
|---|---|
| ② 내일 예고 | `tomorrowPreview(st, R)`: 멤버 이름이 든 한 줄(지금은 화면에 거는 곳이 없음 — 활력 창과 함께 빠짐, DEC-241). `data/return-loop.json preview.priority` 순으로 처음 있는 것을 고름: `checkpoint`(내일 평가일, 말하는 이는 「대표」) → `tutorial`(내일 첫 7일 장면, 장면에서 처음 말하는 멤버) → `linkBeat`(멤버 사연 다음 단계가 내일, §48) → `chanceCard`(마감이 내일인 기회 · 급한 일 카드) → `incident`(마감이 내일인 열린 사건) → `tired`(체력 공개 띠 「낮음」 멤버) → `fallback`(해시로 고른 멤버). 숨김 값은 읽지 않음 |
| ① 실시간 선톡 | 내가 **자리를 비운 실제 시간**에 멤버 한 명이 LINK를 보냄. 기록 `RtRecord`(`plan = {leftAt, dueAt}` · `lastDate`)는 게임 저장과 따로 localStorage `debut-rt`(`ui/rt-store.ts`). 페이지가 숨겨지거나 닫히면 `planLeave`(도착 시각 = 나간 시각 + `dmMinHours`(1) ~ `dmMaxHours`(6)시간 사이를 해시로), 다시 보이면 `backCheck` → `deliver`(건넴) · `wait`(오늘 이미 건넴) · `drop`(도착 시각 전에 돌아옴 · 튜토리얼 중) · `none`. **하루 1통**(`lastDate`), 튜토리얼 첫 7일은 안 옴 |
| 선톡 내용 | `deliverDm`: LINK가 열려 있고 방이 안 닫혔을 때만. 멤버 · 글은 나간 시각 해시로 고름(멤버 풀 `dm.pools[멤버]` 12개씩, 답 칸 포함). 톡 틀 id `rt:멤버:번호`는 `chat.ts tplOf` → `rtTpl`이 답을 데이터에서 읽음. 도착 시각은 게임 시계와 따로(`ChatThread.rt.arrivedMs`) |
| 빠른 답 | `rtAfterReply`: 선톡이 온 실제 시각부터 `fastReplyHours`(2)시간 안에 답하면 그 멤버 호감도 `fastBonusChemi`(+1)을 `applyEvent`로 반영(`rt:fast:` id, 한 통에 한 번 · `rt.bonus`). 늦어도 벌 · 덤 없음. 결과 줄은 「호감도 +1」만 보임 |
| 약속 | DEC-152 ④(약속)는 **아직 안 만듦**. 대신 수첩 업무 장부에 `promise` 틀(`addTodo(st,'promise',…)`)만 준비됨(§47) |
- 시험 `tests/return-loop.test.ts`. 화면 쪽 훅 `useRealtimeDm`은 `App.tsx`가 한 번 부름.

## 45. AI 자유 대화 — 삭제 (DEC-243)
AI 자유 대화 · 대화권 · 나이 문 · 안전 거르기의 코드 · 화면 · 글 · 규칙값을 지웠다. LINK의 정해진 대사 톡 · 급한 톡 · 전화 · 먼저 연락하기는 그대로다. 다시 검토할 때의 메모는 [`07-ideation/ai-chat-later.md`](../../07-ideation/ai-chat-later.md)다.

## 46. 대본 로그 — `src/ui/script-log.ts` · `VnStage.tsx` · `EmoteIcon.tsx` (DEC-150)
이야기 화면(첫 7일 장면 · LINK 사건 장면)의 모양. 큰 일러 대신 **위 픽셀 무대 40% + 아래 대본 기둥 60%**. 순수 계산은 `script-log.ts`(시험 `tests/script-log.test.ts`), 값 `rules.scriptLog`(`autoCharMs` 60 · `autoBaseMs` 800 · `zoomMax` 1.2 · `resultLineDefault` true), 글 `data/script-log-ui.json`(`dayTitles` 등).
| 항목 | 내용 |
|---|---|
| 줄 종류 | `lineKind`: `kind`가 있으면 그대로(`note` 지문 · `inner` 속마음 · `say` 대사 · `result` 결과 줄), 없으면 `who`가 비거나 `system`이면 지문, 아니면 대사(옛 대본이 그대로 열림). 매니저 대사는 왼쪽 고정 · 이름 「나」 |
| 한 번 탭 분량 | `groupSteps`: 한 줄 = 탭 한 번. **결과 줄은 바로 앞 줄에 붙어 같이** 나옴(앞 줄이 없으면 버림). 같은 사람이 이어 말하면 이름 줄은 한 번만(`buildRows`의 `showName`), 지문 · 속마음 · 결과 줄이 끼면 다시 씀. 마지막 묶음만 진하게(`cur`), 앞은 흐림 |
| 결과 줄 | `resultText`: 「태건 · 신뢰도 +2」 모양. **호감도 · 신뢰도 · 경계심만**(공개 세 값, DEC-138). 숨김 값은 받지도 않음. 바뀐 게 없으면 빈 글. 보일지는 설정(「대화 선택 후 관계 변화 표시」) — 기본 켬, 고르기는 게임 저장이 아니라 localStorage `debut-result-lines`(`ui/result-pref.ts`, 기본값이면 키를 지움) |
| 감정 아이콘 | 8종(`EMOTES`: sweat · question · heart · anger · surprise · music · dots · sparkle), 줄의 `emote`가 머리 위에 뜸. 그림은 `EmoteIcon.tsx`가 직접 그림 |
| 자동 · 건너뛰기 | ⏵ 자동 넘김은 **기본 꺼짐**. 켜면 글자 수 × 60ms + 0.8초 뒤 다음 줄(`autoDelay`), 선택지(마지막 묶음)에서 멈춤. ▶▶ = 다음 선택지(= 마지막 묶음)까지(`skipTarget`). 수첩을 열면 자동 끔 |
| 카메라 | `camZoom`: 말하는 사람 쪽으로 1배 ~ `zoomMax`(1.2배) |
| 장면 머리 | `sceneHeader`(`DAY 07` · 장소 · 시각)와 표지 글 `sceneMarker`. 날짜 제목은 `dayTitles` |
| 수첩 연결 | 대본 화면에서 수첩(§47)이 같은 모양으로 열림 — `VnStage`의 `tab` 상태가 열린 탭 |
- 읽기 모드: `readingBlocks`가 줄을 이름 · 본문 · 결과 묶음으로 합쳐 아래 기둥에 그림(속마음은 괄호, 연속 속마음은 줄바꿈으로 합침).

## 47. 매니저 수첩 고도화 — `src/core/book.ts` · `todo.ts` · `notes.ts` · `replay.ts` · `book-pages.ts` · `book-schedule.ts` (DEC-153)
§29(수첩 · 나 개편, DEC-102)와 별개로 **장면 속 서랍과 홈 수첩을 하나로** 합친 것(`ui/NotebookBook.tsx` · `BookPages.tsx` · `Notebook.tsx`). 엔진은 화면 · 브라우저 API 없음, 숨김 값은 읽지도 적지도 않음. 시험 `tests/book.test.ts` · `todo` · `notes` · `replay` · `clue` · `book-ux`. 글은 모두 데이터(Codex): `data/notebook-pages.json`(`ui` · `pages` · `todos` · `replay`) · `data/notebook-notes.json`(`ui` · `notes` · `clues`). 저장 칸 `GameState.book`(`BookState` = `todos` · `notes` · `seen`, `ensureBook`이 만듦).
| 번호 | 기능 | 내용 |
|---|---|---|
| N1 | 장을 데이터로 | 장면 줄의 `page` 키 → `notebook-pages.json`의 장(`pageDef` · `shownPages`). 장 = 탭(`task` · `member`) · 제목 · 부제 · 색 · 줄(`box: done/empty`, `from` · `before`: 키 줄이 보이기 전에는 `before` 글). 지금 장: `receipt` · `schedule`(손패 오늘 일정, `builtin`) · `link` · `memo`. `book.ts`는 다른 엔진 모듈을 안 불러옴(순환 방지). 관계 값은 정수로(`relInt`) |
| N2 | 수첩 하나로 | 탭 5개 `BOOK_TABS` = 업무 `task` · 멤버 `member` · 관계 `rel` · 기록 `rec` · 대본 `script`. 장면에서 열면 그 장면 장이 맨 앞 |
| N3 | 업무 장부 | `todo.ts`: 장면이 할 일을 키로 적고(`addTodo`, 같은 id는 한 번) 실제로 하면 **공개 칸만 보는 조건식**(`TodoDef.done`, 대본 조건 문법)으로 체크(`syncTodos(st, test)` — 식 풀이는 부른 쪽이 `test`로 넣음). 못 한 일은 다음 날로 넘어가며 `carried` 표시, **벌칙 없음**. 약속용 `finishTodo(st, id)`. 지금 키: `junhee.ask` · `d5.official` · `promise` |
| N4 | 멤버 관찰 노트 | `notes.ts`: `addNote(st, key)`(데이터에 있는 키만 · 한 번만). 장면 끝에서 적히거나, **기억 태그와 묶인 노트**(`NoteDef.mem`)는 `syncMemNotes`가 「그 멤버가 매니저에 대해 가진 기억이 있다」는 사실만 읽고 적음(만료 전만). 글은 고정 문장이라 숨김 값이 안 샘(낱말 시험 포함). 멤버 상세에 `noteViews` |
| N6 | 지난 장면 다시 읽기 | `replay.ts`: 본 장면의 **id와 본 날만** 저장(`markSeen`, 글은 복사 안 함 — 다시 읽을 때 장면 데이터에서 만듦). `seenByDay`가 날짜별 목록. 같은 `VnStage`가 읽기만으로 다시 보여 줌 — **값 · 고른 답 · 봤음 기록을 안 바꿈**. 목록에서 뺄 장면 `replay.skip`(`d1.dm` 등). `book-pages.ts pastScenes`는 원고 전체 대신 실제로 본 장면 · 확정한 선택의 대사만 |
| N7 | 단서 모으기 | `ClueDef`(`id` · `member` · `label`): 같은 `clue` id를 단 노트가 다 모이면(`clueReady`) 장면 조건식 `clue:<id>`가 참 → 「혹시…」 선택지가 열림. 진행은 `clueProgress`(모은 수 / 필요한 수), 멤버 상세에 `memberClues`. 지금 견본은 준희 묶음 하나(`d7.call`) |
| N5 | 일정 고를 때 메모 | 홈 개선안(PR #26) 정리 뒤로 미룸 — **안 만듦** |
| 뺀 것 | N8 직접 메모 · N9 꾸미기 | DEC-153에서 뺌 |
| 연결 | 업무 탭 오늘 마감(`book-pages.ts dueToday`: PULSE 검수 · 게시 마감) · 말 리뷰 근거(`knownSources`, §55) |

## 48. LINK 멤버 사연 · 연락 습관 · 상태 보고 묻기 — `src/core/link-status.ts` (DEC-149 ②)
기획 `07-ideation/link-status-story-2026-12-13.md`. 값 `rules.linkStory`(가안), 글 `data/chat.json`(`memberArcs` · `memberAsk` · `profiles`, 모두 자리글 → Codex). 난수 없음: 이름 + 날짜 해시(같은 판 = 같은 결과). 숨김 값은 글 · 화면에 안 냄. 경계심은 「막는 말」 조건에만 씀(묻기가 막힌다는 사실이 신호).
| 항목 | 내용 |
|---|---|
| ① 상태 문구 | 멤버별 풀(`memberPool(member, band)`)에서 프로필 상태 한 줄. 사연이 진행 중이면 `maProfile`이 사연 단계 문구 · 사진을 대신 읽어 줌 |
| ② 멤버 사연 4개 | 네 줄기(DEC-149 확정): `ma:T01` 프사에 내가 없다(태건) · `ma:T02` 말씀드리기 목록의 마지막 한 줄(승재) · `ma:T03` 엄마가 먼저 안다(도하) · `ma:T20` 첫 번째는 아무도 모른다(준희). 단계 4개(`stage` 1~4, 4 = 풀림), 갈래 열쇠(`maKeys`가 DAY 1~4 대본에서 고른 답 `tutFlags`를 읽어 `keys`로), 풀리면 선택 자리(`maChoice`, 태건 「비용을 나눈다」 · 도하 「동선 · 안무를 조정한다」 — 지금은 고른 값만 기록)와 교차 언급(`cross`). 사연이 진행 중인 멤버에게는 공통 사연(`arcs`)이 안 걸림(`maActive`) |
| 진행 | `maTick(st, R)`가 하루 한 번(아침 뽑기, `ch.maDay`): `arc.startDay`(DAY 5, 내부 `st.day + 1 ≥ 5`)부터 사연 깔기 → 날이 찬 사연 한 단계씩(`arc.gap` 2~3일 간격 · `holdDays` 5 · `pairWaitDays` 4 · `choiceWaitDays` 4 기다린 뒤 한도) → 교차 언급 → 짝 풀림. 동시에 3단계 이하로 진행 중인 사연은 `maxMid`(2)개까지(`midCount`). 상태 진행은 `GameState.chat.marcs[사연 id]`(`MemberArcState`) |
| ③ 상태 보고 묻기 | 프로필 카드를 연 날(`noteCardOpen` → `ch.viewed`)에 그 멤버 상태가 오늘 바뀌었으면(`statusAskReady`, `ask.fromDay` 5부터) LINK에서 「묻기」가 열림. `statusAskReply`: 경계심이 `high`면 **막힘**(그날 밤 화제를 돌리는 톡 예약 가능, `memberAsk.blockedFollow`) · 사연 단계면 일부 털어놓고 한 단계(`tryAdvance(…,'ask')`) · 평소면 짧은 잡담(`memberAsk.normal`) |
| ④ 연락 습관 | 멤버별 `habit`: 시간대 창 `window`(분) · 뽑기 시간대 가중 `draw`(`morning` · `slot` · `night`) · 선톡 빈도 `rate` · 형식 비율 `fmt`(`photo` · `voice` · `burst` · `long`). `habitAt`이 도착 시각, `habitFormat` · `habitLines`가 줄 모양을 정함. 승재(T02)는 아침형 · 긴 글, 준희(T20)는 밤 · 연달아 짧게 · 가끔 음성 |
| ⑤ 단계 오름 선톡 | `noteStage`: 처음 본 관계 단계를 기준으로 그보다 오르면 그 멤버가 선톡 한 번(`stagePush.fromDay` 5, 첫 주 대본 중에는 조용히 미루고 나중에 지금 단계 몫으로 한 번). 준희의 매니저 저장 이름(하트 이름)도 단계로 바뀜(`savedName`, DEC-154) |
| 하트 | `heart.byStage`(`[0,1,2,3,4]`) · `dropByGuard`(경계심 low 0 · mid 1 · high 9): 프로필 하트 수 계산 |
- 같은 사연 · 선톡이 PULSE(글) · BUZZ(제목) · LINK(사적 씨앗 줄)에 다르게 남는 길(`FeedSignal`)은 §28 쪽.

## 49. LINK 첫 팀 화법 · 호칭 — `src/text/link-voice.ts` · `data/link-voice.json` (PR #33 첫 팀 화법 V5.1)
기준: `04-scenario/first-team-character-bible.md`. 값 `rules.linkVoice`(가안). 첫 팀 4명(`firstTeam` T02 · T01 · T03 · T20)에게만 적용(`isFirstTeam`). 화법 같은 숨김 값을 읽지도 글자로 내지도 않음. 난수 없음 — 호출 쪽이 시드로 `roll`을 넘김.
| 항목 | 내용 |
|---|---|
| 호칭 허용(플레이어가 정함) | `AddrPref`(`GameState.addr[멤버]`): `call` = `none`(안 씀) · `outside`(회사 밖에서만) · `allowed`(늘) + `banmal`(반말 허용). **호칭과 반말은 따로 합의**. 철회는 `none`으로 돌림(관계 불이익 없음). 기본 `DEFAULT_PREF`(none · false) |
| 호칭 고르기 | `addressOptions(id, ctx, R)`: 발화 맥락 `AddressCtx`(채널 `dm` · `group` · `face` · `official` · 직접 부르기 / 제삼자 · 관계 단계 0~4 · 허용 범위 · 회사 밖 여부 · 매니저 성별 · 이름 · 톤 `plain` 등 · 호칭이 필요한가 `need`)로 `addressWeights`(후보 + 비중 `w` + 조건 `when` 낱말: `name` · `face` · `link` · `third` · `plea` …)를 거르고 비중을 다시 맞춤. 단계가 `privateMinStage`(2) 미만이면 사적 호칭 없음, 제삼자 호칭은 `thirdMinStage`(3)부터, 비중 가중은 `weightStage`(4). `pickAddress`가 한 마디를 고름(`''` = 생략 — 호칭 횟수를 맞추려 이름을 반복하지 않음). 카드가 쓰는 기본은 `cardAddress`(비중 안 씀) |
| 멤버끼리 | 나이로만 방향(`direction`: 청자가 위면 older). `callMember`: 위면 「형」(여럿 · 단톡이면 「이름 형」), 아래면 「이름야/아」(`vocative`). 말높이 `levelTo`: 동생은 모든 형에게 해요체, 형은 동생에게 반말. DAY 4 전후 동일. 랜덤 단톡은 [배역, 반말, 존대, 청자]로 작성하고 청자 *는 참여 멤버 전체를 가리킨다. 한 명이라도 존대 대상이면 전체에게 존대한다. |
| 글 검사 | `addressViolations(speaker, text, cast)`: 아래가 위를 이름 + 야/아 · 씨로 부름 · 위가 아래를 「형」으로 부름 · 도하의 `ㅎㅎ` 같은 위반을 찾음(데이터 · AI 답 점검용) |
| AI 지시문 | `aiGuide(st, id, ctx, R)`: 열린 개인방의 한 멤버용 지시문 줄(`link-voice.json`의 `common` · `limits` · `members` · `listener`). 계정 정보 · 내부 수치 · 비중표는 담지 않음. 모델이 붙기 전이라 **글만 만들고 아무도 안 부름**(§45) |
- 시험 `tests/link-voice.test.ts`. LINK 사연 시험은 `tests/link-status.test.ts` · `link-events.test.ts`.

## 50. 수첩 관계 지도 — `src/ui/notebook-view.ts relMapView` · `src/core/relsnap.ts` · `data/relmap.json` (DEC-150 U7)
수첩 「관계」 탭(§47 N2)이 쓰는 지도. 시험 `tests/relmap.test.ts` · `notebook-view.test.ts`. 글 · 선 모양 · 기준은 `data/relmap.json`(가안, 글은 Codex). **공개 세 값(호감도 · 신뢰도 · 경계심)과 단계 이름만** 읽음(숨김 값 낱말은 데이터에도 없음).
| 항목 | 내용 |
|---|---|
| 자리 | 가운데 = 매니저(「나」), 멤버 n명은 원 위(`ringPoints`: 4명이면 네 모서리, 오른쪽 위부터 시계 방향). 오른쪽 위 구석은 「회사」 칸. 숫자 칸 위치 `numSideOf`(맨 위 줄은 왼쪽 옆) |
| 선 | 매니저 ↔ 멤버는 곧은 선, 멤버 ↔ 멤버는 바깥으로 휜 곡선(가운데를 지나는 쌍은 한쪽 옆으로 28 휨). 단계 이름 칩은 겹치지 않는 자리를 순서대로 찾음(`pickChip`). 선 색 · 굵기 · 점선은 단계마다 `stages.mgr`(유대 · 존중 · 애착 · 무관심) · `stages.pair`(골든 듀오 · 소울메이트 · 라이벌 · 비즈니스) · `none`(분류 전). 단계는 `rel.high`(분류 뒤)일 때만 |
| 이번 주 변화 | `RelSnap`(`GameState.relSnap`): 주 시작 때의 공개 값 · 단계 이름만 보관(`takeRelSnap`; 콤비 · 크랙 · 충성은 안 담음). `rollRelSnap`이 하루가 넘어간 뒤 부르고, 주가 바뀌었거나 보관본이 없으면 새로 담음(같은 주에는 그대로 = 멱등). 화살표: 매니저 선은 점수 `mgrScore` = (신뢰도 + 호감도 − 경계심) ÷ 2가 주 시작보다 `arrow.min`(3) 이상 오르면 ↑ · 내리면 ↓, 멤버 쌍은 단계 순서 `rank`가 오르면 ↑ · 내리면 ↓ |
| 목록 보기 | 지도 위 「목록으로 보기」 전환 · 선이나 얼굴을 누르면 자세히. 글 `relmap.json text` |

## 51. 실력 등급 9단 · 표시 1,000점 — `src/core/grade.ts` · `points.ts` (DEC-155, DEC-108 확장)
상태 **가안**(DEC-155). 값 `rules.notebook.skillGrade` · `rules.studio.pointScale`. 시험 `tests/grade.test.ts`.
| 항목 | 내용 |
|---|---|
| 표시 점수 | 내부 실력(0~100) × `pointScale`(10)을 반올림한 **정수 점수**(`points(v, R)`) = 화면에 보이는 1,000점 만점. 내부 값은 그대로 두고 표시 층에서만 곱함(DEC-155 ①) |
| 9단 | `SKILL_GRADES` = F · E · D · C · B · A · S · SS · SSS. 아래 경계(`skillGrade` 값, 점수): F 0 · E 100 · D 200 · C 350 · B 500 · A 650 · S 800 · SS 900 · SSS 1000(= 내부 100, 만점). `gradeOfScore(score, floors)`는 **반올림한 점수로** 가름 — 650으로 보이면 늘 A(경계에서 점수와 등급이 어긋나지 않음). `skillGrade(value, floors, pointScale)` = 내부 값 → 등급. `nextGrade`는 다음 글자(최고면 `null`) |
| 팀 등급(별개) | `ratioGrade(팀 본업 평균 ÷ 평가 기준, edges)` → S · A · B · C · D 5단(홈 상단). 실력 등급과 이름이 겹쳐도 **별개** |
| 쓰는 곳 | 수첩 능력 줄(`Notebook.tsx`) · 연습 결과 화면(`practice-result.ts`: 연습 전 → 후 등급 · 점수, `gradeOfScore(before…)`) · 멤버 이야기 카드(`MemberTakes.tsx`) |
| 성장 태그 | 연습 결과 능력치 줄에 정체 · 성장 · 급성장(`practice-result.ts growthTag`). 기준 `rules.practiceTags` = 성장 `steady` 4점 · 급성장 `rapid` 22점(표시 점수 기준, 성장 계산과 독립). DEC-155에는 17로 적혔지만 **DEC-158이 22로 올림**(DEC-157 평일 성장 ×1.3 뒤 급성장이 20%로 늘어 다시 10%대로) |
| 같이 바뀐 것(DEC-155) | 고정 4인 시작 실력 28개 다시 배분 · 첫 주 연습 성장 배율 0.2 · `basePerSlot` 11 · 의욕 배율 0.5~1.5 · 900점 위 ×0.7 · 매혹 현장 · 촬영 · 팬 업무 ×2.2 · 휴식 체력 +12 · 대중 인지 주 4% 감소 등. 값은 `rules.growth` · `fieldFactor` · `company` · `activity` 쪽(각 `source`에 근거). 균형 시뮬 결과는 §56 |

## 52. 첫 주 튜토리얼 B — `src/core/tutorial-b.ts` · `first-week08.ts` (DEC-100 · 156)
새 저장(fixed4)의 첫 7일 장면(§31)을 **원본 대본을 안 고치고 완결된 에피소드 단위로 다시 묶은 판**. 저장에는 진행 표시만 남김: `GameState.firstWeek08`(`FirstWeek08`: `edition 'B'` · 둘째 날 흐름 `day2` · `practiceAnswer` · `reference` · `video` · `draft` · `review` · `decision` · `personal[]`(주말 4칸 이름) · `weekend`).
| 항목 | 내용 |
|---|---|
| 시작 | 프롤로그 마지막(`Opening.tsx`) → `act.tut.finishPrologue(x)`가 참이면 `beginTutorialB` → `beginWeek08(s, F, 'B')`: DAY 1(`s.day === 0`)이고 대본이 있을 때만, `calendar`를 `day0Weekday: 0`(월요일 시작)으로 세움. 두 번 시작 안 됨 |
| 짧은 소개 | `shortIntro(s)` = 판 B이고 건너뛰기 · 팁 끔이 아닐 때. `firstContact`: 새 저장(`firstWeek08`)의 첫날 밤에 `s:d1.leave`는 했고 `s:d1.group`은 안 한 경우. 짧은 소개와 「첫 일정 잡기」 뒤 자유 편성 모두 준희 첫 연락 · 단톡 초대를 LINK 탭 안에서 읽고, 그동안 `endDay`는 막힘 |
| 부분 장면 | `extras` 5개(`b.age` · `b.handover` · `b.ticket` · `b.mirror` · `b.drama`)는 원본 장면(`source`)의 줄 구간(`from`~`until`)을 잘라 만든 곁가지(`sideScene`). `editScene(sc, scenes, practiceV2, day2)`가 id별로 B판용 줄 · 날 · 시각 · 끝 버튼을 바꿈(예 `d1.meet`은 26줄까지, `d2.office`는 07:55 시작, `d2.doha`는 DAY 4로 옮기고 끝 버튼 「LINK 열기」) |
| 둘째 날 | 오전 합동 연습을 주간표에 넣어야 외부 제안을 받음. `postLock(s)`: `day 0` → `'day2'`, `day 1`에 오전 칸이 합동 연습(`opening.fixed4.jointTask`)이 아니면 `'joint'`, 아니면 `null`(건너뛰기 · 코치 끔이면 잠금 없음). `afterJoint`: 합동 연습이 3시간 만에 끝나도 다음 제안은 오후 칸에 표시. `placeJoint`: 첫날 두 칸 고정 · 오후 합동은 추가 제안을 소비하지 않음 |
| 공개 글 단계 | 팀 소개 글 흐름(`draft` `team`/`profile` · `review` · `decision` `keep`/`posted`)을 `introReady`가 「4일차 이후 · 주말 아님 · 아직 안 올림」일 때 열음. `materialLabel`(단체 연습 영상 / 프로필 4장) · `introCopy`(「`그룹명`입니다!」 또는 이름 줄) |
| 주말 | `firstWeekend(s, day)`: 첫 주(`day < 7`)의 토 · 일. `prepSeason(s)`: 첫 주 뒤 · 데뷔 전 · 활동기 = **데뷔 준비 주간** — 평일 성장 보전 배율(`growth.prepWeekday` 1.3, DEC-157)이 붙는 시기. 주말 규칙은 §54 |
- 시험 `tests/tutorial-b.test.ts` · `first-week08.test.ts`. 둘째 날 합동 연습은 `core/day2-practice.ts`, 멤버 한마디는 `first-takes.ts`, 화면은 `ui/FirstWeek08.tsx`(`FirstGrid` · `Weekend08` · `Pulse08`).

## 53. 주간 계획 — `src/core/week-plan.ts` (DEC-157, Codex #44~#47)
주간표(Studio, §41)에서 **한 주 일정을 미리 짜고 지키면 보상, 바꾸면 비용**. 값 `rules.weekPlan`(가안). 시험 `tests/week-plan.test.ts` · `week-run.test.ts` · `weekend-room.test.ts`. **7차 밸런스에서 `rules.weekPlan` 값은 안 건드림**(`claims.md`).
| 항목 | 내용 |
|---|---|
| 상태 | `StudioState.plan`(`WeekPlan`): `original`(확정 때의 칸별 일 `Slots`) · `edits`(바꾼 기록) · `freeUsed` · `excluded`(빼는 칸) · `completed`(원안대로 끝낸 칸) · `orders`(오늘 칸별 실행 순서) · `gains`(오늘 연습 성장) · `closed` · `weekdaysOnly` |
| 확정 | `confirmWeek`: 아침 · 주간 모드가 아님 · 오늘 안 시작 · 화면 편집본이 지금 상태와 같을 때(`unchanged`)만. 칸 키 = `일-am/pm`. 14칸(주말이 개인 일정인 주는 평일 **10칸**)을 다 채워 확정하면 동선(`route`) 경험 +`routeXp`(1) |
| 변경 비용 | `editCost(s, w, next, R)`: 바꾼 칸(`changes`)마다. **2026-12-17 매니저 개인 기력 폐지** — 기력 비용(`energyToday`·`energyTomorrow`·`freeToday`)과 「기력 부족」 거절은 없다. 남은 것은 빠진 멤버의 의욕 −, 이미 받은 제안을 취소하는 위약금(`cancelWon`) + 그 일 거래처 실적 −`clientLoss`(`recog.clients`), 카드는 `declined`. 위약금 · 일정 비용이 모자라면 `error` 글 |
| 저장 | `saveEdit(s, w, next, R)` = **편성 · 제안 수락 · LINK 응답의 공통 확정 지점**(예 §54 주말 초대, `weekly-link.ts`). 오래된 편집본은 「일정이 바뀌었어요」로 거절, 같은 변경은 한 번만(`award` 이벤트 id `week-plan:edit:…`). 변경 기록은 `edits`에 쌓이고 그 칸은 `excluded`에서 빠짐 |
| 이행 추적 | `trackOrders` · `countOrder`: 칸의 일이 **원안과 같고 한 번도 안 바꾼** 칸만 `orders`에 올라 끝나면 `completed`에 들어감. 연습류(`practice_` · `train_` · `lesson_`) 결과에서 늘어난 능력은 `gains`에 모음 |
| 보상 | 하루 끝 `settlePlan`: 오전 · 오후 **원안을 다 이행**하면 그날 연습 성장 × `growth`(0.05) 추가(`practice:날`). 주 마지막 날(`day % 7 === 6`) `planScore`(완료 칸 ÷ 센 칸, 뺀 칸 제외): `threshold`(0.8) 이상이면 전원 신뢰도 +`rapport`(1), 전부(1.0)면 동선 경험 +`routeXp`(1) |
| 주말 | `personalDay(s, day)`: 첫 주 뒤(`day ≥ 7`) · 데뷔 전 · 활동기 · 토 · 일 = **매니저 개인 일정**(멤버 연습 없음). 그 주 계획은 `weekdaysOnly`(평일 10칸만 셈). `finishPersonalDay`가 그날을 밤으로 넘긴다 — **2026-12-17(DEC-173) 빈 칸은 비운 채로 둔다**(옛 `휴식` 기본값 없음, 보상 없음). 주말 활동 종류는 §54 |
- 매니저 학습 한 칸 경험 `studyXp`(0.5, DEC-157 ③ — 한 능력 3레벨까지 약 10주), 외출 `outingXp`(0.2), 만남 `meetingXp`(0.3).
- 시뮬은 실제 화면 흐름 없이 근사: `tests/grade-sim.ts`의 `SIM_PLAN=1`(§56).

## 54. 주말 · 매니저의 방 — `src/core/weekend.ts` · `weekend-research.ts` · `src/ui/PersonalWeekend.tsx` (DEC-157 · Codex #54 · #55)
주말(첫 주 토 · 일, 그리고 데뷔 준비 주간 토 · 일)은 **멤버 일정이 없고 매니저 개인 일정**. 하루를 반나절 두 번(am · pm) 고른다. 상태 `FirstWeek08.weekend`(`WeekendState`: `day` · `am` · `pm` · `selected` · `result`). 값은 `rules.weekPlan`(§53 끝 줄), 글 · 그림은 코드 안 + `data/` 쪽.
| 탭 | 활동 | 보상 |
|---|---|---|
| 0 바깥 `places` | 음반점(기획) · 독립 서점(언론) · 영화관(중재) · 동네 빵집(정신) | 해당 매니저 기술 경험 +`outingXp`(0.2) |
| 1 공부 `studies` | 공연장 답사 · 건강 관리 세미나 · 보컬 수업 참관 · 계약 실무 스터디 (2026-12-17 「인물 인터뷰 분석」은 기본 목록에서 뺌 — `observe` 기술·진행 기록은 보존) | 매니저 기술 5종(`route` · `health` · `coach` · `negotiate` · `observe`) 경험 +`studyXp`(0.5) — `completeStudy`가 한 번만(이벤트 id `week-plan:study:…`) |
| 2 만남 `people` | 방송 작가 한유리(network) · 안무가 강재욱(coach) · 헤어 디자이너 윤세진(coord) · 영상 감독 최현우(plan) | 기술 경험 +`meetingXp`(0.3). 금요일 LINK 초대(`weekendInvite`, 주마다 사람이 돌아감 `(주 번호 + 3) % 4`)를 수락해야(`answerWeekend`, `saveEdit`로 토요일 오후 칸에 넣음) 정해진 약속이 됨 — 이미 잡힌 약속은 안 덮음 |
| 3 자료 `files` | 말 리뷰 근거 자료(`availableSources` 중 아직 못 찾은 것, §55) | `recordSource`가 수첩에 `review:<id>` 노트로 기록 — 줄 번호(`line`)가 맞아야 함. 결과 글 「수첩에 기록」 |
**기력·쉼 탭 폐지(2026-12-17)**: 주말은 4탭 × 4활동. 쉼 탭과 매니저 기력 회복은 없고, 비우려면 「☾ 비워 두기」(`IDLE_ID='free'`, 개인 시간)를 쓴다.

| 규칙 | 내용 |
|---|---|
| 하루 흐름 | **DEC-173: 본편 주말은 하루 한 가지**(`doActivity`가 오전에 고른 활동으로 그날 오후까지 채움 · 칸 키 `<날>-am`). 첫 주 주말(DAY 6 · 7)만 승인된 원고대로 오전 · 오후 두 번. 미리 고르기 `planWeekend(s, R, day, id|null)` · 비우기 `skipDay` · 금요일에 수락한 약속은 비우거나 다른 활동으로 덮지 못함(`inviteConflict`, LINK에서 「약속으로 바꾸기」로만 교체). 옛 설명: `selectActivity` → `doActivity`: 한 반나절에 하나, 오전을 하고 나서야 오후. 이벤트 id `weekend:날:am/pm`로 **한 번만**(`processed`). 하고 나면 주간표 `personal` 칸에 이름을 적고 첫 주면 `firstWeek08.personal[]`에도. 약속(`meeting`)이 잡힌 칸은 그 사람만 고를 수 있음. 오전에 영화관을 골랐으면 오후 힌트가 「오후 상영이 곧 시작된다」로 바뀌는 식의 짧은 이어짐 |
| 열리는 때 | `allowed`: 오늘이고 · 첫 주 주말이거나 `personalDay` · 아침 · 실행 중 아님 · 큐 비었음 · 이 반나절 차례일 때만 |
| 자료 탐색 | `weekendResearch(s, F)`: 주말이면 `{found, total}`(찾은 자료 수 / 전체) — 말 리뷰 화면(`WordReview.tsx`)이 「주말에 더 찾아볼 수 있어요」 안내에 씀 |
- 첫 주 주말 · 평일은 **같은 `StudioState`**를 씀(`draft`). 데뷔 뒤에는 주말이 개인 일정이 아님.
- **WeekGrid**: 평일 10칸(월~금 × am · pm) + 주말 개인 일정 4칸이 한 표(`ui/WeekGrid.tsx`, `week-grid.ts timetable` · `dayJobs`). 모바일 폭 화면 검사는 `tools/layout-check.mjs`(§17).

## 55. PULSE 말 리뷰 — `src/core/wordReview.ts` · `src/ui/pulse/WordReview.tsx` (PULSE 멤버 글 검수, DEC-087 확장)
기존 PULSE 멤버 글 검수(`feed.ts reviewDraft`: `ok` 그대로 게시 · `fix` 고쳐서 게시 · `block` 막기, 값 `rules.feed.review`)에 **「근거를 대조해 고치는」 단계**를 붙인 것. 원고 · 근거는 `data/feed.json drafts`(48개) · `data/review-sources.json`(근거 자료: `id` · 제목 · 보낸 이 · 메모 · 인용 · 정답 줄 번호 `key`, 멤버 전용이면 `member`).
| 항목 | 내용 |
|---|---|
| 근거 모으기 | 근거 자료는 **먼저 알아야** 씀. `recordSource(s, id, line)`: 정답 줄(`key`)을 맞게 고른 때만 수첩 노트 `review:<id>`로 적음(§47 N4와 같은 칸). 알아내는 길은 주말 자료 탐색(§54) 등. `recorded` · `availableSources`(그 멤버가 내 팀에 있어야 함) · `knownSources`(수첩 「기록」) |
| 대조 | 고치려면(`choice 'fix'`) 원고의 **단어 하나를 근거와 맞춰** 지목(`Proof` = 단어 번호 `index` + 근거 `source`). `matches(s, uid, proof)`: 그 근거를 알고 있고, 그 단어가 원고의 `words`(위험 단어) 중 하나여야 참(구두점은 뗌). 컷 사진 원고(`cutId`)는 `index -2` + `bibleEntry(cutId).evidence` + 승인된 수정안(`approvedRevision`)이 있어야 함. 대조 없이 고치면 「수첩에서 근거를 먼저 대조해 주세요」 |
| 제출 | `submitReview(s, R, uid, version, choice, proof)`: `revision(s, uid)`가 화면 판과 다르면(원고가 바뀜 · 이미 처리됨) 거절. 통과하면 `reviewDraft`(관계 · 여론 · 사건은 §28) 호출, 보류 기록(`heldReview`)은 비움. 자동 시험 · 밸런스 시뮬의 **자동 정산**(`reviewDraft(…, auto = true)`, 관계 변화 0)과 구분되는 플레이어 확정 경로 |
| 보류 | `holdReview`: 읽던 위치(`scroll` · `index`) · 고른 근거 · 선택을 `task.heldReview`에 임시 저장(원고 판이 같을 때만). `reviewNotice`: 마감이 지나 **자동 공개**됐거나 이미 처리했거나 원고가 바뀐 경우 글 |
| 줄 나눔 | `reviewLines`: 단어의 **원문 인덱스를 줄바꿈과 무관하게** 유지(`drafts[].breaks`로 줄을 나눔). 고친 글과 원문의 앞 · 뒤가 같으면 사이를 교체 부분(`replacement`)으로 보여 줌 |
| 마감 · 기록 | `dueReviews`: 오늘까지 열려 있는 검수. 수첩 업무 탭 오늘 마감(`dueToday`)에도 올라감 |
- 시험 `tests/word-review.test.ts` · `weekend-research.test.ts`. 시뮬은 `SIM_SOCIAL`(§56)이 사람 대신 정산.

## 56. 밸런스 시뮬 — `tests/grade-sim.ts` · `grade-sim.print.test.ts` (DEC-155 · 157 · 158 · 159 진행 중)
시험 전용. 고정 4인 새 저장(`newOpeningGame(seed, R, F, 'fixed4')`)을 시작해 손패 하루 → 데뷔 평가 → (선택) 1년까지 돌려 표를 만듦. 엔진 난수와 플레이어 흉내 난수는 따로(`debut-sim`과 같음). 평소 `npm run check`에서는 **건너뜀**(`it.skipIf(!ENV.GRADE_SIM)`).
| 환경 변수 | 뜻 |
|---|---|
| `GRADE_SIM=시드 수` | 켬. 시드 = `100 + (FROM + i) × 7`, 기본 40판 |
| `GRADE_SIM_YEAR=날` | 데뷔 뒤 그 날까지 이어서 돌림(360이면 1년 · 시상 · 탈퇴 · 1위 · 돈). 없으면 140일 안에서 끝 |
| `GRADE_SIM_OUT=파일` | 결과 JSON 경로(기본 `/tmp/grade-sim.json`). 표 만들기는 `tools/year-report.mjs` |
| `SIM_PLAN=1` | 주간 계획 보상 근사(§53): 계획대로 한 날(85%) 그날 늘어난 능력 × `weekPlan.growth`, 주가 넘어갈 때(80%) 전원 신뢰도 +`weekPlan.rapport`. 현장 일 성장에도 붙어 실제보다 조금 후함 |
| `NO_WEEKEND_REST=1` | 옛 방식 — 데뷔 전 주말에도 멤버가 일함. **기본은 주말 휴무**(DEC-157, 실제 게임처럼 매니저 개인 일정) |
- 방식 4개(`SimStyle`): `practice` 연습만 · `mixed` 섞기 · `field` 현장만 · `neglect` 연습만 + 쉬는 날 · 돌봄 · 급한 일 없음.
- 결과 `GradeRun`: 첫 주 등급 오름 · 28일 성장 태그 도수 · 평가 통과 · 탈퇴 · 데뷔 날 · 순위(첫 1위) · 시상 · 연말 실력.
- **7차 밸런스 작업 브랜치에만 있는 것(이 브랜치에는 아직 없음)**: `GRADE_SIM_FROM`(시드 나눠 돌리기) · `GRADE_SIM_STYLES`(방식 고르기, 쉼표로) · `SIM_TUTB=1`(튜토리얼 B 첫 주, §52) · `SIM_SOCIAL=1`(LINK 보컬 요청 · PULSE 말 리뷰, §55) · `SIM_EDIT=1`(주간 일정 변경 비용, §53) · 체크포인트 측정(돈 · 매니저 기술 · 관계 · 등급 · 인지도 문 · 승급) · `07-ideation/balance-targets-2026-12-14.md` 목표표(1년차 200판 · 2~5년차 60판). 합쳐지면 이 표에 올릴 것.
- 가장 최근 결과(DEC-158, 60시드 × 360일 섞기): 평가 59 · 60 · 55/60 · 데뷔 83일 60/60 · 탈퇴 2/60 · 1년 안 첫 1위 49/60 · 시상 65%(DEC-157). **DEC-159에서 여론 · 인기 · 팬덤 · 관계 · 체급 비용을 다시 맞추는 중**이라 이 숫자는 곧 달라질 수 있음 — 최신은 balance 목표표와 `decision-log.md`.

## 57. 주간 일정 A+B — `src/core/week-blocks.ts` · `week-auto.ts` · `src/ui/WeekBlocks.tsx` · `WeekRunSummary.tsx` · `week-run.ts` (DEC-173)
본편(2주차부터)과 자유 편성 첫 주의 주간표는 **평일 3블록**(월·화 / 수·목 / 금)과 **주말 2일**(토 / 일, 하루 한 가지)로 짠다. 내부 저장은 그대로 `StudioState`의 10칸(`calendar` · `afternoons`) — 블록은 화면 단위이고 `assignBlock`이 칸마다 `arrange(…,'all',job)`을 불러 같은 활동을 채운다. 시험 `tests/week-blocks.test.ts` · `weekend-room.test.ts` · `no-manager-energy.test.ts`. 값 `rules.weekBlocks`(모두 가안, source 있음).
| 항목 | 내용 |
|---|---|
| 블록 | `BLOCKS`: `mt`[0,1] · `wt`[2,3] · `fr`[4]. 지난 날 · 고정 칸(`pinned` · 녹음 날 분기 · 이미 시작한 날)은 건너뛰고 `skipped`로 알림 |
| 활동 20종 | `ACTS` 5분류(`BLOCK_CATS` 연습 · 단체 훈련 · 콘텐츠 · 외부 활동 · 휴식) × 4. 실제 업무로 이어지는 것만 열림 — 연습(`train_solo` 멤버별 묶음) · 집중 레슨(`lesson_ext` 한 명 + 나머지 `train_solo`, 돈 · 한도 잠금) · 특기 훈련(가장 높은 종목) · 모의 평가(`train_solo weak`) · 합동 연습 / 안무 합(`train_team4` free / order) · 라이브 연습(`practice_group routine`) · 무대 리허설(`song_rehearsal`, 제안이 있을 때만) · 자체 콘텐츠(`pr_fan letter`) · 숏폼(`train_variety camera`) · 숙소 휴식(`rest_dorm`) · 자유 시간(`sched_rest half`) · 단체 회식(`care_dinner`) · 근교 여행(`rest_out out`). **연결할 업무가 없는 화보 · 라이브 방송 · 외부 활동 4종은 잠그고 이유를 보여 준다**(`text.card` · `text.external`) |
| 개인 연습 | `GameState.practiceFocus`(멤버 ID → `vocal` · `dance` · `rap` · `charm`). 없으면 `rules.weekBlocks.defaultFocus`(T01 댄스 · T02 보컬 · T03 매력 · T20 랩, 시안 초깃값) → 그것도 없으면 가장 높은 종목. `savePracticeFocus`만 저장(잘못된 값은 거절). 매력은 `train_solo` 방식 `charm`(성장 축 `allure`). 이미 배정 · 실행한 칸은 바뀌지 않고 다음 배정부터 적용 |
| 효과 문구 | `effectOf`: 업무 정의(`success` + 방식 `always`)에서 성장 · 팀워크 · 팬덤 · 인지도 · 호감도 · 멘탈과 체력 · 비용을 읽는다. 문구만으로 없는 효과를 약속하지 않는다 |
| 묶음 검사 | `studio.ts issue`: `SOLO_GROUP`(train_solo · lesson_ext · pr_fan letter · train_variety camera · sched_rest half)끼리 멤버가 겹치지 않는 동시 묶음 허용, 함께 도는 일은 주 업무보다 길 수 없음. `weekBlocks.extraTasks`(train_team4 · song_rehearsal · rest_out)는 본편 평일에만 추가 허용 |
| 자동 진행 | `act.week.run(st, canAdvance)` → `runWeekdays`: 아침이면 시작 → `finishAll` → 밤이면 `endDay`를 금요일 밤까지 되풀이. 멈춤(`AutoStop`): `tutorial` · `weekend` · `unconfirmed` · `invite`(금요일 주말 약속) · `morning`(아침 창) · `scene`(장면 · 현장 · 약속 · 회복) · `incident`(막는 사건) · `mission` · `choice`(체크인 · 녹음 날 분기 · 카메라 칸) · `empty` · `blocked` · `event` · `vigor`. 멈춘 뒤 HOME 「평일 일정 이어 가기」 또는 밤 정산의 「하루 마치기」가 남은 날을 이어 간다(`DayHand finishDay`) |
| 결과 | `StudioState.runLog`(`from` · `to` · `stop` · 시작 직전 `snap`) → `WeekRunSummary`: 자금 · 팬덤 · 업무 수 합계, 멤버별 능력 · 체력 변화, 날짜별 기록. 닫으면 `act.week.seen`. 같은 주에 이어 가면 기록을 이어 붙임 |
| 중복 방지 | 업무 결과 · 보상은 기존 하루 판정(`act.start` · `finishAll` · `endDay`)을 그대로 거치므로 지급 지점이 하나. 주말에서 다시 불러도 상태가 바뀌지 않음(테스트: 재접속 뒤 `serialize` 동일, 결과 id 중복 없음). 계정 활력은 새 주 첫날(`day % 7 === 0`)에만 쓰이며 자동 진행은 주말에서 멈추므로 주 안에서 추가 차감 없음 |
| 저장 | `SAVE_VERSION` 15(개인 기력 삭제) → 16(`practiceFocus`) → 17(효과 없어진 행동 삭제, DEC-177). 15 · 16은 판 번호만 올림(배포 전 정책). 17은 옛 값(`career.delegated` · `authority`, 시설 `staff`, 공백기 칸 `p_rest` · `p_family`)을 버림 |
| 효과 없어진 것 삭제(DEC-177) | 기력 폐지로 효과가 0이 된 공백기 행동 `p_rest`(휴식) · `p_family`(가족 · 친구 만나기), 사무실 업무 위임(`delegate` · `takeBack` · `freedMinutes` · `skillGainMult` · `staffAbility`, `managerCareer.delegation`), 승진 뒤 「인상 대신 위임 한도 +1」(`showOperations.delegation`), 스태프 채용(`companyGrowth.facilities.staff` · `staffSlots` · `staffCount`)을 데이터 · 엔진 · 화면 · 테스트에서 지움. 구조조정의 「스태프 한 칸 비우기」(고정비 절감)는 다른 기능이라 둠. 기력 비용이 유일한 대가였던 방식도 뺌: `act_card_teaser` filter · `pr_fan` qna · `field_escort` room · 악플 대응 `report`(`TrollChoice`) |
- 첫 주(튜토리얼, DAY 0~6)는 승인 원고 때문에 기존 칸별 표(WeekAC)와 주말 오전 · 오후를 유지한다. 블록 화면의 「칸별 편집」과 반복 편성(`week-repeat.ts`)은 DEC-340에서 없앰. `WeekAC.tsx`에는 첫날 안내와 오후만 고르는 날의 `WeekOverview`와 `slotArt`만 남음.
- **DEC-340 챙기기 · 오전과 오후 · 사무실에 남기**(시험 `tests/week-care.test.ts`): 챙기기 다섯 가지는 `core/care.ts`, 화면은 `ui/CarePick.tsx`. 한 칸에 챙기기를 대표로 두고 나머지 멤버의 각자 연습을 묶으며, 묶음의 시간은 가장 긴 일에 맞춘다(`studio.ts`). 「사무실에 남기」(`week-plan.ts stayAtDesk`, `ui/DeskStay.tsx`)는 보고서나 모니터링을 오늘 연습에 붙이고, 확정한 주의 잠금과 바꾼 횟수는 건드리지 않는다. 참관은 남아 있지만 능력 +40은 없다.
- **DEC-341 직접 본 장면 · 방문 약속**(시험 `tests/seen-moments.test.ts`): 기록의 모양 · 답장 · 장면 화면은 `core/seen.ts`, 밤마다 고르는 일은 `core/seen-night.ts`(`game.ts`의 `chatPulse`가 LINK보다 먼저 부름). `chat.ts` · `link-life.ts`는 가벼운 `seen.ts`만 불러야 한다. `seen-night.ts`는 `studio` · `morning-detail`을 물고 있어 거꾸로 부르면 순환이 생긴다. 하루에 여러 번 불러도 `seen.judged`로 밤에 한 번만 정한다. 저장 형식 35, 옛 저장은 빈 기록에서 시작한다.
- **DEC-343 금요일 사진 · 첫 월말 평가의 마지막 장면**(시험 `tests/album.test.ts` · `tests/month-eval.test.ts`): 사진의 후보 · 이름 · 동작 글은 `core/album.ts`, 남기는 때는 `core/friday-bye.ts`(장면 `album`, 하나뿐이면 `startBye`에서 바로). 평가는 `month-eval.ts`의 `staged`가 있을 때만 새 순서(`order` → `monthEvalGo` → `grow` → `cut` → `result`)로 가고, 없는 저장은 예전 길 그대로다. 마지막 장면은 `monthEvalGo`가 `cut`에 굳힌다. 그림은 `ui/Snap.tsx`(무대 `StageCut` 1000×462 · 사진 `Snap` 500×300) 하나가 순서 고르기 · 마지막 장면 · 결과 · 성장 · 비교 · 금요일에 같이 쓴다. 새 장면을 더할 때는 `data/seen-moments.json shots`에 이름 · 동작을, `Snap.tsx cutShot`에 카메라를 같이 넣는다. 밤 연락은 `seen-night.ts monthEnd`. 저장 형식은 35 그대로(전부 없어도 되는 칸).
- **DEC-178 잠긴 카드 열기**(시험 `tests/locked-cards.test.ts`): `rules.weekBlocks.offers.acts`(photo → `field_shoot` · escort → `field_escort` · adshoot → `ad_small`)는 제안 카드로만 여는 활동. `hand.ts blockOfferTask` · `blockOfferExpires`(다음 주 금요일 `floor(day/7)*7+11`, 카드 번호 해시가 `longShare` 미만이면 +7) · `plannedCards`(주간표에 넣은 카드는 넘침 정리에서 남김). `week-blocks.ts assignOffer`: 쓸 수 있는 제안 중 가장 먼저 끝나는 것을 블록의 첫 빈 날 한 칸에 넣고 나머지 날은 각자 개인 연습. `week-ac.ts arrange`는 블록 제안 카드를 앞날 한 칸에 허용하고 다른 날에 같은 카드가 있으면 `text.offerUsed`로 막음. `plan-tools.ts project`는 앞날로 투영할 때 블록 제안 카드를 남김. 보이기 조건은 `BlockAct.show`와 `weekBlocks.fromDay`(공개 연습 28). 팬 라이브는 `weeklyBasics`와 `SOLO_GROUP`에 `pr_fan live` 추가. 공개 연습은 새 업무 `train_open`(`extraTasks`에 추가). 첫 주 자동 진행: `autoReason`의 `day < 7` 멈춤을 없앰. 첫 주도 평일은 확정하면 금요일까지 자동 진행하고 주말만 오전 · 오후를 유지(앱 판은 `enterMain`이 `firstWeek08.free`를 켜므로 첫 주도 블록 화면).
- 화면: `WeekGrid`가 `run`을 받으면 블록 개요(`WeekBlocks`) → 고르기(`BlockPicker`, 왼쪽 약 53% 그림 · 오른쪽 분류 탭 · 4행 · 배정 버튼) / `FocusEditor`(네 명 × 네 종목) / `WeekendPlan`(토 · 일 카드). CSS `week-blocks.css`(FANLIGHT 토큰, `css-order.ts` 등록).

## 58. 데뷔 뒤 주간표 하나로 — 공백기 주간 화면 삭제 (PR #237)
데뷔 뒤 공백기도 활동기처럼 평일 3블록 · 주말 2일 주간표(§57)로 돈다. 옛 공백기 주간 엔진(DEC-059: `GameState.week` · `core/week.ts` · `ui/Week.tsx` · `data/offseason.json` · 공백기 사건 OFF-EVT · 매니저 행동 4칸 · 단체 루틴 · 일정 미이행 벌점 · 주간 요약 · 주간 이야기 · `routineDuo`)은 지웠다. `st.mode`는 활동기 / 공백기 구분으로만 남는다. 시험 `tests/offseason-weekgrid.test.ts`.
| 항목 | 내용 |
|---|---|
| 손패 · 채팅 | `hand.ts handActive` = `featureOpen('queue')`. `chat.ts chatOpen` · `linkOpen`에서 공백기 검사 없앰 → 공백기에도 LINK · 채팅이 열림 |
| 주말 | `week-plan.ts personalDay`: 데뷔 뒤 공백기의 토 · 일은 매니저 개인 일정 날(멤버 업무 없음). 활동기 주말 · 데뷔 전은 그대로 |
| 선연락 | `chat.newDay`: 데뷔 뒤 공백기면 멤버 먼저 연락 한도 + `chat.offseasonQuotaBonus`(2, 가안) |
| 밤 · 사건 | `day.ts`: 공백기에도 밤 회복 · 하루 사건(`checkIncidents`) · 피드 · 요청(`raising asksNight`, 공백기에 요청을 없애던 `void` 삭제)이 돈다 |
| 알림 | `game.ts`: 날이 바뀌며 `mode`가 바뀌면 브리핑 한 줄(공백기 끝 / 공백기 시작) |
| 저장 | `SAVE_VERSION` 18. 17 → 18 마이그레이션이 `week`를 버림 |
| 설정 | `rules.offseason`은 `calendar`만 남음. 새 값 `chat.offseasonQuotaBonus` |
| 돈 균형 | #289 · 470일 × 30시드 × 3전략. 혼합·현장 잔고 중앙값 39,699,991원·77,179,952원, 혼합 첫해 수상 15/30(50%), 연습 정산 질문 중앙값 13회(연 10.07회). 기존 잔고 상한 4,000만·8,000만 원, 수상률 50~80%, 질문 연 6~12회 유지. |

## 59. 공백기 멤버 프로듀싱 — `src/core/member-work.ts` · `data/member-work.json` (PR #238)
공백기에 멤버가 먼저 연락해 자작곡 한 곡을 만든다. 기획 원문 [07-ideation/member-producing-offseason.md](../../07-ideation/member-producing-offseason.md), 값은 `rules.memberWork`(모두 가안), 시험 `tests/member-work.test.ts`.
| 항목 | 내용 |
|---|---|
| 상태 | `GameState.memberWorks`(`MemberWorkState`: `works[]` · `seq`). 곡 하나 = `MemberWork`(`stage` seed → meet → work → done → released, 또는 rested · expired, `thread` · `partner` · `budget` · `sessions[]` · `block` · `finishDay` · `releaseDay` · `tier` · `streamPaid`). 새 칸이라 옛 저장은 빈 값으로 시작(`ensureWorks`) |
| 씨앗 | `memberWorkNight`(밤 정산, `day.ts lifeNight` 뒤) → `trySeed`: `st.mode==='offseason' && linkOpen(st,R)`일 때만. 남은 공백기 `offseasonDaysLeft ≥ rules.memberWork.seed.minDaysLeft`(21), 열린 곡 없음, 관계 단계 ≥ `minStage`(2), 이번 공백기 곡 없음. `seedCandidates` 순서: 아직 차례가 안 온 멤버 → 점수(−지난 팀 앨범 몫 + 외부 캐스팅 10 + 의욕 × 0.2). 태건(T02)은 `tipper` 승재(T01)가 대신 연락(`vars._tip`) |
| LINK | 대화 템플릿 `mw:<seed · block>:<곡 id>`. `chat.ts tplOf`가 `mwTpl`로 템플릿을 만들고, `replyChat`이 턴을 올린 뒤 `mwAfterReply`를 부른다(1턴 씨앗 · 2턴 형태 · 3턴 예산 · 막힘 답). 기본 「line」 답은 붙이지 않음. 짝 선택지는 콤비 · 배틀 짝이 있을 때만(`partners`) |
| 예산 | `room` 0 · `studio` 40만 · `arranger` 120만(덤 0 · 6 · 12). 돈 드는 쪽은 `ceoApprove`, 보류 · 반려면 `room`으로 두고 대표 한마디를 방에 넣음 |
| 만료 | seed · meet 단계에서 `seed.expireDays`(14)일 답이 없으면 `expired`, 대화 닫힘 |
| 작업실 카드 | `week-blocks.ts ACTS` `studio`(콘텐츠 분류, 그림 `activity-cards/S03`). `workCardShown`: 공백기 + work 단계. `workCardLock`: 이번 주 2번(`session.perWeek`) · 모두 3번(`session.total`). `workJob`: 곡 주인 `prod_session/lead`, 짝 `prod_session/partner`, 나머지 각자 `train_solo` |
| 업무 | `tasks.json prod_session`(240분, 체력 −16/−18, 의욕 ±1), `hand.json kindOf` `producing`. `game.ts onTask` → `recordMemberWork`: 블록(월·화 / 수·목 / 금)마다 한 번만 세고 점수 = 등급 점수 + 실력 × 0.3 + 감각 × 0.2 + 의욕 × 0.1(`sessionScore`) |
| 막힘 | 두 번째 작업 뒤 `block.chance` + 짝 보정(콤비 −0.004 · 배틀 +0.004). 답 `listen` · `rest` · `push`가 품질 덤과 멘탈 · 의욕 변화 |
| 발매 | 세 번째 작업 → `finishDay`, `releaseDay = finishDay − finishDay % 7 + 11`(다음 주 금요일). 그날 밤 `releaseWork`: `workQuality`(평균 + 예산 덤 + 막힘 덤) → `tierOf`(60 hit · 40 solid · quiet). 코어팬 · 대중 · 팀 팬덤 · 신뢰도, `albumShelf`에 `{kind:'member', credit, cycle:-1}`, `newsLine`, 7일마다 4주 음원 수입 |
| 팀 앨범과 구분 | `AlbumEntry.kind==='member'`는 `concert.ownedSongs` · `ShowDesk` 곡 이름 · `feed` 앨범 찾기에서 뺀다 |
| 다음 컴백 | `bSideCandidates` → `ConceptMeetingView.selfSongs`. `Team.tsx` 컨셉 회의와 `AlbumBoard.tsx`에 한 줄씩. 타이틀 결정 방식은 그대로 |
- 공백기 LINK와 블록 주간표는 §58(PR #237)이 연다. 이 기능은 그 위에 얹힌다.
- 넣지 않은 것: 공백기 주말(매니저 개인 일정 날, §58)의 「작업실 들르기」 · 「레퍼런스 찾기」. 다음 작업으로 미룸.

## 하루씩 진행 (DEC-197, 2026-12-22)

| 항목 | 내용 |
|---|---|
| 잠금 | `confirmWeek(.., {daily})` → `plan.daily`. 2주차(`day>=7`)부터. `editCost`가 `WEEK_LOCKED`를 냄(비워 둔 금요일만 예외) |
| 멈춤 | `runWeekdays`가 밤에 `'day'`로 멈춤. `act.week.next(보고 있던 날)`로 한 번만 넘어감. 비운 금요일은 휴식 |
| 상태 | `GameState.dayFlow`(그 주 시작값 · 그날 시작값 · 요일별 컷 · 본 알림). `SAVE_VERSION` 25 |
| 코드 | `core/day-flow.ts` · `ui/DayFlow.tsx` · `ui/DayScene.tsx` · `ui/day-flow.css` |
| 값 | `rules.json` `weekDaily`(칸 채우기 표 · 알림 시간 · 하루 알림 수, 모두 가안) |
| 남김 | 하루에 반드시 보는 장면을 0~1개로 고르는 우선순위 규칙은 아직 없음 |

## 주말 = 매니저의 방 (DEC-203, 2026-12-22)

| 항목 | 내용 |
|---|---|
| 방인 날 | `roomDay`: 2주차부터 토 · 일, 첫 주 제외. 데뷔 뒤 활동기는 토 · 일 고정 일정(`activity.ts fixedOn`)이 없을 때만. 있으면 `busyNight`(일요일 밤 한 화면) |
| 무엇이 오나 | 금요일에 수락한 약속 → 그 사람. 아니면 `rules.weekendRoom.rotation`(가안, `''` = 소식 없음) 차례. 주마다 한 번 정해 저장 |
| 상태 | `GameState.weekendRoom`(차례 · 만남 수 · 물건 · 이번 주) + `weekendStories`(#351의 첫 답 · 재회). `SAVE_VERSION` 25(DEC-197 · 203 함께. 배포 때 main 값 + 1) |
| 정산 | 성장은 `outingXp` · `meetingXp` · `studyXp` 그대로, 주말에 한 번. 「월요일로」는 남은 날을 평소 마감으로 넘기고 답할 일이 있으면 멈춤 |
| 원고 | `data/weekend-scenes.json` `stories[id]`(#351: `title` · `item` · `intro` · `paths` 둘의 `answer` · `response` · `again`). 긴 글은 한 줄씩 「다음」. 재회 뒤에는 장면 없음. 다시 읽기는 방의 주말 보관함 |
| 코드 | `core/weekend-room.ts` · `ui/WeekendRoom.tsx` · `ui/weekend-room.css` |

## 60. 월말 평가 화면 (DEC-205, 2026-12-22)

- 범위: 첫째 · 둘째 월말 평가만(`EvalScene.debut === false`이고 `month`가 있는 기록). 데뷔 평가 · 모의 평가 · 연장과 `month` 없는 기록은 `EvalScene.tsx`의 예전 화면.
- 저장: `EvalScene.month`(`MonthEval`, 선택 칸, `SAVE_VERSION` 27). 평가를 판정하는 밤에 `month-eval.ts monthEvalRecord`가 적음: 멤버별 `from` · `now`(본업 셋), 왼쪽 팀 평균, 지난 통과 여부, 고른 멤버, 오른 의욕, 진행 단계(`compare` → `order` → `grow`(`at`) → `result`). `from`은 첫 평가면 `opening.baseline.skills`(TEAM의 늘어난 만큼과 같은 값), 둘째면 지난 평가의 `now`.
- 진행: `act.evalStart` · `evalFirst` · `evalNext(at)` · `evalSkip` · `closeEval`. 같은 입력이 두 번 와도 한 번만. 의욕은 `evalFirst`에서만 오름(rules `opening.evalFirst`, 가안).
- 팀 점수 줄: 끝난 멤버의 본업 평균 합 ÷ 인원, 마지막은 판정에 쓴 `avg` 그대로. 월말 미달은 반올림해도 기준보다 낮게 적음.
- 화면: `src/ui/MonthEval.tsx`, 글 자리 `data/morning.json` `eval.turn`(멤버 × 평가 두 번, 빈 칸) · `eval.month`.
- 시험: `tests/month-eval.test.ts`.

## 61. 겹치는 화면 합치기 (DEC-240, 2026-12-24)

| 옛 화면 | 지금 길 |
|---|---|
| TEAM 「오늘 업무」 | 사무실 버튼은 주간표(못 여는 날은 수첩). HOME 「수첩에 모아보기」 · 통화 「수첩에서 확인」은 수첩 업무 쪽(`TaskTab`). 수첩 업무에서 POST를 바로 엶 |
| TEAM 「약속」 | 「일정과 보고」 길 위의 점, 주간표 「더 보기」의 개인 일정 |
| 이번 주 돈 · 월별 장부 | 회사 통장(DEC-239) |
| 옛 멤버 정보 | 얼굴 · 팀 기록 → 멤버 크게. 멤버 크게의 「수첩」, LINK 카드 「수첩」, 성장 기록 → 수첩 멤버 쪽(`Desk member`, 뒤로 가면 온 화면). 함께 본 장면도 여기 |
| 작업물 | 지나온 길 「컬렉션」 → 레코드 판(`RecordBoard`). 공연 준비는 판의 「공연」 창 안(`ConcertDoor`). 개인 프로젝트는 「일정과 보고」 점 · 주간표 |

`SAVE_VERSION`은 그대로. 지운 코드: `TeamWork.tsx` · `TeamRoad.tsx` · `CashFlow.tsx` · `TeamProfile` · `Operations` · `RecordShopDoor` · `Collection`.

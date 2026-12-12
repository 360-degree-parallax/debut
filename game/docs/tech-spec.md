# DEBUT 게임 — 기술 사양 (아이데이션 · 첫 개발 기준)
작성: Claude, 2026-12-11. 상태: **기술 선택 확정(사용자 선택지, 2026-12-11) · 엔진 세부는 [제안]. §10 이후는 2026-12-11 구현 기준(코드와 맞춤).**
근거: 개발 착수 인계(지움 — git 기록)(Codex, `codex/con05-relations`) · DEC-041~068 · 관계 원문(`08-spec/systems/con-05-relations-*.md`).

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
- 테스트 멤버 3명은 **시험용**이다. 데뷔조 인원 결정이 아니다(S2 미정).
- 하지 않음: 서바이벌 편입 · 본편 · 연애 개인 스토리 · 결제 · AI 채팅 · 빙의(DEC-068 보류). (5명 고정은 DEC-077로 확정되어 §10 셀렉이 따름. 12주 고정은 하지 않음.)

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
  data/            글 · 틀 데이터(한줄평 · 업무 · 사건 · 손패 · 셀렉 · 노트북 · 유형 · 시즌오프 · 후보 씨앗)
  src/core/        엔진(화면 · 브라우저 API 사용 금지)
    model.ts       타입 · SAVE_VERSION       rng.ts        시드 난수
    config.ts      규칙 · 시험 fixture 불러오기
    calendar.ts    게임 날짜 · 활동기/공백기    day.ts        하루 루프(큐 · 진행 · 밤)
    week.ts        공백기 주간                 tasks.ts      업무 · 방식 · 판정 입력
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
6. **하루와 주**: 공백기 한 주는 내부에서 7일을 하루씩 돈다. 그래서 「7일 한 번에」와 「하루씩 7번」 결과가 같다(테스트로 지킴).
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
| 쓸 수 있나 | `handActive`: 첫 주에 업무 큐가 열린 뒤(`featureOpen('queue')`) · 활동기 하루 모드. 공백기 주간(DEC-059)은 안 씀 |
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

## 11. 창업 시작 · 데뷔조 셀렉 — `src/core/opening.ts` (DEC-076 · 077 · 081 · 100)
기준 문서: 08-spec/systems/con-05-opening.md §2-2. 값: `config/rules.json` opening · `data/opening.json`.
| 항목 | 내용 |
|---|---|
| 새 판 | `newOpeningGame(seed, R, F)`: 멤버 0명 · 프롤로그. 후보 8명을 시드로 뽑고(`makeSelectCand`) 나머지 씨앗은 길마다 보충 풀로 나눔(`routeShares`) |
| 단계 | `stage`: prologue → select → play → done. 셀렉 전에는 `featureOpen`이 모두 닫힘 |
| 프롤로그 | `finishPrologue(name, gender, answer)`: 이름 · 성별 · 대답 하나(자질 +`prologueAptBonus`) |
| 셀렉 입력 | `askQuestion(id, qId)`: 질문권 3번을 8명이 나눠 씀. 막힘 사유 = 단계 · 없는 후보 · 없는 질문 · 질문권 · 이미 물음. `togglePick(id)`: 5명까지 고르기 · 빼기 |
| 셀렉 출력 | `selectViews` → `SelectView`: 이름 · 얼굴(`faceSpec(id)`, §11-1) · 첫인상 단어 · 받은 면접 답 · 골랐는지. **포텐 · 실력 · 기질 · 화법 값은 내보내지 않음** |
| 어긋남 | `selectSkew` = max(floor, base − perLevel × (발굴 + 통찰력(관찰) 단계)). `perceived`: 면접이라 잘 보이려는 쪽(`bias`) + 시드 어긋남(후보마다 −1~1을 저장, 새로고침해도 같음). 첫인상은 `impressionExtra` 더 |
| 첫인상 · 답 | `impressionWords`: 50에서 먼 축부터 3~4개. `answerText`: 읽는 축의 띠(낮음 42 미만 · 높음 58 이상)로 문장 틀 + 화법 몸짓 한 줄 |
| 확정 | `confirmTeam`: 5명이 연습생으로 들어옴. 나머지는 `st.otherCompany`에 「셀렉 탈락」으로 기록. 이때 `weekStart`(날 · 잔고) · `firstLook`(셀렉 때 본 첫인상 단어) · `baseline`(공개 실력 7축, 첫 주 보고 성장 기준) 저장. 막힘 = 단계 · 인원(두 번째 확정 = 단계, 아무것도 안 바뀜) |
| 기능 해금 | `featureOpen(st, f)` · `unlockedToday`. 날 = `unlocks`: 큐 1 · 방식 2 · 다시 뽑기 3 · 사건 3 · 사회(관계 · 단톡) 4 · 보충 캐스팅 5. `skipTips`면 모두 열림 |
| 보충 캐스팅 | `routeBlock` · `castRoute` · `signCandidate` · `passCandidate`: 빈자리가 있을 때만. 길마다 시간 · 기력 · 잔고 · 기술 조건. 방출 연습생은 상처 기억 하나를 갖고 옴. 오늘 못 정한 후보는 밤에 떠남 |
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
- 멤버가 빠지는 장치: 탈퇴(§19, DEC-093). 데뷔 뒤 빈자리면 `castStage`가 보충 캐스팅을 다시 엶(`life.refill`). 해지 · 방출 버튼은 없음.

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
| `SAVE_VERSION` | **6**(`model.ts`). 3: 실력 7축 · 4: 월말 노트북 + 창업 시작 · 5: 데뷔조 셀렉 · 6: LINK 채팅. 그 뒤 칸(소식 · 활동 · 프로필 · 이름 · 돈 · 탈퇴/기사/연례)은 선택 칸이라 판 번호를 올리지 않음 |
| `serialize` · `deserialize` · `clone` | JSON 글 ↔ 판. 불러올 때 버전이 낮으면 `MIGRATIONS`를 차례로 거침. 번호가 없거나 더 새 버전이면 오류 |
| 변환 3→4 | `opening` null · `otherCompany` [] · `calendar` null · `debutDay`(없으면 0 = 이미 데뷔한 팀) · 매니저 성별 null |
| 변환 4→5 | 끝의 데뷔조 고르기(`debutPick`) 단계를 없앰: 그 단계였으면 `play`로 돌리고 평가를 다음 날 밤으로 다시 돌림(통과하면 본업 상위 5명으로 바로 데뷔). `select` · `weekStart` · `weekReport`는 빈 값 |
| 변환 5→6 | 채팅 칸(`chat`)은 비워 둠 → 처음 쓸 때 오늘부터 만듦. 지난 연락(inbox)은 그대로 |
| `exportSave(st)` | 판 → 글 한 덩어리. 봉투 `{game:"DEBUT", format, version, sum, state}`. `sum` = 판 JSON 해시 8자리 |
| `importSave(text)` | 글 → `{ok:true, state, edited, from, notes}` 또는 `{ok:false, error}`. 봉투 없이 저장 JSON만 와도 받음(검사합 없음 → edited false). 오류: 빈 글 · 읽을 수 없음 · 다른 게임 · 형식 번호 없음/더 새 형식(`EXPORT_FORMAT` 1) · 내용 없음 · 더 새 버전 · 너무 옛 버전 · 변환 중 멈춤 · 빠진 부분 |
| 빠진 부분 검사 | 날짜 · 시각(0~1439) · 난수 · 멤버 · 회사(잔고 · 신임) · 그룹(인기 · 팬덤 · 여론) · 매니저(기력) · 관계 · 처리한 사건. 한국어 이름으로 알림 |
| 검사합 | 손으로 고친 흔적만 알림(`edited`). 막지 않음 |
| 화면 층 | 글을 파일 · 클립보드로 옮기는 일은 화면이 함(엔진은 DOM 없음) |

## 16. 시험 fixture · 값 상태
- 시험용 값은 `fixtures/test-start.json`만(멤버 3명 · 관계 시작값 · 시험판 속도). 창업 판은 fixture의 멤버를 쓰지 않음(옛 시작은 개발자 도구 「빠른 시작」 · 테스트).
- `npm run check` = 타입 검사 + Vitest + `tools/check-config.mjs`(status 없는 값 차단).

## 17. 화면 검사 — `tools/layout-check.mjs` (DEC-082)
| 항목 | 내용 |
|---|---|
| 입력 | 주소(기본 `http://localhost:4173/`). 먼저 `npm run build` 뒤 `npx vite preview --port 4173`. Playwright 필요(없으면 전역 설치를 찾음) |
| 테마 | 다크 · 라이트 두 바퀴(`localStorage` `debut-theme`를 넣고 불러옴, 줄마다 테마 표시). 하나만: `LAYOUT_THEMES=light`. `LAYOUT_SHOTS=폴더`면 390×844 그림을 남김 |
| 화면 크기 | 320×568 · 375×667 · 390×844 · 430×932 · 768×1024 · 1363×800(공통 화면 계약) |
| 화면 | 프롤로그 · 회사 이름 짓기 · 데뷔조 셀렉(목록 선발 · 5명 칸 · 면접 말풍선) · 첫날 팀 소개 카드 · 팀 카드에서 프로필 · 7일째 대표 보고 · (빠른 시작 뒤) 탭 다섯 · 프로필 카드 · 선물 고르기 · 선물 반응 · 그룹명 투표 · 사건 창 · 월말 노트북 · 떠난 멤버 톡 · 노트북 목표 장부(거쳐 간 사람, DEC-098) · 수첩 [멤버 목록 · 멤버 상세][관계 세 묶음 · 칸 자세히][기록 거르기 셋] · 나 [현황(분야 펼침)][회사][설정](W05 · W06). 이 안쪽 탭들은 터치 칸 44px 미만이면 오류로 셈 |
| 출력 | 테마 × 화면 × 크기 표: 가로 넘침 없음 · 세로 넘침 없음 · 안에서 스크롤하는 칸(`main` · `.pane-today` · `.modal-card` · `.choices` · `.sel-grid` · `.sel-qa`) |
| 규칙 | 페이지 전체가 가로 · 세로로 넘치면 안 됨. 안쪽 작은 영역의 스크롤만 허용 |
| 누르는 칸 44px | 화면마다 보이는 `button` · `summary` · `a[href]` · `[role=tab]` · 입력 칸의 작은 쪽이 44px 미만이면 모아서 마지막에 「종류 · 최소 px · 몇 번 · 어느 화면」으로 보고. **실패로 세는 곳** = 새 화면(소식 `.newspane`)과 메인 내비 `.mtabs` · 고르기 `.choices .choice` · `.modal .opt` · `.pf-choice`(`STRICT`). 나머지는 보고만(다른 화면이 고쳐지면 `STRICT`에 더함). 공유 단추는 `tokens.css --tap: 44px` + `.wrap.app button, summary { min-height: var(--tap) }` |
| 고정 줄 | 탭 화면마다 위 줄(`header.sbar`)은 맨 위, 아래 내비(`.mtabs`, 보이는 크기에서)는 맨 아래에 붙어 있어야 함 |
- 안 맞는 화면이 있으면 종료 코드 1, 모두 통과하면 0. [확인 필요] CI 연결 여부(`npm run check`에는 안 들어 있음).

## 18. 화면 테마 — 다크 · 라이트 (`src/ui/theme.ts` · `ThemeSwitch.tsx` · `tokens.css`)
- `<html data-theme="dark|light">`. 고르기는 「나」 탭 「화면: 시스템 · 다크 · 라이트」. 기기 설정이라 게임 저장이 아니라 `localStorage` `debut-theme`(시스템이면 키 없음 → `prefers-color-scheme`, 기본 다크).
- 첫 그림 전에 `index.html` 안 짧은 스크립트가 같은 규칙으로 붙임(깜빡임 없음) · `<meta name="theme-color">`도 바꿈. 규칙을 바꾸면 `theme.ts`와 둘 다 고친다.
- 색은 `tokens.css` 변수만: `--t-*`(업무폰 틀) · `--p-*`(종이 면 카드 · 모달 · 소식 · 셀렉). 테마마다 값 한 벌, 본문 글자는 면 위 4.5:1 이상(주석에 계산값). 다른 CSS 파일에 색 값을 직접 쓰지 않는다.

## 19. 멤버 프로필 놀이 · 이름 짓기 — `src/core/bonds.ts` · `src/core/naming.ts` (DEC-092 · DEC-091)
| 항목 | 내용 |
|---|---|
| 프로필 사실 값 | `data/roster-profile.json`(24인 가안) · `profile.ts`(`profileOf` · `birthdaysOn` · `giftReaction` · `GIFT_TAGS`). 판정에 안 씀 |
| 달력(가안) | 게임 날짜에 실제 날짜가 없어 rules `profile.calendar`로 정함: 0일째 = 1월 1일(화면 요일 목요일과 맞음), 한 해 364일(활동기 시상식 해와 같게, 해 끝 12-31은 건너뜀). `dateOf(day)` |
| 생일 사건 | 아침(`act.endDay`)에 `birthdayMorning`: 오늘 생일인 멤버마다 브리핑 한 줄 + 단톡 사건 `birthday`(깜짝 파티 준비 · 축하 톡만 · 바빠서 못 챙김, `forceIncident`). 한 해 한 번(`st.bonds.birthdays`). 못 챙기면(시한 지남 포함) 기억 태그 `생일_잊음` → 채팅 `mem_bday_forgot`이 나중에 꺼냄. 데뷔 뒤엔 팬 생일 카페(`feedBirthday`: BUZZ 신호 + 팬 PULSE 글). 무작위 발생은 없앰(조건 함수는 주사위만 굴리고 버림 — 난수 흐름 유지) |
| 프로필 화면 | 수첩 멤버 이름을 누르면 카드: 도트 얼굴 · 이름 · 나이(있으면) · 생일 · 고향 · 할 줄 아는 말 · 키 · 취미 · 특기 · 처음 만난 길 · 알아낸 좋아함/싫어함 · 팀 역할(DEC-095 역할 회의로 정함: 리더 · 센터 · 메인보컬 등, §23). 값은 `profileView`만 — 숨김 값 · 모르는 좋아함/싫어함 없음(시험이 막음) |
| 선물 | 프로필 카드 「선물하기」(`giveGift`): 낱말 16개 중 하나, 3만원 · 하루 1번 · 같은 멤버 7일 뒤(rules `profile.gift`). 반응 +1 라포 · 멘탈 ↑ / 0 조금 / −1 ↓. +1 · −1이면 그 낱말을 알아냄(`st.bonds.known`) → 프로필 · 수첩 한 줄 |
| 채팅 끼움 칸 | `chat.ts` 멤버 조건이 `profileVars`를 붙임: {취미}(날마다 하나) · {특기} · {고향} · {좋아함} · {싫어함}(아직 모르는 것 먼저). 새 틀: `lf_hobby` · `lf_hobby_photo` · `lf_specialty` · `lf_home_food` · 힌트 `lk_like` · `dk_dislike`(방을 읽으면 알아냄, `discoverFromChat`) · `mem_bday_forgot` |
| 회사 이름 | 창업 판은 짓기 전 말(rules `naming.placeholder`). 프롤로그 셋째 장면: 대표 「아직 못 정했어」 → 보기 3(world-baseline 가안) + 직접 쓰기 → `company.name` |
| 그룹 이름 | 데뷔 평가 통과 다음 아침 `openGroupVote`: 대표 1 + 멤버 2가 후보(`data/naming.json` pool 가안), 멤버마다 한 표(시드로 갈림) → 단톡에 말풍선 + 답해야 닫히는 장면. 고르거나 직접 씀(`nameGroup`) → `group.name`. 낸 멤버 라포 +1 · 대표 후보면 신임 +1 · 최다표면 전원 의욕 +1(가안). 팬덤명은 나중 |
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
- `tests/year-sim.ts`: debut-sim(셀렉 → 데뷔 평가) 뒤 같은 판을 활동 순환으로 이어 돌림(하루 = 손패, 공백기 = 주 루틴). 회사 제안 · 대출 · 투자에 정해진 규칙으로 답함. 표: `tests/year-sim.print.test.ts`(`YEAR_SIM` · `YEAR_SIM_DAYS` · `YEAR_SIM_OUT`) → `tools/year-report.mjs`.
- 새 값 둘: `company.workIncome`(업무 · 사건 · 공백기 행동이 버는 돈 배율, `events.ts`에서 분류 없는 + 잔고 변화에 곱함) · `activity.settle.debutProduction`(데뷔 앨범 제작비 배율, `activity.ts` 쇼케이스). 나머지는 값만 바꿈(활동비 · 앨범 단가 · 제작비 · 데뷔 앨범 공제).
- 지킴이 `tests/money-balance.test.ts`(시드 30 × 방식 셋 · 470일). 결과 · 남은 문제: `docs/balance-report-2026-12-11.md` (지움 — git 기록).
- 2026-12-12 손질(DEC-094, 값은 모두 가안): ① 연장한 데뷔 평가 기준 낮추기 `opening.extension.ease` · `easeMax`(`opening.ts` `debutTarget`, 연장 한 번마다 −2 · 최대 −8) ② 사건 그룹 쉼 `incidents.limits.restById`(`incidents.ts` `idResting`, 그 사건이 누구에게든 열리면 n일 동안 다시 안 열림, 미룬 급한 일 포함. `guard_check` 14일) ③ 1위 · 시상 값만(`activity.ranking.rivalComebackChance` 0.3 · `life.awards` 2 · 0.35) ④ 흑자 두 가지: 목표 장부 「회사 첫 월 흑자」(`first_plus`, `company.goalNeeds` plusMonths 1)와 「첫 정산 흑자(멤버 몫)」를 따로, 노트북 정산서 탭 · 회사 손익 탭에 한 줄(`notebook.ts` `blackPair`, 보이는 돈 숫자와 흑자 멤버 수만). 저장 판 그대로 6(새 저장 칸 없음). `year-sim`의 첫 1위 날은 활동마다 순위 기록이 비워지므로 그날그날 적게 고침. 지킴이 `tests/dec094.test.ts` · `money-balance.test.ts` 「1년 손질」.
- 2026-12-12 손질 2(값은 모두 가안): ① 코어팬 바닥 `company.coreFloor`(`company.ts incomeGroup`: 월 수입 계산에만 인기 · 팬덤 = max(그 값, 코어팬 1000명당 15). 코어팬 = `activity.core` 합 × `fans.perCore`. 화면 값은 안 바뀜) ② 데뷔 앨범 제작비를 첫 결산 날로 `activity.settle.debutPayAtSettle`(`activity.ts`: 쇼케이스 때 `ActivityState.productionDue` 표시 → `settleCycle`에서 앨범 수입과 함께 냄. 선택 칸이라 저장 판 6 그대로, 옛 저장은 표시가 없어 두 번 안 냄. 컴백 앨범은 그대로 쇼케이스 날) ③ `incidents.limits.restById` settle_q 21일. 까닭 · 전후 표: `docs/balance-report-2026-12-11.md` (지움 — git 기록) 「2026-12-12 손질 2」. 지킴이 `money-balance.test.ts` 「1년 손질 2」.
## 22. 탈퇴 · 기사 대응 · 연례 행사 — `src/core/life.ts` · `exit.ts` · `press.ts` · `annual.ts` (DEC-093)
기준: 08-spec/systems/con-05-activity.md §5-1 · §5-2 · §8-1. 값: `config/rules.json` life · `data/life.json`(모두 가안). 상태: `GameState.life`(저장 6판 선택 칸, 옛 판은 처음 쓸 때 만듦). 밤: `day.ts endDay` → `lifeNight`(활동 밤 바로 뒤, 공백기 주간도 같은 길). 난수는 `life.seed` + 날짜 · id(게임 난수 안 건드림).
| 항목 | 내용 |
|---|---|
| 탈퇴 조건 | 밤마다 멤버별 `low` +1(의욕 또는 멘탈 < bottom 25 · 라포 < 45), 아니면 −2. `exitNeedDays` = 21 × 0.6^약한 고리(최소 7) |
| 신호 | need × 0.33 · 0.6 · 0.85에 하나씩: ① 채팅방에 짧은 답 + 읽음 표시만(`ChatThread` tpl `life_quiet`, `chat.sulk`) ② 브리핑 「연습에 안 나왔다」 ③ 피드 신호 `exit_face`(BUZZ). 세 신호 뒤 need일이면 `life.exit`(「할 얘기 있어요」, 한 번에 한 명) |
| 붙잡기 | `exitTalk`: 이유 2개(`exitReasons`, 상태 · 라포 · 가드 · 본업 꼴찌) → 첫 이유에 맞는 답 0.8 · 다른 맞는 답 0.4 · 틀린 답 0.1 + 말발 · 마음 단계. 성공 = 라포 · 의욕 · 멘탈 ↑, 약속이면 `promises`(21일 뒤 바닥 + 10 이상이면 지킴, 아니면 깨짐 → 기억 「약속_깨짐」 · 약한 고리 +1). 실패 → `exitMoney`(share · rest · solo, 월 비용 · 6달, 받아들일 확률 0.85 − 전에 돈으로 잡은 횟수 × 0.35, 가드 · 라포 안 바뀜, 약한 고리 +1) 또는 `let` |
| 나감 | `removeMember` + 손패 · 큐 · 열린 사건 · 글 검수 · 공백 주 계획 정리, 그룹 팬덤 · 인기 · 여론 −, 남은 멤버 의욕 · 멘탈 −, 기사 · `exit_leave` 신호, 사건 `exit_after`(빈자리), `life.refill` |
| 계약 조건 | `chargeContracts`: 날마다 월 비용 ÷ 28을 장부 「계약 조건」으로 |
| 기사 대응 | 사건 정의 `press`(scandal · past · slip) 3종은 선택지 `cover · reveal · wait`, 기본 wait. `game.ts onIncident` → `pressOnIncident`: 사실 여부 `truth`(숨김) → 표 효과. 덮기 돈 300만 원(모자라면 신임 −3 · 기력 −10) · 가드 +4 → 10일 뒤 120일 안 하루 2%로 `resurface`(여론 −12 · 팬덤 −3 · 가드 · 멘탈, 「덮었다」 기사). 기다리기 = 3일 `waitDrift` |
| 운동대회 | `sportsDaysOf(year)` = 해(364일)마다 35 · 263일째. 10일 전 밤 초대(데뷔 뒤 · 2명 이상, 15%는 안 열림). `answerSports` 1~2명 · 빈 배열 = 쉼. 대회 날 밤 `runSports`: 3판 max(체력 × 0.5 + 의욕 × 0.5 + 운 ±15) ≥ 45 · 55 · 65. 메달 → 팬덤 · 인기 · 의욕, 꼴찌 → 의욕 −. 체력 35 미만이면 45%(아니면 3%) 다침 → `sports_injury` 사건 |
| 시상식 | `activity.ts judgeAwards`: 상 3종(`prizes`): 첫 해 신인상(`rookieNeed`) · 인기상(팬 1000명당 3 + 인기, `popNeed`) · 그 뒤 본상(`mainNeed`). `prize` = 첫 상(옛 화면 호환), `lines` = 멤버 반응 |
| 복면 예능 | 데뷔 뒤 공백기 하루 4%로 섭외(90일 간격, 3일 안에 답) → `answerMasked` → 4일 뒤 녹화 `recordMasked`: 4라운드 보컬 + 운 ±10 ≥ 40 · 52 · 62 · 72 → 7일 뒤 `airMasked`(인기 · 활동 pub · `masked_reveal` · 기사). 녹화 때 샐 확률 0.2 + (말수 − 50) × 0.005 → 공개 전 `maskedLeak` 장면(`answerLeak`: 입단속 0.9 · 모른 척 0.75 · 먼저 흘리기 0.5 배) |
| 화면 | `pendingLife`(탈퇴 → 비밀 유지 → 초대 → 섭외 → 결과) → `src/ui/Life.tsx` `LifeOverlay`(App 모달 줄에서 활동 모달 앞). 기사 사건 카드 위 `PressNote`. 글은 `exitView` · `annualView` · `pressHint`만(숫자 · 숨김 값 이름 없음, 테스트로 지킴) |
| 개발용 | `devOpenExit` · `devAnnual` · DEV 서랍 「탈퇴 대화 · 기사 대응 · 운동대회 · 복면 예능 시험」, 숨김 줄(바닥 날 · 약한 고리 · 기사 사실 여부) |
- 하지 않음: 방출 버튼 · 리듬 입력 미니게임 · 실제 방송 이름 · 돈으로 손해 없이 지우기. [확인 필요] 운동대회 · 복면 예능이 하루 칸(업무)을 쓰는지는 정하지 않음(지금은 장면 + 밤 판정만).

## 23. 팀 역할 · 콘셉트 회의 — `src/core/team.ts` · `concept.ts` (DEC-095)
기준: 08-spec/systems/con-05-debut-album.md(확정 DEC-095, 2026-12-12). 값: `config/rules.json` team · 글: `data/concepts.json`(모두 가안). 상태: `GameState.team`(선택 칸 — 저장 판 6 그대로). 자동으로 열리는 건 창업 판만(그룹명 투표와 같음), 빠른 시작 판은 개발자 도구로.
| 항목 | 내용 |
|---|---|
| 날짜 | con-05-debut-album §1-1대로: 데뷔 평가 통과 → **1일 아침 역할 회의** → 역할을 정한 다음 날(**2일 아침**) 단톡 그룹명 투표(`game.ts endDay`: `groupVoteDue` + `rolesDoneBefore` = 역할을 어제까지 정함, 날이 없는 옛 저장은 정한 것으로 봄). 모달 줄은 그대로(역할 회의가 투표보다 먼저) |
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
| 화면 | `src/ui/Team.tsx` `RoleMeeting` · `ConceptMeeting`(App 모달 줄: 첫 주 보고 → 역할 회의 → 그룹명 투표 → 콘셉트 회의 → 회사 제안). 글은 `roleMeetingView` · `conceptMeetingView`만(숫자 · 숨김 값 이름 없음, `tests/team.test.ts`). 라이브 실수 글 · 리더 도움 한 줄 · 파트 바꿈 한 줄도 같은 누출 검사. 프로필 카드 「팀 역할」 = `roleWords` |
| 개발용 | DEV 서랍 「역할 회의 시험」 · 「콘셉트 회의 시험」(`devConceptMeeting`: 지금 컴백으로 다시 엶) · 「라이브 실수 시험」(멤버1 보컬 실수 창, `tools/layout-check.mjs`도 이 창을 잼), 숨김 줄(콘셉트 맞음) |
- 하지 않음(사용자 고르기): 콘셉트가 열리는 길(사연 · 1위 · 논란으로 새 카드) · 「보여 줄 얼굴」 · 리더 바꾸기 · 매니저가 대표를 이기기.

## 24. 떠난 멤버 근황 — `src/core/alumni.ts` · `alumni-night.ts` · `alumni-chat.ts` (DEC-098)
기준: 08-spec/systems/con-05-next-gen.md §3(DEC-098은 「떠난 멤버 근황」만 확정). 값: `config/rules.json` alumni · 글: `data/alumni.json`(모두 가안). 상태: `GameState.alumni`(선택 칸 — 저장 판 6 그대로, 옛 판은 처음 쓸 때 `otherCompany` · `life.left`에서 이름만으로 채움). 밤: `life-night.ts lifeNight` 끝에 `alumniNight`(공백기 주간도 같은 길). 난수는 `alumni.seed` + id · 날짜(게임 난수 안 건드림).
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
| 쓰는 곳 | `optionHint`(사건 · 공백기 사건: `App.tsx` 카드 · 메일 · 급한 창, `Chat.tsx` 방 안 사건, `Week.tsx`) · `replyHint` · `callReplyHint`(채팅 답 · 단톡 끼어들기 · 통화 중) · `firstChoices` · `firstHint`(멤버 방 안 먼저 보내기) · `taskHint`(`DayHand.tsx` 손패 카드 · 방식 · 활동 고정 일정 방식, 성공 효과 × 방식 배율 + 늘 붙는 효과 + 기력) · `conceptHint`(`Team.tsx`) · `groupNameHint`(`Naming.tsx`, 효과는 `naming.ts groupNameEffects`와 같은 식) · `leakHint`(`Life.tsx` 비밀 유지) · `shiftHint`(`Activity.tsx` 컴백 날짜, 예전 「신임 −n」 대신) |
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
| 칸 계획 | `slotPlans(st, R)`: 칸마다 kind(empty · card · practice · rest · fixed) · 잠김 · 실제로 걸 주문(`slotOrder`, 빈 칸 = 연습 맡기기) · 미리 보기 · 충돌(energy = 두 칸 기력 > 지금 기력, sameMember, shift = 오전 뒤 기력이 낮음 문턱을 넘거나 · 같은 기술 경험 · 같은 멤버와 사이가 바뀔 수 있음 → 「오후 가능성은 오전 결과에 따라 달라질 수 있다」) |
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
| 한 화면 | 안쪽 탭줄은 고정, 본문(`.nb-body`)만 안에서 스크롤. 터치 칸 44px · 폭 320~1363 · 토큰만(`notebook.css`) |
| 수첩 · 멤버 | 카드 5장: 얼굴(`MemberFace`) · 이름 · 상태 말 셋 · 공개 실력 위 둘. 유형 배지(대표 · 보조 · 성장)는 이미 판정된 때만(`idol.profile.main`이 있을 때), 판정 전이면 배지 칸 자체가 없음. 카드를 누르면 같은 안쪽에서 상세: 프로필 사실 · 선물(`Profile.tsx ProfileBody`, 조건 그대로) · 알아낸 좋아함 · 실력 7개를 3묶음 · 활동 이력(연습 · 스스로 연습 · 활동 판정 횟수, 최근 후속 기록 4건) · 최근 성장(`opening.baseline` → 지금, 기준이 없으면 「기록 없음」) |
| 수첩 · 관계 | 묶음 [매니저][멤버 조합][회사]. 멤버 조합은 폭 640 이상이면 5×5 위 삼각 표(10칸), 좁으면 10쌍 줄(같은 데이터). 칸에는 이미 분류된 이름만(`rel.high`가 있을 때 `pairType` · `mgrType`, 회사는 `loyalStep`)과 꼬리표(앙숙 · 나홀로 라이벌은 보내는 쪽 → 받는 쪽, 경계심 · 정서적 의지는 멤버 → 매니저). 분류 전이면 「—」(만들어 내지 않음). 칸을 누르면 실제 한줄평(`pickOneLiner`, 저장 안 함) + 있었던 일(기억 `memories`, 한글 태그만 · 미해결 / 해결 / 남음) |
| 수첩 · 기록 | `s.results`(최근 30) + 기억(미해결 · 해결). 후속 기록(`followups`, `sourceEventId` = 결과 카드 id)이 필요한 일(must · option)만 미해결 / 해결 표시: 답 · 대응 카드를 마쳤으면 해결, 답 안 한 톡 · 카드 대기이거나 기한(`expiry`) 안이면 미해결. 원인은 지어내지 않음(결과 카드의 변화 · 관계 한 줄만). 아래에 「들은 것」 · 「팬 계정 메모」 그대로 |
| 나 · 현황 | 기력 · 역량 5분야(이름은 `manager.ts COMPETENCES` 한 곳에서 읽음 — DEC-102 이름 바꿈이 그대로 따라옴) · 분야를 누르면 기술 셋: 단계 · 경험 / 다음 문턱 · 다음에 열리는 방식(`tasks.json`의 `need`에서 그 기술의 다음 단계 첫 방식) · 목표 장부(`goalMet`로 읽기만, `s.goals` 안 바꿈) · 돈(잔고 · 이달 손익 · 정산 흑자 수 = `blackPair`) · 「회사 자세히」 |
| 나 · 회사 · 설정 | 회사: 그룹 지표 · 체크포인트 결과 · `CompanyBook`(월별 손익 · 체급까지 남은 것) · `CompanyPanel`(고정비 · 빌린 돈 · 돈 구하기). 설정: `ThemeSwitch` · `SaveBox`(파일 · 글 내보내기 · 불러오기) · `PlayLogBox` — 저장 기능은 하나도 안 뺌. 자동 저장은 늘 켜짐(끄는 칸 없음) |
| 시험 | `tests/notebook-view.test.ts`: 카드 · 10쌍 · 분류 전 이름 없음 · 방향 꼬리표 · 기억 · 기록 상태 · 분야 이름 출처 · 목표 읽기만 · 숨김 낱말 · 키 · 긴 소수 값 누출 없음 · 자리글 규칙 |


## 30. 업무 카드 개편 — 직접 일정 잡기 · 조건 카드 (DEC-101)
기준: 05-validation/codex-card-system-manager-renaming-handoff-2026-12-12.md (지움 — git 기록) §1~§4(카드 부분). DEC-078의 고정 메뉴(연습 맡기기 · 쉬게 하기)를 대체. 엔진 `src/core/hand.ts`, 값 `config/rules.json hand.programs · hand.when`(가안), 글 · 표 `data/hand.json`(글 인계 `docs/text-handoff/dec-101-cards.md`), 시험 `tests/cards.test.ts`.
| 항목 | 내용 |
|---|---|
| 칸 | 오전 · 오후 두 칸 그대로. 칸마다 손패 카드 하나 또는 「직접 일정 잡기」의 기본 프로그램 하나. 안 고른 칸 = 연습 맡기기(그대로). 활동기 고정 일정(잠금) · 공백기 주간(DEC-059) · 첫 주 해금 차례(`featureOpen`)는 그대로 |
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
사양: `docs/plans/wireframe-v2-2026-12-12.md` ①②③ + 상태줄. 엔진(`src/core`)은 바꾸지 않음(화면 글 표만 `data/hand.json` `home`, 타입 `HandData.home`). 숨김 값 · 숫자(관계 · 기질 …)는 화면에 안 나옴.
- **파일**: `ui/DayHand.tsx`(화면 상태 · 조립) · `ui/DayParts.tsx`(`Hero` · `FaceCrop` · `FacePh` · `Chips` · `PickHead` · `MainBar`) · `ui/wf2.css` · `ui/StatusBar.tsx` + `ui/statusbar.css`. 오늘 칸 가장자리 여백은 `.pane-today.is-scene`가 −10px 여백으로 장면을 끝까지 닿게 함(`silver.css`는 안 건드림 — `.wrap.app …` 선택자로 이김).
- **화면 상태**(`DayHand`, 엔진 결과와 무관): 하위 화면(방식 · 멤버 · 직접 일정 잡기, `Choices` 목록 그대로) → 카드 목록(②, 타일을 누르면 `target`) → 홈(①). 이전처럼 첫 빈 칸을 자동으로 열지 않음 — 홈에서 타일을 눌러야 카드 목록. 카드 하나를 고른 뒤(`pickUid`, 처음엔 첫 카드) 주 버튼 「○○에 넣기」로 넣음(예전엔 누르면 바로 넣음). 숫자 1~9 키 = 카드 고르기.
- **① 홈**: 장면 히어로(높이 `clamp(150px, 28dvh, 236px)`, 배경 = 오늘 첫 일정 업무의 장면 `scene-map.json`, 없으면 연습실) · 장소 칩(`placeGoal`) · 오늘 일하는 멤버 전신 128px(팀 업무는 모두) · 누르면 멤버 상세(예전 얼굴 줄 `.faces` 대신). 「오늘 무엇을 할까」 명조 20px · 본업 평균/기준 · 오전/오후 타일 · 위험 줄 · 연락 줄(`.contact`, 답 기다리는 멤버 얼굴 · 수 → 채팅 탭, 긴 톡 알림도 한 줄) · 「방식 바꾸기」 · 「안내 건너뛰기」 링크 · 접힌 「오늘 아침 소식」(브리핑) · 아래 고정 주 버튼 「하루 시작」 56px.
- **② 카드**: 종류 거르기 칩(손패에 있는 종류만) · 카드 = 얼굴 72(여럿이면 첫 사람 + 모서리 「외 n」) · 종류 · 출처 · 마감 · 제목 · 대상 · 성공 큰 숫자 + 막대 · 효과 칩. 효과 칩은 한 줄 문장(DEC-099)을 자르지 않고 **미리 보기 구조**(`TaskPreview` 자라는 축 · 보이는 효과 부호 · 기력)에서 만든 `+보컬 · −체력`(이름만, 숫자 없음). 칩을 못 만들면 효과 한 줄 문장을 그대로 한 줄. 고른 카드만 펼쳐 이유 글 · 효과 한 줄 문장을 보임(긴 설명은 펼칠 때만). 직접 일정 잡기 · 다시 뽑기 · 비우기 줄은 목록 아래(`Choices`, 번호 없음).
- **③ 진행 · 결과**: 진행 장면 높이 `clamp(190px, 34dvh, 300px)` 폭 가득 + 전신 2배 + 진행 막대 · 업무 · 관찰 줄 · 두 칸 줄. 결과는 장면과 **분리**: 장면 아래 구분선 뒤 18px(`.rzone`)에 결과 도장(대성공 · 성공 · 실패 명조 24px, 대성공만 은박, 한 줄 설명 = 결과 카드 글 첫 문장) + 변화 줄(둥근 얼굴 40 · 이름 · 무엇 · +/−, 위 2개 + 「외 n」). 진행 중에는 끝난 칸의 결과가 아래에 쌓이고, 밤에는 두 칸 결과 · 반응 한 줄 · 내일 목표. 주 버튼은 밤의 「하루 마치기」(엔진이 오전 → 오후를 쉬지 않고 이어 가므로 시안의 「오후로」는 없음). 예전 결과 카드(주사위 · 변화 칩)는 「오늘 있었던 일 자세히」 접힘으로 남김.
- **상태줄**: 한 줄 `sb2` — D-day 칩 · 날짜 · 잔고(아이콘) · 기력 칸 막대(숫자 없음, 읽기 전용 `aria-label`). 높이 44px, 날짜 칸만 줄임표 → 320px도 꺾이지 않음. `layout-check`가 높이 ≤ 48px · 가로 넘침을 검사.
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

**주간표가 화면인 때** = `available(s,R)`: 새 저장(fixed4) · `handActive`(하루 단위 · `mode 'active'` · 공백기 주간 모드 `st.week` 아님 = 연습생 기간 + 데뷔 뒤 준비 · 활동기의 날) · 아침 · 손패 칸이 비어 있음 · 큐 · 실행 없음. 그 밖은 옛 손패 화면(`DayHand.tsx` 카드 · 칸 · 방식 화면)이 남음: ① 활동기 고정 일정 · 특별 훈련 주간(`activityMorning` · `drillMorning`이 칸을 잠근 날) ② 공백기 주간 모드(A2) ③ 개발자 도구 판(옛 셀렉 · 빠른 시작). 이 화면은 A2가 끝날 때까지 지우지 않음. 「기존 편성 열기」 · 「주간 운영으로 돌아가기」 버튼은 없앰(주간표가 화면인 날엔 옛 화면으로 못 나감).

| 기능 | 주간표에서 | 엔진 |
|---|---|---|
| DEC-128 돈 되는 일 | 「들어온 일」 맨 위 + 급함 표시(`proposals().urgent/paid`), 이번 주 목표 옆 대표 메모 한 줄(`ST.ceoMemo`, 돈 압박 둘째 단계에서만) | `studio.ts offerList` · `ceoPaid`. 카드 주입(`hand.ts pressureCards`)은 그대로 — 「들어온 일」 목록의 재료 |
| DEC-131 모의 평가 | 모의 평가 뒤 평가 날까지 모자란 쪽 목표 버튼 강조 + 한 줄(인기 모자람 → 외부 일정 `signpost.mock.popGoal`, 본업 모자람 → 합동 영상 `skillGoal`, 둘 다면 인기 먼저). 카드 없음 | `closeMock` → 'pop' \| 'skill'(카드를 안 넣음) · `mockRecommend` |
| DEC-131 튜토리얼 홍보 일 | 첫 주 일정표 DAY 5 칸에 홍보 일 예약(바꿀 수 있음). DAY 7 시작 잠금 · 손패 보장 카드 · 홈 안내 줄 없음. DAY 7 보고 장면에서 안 했으면 대표 한 줄 | `initialCalendar` · `promoReserve` · `promoJob`(issue 예외) · `promoPoint`(`Opening.tsx WeekBook`). `ensurePromoCard` · `promoGate` · `promoNudge` 삭제 |
| DEC-131 예보 꼬리표 | 주간표 머리(이번 주 목표 옆) 한 곳. 홈 목표 줄에서는 뺌(옛 손패 홈은 그대로) | `Studio.tsx` `<ForecastTag/>` |
| DEC-129 ③ | 「들어온 일」 순서: 급함 → 문이 여는 섭외 → 단골 일 → 나머지. 문이 오늘 열리면 알림 상자(`recognition.json open`) | `offerList`(`door` = 카드 틀에 `tier` 있음 · `client` = 단골 등급) · `doorNotices`(`recog.doors[문] === 오늘`) |
| DEC-129 ④ 팬 행사 | 일정 한 칸: 날짜 칸 예약 · 직접 일정 잡기에서 고름. 하루 하나 · 문 · 쉬는 날 · 보류 · 잔고 검사. 효과 · 돈 · 대표 결재는 업무를 마친 뒤 `openFanEvent`가 한 번(결과 글 끝에 행사 결과 줄). 「나」 탭 팬 행사 버튼은 하루 단위 때 잠기고 안내(공백기 주간 모드는 A2 전까지 그대로) | 업무 `fan_host`(`data/hand.json fixed`, 방식 id = 행사 id, 자리글) · `dorm.ts fanBlock` · `FAN_TASK` · `fanOffers` · `jobCost(s,j,R)` · `game.ts onTask` |
| DEC-129 ① 레슨 · 케어 | 「직접 일정 잡기」(`programsFor`)에 이미 있음 — 시험으로 고정 | 변경 없음 |

**DEC-133 4인 넘는 판**: 새 판은 `newStoryGame` 기본 fixed4뿐. 불러오기(앱 시작 · 「나」 탭 저장 불러오기)는 `closedFlowError`(fixed4 · 멤버 ≤ 4가 아니면 이유 글)로 막음. 개발자 모드(`?dev`)만 예외 — `DevPanel`의 「옛 셀렉 흐름」(`newStoryGame(…, 'select')`) · 「빠른 시작」(`newTestGame`)과 셀렉 화면(`Opening.tsx`)은 남김(시험 · `tools/layout-check.mjs`가 씀).

**DEC-134 ⑤**: `rules.signpost.ceoDown`에 `step`(7) · `max`(28) — 대표 「예보 ↓」 알림 뒤 쉬는 날수 = `min(max, cooldown + step × 데뷔 평가 연장 횟수)`(14 → 21 → 28) = `ceoDownCooldown`.

**#14 정리**: `rules.studio`가 `Rules.studio`(`StudioRules`)로 실림 — `studio.ts` · `studio-scenes.ts` · `opportunity.ts` · `incidents.ts` · `points.ts`는 `rules.json`을 직접 불러오지 않고 받은 `R`를 씀(`points(v,R)` · `gain(a,b,R)` · `displayChange(c,R)` · `diff(a,b,R)` · `dilemma/activity/examLead/independent/chooseRoute`에 `R`). 목표별 중심 멤버 id = `rules.studio.leadByGoal`(`['T20','T03','','T01']`) → `studio.ts lead(R,goal)`.

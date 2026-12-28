# 원래 조건 · 원래 수치 고치기 설계 (조사 · 설계만, 코드 안 고침)

수정 대상의 사건 ID와 기존 조건을 먼저 고른다. 조건을 바꿔도 보호해야 할 경로는 [분기 적용 기준](BRANCH-RULES.md)에 있다.

기준: 이벤트 툴 V2 작업본(2026-12-27). 개수는 추출기 결과를 2026-12-27에 센 값이라 착수할 때 다시 센다.

## 0. 요약
- 전체 2,707개. 답이 있는 것 1,369 · 답에 효과 글이 있는 것 892 · 숫자가 있는 것 786 · 조건이 있는 것 2,169.
- 툴의 조건 · 수치는 **추출기가 만든 문장**이다(`tools/event-tool/names.mjs:66 effects`, `talk-lib.mjs:25-39`, 각 `talk-*/post*/after/main-*.mjs`). 고치려면 문장이 아니라 **원래 값의 자리(파일 · 경로)** 를 함께 내보내야 한다.
- 수치는 대부분 고칠 수 있다(자료 · 설정표 · 톡 보상 덮어쓰기). 원래 조건은 대부분 코드라 숫자만 바꾸거나 덧붙이는 것까지가 싸다.

## 1. 값의 출처
### 1-1. 수치 (숫자가 있는 786개)
| 갈래 | 개수 | 종류(개수) | 원래 값 자리 | 판정 |
|---|---|---|---|---|
| A 답마다 자료에 | 230 | CHAT 128 · INC 51 · TASK 39 · CAST 12 | data/chat.json `eff` · incidents.json `options[].effects/success/fail`(적용 src/core/incidents.ts:423-432) · tasks.json `success/fail` · duo.json 등 `rewards` | 바로 갈아 끼움. 단 CHAT의 호감 · 신뢰 · 경계는 아래 C 규칙이 덮어써서(chat.ts:732-737) C 방식으로 고쳐야 함 |
| B 함께 쓰는 설정표 | 211 | DRAFT 48 · REPLY 32 · LINK 28 · JOB 15 · PROMISE 13 · REPAIR 13 · WORK 12 · CARE 10 · FANSIGN 7 · SHOW 5 · ALUMNI BYE BDAY 4 · PP TROLL 3 · LIFE DORM SJ 2 · SONG TEAM SHOOT POST 1 | config/rules.json(`link.fx` `linkCare.effects` `post` `activity` `team` `song` `alumni` `fridayBye`)와 data/project-*.json · member-work.json 등 | 갈아 끼움 가능. 값 하나를 여러 이벤트가 같이 쓰면 화면에 「n개가 함께 씀」을 보여야 함. LINK는 답의 `fx` 글자를 바꾸면 답마다 가능 |
| C 게임이 규칙으로 계산 | 299 | DAILY 181 · RETURN 48 · TALK 31 · CALL 21 · FOLLOW 7 · WEEK2 6 · STATUS 3 · TUT 2 | src/core/talk.ts:155-167 `rewardOf`(톤 · 주제 → 점수), :234 `payTalk` | data/talk-rewards.json `overrides[답 키]`로 **답마다** 덮을 수 있음(이미 있는 통로). 규칙은 그대로 |
| D 코드 안 | 46 | CLIP 18 · OFFER 9 · WEEKEND 8 · EVAL 3 · DOOR COMPANY 2 · MONTH SETTLE STAGE ACT 1 | free-eight-copy.ts 등 코드 | 자료로 옮긴 뒤에만. 아래 1-3은 끝까지 안 됨 |

B · D의 종류별 자리는 종류 단위로 확인했고 답 하나하나를 확인하지는 않았다. 착수 때 추출기에 자리를 달면서 확정한다(자리를 못 다는 답은 「보기만」).

### 1-2. 조건 (2,169개)
| 갈래 | 대략 | 자리 |
|---|---|---|
| 자료의 숫자 · 낱말 | 약 160 | incidents.json `t{hard,soft,p,day,period}`(51) · link-events.json `gate` 작은 말(28, 해석 link-events.ts:151~) · chat.json 틀 `when`(약 50) · weekly-missions.json `gate`(28) |
| 코드 | 약 2,000 | SERIES 549(series-154 · conditional-276의 `gate` 문장은 설명일 뿐 판정은 코드), PP, CASUAL, DAILY, BUZZ, CONTACT, TUT … |

### 1-3. 바꾸면 안 되는 것
생일 날짜 · 월말 평가와 데뷔 평가 일정 · 정산 금액 · 회사 체급 · 판정 성공 확률(계산) · 신뢰가 높을수록 덜 오르는 감쇠(DEC-159) · 배치를 잠근 장면(`check-db.mjs:71 LOCK`) · 아직 안 올라오는 글(PP waiting).

## 2. 갈아 끼우는 방법: 읽을 때 한 곳에서
- `event-db.json`에 칸 하나: `patch: { "incidents.json": { "incidents/#sick/options/#rest/effects": [원래값, 새값] } }`. 배열은 `#id`로 가리키고, 원래값이 달라졌으면 저장 · 빌드에서 막는다(`texts`와 같은 방식, event-apply.mjs:73).
- **vite 플러그인 하나**(`enforce:'pre'`)가 data/*.json · config/rules.json을 읽을 때 덮는다. 게임 코드에 조건문이 하나도 안 생긴다. `vite.config.ts`와 `vitest.config.ts`에 같이 넣고, 테스트 플레이는 `src/dev/mine.ts:13 fix`가 `patch`도 덮게 한다.
- 툴은 지금처럼 원본을 읽고(load.mjs) 화면에서 고친 값을 겹쳐 보인다.
- 원본 파일은 안 바뀐다.
- **똑같음 확인**: patch가 비면 플러그인이 아무것도 돌려주지 않는다. ① 플러그인 전후 `vite build` 산출물 해시 비교 ② `plan/golden`(gold.mjs · diff.mjs, 0~75일) 전후 비교 ③ 24주 비교. golden의 bundle.mjs는 vite를 거치지 않을 수 있어, 고친 값이 있는 상태를 비교하려면 같은 덮기 함수를 거기에도 걸어야 한다(확인 필요).

## 3. 수치
- 지우기 = 키 빼기, 바꾸기 = 값, 더하기 = 키 추가(A). 지금 있는 덧붙이기(`marks.fx`)는 그대로 둔다.
- 잘되면/안되면: `success` · `fail`이 따로 있어(INC 45 · TASK 29) 따로 고친다. `check.mod`는 고칠 수 있지만 확률 식은 못 고친다.
- 한계: 관계 · 상태 · 그룹 한 번에 ±20, 매니저 기술 +1~+5(check-db.mjs:81-83). 값은 0~100에서 잘리고 실력은 잠재력 천장(stat.ts `fit`). 호감 · 신뢰는 높을수록 덜 오름. 매니저 경험은 하루 한도.
- 톡 답의 총 점수는 2점(짧은 답 1점, rules.talk, DEC-138). 덮어쓰기로 넘기면 그 결정을 바꾸는 것이라 **사용자 확인 필요**.
- 답을 기록 안 하는 곳(`check-db.mjs:19-32 DEAF`)은 덧붙이기와 「고른 답」 조건만 안 된다. patch는 읽을 때 덮으므로 기록과 상관없이 된다.

## 4. 조건
- 지금 있는 것(stat.ts `Cond`): 지표 범위 · 지표끼리 · 본 이벤트 · 고른 답 · 팀에 있음 · 모두/하나라도 · 묶음 속 묶음. 스위치 = 켜짐 지표, 가진 돈 = `company.balance`로 이미 됨.
- 없는 것 둘: `{day:{from,to,dows}}`(날짜 · 요일 · 기간), `{task, min}`(시작한 일, link-events.ts의 `taskCount` 재사용). `story-mark.ts check` 한 곳에 더한다.
- 원래 조건 고치기는 3단계: ① 덧붙이기(지금 됨, `open()`을 부르는 종류) ② 자료의 숫자 · gate 바꾸기(patch, 약 160개) ③ 통째 바꾸기(`marks.only`): 옮기기 때처럼 `when(s,ev,orig)`(story-mark.ts)에서 작성된 조건과 구조 조건(팀에 있음 · 방이 비었음)을 종류마다 나눠야 해서 비쌈. 요청이 있는 종류만.
- 영영 안 나옴 · 엇갈림 찾기(check-db + 검수 화면): 같은 「모두」 안에서 범위가 겹치지 않음 / 서로를 봐야 함(순환) / 옛 저장 전용 · 잠긴 · 숨긴 답을 가리킴 / 앞 이벤트의 가장 이른 날이 이 이벤트의 끝 날보다 뒤 / 요일이 게임이 뽑는 요일(move/range.mjs `days · need · every`)과 안 겹침. 확률 · 다른 이벤트에 밀림은 못 찾는다.

## 5. 답 · 대사 줄
- 답 id는 대부분 **차례 번호**다(`r0` chat.ts:758·857·1380, `0/1` first-calls.ts:14 · free-eight.ts:28, `side-차례-번호` contact-flow.ts:115, `poster0` poster-photo.ts:51). 가운데를 지우거나 순서를 바꾸면 저장의 고른 답 · 뒤 조건 · 진행 중 대화가 어긋난다.
- 규칙: 더하기 = 끝에만, id는 `x1…`(번호와 안 겹침). 지우기 = 숨김(자료에는 남고 새로 뜰 때만 뺌). 순서 = 보이는 차례 목록만 따로. 옛 저장은 그대로 읽힌다.
- 막을 것: 시간 초과 기본 답(incidents `default`), 코드가 id로 갈라지는 답, 뒤 조건이 가리키는 답, 답 둘을 전제한 곳(link-scenes.ts:149-152). 답 수 상한은 568×320 화면 확인 후 정함(4개로 시작 제안).
- 새 답에는 답장 글과 수치가 필요(C 갈래는 덮어쓰기 값 필수).
- 대사 줄: 본편 장면은 이미 됨(`lines`, src/core/event-edits.ts). 자료의 줄 배열은 patch로 배열째 갈아 끼움(받은 대화는 저장에 글이 남아 있어 안 바뀜). 코드에 박힌 글(link-scenes · free-eight-copy · contact-* · first-calls · personal-pulse의 일부)은 자료로 옮긴 뒤.

## 6. 단계와 담당
| 단계 | 내용 | 개수 |
|---|---|---|
| 0 | patch 통로 + 추출기가 값의 자리와 `{누구, 지표, 양, 때}`를 내보내기 | 전 종류(보기부터 정확해짐) |
| 1 | A 수치 + INC · LINK 조건 숫자 | 230 · 79 |
| 2 | C 톡 덮어쓰기 | 299 |
| 3 | B 설정표(함께 씀 표시) | 211 |
| 4 | 조건 원자 2개 + 엇갈림 찾기, chat · weekly 조건 | — · 약 80 |
| 5 | 답 더하기 · 숨김 · 순서, 줄 배열(A 갈래부터) | A 230 |
| 6 | 코드의 글 · 수치를 자료로 | D 46 + 코드 글 |

담당(파일 안 겹침)
- 1번(통로): 새 `tools/data-patch.mjs`, vite.config.ts, vitest.config.ts, src/dev/mine.ts, src/core/stat.ts · story-mark.ts, check-db.mjs, event-apply.mjs
- 2번(추출): tools/event-tool/{build,names,talk-*,post*,after,main-*}.mjs
- 3번(화면): tools/event-tool/app/*

시험: patch 비었을 때 산출물 · golden 같음 / 갈래마다 값 하나 고치면 실제 플레이의 변화가 그 값 / 원래값이 달라지면 막힘 / 숨긴 답을 가진 옛 저장 · 답 기다리는 대화 불러오기 / 엇갈림 사례 / 화면 시험.

위험: 모듈이 읽을 때 만들어 둔 표도 바뀌지만, vite를 안 거치는 도구(시뮬 · golden 묶음)는 원본을 본다 · 설정표 한 칸이 여러 이벤트를 바꿈 · 밸런스(DEC-138 등) · 동시에 원본 글을 고친 PR과의 충돌(원래값 검사로 잡음).

끝까지 안 되는 것: 1-3 목록, 계산식 자체, 구조 조건(팀 · 방 · 저장 형태), 옛 저장에만 있는 대화.

## 7. 「대표에게 올리는 월말 보고」
- **캘린더 시안이 맞다.** 「좋게 포장」을 올리면 꼭지마다 신임 +0.5(rules.notebook.reportSpin.nowTrust, month-report.ts:115), 다음 달 꼭지마다 40%로 들통나 −2(month-report.ts:76-82). 최대 3꼭지라 +1.5까지. 신임은 게임 화면에 안 보이는 값.
- 목록 시안은 문장을 정규식으로 읽는데 주어 목록에 「대표」가 없다. 숫자가 있는데 하나도 안 보이는 것 182개, 일부만 보이는 것 127개(CHAT · RETURN · DRAFT · TASK …). 캘린더 시안의 읽기도 238개 · 111개가 빠진다.
- 결론: 화면은 문장을 읽지 말고 추출기의 구조 값을 써야 한다(0단계).
- 곁다리: 같은 값을 「대표 신임」과 「대표 신뢰」(after.mjs:343 등)로 섞어 쓴다. 들통 −2는 답 아래에 안 보인다(MONTH/found).

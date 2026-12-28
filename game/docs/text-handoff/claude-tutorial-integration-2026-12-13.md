# 첫 7일 튜토리얼 대본 연결 기록 (Claude → Codex · 사용자) — 2026-12-13

**현행 대조**　[당시 인계와 현행 수정 절차](README.md)

Codex가 쓴 DAY 1~7 대본(`codex-day1-first-shift-review` · `codex-day2~7-tutorial-review` · `codex-copy-tutorial-review`)을 게임에 넣은 기록. 글은 Codex 것을 그대로 쓰고, Claude는 줄 나누기 · 키 · 조건 · 코드만 했다. 글을 고치지 않았다. 충돌 · 의심은 맨 아래 「글 충돌」에 적었다.

## 어디에 들어갔나
| 무엇 | 파일 |
|---|---|
| T01~T18 · 1A · 1B 칸 글(이름 카드 · 팬덤 · 기록 · 보고 비교 · 코치) | [`game/data/tutorial.json`](../../data/tutorial.json) |
| DAY 1~7 장면 48개 · 소개 카드 첫인사 · DAY 2 저녁 LINK | [`game/data/tutorial-scenes.json`](../../data/tutorial-scenes.json) (새 파일, 장면마다 날 · 시간대 · 조건 · 고르기 · 끝 버튼) |
| 장면을 고르고 저장하는 엔진 | [`game/src/core/tutscene.ts`](../../src/core/tutscene.ts) |
| 화면(비주얼 노벨) | [`game/src/ui/TutScene.tsx`](../../src/ui/TutScene.tsx) · `Opening.tsx`(`Prologue4` · `ScriptIntro`) · `App.tsx`(오늘 · 보고 앞) |
| 그림 장면 키 | [`game/data/vn-art.json`](../../data/vn-art.json) scenes `tut/office` · `tut/practice` |
| 시험 | [`game/tests/tutscene.test.ts`](../../tests/tutscene.test.ts) |

장면 파일의 시간대(`slot`): prologue(프롤로그) · intro(소개) · morning(아침, 일정 짜기 전) · night(밤, 하루 마친 뒤) · report(7일째 보고서 앞). 아침 · 밤 장면은 급한 사건 · 오는 전화 · 통화 중이 없을 때만 뜬다. 하루에 여러 장면이면 파일 순서대로 하나씩 본다. 장면이 있으면 튜토리얼 코치 말풍선은 그 장면이 끝난 뒤에 뜬다.

## 켜지는 조건 · 옛 저장
- 새 저장(`opening.flow === 'fixed4'`)이 프롤로그를 `act.tut.finishPrologue`로 마치면 `FixedState.script = true`가 되고 그때부터만 대본 장면이 뜬다.
- `act.prologue`를 직접 부르는 시험 시작 · 옛 저장(`script` 칸 없음)은 예전 길 그대로다. 옛 첫 주 장면(`firstweek.ts`)도 대본 저장에서만 꺼진다(`tutorial.json fwScenes`는 그대로 둠).
- 「안내 건너뛰기」(`skipped`)와 첫 주 건너뛰기(`skipTips`)면 대본 장면이 하나도 안 뜬다. 건너뛰기여도 매니저 이름 · 그룹 이름 칸은 남는다.
- 회사 이름: 새 저장은 일신기획으로 고정(입력 · 간판 줄 없음). 옛 저장은 지은 이름 그대로.

## 새 저장 칸 (SAVE_VERSION 6 그대로, 모두 선택 칸)
`opening.t4`(FixedState) 안에만 추가:
- `script?: boolean` — 대본으로 시작한 판
- `flags?: Record<string, string>` — 대본 분기 칸. 값은 글자 하나 정도
  - `s:<장면id>` 봤음 · `c:<장면>.<고르기id>` 고른 답 · `named` 매니저 이름을 지음
  - `d1.gender` · `d1.set2`(nerve/head) · `d1.greet`(A/B)
  - `junhee.ans`(time/front, 답한 뒤) · `junhee.done` · `junhee.how`(avail/full/front)
  - `d3.solo` · `d4.first`(처음 연락한 멤버) · `d4.first.opt` · `d4.consent`
  - `d6.pick`(team/history/later) · `d7.rental` · `d7.call` · `d7.last`
  - `met`(6일째 미팅을 마친 날) · `rec.<날>`(그 날 기록 줄을 장면이 이미 보여 줌)
- 칸이 없으면(옛 저장) 모든 분기가 「없음」으로 읽히고 장면이 안 뜬다. 직렬화 왕복 시험 있음.

## rules.json 새 키
`opening.fixed4Script` (상태 가안, 출처 「Codex DAY 3 · DAY 6 대본」). 대본에 확률이 없는 두 분기를 저장마다 고정된 값으로 가른다(회사 · 그룹 이름 해시).
- `roomOkPercent` 50 — DAY 3 아침 준희 부탁(시간 확인)에서 방을 쓸 수 있는 날인 확률(%)
- `plannerKnowsPercent` 50 — DAY 6 행사 담당자가 도하의 옛 작품을 아는 설정인 확률(%)

## 날마다 들어간 것
- **DAY 1**: 프롤로그(일신기획 도착 → 성별 → SET 2 첫 선택, 기존 nerve · head 효과 한 번) → 소개(문 앞 → 연습실 전화 → 매니저 이름 → 첫 만남 인사 A · B → 그룹 이름 → 이름 카드) → 첫 근무 밤(§5 연습 해설 + 결과에 맞는 §6 기록 줄, 오늘 기록 상자는 접음) → §7 나가는 장면. 대관 전화는 현장 장면이라 LINK 통화 횟수를 안 씀.
- **DAY 2**: 아침 장면, 밤 결과에 따라 후속 장면 또는 대기 장면. 저녁 LINK(안준희)는 대본 글, 답 두 가지(시간 확인 · 앞부분 같이) 뒤 이어 붙는 줄이 있고 한 번만 답함.
- **DAY 3**: 아침 준희 부탁에 한 답에 따라 시간 가능 · 불가 · 연락 없음 · (밤) 앞부분 같이 장면, 자료 고르기(혼자 연습 1 · 2) 장면 + 밤.
- **DAY 4**: 아침(LINK 열기 끝 버튼), 밤 준희 후속 5가지, 먼저 연락한 멤버(T01 고르기 · T03 동의 표시 · T02 · T20), 그룹 장면.
- **DAY 5**: 아침(소식 열기 끝 버튼), 공식 글을 실제로 올렸는지 / 보류했는지에 따라 밤 장면, 팀 응원 글이 실제로 있으면 도하 대화, 없으면 사내 장면.
- **DAY 6**: 방문 · 도하(동의 표시) · 고르기(팀 소개 / 옛 작품 / 나중에, 제안 확인하기 끝 버튼), 밤 장면은 고른 길과 미팅을 실제로 마쳤는지 · 행사 담당자 설정에 따라.
- **DAY 7**: 보고서 앞 장면(보고서 열기 끝 버튼), 대관 인계 고르기, 준희 전화(그날 통화를 쓸 수 있을 때만, 통화 1회 사용) 또는 LINK 장면(쓸 수 없으면), 마무리.
- 보고 비교 라벨(`firstLabel` · `recentLabel`)과 팬덤 완료 줄(`fandom.done`)도 연결.

지켜 둔 것: 실제로 안 한 약속 · 올리지 않은 글을 인용하지 않음(조건 칸이 사실에서만 켜짐), 두 번 답을 강요하지 않음, 하루 한 통화, 급한 사건 · 진행 중 통화 중에는 안 뜸, 숨김 값 · 실명 · 미성년 성적 맥락 없음(text-sweep · 시험이 검사).

## 두 번째 연결: 미룬 9가지 (2026-12-13)
모두 `opening.t4.flags`의 선택 칸으로만. SAVE_VERSION 6 그대로, 칸이 없으면 「없음」으로 읽혀 분기가 안 뜬다(옛 저장 시험 있음). 글은 Codex 글 그대로(줄만 나눔).

| 항목 | 들어간 것 | 켜지는 사실 |
|---|---|---|
| DAY 3 §4 다시 찍기 | `d3.shoot`(한 번 찍어 보자 / 있는 것만 보자) · `d3.reshoot`(예 / 아니오) · 장면 뒤 줄이 `d3.shoot` · `d3.reshoot`을 읽음 | 그날 방이 실제로 비었을 때(`junhee.how=avail`)만 시간이 남아 다시 찍기가 뜸 |
| 합동 카드 표식 「준희가 먼저 세기로 한 부분」 | `tutCardMark` → `CardBoard.tsx`(`.wc-mark`, 카드 제목 밑과 상세). `DayHand.tsx` 안 건드림 | 첫 `train_team4` 카드, 앞부분 답(`junhee.ans=front`), 준희 건이 안 끝남, DAY 2~3 안에서만 |
| DAY 5 올린 글 반응(질렸다 · 호응 · 솔직) | `d5.react-tired` · `d5.react-honest` · `d5.react-good`. `officialReaction`이 실제 올린 글의 신호(`official_tired/honest/good`) · 올린 시각 지남 · 보이는 댓글 수를 읽음 | 글을 올렸고 시각이 지났고 댓글이 `reactMinComments` 이상일 때만. 안 보인 반응은 만들지 않음 |
| 질렸다 → 「지금 물어본다」 | 실제 LINK 첫 연락(`sendFirst`)을 보냄. 못 보내는 상태(`canask` 거짓)면 선택이 숨음. 「내일 직접 본다」 → 다음 날 `d6.fatigue` | `d5.tired.who` = 실제 피로(`isTired`) 멤버 |
| PULSE/BUZZ 공식 글 시각 · 말투 | `PostFlow`(대본 저장만)에서 말투 칸 밑에 실제 미리보기 글, 속마음 줄(`post.thought`), 남은 시각만, 「오늘은 보류」. `officialPreview`는 `postOfficial`과 같은 계획 함수(`officialPlan`) | 올리는 순간 `d5.photo` · `d5.sched`를 `tutPosted`가 기록(DAY 4에 올릴 때만) |
| DAY 2 §5 같이 퇴근 | `d2.home-t`(같이) · `d2.home-a`(따로) | 같이 = 그날 답했고 합동 연습을 했음(`tog`). 따로 = 단톡 방이 있음(`apart`) |
| DAY 4 구분 | `d4.junhee-a` · `d4.junhee-a2`. 「혼자 연습까지 확인」 = 이틀째에 준희 `train_solo`를 실제로 잡음(`tk.2.train_solo.T20`), 입실 = `junhee.in` | 안 잡았으면 「시간 가능만 전달」 쪽 |
| DAY 6 피로 · 동의 · 자료 조건 | `d6.fatigue`(일정 보기 / 일단 듣고 돌아가기) · `d6.doha` 고르기 · `d6.pick`의 팀 소개는 DAY 3 밤을 봤을 때만, 옛 작품은 동의 + DAY 3 밤일 때만 · `d6.visit` 승재 줄이 `d4.first`/`d4.first.opt`를 읽음 | 실제 피로 상태 · 동의 표시 · 지난 장면 기록 |
| DAY 7 인계 변형 · 못 하는 통화 | `d7.rental-pre`(인계 전) · `d7.rental`(인계 뒤) · `d7.face`(연락 불가/방 닫힘) · `d7.miss`(부재 표시 다음 날 줄, 한 번) | 인계 = DAY 3에 매니저가 직접 전화함(`ansA`). 부재 = 엔진이 만든 `call6:T20:missed` 스레드가 있고 답 안 함. 하루 한 통화 그대로 |
| 인계 전 직통 문자 | `d7.rental-pre` 안 줄(직통 문자 · 공지 되짚기 줄은 인계 전에만 빠짐/나옴) | 위와 같음 |

새 flags: `tk.<날>.<일정>.<멤버|->`(일정 장부, 대본 저장 · 8일 이하) · `d3.shoot` · `d3.reshoot` · `junhee.in` · `junhee.ansday` · `d5.photo` · `d5.sched` · `d5.tired` · `d5.tired.who` · `d5.shared` · `d6.fat` · `d6.ask` · 소개 장면 `s:d1.pro-a/pro-b/door/call/call-b/greet`.
새 rules: `opening.fixed4Tut2` (가안, 출처 Codex DAY 3 · DAY 5 대본) = `joinMarkFrom` 2 · `joinMarkTo` 3 · `reactMinComments` 1.

**고친 버그**: 소개 · 프롤로그 장면(`keep`)이 「봤음」(`s:`)을 안 남겨 `d7.rental` · `d7.exit` 조건이 한 번도 안 켜졌다. `tutIntroMark`로 남기게 했다. 그래서 이제 DAY 7 대관 · 나가는 장면이 실제로 뜨고, `d4.first-T02` 줄도 `ansA` 기준으로 바뀜.

**자리글 4곳(`_todo: codex`)**: 대본에 버튼 글이 없다. `d3.reshoot`의 예 · 아니오, `d5.react-honest`의 「공개 글을 두고 가기」 쪽(`keep`), `d6.doha`의 「나중에」(`later`). Codex 글 부탁.

**아직 남은 것(솔직히)**
- 「공개 글 공유」의 원문 링크 카드는 안 그림(고르기와 줄만).
- DAY 4 후속 답 「다음 합동 시작할 때 시간 빼 둘게」 · 「지금은 확답 못 해」는 LINK 코드라 안 건드림.
- DAY 6 ③ 「보완할 것 한 가지 고르기」, DAY 7 보고서 덧붙임은 없음. DAY 6 ① 「범위를 보여 준다」 줄은 글이 없어 뺌. PULSE 전용 DAY 6 글 없음. 첨부 고르기 화면 · 승재 첨부 제외 줄은 해당 화면이 없어 안 함.
- DAY 7 「실제 전화가 올 때까지」 길은 엔진이 만든 준희 부재 통화가 있을 때만 닿음.
- BUZZ 쪽은 기존 BUZZ 신호 그대로(새 글 없음).
- `d6.visit` 승재 줄 근거를 `d3.solo`에서 `d4.first`로 바꿈(DAY 6 대본 글에 맞춤).

## 아직 안 한 것
| 미룬 것 | 이유 |
|---|---|
| 기존 일정 해설(`schedule.narration` · 트레이너 줄)과 옛 `link.lines` · `link.replies` · `day2` 글 | 옛 저장 · 시험 시작이 그대로 씀 |

## 글 충돌 · 확인 부탁 (글은 안 고침)
1. 화면 칸 이름: 매니저 이름 칸 안내(「매니저 이름」)와 확인 버튼은 새 글이 없어 예전 칸 글 · 그룹 이름 확인 버튼 글을 재사용했다. 전용 글이 있으면 알려 주면 바꾼다.
2. 소개 인사 질문 A · B: A는 「촬영 안 함」, B는 「휴대폰으로 찍음」으로 읽었다(`d1.greet`). 카드 첫인사는 표의 A · B 열 그대로, 분기 칸이 비면 B.
3. 같은 화면에 기존 일정 안내 글이 있다(DAY 1 일정 첫 줄 「예약표에 시간은 두 칸이다…」). 대본 장면 뒤에 붙어 나온다. 어색하면 Codex가 `schedule.narration`을 대본 흐름에 맞게 정리해 주면 좋겠다.
4. DAY 1 §6 기록 줄과 기존 「오늘 기록」 상자는 같은 글이라, 대본 장면이 보였으면 상자를 접는다(대본 저장만).

## 시험
[`game/tests/tutscene.test.ts`](../../tests/tutscene.test.ts): 자리글 · 변수 이름 검사, DAY 1 SET 2 · 인사 A · B · 기록, DAY 1~7을 세 가지 길(시간 확인 · 앞부분 같이 · 연락 안 함)로 끝까지, 건너뛰기, 첫 주 건너뛰기, 새 칸 없는 옛 저장, 저장 왕복. 기존 `fixed4.test.ts`는 DAY 2 저녁 LINK 글이 대본으로 바뀐 줄만 고침.
`tutscene.test.ts` 확장(50개): 9가지 각각 실제 조건에서만 뜨는지 · 옛 저장 · 건너뛰기 길, 자리글 4곳 목록 검사, 소개 장면 봤음 표시.

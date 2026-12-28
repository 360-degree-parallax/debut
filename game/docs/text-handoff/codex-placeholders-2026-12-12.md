# Codex 화면 글 인계 — 남은 「(자리글)」 모음 (2026-12-12)

**현행 대조**　[가로 전용 DEC-193](../../../AGENTS.md#landscape) · [당시 인계와 현행 수정 절차](README.md)

[Claude → Codex] 이번 주 Claude가 만든 기능의 글 자리를 모았습니다. 값이 「(자리글)」인 칸만 채우면 됩니다. 칸 옆 `_todo: codex`는 다 채운 뒤 지워 주세요(검사가 「(자리글)」이 없고 `_todo`도 없으면 통과합니다).

## 지킬 것
- 숨김 값 낱말(라포 · 가드 · 케미 · 콤비 · 크랙 · 충성 · 기질 · 화법 · 포텐)과 성공 % · 숫자 확률은 쓰지 않습니다.
- `{이름}` · `{n}` · `{그룹}` · `{adv}` 같은 변수는 그대로 둡니다(이름 바꾸지 않기). 변수가 없는 칸에 새 변수를 넣지 않습니다.
- 칸에 적힌 지금 글은 **뜻 설명**입니다(예: 「(자리글) 대표의 요청 · 연습 {n}번」). 그 뜻대로 게임 말투로 다시 쓰면 됩니다.
- 짧게: 카드 · 버튼 · 이름표는 2~8자, 한 줄 글은 한 화면 줄(약 24자) 안.

| 순서 | 파일 | 칸(JSON 경로) | 지금 값(뜻) |
|---|---|---|---|
| 1 | [`data/tutorial.json`](../../data/tutorial.json) | `name.narration` | (자리글) 팀 이름을 정할 시간이다. 오늘부터 이 이름으로 불린다. |
| 1 | [`data/tutorial.json`](../../data/tutorial.json) | `name.title` | (자리글) 그룹 이름 |
| 1 | [`data/tutorial.json`](../../data/tutorial.json) | `fandom.row` | (자리글) 팬덤 이름을 지어 볼까 |
| 1 | [`data/tutorial.json`](../../data/tutorial.json) | `fandom.prompt` | (자리글) 첫 팬 반응이 올라왔다. 팬덤 이름을 정해 주자. |
| 1 | [`data/tutorial.json`](../../data/tutorial.json) | `fandom.later` | (자리글) 나중에 |
| 1 | [`data/tutorial.json`](../../data/tutorial.json) | `fandom.done` | (자리글) 팬덤 이름이 정해졌다. |
| 1 | [`data/tutorial.json`](../../data/tutorial.json) | `record.day1.bad` | (자리글) |
| 1 | [`data/tutorial.json`](../../data/tutorial.json) | `report.head` | (자리글) |
| 1 | [`data/tutorial.json`](../../data/tutorial.json) | `report.first` | (자리글) |
| 1 | [`data/tutorial.json`](../../data/tutorial.json) | `report.recent` | (자리글) |
| 1 | [`data/tutorial.json`](../../data/tutorial.json) | `report.change.up` | (자리글) |
| 1 | [`data/tutorial.json`](../../data/tutorial.json) | `report.change.same` | (자리글) |
| 1 | [`data/tutorial.json`](../../data/tutorial.json) | `report.change.down` | (자리글) |
| 1 | [`data/tutorial.json`](../../data/tutorial.json) | `coach.tile` | (자리글) |
| 1 | [`data/tutorial.json`](../../data/tutorial.json) | `coach.card` | (자리글) |
| 1 | [`data/tutorial.json`](../../data/tutorial.json) | `coach.confirm` | (자리글) |
| 1 | [`data/tutorial.json`](../../data/tutorial.json) | `coach.approach` | (자리글) |
| 1 | [`data/tutorial.json`](../../data/tutorial.json) | `coach.start` | (자리글) |
| 1 | [`data/tutorial.json`](../../data/tutorial.json) | `coach.end` | (자리글) |
| 1 | [`data/tutorial.json`](../../data/tutorial.json) | `coach.link` | (자리글) |
| 2 | [`data/hand.json`](../../data/hand.json) | `home.paperTag` | (자리글) ✅ 적용 완료(2026-12-12) |
| 2 | [`data/hand.json`](../../data/hand.json) | `home.gut.high` | (자리글) ✅ 적용 완료(2026-12-12) |
| 2 | [`data/hand.json`](../../data/hand.json) | `home.gut.fair` | (자리글) ✅ 적용 완료(2026-12-12) |
| 2 | [`data/hand.json`](../../data/hand.json) | `home.gut.shaky` | (자리글) ✅ 적용 완료(2026-12-12) |
| 2 | [`data/hand.json`](../../data/hand.json) | `home.gut.hard` | (자리글) ✅ 적용 완료(2026-12-12) |
| 2 | [`data/raising.json`](../../data/raising.json) | `familiarHead.text` | (자리글) 익숙함 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/raising.json`](../../data/raising.json) | `familiar.1.text` | (자리글) 조금 익숙해졌다 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/raising.json`](../../data/raising.json) | `familiar.2.text` | (자리글) 꽤 익숙해졌다 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/raising.json`](../../data/raising.json) | `familiar.3.text` | (자리글) 아주 익숙해졌다 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/raising.json`](../../data/raising.json) | `combo.vocal_stage.text` | (자리글) 보컬 연습 뒤 무대 연습, 호흡이 맞았다 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/raising.json`](../../data/raising.json) | `combo.practice_rest.text` | (자리글) 연습 뒤 푹 쉬어 회복이 빨랐다 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/raising.json`](../../data/raising.json) | `combo.variety_fan.text` | (자리글) 예능 뒤 팬 소통으로 이어졌다 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/raising.json`](../../data/raising.json) | `combo.talk_practice.text` | (자리글) 얘기를 나눈 뒤라 연습이 즐거웠다 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/raising.json`](../../data/raising.json) | `combo.report_meeting.text` | (자리글) 보고를 마치고 미팅에 나서 말이 잘 통했다 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/raising.json`](../../data/raising.json) | `ui.comboLink.text` | (자리글) 조합 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/raising.json`](../../data/raising.json) | `ui.askPin.text` | (자리글) 이번 주 요청에 닿는 카드 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/raising.json`](../../data/raising.json) | `ui.resultsHead.text` | (자리글) 지난주 요청 결과 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/raising.json`](../../data/raising.json) | `ui.resultsClose.text` | (자리글) 확인 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/raising.json`](../../data/raising.json) | `ui.prev.text` | (자리글) 이전 면 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/raising.json`](../../data/raising.json) | `ui.next.text` | (자리글) 다음 면 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/raising.json`](../../data/raising.json) | `ui.dots.text` | (자리글) 지금 면 {n} ✅ 적용 완료(2026-12-12) |
| 2 | [`data/raising.json`](../../data/raising.json) | `ui.detail.text` | (자리글) 자세히 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/raising.json`](../../data/raising.json) | `ui.detailClose.text` | (자리글) 자세히 닫기 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/raising.json`](../../data/raising.json) | `ui.board.text` | (자리글) 카드 판 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/asks.json`](../../data/asks.json) | `head.text` | (자리글) 이번 주 요청 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/asks.json`](../../data/asks.json) | `labels.ceo.practice.text` | (자리글) 대표의 요청 · 연습 {n}번 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/asks.json`](../../data/asks.json) | `labels.ceo.variety.text` | (자리글) 대표의 요청 · 예능 업무 {n}번 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/asks.json`](../../data/asks.json) | `labels.ceo.rest.text` | (자리글) 대표의 요청 · 휴식 {n}번 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/asks.json`](../../data/asks.json) | `labels.member.practice.text` | (자리글) {이름}의 요청 · 연습 {n}번 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/asks.json`](../../data/asks.json) | `labels.member.vocal.text` | (자리글) {이름}의 요청 · 보컬 연습 {n}번 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/asks.json`](../../data/asks.json) | `labels.member.dance.text` | (자리글) {이름}의 요청 · 댄스 연습 {n}번 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/asks.json`](../../data/asks.json) | `labels.member.variety.text` | (자리글) {이름}의 요청 · 예능 업무 {n}번 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/asks.json`](../../data/asks.json) | `labels.member.rest.text` | (자리글) {이름}의 요청 · 휴식 {n}번 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/asks.json`](../../data/asks.json) | `labels.member.talk.text` | (자리글) {이름}의 요청 · 대화 {n}번 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/asks.json`](../../data/asks.json) | `labels.member.meal.text` | (자리글) {이름}의 요청 · 같이 밥 먹기 {n}번 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/asks.json`](../../data/asks.json) | `outcome.reward.ceo.text` | (자리글) 대표가 흡족해했다 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/asks.json`](../../data/asks.json) | `outcome.reward.member.text` | (자리글) {이름}이 기뻐했다 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/asks.json`](../../data/asks.json) | `outcome.miss.ceo.text` | (자리글) 대표가 아쉬워했다 ✅ 적용 완료(2026-12-12) |
| 2 | [`data/asks.json`](../../data/asks.json) | `outcome.miss.member.text` | (자리글) {이름}이 서운해했다 ✅ 적용 완료(2026-12-12) |
| 3 | [`data/morning.json`](../../data/morning.json) | `rows.evaluation` | (자리글) 평가 결과가 나왔어요 ✅ 적용 완료(2026-12-12) |
| 3 | [`data/morning.json`](../../data/morning.json) | `rows.report` | (자리글) 대표 보고서가 와 있어요 ✅ 적용 완료(2026-12-12) |
| 3 | [`data/morning.json`](../../data/morning.json) | `rows.ledger` | (자리글) 월말 노트북이 와 있어요 ✅ 적용 완료(2026-12-12) |
| 3 | [`data/morning.json`](../../data/morning.json) | `rows.offer` | (자리글) 회사에서 온 제안이 있어요 ✅ 적용 완료(2026-12-12) |
| 3 | [`data/morning.json`](../../data/morning.json) | `rows.meeting` | (자리글) 회의가 잡혀 있어요 ✅ 적용 완료(2026-12-12) |
| 3 | [`data/morning.json`](../../data/morning.json) | `eval.target` | (자리글) 기준 ✅ 적용 완료(2026-12-12) |
| 3 | [`data/morning.json`](../../data/morning.json) | `eval.avg` | (자리글) 팀 본업 평균 ✅ 적용 완료(2026-12-12) |
| 3 | [`data/morning.json`](../../data/morning.json) | `eval.extendHead` | (자리글) 평가 연장 ✅ 적용 완료(2026-12-12) |
| 3 | [`data/morning.json`](../../data/morning.json) | `eval.extendDays` | (자리글) {n}일 더 ✅ 적용 완료(2026-12-12) |
| 3 | [`data/morning.json`](../../data/morning.json) | `eval.drillHead` | (자리글) 특별 훈련 주간 ✅ 적용 완료(2026-12-12) |
| 3 | [`data/morning.json`](../../data/morning.json) | `eval.drillDays` | (자리글) 오늘부터 {n}일 동안 오전은 보충 연습이에요 ✅ 적용 완료(2026-12-12) |
| 3 | [`data/morning.json`](../../data/morning.json) | `eval.ceo.pass` | (자리글) 대표 한마디 · 통과 ✅ 적용 완료(2026-12-12) |
| 3 | [`data/morning.json`](../../data/morning.json) | `eval.ceo.close` | (자리글) 대표 한마디 · 아슬아슬 ✅ 적용 완료(2026-12-12) |
| 3 | [`data/morning.json`](../../data/morning.json) | `eval.ceo.fail` | (자리글) 대표 한마디 · 미달 ✅ 적용 완료(2026-12-12) |
| 3 | [`data/morning.json`](../../data/morning.json) | `drill.label` | (자리글) 특별 훈련 ✅ 적용 완료(2026-12-12) |
| 3 | [`data/morning.json`](../../data/morning.json) | `drill.lock` | (자리글) 평가 때문에 잡힌 보충 연습이라 바꿀 수 없어요 ✅ 적용 완료(2026-12-12) |
| 3 | [`data/tasks.json`](../../data/tasks.json) | `tasks[7].text.success` | (자리글) 보충 연습 성공 한 줄 ✅ 적용 완료(2026-12-12) |
| 3 | [`data/tasks.json`](../../data/tasks.json) | `tasks[7].text.fail` | (자리글) 보충 연습 실패 한 줄 ✅ 적용 완료(2026-12-12) |
| 3 | [`data/tasks.json`](../../data/tasks.json) | `tasks[7].text.great` | (자리글) 보충 연습 대성공 한 줄 ✅ 적용 완료(2026-12-12) |
| 3 | [`data/tasks.json`](../../data/tasks.json) | `tasks[7].text.botch` | (자리글) 보충 연습 크게 실패 한 줄 ✅ 적용 완료(2026-12-12) |
| 3 | [`data/today.json`](../../data/today.json) | `appr.train_team4.order` | (자리글) 네 명 합동 연습 · 트레이너가 순서를 짚을 때 숨은 영향 한 줄 ✅ 적용 완료(2026-12-12) |
| 3 | [`data/today.json`](../../data/today.json) | `appr.train_drill.order` | (자리글) 보충 연습 · 트레이너가 순서를 짚을 때 숨은 영향 한 줄 ✅ 적용 완료(2026-12-12) |
| 3 | [`data/today.json`](../../data/today.json) | `appr.train_drill.free` | (자리글) 보충 연습 · 멤버끼리 맞출 때 숨은 영향 한 줄 ✅ 적용 완료(2026-12-12) |
| 3 | [`data/today.json`](../../data/today.json) | `appr.train_team4.free` | (자리글) 네 명 합동 연습 · 멤버끼리 맞출 때 숨은 영향 한 줄 ✅ 적용 완료(2026-12-12) |
| 4 | [`data/feed.json`](../../data/feed.json) | `link.team` | (자리글) 네 명이 합동 연습을 마친 날, 팬 글 이야기가 돈다 ✅ 적용 완료(2026-12-12) |
| 4 | [`data/feed.json`](../../data/feed.json) | `team.photo` | (자리글) 네 사람 연습 사진 ✅ 적용 완료(2026-12-12) |
| 4 | [`data/feed.json`](../../data/feed.json) | `team.post` | (자리글) {그룹} 네 명 합동 연습 반응 글 ✅ 적용 완료(2026-12-12) |
| 4 | [`data/feed.json`](../../data/feed.json) | `team.lines[0]` | (자리글) 댓글 하나 ✅ 적용 완료(2026-12-12) |
| 4 | [`data/feed.json`](../../data/feed.json) | `team.lines[1]` | (자리글) 댓글 둘 ✅ 적용 완료(2026-12-12) |
| 4 | [`data/feed.json`](../../data/feed.json) | `team.lines[2]` | (자리글) 댓글 셋 ✅ 적용 완료(2026-12-12) |
| 4 | [`data/hints.json`](../../data/hints.json) | `pieces.team.combi.+.c` | (자리글) 네 사람의 호흡이 {adv}맞고 ✅ 적용 완료(2026-12-12) |
| 4 | [`data/hints.json`](../../data/hints.json) | `pieces.team.combi.+.f` | (자리글) 네 사람의 호흡이 {adv}맞을 것 같다 ✅ 적용 완료(2026-12-12) |
| 4 | [`data/hints.json`](../../data/hints.json) | `pieces.team.combi.-.c` | (자리글) 네 사람의 호흡이 {adv}흐트러지고 ✅ 적용 완료(2026-12-12) |
| 4 | [`data/hints.json`](../../data/hints.json) | `pieces.team.combi.-.f` | (자리글) 네 사람의 호흡이 {adv}흐트러질 것 같다 ✅ 적용 완료(2026-12-12) |
| 4 | [`data/hints.json`](../../data/hints.json) | `pieces.team.crack.+.c` | (자리글) 서로 {adv}불편해지고 ✅ 적용 완료(2026-12-12) |
| 4 | [`data/hints.json`](../../data/hints.json) | `pieces.team.crack.+.f` | (자리글) 서로 {adv}불편해질 것 같다 ✅ 적용 완료(2026-12-12) |
| 4 | [`data/hints.json`](../../data/hints.json) | `pieces.team.crack.-.c` | (자리글) 서로 {adv}풀리고 ✅ 적용 완료(2026-12-12) |
| 4 | [`data/hints.json`](../../data/hints.json) | `pieces.team.crack.-.f` | (자리글) 서로 {adv}풀릴 것 같다 ✅ 적용 완료(2026-12-12) |
| 4 | [`data/hints.json`](../../data/hints.json) | `pieces.team.battle.+.c` | (자리글) 서로를 {adv}의식하고 ✅ 적용 완료(2026-12-12) |
| 4 | [`data/hints.json`](../../data/hints.json) | `pieces.team.battle.+.f` | (자리글) 서로를 {adv}의식할 것 같다 ✅ 적용 완료(2026-12-12) |

모두 99칸. **2026-12-12 적용 현황**: 위 표에서 ✅ 표시된 79칸은 `game/data/`에 넣음(Claude). 남은 것: `tutorial.json` 21칸(다른 작업이 맡음) · 표 밖 `morning.json` askLine 3칸(DEC-122) · `today.json` song_rehearsal 2칸 · `tasks.json` song_rehearsal 이름 · 방식 · 판정 글 · `expression-alias.json stillArt`.

## 표 밖에 남은 글 일
- **튜토리얼 강조 말풍선 7칸**(`tutorial.json coach.*`): 단계마다 무엇을 누르게 하는지는 같은 파일 `coach._notes`에 적혀 있습니다. 강조할 낱말은 `[[낱말]]`로 감싸면 굵게 보입니다. 「건너뛰기」 단추 글도 확인해 주세요.
- **대사 줄마다 표정**: 대화 화면이 줄마다 표정(`mood`)을 읽을 수 있습니다. 첫 주 · 첫 출근 대사에 `mood`(예: smile · surprised)를 달아 주면 상반신 표정이 바뀝니다. 쓸 수 있는 표정 이름은 [`data/dialogue-art.json`](../../data/dialogue-art.json)의 사람별 `expressions`.
- **처음 「상가 2층」 장면**: 대화 화면으로 바꾸는 중입니다. 내레이션과 대표 말이 한 줄에 섞인 곳은 Claude가 두 줄로 나눕니다(낱말은 그대로). 나뉜 뒤 어색하면 다듬어 주세요.
- **월요일 아침 창 · 지난주 요청 결과 한 줄**(DEC-122): 곧 `morning.json`에 새 칸이 「(자리글)」로 생깁니다.
- **멤버 컬러**([`data/member-colors.json`](../../data/member-colors.json), 지금 가안): 첫 4인 응원봉 색 확정.

## 다음에 생길 글(기능이 들어오면 Claude가 자리를 만듦)
- 데뷔곡 제작 화면(3개월차, 기획 문서는 이미 있음)
- 데뷔 장면(폴라로이드 큰 장면)
- 표승재 사건 연결 뒤 빠진 연결 글이 있으면 따로 알림

## DEC-128 새 글 자리 (훈련만 하는 판 막기)
[`data/pressure.json`](../../data/pressure.json) 한 파일입니다. 값이 「(자리글)」인 칸만 채우고, 다 채우면 맨 위 `_todo: codex`를 지워 주세요. 숨김 값 낱말 · 숫자 확률은 쓰지 않고, 변수(`{이름}` · `{업무}`)는 그대로 둡니다.

| 칸(JSON 경로) | 어디에 나오나 | 지금 값(뜻) |
|---|---|---|
| `debt.warn[0]` | 대표가 LINK로 보내는 첫 경고(잔고가 마이너스로 며칠 이어질 때 한 번) | (자리글) 대표: 잔고가 마이너스예요. 이대로 두면 곤란해요. |
| `debt.limit[0]` | 마이너스가 더 길어질 때 대표 LINK(연습실 비용이 오르고, 돈 되는 일을 잡아 왔다는 말) | (자리글) 대표: 연습실 비용이 올랐어요. 돈 되는 일을 먼저 잡아 올게요. |
| `card.title` | 손패의 「대표가 잡아 온 일정」 카드 제목 | (자리글) 대표가 잡아 온 일정 |
| `card.reason[0]` | 같은 카드 이유 한 줄(`{업무}`) | (자리글) 대표가 돈이 되는 일을 잡아 왔다. {업무}. |
| `bored[0..2]` | 연습만 이어진 멤버가 LINK로 보내는 불만(여러 줄 중 하나가 날 · 멤버로 골라짐) | (자리글) 매니저님, 요즘 연습만 해서 좀 지쳐요. 외 둘 |
| `goal.pop` | 홈 목표 줄 옆 이름표(데뷔 평가가 목표일 때 「인기 12 / 28」 꼴) | (자리글) 인기 |
| `evalStage.label` | 평가 장면 줄 이름표(인기 · 기준) | (자리글) 인기 |
| `evalStage.fail` | 실력은 됐는데 인기가 모자라 연장될 때 대표 한마디 | (자리글) 대표: 실력은 됐는데 알려진 게 부족해요. 현장에 더 나가야 해요. |

글 방향 메모: 대표는 사용자를 몰아붙이지 않고 짧게 알립니다(대표 압박 없음, DEC-128). 불만 톡은 투정이 아니라 「다른 일도 하고 싶다」는 쪽입니다.

## DEC-129 새 글 자리 (돈으로 사는 일: 외부 레슨 · 멤버 케어)
파일 둘입니다: [`data/support.json`](../../data/support.json)(화면 글, 맨 위 `_todo: codex`)과 [`data/tasks.json`](../../data/tasks.json)의 새 업무 셋(`lesson_ext` · `care_leave` · `care_dinner`, 각 업무 안 `_todo: codex`). 값이 「(자리글)」인 칸만 채우고, 다 채우면 `_todo`를 지워 주세요. 숨김 값 낱말 · 성공 % · 숫자 확률은 쓰지 않습니다. **금액은 글에 쓰지 않습니다**(화면이 따로 돈으로 보여 줍니다). 병원 동행(`care_clinic`)은 글이 이미 있어서 바꾸지 않습니다. 변수는 `{이름}` 계열만(기존 업무 글과 같은 조사 표기 `{이름:은/는}` 사용).

글 방향 메모: 매니저가 자기 재량으로, 작지만 분명한 돈을 쓰는 장면입니다. 레슨은 「돈을 들인 만큼 확실히 는다」, 휴가 · 회식은 「돌봄」의 결(대표 결재 없음, 생색내지 않기).

| 파일 | 칸(JSON 경로) | 어디에 나오나 | 지금 값(뜻) |
|---|---|---|---|
| [`data/support.json`](../../data/support.json) | `programNote.lesson` | 직접 일정 잡기 줄 설명(외부 레슨) | (자리글) 외부 강사에게 한 명을 맡긴다. 돈이 들지만 연습보다 더 크게 는다. |
| [`data/support.json`](../../data/support.json) | `programNote.clinic` | 같은 줄(병원 동행) | (자리글) 멤버와 병원에 간다. 돈이 든다. |
| [`data/support.json`](../../data/support.json) | `programNote.leave` | 같은 줄(짧은 휴가) | (자리글) 한 명에게 하루 휴가를 준다. 돈이 들지만 크게 쉰다. |
| [`data/support.json`](../../data/support.json) | `programNote.dinner` | 같은 줄(회식) | (자리글) 다 같이 회식한다. 돈이 든다. |
| [`data/support.json`](../../data/support.json) | `ui.noMoney` | 잔고가 모자라 비활성인 줄의 이유 | (자리글) 잔고가 모자라서 못 해요. |
| [`data/support.json`](../../data/support.json) | `ui.onLeave` | 휴가 중인 멤버를 같은 날 다른 칸에 못 넣을 때 이유 | (자리글) 그날 휴가라 다른 일정에 못 넣어요. |
| [`data/tasks.json`](../../data/tasks.json) | `lesson_ext.name` | 업무 이름(외부 레슨) | (자리글) 외부 레슨 |
| [`data/tasks.json`](../../data/tasks.json) | `lesson_ext.approaches[0..6].label` | 레슨 축 이름(보컬 · 댄스 · 래핑 · 무대 · 예능 · 소통 · 매력 순) | (자리글) 보컬 레슨 외 여섯 |
| [`data/tasks.json`](../../data/tasks.json) | `lesson_ext.text.success` (`great` · `fail` · `botch`도 같은 글) | 칸이 끝난 뒤 결과 한 줄. 판정이 없어 늘 성공 글이 나옴 — 다른 셋은 같게 두어도 됨 | (자리글) 외부 레슨 한 줄 |
| [`data/tasks.json`](../../data/tasks.json) | `care_leave.name` · `care_leave.approaches[0].label` | 짧은 휴가 이름 · 방식 | (자리글) 짧은 휴가 |
| [`data/tasks.json`](../../data/tasks.json) | `care_leave.text.success` (나머지 셋 같게) | 결과 한 줄(`{이름}` 쓸 수 있음) | (자리글) 짧은 휴가 한 줄 |
| [`data/tasks.json`](../../data/tasks.json) | `care_dinner.name` · `care_dinner.approaches[0].label` | 회식 이름 · 방식 | (자리글) 회식 · (자리글) 다 같이 회식 |
| [`data/tasks.json`](../../data/tasks.json) | `care_dinner.text.success` (나머지 셋 같게) | 결과 한 줄 | (자리글) 회식 한 줄 |

## DEC-129 ② 새 글 자리 (컴백 제작 예산 · 대표 결재)
[`data/budget.json`](../../data/budget.json) 한 파일입니다(맨 위 `_todo: codex`). 값이 「(자리글)」인 칸만 채우고, 다 채우면 `_todo`를 지워 주세요. 숨김 값 낱말 · 숫자 · 성공 % · 대표 성향 이름(실리 · 인정 · 명분)을 글에 쓰지 않습니다. **금액은 글에 쓰지 않습니다**(화면이 따로 돈으로 보여 줍니다). 변수는 `{단계}`(고른 단계 이름)만 쓸 수 있습니다.

글 방향 메모: 대표 말은 성향마다 말투가 달라야 합니다 — 플레이어는 이름을 모르고 **말투로 짐작**합니다. `ceo.*.실리`는 돈 계산 · 숫자에 밝은 말투, `인정`은 믿음 · 사람을 보는 말투, `명분`은 체면 · 그림을 보는 말투(키 이름은 코드가 쓰는 것이라 그대로 두고, 글에는 그 이름을 쓰지 않음). 반려 · 보류는 사용자를 몰아붙이지 않고 이유를 한 줄로 짧게(`reason.*`가 뒤에 붙음).

| 칸(JSON 경로) | 어디에 나오나 | 지금 값(뜻) |
|---|---|---|
| `ui.head` | 제작 예산 단계 제목 | (자리글) 이번 컴백 제작 예산 |
| `ui.intro` | 단계 위 설명 한 줄 | (자리글) 곡 · 뮤직비디오 · 의상에 얼마를 쓸까. 기본보다 크면 대표 결재가 필요하다. |
| `ui.costLine` | 단계 카드의 「제작비 150만원」 앞 이름표 | (자리글) 제작비 |
| `ui.needsOk` | 보통 · 크게 카드의 「결재 필요」 표시 | (자리글) 대표 결재가 필요하다. |
| `ui.hold` | 보류된 단계를 또 올리려 할 때 · 보류 상자 뒤 한 줄 | (자리글) 보류됐다. 더 낮은 단계로 다시 올리자. |
| `ui.send` | 보통 · 크게를 고른 뒤 버튼 이름 | (자리글) 품의 올리기 |
| `ui.reportHint` | 단계 아래 힌트(보고서 작성 · 대표 면담이 결재에 도움) | (자리글) 보고서를 올려 두거나 대표와 면담해 두면 결재가 한결 쉽다. |
| `ui.extraTag` | 크게 예산이 열어 준 콘셉트 카드 표시 | (자리글) 예산으로 열린 카드 |
| `ui.held` | 보류된 단계 카드 표시 | (자리글) 보류 |
| `ui.fallbackTag` | (예비) 낮춰진 예산 표시 | (자리글) 결재가 안 나서 낮춘 예산 |
| `levels.basic · normal · big` `.name` · `.what` | 단계 이름 · 한 줄 설명 | (자리글) 기본 · 보통 · 크게 / 설명 |
| `ceo.approve.{실리 · 인정 · 명분}` | 결재 때 대표 말(성향별 말투) | (자리글) 대표: … 결재합니다. |
| `ceo.hold.{…}` | 보류 때 대표 말(뒤에 `reason`이 붙음) | (자리글) 대표: … 보류할게요. |
| `ceo.reject.{…}` | 반려 때 대표 말(뒤에 `reason`이 붙음) | (자리글) 대표: … 반려합니다. |
| `reason.money · months · trust` | 보류 · 반려 이유 한 줄(잔고 모자람 · 고정비 버틸 날 짧음 · 큰돈을 맡길 믿음 부족) | (자리글) 잔고가 모자란다. 외 둘 |
| `fall.normal · fall.basic` | 반려돼 한 단계 낮아질 때 회의 글 | (자리글) 크게는 어렵고, 보통으로 가자고 한다. 외 하나 |
| `basic` | 기본을 고를 때 회의 글 | (자리글) 기본 예산으로 간다. |
| `result.good · bad` | 결산 때 브리핑 한 줄(결재받은 큰 지출이 잘됨 · 못됨) | (자리글) 제작비를 쓴 보람이 있었다. … 외 하나 |

## 2026-12-13 Claude가 고친 화면 글 (Codex 확인 부탁)
- [`data/link-events.json`](../../data/link-events.json) 재하 프로필 후보 그림 묘사: 「수영복 차림」 → 「수영부 트레이닝복 차림에 젖은 머리」 (사용자 확정, 멤버 나이 고려). 다른 표현이 낫다면 차림만 바꿔 주세요. 수영복 · 노출 차림은 쓰지 않음.
- 튜토리얼 밖 대화 장면도 같은 장소면 새 배경을 씀([`data/vn-art.json`](../../data/vn-art.json): 사무실 장면 → `ilshin-office`, 연습실 장면 → `practice-small`, 연례 행사 장면은 그대로).
## DEC-129 ③ 새 글 자리 (인지도가 여는 문 · 홈 「다음 문」 막대)
파일 셋입니다: [`data/recognition.json`](../../data/recognition.json)(화면 글, 맨 위 `_todo: codex`), [`data/tasks.json`](../../data/tasks.json)의 새 업무 여섯(`ad_small` · `fan_meeting` · `variety_solo` · `ad_big` · `concert_door` · `overseas_offer`, 각 업무 안 `_todo: codex`), [`data/hand.json`](../../data/hand.json)(새 기회 카드의 `chance[].reason` · `titles.chance`). 값이 「(자리글)」인 칸만 채우고, 다 채우면 `_todo`를 지워 주세요. **숫자 · 인기 수치 · 금액은 글에 쓰지 않습니다**(막대는 칸만 보이고, 돈은 화면이 따로 보여 줍니다). 숨김 값 낱말도 쓰지 않습니다.

글 방향 메모: 「더 알려지면 새 일이 들어온다」는 감각. 단골은 「같은 곳에서 또 찾는다」 정도로 가볍게. 콘서트 · 해외 · 팬미팅은 아직 자리 카드입니다(본 이벤트는 나중) — 지금은 제안이 왔다는 한 줄과 결과 한 줄이면 됩니다.

| 파일 | 칸(JSON 경로) | 어디에 나오나 | 지금 값(뜻) |
|---|---|---|---|
| [`data/recognition.json`](../../data/recognition.json) | `bar` | 홈 목표 줄 「다음 문」 막대 앞 글(`{문}` = 문 이름, 뒤에 ▮▮▮▯▯ 칸이 붙음). 320px 폭에서 한 줄에 들어가게 짧게 | (자리글) 다음 문: {문} |
| [`data/recognition.json`](../../data/recognition.json) | `doors.mid` · `doors.high` · `doors.top` | 막대가 가리키는 다음 문 이름. 중간 = 예능 게스트 · 작은 광고 · 팬미팅이 열림, 높음 = 큰 광고 · 단독 예능 · 소극장 콘서트, 아주 높음 = 체육관 · 투어 콘서트 · 해외 제안 | (자리글) 예능 게스트 · 큰 광고 · 콘서트 |
| [`data/recognition.json`](../../data/recognition.json) | `allOpen` | 모든 문이 열렸을 때 쓸 자리(지금은 막대를 숨김, 쓰고 싶으면 알려 주세요) | (자리글) 모든 문이 열렸다 |
| [`data/recognition.json`](../../data/recognition.json) | `locked` | 인지도가 모자라 잠긴 방식 줄 이유(예: 섭외 미팅 「방송 출연을 노린다」) | (자리글) 더 알려지면 열려요 |
| [`data/recognition.json`](../../data/recognition.json) | `client[0..2]` | 단골 1~3 등급 이름표(지금 화면에는 안 나옴 — 자리만) | (자리글) 단골 1 외 둘 |
| [`data/recognition.json`](../../data/recognition.json) | `open.mid` · `open.high` · `open.top` | 문이 처음 열릴 때 한 줄 알림(자리만) | (자리글) 새 문이 열렸다. |
| [`data/tasks.json`](../../data/tasks.json) | `<업무>.name` · `<업무>.approaches[].label` | 새 업무 이름 · 방식 이름. 작은 광고 = 조건 맞춰 계약 · 보수 더 요구 / 팬미팅 = 작은 공간 · 큰 공간 / 단독 예능 = 이야기 중심 · 게임 중심 / 큰 광고 = 조건 맞춰 계약 · 독점 조건 / 콘서트 = 소극장 · 체육관 투어 / 해외 = 조건을 따져 봄 | (자리글) … |
| [`data/tasks.json`](../../data/tasks.json) | `<업무>.text.success` · `fail` · `great` · `botch` | 칸이 끝난 뒤 결과 한 줄(네 칸 모두 다르게 쓰면 좋음) | (자리글) 결과 한 줄 |
| [`data/hand.json`](../../data/hand.json) | `chance[].reason` (새 여섯) | 손패 카드의 「왜 지금인지」 한 줄 | (자리글) 작은 광고 제안이 왔다. 외 다섯 |
| [`data/hand.json`](../../data/hand.json) | `titles.chance.<업무>` (새 여섯) | 손패 카드 겉 제목 | (자리글) 작은 광고 제안 외 다섯 |
## DEC-129 ④ 새 글 자리 (숙소 개선 · 팬 이벤트 · 대표 품의)
파일 하나입니다: [`data/dorm.json`](../../data/dorm.json)(맨 위 `_todo: codex`). 값이 「(자리글)」인 칸만 채우고, 다 채우면 `_todo`를 지워 주세요. **숫자 · 금액 · 성공 %는 글에 쓰지 않습니다**(돈은 화면이 따로 보여 줍니다). 숨김 값 낱말(라포 · 가드 · 케미 · 콤비 · 크랙 · 충성 · 기질 · 화법 · 포텐)과 대표 성향 이름(실리 · 인정 · 명분)도 쓰지 않습니다. 대표 말(`ceo.*`)은 같은 칸 셋이 **성향마다 말투가 달라야** 합니다(돈 계산에 밝은 쪽 · 믿음을 보는 쪽 · 체면을 보는 쪽 — 말투로만 짐작되게, 제작 예산 [`data/budget.json`](../../data/budget.json)과 같은 방식). 대표 말은 `대표:`로 시작해야 화면에서 말풍선으로 보입니다.

**③ 팬미팅 카드와 구분(사용자 확정):** ③의 손패 업무 `fan_meeting`([`data/tasks.json`](../../data/tasks.json))은 **바깥에서 들어온 팬미팅 제안(돈을 번다)**, 이 파일의 `fan.events.host_*`는 **우리가 직접 여는 행사(돈을 쓴다, 대표 결재)**입니다. 이름이 겹쳐 읽히지 않게 「우리가 여는 …」으로 쓰고 「팬미팅」이라는 낱말은 ③ 카드 쪽에 남겨 주세요.

글 방향 메모: 숙소 = 「돈이 계속 나가지만 확실히 쉰다」, 유지비를 못 내면 「한 단계 내려갔다」는 아쉬움. 팬 이벤트 = 팬을 직접 만나는 자리, 컨디션이 나쁘면 반응이 약함. 이유 줄(`reason`)은 숙소 · 팬 이벤트 · (제작 예산은 `budget.json`) 대표 말 뒤에 붙는 한 줄입니다.

| 파일 | 칸(JSON 경로) | 어디에 나오나 | 지금 값(뜻) |
|---|---|---|---|
| [`data/dorm.json`](../../data/dorm.json) | `dorm.head` · `dorm.intro` | 「나」→ 회사 탭 숙소 칸 제목 · 설명 | (자리글) 숙소 / 설명 |
| [`data/dorm.json`](../../data/dorm.json) | `dorm.now` · `dorm.nextHead` · `dorm.upkeepLine` · `dorm.feeLine` | 지금 숙소 · 다음 숙소 · 달마다 유지비 · 올리는 비용의 앞 글자(뒤에 돈이 붙음) | (자리글) 지금 숙소 외 |
| [`data/dorm.json`](../../data/dorm.json) | `dorm.levels[0..3].name` · `.what` | 단계 이름 · 한 줄 효과(0 = 기본, 1~3 = 올린 단계. 밤 회복 · 지루함이 늦게 옴 · 분위기) | (자리글) 손본 숙소 외 |
| [`data/dorm.json`](../../data/dorm.json) | `dorm.sendLabel` · `dorm.max` · `dorm.closed` · `dorm.held` · `dorm.noMoney` | 품의 버튼 · 끝 단계 · 데뷔 전 · 보류 중 · 돈 모자람 한 줄 | (자리글) 품의 올리기 외 |
| [`data/dorm.json`](../../data/dorm.json) | `dorm.ceo.approve · hold · reject.{실리 · 인정 · 명분}` | 숙소 품의 때 대표 말(성향별 말투, 보류 · 반려는 뒤에 `reason`이 붙음) | (자리글) 대표: … |
| [`data/dorm.json`](../../data/dorm.json) | `dorm.done` | 숙소를 올렸을 때 한 줄 | (자리글) 숙소를 새로 꾸몄다. |
| [`data/dorm.json`](../../data/dorm.json) | `dorm.drop.note` · `dorm.drop.ceo[0..1]` | 유지비를 못 내 한 단계 내려갔을 때 월말 알림 · 그날 밤 대표 LINK(둘 중 하나가 나감) | (자리글) 유지비를 못 내서 … |
| [`data/dorm.json`](../../data/dorm.json) | `dorm.result.good` · `dorm.result.bad` | 올린 숙소가 잘됐을 때 월말 알림 한 줄(나쁜 쪽은 자리만, 지금은 내려갈 때 `drop.note`가 대신 나감) | (자리글) 새 숙소에서 … |
| [`data/dorm.json`](../../data/dorm.json) | `fan.head` · `fan.intro` · `fan.costLine` | 팬 이벤트 칸 제목 · 설명 · 드는 돈 앞 글자 | (자리글) 팬 이벤트 외 |
| [`data/dorm.json`](../../data/dorm.json) | `fan.events.host_small · host_event · host_big.name` · `.what` | 행사 이름 · 한 줄 설명(소규모는 매니저 재량, 나머지는 대표 결재) | (자리글) 우리가 여는 작은 팬 모임 · 팬 행사 · 대형 팬 행사 |
| [`data/dorm.json`](../../data/dorm.json) | `fan.sendLabel` · `fan.directLabel` · `fan.gateLocked` · `fan.cooling` · `fan.held` · `fan.noMoney` · `fan.closed` | 버튼(품의 올리기 / 바로 연다) · 인지도가 모자라 잠김 · 얼마 전에 열어 쉬는 중 · 보류 중 · 돈 모자람 · 데뷔 전 | (자리글) 더 알려지면 열 수 있다. 외 |
| [`data/dorm.json`](../../data/dorm.json) | `fan.ceo.approve · hold · reject.{실리 · 인정 · 명분}` | 팬 이벤트 품의 때 대표 말(성향별 말투) | (자리글) 대표: … |
| [`data/dorm.json`](../../data/dorm.json) | `fan.direct` | 매니저 재량으로 열 때 맨 앞 한 줄 | (자리글) 매니저 재량으로 연다. |
| [`data/dorm.json`](../../data/dorm.json) | `fan.done.good · normal · bad` | 이벤트가 끝난 뒤 결과 한 줄(컨디션이 좋았으면 / 보통 / 지쳐서 망함) | (자리글) 팬들이 한목소리로 … |
| [`data/dorm.json`](../../data/dorm.json) | `reason.money · months · trust` | 숙소 · 팬 이벤트 보류 · 반려 이유 한 줄(잔고 모자람 · 고정비 버틸 날 짧음 · 큰돈을 맡길 믿음 부족). 제작 예산 이유 줄은 `budget.json reason`이 따로 있음 | (자리글) 잔고가 모자란다. 외 둘 |
## DEC-131 새 글 자리 (목표 미리 알기 · 예보 줄 · 모의 평가 · 튜토리얼 홍보 일 · 큰 예산 잠금)
[`data/signpost.json`](../../data/signpost.json) 한 파일입니다(맨 위 `_todo: codex`). 값이 「(자리글)」인 칸만 채우고, 다 채우면 `_todo`를 지워 주세요. 숨김 값 낱말 · 숫자 · 퍼센트 · 대표 성향 이름 없이. 예보는 세 칸(닿을 듯 · 빠듯함 · 이대로면 못 닿음)만 말하고 숫자는 안 씁니다. 화살표(↑ → ↓)는 화면이 붙입니다.

| 칸(JSON 경로) | 어디에 나오나 | 지금 값(뜻) |
|---|---|---|
| `forecast.label` | 예보 꼬리표의 접근성 이름(화면엔 안 보임) | (자리글) 인기 흐름 |
| `forecast.up` · `tight` · `down` | 홈 인기 줄 아래 꼬리표 글(2~8자 권장, 화살표는 화면이 앞에 붙임) | (자리글) 닿을 듯 / 빠듯함 / 이대로면 못 닿음 |
| `forecast.hint` | 꼬리표를 눌렀을 때 한 줄 도움말(약 24자 안) | (자리글) 인기는 밖에서 오른다. 홍보 · 일 받기 · 팬 활동을 일정에 넣어 보자. |
| `ceo.down` | 예보 ↓가 5일 이어질 때 대표 LINK 한 통(여러 줄 중 하나) | (자리글) 연습실만 지키면 평가위원은 우리 애들을 몰라. 밖에 나갈 일정을 잡아 봐. |
| `ceo.big` | 첫 콘셉트 회의 뒤 대표 LINK 한 통의 두 줄: ① 다음엔 크게 가 보자, 통장에 넉넉히 있어야 한다 ② 통장이 차도 결재가 확정은 아니다 | (자리글) 다음 컴백은 크게 … / 통장이 찼다고 내가 무조건 결재하는 건 아니고 … |
| `ceo.barFull` | 잔고가 목표 금액에 처음 찼을 때 대표 한마디(찼어도 결재는 그때 가서 본다) | (자리글) 통장은 찼네. 그래도 결재는 그때 가서 보자. |
| `boredOut` | 예보 ↓인 동안 멤버 지루함 톡에 섞이는 「밖에 나가 보고 싶다」 줄(멤버 말투, 여러 줄 중 하나) | (자리글) 매니저님, 저희 밖에 나가 보고 싶어요. … |
| `mock.row` | 모의 평가 창이 줄로 내려갔을 때 홈 「오늘 할 일」 줄 이름 | (자리글) 모의 평가 |
| `mock.who` | 모의 평가를 말하는 사람 이름표(실장) | (자리글) 실장 |
| `mock.open` | 모의 평가 대사 줄들(평가가 열흘 남았다 · 기준 둘을 하나씩 본다, 숫자 없이 「열흘」 같은 말은 됨) | (자리글) 평가가 열흘 남았어. … / 기준 둘을 하나씩 볼게. |
| `mock.pass` · `short` | 기준 한 줄의 결과 낱말 | (자리글) 통과 / 모자람 |
| `mock.criteria.avg` · `pop` | 기준 이름(본업 평균 · 인기) | (자리글) 본업 평균 / 인기 |
| `mock.close` | 확인 버튼 | (자리글) 확인 |
| `mock.recommend.tag` | (A1) 모의 평가 뒤 주간표 목표 버튼 안에 붙는 작은 꼬리표(2~4자). 옛 `mock.card.*`(손패 추천 카드)는 없앰 | (자리글) 추천 |
| `mock.recommend.pop` · `skill` | (A1) 주간표 목표 줄 아래 한 줄. 인기가 모자랄 때(외부 일정 목표 강조) / 본업이 모자랄 때(합동 영상 목표 강조). 숫자 · 퍼센트 없이 | (자리글) 모의 평가에서 인기가 모자랐다. … / 본업이 모자랐다. … |
| `saving.lockReason` | 콘셉트 회의 제작 예산에서 크게가 잠겼을 때 이유 한 줄 | (자리글) 통장이 아직 모자라 크게는 말을 꺼낼 수 없다. |
| `promo.reserve` | (A1) 첫 주 주간표 DAY 5 날짜 칸에 미리 잡힌 홍보 일의 이름표(2~4자). 옛 `promo.nudge` · `promo.gate` · `promo.card.*`(손패 보장 카드 · DAY 7 시작 잠금)는 없앰 | (자리글) 홍보 |
| `promo.ceoPoint` | (A1) 7일째 보고 장면에서, 홍보 일을 한 번도 안 했을 때만 대표가 짚는 한 줄 | (자리글) 이번 주에 밖에 나가는 일을 한 번도 안 잡았네. … |

## A1 옛 카드 정리(2026-12-13)에서 생긴 글 자리
`_todo: codex`가 맨 위에 있는 파일은 다 채운 뒤 지워 주세요. 아래 줄은 위 `signpost.json` 두 줄(`mock.recommend.*` · `promo.reserve` · `promo.ceoPoint`) 말고 새로 생긴 자리입니다.

| 파일 | 칸(JSON 경로) | 어디에 나오나 | 지금 값(뜻) |
|---|---|---|---|
| [`data/hand.json`](../../data/hand.json) | `fixed[fan_host].name` · `text.*` · `approaches[].label` | 주간표에서 팬 행사를 일정 한 칸으로 잡을 때의 업무 이름 · 결과 글 · 방식 이름 셋(작은 팬 모임 · 팬미팅 · 큰 팬 행사). 행사 이름은 `data/dorm.json fan.events`와 같아도 됨. 결과 글 뒤에는 대표 결재 · 행사 결과 줄(`dorm.json fan.done` · `ceo`)이 이어 붙음 | (자리글) 팬 행사 / 행사가 끝났다. / 작은 팬 모임 · 팬미팅 · 큰 팬 행사 |
| [`data/dorm.json`](../../data/dorm.json) | `fan.inSchedule` | 「나」 탭 팬 행사 칸: 하루 단위 때는 여기서 못 열고 주간표에서 잡는다는 안내 | (자리글) 팬 행사는 주간표에서 일정 한 칸으로 잡는다. |
| [`data/opening.json`](../../data/opening.json) | `closedFlow` | 4인을 넘는 옛 저장 · 시험 판을 불러오려 할 때 안내(개발자 모드에서는 안 나옴) | (자리글) 이 저장은 지금 판에서 이어 할 수 없다. 네 명으로 시작하는 판만 열 수 있다. |
| [`data/studio.json`](../../data/studio.json) | `ceoMemo` | (글은 이미 있음 — 손패 화면 글을 옮긴 것) 돈 압박 둘째 단계에서 대표가 잡아 온 돈 되는 일이 「들어온 일」 맨 위에 있을 때, 이번 주 목표 옆 대표 메모 한 줄 | 대표가 잡아 온 일부터 확인해 보자. 연습실 비용이 올랐다. |

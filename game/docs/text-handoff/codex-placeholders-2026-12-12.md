# Codex 화면 글 인계 — 남은 「(자리글)」 모음 (2026-12-12)

[Claude → Codex] 이번 주 Claude가 만든 기능의 글 자리를 모았습니다. 값이 「(자리글)」인 칸만 채우면 됩니다. 칸 옆 `_todo: codex`는 다 채운 뒤 지워 주세요(검사가 「(자리글)」이 없고 `_todo`도 없으면 통과합니다).

## 지킬 것
- 숨김 값 낱말(라포 · 가드 · 케미 · 콤비 · 크랙 · 충성 · 기질 · 화법 · 포텐)과 성공 % · 숫자 확률은 쓰지 않습니다.
- `{이름}` · `{n}` · `{그룹}` · `{adv}` 같은 변수는 그대로 둡니다(이름 바꾸지 않기). 변수가 없는 칸에 새 변수를 넣지 않습니다.
- 칸에 적힌 지금 글은 **뜻 설명**입니다(예: 「(자리글) 대표의 요청 · 연습 {n}번」). 그 뜻대로 게임 말투로 다시 쓰면 됩니다.
- 짧게: 카드 · 버튼 · 이름표는 2~8자, 한 줄 글은 한 화면 줄(약 24자) 안.

| 순서 | 파일 | 칸(JSON 경로) | 지금 값(뜻) |
|---|---|---|---|
| 1 | `data/tutorial.json` | `name.narration` | (자리글) 팀 이름을 정할 시간이다. 오늘부터 이 이름으로 불린다. |
| 1 | `data/tutorial.json` | `name.title` | (자리글) 그룹 이름 |
| 1 | `data/tutorial.json` | `fandom.row` | (자리글) 팬덤 이름을 지어 볼까 |
| 1 | `data/tutorial.json` | `fandom.prompt` | (자리글) 첫 팬 반응이 올라왔다. 팬덤 이름을 정해 주자. |
| 1 | `data/tutorial.json` | `fandom.later` | (자리글) 나중에 |
| 1 | `data/tutorial.json` | `fandom.done` | (자리글) 팬덤 이름이 정해졌다. |
| 1 | `data/tutorial.json` | `record.day1.bad` | (자리글) |
| 1 | `data/tutorial.json` | `report.head` | (자리글) |
| 1 | `data/tutorial.json` | `report.first` | (자리글) |
| 1 | `data/tutorial.json` | `report.recent` | (자리글) |
| 1 | `data/tutorial.json` | `report.change.up` | (자리글) |
| 1 | `data/tutorial.json` | `report.change.same` | (자리글) |
| 1 | `data/tutorial.json` | `report.change.down` | (자리글) |
| 1 | `data/tutorial.json` | `coach.tile` | (자리글) |
| 1 | `data/tutorial.json` | `coach.card` | (자리글) |
| 1 | `data/tutorial.json` | `coach.confirm` | (자리글) |
| 1 | `data/tutorial.json` | `coach.approach` | (자리글) |
| 1 | `data/tutorial.json` | `coach.start` | (자리글) |
| 1 | `data/tutorial.json` | `coach.end` | (자리글) |
| 1 | `data/tutorial.json` | `coach.link` | (자리글) |
| 2 | `data/hand.json` | `home.paperTag` | (자리글) |
| 2 | `data/hand.json` | `home.gut.high` | (자리글) |
| 2 | `data/hand.json` | `home.gut.fair` | (자리글) |
| 2 | `data/hand.json` | `home.gut.shaky` | (자리글) |
| 2 | `data/hand.json` | `home.gut.hard` | (자리글) |
| 2 | `data/raising.json` | `familiarHead.text` | (자리글) 익숙함 |
| 2 | `data/raising.json` | `familiar.1.text` | (자리글) 조금 익숙해졌다 |
| 2 | `data/raising.json` | `familiar.2.text` | (자리글) 꽤 익숙해졌다 |
| 2 | `data/raising.json` | `familiar.3.text` | (자리글) 아주 익숙해졌다 |
| 2 | `data/raising.json` | `combo.vocal_stage.text` | (자리글) 보컬 연습 뒤 무대 연습, 호흡이 맞았다 |
| 2 | `data/raising.json` | `combo.practice_rest.text` | (자리글) 연습 뒤 푹 쉬어 회복이 빨랐다 |
| 2 | `data/raising.json` | `combo.variety_fan.text` | (자리글) 예능 뒤 팬 소통으로 이어졌다 |
| 2 | `data/raising.json` | `combo.talk_practice.text` | (자리글) 얘기를 나눈 뒤라 연습이 즐거웠다 |
| 2 | `data/raising.json` | `combo.report_meeting.text` | (자리글) 보고를 마치고 미팅에 나서 말이 잘 통했다 |
| 2 | `data/raising.json` | `ui.comboLink.text` | (자리글) 조합 |
| 2 | `data/raising.json` | `ui.askPin.text` | (자리글) 이번 주 요청에 닿는 카드 |
| 2 | `data/raising.json` | `ui.resultsHead.text` | (자리글) 지난주 요청 결과 |
| 2 | `data/raising.json` | `ui.resultsClose.text` | (자리글) 확인 |
| 2 | `data/raising.json` | `ui.prev.text` | (자리글) 이전 면 |
| 2 | `data/raising.json` | `ui.next.text` | (자리글) 다음 면 |
| 2 | `data/raising.json` | `ui.dots.text` | (자리글) 지금 면 {n} |
| 2 | `data/raising.json` | `ui.detail.text` | (자리글) 자세히 |
| 2 | `data/raising.json` | `ui.detailClose.text` | (자리글) 자세히 닫기 |
| 2 | `data/raising.json` | `ui.board.text` | (자리글) 카드 판 |
| 2 | `data/asks.json` | `head.text` | (자리글) 이번 주 요청 |
| 2 | `data/asks.json` | `labels.ceo.practice.text` | (자리글) 대표의 요청 · 연습 {n}번 |
| 2 | `data/asks.json` | `labels.ceo.variety.text` | (자리글) 대표의 요청 · 예능 업무 {n}번 |
| 2 | `data/asks.json` | `labels.ceo.rest.text` | (자리글) 대표의 요청 · 휴식 {n}번 |
| 2 | `data/asks.json` | `labels.member.practice.text` | (자리글) {이름}의 요청 · 연습 {n}번 |
| 2 | `data/asks.json` | `labels.member.vocal.text` | (자리글) {이름}의 요청 · 보컬 연습 {n}번 |
| 2 | `data/asks.json` | `labels.member.dance.text` | (자리글) {이름}의 요청 · 댄스 연습 {n}번 |
| 2 | `data/asks.json` | `labels.member.variety.text` | (자리글) {이름}의 요청 · 예능 업무 {n}번 |
| 2 | `data/asks.json` | `labels.member.rest.text` | (자리글) {이름}의 요청 · 휴식 {n}번 |
| 2 | `data/asks.json` | `labels.member.talk.text` | (자리글) {이름}의 요청 · 대화 {n}번 |
| 2 | `data/asks.json` | `labels.member.meal.text` | (자리글) {이름}의 요청 · 같이 밥 먹기 {n}번 |
| 2 | `data/asks.json` | `outcome.reward.ceo.text` | (자리글) 대표가 흡족해했다 |
| 2 | `data/asks.json` | `outcome.reward.member.text` | (자리글) {이름}이 기뻐했다 |
| 2 | `data/asks.json` | `outcome.miss.ceo.text` | (자리글) 대표가 아쉬워했다 |
| 2 | `data/asks.json` | `outcome.miss.member.text` | (자리글) {이름}이 서운해했다 |
| 3 | `data/morning.json` | `rows.evaluation` | (자리글) 평가 결과가 나왔어요 |
| 3 | `data/morning.json` | `rows.report` | (자리글) 대표 보고서가 와 있어요 |
| 3 | `data/morning.json` | `rows.ledger` | (자리글) 월말 노트북이 와 있어요 |
| 3 | `data/morning.json` | `rows.offer` | (자리글) 회사에서 온 제안이 있어요 |
| 3 | `data/morning.json` | `rows.meeting` | (자리글) 회의가 잡혀 있어요 |
| 3 | `data/morning.json` | `eval.target` | (자리글) 기준 |
| 3 | `data/morning.json` | `eval.avg` | (자리글) 팀 본업 평균 |
| 3 | `data/morning.json` | `eval.extendHead` | (자리글) 평가 연장 |
| 3 | `data/morning.json` | `eval.extendDays` | (자리글) {n}일 더 |
| 3 | `data/morning.json` | `eval.drillHead` | (자리글) 특별 훈련 주간 |
| 3 | `data/morning.json` | `eval.drillDays` | (자리글) 오늘부터 {n}일 동안 오전은 보충 연습이에요 |
| 3 | `data/morning.json` | `eval.ceo.pass` | (자리글) 대표 한마디 · 통과 |
| 3 | `data/morning.json` | `eval.ceo.close` | (자리글) 대표 한마디 · 아슬아슬 |
| 3 | `data/morning.json` | `eval.ceo.fail` | (자리글) 대표 한마디 · 미달 |
| 3 | `data/morning.json` | `drill.label` | (자리글) 특별 훈련 |
| 3 | `data/morning.json` | `drill.lock` | (자리글) 평가 때문에 잡힌 보충 연습이라 바꿀 수 없어요 |
| 3 | `data/tasks.json` | `tasks[7].text.success` | (자리글) 보충 연습 성공 한 줄 |
| 3 | `data/tasks.json` | `tasks[7].text.fail` | (자리글) 보충 연습 실패 한 줄 |
| 3 | `data/tasks.json` | `tasks[7].text.great` | (자리글) 보충 연습 대성공 한 줄 |
| 3 | `data/tasks.json` | `tasks[7].text.botch` | (자리글) 보충 연습 크게 실패 한 줄 |
| 3 | `data/today.json` | `appr.train_team4.order` | (자리글) 네 명 합동 연습 · 트레이너가 순서를 짚을 때 숨은 영향 한 줄 |
| 3 | `data/today.json` | `appr.train_drill.order` | (자리글) 보충 연습 · 트레이너가 순서를 짚을 때 숨은 영향 한 줄 |
| 3 | `data/today.json` | `appr.train_drill.free` | (자리글) 보충 연습 · 멤버끼리 맞출 때 숨은 영향 한 줄 |
| 3 | `data/today.json` | `appr.train_team4.free` | (자리글) 네 명 합동 연습 · 멤버끼리 맞출 때 숨은 영향 한 줄 |
| 4 | `data/feed.json` | `link.team` | (자리글) 네 명이 합동 연습을 마친 날, 팬 글 이야기가 돈다 |
| 4 | `data/feed.json` | `team.photo` | (자리글) 네 사람 연습 사진 |
| 4 | `data/feed.json` | `team.post` | (자리글) {그룹} 네 명 합동 연습 반응 글 |
| 4 | `data/feed.json` | `team.lines[0]` | (자리글) 댓글 하나 |
| 4 | `data/feed.json` | `team.lines[1]` | (자리글) 댓글 둘 |
| 4 | `data/feed.json` | `team.lines[2]` | (자리글) 댓글 셋 |
| 4 | `data/hints.json` | `pieces.team.combi.+.c` | (자리글) 네 사람의 호흡이 {adv}맞고 |
| 4 | `data/hints.json` | `pieces.team.combi.+.f` | (자리글) 네 사람의 호흡이 {adv}맞을 것 같다 |
| 4 | `data/hints.json` | `pieces.team.combi.-.c` | (자리글) 네 사람의 호흡이 {adv}흐트러지고 |
| 4 | `data/hints.json` | `pieces.team.combi.-.f` | (자리글) 네 사람의 호흡이 {adv}흐트러질 것 같다 |
| 4 | `data/hints.json` | `pieces.team.crack.+.c` | (자리글) 서로 {adv}불편해지고 |
| 4 | `data/hints.json` | `pieces.team.crack.+.f` | (자리글) 서로 {adv}불편해질 것 같다 |
| 4 | `data/hints.json` | `pieces.team.crack.-.c` | (자리글) 서로 {adv}풀리고 |
| 4 | `data/hints.json` | `pieces.team.crack.-.f` | (자리글) 서로 {adv}풀릴 것 같다 |
| 4 | `data/hints.json` | `pieces.team.battle.+.c` | (자리글) 서로를 {adv}의식하고 |
| 4 | `data/hints.json` | `pieces.team.battle.+.f` | (자리글) 서로를 {adv}의식할 것 같다 |

모두 99칸.

## 표 밖에 남은 글 일
- **튜토리얼 강조 말풍선 7칸**(`tutorial.json coach.*`): 단계마다 무엇을 누르게 하는지는 같은 파일 `coach._notes`에 적혀 있습니다. 강조할 낱말은 `[[낱말]]`로 감싸면 굵게 보입니다. 「건너뛰기」 단추 글도 확인해 주세요.
- **대사 줄마다 표정(`mood`)**: 대사 줄(`{ "who": "...", "text": "..." }`)에 선택 칸 `"mood": "smile"`을 달면 그 줄부터 말하는 사람의 상반신 일러스트 표정이 바뀝니다. 안 달면 지금처럼 기본(neutral). 달 수 있는 곳: `data/firstweek.json` scenes → variants → lines · `data/opening.json` prologue.office. 쓸 수 있는 값: 공통 표정 `neutral · smile · focus · stern · down · surprise · ok`(+ 얼굴 기분 `flat · base · cry · serious · upset`, 도트 이름 `grin · surprised · tired · pensive · uncertain · objecting · focused`). 사람에게 그 표정 파일이 없으면 자동으로 가까운 파일(없으면 neutral)로 보입니다. 모르는 값을 쓰면 `npm run check`(tools/check-config.mjs)가 오류로 막습니다. 라포 · 가드 같은 숨김 값을 보고 표정을 고르지 않습니다(장면의 분위기만 보고 고름). 일러스트가 있는 사람: 대표(ceo) · T01 · T02 · T03 · T20.
- **처음 「상가 2층」 장면**: 대화 화면으로 바꾸는 중입니다. 내레이션과 대표 말이 한 줄에 섞인 곳은 Claude가 두 줄로 나눕니다(낱말은 그대로). 나뉜 뒤 어색하면 다듬어 주세요.
- **월요일 아침 창 · 지난주 요청 결과 한 줄**(DEC-122): 곧 `morning.json`에 새 칸이 「(자리글)」로 생깁니다.
- **멤버 컬러**(`data/member-colors.json`, 지금 가안): 첫 4인 응원봉 색 확정.

## 다음에 생길 글(기능이 들어오면 Claude가 자리를 만듦)
- 데뷔곡 제작 화면(3개월차, 기획 문서는 이미 있음)
- 데뷔 장면(폴라로이드 큰 장면)
- 표승재 사건 연결 뒤 빠진 연결 글이 있으면 따로 알림

## DEC-128 새 글 자리 (훈련만 하는 판 막기)
`data/pressure.json` 한 파일입니다. 값이 「(자리글)」인 칸만 채우고, 다 채우면 맨 위 `_todo: codex`를 지워 주세요. 숨김 값 낱말 · 숫자 확률은 쓰지 않고, 변수(`{이름}` · `{업무}`)는 그대로 둡니다.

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

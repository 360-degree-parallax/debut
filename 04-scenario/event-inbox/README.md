# 이벤트 툴에서 저장한 것을 받는 곳

[이벤트 툴](https://360-degree-parallax.github.io/debut/play/events.html)에서 저장한 파일이 여기로 들어와요. 검사를 통과하면 몇 분 뒤 게임에 들어가고, 넣은 파일은 여기에서 없어져요.

## 툴에서 저장하기

`main`에는 바로 저장할 수 없어요. 새 가지와 PR을 거쳐요.

1. 툴 오른쪽 위의 「GitHub에 저장」을 누르고, 바꾼 것을 확인한 뒤 「GitHub에서 열기」를 눌러요.
2. 내용이 채워진 GitHub 화면이 열려요. 「Commit changes」를 누르고, 뜨는 창에서 새 가지를 만드는 쪽을 고른 채 「Propose changes」를 눌러요.
3. 이어지는 화면에서 「Create pull request」를 눌러요.
4. 몇 분 기다려요. 자동으로 게임 자료에 넣고 검사해요. 처음에 빨간 `check`가 보여도 넣는 중이면 곧 다시 돌아요.
5. `check`가 초록색이 되면 「Merge pull request」를 눌러요. 그때부터 몇 분 뒤 게임에 올라가요. 저절로 병합되지는 않아요.

PR이 여러 개면 하나씩 병합해 주세요. 「This branch has conflicts」가 뜨면 GitHub에서 직접 고치지 말고, 그 PR을 닫고 툴을 새로 열어 다시 저장해요.

내용이 `H4sI`로 시작하는 알 수 없는 글자여도 괜찮아요. 길어서 줄여 담은 것이니 그대로 저장해 주세요. 더 길면 단추가 「복사하고 GitHub 열기」로 바뀌어요. 그때는 열린 화면의 빈 칸에 붙여 넣고 저장해요.

## 휴대폰에서 하기

폰의 인터넷 앱에서 툴을 열고 폰을 가로로 돌려요. 저장하는 순서는 위와 같아요. GitHub에 먼저 로그인해 두면 편해요. GitHub 앱이 대신 열리면 내용이 비어 있을 수 있으니, 인터넷 앱에서 다시 열어 주세요.

## 파일을 직접 올리기

툴의 「내 변경」에서 「파일로 받기」를 눌러 `.json` 파일을 받아요. 그 파일을 [파일 올리기](https://github.com/360-degree-parallax/debut/upload/main/04-scenario/event-inbox)에 놓고, 새 가지를 만드는 쪽으로 저장해 PR을 열면 똑같이 들어가요. 파일 이름이 기록의 제목이 되고, 여러 개를 올리면 이름 순서대로 넣어요.

## 잘 들어갔는지 보기

[Actions의 「이벤트 반영」](https://github.com/360-degree-parallax/debut/actions/workflows/event-apply.yml)에서 맨 위 줄을 봐요.

- **초록색**이면 그 가지의 게임 자료에 들어간 거예요. PR을 병합해야 게임에 올라가요. 무엇이 바뀌었는지는 [기록](https://github.com/360-degree-parallax/debut/commits/main/game/data)의 「이벤트 툴 · 제목」에서 볼 수 있어요.
- **빨간색**이면 그 줄을 눌러 아래쪽에 적힌 까닭을 봐요. 문제가 있는 파일은 여기에 그대로 남고, 그 내용은 게임에 들어가지 않아요.

빨간색일 때는 그 PR을 닫고 툴에서 고쳐 다시 저장해요. 툴에서 고친 내용은 게임에 들어갈 때까지 그 브라우저에 남아 있어요.

- 「고칠 글을 찾지 못했어요」는 그사이 게임의 글이 바뀌었다는 뜻이에요. 툴을 새로 열어 그 글을 다시 고쳐 주세요.
- 「형식 · 단위 시험 · 이벤트 자료 검사」에서 멈췄으면 게임이 깨지지 않게 막은 거예요. 그 화면의 주소를 개발하는 사람에게 보내 주세요.

## 에이전트가 할 때

툴 화면이나 큰 자료를 읽지 말고 이 순서로 해요. 명령은 `game/`에서 불러요.

1. 찾기: `node tools/event-find.mjs <찾을 말>` → `--id <id>`로 하나만 봐요. 지표 id는 `--stats`, 거르기는 `--lane 메인|기간|조건` · `--who T01`.
2. **바꿀 것만 담은** JSON 하나를 `04-scenario/event-inbox/2026-01-01-1200-제목.json`으로 만들어요. 칸은 `events · days · marks · lines · texts · stats · maps · start`이고, id마다 통째로 덮어요(`null`은 지움).
3. `node tools/event-find.mjs --try ../04-scenario/event-inbox/파일.json`에서 「문제가 없어요」가 나와야 해요.
4. 그 파일만 새 가지에 올리고 PR을 열어요. `game/data`는 손대지 않아요. `event-apply.mjs`를 돌려 그 결과를 커밋하지도 않아요. 올리면 자동으로 넣고 커밋해요.

`days`의 `day`는 0부터 세요(1주 월 = 0, 2주 화 = 8). `spot`은 `morning · start · noon · end · night`(아침 · 연습 전 · 점심 · 연습 끝 · 밤). `day`만 있으면 메인, `until`도 있으면 기간, `day`가 없으면 조건(`events`의 `cond`)이에요. 새 이벤트 id는 `e.` 뒤에 영문 · 숫자이고, 이미 쓰는 id면 `--try`가 알려 줘요.

새 장면을 메인으로:

```json
{"events":{"e.sample1":{"title":"늦은 연습","kind":"장면","who":["T01"],"cmds":[{"c":"say","who":"","text":"연습실 불이 아직 켜져 있었다."},{"c":"say","who":"T01","text":"매니저님, 한 번만 더 해도 돼요?"}]}},
 "days":{"e.sample1":{"map":"본편","lane":"2주","sub":"화","day":8,"spot":"night"}}}
```

3주 월~금에 오는 LINK(기간):

```json
{"events":{"e.sample2":{"title":"내일 몇 시예요","kind":"LINK","who":["T02"],"room":"T02","cmds":[{"c":"say","who":"T02","text":"내일 몇 시에 모이죠?"},{"c":"ask","opts":[{"id":"a","label":"열 시","fx":[{"stat":"rapport","who":"T02","op":"+","a":1},{"stat":"coord","who":"manager","op":"+","a":1}]},{"id":"b","label":"이따 알려 줄게","fx":[{"stat":"guard","who":"T02","op":"+","a":1},{"stat":"plan","who":"manager","op":"+","a":1}]}]}]}},
 "days":{"e.sample2":{"map":"본편","lane":"3주","sub":"월","day":14,"until":18,"spot":"night"}}}
```

답에는 상대 쪽 지표와 매니저 능력치(`who: manager`)를 모두 하나 이상 붙여요(DEC-476).

있던 이벤트의 답에 지표 더하기(`marks` 열쇠와 답 id는 `--id`에 나와요. 그 열쇠에 이미 더한 것이 있으면 함께 적어요):

```json
{"marks":{"LINK/d2-first#main":{"fx":{"redial":[{"stat":"rapport","who":"T01","op":"+","a":1}]}}}}
```

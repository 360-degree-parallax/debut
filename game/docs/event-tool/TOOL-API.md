# 이벤트 툴 틀의 API (틀 담당 · tools/event-tool/app/)

[분기 기준](BRANCH-RULES.md)은 어떤 사건을 바꿀 수 있는지, 이 문서는 화면에서 그 변경을 어떤 호출로 전달하는지 다룬다.

2026-12-27 · 툴 화면 코드를 고칠 때 보는 이름과 규칙.

## 보기 붙이기
보기 = `{ id, name, draw(box), keep?(), nav?(box), bar?(mid, end), enter?() }`. id는 `'week'`(주간표) · `'day'`(하루). 탭 차례는 views.mjs가 정합니다(주간표 · 하루 · 목록 · 흐름도).
**main.mjs에 각자 두 줄만 더하세요**(다른 줄은 건드리지 말고, Edit로 한 줄씩. 저도 같은 파일을 고칠 수 있습니다).
```js
import { weekView } from './week.mjs';   // 하루: import { dayView } from './day.mjs';
addView(weekView);                        // addView 줄 옆에
```
CSS는 `app/week.css` · `app/day.css` · `app/move.css`를 만들면 build.mjs가 저절로 붙입니다.
- `draw(box)`: 다시 그릴 때마다 부릅니다. box는 가운데 칸(`position:absolute`, 보기 줄 아래 전체). 안을 통째로 새로 그려도 됩니다. 스크롤은 `ui.scroll.week` / `ui.scroll.day`에 담고 draw에서 되돌리세요.
- `nav`를 안 주면 week · day에는 **왼쪽 주차 목록**(weekbar.mjs)이 나옵니다. `bar`를 안 주면 보기 줄에 **주(날) 이동 · 거르기 · 새 이벤트**가 나옵니다. 그러니 보통은 `{ id, name, draw, keep }`만 주면 됩니다. 따로 넣을 것이 있으면(하루의 확대 30·15·5 등) box 안 위에 직접 그리거나 `bar(mid, end)`로 두 칸을 채우세요(그때는 `weekbar.mjs`의 `weekStepper(mid)` · `dayStepper(mid)` · `filterButton()`을 다시 쓰면 됩니다).
- 첫 화면을 주간표로 바꾸는 것은 제가 week.mjs가 붙은 뒤 main/state에서 합니다.

## ui (state.mjs)
| 이름 | 뜻 |
|---|---|
| `ui.sel` | 오른쪽 칸에 연 이벤트 id(없으면 null) |
| `ui.picks` | 여러 개 고른 id의 `Set` |
| `ui.multi` | 「여러 개」 단추 상태(폰). 켜지면 `choose`가 더하기로 동작 |
| `ui.week` 1~108 · `ui.day` 0~755 | 0 = 1주 월. **`setDay(day)` · `setWeek(week)`로만** 바꿉니다(둘을 같이 맞춤) |
| `ui.f` | 거르기 `{ how:''|'main'|'period'|'cond'|'fixed'|'chain', place:''|'free'|'fixed'|'chain', ch, who, edit:boolean }` |
| `ui.scroll[이름]` | 보던 자리. 새 칸은 여기 아래에(`ui.scroll.week`, `ui.scroll.day`) |
보기를 바꾸거나 새로 고쳐도 남습니다. 다시 그리기는 `frame.mjs`의 `paint()`(state.edit는 알아서 다시 그립니다). 보기 열기 `views.mjs`의 `setView('day')`(날은 먼저 `setDay`).

## 자료 (entries.mjs)
`entries()` → `[{ v, t, cat, ch }]` (t = time.mjs `timing`, cat = main|period|cond|fixed|chain, ch = 채널). items를 받는 time.mjs의 `onDay · inWeek · clashes · load`에 그대로 넘기면 됩니다. `entry(id)`, `passes(e, ui.f, '')`(거르기). 인덱스가 바뀔 때만 다시 만듭니다. 시각 상수 · 함수는 `time.mjs`.

## 고르기 · 오른쪽 칸 (select.mjs)
- `choose(ev, id, ids)` 카드를 눌렀을 때 이것 하나면 됩니다. Ctrl/⌘ 더하기 · Shift 범위(ids = 화면에 보이는 차례) · 여러 개 상태 · 아니면 하나 열기. true면 여러 개 고른 것.
- `openEvent(id)` 하나 열기 · `setPicks(ids)` 여러 개(끌어서 고르기 등) · `clearPicks()`
- `newEventAt({ day, spot, minute, channel })` 새 이벤트를 그 자리에 만들고 오른쪽 칸을 엽니다. 되돌리기 한 번. channel = 본편 · 활동 · PULSE · LINK · POST (돌발 · 서브는 본편 장면이 됨). minute를 주면 시간대는 분을 따라감. 안 되면 알리고 null.

## 옮기기 (seat.mjs) — 모두 time.mjs의 move · check를 거칩니다
- `moveEvent(id, to)` 하나. to = `{ day?, spot?, minute?, until? }`(빼면 그대로, 기간 길이 · 분 지킴). 안 되면 까닭을 알리고 false.
- `moveEvents(ids, to)` 여러 개를 **되돌리기 한 번**으로. to = 위 객체 또는 `(v, row) => 객체 | '못 옮기는 까닭'`(서로의 간격을 지키려면 `(v, r) => ({ day: r.day + d })`). 돌려주는 것 `{ done:[id], skipped:[{ id, why }] }`. **알림은 부른 쪽**이 띄웁니다: `toast(text, '되돌리기', undo)` (`dom.mjs` toast, `state.mjs` undo).
- `whyNot(id, to)` 끄는 동안 미리보기(되면 ''), `rowOf(v)` 지금 행, `lockText(v)` 못 옮기는 까닭.

## 배치 유형 배지 (badge.mjs)
`placeBadge(v)` → `<span>` 요소(글자 + 색, 올리기 · 초점 툴팁, 터치 · 좁은 화면은 누르면). 카드 · 줄 안에 넣으세요. v = `EV.get(id)` 또는 entries의 `v`. 판정(place.mjs)은 뒤에서 바뀌어도 이 함수 모양은 같습니다.

## 주간표 담당에게 바라는 것 (move.mjs)
- `export function pickDay(ids)` 작은 달력. 고르면 `moveEvents`로 옮깁니다. 오른쪽 칸의 「다른 주로」가 이것을 부릅니다. **move.mjs를 만들면 알려 주세요**(그때 import를 잇습니다. 먼저 잇고 싶으면 main.mjs에 `import { pickDay } from './move.mjs'; hooks.pickDay = pickDay;` 두 줄: hooks는 `panel.mjs`가 내보냅니다).
- 끌기 도우미 이름은 자유입니다.

## 화면 규칙
누르는 자리 44px 이상(터치). 폭 1000 아래는 좁은 화면(`body.narrow`). 왼쪽 184 · 오른쪽 340. 토큰은 app.css의 `:root`.

## 개수 · 읽는 시간 · 멤버 분량 (stats.mjs · 로드맵 담당 R)
`app/stats.mjs`는 DOM 없는 순수 함수입니다. items는 `entries()`의 것(`[{ v, t, place }]`). 읽는 시간 · 개수는 여기 것만 씁니다(time.mjs `load().minutes`는 쓰지 마세요).
| 함수 | 돌려주는 것 |
|---|---|
| `counts(items, shown?)` | `{ total, old, live, dated, open, unplaced, later, chain, shown }` 고유 id. total = old(옛 저장 전용) + live. live = dated(주가 정해짐) + open(조건이 맞을 때) + unplaced + later(이어지고 주 없음). chain = 종속형 |
| `reading(items, cpm?)` | `{ min, max }` 초. 같은 곳의 다른 답에 붙은 이벤트 · 대목은 한쪽만 더함 |
| `timeText(reading(...))` | 「3분」 · 「3~5분」 · 「1분 안」 · 「0분」. 화면에는 「예상」을 붙이세요 |
| `measure(v)` | 이벤트 하나 `{ min, max }`, 칸 `c` 글자 · `l` 대사 수 · `a` 답 수 · `w` 기다림 ms · `'l:T01'` · `'c:T01'`. `seconds(measure(v).max)` |
| `byWeek(items)` · `chainByWeek(items)` | [1~108] 주차별. byWeek = 캘린더의 카드 + 기간(종속형 · 기한 없는 것 제외). **주차 수는 모두 이것**, 「27개 · 종속형 6」처럼 |
| `weeksOf(e)` | 그 이벤트가 놓이는 주(종속형 포함, 이레 넘는 기간 · 날 없음은 []) |
| `memberStats(items, ['T01',…], cpm?)` | 멤버마다 `{ events, spoke, silent, solo, group, asks, lines, chars, seconds, weeks[1~108], last, gap, gapFrom }` |
| `cast(v)` · `speaker(who)` | `{ named, spoke }` · 이름/id → 멤버 id |
읽기 속도는 `cpm`(기본 `CHARS_PER_MINUTE` 500). 로드맵에서 바꾼 값은 `localStorage['debut.tool.read']`이고 `roadmap.mjs`의 `readSpeed()`가 돌려줍니다. 다른 보기도 `reading(list, readSpeed())`로 부르세요.

## 플로우 (flow.mjs · refs.mjs)
- `traceCond(key)` 조건 추적 보기로 가서 그 조건을 엽니다. key = `stat:지표` · `ev:이벤트` · `ans:이벤트=답`(같은 답 id가 여러 대목에 있으면 `ans:이벤트#대목=답`) · `in:멤버` · `text:글`. import 없이 `window.FLOW.traceCond(key)`도 됩니다.
- 첫 보기 「이어짐」은 답마다 세로 길(B1). 자리 셈은 순수 모듈 `flow-layout.mjs`, 그리기는 `flow-view.mjs`. `changes.playPick(target, { ev, beat, ans })`는 그 답을 고른 것으로 target부터 테스트를 엽니다.
- `showLinks(id)`(= `window.FLOW.showLinks`) 그 이벤트를 가운데 둔 「이어짐」으로. `window.FLOW.center(id)`는 가운데만 바꿉니다(다시 그리기는 부른 쪽).
- `go(id)`(map.mjs): 플로우의 이벤트 연결 · 조건 추적을 보는 중이면 그 이벤트를 가운데 두고, 그 밖에는 전체 구조(마인드맵)로 갑니다.
- `window.FLOW.refs()` 연결 색인(이벤트가 바뀔 때만 다시 만듦): `{ out, inn, broken, loops: { run, wait }, texts, conds, branches }`. 검수에서 끊어진 연결 · 고리를 보여 주려면 `broken` · `loops`를 쓰세요.

## 화면 이동 · 거르기 · 검색 (틀)
- `nav.mjs`: `goView(id, view)` 그 보기의 그 이벤트 자리로, `noWay(id, view)` 못 가는 까닭, `linkTo(id)` 주소(#v=…&e=…).
- `ui.peek` = 거르기에 안 걸려도 잠깐 보이는 이벤트 id. `passes`가 봅니다. 거르기를 지우지 말고 peek을 쓰세요. 거르기를 바꾸면 null.
- `search.mjs`: `find(글)` 갈래별 결과. `state.group(fn)` 여러 고침을 되돌리기 한 번으로.

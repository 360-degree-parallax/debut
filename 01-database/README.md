# DEBUT 데이터 찾기

[첫 팀 108주 제작 예정 바이블](../04-scenario/first-team-108.md) · [주차별 제작 DB](../04-scenario/first-team-108.json) · 1~12주 배포 기준, 13~108주 제작 예정 144건

[바이블](../00-bible/README.md) · [자료 목록 JSON](catalog.json) · [화면 키](screens.md) · [화면 JSON](screens.json) · [실화면 지도](../game/docs/plans/user-flow.md) · [승인 원문과 사례](../02-reference/README.md)

원본은 아래 경로에서 관리한다. catalog.json의 path는 저장소 루트 기준이다. 분류는 주 담당 분야를 뜻한다. 예컨대 인장 원본은 CHARACTER의 프로필에서 찾고 화면 배치는 ART에서 확인한다.

## 01-game

- [경제·성장·저장 규칙](../game/config/rules.json)
- [활동과 시상](../game/data/activity.json)

## 02-character

- [인물·관계](../04-scenario/first-team-character-bible.json)
- [캐스트 배정](../game/data/first-cast.json)
- [프로필·인장](../game/data/roster-profile.json) · 이벤트 툴의 「인물 명부」에서 고치고 [반영기](../game/tools/character-apply.mjs)로 넣음([쓰는 법](../04-scenario/character-inbox/README.md))

## 03-scenario

- [대표·세부 유형](../04-scenario/event-types.json)
- [관계 사건 편성](../04-scenario/bond-plan.json)
- [관계 장면](../game/data/bond-scenes.json)
- [이벤트 배치](../game/data/event-days.json) · [이벤트 툴](https://360-degree-parallax.github.io/debut/play/events.html)로만 고침
- [이벤트 글 잇기](../game/data/event-copy.json) · 이벤트 툴로만 고침
- [이벤트 데이터베이스](../game/data/event-db.json) · 이벤트 툴로만 고침
- [이벤트 툴 생성기](../game/tools/event-tool/build.mjs)
- [첫 출근](../game/data/tutorial-scenes.json)
- [첫날 연습](../game/data/day1-practice.json)
- [둘째 날 연습](../game/data/day2-practice.json)
- [연락방·메시지](../game/data/chat.json)

## 04-ux-bx

- [제보 화면 분류](../game/infra/feedback/admin/map.mjs)

## 05-art

- [대사별 그림](../game/data/dialogue-art.json)
- [장면 이미지](../game/data/scene-map.json)
- [공간과 스튜디오](../game/data/studio-map.json)
- [표정 대응](../game/data/expression-alias.json)
- [공개 사진](../game/data/pulse-photos.json)
- [활동 카드](../game/data/activity-art.json)

## 변경과 검증

- 인물은 T01·T02·T03·T20 등 원본 ID로 연결한다. 이름이나 배열 순서를 키로 사용하지 않는다.
- 사건의 글 · 조건 · 지표 · 배치는 [이벤트 툴](https://360-degree-parallax.github.io/debut/play/events.html)로만 고친다([쓰는 법](../AGENT-WORKFLOWS.md#이벤트맵-사용과-갱신)). `game/`에서 `node tools/event-tool/build.mjs --check`로 확인한다.
- 제보는 화면 id, page, scene과 진입 경로를 대조한다. 화면 분류가 바뀌면 [화면 표](screens.md)를 다시 만들고 상위 항목과 중복 키를 검사한다.
- 수치는 rules.json의 status·source와 해당 활동 데이터를 대조한다. 측정표에 기준 커밋과 표본을 남긴다.
- 이미지 파일 존재와 실제 장면 노출을 따로 검사한다. 승인 원화 교체 시 표정·활동·장면 키와 노출 시점을 함께 확인한다.

## 화면 변경 검사

`game/`에서 `npm run check`를 실행하면 자료 목록 경로와 관리자 분류, 화면 DB의 상위 키·실측 키·대표 화면·캡처 파일, UX 맵 앵커를 대조한다. 새 화면은 관리자 분류와 DB, 지도에 함께 등록한다.

`npm run check-layout`은 기존 레이아웃 검사 뒤 테스트 저장으로 제보 경로를 다시 연다. `LAYOUT_SHOTS`를 지정하면 그 아래 `routes/{폭}x{높이}/`에 화면 키별 PNG와 커밋·해상도·실측 키를 담은 `index.json`을 남긴다. GitHub Actions에서는 기존 레이아웃 검사 아티팩트에서 두 해상도를 확인한다. 이 자동 캡처는 검수용이며 승인된 지도 이미지는 유지된다.

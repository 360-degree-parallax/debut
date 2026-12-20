# DEBUT 데이터 찾기

[바이블](../00-bible/README.md) · [자료 목록 JSON](catalog.json) · [화면 키](screens.md) · [화면 JSON](screens.json) · [실화면 지도](../game/docs/plans/user-flow.md) · [승인 원문과 사례](../02-reference/README.md)

원본은 아래 경로에서 관리한다. catalog.json의 path는 저장소 루트 기준이다. 분류는 주 담당 분야를 뜻한다. 예컨대 인장 원본은 CHARACTER의 프로필에서 찾고 화면 배치는 ART에서 확인한다.

## 01-game

- [경제·성장·저장 규칙](../game/config/rules.json)
- [활동과 시상](../game/data/activity.json)

## 02-character

- [인물·관계](../04-scenario/first-team-character-bible.json)
- [캐스트 배정](../game/data/first-cast.json)
- [프로필·인장](../game/data/roster-profile.json)

## 03-scenario

- [대표·세부 유형](../04-scenario/event-types.json)
- [관계 사건 편성](../04-scenario/bond-plan.json)
- [관계 장면](../game/data/bond-scenes.json)
- [사건 색인](../04-scenario/event-map.json) · 자동 생성, 직접 편집하지 않음
- [사건 지도](../04-scenario/event-map.html) · 자동 생성, 직접 편집하지 않음
- [사건 색인 생성기](../04-scenario/event-map.py)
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
- 사건은 원본과 분기를 수정한 뒤 저장소 루트에서 `python3 04-scenario/event-map.py`와 `python3 04-scenario/event-map.py --check`를 차례로 실행한다. JSON과 HTML을 같이 갱신한다.
- 제보는 화면 id, page, scene과 진입 경로를 대조한다. 화면 분류가 바뀌면 [화면 표](screens.md)를 다시 만들고 상위 항목과 중복 키를 검사한다.
- 수치는 rules.json의 status·source와 해당 활동 데이터를 대조한다. 측정표에 기준 커밋과 표본을 남긴다.
- 이미지 파일 존재와 실제 장면 노출을 따로 검사한다. 승인 원화 교체 시 표정·활동·장면 키와 노출 시점을 함께 확인한다.

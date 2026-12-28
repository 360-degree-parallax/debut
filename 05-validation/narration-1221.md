# 첫 팀 나레이션 성명 검수 · 2026-12-21

[성명 표기](../00-bible/03-scenario.md#narrator)는 지문과 독백에 적용한다. 화자의 대사와 직접 인용까지 성명으로 일괄 치환하지 않는다.

[집필 기준](../00-bible/03-scenario.md) · [자동 검사](../game/tests/narration-name.test.ts)

게임 데이터 JSON 116개와 game/src의 TS·TSX 416개를 대상으로 멤버 이름과 지문 출력 경로를 확인했다. 아래 수치는 바뀐 문자열 단위다. 한 문자열에 여러 문장이나 여러 인물이 있을 수 있다.

| 원본 | 교정 또는 출력 변환 |
|---|---:|
| tutorial-scenes.json | 98 |
| day1-practice.json | 50 |
| day2-practice.json | 9 |
| duo.json | 93 |
| studio-events.json | 117 |
| link-events.json | 9 |
| studio-scenes.json | 12 |
| fandom-response.json | 16 |
| casting-interventions.json | 36 |
| fandom-promise.json | 34 |
| fandom-repair.json | 33 |
| one-song.json | 40 |
| fandom-attitude.json | 39 |
| first-takes.json | 4 |
| day5.json | 1 |
| bond-scenes.json (출력) | 114 |
| first-week08.json | 1 |
| run-a2.json | 2 |
| studio.json | 27 |
| tutorial.json | 1 |
| practice-notes.json | 3 |
| settlement-scenes.json | 40 |
| review.json | 6 |
| casting-pairs.json | 21 |
| fandom-memory.json | 19 |
| week2-intros.json | 1 |

25개 JSON 원고에서 712개를 직접 교정했다. 축약 튜토리얼과 3일차 연습 등 코드에 들어 있는 서술도 별도로 바꿨다. 관계 25편은 같은 파일을 교정 중인 #295와 양립하도록 N 지문에만 표시 단계에서 성을 붙인다. 기준 원본에서 해당하는 지문은 114개다. VN 로그는 note·inner만 처리하고 화자·대화·결과 줄은 유지한다.

‘태건인데요’라는 성대모사, 녹음에서 들리는 ‘도하야’, 저장 파일명 단체_승재, 연락처와 메모 원문은 보존했다. 첫 주 복도와 둘째 주 미용실 전화의 원화 키는 기존 문장과 교정 문장을 둘 다 지원한다.

실제 화면 확인은 별도다. 작은 가로 화면에서 긴 지문과 로그의 줄바꿈, 구 저장의 이미 생성된 메시지를 점검한다. 기존 저장 파일을 일괄 변환하지 않는다.

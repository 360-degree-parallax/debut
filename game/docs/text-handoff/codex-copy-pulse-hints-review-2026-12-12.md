# DEBUT PULSE·선택지 힌트 문구 검토안

핸드오프 4번 분야 16칸 가운데 승인된 12칸과 검토 중인 4칸이다. 합동 연습 성공 팬 게시물은 하루 한 번 생성된다. P02는 사진 표시 이름이며, 실제 이미지 주소는 이 칸에서 다루지 않는다.

## 기존 확정 3칸

| 번호 | 파일 | JSON 경로 | 문구 |
| --- | --- | --- | --- |
| 4A | `feed.json` | `team.post` | `{그룹} 연습짤 떴길래 도하부터 찾음` |
| 4C 연결형 | `hints.json` | `pieces["team.combi"]["+"].c` | `넷의 호흡이 {adv}잘 맞고` |
| 4C 종결형 | `hints.json` | `pieces["team.combi"]["+"].f` | `넷의 호흡이 {adv}잘 맞을 것 같다` |

## PULSE 검토 4칸 · 확정 1칸

`game/data/feed.json` 기준. 댓글 순서는 4B → P03 → P04다. 도하의 출연작은 〈여덟 번째 레인〉, 배역은 임재하로 사용자 확정. 댓글 시안은 계영 예비 선수 재하가 출전하는 후배의 고글 끈을 고쳐주는 장면을 바탕으로 한다. 장면과 첫째·둘째 댓글 문구는 검토 중이며, 셋째 댓글은 사용자 확정이다.

| 번호 | JSON 경로 | 문구 |
| --- | --- | --- |
| P01 | `link.team` | PULSE에서 연습짤 얘기가 나왔다. |
| P02 | `team.photo` | 합동 연습 사진 |
| 4B | `team.lines[0]` | 잠만 도하 〈여덟 번째 레인〉 나왔던 애임? |
| P03 | `team.lines[1]` | ㅇㅇ 수영부 선배 임재하 |
| P04 · 확정 | `team.lines[2]` | 나 재하 검색하다 여기까지 옴 ㅋㅋ |

## 선택지 힌트 확정 8칸

`game/data/hints.json` 기준. JSON의 `pieces` 밑에는 점이 포함된 키를 그대로 사용한다. c는 연결형, f는 종결형이다. `{adv}`는 `조금 `, 빈 문자열, `꽤 `, `덜 `에 대응한다.

| 번호 | JSON 경로 | c | f |
| --- | --- | --- | --- |
| H01–02 | `pieces.team.combi.-` | `넷이 {adv}따로 놀고` | `넷이 {adv}따로 놀 것 같다` |
| H03–04 | `pieces.team.crack.+` | `멤버들끼리 말이 {adv}줄고` | `멤버들끼리 말이 {adv}줄 것 같다` |
| H05–06 | `pieces.team.crack.-` | `서로 말 붙이기가 {adv}편해지고` | `서로 말 붙이기가 {adv}편해질 것 같다` |
| H07–08 | `pieces.team.battle.+` | `서로한테 {adv}자극을 받고` | `서로한테 {adv}자극을 받을 것 같다` |

[준익 S12](https://github.com/360-degree-parallax/junik-ref/blob/main/source/text-junik.md#L489-L505) · [준익 S19](https://github.com/360-degree-parallax/junik-ref/blob/main/source/text-junik.md#L813-L843)

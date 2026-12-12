# DEBUT 화면 글 검토안

사용자가 확정한 14칸과 그룹명 입력 직전 문장 후보를 모았다. 게임 데이터 적용은 Claude 검토 뒤에 진행한다.

[Claude 핸드오프 원문](./codex-placeholders-2026-12-12.md) · [준익 장면 DB](https://github.com/360-degree-parallax/junik-ref/blob/main/db/scenes.csv)

## 확정 문구 14칸

| 번호 | `game/data/` 파일 | JSON 경로 | 확정 문구 |
| --- | --- | --- | --- |
| 1B | `tutorial.json` | `coach.link` | `[[준희한테 온 톡]]을 열고 답해 봐요.` |
| 2A | `hand.json` | `home.gut.high` | 이건 되겠는데. |
| 2B | `hand.json` | `home.gut.hard` | 이건 좀 어렵겠는데. |
| 2C | `raising.json` | `combo.vocal_stage.text` | 무대에서도 연습 때처럼 호흡이 맞았다. |
| 2D | `asks.json` | `labels.member.vocal.text` | `{이름}의 부탁 · 보컬 연습 {n}번` |
| 2E | `asks.json` | `outcome.reward.ceo.text` | 대표가 씩 웃더니 고개를 끄덕였다. |
| 3A | `morning.json` | `rows.report` | 팀 상황 보고 |
| 3B | `morning.json` | `eval.ceo.close` | 아슬아슬했네. 자, 연습표 다시 보자. |
| 3C | `tasks.json` | `tasks[7].text.fail` (`id: train_drill`) | ‘제 파트부터 한 번만 다시요.’ |
| 3D | `today.json` | `appr["train_team4.free"]` | 자기들끼리 맞추면 말은 좀 트이겠다. |
| 4A | `feed.json` | `team.post` | `{그룹} 연습짤 떴길래 도하부터 찾음` |
| 4B | `feed.json` | `team.lines[0]` | 잠만 도하가 그 드라마 도하임? |
| 4C 연결형 | `hints.json` | `pieces["team.combi"]["+"].c` | `넷의 호흡이 {adv}잘 맞고` |
| 4C 종결형 | `hints.json` | `pieces["team.combi"]["+"].f` | `넷의 호흡이 {adv}잘 맞을 것 같다` |

## 1A 그룹명 입력 직전

`game/data/tutorial.json`의 `name.narration`. 네 사람이 차례로 인사한 뒤, 매니저가 팀 이름을 정하기 직전의 짧은 내레이션이다.

| 후보 | 문장 | 초점 |
| --- | --- | --- |
| A · 추천 | 다음 인사엔 팀 이름도 들어간다. | 방금 끝난 개인 인사에서 앞으로 할 단체 인사로 이어진다. |
| B | 다음 인사는 ‘저희는’으로 시작한다. | 개인이 팀이 되는 변화를 말의 주어로 보여준다. |
| C | 이 넷을 무슨 이름으로 소개하지. | 매니저가 네 명을 맡은 직후의 생활 말투로 간다. |

1A는 후보 단계다. A를 추천하되 최종 문구는 검토 때 확정한다.

## Claude 검토 시 확인

- 2C 조합 전용 문구가 결과 화면에서 호출되는 위치를 확인한다. 현재 카드 판에서는 공통 배지가 보인다.
- 3A는 매니저가 대표에게 보고하는 항목이다. 반복 사용을 고려해 아침 목록에는 주차를 넣지 않았다.
- 3B는 기준에 근소하게 닿은 경우와 근소하게 못 미친 경우에 공통으로 나온다.
- 4A와 4B는 팬 글과 첫 댓글로 이어진다. 4C는 연결형과 종결형에 `{adv}`를 그대로 넣는다.
- 14칸의 승인 문구와 1A 후보를 검토한 뒤, 나머지 자리글의 집필을 확장한다.

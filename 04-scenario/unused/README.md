# 첫 주 미채택 시나리오 검수 기록

검토에서 빠진 소재는 [채택 이력](history.csv)으로 추적한다. [소재별 판정](scenes.csv)만으로 플레이어가 이미 본 사건으로 처리하지 않는다.

[인물별 판정 49건](scenes.csv) · [변경 이력](history.csv) · [둘째 날 확정 원고](../day2-approved.md) · [첫 팀 캐릭터 바이블](../first-team-character-bible.md) · [선톡 검수](../../game/docs/text-handoff/link-voice-v5.1.md#review-1216)

2026-12-16 · [#193 반영본](https://github.com/360-degree-parallax/debut/tree/47fdf16a/game/data) 기준. K는 소재 24건, V는 대안 25건이다. 상태는 원안의 채택 범위, 정리판정은 다음 집필 때의 처리 방법이다. 미사용만 보고 대사를 되살리지 않는다.

| 판정 | 건수 | 다음 집필 때 |
|---|---:|---|
| 회수 | 4 | 이미 나온 사건으로 취급하되 플레이어가 본 경로를 확인한다. |
| 부분 | 6 | 사용메모에 적힌 사실까지만 이어 쓴다. |
| 조건 | 7 | 선행 사건이 있을 때만 소재를 다시 검토한다. |
| 보류 | 5 | 인물 이력이나 설정 확인 전에는 사용하지 않는다. |
| 제외 | 27 | 첫날 B·B·F와 둘째 날 승재 전화를 포함한 확정 흐름을 유지한다. |

예를 들어 K022는 [태건의 교차 톡](../../game/data/chat.json)이 있다. [발송 처리](../../game/src/core/link-status.ts)에서 승재의 단계가 2 이상이고 진입일이 지난 뒤 발송 조건을 검사한다. 밑창 얘기를 들었다고 쓸 때는 해당 저장 기록에서 발송 여부까지 확인한다. 준희 생일 운동화와는 별개다.

## 원문과 이력

[첫날 11안](https://github.com/360-degree-parallax/debut/blob/5bef113c7e0cde88fba52569257d297003aa9410/04-scenario/unused/manuscripts.md) · [둘째 날 17편](https://github.com/360-degree-parallax/debut/blob/5bef113c7e0cde88fba52569257d297003aa9410/04-scenario/unused/day2.md) · [삭제 전 발췌·대조 문구](https://github.com/360-degree-parallax/debut/blob/5bef113c7e0cde88fba52569257d297003aa9410/04-scenario/unused/scenes.csv)

12월 13일 06시 39분 통합 검토본 K001~019와 07시 03분 최종 검토본 V-D·S·R의 ID를 유지했다. 이력의 초기 보류·채택은 각각 미사용·사용이다. 다음 소재는 K025부터 등록한다. 기존 ID를 재사용할 때는 장면과 판정을 고치고 같은 커밋에서 history.csv에 근거와 전후 상태를 추가한다.

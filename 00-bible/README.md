# DEBUT 제작 기준

[실행 데이터](../01-database/README.md) · [원문과 사례](../02-reference/README.md) · [결정 기록](../06-decisions/decision-log.md)

외부 사례를 쓸 때는 [근거별 확인 범위](../02-reference/source-followup.md)에서 대상과 판본을 먼저 찾는다. [재조사한 78건](../01-market-research/data/source-current.csv)은 REF별로 출처와 본문 위치를 기록했다. 공개 소개에서는 설정만 가져온다. 독자 수·매출·선호도는 각각 측정한 자료가 있을 때만 인용한다.

| 작업 | 먼저 읽기 | 대조할 자료 |
|---|---|---|
| 주간 운영·성장·보상 | [GAME](01-game.md) | 규칙 값, 저장 상태, 실측 조건 |
| 캐릭터·호칭·관계 | [CHARACTER](02-character.md) | 인물 ID와 상대별 승인 대사 |
| 사건·대본·메시지 | [SCENARIO](03-scenario.md)와 등장인물의 CHARACTER 항목 | 발생 조건, 승인 원고, 후속 사건 |
| 상대별 말투·채널 | [VOICES](06-voices.md) | [승인 선톡](../04-scenario/first-team-character-bible.md#voice-06)과 [호칭](02-character.md#voice-07) |
| 화면·모션 | [UX/BX](04-ux-bx.md) | 화면 키, 실제 컴포넌트 |
| CG·도트·카드 | [ART](05-art.md) · [색 검토와 톤 보정](05-art-color.md) | 채택 원화와 노출 시점 |

[108주 계획](../04-scenario/first-team-108.md)의 [제작 DB](../04-scenario/first-team-108.json)는 1~12주를 배포 기준으로 삼는다. 13주차는 실제 데뷔 첫 주다. 평가가 연장되면 다음 회차도 미룬다.

최신 사용자 지시와 결정 기록을 우선한다. 공통 기준은 담당 문서 한 곳에서 갱신한다. 적용 여부는 실행 데이터와 코드에서, 승인 여부는 결정과 원고에서 확인한다.

<a id="scope"></a>

## 자료를 찾는 순서

| 용도 | 진입점 | 적용 범위 |
|---|---|---|
| 현재 기준 | 위 여섯 바이블과 [결정 기록](../06-decisions/decision-log.md) | 대체된 결정은 후속 결정을 따른다. |
| 구현 명세 | [화면·데이터](../01-database/README.md)와 [실행 설정](../game/config/rules.json) | 실제 저장과 실행 경로에서 확인한다. |
| 근거 조사 | [원문 대조표](../02-reference/reference-audit.csv) | 출처가 확인한 내용만 비교한다. |
| 보관 자료 | [이전 작업](../archive/WORK-HISTORY.md)과 [BLOOM 자료](../04-scenario/bloom-archive/) | 변경 이유나 과거 판본을 찾을 때만 연다. |

새 설정은 현재 기준에 한 번만 쓴다. 과거 문서에서 현재 작업으로 이어질 때는 적용할 결정이나 규칙 파일을 연결한다.

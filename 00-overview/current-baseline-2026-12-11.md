# DEBUT 통합 기준본 (전면 수정 전 스냅샷)

[현행 본편](../00-bible/01-game.md)은 매니저가 첫 팀 네 명을 맡는다. 아래 24인 경연 설정은 [블룸 원안](../04-scenario/bloom-archive/side-content.md)의 계보를 확인할 때 쓴다.

- 날짜: 2026-12-11 · 정리: Claude · 사용자 요청 「기획을 전면 수정할 예정이라 먼저 통합」
- **쓰는 법**: 전면 수정 전에 흩어져 있던 확정 · 가안을 한 문서로 모았다. 결정 기록([decision-log](../06-decisions/decision-log.md))과 다르면 결정 기록이 우선이다.
- 지운 파일: 24인 V1(`bloom-cast-season1-v1.md`, 이름 · 나이 · 시드 · 능력치만 여기 남김) · 핵심 5인 V3 · V4(`bloom-core-cast-redesign-v3/v4.md`) · 레퍼런스 이미지(`04-scenario/visual-references/`). 핵심 5인 성격 · 데뷔 난이도 · 12화 플롯은 전면 수정으로 버림(사용자 2026-12-11). 원문은 git 기록에 있다.
- 이름은 V5 확정 이름(DEC-034 · 035).
- 상태 표시: **확정** = 결정 기록에 있음 · **가안** = 사용자 검토 전 · **제안** = 원문이 제안으로 둠.

## 1. 확정 골격 — 어디를 보면 되나
| 영역 | 기준 문서 | 상태 |
|---|---|---|
| 프로젝트 정의 | [project-vision](project-vision.md) · [README](../README.md) | 확정(DEC-017) |
| 시나리오 · 콘셉트 | [scenario-baseline](../04-scenario/bloom-archive/scenario-baseline.md) | 확정(DEC-017 · 021~031) |
| 세계관 · 고유명사(PROJECT : BLOOM · BLUV) | [world-baseline](../04-scenario/world-baseline.md) | 확정 |
| 시즌제 연속성 | [season-continuity-baseline](../04-scenario/season-continuity-baseline.md) | 확정 |
| BM · 가격 | [bloom-bm-pricing](../02-product/bloom-bm-pricing.md) | 확정안(V5) |
| 방송 · 경연 운영 | [production-rules-v1](../04-scenario/bloom-archive/bloom-survival-production-rules-v1.md) · [format-v02](../04-scenario/bloom-archive/bloom-survival-format-v02.md) | 상세 기획안 |
| 24인 이름 · 외형 | [V5 이름 · 외형](../04-scenario/bloom-archive/bloom-cast-v5-names-appearance-claude.md) · [외형 상세](../04-scenario/bloom-archive/bloom-cast-v5-appearance-detail-claude.md) | 이름 확정 · 외형 원칙 확정(DEC-036) |
| 24인 인물 시트 | [19인 시트](../04-scenario/bloom-archive/bloom-cast-19-sheets-claude.md) · [관계도](../04-scenario/bloom-archive/bloom-relationship-map-claude.md) | 가안 |
| 레벨 · 연습복 | [등급 시스템 v1](../04-scenario/bloom-archive/bloom-class-uniform-system-v1.md) · [착용 규칙](../04-scenario/bloom-archive/bloom-cast-uniform-styling-claude.md) | 확정(DEC-038) |
| EP1 첫 평가 · 숙소 | [첫 평가](../04-scenario/bloom-archive/bloom-first-assessment-ep1-claude.md) · 관계도 §5 | 확정(DEC-039 · 040) |
| 시나리오 문서 전체 지도 | [04-scenario/README](../04-scenario/README.md) | — |

## 2. 24인 통합표
- 능력치: 보컬 · 댄스 · 랩 · 스타성(1~5, V1). 시드 = 초기 순위(V1, 설정 가설). 첫 평가 레벨 = DEC-039.

|ID|이름|나이|시드|첫 평가 레벨|보·댄·랩·스|
|---|---|---|---|---|---|
|T01|표승재|22|24|L1|3·3·2·3|
|T02|진태건|25|2|L4|4·4·2·4|
|T03|남도하|21|1|L3|2·4·2·5|
|T04|탁이현|23|7|L3|5·2·3·3|
|T05|지강우|22|9|L3|3·3·3·5|
|T06|신동혁|24|3|L4|2·5·3·4|
|T07|한지율|20|4|L3|5·3·1·4|
|T08|윤상길|26|5|L3|4·4·3·3|
|T09|염재오|23|6|L2|2·3·5·4|
|T10|채이든|21|8|L2|3·2·2·5|
|T11|윤경원|24|10|L3|5·3·1·3|
|T12|오세빈|20|11|L2|3·4·2·4|
|T13|최원석|25|12|L4|3·5·3·2|
|T14|문준영|22|13|L2|4·3·3·4|
|T15|고민석|23|14|L1|4·2·2·3|
|T16|장무혁|21|15|L2|2·4·3·3|
|T17|황인성|24|16|L2|2·5·2·3|
|T18|여준서|22|17|L2|3·3·2·4|
|T19|박기태|27|18|L1|3·3·4·2|
|T20|안준희|20|19|L1|2·3·2·3|
|T21|맹지후|23|20|L1|2·2·4·3|
|T22|윤진혁|21|21|L1|2·4·1·3|
|T23|이서강|24|22|L1|4·2·1·2|
|T24|이범진|22|23|L1|2·2·3·4|

## 3. 레벨 · 연습복
- 레벨(확정): L4 PRIME 85+ · L3 RISE 70+ · L2 SEED 55+ · L1 ROOT 55 미만. 기술 평가 Q = .35 보컬 + .35 댄스 + .15 랩 + .15 스타성, 첫 평가는 + 무대 보정(DEC-039).
- 연습복(확정): 24인 공통 블랙 앤 화이트, 레벨은 탈부착 실버 견장(인레이 L4 레드 · L3 골드 · L2 퍼플 · L1 블루). 착용 규칙 DEC-038.
- **지급복 5종(사용자 확정, 이미지는 지움)**:

|코드|착장|구성|지정|
|---|---|---|---|
|A|Mesh Jersey|비대칭 배색 메쉬 V넥 저지 + 와이드 우븐 팬츠|시그니처|
|B|Layered Uniform|민소매 번호 저지 + 흰 반팔 + 트랙 팬츠|공용|
|C|Technical Track|하이넥 하프집업 나일론 재킷 + 와이드 트랙 팬츠|시그니처|
|D|Performance Layer|반팔 저지 + 긴팔 이너 + 카고 팬츠|공용|
|E|Off-Duty|투웨이 집업 후디 + 흰 티 + 스웨트 팬츠|공용|

## 4. 열린 결정
- 탈락 주차 3·6·9 / 4·7·9
- 이름 겹침(혁 셋 · 준 셋)
- 주인공 원래 몸 이력(DEC-029)
- 지급복 A~E와 Claude 착용 문서의 라인 코드(SJ · TT · LC · SU · OC) 맞추기 — 전면 수정 때 하나로

# DEBUT 레퍼런스

[제작 기준](../00-bible/README.md) · [DB](../01-database/README.md)

아래 16개 경로는 원문 보관과 사례 조회에 쓴다. 번호는 각 자료 안의 절을 가리킨다. 승인된 문장과 그림을 보존하되 비교 예문, 과거 구현, 미확정 후보를 플레이어의 이력으로 가져오지 않는다.

[고른 그림 1157장 모아 보기](https://360-degree-parallax.github.io/debut/02-reference/picked-art/) · 사람과 종류로 골라 보는 화면. 원본은 `picked-art/`이며 게임에 들어간 그림과 아직 기다리는 그림이 함께 있다.

<a id="01-game"></a>

## [01-game](../00-bible/01-game.md)

- [게임 기획 이론](../08-spec/design-theory/README.md) · 강의 5종과 문제별 예시. 외부 이론은 설계 가설로 사용
- [주간 미션](../04-scenario/weekly-mission-bible.md) · 기본 사건 32편의 소재 색인. 기력 관련 조건은 폐기
- [밸런스 실측](../08-spec/systems/balance-plan.md) · 각 표의 커밋·표본·계산 조건을 함께 인용. 현재 수치로 일반화하지 않음
- [본편](../04-scenario/scenario-baseline-v2-manager.md) · 시놉시스 가안과 본편 채택 범위 대조
- [세계관](../04-scenario/world-baseline.md) · 방송·회사 고유명사와 사이드 콘텐츠 구분
- [커리어 연속성](../04-scenario/season-continuity-baseline.md) · 장기 확장 아이디어. 1부 졸업과 계약 갱신 구분

<a id="02-character"></a>

## [02-character](../00-bible/02-character.md)

- [첫 팀과 매니저](../04-scenario/first-team-character-bible.md) · 승인 선톡·관계별 예문·외모 자료. 자유 대화 제안은 확정 이력에서 제외
- [팬덤](../04-scenario/pulse-fandom-bible.md) · 팬 계정 명단·첫 등장·인용 사례. 추가 운영 가설 구분

<a id="03-scenario"></a>

## [03-scenario](../00-bible/03-scenario.md)

- [이벤트 제작](../04-scenario/event-production-bible.md) · §7 통독본·§9 채택 원고와 §10 이후 검토 묶음 구분
- [시나리오 집필](../04-scenario/scenario-writing-bible.md) · DAY 4 B안과 장면별 예문, 눈·입 연출 사례
- [LINK](../04-scenario/link-supporting-cast-bible.md) · 기존 연락 18건 대조·인물별 교차 언급 및 제안
- [멤버 PULSE](../04-scenario/first-team-pulse-bible.md) · 표승재·진태건·남도하·안준희의 공개 글과 검수 사례

<a id="04-ux-bx"></a>

## [04-ux-bx](../00-bible/04-ux-bx.md)

- [UX·BX](../game/docs/plans/ux-bx-bible.md) · 과거 화면과 시안 비교 전용. 현행 화면은 UX/BX에서 확인
- [UI 컴포넌트](../game/docs/plans/ui-components.md) · 카탈로그 실행법·Preact 조합 예시와 검사 명령

<a id="05-art"></a>

## [05-art](../00-bible/05-art.md)

- [유형별 이미지 생성](../game/docs/assets/asset-generation-playbook.md) · 유형별 제작 주문과 크롭 예시
- [원화와 연결](../game/docs/assets/asset-plan-pixel-bible.md) · 기본 인장·표정·스탠딩·장면별 원본과 인수 기록

## 집필할 때 읽는 순서

1. [SCENARIO](../00-bible/03-scenario.md)의 여섯 질문으로 장면을 검토한다. DAY 4 B안 등 기존 사례는 당시 경로와 말높이를 확인하는 자료로 쓴다.
2. [첫 출근](../game/data/tutorial-scenes.json)과 [첫 연습](../game/data/day1-practice.json), [두 번째 출근](../04-scenario/day2-approved.md)과 [두 번째 연습](../game/data/day2-practice.json)에서 행동·대사·장면 종료 순서를 확인한다.
3. 준익 [관계](../research-db/chars/relations-junik.csv)와 [사건](../research-db/chars/events-junik.csv)에서 유사한 사정을 찾는다. 원작 고유 사건과 대사는 옮기지 않는다.
4. [화법](../00-bible/02-character.md#voice)과 [선톡 40편](../04-scenario/first-team-character-bible.md#voice-06), [호칭](../00-bible/02-character.md#voice-07), [매니저](../00-bible/02-character.md#voice-09)를 대조한다. 공개 글은 [멤버별 원문](../04-scenario/first-team-pulse-bible.md)에서 확인한다.
5. 직전 분기와 실제 이행을 대조하고 [문장 다듬기](../00-bible/03-scenario.md#polish5)를 적용한다.

## 이미지 참조 순서

[프로필](../game/data/roster-profile.json)의 portrait로 얼굴을 고정하고 같은 유형의 승인 원화에서 화풍과 옷, 실제 장소에서 배경과 광원을 가져온다. [장면 연결](../game/data/scene-map.json)과 [대사 연결](../game/data/dialogue-art.json)에서 최초 공개 시점을 확인한다. 미연결 파일은 독립적으로 승인 여부를 확인한다.

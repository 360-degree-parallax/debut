# DEBUT 레퍼런스

[추가 대조 625건](source-followup.md) · [첫 대조 사례](source-review.md) · [레퍼런스별 대조표](reference-audit.csv) · [관측값별 근거](observation-audit.csv)

[검토 목록 생성기](../review_sources.py)는 원문 확인일과 다음 검토 시점, REF나 주소를 직접 인용한 문서를 모은다. 루트에서 `python3 review_sources.py 검토목록.csv`로 새 파일을 만든다. 과거 관측일은 원문 확인일로 대신 쓰지 않는다. 날짜가 비어 있는 자료는 원문을 다시 읽고 기록한다. 검토 주기는 우선순위를 정하는 권장값이다.

[제작 기준](../00-bible/README.md) · [DB](../01-database/README.md)

게임에서 일어난 일은 해당 경로의 대본과 실행 조건으로 확인한다. 승인 원고는 채택 당시의 표현을 보여 준다. 조사표·강의 요약·시안은 해석과 비교에 쓴다.

[고른 그림 900장 모아 보기](https://360-degree-parallax.github.io/debut/02-reference/picked-art/) · 사람과 종류로 골라 보는 화면. 원본은 `picked-art/`이며 게임에 들어간 그림과 아직 기다리는 그림이 함께 있다.

<a id="01-game"></a>

## [01-game](../00-bible/01-game.md)

- [게임 기획 이론](../08-spec/design-theory/README.md) · [강의 출처](../08-spec/design-theory/README.md#강의-원문)
- [주간 미션](../04-scenario/weekly-mission-bible.md) · 사건 소재 32편과 [목표 정의](../game/data/weekly-missions.json)
- [밸런스 실측](../08-spec/systems/balance-plan.md) · [규칙 값](../game/config/rules.json)
- [본편](../04-scenario/scenario-baseline-v2-manager.md) · [첫 주 대본](../game/data/tutorial-scenes.json)
- [세계관](../04-scenario/world-baseline.md) · [결정 기록](../06-decisions/decision-log.md)
- [커리어 연속성](../04-scenario/season-continuity-baseline.md) · [커리어 처리](../game/src/core/life/career.ts)

<a id="02-character"></a>

## [02-character](../00-bible/02-character.md)

- [첫 팀과 매니저](../04-scenario/first-team-character-bible.md) · [인물과 관계](../04-scenario/first-team-character-bible.json)
- [팬덤](../04-scenario/pulse-fandom-bible.md) · [계정 명부](../game/data/fan-archive.json)

<a id="03-scenario"></a>

## [03-scenario](../00-bible/03-scenario.md)

- [이벤트 제작](../04-scenario/event-production-bible.md) · [사건 배치](../game/data/event-days.json)
- [시나리오 집필](../04-scenario/scenario-writing-bible.md) · 목격담 B안과 [DAY 4 대본](../game/data/tutorial-scenes.json)
- [LINK](../04-scenario/link-supporting-cast-bible.md) · [연락 자료(가안)](../game/data/link-events.json)
- [멤버 PULSE](../04-scenario/first-team-pulse-bible.md) · [게시물 본문](../game/data/personal-pulse.json)

<a id="04-ux-bx"></a>

## [04-ux-bx](../00-bible/04-ux-bx.md)

- [UX·BX](../game/docs/plans/ux-bx-bible.md) · [주간표 구현](../game/src/ui/WeekBlocks.tsx)
- [UI 컴포넌트](../game/docs/plans/ui-components.md) · [공통 스타일](../game/src/ui/fanlight-tokens.css)

<a id="05-art"></a>

## [05-art](../00-bible/05-art.md)

- [유형별 이미지 생성](../game/docs/assets/asset-generation-playbook.md) · [승인 얼굴](../00-bible/02-character.md#vn-1221)
- [원화와 연결](../game/docs/assets/asset-plan-pixel-bible.md) · [장면 연결](../game/data/scene-map.json)

## 집필할 때 읽는 순서

1. [SCENARIO](../00-bible/03-scenario.md)의 여섯 질문으로 장면을 검토한다. DAY 4 B안 등 기존 사례는 당시 경로와 말높이를 확인하는 자료로 쓴다.
2. [첫 출근](../game/data/tutorial-scenes.json)과 [첫 연습](../game/data/day1-practice.json), [두 번째 출근](../04-scenario/day2-approved.md)과 [두 번째 연습](../game/data/day2-practice.json)에서 행동·대사·장면 종료 순서를 확인한다.
3. 준익 [관계](../research-db/chars/relations-junik.csv)와 [사건](../research-db/chars/events-junik.csv)은 분석표다. 원작을 읽지 못했으면 분석표 대조로만 기록한다. 원작 고유 사건과 대사는 옮기지 않는다.
4. [화법](../00-bible/02-character.md#voice)과 [선톡 40편](../04-scenario/first-team-character-bible.md#voice-06), [호칭](../00-bible/02-character.md#voice-07), [매니저](../00-bible/02-character.md#voice-09)를 대조한다. 공개 글은 [멤버별 원문](../04-scenario/first-team-pulse-bible.md)에서 확인한다.
5. 직전 분기와 실제 이행을 대조하고 [문장 다듬기](../00-bible/03-scenario.md#polish5)를 적용한다.

<a id="06-voices"></a>

## 대화 근거

[선톡 §06](../04-scenario/first-team-character-bible.md#voice-06)에서 발신자와 상대를 확인하고 [호칭 §07](../00-bible/02-character.md#voice-07)을 대조한다. [대화 바이블](../00-bible/06-voices.md)의 창작 예시는 승인 대사로 인용할 수 없다.

[RES-059 검증 기록](../01-market-research/res-059-verification.md)은 표본 128건 중 확인 117건, 수정 8건, 미확인 3건을 보고한다. S001·S015·S074는 근거에서 제외한다. 이 집계로 전체 인물 카드나 화법 해석까지 검증됐다고 볼 수 없다.

## 이미지 참조 순서

[프로필](../game/data/roster-profile.json)의 portrait로 얼굴을 고정하고 같은 유형의 승인 원화에서 화풍과 옷, 실제 장소에서 배경과 광원을 가져온다. [장면 연결](../game/data/scene-map.json)과 [대사 연결](../game/data/dialogue-art.json)에서 최초 공개 시점을 확인한다. 미연결 파일은 독립적으로 승인 여부를 확인한다.

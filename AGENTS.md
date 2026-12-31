# DEBUT 작업 시작점

**Codex 대화가 제작 요청의 창구다.** “DEBUT 이어서”만 받아도 [4인 제작 흐름](STUDIO.md)에 따라 최신 main의 CURRENT → HANDOFF → REFERENCE를 읽고 마지막 검증 지점 다음부터 진행한다. 다른 앱에 요청을 복사하거나 작업 배경을 다시 설명하도록 사용자에게 맡기지 않는다. 새 지시와 아래 권한 규칙을 지킨다.

모든 작업자는 [현재 작업](CURRENT.md) → [해당 ID 인계](HANDOFF.md) → [관련 원문과 시안](REFERENCE.md) 순서로 재개한다. 새 요청이 우선이다. 발췌만 받은 경우 실제로 읽은 범위를 구분한다. 결과에 작업 ID, 근거, 다음 행동과 미확인 사항을 남긴다.

Codex와 Claude 공통. **요청한 결과와 유지할 부분을 먼저 구분하고, 해당 작업의 행만 따라간다.** 질문·검토만 요청받으면 답변으로 끝낸다. 시안 채택, 구현, 병합, 배포는 별개다.

## 절대 규칙 — 가로 화면만 만든다 (DEC-193 · 2026-12-22 사용자 확정)

**DEBUT은 폰·태블릿·PC 모두 가로 화면 전용이다. 세로 화면은 기획·시안·와이어·구현·검수·캡처 어디에서도 만들지 않는다.** Codex와 Claude, 맡긴 하위 작업 모두에 적용한다.

- 세로용 CSS(`orientation: portrait`)와 세로 배치를 새로 넣지 않는다. 폰을 세로로 들면 [가로 창](game/src/mobile-landscape.ts)이 게임을 멈추고 「폰을 가로로 돌려 주세요」 안내만 보여 준다(DEC-406, 세로로 그리는 것은 이 안내 하나뿐).
- 확인 크기는 568×320 · 667×375 · 844×390 · 932×430 · 1024×768 · 1363×800이다. 568×320 폰은 게임 안쪽이 720×406이므로 화면 검사는 이 크기로 본다. 390×844 같은 세로 크기로 캡처하거나 판단하지 않는다.
- 다른 문서의 320·375·390·430px 세로 폭 기준보다 이 규칙이 먼저다. 하위 작업 지시서에도 「가로 전용」을 적는다.

## 절대 규칙 — 이벤트는 이벤트 툴로만 고친다 (2026-12-27 사용자 요청)

Codex와 Claude, 맡긴 하위 작업 모두에 적용한다.

- 이벤트의 글 · 조건 · 지표 · 배치는 [이벤트 툴](https://360-degree-parallax.github.io/debut/play/events.html)로만 고친다([쓰는 법](AGENT-WORKFLOWS.md#이벤트맵-사용과-갱신)).
- 이벤트 자료 파일(`game/data/event-*.json`과 이벤트 글이 든 자료)을 손이나 스크립트로 직접 고치지 않는다. 잠금 검사는 `game/tools/event-lock.mjs`다.
- 에이전트는 화면을 열지 않아도 된다. `game/`에서 `node tools/event-find.mjs`로 필요한 이벤트만 찾고, 바꿀 것만 담은 파일 하나를 [event-inbox](04-scenario/event-inbox/README.md)에 올린다. `events.html`이나 자료 전체를 읽지 않는다.
- 툴 자체(화면 · 추출기 · 적용)는 Codex와 Claude 모두 고칠 수 있다. 잠금(`game/tools/event-lock.mjs` · `game/tools/hooks/` · `game-check.yml`)을 느슨하게 하지 않는다.
- 툴로 안 되는 이벤트 작업은 시작하기 전에 사용자에게 먼저 묻는다.
- 「이벤트 직접 수정 허락」 라벨은 사용자만 붙인다. 에이전트는 main 가지 보호를 끄거나 바꾸지 않는다. main은 PR로만 들어가고, 병합은 사용자가 따로 말할 때만 한다.

## Codex 게임 기능 개발

기능을 추가하거나 변경할 때 제작자가 조정할 데이터는 **같은 PR에서 이벤트 맵으로 편집하고 본편에 반영할 수 있게 한다.** 기존 편집 경로를 우선 사용하고 [데이터 편집·검증 절차](AGENT-WORKFLOWS.md#codex-event-editing)를 따른다. 조정할 데이터가 없으면 PR에 이유를 적는다.

## 절대 규칙 — 문체는 박상영 + 장류진 + 백덕수 (DEC-483 · 2026-12-31 사용자 확정)

**게임에 들어가는 이야기 글과 기획 예문은 모두 이 조합으로 쓴다. 비중은 속말 5(박상영), 일 3(장류진), 대화와 진행 2(백덕수)다.** Codex와 Claude, 맡긴 하위 작업 모두에 적용한다.

- 한 줄이라도 쓰거나 고치기 전에 [금지 문장 예시 30쌍](00-bible/03-scenario.md#no-verdict)과 [문장 종류별 예시 100개](00-bible/03-scenario.md#style-writers)를 연다. 기억이나 요약으로 대신하지 않는다. 하위 작업 지시서에도 두 링크를 적는다.
- 단정, 역산, 지난 일 요약이 한 줄이라도 있으면 넣지 않는다. 매니저가 자기 일에 대해 하는 속말은 지우지 않는다.
- LINK, PULSE, BUZZ, POST, 전화는 [시스템별 문체와 예시 100개](00-bible/03-scenario.md#channel-style)를 함께 연다. **PULSE와 BUZZ는 [준익 본문](00-bible/03-scenario.md#pulse-junik)을 직접 읽은 뒤에만 쓴다(DEC-484).** 못 읽었으면 쓰지 않고 보고한다.
- PR에 「문체: 박상영 + 장류진 + 백덕수」와 대조한 예시 번호, 확인한 지문 수와 고친 수를 적는다. 없으면 완료로 보고하지 않는다.
- 작가의 문장, 고유한 사건, 설정, 인물은 옮기지 않는다. 예시 문장도 원고에 그대로 붙이지 않는다.

## 새 세션의 첫 작업

1. 최신 사용자 지시 → [결정·정정 기록](06-decisions/decision-log.md) → [담당 바이블](00-bible/README.md) 순으로 판단한다. 실제 동작은 main에서 대조한다. 열린 PR이나 테스트만으로 채택을 추정하지 않는다.
2. 수정 전 [작업 상태와 담당 범위](AGENT-WORKFLOWS.md#session-start)를 확인한다. 이미 읽은 자료는 변경분부터 본다. 필수 원문은 생략하지 않는다.

## 작업마다 두 관리 문서 갱신

Codex와 Claude 모두 변경·제작·검수 작업 시작 시 [PROJECT.md](PROJECT.md)와 [MILESTONES.md](MILESTONES.md)를 읽고, 종료 전 같은 PR에서 두 문서를 갱신한다. 단순 질의와 읽기 전용 요청은 저장소를 수정하지 않는다.

1. **PROJECT** — 관련 분야의 산출물, 담당·PR, 근거와 남은 일을 고친다. 제작 진행판의 완료 수·분모·합계를 다시 센다. 미병합 변경은 진행으로 표시하거나 해당 PR이 main에 병합될 때 적용되는 기준임을 명시한다. 산출물 변화가 없으면 작업과 영향 없음을 짧게 남긴다.
2. **MILESTONES** — 최근 작업 영향에 날짜·PR·관련 구간·다음 검수를 기록한다. 영향이 없으면 사유와 판정 유지를 적는다. 실제 검수 증빙이 있을 때만 체크와 구간별 합계를 바꾼다. 회귀가 확인되면 해당 항목을 다시 연다.
3. **마감** — 같은 PR은 기존 행을 갱신한다. 동시에 바뀐 다른 작업자의 기록은 보존하고 최신 main과 합계를 대조한다. 관리 문서 갱신 자체는 새 작업으로 세지 않는다. 결과 보고에 제작 진척과 플레이 판정 변화를 분리한다.

## 작업별 바이블

| 맡은 일 | 먼저 읽기 | 추가 확인 |
|---|---|---|
| 기획·운영·밸런스 | [GAME](00-bible/01-game.md) | [기획과 실측](AGENT-WORKFLOWS.md#planning) |
| 인물·관계·호칭 | [CHARACTER](00-bible/02-character.md) | [화법](00-bible/02-character.md#voice) |
| 대사·SNS·사건·예시 한 줄 | [SCENARIO](00-bible/03-scenario.md) · [단정·역산·지난 일 요약 절대 금지(DEC-481 · 483)](00-bible/03-scenario.md#no-verdict) · [문체는 박상영 + 장류진 + 백덕수](00-bible/03-scenario.md#style-writers) | [초고 전 필수 원문과 문체 검수](AGENT-WORKFLOWS.md#writing) |
| 화면·시안·모션 | [UX/BX · 어두운 톤(DEC-209) · 픽셀 재질(DEC-259)](00-bible/04-ux-bx.md#fanlight) | [화면 규격과 상태](AGENT-WORKFLOWS.md#ux-bx) |
| 도트·CG·이미지 | [ART](00-bible/05-art.md) · [고른 그림은 모두 색 검토와 톤 보정](00-bible/05-art-color.md) | [승인 원화와 연결](AGENT-WORKFLOWS.md#assets) |

[DB·화면 키](01-database/README.md) · [승인 원문·사례](02-reference/README.md) · [사건 분기](AGENT-WORKFLOWS.md#이벤트맵-사용과-갱신) · [문서 갱신](AGENT-WORKFLOWS.md#bible-maintenance) · [시장조사](AGENT-WORKFLOWS.md#research)

<a id="codex--claude-협업--pr-댓글-소통--사용자-확정-2026-12-12"></a>

## 협업·권한·병합

- [협업과 위임 범위](AGENT-WORKFLOWS.md#collaboration)를 지킨다. 남의 작업을 덮어쓰지 않는다. Codex는 `tools/` 수정(이벤트 툴 `game/tools/event-tool/` · `game/tools/event-apply.mjs`는 고쳐도 됨, 2026-12-27 사용자 허락), DEC·RES 발급, main 강제 push·기록 재작성을 하지 않는다.
- 비공개 자료와 비밀은 공개 저장소·Pages에 올리지 않는다. 승인받은 범위만 병합한다. `play/` 빌드 결과는 커밋하지 않는다.

<a id="게임-개발-game"></a>
<a id="polish5-check"></a>

## 게임 코드에서 지킬 것

수정 전 [개발·저장·검사 절차](AGENT-WORKFLOWS.md#game-dev)를 따른다. 기존 검사를 지우거나 완화하지 않는다. 코드 커밋 전 `cd game && npm run check`. 게임 문구는 [DEBUT UI 문구 기준](game/docs/ui-copy.md)과 [문장 5원칙](AGENT-WORKFLOWS.md#polish5-check)까지 검수한다.

결과는 [작업별 완료 기준](AGENT-WORKFLOWS.md#finish)으로 확인하고 [검증 범위와 남은 일](AGENT-WORKFLOWS.md#reporting)을 보고한다.

## 제작·운영 기록 연결

매 작업에서 PROJECT와 MILESTONES를 함께 갱신하는 위 규칙을 유지한다. 시작 시 [백로그](BACKLOG.md)에서 기존 ID·선행 작업·담당을 확인한다. 종료 전 해당하는 문서만 추가로 갱신한다.

- 범위·우선순위·담당·상태 변경은 BACKLOG에 근거 PR과 다음 재검을 남긴다. 완료·보류·범위 제외를 구분한다.
- 원고·에셋 변경은 [콘텐츠 실측](CONTENT.md)의 집계를 다시 실행한다. 수량이 같아도 연결·승인·노출이 달라지면 기록한다.
- 결함·회귀·실기기 검수는 [QA](QA.md)에 재현 절차와 버전별 결과를 적는다. 실패한 마일스톤을 다시 열고 병합본 재검 후 닫는다.
- 마감 시 33개 산출물의 99칸, 기능별 확인 칸, 백로그 우선순위별 종료 수, M1~5 체크 합계를 각각 대조한다. 분모가 다른 비율을 합치지 않는다. 기준 SHA·링크·동시 PR 기록을 확인하고 운영 증빙과 개인정보는 분리한다.

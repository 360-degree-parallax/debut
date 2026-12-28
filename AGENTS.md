# DEBUT 작업 시작점

Codex와 Claude 공통. **요청한 결과와 유지할 부분을 먼저 구분하고, 해당 작업의 행만 따라간다.** 질문·검토만 요청받으면 답변으로 끝낸다. 시안 채택, 구현, 병합, 배포는 별개다.

<a id="landscape"></a>

## 절대 규칙 — 가로 화면만 만든다 (DEC-193 · 2026-12-22 사용자 확정)

**DEBUT은 폰·태블릿·PC 모두 가로 화면 전용이다. 세로 화면은 기획·시안·와이어·구현·검수·캡처 어디에서도 만들지 않는다.** Codex와 Claude, 맡긴 하위 작업 모두에 적용한다.

- 세로용 CSS(`orientation: portrait`)와 세로 배치를 새로 넣지 않는다. 폰을 세로로 들면 [가로 창](game/src/mobile-landscape.ts)이 게임을 멈추고 「폰을 가로로 돌려 주세요」 안내만 보여 준다(DEC-406, 세로로 그리는 것은 이 안내 하나뿐).
- 확인 크기는 568×320 · 667×375 · 844×390 · 932×430 · 1024×768 · 1363×800이다. 568×320 폰은 게임 안쪽이 720×406이므로 화면 검사는 이 크기로 본다. 390×844 같은 세로 크기로 캡처하거나 판단하지 않는다.
- 다른 문서의 320·375·390·430px 세로 폭 기준보다 이 규칙이 먼저다. 하위 작업 지시서에도 「가로 전용」을 적는다.

## 절대 규칙 — 이벤트는 이벤트 툴로만 고친다 (2026-12-27 사용자 요청)

- 이벤트의 글 · 조건 · 지표 · 배치는 [이벤트 툴](https://360-degree-parallax.github.io/debut/play/events.html)로만 고친다([쓰는 법](AGENT-WORKFLOWS.md#이벤트맵-사용과-갱신)).
- 이벤트 자료 파일(`game/data/event-*.json`과 이벤트 글이 든 자료)을 손이나 스크립트로 직접 고치지 않는다. 잠금 검사는 `game/tools/event-lock.mjs`다.
- 에이전트는 화면을 열지 않아도 된다. `game/`에서 `node tools/event-find.mjs`로 필요한 이벤트만 찾고, 바꿀 것만 담은 파일 하나를 [event-inbox](04-scenario/event-inbox/README.md)에 올린다. `events.html`이나 자료 전체를 읽지 않는다.
- 툴 자체(화면 · 추출기 · 적용)는 Codex와 Claude 모두 고칠 수 있다. 잠금(`game/tools/event-lock.mjs` · `game/tools/hooks/` · `game-check.yml`)을 느슨하게 하지 않는다.
- 툴로 안 되는 이벤트 작업은 시작하기 전에 사용자에게 먼저 묻는다.
- 「이벤트 직접 수정 허락」 라벨은 사용자만 붙인다. 에이전트는 main 가지 보호를 끄거나 바꾸지 않는다. main은 PR로만 들어가고, 병합은 사용자가 따로 말할 때만 한다.

## 새 세션의 첫 작업

1. 최신 사용자 지시 → [결정·정정 기록](06-decisions/decision-log.md) → [담당 바이블](00-bible/README.md) 순으로 판단한다. 실제 동작은 main에서 대조한다. 열린 PR이나 테스트만으로 채택을 추정하지 않는다.
2. 수정 전 [작업 상태와 담당 범위](AGENT-WORKFLOWS.md#session-start)를 확인한다. 이미 읽은 자료는 변경분부터 본다. 필수 원문은 생략하지 않는다.

## 작업 기록

제작·수정·검수 전 [PROJECT](PROJECT.md), [MILESTONES](MILESTONES.md), [BACKLOG](BACKLOG.md)를 확인한다. 종료 전 같은 PR에서 두 관리 문서를 갱신하고 [마감 절차](AGENT-WORKFLOWS.md#records)에 따라 합계·근거·담당과 다음 검수를 대조한다.

## 작업별 바이블

| 맡은 일 | 먼저 읽기 | 추가 확인 |
|---|---|---|
| 기획·운영·밸런스 | [GAME](00-bible/01-game.md) | [기획과 실측](AGENT-WORKFLOWS.md#planning) |
| 인물·관계·호칭 | [CHARACTER](00-bible/02-character.md) | [화법](00-bible/02-character.md#voice) |
| 대사·SNS·사건·예시 한 줄 | [SCENARIO](00-bible/03-scenario.md) | [초고 전 필수 원문과 문체 검수](AGENT-WORKFLOWS.md#writing) |
| 상대별 대화 예시 | [VOICES](00-bible/06-voices.md) | [승인 선톡](04-scenario/first-team-character-bible.md#voice-06) |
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

## 작업별 검사

- 기준·설정 변경은 루트에서 `python3 check_bible.py`와 `python3 check_docs.py`로 대조한다.
- 코드 정리는 `game/`에서 `npm run lint:runtime`, 화면은 `npm run check-layout`을 추가한다.
- [선택형 스킬과 검사 순서](AGENT-WORKFLOWS.md#quality) · [현재 기준·명세·조사·보관 자료](00-bible/README.md#scope)

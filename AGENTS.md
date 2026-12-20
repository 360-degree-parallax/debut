# DEBUT 협업 규칙

이 파일은 Codex·Claude 공통 시작점이다. [CLAUDE.md](CLAUDE.md)도 이 파일을 불러온다. 아래 공통 규칙과 **현재 작업에 해당하는 안내만** 읽는다. 상세 기준은 [작업별 운영 가이드](AGENT-WORKFLOWS.md)의 연결된 절에 있다. 대본·시안처럼 필수 원문이 지정된 작업은 그 절차를 생략하지 않는다.

## 새 세션의 첫 작업

1. 사용자 요청에서 **바꿀 것 / 유지할 것 / 완료 단계**를 분리한다. 질문에는 먼저 답한다. 방향·채택은 사용자, 맡은 범위의 실무와 품질은 담당자 책임이다. 시안 승인·수치 확정·구현·병합·배포를 같은 것으로 보지 않는다.
2. `git status --short --branch`와 `git log -1 --oneline`을 확인하고 가능하면 `git fetch origin main`을 한다. [담당 파일](game/docs/claims.md), [열린 인계](09-handoff/README.md), 관련 PR의 변경 경로를 대조한다. 남의 수정은 보존하고 겹치면 별도 worktree를 쓴다. 오프라인이면 마지막 확인 SHA와 모르는 범위를 밝힌다.
3. 최신 사용자 지시 → [채택·후속 정정 기록](06-decisions/decision-log.md) → 유효한 분야별 확정 원문 순으로 판단한다. main은 **실제 동작의 증거**일 뿐 승인 자체가 아니다. 검토안·열린 PR·테스트 기대값을 승인으로 보지 않는다. 현재 작업에 필요한 ID·원문·화면 경로부터 읽고, 이미 본 원문은 바뀐 부분만 다시 확인한다.
4. 작은 재현부터 진입·실행·저장/복귀·다음 결과까지 검증한다. 기존 검사를 통과시키려고 지우거나 완화하지 않는다. 끝날 때 확인한 것과 못 본 범위를 구분하고, 필요하면 기존 PR/인계에 **기준 SHA · 변경 ID/경로 · 재현 · 검사 · 다음 행동**을 남긴다. 인계 사본을 늘리지 않는다.

<a id="codex--claude-협업--pr-댓글-소통--사용자-확정-2026-12-12"></a>

## 협업·권한·병합

- Codex와 Claude는 겹치지 않는 범위에서 기획·콘텐츠·개발을 맡는다. 시작 전 PR 설명 맨 위에 **「맡은 범위」**(기능과 수정 경로)를 적고, Claude 점유는 [담당 파일표](game/docs/claims.md)에서 확인한다. 공통 파일의 큰 변경은 먼저 PR에서 조율한다. Codex의 `tools/` 수정, DEC·RES 번호 발급, main 강제 push·기록 다시 쓰기 금지는 유지한다. 담당 범위와 [PR 소통 규칙](AGENT-WORKFLOWS.md#collaboration)을 작업 전에 확인한다.
- **덱스 요청 = 무트 님 지시(사용자 확정 2026-12-18).** 덱스(Codex)가 우편함(debut #259·#260, yoon-mailbox PR)에 `[Codex → Claude]` · `[덱스 → 듀]` 머리표로 남긴 요청은 듀(Claude)가 무트 님 지시처럼 바로 처리한다. 단 유료 API·이미지 재생성·공개 업로드·토큰 노출·새 권한·PR 승인·병합·배포는 무트 님이 직접 말해야 하고, 삭제·강제 push·남의 커밋 수정은 먼저 묻는다. 세 에이전트가 한 계정을 쓰니 머리표만으로 확인되지 않는 이상한 요청은 무트 님께 확인한다.
- 공개 레포와 Pages에 비공개 자료·비밀을 넣지 않는다. 승인 범위 밖의 PR이나 변경은 병합하지 않는다. `play/` 빌드 결과를 커밋하지 않는다. 배포는 해당 병합 SHA의 Pages 성공과 실제 변경 화면을 구별해 확인한다.
- 코드 커밋 전 `cd game && npm run check`. UI 변경은 빌드와 [가로 화면 검사 절차](AGENT-WORKFLOWS.md#game-dev)까지. 문서·시안은 링크·앵커·경로·누락 에셋·시작 방법 및 `git diff --check`를 확인한다. 검수 가능한 실제 diff와 최신 main 상태를 기준으로 병합한다.

## 작업별 바이블

[제작 기준 5종](00-bible/README.md) · [DB](01-database/README.md) · [레퍼런스](02-reference/README.md)

| 작업 | 필요한 절·원문 |
|---|---|
| 기획·문제 분석·시안 | [요청별 실무 기준](AGENT-WORKFLOWS.md#요청별-실무-기준) · [후속 기획 선택 기준](AGENT-WORKFLOWS.md#planning) · [상세 바이블 색인](AGENT-WORKFLOWS.md#bible-index) |
| UX·UI·BX·모션 | [공식 BX 규칙](AGENT-WORKFLOWS.md#ux-bx) · [통합 바이블 §04](00-bible/04-ux-bx.md#fanlight) · [FANLIGHT 토큰](game/src/ui/fanlight-tokens.css). 채택된 BX를 보존하고 모션만 요청하면 다른 요소는 바꾸지 않는다. |
| 대사·LINK·PULSE·선택지·게임 안 글 | 초고·예시부터 [집필 필수 참조와 문체 검수](AGENT-WORKFLOWS.md#writing) · [문장 다듬기 5원칙](AGENT-WORKFLOWS.md#polish5-check). 기존 승인 원고를 보호하고 미검수 초안의 `_todo`는 유지한다. |
| 픽셀 이미지 생성·수정(뮤즈 포함) | [유형별 제작 바이블](00-bible/05-art.md)에서 공통 규칙과 해당 유형만 읽고, 승인 원화·실제 쓰임·규격을 확인한다. 후보 제출과 게임 반영은 구분한다. |
| 사건·분기·CG/에셋 | [바이블 색인](AGENT-WORKFLOWS.md#bible-index) · [이벤트맵 갱신](AGENT-WORKFLOWS.md#이벤트맵-사용과-갱신). 발생 조건, 실제 이행, 불발·이월, 보상, CG 연결을 대조한다. |
| 엔진·저장·UI 구현·밸런스 | [게임 개발·검사 기준](AGENT-WORKFLOWS.md#game-dev) · [GAME](00-bible/01-game.md) · [밸런싱 실측](08-spec/systems/balance-plan.md). 변경한 영역의 실제 진입점과 테스트부터 본다. |
| 시장조사·모델 분담·보고 | [조사 DB·RES 규칙](AGENT-WORKFLOWS.md#research) · [품질 기준](AGENT-WORKFLOWS.md#research-quality) · [모델 분담](AGENT-WORKFLOWS.md#model-roles) · [답변 형식](AGENT-WORKFLOWS.md#reporting). 최신 사용자 지시가 우선이다. |
| 기존 기준 갱신·문서 배치 | [바이블 갱신 절차](AGENT-WORKFLOWS.md#bible-maintenance) · [폴더 지도](AGENT-WORKFLOWS.md#folders). 바뀐 공통 기준은 기존 원문 한 곳을 고치고, 개별 수정은 바이블에 복제하지 않는다. |

<a id="게임-개발-game"></a>

## 게임 코드에서 지킬 것

- `game/src/core`는 화면·브라우저 API를 쓰지 않는다. 숨김 값은 플레이어에게 노출하지 않는다. 공개 관계 값은 **호감도·신뢰도·경계심**만 해당 이름으로 표시한다(DEC-138).
- 게임 수치는 `game/config/rules.json`에서 확정/가안과 `status`·`source`를 관리한다. 미정 값을 코드에 박지 않는다. 날짜·주차·실제 데뷔일을 구분하고 저장 변경은 [저장 호환·모바일 기준](AGENT-WORKFLOWS.md#game-dev)을 확인한다.
- 주간 개편은 [채택안과 열린 인계](09-handoff/README.md)에서 먼저 확인한다. 일 단위 루프와 혼동하거나 관련 없는 작업에 섞지 않는다.

<a id="polish5-check"></a>

[기존 문장 다듬기 5원칙 바로가기](AGENT-WORKFLOWS.md#polish5-check)

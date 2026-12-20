# DEBUT 작업 시작점

Codex와 Claude 공통. **요청한 결과와 유지할 부분을 먼저 구분하고, 해당 작업의 행만 따라간다.** 질문·검토만 요청받으면 답변으로 끝낸다. 시안 채택, 구현, 병합, 배포는 별개다.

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
| 대사·SNS·사건·예시 한 줄 | [SCENARIO](00-bible/03-scenario.md) | [초고 전 필수 원문과 문체 검수](AGENT-WORKFLOWS.md#writing) |
| 화면·시안·모션 | [UX/BX](00-bible/04-ux-bx.md#fanlight) | [화면 규격과 상태](AGENT-WORKFLOWS.md#ux-bx) |
| 도트·CG·이미지 | [ART](00-bible/05-art.md) | [승인 원화와 연결](AGENT-WORKFLOWS.md#assets) |

[DB·화면 키](01-database/README.md) · [승인 원문·사례](02-reference/README.md) · [사건 분기](AGENT-WORKFLOWS.md#이벤트맵-사용과-갱신) · [문서 갱신](AGENT-WORKFLOWS.md#bible-maintenance) · [시장조사](AGENT-WORKFLOWS.md#research)

<a id="codex--claude-협업--pr-댓글-소통--사용자-확정-2026-12-12"></a>

## 협업·권한·병합

- [협업과 위임 범위](AGENT-WORKFLOWS.md#collaboration)를 지킨다. 남의 작업을 덮어쓰지 않는다. Codex는 `tools/` 수정, DEC·RES 발급, main 강제 push·기록 재작성을 하지 않는다.
- 비공개 자료와 비밀은 공개 저장소·Pages에 올리지 않는다. 승인받은 범위만 병합한다. `play/` 빌드 결과는 커밋하지 않는다.

<a id="게임-개발-game"></a>
<a id="polish5-check"></a>

## 게임 코드에서 지킬 것

수정 전 [개발·저장·검사 절차](AGENT-WORKFLOWS.md#game-dev)를 따른다. 기존 검사를 지우거나 완화하지 않는다. 코드 커밋 전 `cd game && npm run check`. 게임 문구는 [문장 5원칙](AGENT-WORKFLOWS.md#polish5-check)까지 검수한다.

결과는 [작업별 완료 기준](AGENT-WORKFLOWS.md#finish)으로 확인하고 [검증 범위와 남은 일](AGENT-WORKFLOWS.md#reporting)을 보고한다.

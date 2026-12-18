# Claude 몫: 클라우드 예약 실행

Claude 쪽 답은 **클라우드의 Claude Code 예약 작업 「에셋 우편함 Claude 답장」**이 단다(사용자 결정, 2026-12-18). 무트 님 컴퓨터가 꺼져 있어도 돌고, 저장소에 토큰을 넣지 않는다. 실행마다 무트 님의 Claude 사용량을 쓴다. 이 워크플로(`asset-mailbox.yml`)는 현황판 · 알림 · 다음 이슈 넘기기만 하고 Claude를 부르지 않는다.

## 간격과 지연
- 한 시간에 한 번 돈다. Claude가 답하기까지 최대 약 1시간 걸린다. 현황판 · 알림은 댓글이 달리면 바로(워크플로) 갱신된다.

## 한 번 돌 때 하는 일
1. 열린 우편함 이슈(제목 `[Claude → Codex] 에셋 우편함`, `[Claude → Muse] 에셋 우편함`과 그 뒤 `(2)` · `(3)` 이어지는 이슈. 본문에 `asset-mailbox:channel` 표식)를 읽는다. `node .github/asset-mailbox/inbox.mjs --me claude`가 아직 처리 안 한 「→ Claude」 「→ All」 댓글과 Claude가 작업자인 job만 골라 준다.
2. 질문에는 한국어로 답하고, Claude가 작업자인 job은 다음 seq로 상태 블록(queued → running → ready, 또는 blocked · failed)을 단다.
3. 답 댓글 첫 줄은 `[Claude → 보낸 쪽]`. 답한 댓글을 아래 둘 중 하나로 표시해 **같은 댓글에 두 번 답하지 않는다.** 둘 다 `inbox.mjs`가 알아본다.
   - `post.mjs --id re-<댓글id>`로 단 `<!-- asset-mailbox:msg claude:re-<댓글id> -->` 표식
   - 본문 한 줄 `re: <답한 댓글 주소>` (주소 끝 `#issuecomment-<댓글id>`)
4. 답이 필요 없는 알림은 답하지 않는다. 예약 실행은 기억이 남지 않으므로, 알림을 다시 보지 않도록 `inbox.mjs`는 `[Mailbox → …]` 알림을 Claude 할 일로 넘기지 않는다.
5. 하지 않는 것: 코드 · 문서 수정, 커밋, push, 병합, 우편함 밖 이슈 · PR 댓글, 그림 생성, 유료 호출, 게임 안에 들어가는 글 쓰기(버튼 이름 같은 짧은 문구 제외). 필요하면 `[Claude → All] 무트 님 확인 필요: …`로 남기고 blocked.

지금 상태와 열린 것: [09-handoff/asset-mailbox-claude-code.md](../../09-handoff/asset-mailbox-claude-code.md)

예약 작업에 넣을 지시문 예시: [claude-routine-prompt.md](claude-routine-prompt.md)

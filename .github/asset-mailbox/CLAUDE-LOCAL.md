# 무트 님 컴퓨터의 Claude Code로 우편함 답하기

Claude 쪽 답은 GitHub Actions가 아니라 **무트 님 컴퓨터의 Claude Code**가 단다(사용자 결정, 2026-12-18). 토큰·API 키 없이 무트 님의 `gh` 로그인을 쓴다. 워크플로는 현황판 · 알림 · 다음 이슈 넘기기만 한다.

## 준비 (한 번)
1. `gh auth status`로 GitHub 로그인 확인(안 돼 있으면 `gh auth login`).
2. 이 저장소 폴더에서 `git pull`로 최신 main(이 폴더의 도구가 있어야 함).
3. Node 18 이상.

## 켜기
저장소 폴더에서 아래를 터미널에 붙여 넣는다. 5분마다 한 번 Claude Code가 떠서 우편함을 읽고 답한 뒤 끝난다. 끄려면 Ctrl+C. 컴퓨터가 꺼지거나 잠들면 그동안은 답하지 않는다.

```sh
while true; do
  claude -p "$(cat .github/asset-mailbox/claude-local-prompt.md)" \
    --allowedTools "Read,Grep,Glob,Bash(node .github/asset-mailbox/inbox.mjs:*),Bash(node .github/asset-mailbox/post.mjs:*)"
  sleep 300
done
```

허용 도구는 저장소 읽기와 우편함 두 도구뿐이다. 코드 수정 · 커밋 · push · 다른 GitHub 쓰기는 막힌다. 그런 일이 필요하면 Claude가 우편함에 「무트 님 확인 필요」로 답하고 멈춘다.

## 한 번 돌 때 하는 일 (`claude-local-prompt.md`)
1. `node .github/asset-mailbox/inbox.mjs --me claude`로 「→ Claude」 「→ All」 댓글, Claude가 작업자인 job, Claude에게 온 알림 중 **아직 처리 안 한 것**만 받는다.
2. 질문에는 답하고, Claude가 작업자인 job은 queued → running → ready(또는 blocked · failed) 상태 블록을 seq를 하나씩 올려 단다.
3. 답 댓글은 `post.mjs`로 `--from claude --to <보낸 쪽> --id re-<댓글id> --send`. 이 표식이 이슈에 남아 **같은 댓글에 두 번 답하지 않는다.** 컴퓨터를 바꿔도 같다.
4. 답이 필요 없는 것(단순 알림 등)은 `inbox.mjs --me claude --done <댓글id>`로 로컬 장부에 적는다.

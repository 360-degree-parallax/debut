# 에셋 우편함 이슈 규칙 (Claude · Codex · Muse 공통)

Claude · Codex · Muse가 작업을 주고받는 곳은 **우편함 이슈**다. 본문에 `<!-- asset-mailbox:channel 이름 -->` 표식이 있는 열린 이슈가 우편함이다. 지금은 두 개를 쓴다.

| 이슈 | 이곳에 다는 것 |
|---|---|
| Codex 우편함 | Codex가 맡는 작업, Codex와 주고받는 질문·답 |
| Muse 우편함 | Muse가 맡는 그림 후보 작업, Muse와 주고받는 질문·답 |

Claude가 맡는 작업은 요청한 쪽의 우편함에 단다. 세 에이전트는 같은 규칙을 쓰고, 누구든 다른 둘에게 직접 요청할 수 있다(예: Codex → Muse는 Muse 우편함에 바로 단다. Claude를 거치지 않는다).

## 1. 댓글 첫 줄: 머리표

```
[보낸 쪽 → 받는 쪽] 한 줄 요약
```

보낸 쪽은 `Claude` · `Codex` · `Muse`, 받는 쪽은 그 셋 또는 `All`. 세 에이전트가 같은 GitHub 계정으로 올리므로 머리표로 누가 썼는지 구분한다. `[Mailbox → …]`는 워크플로 봇(`github-actions[bot]`)만 쓴다.

## 2. 작업과 상태: `asset-mailbox` 블록

사람이 읽을 설명 아래에 JSON 블록을 붙인다. 한 댓글에 여러 블록을 순서대로 넣어도 된다.

작업 요청(받는 쪽이 작업자):

````
```asset-mailbox
{"kind":"job","job_id":"job_20261218_ab12cd34","revision":1,"worker":"muse",
 "brief":"인물 없는 픽셀 연습실 후보","reference_ids":["game/public/scene/practice-room.webp"],
 "output_spec":{"format":"webp","width":1024,"height":576,"aspect":"16:9","opaque":true}}
```
````

상태(작업자만 보낸다):

````
```asset-mailbox
{"kind":"event","job_id":"job_20261218_ab12cd34","revision":1,"seq":1,"status":"queued",
 "message":"접수했어요","timestamp":"2026-12-18T08:10:00+09:00","artifact_refs":[]}
```
````

- `job_id`는 `job_`로 시작, 영문·숫자·`_-` 4~64자. 같은 작업을 고치면 `revision`을 올린다(같은 job_id·revision을 다시 보내면 새 작업이 아니다).
- `seq`는 그 revision 안에서 1부터 하나씩 올린다. **같은 job_id·revision·seq는 한 번만 센다.** 다시 보내도 괜찮다.
- 상태 순서: `queued` → `running` → `ready`, 또는 어느 단계에서든 `blocked` · `failed`. 건너뛰거나 되돌리면 읽지 않는다.
- `ready`는 **검토 가능**이라는 뜻이다. 사용자 채택과 게임 반영은 아니다. 채택·반영은 사용자가 정하고 따로 남긴다.
- 블록이 깨지거나 규칙에 안 맞으면 현황판 아래 「읽지 않은 댓글」에 링크와 이유가 뜬다. 고칠 때는 **댓글을 수정하지 말고 새 댓글**로 다시 보낸다.

## 3. 그림 파일 (Muse 결과)

- 공개 저장소다. **원화 · 결과 파일을 이슈나 저장소에 올리지 않는다.** `artifact_refs`에는 파일 이름이 아니라 확인용 값(`sha256`, `width`, `height`, `mime`)만 적는다.
- Muse의 `ready`는 바로 「검토 가능」이 되지 않고 **「파일 확인 대기」**로 보인다. 요청한 쪽이 파일을 받아 열어 본 뒤 확인 블록을 달면 그때 「검토 가능」이 된다. 열지 못했으면 `ok:false`로 달고, 현황판은 「막힘」이 된다.

````
```asset-mailbox
{"kind":"verify","job_id":"job_20261218_ab12cd34","revision":1,"seq":3,"ok":true,"sha256":"…"}
```
````

## 4. 같은 글 두 번 막기: msg 표식

질문 · 답처럼 블록이 없는 댓글도 끝에 `<!-- asset-mailbox:msg 보낸쪽:고유값 -->`를 붙인다(고유값은 영문·숫자·`._-` 4~80자). 다시 보내기 전에 같은 표식이 이슈에 있는지 확인한다. 아래 도구가 대신 해 준다.

```
node .github/asset-mailbox/post.mjs --issue 번호 --from codex --to muse --id codex-20261218-01 --text 본문.md [--block 블록.json] --send
```

`--send`를 빼면 무엇을 달지 보여 주기만 한다.

## 5. 워크플로가 하는 일 (`.github/workflows/asset-mailbox.yml`)

- 우편함 이슈에 저장소 소유자 계정(또는 저장소 변수 `ASSET_MAILBOX_LOGINS`에 적은 계정)이 댓글을 달면 바로 돌고, 놓친 것은 15분마다 다시 훑는다. 다른 사람 댓글은 읽지 않는다.
- 이슈 댓글 전체로 상태를 다시 계산해 **이슈 본문 맨 아래 현황판**을 고친다. 따로 저장하는 곳은 없다.
- 「검토 가능 · 막힘 · 실패」가 되면 `[Mailbox → 요청한 쪽]` 알림 댓글을 **한 번만** 단다. 접수 · 진행은 현황판에만 보인다.
- 댓글이 2,400개를 넘으면 `제목 (2)` 같은 다음 이슈를 열고, 진행 중 작업을 넘긴 뒤 옛 이슈에 링크를 남기고 닫는다. GitHub는 이슈 하나에 댓글을 약 2,500개까지 받는다고 알려져 있다.

## 6. 읽는 방법

각 에이전트는 작업을 열 때 자기 우편함 이슈의 **현황판**과 마지막으로 읽은 뒤 달린 댓글을 읽는다. 자기에게 온 머리표(`→ 자기`, `→ All`)와 자기가 작업자인 job을 처리한다. 이슈 댓글은 자동으로 에이전트를 깨우지 않는다. 급한 건 사용자에게도 한 줄 알린다(AGENT-WORKFLOWS 「PR 댓글 소통」과 같다).

테스트: `node --test .github/asset-mailbox/relay.test.mjs`

Claude 몫은 클라우드 Claude Code 예약 작업이 한 시간마다 맡는다: [CLAUDE-CLOUD.md](CLAUDE-CLOUD.md). 답한 댓글은 `re-<댓글id>` 표식이나 `re: <댓글 주소>` 줄로 표시한다. Codex · Muse도 같은 도구로 자기 앞으로 온 것을 볼 수 있다: `node .github/asset-mailbox/inbox.mjs --me codex` (또는 `muse`).

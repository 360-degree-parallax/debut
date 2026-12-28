# P0-3 결과 후속 사건 — 글 인계(Codex)

**현행 대조**　[당시 인계와 현행 수정 절차](README.md)

2026-12-12 · DEC-100(새 글은 Codex가 씀). 코드는 Claude가 자리(키)와 자리글만 만들었다. 파일: [`game/data/followups.json`](../../data/followups.json). 모든 값이 「(자리글) …」이고 `_todo: codex`가 붙어 있다. 키 이름 · 칸 이름은 바꾸지 말고 값만 채운다. 엔진: [`src/core/followup.ts`](../../src/core/followup.ts), 기술 설명: `docs/tech-spec.md` §26.

## 공통 규칙
- 쉬운 한국어, 짧은 문장. 숫자 · 숨김 값 이름(라포 · 가드 · 기질 · 화법 · 포텐 · 말수 · 격식 등) 금지 — [`tests/chat.test.ts`](../../tests/chat.test.ts)가 막는다(숫자도 막힘).
- 칸: `{이름}` 대상 멤버 · `{업무}` 업무 이름(예: 팬 소통 방송) · `{상대}` 합동 연습 상대 멤버(C 트랙만) · `{회사}` 회사 이름. 조사는 `{이름:이/가}`처럼 쓸 수 있다(`text/josa.ts`).
- 말 변형(멤버 톡 · 답 받은 말): `f` 격식(합쇼체) · `d` 직설 · `e` 표현(감정 많이) · `p` 유희(장난). 엔진이 멤버 화법으로 하나를 고른다(`chat.ts styleOf`). 변형이 비면 다른 변형을 씀. 말투 짧게 · 웃음 빼기는 엔진이 상태대로 덧입힘.
- 여러 말풍선은 `|`로 나눈다(2개까지 권장). 말수 낮은 멤버는 엔진이 첫 풍선만 남김.
- 사건은 실제로 있었던 결과에서만 온다 — 원인을 지어내지 말고, 실패를 큰 위기로 키우지 않는다.

## 1. 사내 기록 메일 — `report.<kind>.text`
어디: 소식 탭 「메일」, 보낸 이 「알림」. 언제: 소식 PULSE · BUZZ가 열리기 전(DAY 5 전) 필수 · 선택 대응 결과 직후 한 통. 길이: 1~2문장(40~70자). 말투: 사내 업무 보고(담담, 관찰). 칸: `{이름}` `{업무}`(`{상대}` = joint_friction). 효과 없음.

| 키 | 상황 | 변형 |
|---|---|---|
| `report.public_botch.text` | 공개 활동 대실패(필수 대응, 트랙 B) | 하나 |
| `report.public_fail.text` | 공개 활동 실패(선택 대응, B) | 하나 |
| `report.practice_fail.text` | 연습 실패 · 대실패(선택 대응, A) | 하나 |
| `report.joint_friction.text` | 합동 연습 마찰(선택 대응, C) | 하나 |

## 2. LINK 멤버 톡 — `dm.<kind>.open` · `dm.<kind>.byTask.<업무 id>.open`
어디: 채팅 탭 그 멤버 방. 언제: 정식 LINK(DAY 4)부터, 결과 당일 칸 끝 · 밤 또는 다음 날 아침(결과 뒤 2일 안). 첫 7일은 하루 하나 결과 기반 톡이 먼저 온다. 길이: 풍선 1~2개, 각 10~35자. 변형: f · d · e · p 넷. 칸: `{이름}` `{업무}` `{상대}`. `byTask`가 있으면 그 업무에서는 그 글을 씀(없으면 `open`).

| 키 | 상황 |
|---|---|
| `dm.public_botch.open` (f·d·e·p) | 공개 활동 대실패(필수 대응, 트랙 B) 뒤 멤버가 먼저 보내는 톡 |
| `dm.public_botch.byTask.pr_fan.open` (f·d·e·p) | 같은 상황 · 업무 `pr_fan`만 |
| `dm.public_botch.byTask.act_live.open` (f·d·e·p) | 같은 상황 · 업무 `act_live`만 |
| `dm.public_fail.open` (f·d·e·p) | 공개 활동 실패(선택 대응, B) 뒤 멤버가 먼저 보내는 톡 |
| `dm.practice_fail.open` (f·d·e·p) | 연습 실패 · 대실패(선택 대응, A) 뒤 멤버가 먼저 보내는 톡 |
| `dm.practice_fail.byTask.train_variety.open` (f·d·e·p) | 같은 상황 · 업무 `train_variety`만 |
| `dm.joint_friction.open` (f·d·e·p) | 합동 연습 마찰(선택 대응, C) 뒤 멤버가 먼저 보내는 톡 |
| `dm.public_good.open` (f·d·e·p) | 공개 활동 대성공(관찰, B) 뒤 멤버가 먼저 보내는 톡 |
| `dm.practice_good.open` (f·d·e·p) | 연습 성공(관찰, A) 뒤 멤버가 먼저 보내는 톡 |
| `dm.joint_good.open` (f·d·e·p) | 합동 연습 성공(관찰, C) 뒤 멤버가 먼저 보내는 톡 |

## 3. 답 고르기 — `dm.<kind>.replies.<답 id>.label` · `.say`
어디: 그 톡 아래 답 버튼(label) → 고르면 매니저 말풍선(label 그대로) + 멤버 답(say). label: 매니저가 보내는 말 한 문장(8~25자, 반말 · 존대는 기존 채팅 답과 같게). say: 멤버 답 풍선 1~2개(10~35자), 변형 f · d · e · p. `line` = 선 긋기(차갑지만 무례하지 않게, 기존 `lineDefault` 결). 효과는 rules `followup.replies`(가안), 원인에 맞는 답이면 그대로 · 아니면 절반 — 글에 숫자 · 효과를 쓰지 않는다.

| 키 | 답 뜻 | 효과(가안) | 다음 아침 카드 |
|---|---|---|---|
| `dm.public_botch.replies.cover` | 공개 활동 대실패 · 감싸기(네 잘못 아니야 쪽) | 라포 +1 · 멘탈 +2 | care_talk.listen |
| `dm.public_botch.replies.review` | 공개 활동 대실패 · 원인 같이 보기 | 의욕 +1 · 가드 -0.5 | pr_statement.explain |
| `dm.public_botch.replies.line` | 공개 활동 대실패 · 선 긋기 | 없음 | pr_monitor.quick |
| `dm.public_fail.replies.cover` | 공개 활동 실패 · 감싸기(네 잘못 아니야 쪽) | 라포 +1 · 멘탈 +1 | 없음 |
| `dm.public_fail.replies.review` | 공개 활동 실패 · 원인 같이 보기 | 의욕 +1 | 없음 |
| `dm.public_fail.replies.line` | 공개 활동 실패 · 선 긋기 | 없음 | 없음 |
| `dm.practice_fail.replies.comfort` | 연습 실패 · 대실패 · 위로 | 멘탈 +1.5 · 라포 +0.5 | 없음 |
| `dm.practice_fail.replies.cause` | 연습 실패 · 대실패 · 무엇이 막혔는지 묻기 | 라포 +1 · 가드 -0.5 | 없음 |
| `dm.practice_fail.replies.retry` | 연습 실패 · 대실패 · 다시 연습하자는 작은 약속 | 의욕 +1 · 기억 태그 재연습_약속 | same.same |
| `dm.practice_fail.replies.line` | 연습 실패 · 대실패 · 선 긋기 | 없음 | 없음 |
| `dm.joint_friction.replies.mediate` | 합동 연습 마찰 · 둘이 같이 이야기해 보자 | 라포 +0.5 | rel_mediate.cause |
| `dm.joint_friction.replies.each` | 합동 연습 마찰 · 둘을 따로 챙기기 | 멘탈 +1 | 없음 |
| `dm.joint_friction.replies.line` | 합동 연습 마찰 · 선 긋기 | 없음 | 없음 |
| `dm.public_good.replies.praise` | 공개 활동 대성공 · 칭찬 · 고마움 | 의욕 +1 · 라포 +0.5 | 없음 |
| `dm.public_good.replies.next` | 공개 활동 대성공 · 다음 목표 말하기 | 의욕 +0.5 | 없음 |
| `dm.public_good.replies.line` | 공개 활동 대성공 · 선 긋기 | 없음 | 없음 |
| `dm.practice_good.replies.praise` | 연습 성공 · 칭찬 · 고마움 | 의욕 +1 · 라포 +0.5 | 없음 |
| `dm.practice_good.replies.next` | 연습 성공 · 다음 목표 말하기 | 의욕 +0.5 | 없음 |
| `dm.practice_good.replies.line` | 연습 성공 · 선 긋기 | 없음 | 없음 |
| `dm.joint_good.replies.praise` | 합동 연습 성공 · 칭찬 · 고마움 | 라포 +0.5 · 콤비 +0.5 | 없음 |
| `dm.joint_good.replies.next` | 합동 연습 성공 · 다음 목표 말하기 | 의욕 +0.5 | 없음 |
| `dm.joint_good.replies.line` | 합동 연습 성공 · 선 긋기 | 없음 | 없음 |

## 4. 다음 아침 대응 카드 이유 — `cards.<kind>.<답 id>.reason`
어디: 오늘 화면 손패 카드 아래 이유 한 줄(기존 카드 이유와 같은 자리 · 길이). 언제: 결과 다음 아침. 필수 대응은 답이 없어도(`none`) 온다. 길이: 1문장 20~45자, 숫자 금지. 칸: `{이름}` `{업무}` `{상대}`.

| 키 | 카드 업무 | 상황 |
|---|---|---|
| `cards.public_botch.none.reason` | pr_monitor · quick | 공개 활동 대실패 · 답 없음 |
| `cards.public_botch.cover.reason` | care_talk · listen | 공개 활동 대실패 · 감싸기(네 잘못 아니야 쪽) |
| `cards.public_botch.review.reason` | pr_statement · explain | 공개 활동 대실패 · 원인 같이 보기 |
| `cards.public_botch.line.reason` | pr_monitor · quick | 공개 활동 대실패 · 선 긋기 |
| `cards.practice_fail.retry.reason` | same · same | 연습 실패 · 대실패 · 다시 연습하자는 작은 약속 |
| `cards.joint_friction.mediate.reason` | rel_mediate · cause | 합동 연습 마찰 · 둘이 같이 이야기해 보자 |

## 5. 화면 낱말(기능 이름 — 이미 채움, 고쳐도 됨) — `labels`
`reportFrom` 사내 기록 · `pendingDm` 「{이름} 톡 답하기」(밤 「하루 마치기」 위 링크) · `pendingCard` 「대응 카드: {업무}」 · `pendingHead` 챙길 일 · `must` 필수 · `option` 선택. 2~6낱말.

## 6. 쓰지 않는 것
- 결과 카드 문장([`data/tasks.json`](../../data/tasks.json) text)과 기존 칸 결과 톡([`data/chat.json`](../../data/chat.json) sl_*)은 이번 범위 밖 — 겹치지 않게만 참고.
- 팬 글 · BUZZ는 기존 [`data/feed.json`](../../data/feed.json) 그대로(SNS가 열린 뒤 기존 신호가 냄).


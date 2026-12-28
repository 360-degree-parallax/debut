# LINK 이벤트 연결 결과 (Claude, 2026-12-13)

**현행 대조**　[당시 인계와 현행 수정 절차](README.md)

Codex의 LINK 대본 6개(`codex-link-*-2026-12-12.md`)를 게임에 넣은 결과. 글은 Codex 것 그대로, 메시지로 나누기만 했다. 첫 주 LINK는 튜토리얼 몫이라 이벤트는 DAY 7 이후부터 시작한다.

## 들어간 것

- 데이터 [`data/link-events.json`](../../data/link-events.json) — 이벤트 22개 · 장면 63개(전화 · 개인톡 · 단톡). 엔진 [`src/core/link-events.ts`](../../src/core/link-events.ts), 시험 [`tests/link-events.test.ts`](../../tests/link-events.test.ts).
- 이벤트: L01~L04, 첫 매니저 24개 중 A~G(G1~G6 포함) 묶음, EP01~EP06.
- 템플릿 이름은 모두 `lk:` 로 시작(`lk:<이벤트>:<장면>`). 하루 몫(quota) 밖에서 따로 센다. `lk:` 글은 밤 정산(settleOverdue)에서 빠지고, 안 읽고 지난 것은 `unread` 판으로 바뀌거나 만료된다.
- 시작 시점: `link.firstDay`(DAY 7) 이후. 글 장면은 하루 1개(`perDay`), 전화는 하루 1통(기존 `callDay` 규칙 그대로), 새 이벤트는 2일 간격(`startGap`) · 확률 0.75(`startP`). 이어지는 장면은 1~3일 뒤(`gap`).
- 못 받은 전화는 기존 부재중 흐름을 타고, 3일(`callWait`)이 지나면 `missed` 문구가 개인톡으로 온다. 답 없이 `expire`(3일)가 지나면 다음 장면은 "답 없음" 가지로 간다.
- 조건은 실제 상태만 쓴다: 업무 기록(`processed`), 승재 제작 역할(`seungjae.shootRole`), 곡 편곡 · 테이크 · 녹음 출연(`song`), 공개 글 · 댓글 · 라이벌(`feed`), 첫 칭찬 기록(`link.praise`), 일 결과 제목(`results`). 안 일어난 일은 인용하지 않는다.
- 대화 얼굴 표정(mood)은 줄의 말투로만 정했다(숨은 값 아님). `ChatLine.mood`를 새로 달아 `Chat.tsx`가 `ChatFace`에 넘긴다.
- 새 저장 칸(선택): `GameState.link?` — `ev`(이벤트별 진행 · 고른 답 · 사실), `lastStart`, `today`, `praise`. 옛 저장은 칸이 없어도 열린다(시험 있음). SAVE_VERSION 6 그대로.
- 새 설정 `rules.json` → `link`: `firstDay` · `perDay` · `startGap` · `startP` · `gap` · `expire` · `callWait` · `reqGive` · `fx` · `hold.ceoPast`. 모두 status `가안`, source `Codex LINK 대본(...)`.
- 새 방 이름 [`data/chat.json`](../../data/chat.json): visitor · planner · rivalmgr · applicant · crew (외부 사람 방).
- 기존 코드 손댄 곳(작게): `chat.ts`(lk 위임 · `applyChatEffects` export · `callDefOf`), `chat-model.ts`, `model.ts`, `config.ts`, `hint.ts`, `Chat.tsx`, [`tests/chat.test.ts`](../../tests/chat.test.ts)(하루 몫 세기에서 `lk:` 제외).

## 미룬 것

- EP05 전체: 대표 과거 설정 승인 전이라 `link.hold.ceoPast=false`(기본)로 막아 둠. b4 · b5(데뷔 예정 알림 · 메일 답)도 같이 미룸.
- EP01: 분장실 · 방송 뒤 대면 장면과 실제 방송은 게임에 없어 줄글 설명(N 줄)로만. 작가 전화는 방 `writer` 개인톡으로 바꿈.
- EP02: 팬글 피드 연동, 준희의 답글 후속. EP03: b2 공개 반응, b6 후속. EP04: B(녹음 다시 듣기) 가지, A의 "약속" 가지.
- B3 ②, C3 ②, A3 거울 ②, D3 ②(메일), G1 · G2 결과 후속.
- G5 ②는 실제 PULSE 예약이 없어 말만 오감. 선택이 실제 예약 · 게시 · 크레딧을 바꾸지 않는다(호감 효과 `fx`만).
- F2 · F3는 `joint:`(두 사람 같이 한 업무 결과)가 실제 기록일 때만 나옴.

## 글 충돌 · 확인할 것

- 조건은 "가장 가까운 실제 표지"로 맞춘 가안이다(예: B · D · F · L01 = `ext_meeting`, E · L03 · L04 = 합동 훈련, A · L02 · EP03 = 승재 제작 역할).
- 문서에 글이 없는 답 라벨은 Codex 설명에서 뽑아 썼다. Codex 답글이 없는 선택지는 확인 줄을 만들지 않았다.
- 첫 주로 적힌 G1 · G2 · G4는 튜토리얼과 겹쳐 DAY 8~9 이후로 옮겼다.
- EP02 b1 팬아트 줄에 수영복 입은 캐릭터가 나온다(운동 맥락, 선정적 아님, 나이 미정 — `roster-seeds.json` age null). 그대로 두고 검수 표시.
- 실제 인물 · 단체 · 회사 이름, 숨은 값 낱말, 성적 맥락은 시험(`link-events.test.ts` · `text-sweep`)과 눈검수로 없음 확인.
- 단톡 장면은 `featureOpen('social')`이 열려야 나온다.

## 확인 기록 (2026-12-12 기술 빚 점검)

- 「미룬 것」의 EP05 줄은 낡음: `link.hold.ceoPast`는 지금 `true`(2026-12-13 사용자 확정, rules.json)라 EP05 b1~b3은 켜져 있다. 다만 데이터에 EP05 b4 · b5(데뷔 예정 알림 · 메일 답)는 아직 없다(알림 · 메일 연결 설계 필요).
- 나머지 「미룬 것」은 모두 새 설계(방송 장면 · PULSE 예약 · 메일 · 후속 가지)가 필요해 데이터만으로 못 켠다. 승재 제작 역할 `cast_candidate` · `deferred` 가지는 LINK 장면이 없다.
- 화면 검사는 `?dev&seed=12345`로 같은 판에서 시작한다(App.tsx 개발 모드 전용 `?seed=`).

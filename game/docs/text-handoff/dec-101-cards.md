# DEC-101 업무 카드 개편 — 글 인계(Codex용)

**현행 대조**　[당시 인계와 현행 수정 절차](README.md)

DEC-100: 플레이어에게 보이는 새 글은 Codex가 쓴다. 이 문서는 [`data/hand.json`](../../data/hand.json)의 **자리글**(`(자리글) …`)을 다시 쓸 때 필요한 것만 모았다. 엔진([`src/core/hand.ts`](../../src/core/hand.ts))과 시험([`tests/cards.test.ts`](../../tests/cards.test.ts))은 그대로 둔다. 글을 다 쓴 항목은 `"_todo": "codex"`를 지운다.

## 무엇인가
- 손패 카드 겉 = 종류 · 대상 · 상황 제목 · 왜 지금(이유) · 마감 · 공개 확률. 종류 6 이름은 DEC가 정한 말이라 이미 실제 글이다.
- **상황 제목**(`titles`)이 새 글이다. 이유(`urgent[].reason` · `grow.*` · `chance[].reason`)는 예전 글 그대로이고 다듬어도 된다.
- 「직접 일정 잡기」 줄과 기본 프로그램 목록의 설명 글(`ui` · `programNote`).

## 지킬 것
- 숫자 없음. 숨김 값 이름 없음(라포 · 가드 · 케미 · 콤비 · 크랙 · 충성 · 기질 · 화법 · 포텐). [`tests/text-sweep.test.ts`](../../tests/text-sweep.test.ts)가 막는다.
- 실제 조건과 맞는 제목만(장식용 서사 금지). 일상적인 아이돌 업무 말. 짧게(한 줄, 12~20자 안팎).
- 새 변수는 만들지 않는다. 쓸 수 있는 것: `{이름}` · `{이름A}` · `{이름B}` · `{축}` · `{유형}` · `{업무}` · `{n}`.
- 제안 예시(조건이 맞을 때만): 안무 합이 흔들리는 날(합동 연습) · 첫 카메라 테스트(예능 · 무대) · 방송국에서 온 연락(섭외) · 반나절의 공백(휴식) · 파트를 두고 생긴 오해(갈등) · 출연료 재협상.

## 키 · 보이는 곳 · 개수
| 키 | 보이는 곳 | 개수 | 변수 | 길이 · 말투 |
|---|---|---|---|---|
| `titles.urgent.<id>` (stamina · mental · motivation · guard · crack · opinion · settle) | 급한 일 카드 제목 | 7 | `{이름}` (crack은 `{이름A}` `{이름B}`) | 한 줄 제목, 명사형 |
| `titles.grow.weak` · `near` · `gap` · `pair` | 제안(키우기) 카드 제목 | 4 | weak `{이름}` `{축}` · near `{이름}` `{유형}` · gap `{이름}` `{축}` · pair `{이름A}` `{이름B}` | 〃 |
| `titles.chance.<업무id>` (field_escort · field_shoot · ext_meeting · ext_fee · pr_fan) | 제안(기회) 카드 제목 | 5 | `{이름}`(있는 것만) | 〃 |
| `titles.follow` | 후속 카드 제목(결과에서 이어진 대응 카드) | 1 | `{업무}` `{이름}` | 〃. 후속 글 자체는 `p0-3-followups.md` |
| `ui.programRowNote` | 「직접 일정 잡기」 줄 밑 설명 | 1 | 없음 | 짧은 한 문장 |
| `ui.programAsk` | 목록을 열었을 때 질문 | 1 | 없음 | 「~할까.」 꼴 |
| `ui.pickOne` · `ui.pickTwo` | 대상 고르기 질문(두 명짜리는 두 번째) | 2 | 없음 | 〃 |
| `ui.noMember` | 멤버가 모자라 못 고를 때 | 1 | 없음 | 한 문장 |
| `ui.emptyHand` | 오늘 들어온 카드가 없을 때 | 1 | 없음 | 한 문장 |
| `programNote.solo` · `camera` · `joint` · `meal` · `talk` | 기본 프로그램 한 줄 설명 | 5 | 없음 | 한 줄. 효과 숫자 없이 하는 일만 |

- `ui.programRow`(「직접 일정 잡기」) · `ui.who`(「대상」) · `ui.left` · `origin` · `kinds` · `programNote.practice` · `programNote.rest`는 확정이거나 예전 글이다. 바꾸지 않는다.
- 기본 프로그램은 시기마다 다르다(`config/rules.json hand.programs`): 데뷔 준비 = 연습 맡기기 · 개인 연습 · 식사 자리 · 면담 · 쉬게 하기 / 활동기 = 연습 맡기기 · 카메라 · 무대 연습 · 식사 자리 · 면담 · 쉬게 하기 / 공백기 = 연습 맡기기 · 합동 연습 · 식사 자리 · 면담 · 쉬게 하기. 설명 글은 시기와 상관없이 하나씩.
- 확인: `cd game && npx vitest run tests/text-sweep.test.ts` → `npm run check`.

## 구조 요청
- (비어 있음)

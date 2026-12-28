# DEC-099 선택지 효과 한 줄 — 글 인계(Codex용)

**현행 대조**　[당시 인계와 현행 수정 절차](README.md)

DEC-100: 플레이어에게 보이는 새 글은 Codex가 쓴다. 이 문서는 [`data/hints.json`](../../data/hints.json)의 **자리글**을 Codex가 다시 쓸 때 필요한 것만 모았다. 엔진([`src/core/hint.ts`](../../src/core/hint.ts))과 시험([`tests/hint.test.ts`](../../tests/hint.test.ts))은 그대로 둔다.

## 무엇인가
- 모든 선택지(사건 · 채팅 답 · 먼저 보내기 · 업무 카드와 방식 · 콘셉트 회의 · 그룹명 투표 · 비밀 유지 · 컴백 날짜 제안) 이름 밑에 회색 작은 글씨 한 줄.
- 매니저가 속으로 하는 짐작(「~것 같다」). 시안: 아티팩트 「DEBUT 선택지 효과 표기 시안」 D안.
- 예: 안부 묻기 → 「조금 가까워지고 기분이 나아질 것 같다.」 · 정산 대조 → 「잘되면 회사에 마음을 붙이고 가까워질 것 같다. · 필요: 협상」

## 지킬 것(시험이 자동으로 막음)
- 숫자 없음(0~9, 전각 숫자 포함).
- 숨김 값 이름 없음: 라포 · 가드 · 케미 · 콤비 · 크랙 · 충성 · 기질 · 화법 · 포텐(그리고 말수 · 근성 · 기복 · 고집 · 센스).
- `{adv}`는 조각마다 `c`와 `f` 둘 다에 있거나 둘 다에 없어야 함. `{adv}` 말고 다른 `{칸}`은 쓰지 않음.
- 데이터에 나오는 효과 키 · 부호마다 조각이 있어야 함(지우면 시험 실패).
- 실력 성장은 축 느낌말로만(「예능 감이 붙는다」). 실력 숫자 · 단계 없음.
- 확인: `cd game && npx vitest run tests/hint.test.ts` → 그다음 `npm run check`.

## 문장을 잇는 규칙(엔진, 글로 바꾸지 않음)
1. 효과 사전(effects)에서 기억 태그(`mem:` 등) · 모르는 키는 뺀다. 남은 키마다 조각 하나.
2. 크기 띠: [`config/rules.json`](../../config/rules.json) `hint.bands`(가안). |값| < small → `size.small`(「조금 」), |값| ≥ big → `size.big`(「꽤 」), 사이 → 말 없음. 크기 말은 조각의 `{adv}` 자리에 들어감.
3. 앞 문장(멤버 · 쌍 · 팬 · 대표): 큰 것부터 `hint.maxClauses`(2)개. 주어 순서는 대상 멤버 → 멤버들 → (주어 없는 조각) → 대표. 첫 조각은 `c`(~고), 마지막은 `f`(끝맺음) + 「.」.
4. 주어: `who` = m(대상 멤버, 첫 조각이면 생략 · 아니면 이름 / 「둘」 / 「멤버들」) · all(「멤버들」) · others(「다른 멤버들」) · ceo(「대표」) · me(「나」) · 빈 값(조각 안에 주어가 있음). 주어가 바뀌면 「, 주어는 」.
5. 크기 말이 바로 앞 조각과 같고 주어도 같으면 한 번만 씀(「조금 가까워지고 기분이 나아질」).
6. 뒤 문장(tail = 나 · 돈): 사실 꼴(「나는 꽤 지친다.」 「돈이 든다.」), 2개까지, 나 먼저.
7. 판정 선택지 → 앞에 `judged`(「잘되면 」). 먼저 보내기를 어제도 보냈으면 → 앞에 `fadeLead`(「어제도 보내서 」) + 크기 말을 모두 `size.fade`(「덜 」)로.
8. 매니저 기술이 필요하면 끝에 「 · 」 + `need`(「필요: 」) + 기술 이름. 전화 걸기는 끝에 「 · 」 + `notes.callNight`(「밤에만」).
9. 효과가 없으면 빈 글(줄을 안 그림).

## 바꿀 수 있는 글([`data/hints.json`](../../data/hints.json))
- `size` · `judged` · `fadeLead` · `need` · `subject` · `notes`: 짧은 말.
- `pieces`: 아래 표. `c` = 이어 쓰는 꼴(다음 조각 앞, 보통 「~고」), `f` = 끝맺는 꼴. 앞 문장 조각의 `f`는 짐작 말투(「~것 같다」 · 「~ㄹ 수 있다」), 뒤 문장(tail) 조각은 사실 꼴.
- 키 · `band` · `who` · `tail`은 바꾸지 않는다(바꿔야 하면 메인 세션에 요청).

| 키 | 부호 | 띠 | 주어 | 문장 | c(자리글) | f(자리글) | 쓰는 곳 |
|---|---|---|---|---|---|---|---|
| `member.rapport` | + | rel | (범위) | 앞 | {adv}가까워지고 | {adv}가까워질 것 같다 | 사건 · 채팅 답 · 먼저 보내기 · 업무 카드 (m 대상 멤버 · all 멤버들 · others 다른 멤버들) |
| `member.rapport` | - | rel | (범위) | 앞 | {adv}멀어지고 | {adv}멀어질 것 같다 | 사건 · 채팅 답 · 먼저 보내기 · 업무 카드 (m 대상 멤버 · all 멤버들 · others 다른 멤버들) |
| `member.guard` | + | rel | (범위) | 앞 | 벽이 {adv}생기고 | 벽이 {adv}생길 것 같다 | 사건 · 채팅 답 · 먼저 보내기 · 업무 카드 (m 대상 멤버 · all 멤버들 · others 다른 멤버들) |
| `member.guard` | - | rel | (범위) | 앞 | 마음을 {adv}열고 | 마음을 {adv}열 것 같다 | 사건 · 채팅 답 · 먼저 보내기 · 업무 카드 (m 대상 멤버 · all 멤버들 · others 다른 멤버들) |
| `member.chemi` | + | rel | (범위) | 앞 | 나와 손발이 {adv}맞고 | 나와 손발이 {adv}맞을 것 같다 | 사건 · 채팅 답 · 먼저 보내기 · 업무 카드 (m 대상 멤버 · all 멤버들 · others 다른 멤버들) |
| `member.chemi` | - | rel | (범위) | 앞 | 나와 {adv}삐걱대고 | 나와 {adv}삐걱댈 것 같다 | 사건 · 채팅 답 · 먼저 보내기 · 업무 카드 (m 대상 멤버 · all 멤버들 · others 다른 멤버들) |
| `member.loyal` | + | rel | (범위) | 앞 | 회사에 {adv}마음을 붙이고 | 회사에 {adv}마음을 붙일 것 같다 | 사건 · 채팅 답 · 먼저 보내기 · 업무 카드 (m 대상 멤버 · all 멤버들 · others 다른 멤버들) |
| `member.loyal` | - | rel | (범위) | 앞 | 회사에 {adv}정이 떨어지고 | 회사에 {adv}정이 떨어질 것 같다 | 사건 · 채팅 답 · 먼저 보내기 · 업무 카드 (m 대상 멤버 · all 멤버들 · others 다른 멤버들) |
| `member.mental` | + | state | (범위) | 앞 | 기분이 {adv}나아지고 | 기분이 {adv}나아질 것 같다 | 사건 · 채팅 답 · 먼저 보내기 · 업무 카드 (m 대상 멤버 · all 멤버들 · others 다른 멤버들) |
| `member.mental` | - | state | (범위) | 앞 | 기분이 {adv}가라앉고 | 기분이 {adv}가라앉을 것 같다 | 사건 · 채팅 답 · 먼저 보내기 · 업무 카드 (m 대상 멤버 · all 멤버들 · others 다른 멤버들) |
| `member.motivation` | + | state | (범위) | 앞 | 힘이 {adv}나고 | 힘이 {adv}나서 더 해 보려 할 것 같다 | 사건 · 채팅 답 · 먼저 보내기 · 업무 카드 (m 대상 멤버 · all 멤버들 · others 다른 멤버들) |
| `member.motivation` | - | state | (범위) | 앞 | 의욕이 {adv}꺾이고 | 의욕이 {adv}꺾일 것 같다 | 사건 · 채팅 답 · 먼저 보내기 · 업무 카드 (m 대상 멤버 · all 멤버들 · others 다른 멤버들) |
| `member.stamina` | + | state | (범위) | 앞 | 몸이 {adv}가벼워지고 | 몸이 {adv}가벼워질 것 같다 | 사건 · 채팅 답 · 먼저 보내기 · 업무 카드 (m 대상 멤버 · all 멤버들 · others 다른 멤버들) |
| `member.stamina` | - | state | (범위) | 앞 | {adv}지치고 | {adv}지칠 것 같다 | 사건 · 채팅 답 · 먼저 보내기 · 업무 카드 (m 대상 멤버 · all 멤버들 · others 다른 멤버들) |
| `member.grow` | + | grow | (범위) | 앞 | 실력이 {adv}붙고 | 실력이 {adv}붙을 것 같다 | 사건 · 채팅 답 · 먼저 보내기 · 업무 카드 (m 대상 멤버 · all 멤버들 · others 다른 멤버들) |
| `member.grow@vocal` | + | grow | (범위) | 앞 | 노래가 {adv}늘고 | 노래가 {adv}늘 것 같다 | 사건 · 채팅 답 · 먼저 보내기 · 업무 카드 (m 대상 멤버 · all 멤버들 · others 다른 멤버들) |
| `member.grow@dance` | + | grow | (범위) | 앞 | 춤이 {adv}늘고 | 춤이 {adv}늘 것 같다 | 사건 · 채팅 답 · 먼저 보내기 · 업무 카드 (m 대상 멤버 · all 멤버들 · others 다른 멤버들) |
| `member.grow@rap` | + | grow | (범위) | 앞 | 랩이 {adv}늘고 | 랩이 {adv}늘 것 같다 | 사건 · 채팅 답 · 먼저 보내기 · 업무 카드 (m 대상 멤버 · all 멤버들 · others 다른 멤버들) |
| `member.grow@stage` | + | grow | (범위) | 앞 | 무대 감이 {adv}붙고 | 무대 감이 {adv}붙을 것 같다 | 사건 · 채팅 답 · 먼저 보내기 · 업무 카드 (m 대상 멤버 · all 멤버들 · others 다른 멤버들) |
| `member.grow@variety` | + | grow | (범위) | 앞 | 예능 감이 {adv}붙고 | 예능 감이 {adv}붙을 것 같다 | 사건 · 채팅 답 · 먼저 보내기 · 업무 카드 (m 대상 멤버 · all 멤버들 · others 다른 멤버들) |
| `member.grow@comm` | + | grow | (범위) | 앞 | 말솜씨가 {adv}늘고 | 말솜씨가 {adv}늘 것 같다 | 사건 · 채팅 답 · 먼저 보내기 · 업무 카드 (m 대상 멤버 · all 멤버들 · others 다른 멤버들) |
| `member.grow@allure` | + | grow | (범위) | 앞 | 매력이 {adv}살고 | 매력이 {adv}살 것 같다 | 사건 · 채팅 답 · 먼저 보내기 · 업무 카드 (m 대상 멤버 · all 멤버들 · others 다른 멤버들) |
| `pair.combi` | + | pair |  | 앞 | 둘이 손발이 {adv}맞고 | 둘이 손발이 {adv}맞을 것 같다 | 쌍 사건 · 채팅 답(상대가 있을 때) · 업무(둘) |
| `pair.combi` | - | pair |  | 앞 | 둘이 {adv}어긋나고 | 둘이 {adv}어긋날 것 같다 | 쌍 사건 · 채팅 답(상대가 있을 때) · 업무(둘) |
| `pair.crack` | + | pair |  | 앞 | 둘 사이가 {adv}틀어지고 | 둘 사이가 {adv}틀어질 것 같다 | 쌍 사건 · 채팅 답(상대가 있을 때) · 업무(둘) |
| `pair.crack` | - | pair |  | 앞 | 둘 사이가 {adv}풀리고 | 둘 사이가 {adv}풀릴 것 같다 | 쌍 사건 · 채팅 답(상대가 있을 때) · 업무(둘) |
| `pair.battle` | + | pair |  | 앞 | 둘이 서로 {adv}의식하고 | 둘이 서로 {adv}의식할 것 같다 | 쌍 사건 · 채팅 답(상대가 있을 때) · 업무(둘) |
| `opair.crack` | + | pair | m | 앞 | 다른 멤버들과 {adv}부딪치고 | 다른 멤버들과 {adv}부딪칠 것 같다 | 사건(대상 ↔ 나머지 멤버) |
| `opair.crack` | - | pair | m | 앞 | 다른 멤버들과 사이가 {adv}풀리고 | 다른 멤버들과 사이가 {adv}풀릴 것 같다 | 사건(대상 ↔ 나머지 멤버) |
| `opair.battle` | + | pair | m | 앞 | 다른 멤버들을 {adv}의식하고 | 다른 멤버들을 {adv}의식할 것 같다 | 사건(대상 ↔ 나머지 멤버) |
| `rival` | + | one |  | 앞 | 둘이 서로 경쟁하고 | 둘이 서로 경쟁할 것 같다 | 사건 · 업무(둘이 겨룸) |
| `group.popularity` | + | group |  | 앞 | 이름이 {adv}알려지고 | 이름이 {adv}알려질 것 같다 | 사건 · 업무 · 비밀 유지(먼저 흘리기) |
| `group.popularity` | - | group |  | 앞 | 이름값이 {adv}떨어지고 | 이름값이 {adv}떨어질 것 같다 | 사건 · 업무 · 비밀 유지(먼저 흘리기) |
| `group.fandom` | + | group |  | 앞 | 팬이 {adv}늘고 | 팬이 {adv}늘 것 같다 | 사건 · 업무 · 비밀 유지(먼저 흘리기) |
| `group.fandom` | - | group |  | 앞 | 팬이 {adv}줄고 | 팬이 {adv}줄 것 같다 | 사건 · 업무 · 비밀 유지(먼저 흘리기) |
| `group.opinion` | + | group |  | 앞 | 여론이 {adv}좋아지고 | 여론이 {adv}좋아질 것 같다 | 사건 · 업무 · 비밀 유지(먼저 흘리기) |
| `group.opinion` | - | group |  | 앞 | 여론이 {adv}나빠지고 | 여론이 {adv}나빠질 것 같다 | 사건 · 업무 · 비밀 유지(먼저 흘리기) |
| `co.trust` | + | trust | ceo | 앞 | {adv}흡족해하고 | {adv}흡족해할 것 같다 | 사건 · 콘셉트 회의 · 그룹명 투표 · 컴백 날짜 제안 · 비밀 유지 |
| `co.trust` | - | trust |  | 앞 | 대표 눈 밖에 {adv}나고 | 대표 눈 밖에 {adv}날 수 있다 | 사건 · 콘셉트 회의 · 그룹명 투표 · 컴백 날짜 제안 · 비밀 유지 |
| `co.balance` | + | money |  | 뒤 | 돈이 {adv}들어오고 | 돈이 {adv}들어온다 | 사건 · 공백기 사건 · 업무 |
| `co.balance` | - | money |  | 뒤 | 돈이 {adv}들고 | 돈이 {adv}든다 | 사건 · 공백기 사건 · 업무 |
| `me.energy` | + | energy | me | 뒤 | {adv}숨을 돌리고 | {adv}숨을 돌린다 | 사건 · 업무(기력) |
| `me.energy` | - | energy | me | 뒤 | {adv}지치고 | {adv}지친다 | 사건 · 업무(기력) |
| `me.conscience` | + | conscience | me | 뒤 | 마음이 {adv}편하고 | 마음이 {adv}편하다 | 사건 · 업무(기력) |
| `me.conscience` | - | conscience | me | 뒤 | 마음이 {adv}무겁고 | 마음이 {adv}무겁다 | 사건 · 업무(기력) |

「주어」 칸의 (범위)는 효과 키의 범위(m · all · others)를 따른다는 뜻.

## 쓰는 곳(코드)
| 화면 | 엔진 함수 | 화면 파일 |
|---|---|---|
| 사건 카드 · 급한 사건 창 · 소식 메일 · 채팅 방 사건 | `optionHint` | [`src/ui/App.tsx`](../../src/ui/App.tsx) · `Chat.tsx` |
| 공백기 급한 사건 | `optionHint` | `src/ui/Week.tsx` |
| 채팅 답 · 단톡 끼어들기 · 통화 중 답 | `replyHint` · `callReplyHint` | [`src/ui/Chat.tsx`](../../src/ui/Chat.tsx) |
| 멤버 방 안 먼저 보내기 | `firstChoices` · `firstHint` | [`src/ui/Chat.tsx`](../../src/ui/Chat.tsx) |
| 오늘 손패 카드 · 방식 · 활동 고정 일정 방식 | `taskHint` | [`src/ui/DayHand.tsx`](../../src/ui/DayHand.tsx) |
| 콘셉트 회의(밀기 · 멤버 뜻 · 대표에 맡기기) | `conceptHint` | [`src/ui/Team.tsx`](../../src/ui/Team.tsx) |
| 그룹명 투표 후보 | `groupNameHint` | `src/ui/Naming.tsx` |
| 복면 예능 비밀 유지 | `leakHint` | [`src/ui/Life.tsx`](../../src/ui/Life.tsx) |
| 컴백 날짜 당기기 · 미루기 | `shiftHint` | [`src/ui/Activity.tsx`](../../src/ui/Activity.tsx) |

# 글 인계 — 오늘 화면(DEC-100 P0-2 · P0-4)

**현행 대조**　[매니저 기력 폐지](../../tests/no-manager-energy.test.ts) · [가로 전용 DEC-193](../../../AGENTS.md#landscape) · [당시 인계와 현행 수정 절차](README.md)

2026-12-12 · Claude → Codex. 코드는 끝났고, **새 글은 Codex가 씀**(DEC-100). 지금은 모두 「(자리글) …」.

- 파일: [`game/data/today.json`](../../data/today.json) (status 가안, `_todo: "codex"`). 글을 다 쓰면 `_todo`를 지움.
- 엔진: [`game/src/core/today.ts`](../../src/core/today.ts)(고르기 · 변수 채우기), 화면: [`game/src/ui/DayHand.tsx`](../../src/ui/DayHand.tsx).
- 줄마다 **배열**: 여러 줄을 넣으면 엔진이 해시(날 · 칸 · 진행 단계)로 고름. 난수 아님 → 새로고침해도 같은 줄. 한 키에 3~5줄 권함.
- 변수: `{이름}` 멤버 이름(둘이면 「A · B」로 들어감) · `{업무}` 업무 이름 · `{평가}` 평가 이름 · `{남은}` 남은 날 수(숫자만) · `{축}` 실력 축 이름(보컬 · 댄스 …) · `{결과}` 칸 결과 묶음. 조사는 `{이름:이/가}` · `{이름:은/는}` 꼴로 쓰면 받침에 맞춰 바뀜([`src/text/josa.ts`](../../src/text/josa.ts)).
- 지킬 것: 숫자 · 관계 숫자 · 기질 · 포텐을 글에 넣지 않음. 한 줄 = 한 문장, 짧게(화면 폭 320px에서 두 줄 안, 대략 40자 안). 서울 2033식 장면 글 말투(지금 [`data/opening.json`](../../data/opening.json) days · [`data/hand.json`](../../data/hand.json) reason과 같은 톤, '~다' 평서).
- 결과와 안 맞는 말 금지: 관찰 줄은 판정 **전에** 나오므로 성공 · 실패를 미리 말하지 않음.

## 키 목록
| 키 | 어디에 보이나 | 언제 | 변수 | 줄 수 · 말투 |
|---|---|---|---|---|
| `risk.stamina` | 오늘 아침 맨 위 목표 줄 아래 경고(노란 세모) | 멤버 체력이 급한 일 선(사건 문턱 + 여유) 안 | `{이름}` 1~2명 | 3줄 · 짧은 경고, 다음 행동이 떠오르게(쉬게 하기 등). 명령형 금지 |
| `risk.mental` | 〃 | 멘탈이 급한 일 선 안 | `{이름}` | 〃 |
| `risk.motivation` | 〃 | 의욕이 급한 일 선 안 | `{이름}` | 〃 |
| `risk.opinion` | 〃 | 그룹 여론이 급한 일 선 안 | 없음 | 〃 |
| `risk.energy` | 〃 | 매니저 기력 < 30(rules hand.view.lowEnergy) | 없음 | 〃 · 매니저 자신의 피로 |
| `risk.balance` | 〃 | 회사 잔고 < 100만(rules hand.view.lowBalance) | 없음 | 〃 · 돈 걱정 |
| `run.obs.<영역>` | 업무 진행 중 화면 얼굴 아래 관찰 한 줄 | 그 영역 업무(일정 · 컨디션 · 실력 · 관계 · 현장 · 대외 · 여론 · 회사 · 활동)가 도는 동안, 진행 3단계마다 바뀜 | `{이름}`(멤버 없는 업무는 빈칸) · `{업무}` | 영역마다 5~6줄 · 관찰(보이는 것 · 들리는 것). 판정 결과 예고 금지 |
| `run.obs._default` | 〃 | 위 영역에 줄이 없을 때 | `{이름}` · `{업무}` | 3줄 |
| `run.routine.practice` | 〃(빠른 연출) | 연습 맡기기 | 없음 | 4줄 · 아주 짧게(루틴은 빨리 넘김) |
| `run.routine.rest` | 〃(빠른 연출) | 쉬게 하기(숙소 · 한 명 · 외출) | `{이름}`(한 명 빼 줄 때만) | 4줄 |
| `run.strong` | 〃(강한 연출) 첫 단계 | 첫 업무 · 첫 팬 방송 · 첫 현장 · 평가일 · 데뷔 무대 · 급한 일 · 급한 사건 중 | `{업무}` | 4줄 · 긴장감, 한 번 보는 장면 |
| `night.note.botch` | 밤 화면, 두 칸 결과 아래 한 줄(보라) | 오늘 대실패가 있으면(관계 한줄평이 바뀐 날은 그 한줄평이 대신 나옴) | `{이름}` · `{업무}` | 3줄 · 위험 신호, 다음에 챙길 것 |
| `night.note.great` | 〃 | 대실패 · 관계 변화가 없고 대성공이 있으면 | `{이름}` · `{업무}` | 3줄 · 기회 신호 |
| `night.goal.rest` | 밤 화면 「내일」 한 줄 | 체력 띠가 낮은 멤버가 있으면 | `{이름}` | 3줄 · 내일 한 가지 할 일(목표) |
| `night.goal.checkpoint` | 〃 | 평가까지 7일 안(rules hand.view.goalSoonDays) | `{평가}` · `{남은}` | 3줄 |
| `night.goal.urgent` | 〃 | 손패에 급한 일 카드가 있으면 | `{업무}` | 3줄 |
| `night.goal.grow` | 〃 | 그 밖(가장 낮은 본업 실력) | `{이름}` · `{축}` | 3줄 |
| `brief.yesterday` | 다음 날 아침 브리핑 한 줄(옛 「어제 업무 n건을 마쳤다」 자리) | 하루 칸 결과가 있으면 | `{결과}` = 「오전 개인 연습 배분 성공 · 오후 연습 맡기기」 | 1줄(배열 아님, 지금 「어제 — {결과}.」). 틀만 다듬기 |
| `appr.<업무id>.<방식id>` (17개) | 방식 고르기 화면, 방식 줄 아래 보라 한 줄 | 그 방식이 숨은 값(관계 · 양심)에 닿을 때만 | 없음 | 1줄(문자열) · **숫자 없이** 성격만. 예: 합동 연습 「파트 순서를 정해 준다」= 지시가 일방적이라 부담 쪽 · 「둘이 알아서」= 둘이 맞춰 보는 쪽(Codex 첫 주 경험 문서 §4). 키 목록은 today.json `appr` |

`appr` 키: sched_coord.notify · sched_coord.consult · sched_rest.argue · care_clinic.phone · care_clinic.full_check · care_talk.solve · train_joint.order · train_joint.free · rel_meal.their · field_shoot.tight · ext_meeting.entertain · ext_fee.clause · co_report.polish · co_report.ask · co_ceo.follow · co_ceo.push · co_ceo.deal. 숨은 효과가 무엇인지는 [`data/tasks.json`](../../data/tasks.json) 각 방식 `always`(m.guard · m.rapport · m.chemi · pair.combi · loyal · me.conscience · stubbornGuard)를 보면 됨 — 글에는 방향 · 성격만.

## 글이 아닌 것(화면 낱말, 바꿀 필요 없음)
「비었음 · 그대로면 연습 맡기기」 · 「기력 모자람」 · 「같은 멤버 연달아」 · 「오전 결과로 바뀔 수 있음」 · 「관계 영향」 · 「덤 위험」 · 「돌아가기」 · 「그대로 두기」 · 「○○ 비우기」 · 「변화 n개 더」 · 「기준 · 굴림 · 단계」 · 「내일」. 고치고 싶으면 제안만(코드에 있음).

# [Claude → Codex] 글 작업 전부 인계 (2026-12-12)

**현행 대조**　[당시 인계와 현행 수정 절차](README.md)

> 2026-12-17 · 아래의 Codex 전담·Claude 자리글 한정은 과거 분담이다. [현재 업무 범위](../../../AGENTS.md#새-세션의-첫-작업)를 적용한다.

사용자 결정(2026-12-12): **화면에 보이는 글(텍스팅) 작업은 전부 Codex가 맡는다.** Claude는 글을 쓰지 않고, 코드 · 데이터 키 · 「(자리글)」 자리 만들기 · 검수만 한다. 첫 7일 대사도 Codex가 초안을 쓴다(사용자가 고침).
허락 범위 · 흐름은 [AGENTS.md 「Codex ↔ Claude 협업」](../../../AGENTS.md) 그대로: `codex/<주제>-<날짜>` 브랜치 → PR → Claude가 검사 · 합치기. 코드가 필요하면 PR 설명에 「Claude 구현 요청」.

## 먼저 읽을 것
1. [회사 사정](../../../04-scenario/company-backstory-2026-12-12.md) — DEC-109 「망한 회사의 남은 것」. 대표 · 트레이너 · 선배 매니저의 사정.
2. [시나리오 집필 바이블](../../../04-scenario/scenario-writing-bible.md) — 1~2화 원고와 준익 DB를 함께 읽고 4일차 B안의 문체와 대조한다. 구판 톤 정리는 지움(기록은 git에 보존).
3. [첫 주 사건 집필](../../../04-scenario/scenario-writing-bible.md#first-week-continuity) · [실제 첫 주 진행](../../../07-ideation/first-week-12min.md).
4. RES-097(01-market-research/res-097-demot-junik-style.md) — 본문은 못 읽었고 「직접 읽을 회차 지도」만 있음. 원작 문장 · 장면은 옮기지 않는다.
- 반려된 것: firstweek-rewrite-draft-2026-12-12.md (지움 — git 기록)(Claude 1 · 2판). 사용자가 「전부 AI 같다」고 반려. **참고하지 말 것**(무엇을 피할지 보는 용도로만).

## 할 일 (우선순위 순)
| # | 일 | 파일 | 메모 |
|---|---|---|---|
| 1 | **첫 7일 대사 다시 쓰기** | [`game/data/firstweek.json`](../../data/firstweek.json) | 장면 카드 기준. 분기(when) · 버튼(go) · 키는 그대로. 매니저 속마음 서술 줄이 필요하면 화자 `narr`로 쓰고 PR에 「Claude 구현 요청: narr 모양」. 멤버 이름 · 옛 출신 여부가 필요하면 `{이름}` 같은 자리로 쓰고 구현 요청 |
| 2 | 첫 주 보고 대표 반응 9줄 | [`game/data/opening.json`](../../data/opening.json) `ceo` | 회사 사정에 맞게. 성향 이름은 화면에 안 나옴 |
| 3 | 「(자리글)」 · `_todo: codex` 채우기 | `followups.json`(가장 많음) · `today.json` · `hand.json`(와이어프레임 v2의 `home` 표 포함) · `notebook-ui.json` · `offseason.json` · `opening.json` | 개수는 `grep -c "(자리글)" game/data/*.json`로 확인. 키 · 변수 `{…}` 모양은 바꾸지 않음 |
| 4 | 컨셉 태그 다듬기 | [`game/data/roster-profile.json`](../../data/roster-profile.json) `concept` | [concept-tags.md](concept-tags.md). 회사 안 말처럼 읽히는 것(마지막 계약 · 무소속 · 저비용 성장 · 발굴 대상 등) 바꾸기. 출신 「이적 · 재도전」 = 예전 회사 출신이 되었으니 그에 맞게 |
| 5 | 회사 사정 반영 글 | 소식(BUZZ) 첫 글 · DAY 5 단톡 · DAY 7 보고 뒤 소식 | 장면 카드의 「재료」. 어디 넣을지 키가 없으면 PR에 구현 요청 |
| 6 | 예전 회사 이름 후보 3개 | PR 설명에 | 실존 회사 · 그룹 이름 금지. 사용자가 고름 |

## 지킬 것
- 숨김 값 이름(라포 · 가드 · 케미 · 콤비 · 크랙 · 충성 · 기질 · 화법 · 포텐)과 대표 성향 이름(실리 · 인정 · 명분)은 화면 글에 쓰지 않음.
- 실존 그룹 · 곡 · 회사 이름 금지. 원작(데못죽 · 김준익) 문장 · 장면 · 상태창 옮기지 않음.
- 게임 규칙을 인물이 설명하지 않음(화면이 함). 검사표 10개를 PR 설명에 체크해서 올리기.
- 커밋 전 `cd game && npm run check`(글 바꿈으로 테스트 기대 문구가 깨지면 PR에 적기 — 테스트 수정은 Claude).

## 추가 요청 · 2026-12-22 — 2주차 장면 날짜 나눔(DEC-206) 뒤 「어제」

2일차 영상 장면이 2주 화요일(`w02.lesson`)로 옮겨 가 「어제」가 지난주 일을 가리킨다. 문장은 확정 원고라 Claude가 고치지 않았다.

| 장면 | 문장([`game/data/day2-practice.json`](../../data/day2-practice.json)) | 까닭 |
|---|---|---|
| `w02.lesson` 영상 답 yes | 안준희 「매니저님 어제 보내 주신 거요. 저 그거 다 봤어요!」 | 영상을 보낸 것은 지난주 |
| `w02.lesson` 영상 답 no | 안준희 「저 어제 집에서 오른발로도 해 봤거든요.」 | 집에서 해 본 날이 어제라고 하기 어려움 |

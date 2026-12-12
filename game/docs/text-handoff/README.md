# 글 작업 인계 — Codex에게 (DEC-100, 2026-12-12)

> **Codex는 먼저 [codex-brief.md](codex-brief.md)(지시서)를 읽습니다.**

DEC-100(사용자 확정)에 따라 일을 나눕니다.
- **새 글은 모두 Codex가 씁니다.** 대사, 사건 문장, 한 줄 평, 관찰 줄, 결과 문장, 힌트 낱말, 기사, PULSE·BUZZ 글이 모두 들어갑니다.
- **Claude는 코드와 자리만 만듭니다.** 키, 변수, 조건, 효과를 만들고, 자리글을 넣고, 이 문서를 씁니다.
- Codex는 코드를 고치지 않습니다. `game/data/*.json`의 글 값만 바꿉니다.
- 키나 구조가 더 필요하면 「구조 요청」 칸에 적어 Claude에게 넘깁니다.

## 1. 어디를 쓰나
- 자리글은 `"_todo": "codex"`가 붙은 항목에 있습니다. 글은 `(자리글) …`로 시작합니다.
- 찾는 법: `cd game && grep -rn '_todo' data/ | less`, `grep -rn '(자리글)' data/`
- 영역마다 인계 문서가 있습니다. 문서마다 키, 보이는 곳, 필요한 개수, 길이·말투, 쓸 수 있는 변수가 적혀 있습니다.

| 문서 | 영역 | 상태 |
|---|---|---|
| [dec-099-hints.md](dec-099-hints.md) | 선택지 아래 효과 한 줄(매니저의 짐작 말투) | **준비됨** — `data/hints.json` 조각 다시 쓰기 |
| [p0-1-selection.md](p0-1-selection.md) | 데뷔조 셀렉 · 팀 소개 카드 · 첫 상호작용 안내 · 첫 주 장면 줄 · 첫 주 보고 낱말 | 자리 있음(Codex 차례) |
| [p0-2-4-today.md](p0-2-4-today.md) | 아침 목표 · 위험 줄 · 진행 중 관찰 줄 · 밤 요약 · 내일 목표 | 만드는 중 |
| [p0-3-followups.md](p0-3-followups.md) | 업무 결과 → 사내 보고 · 멤버 톡 · 다음 날 대응 카드 | 만드는 중 |
| [w05-w06-notebook-me.md](w05-w06-notebook-me.md) | 수첩 [멤버][관계][기록] · 나 [현황][회사][설정] 안내 글 | 자리 있음(Codex 차례) |

## 2. 이미 있는 글 (다듬기 대상, 급하지 않음)
지금 게임 글은 Claude가 가안으로 쓴 것입니다. P0 자리글을 먼저 채운 뒤, 원하면 아래를 다듬어도 됩니다. 키 · 변수 · 효과 값은 그대로 둡니다.

| 파일 | 내용 |
|---|---|
| `data/chat.json` | LINK 톡 틀 · 사연 · 단톡 · 통화 · 먼저 보내기 답 |
| `data/incidents.json` | 사건 제목 · 선택지 · 답 · 결과 줄 |
| `data/oneliners.json` | 수첩 관계 한 줄 평 |
| `data/feed.json` | PULSE · BUZZ · 기사 |
| `data/offseason.json` · `hand.json` · `tasks.json` | 공백기 카드 · 업무 카드 · 업무 결과 |
| `data/opening.json` · `naming.json` · `bonds.json` | 프롤로그 · 이름 짓기 · 프로필 놀이 |
| `data/activity.json` · `concepts.json` · `life.json` · `alumni.json` | 활동기 · 콘셉트 회의 · 탈퇴/기사/연례 · 떠난 멤버 근황 |
| `data/notebook.json` · `idol-types.json` | 월말 노트북 · 아이돌 유형 |
| `data/notebook-ui.json` | 수첩 · 나 화면 안내 글(위 표의 w05-w06 문서) |

## 3. 지킬 것
- 실존 그룹 · 사람 · 회사 · 곡 · 방송 이름을 쓰지 않습니다. 다른 작품의 이름 · 장면 · 대사도 옮기지 않습니다(구조만 참고).
- 숨김 값 이름을 화면 글에 쓰지 않습니다. 라포, 가드, 케미, 콤비, 크랙, 충성, 기질, 화법, 포텐, 실력 숫자가 해당합니다.
- 숫자는 꼭 필요한 곳(날짜 · 돈)이 아니면 쓰지 않습니다.
- 쉬운 한국어, 짧은 문장으로 씁니다. 멤버 대사는 그 멤버의 화법 묶음 키를 따릅니다(문서마다 변수 표 참고).
- `{이름}`, `{그룹}`, `{회사}` 같은 변수는 문서에 적힌 것만 씁니다. 중괄호를 지우거나 바꾸지 않습니다.
- 다 쓴 항목은 `"_todo": "codex"`를 지웁니다. 아직 못 쓴 것은 그대로 둡니다.

## 4. 끝낸 뒤 검사
```bash
cd game && npm install && npm run check   # 글 전체 검사 tests/text-sweep.test.ts 포함
```
- 실패하면 메시지에 나온 키를 고칩니다.
- 브랜치는 `codex/text-…` 이름으로 만들고, main에 직접 올리지 않습니다. Claude가 합칩니다.

## 5. 구조 요청 (Codex → Claude)
- (비어 있음)

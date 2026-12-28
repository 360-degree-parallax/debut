# Codex 인계 — 남은 결정 · 할 일 (2026-12-12)

**현행 대조**　[도트 전신 폐지 DEC-224](../../../06-decisions/decision-log.md) · [당시 인계와 현행 수정 절차](README.md)

작성 Claude. 사용자 지시: 「지금 결정 남아있는 내용 올려서 코덱스 이관」. **이 문서의 일은 이제 Codex 담당.** Claude는 BX · 타이포 개선으로 옮김.
규칙: [AGENTS.md](../../../AGENTS.md) 「Codex ↔ Claude 협업」(맡은 범위 적기 · 겹침 막기 · `npm run check`) · 기획 판단은 **사용자**가 함. Codex는 안을 내고, 사용자가 고른 것을 문서에 적음.

## 결정 기록 방법
- 사용자가 고르면 해당 문서 칸의 라벨을 `[안]` → `[확정 2026-12-xx 사용자]`로 바꿈.
- DEC 번호는 Claude가 발급(다음 번호 DEC-112). Codex는 PR 설명에 「DEC 발급 요청: 무엇 · 어느 문서」로 적고, Claude가 합칠 때 `06-decisions/decision-log.md`에 번호를 붙임.
- 실존 회사 · 그룹 · 방송 · 인물 이름과 다른 작품(김준익 · 데못죽 등) 이름 · 은어 금지. 미성년 멤버가 끼는 성적 맥락 금지.

---

## A. 세계관 빈칸 9개 (기획 결정 — 사용자에게 물을 것)
원본: [세계관 통합 초안 v1](../../../04-scenario/world-bible-draft-2026-12-12.md) §12 · [바깥 인물](../../../04-scenario/world-outsiders-2026-12-12.md) §9 · §10. 추천은 Claude 안(사용자 검토 전).

| # | 정할 것 | Claude 추천 | 다른 안 | 순서 |
|---|---|---|---|---|
| 1 | 대표가 마지막 데뷔조 명단을 짠 이유 | 투자 조건 — 투자사가 화제성 멤버로 바꾸라 했고 대표가 따름(심사역과 이어짐) | 대표 욕심 · 선배 매니저 감싸기 | **먼저** (3 · 4와 맞물림) |
| 2 | 예전 회사 이름 | 중견 느낌 영어 한 단어(예: HALO · 모먼트 · 브릿지 엔터) | — | 먼저 |
| 3 | 후불 연습비 | 업계엔 있음, 우리 회사는 안 함(돈 모자랄 때 유혹) | 빼기 · 우리도 함 | 먼저 |
| 4 | 바깥 인물: 이름 6 · 성별 · 정리꾼 정체 · 동네 대관사 결말 · 시즌 1 인원 | 이름 §10 추천대로 · 3 대 3 · 정리꾼 = 예전 회사 홍보팀 출신 · 결말 판마다 다름 · 시즌 1은 4명(기자 · PD · 정리꾼 · 동네 대표), 본부장 · 심사역은 이름만 | — | 그다음 |
| 5 | 선배 매니저 이름 | 후보부터 지어 보이기 | — | 그다음 |
| 6 | 남은 은어 5(잔반 · 반타빨 · 콘텐츠값 · 상시 무대 · 내년에도) | 「내년에도」 「콘텐츠값」 남김 · 「잔반」은 나쁜 인물 입에서만(톤 규칙) | — | 나중 |
| 7 | PULSE · LINK · BUZZ 운영사 · 투자사 이름 | 떡밥 안 쓰면 비워 둠 | — | 나중 |
| 8 | 연재 제목 「불 꺼진 연습실」 | 확정 여부만 | — | 나중 |
| 9 | 연표 — 데뷔 계약 7년 → 5년 줄 | 설정으로 유지(현실 7년, RES-049 B) | — | 나중 |
| + | 이름 후보 실존 인물 겹침 확인 | 공개 검색만 · 결과는 문서에 | — | 이름 확정 전 |

정해지면:
1. world-bible-draft 라벨 고치기
2. [world-baseline](../../../04-scenario/world-baseline.md)을 bible 기준으로 바꾸기
3. **세계관 사전**(고유명사 · 은어 · 숫자 한곳, `04-scenario/world-glossary.md`) 만들기
4. [world-plan](../../../04-scenario/world-plan-2026-12-12.md) 순서 4 ✓

## B. 첫 7일 튜토리얼 다시 짜기 (세계관 뒤)
- [첫 주 사건 집필](../../../04-scenario/scenario-writing-bible.md#first-week-continuity) · [고정 4인](fixed-quartet.md).
- DAY 1 Claude 초안 (지움 — git 기록)은 **사용자가 반려함**(「전혀 다르다」 — 너무 건조 · 절제). 원고 쪽 방향: 속말이 많은 수다스러운 서술, 바깥 시선 먼저, 멤버 시점은 늦게, 밀도 들쭉날쭉. 비공개 참고 DB는 `junik-ref` 저장소(공개 저장소로 옮기지 말 것, 문장 그대로 쓰지 말 것).
- 글은 Codex([전체 글 인계](codex-all-text-2026-12-12.md)). 「글은 오퍼스로」라는 사용자 말이 있었음 — 누가 쓸지 사용자에게 먼저 확인.

## C. 코드 할 일 (이제 Codex가 해도 됨 — 맡은 범위 적고 시작)
1. 첫 주의 인물 조건은 현재 배정·확정 대사와 대조한다. 이전 후보 선발 분기를 신규 저장에 연결하지 않는다.
2. 닫힌 PR #4의 「Claude 구현 요청」 3개(개인 연습 실패 「막힌 구간 다시 보기」 · 밤 요약 줄 · 관계 장면 · 대타 제안 연결). 원문은 PR #4 설명.
3. [화법 · 기질 표](voice-five-cells-2026-12-12.md) 채우기(글 — 원래 Codex 몫, 환경이 없어 멈춰 있었음).

## D. 사용자가 할 일 (참고)
- GitHub에서 `codex/junik-manuscript-2026-12-12` 브랜치 지우기.
- Codex 클라우드 환경 만들기(있으면 `@codex` 호출 가능).

## Claude가 계속 하는 것
- BX · 타이포 개선(작업 파일은 [claims.md](../claims.md)에 적음 — 그 파일은 건드리지 말 것).
- Codex PR 코드 검수 · 합치기 · main 올리기 · DEC · RES 번호.

## E. 그림 요청 — 활동별 전신 모션 (DEC-115 ③, 2026-12-12 추가)
- 지금 전신은 서 있는 모션(`fullbody/Txx-idle.webp`, 5프레임) 하나뿐. 진행 중 장면에서 활동별로 움직이게 하려면 24명 × 3종이 필요함.
- 파일: `public/roster/pixel/fullbody/Txx-practice.webp`(춤 연습) · `Txx-stage.webp`(무대 · 노래) · `Txx-rest.webp`(쉬기 · 앉음). 64×64, 기존 idle과 같은 발 위치 · 같은 팔레트, 4~8프레임 반복.
- 파일이 없으면 코드는 idle로 대신 보여 줌(자동). 일부 멤버만 먼저 넣어도 됨.
- 신문 기사 줄 태그([`data/hand.json`](../../data/hand.json) home.paperTag)는 아직 「(자리글)」 — 글 부탁.

## F. 대화 화면 그림 — 비주얼 노벨 (2026-12-12, 코드 완료)
대화 화면(첫 7일 · 첫 출근 · 사건 창 · 탈퇴 대화 · 평가)은 **화면 가득 세로 배경 + 가운데 큰 인물 상반신(화면 높이의 약 58%) + 아래 둥근 글 상자(1~2줄)** 입니다. 위 왼쪽 장 이름표(DAY n 등), 위 오른쪽 ☰ 메뉴(로그 · 자동), 글 상자 오른쪽 위 「…」 로그, 아래 왼쪽 SKIP.

**그림 목록의 원본은 [`game/data/dialogue-art.json`](../../data/dialogue-art.json)(Codex 인덱스) 하나.** 새 배경 · 표정을 넣으면 이 파일에 적으면 됨(코드 변경 없음). 장면 → 어느 장소 배경을 쓸지는 [`game/data/vn-art.json`](../../data/vn-art.json)의 `scenes`(가안, 바꿔도 됨).
- 배경: `dialogue-art.json` backgrounds[장소].asset (540×960 세로 WebP, 꽉 채움 · 가운데 기준). 지금 연결: 첫 출근 · 그룹 이름 · 평가 = `ceo-office`, 첫 인사 · DAY 2~3 = `practice-room`, 탈퇴 대화 = `dorm-rooftop`, 복면 예능 = `backstage`. `recording-booth`는 아직 연결 장면 없음. 배경이 없는 장면(DAY 4~5 등)은 지금처럼 가로 장면 그림.
- 상반신: `dialogue-art.json` standing[누구].expressions[기분] (256×256 투명 PNG, 정수배로 키움, 390px 폭에선 ×2). 기분이 없거나 파일이 없으면 그 사람 `default`, 그것도 없으면 큰 도트 전신. 말하는 사람 한 명만 보이고, 매니저(나) · 해설 줄은 마지막 상반신을 그대로 둠. 별칭: `base`→neutral · `serious`→stern · `upset`→pensive(그 사람에게 없는 기분일 때).
- 통그림(큰 장면 하나가 배경 + 인물을 대신): `public/vn/cg/<이름>.webp`(또는 .png). 이름 = 장면 키의 `/`를 `-`로. 후보: `intro-door` · `intro-greet` · `intro-name` · `intro-named` · `scene-day1-intake` · `scene-day7-report` · `eval-pass` · `eval-fail` · `exit-talk` · `exit-money` · `exit-done`. 데뷔 장면은 코드에 아직 없음. 파일을 넣으면 자동으로 우선 사용.
- 장면 키: `scene/day1-intake · day2-schedule · day3-approach · day4-link · day5-social · day6-casting · day7-report`, `intro/door · greet · name · named`, `eval/pass · fail`, `exit/talk · money · done`, `annual/sportsInvite · sportsResult · maskedOffer · maskedLeak`. 사건 창은 장소 없음(대체 그림).
- 줄마다 다른 표정: 글 데이터에 `mood` 칸이 아직 없음(`VnLine.mood` 자리만). 필요하면 칸 이름을 정해 알려 주기 — 쓰기 전엔 모두 default.

### F-1. 요청 순서 (사용자 확정 2026-12-12)
1. 1차(완료): 대표 · 고정 4인(T01 · T02 · T03 · T20) 상반신 + 세로 배경 5장.
2. 2차: 큰 장면 통그림 — 첫 출근 · 그룹 이름 · 월말 평가 · 데뷔 무대 · 탈퇴 대화.
3. 나머지 사람(트레이너 · 선배 · 다른 멤버) 상반신은 그 뒤. 인덱스에 없는 사람은 배경 위에 큰 도트 전신으로 대신 나옴.

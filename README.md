# DEBUT — 프로젝트 기획 지식베이스

> **지금 단계 (2026-12-13): 매니저 게임 시험판 개발 중.** 플레이어는 고정 4인 그룹의 매니저. DAY 1부터 **한 주 단위 주간표**(도트 맵 · 주간 목표 · 끼어드는 연락)로 굴러가는 쪽으로 옮기는 중(DEC-133). 기준: [시나리오 v2 — 매니저판](04-scenario/scenario-baseline-v2-manager.md) · [결정 기록](06-decisions/decision-log.md)(DEC-001~133) · [방향 정리](07-ideation/direction-and-next-2026-12-13.md).

여성향 2.5D 세미리얼 K-POP 오리지널 IP를 숏폼 웹드라마로 발견하고, AI 플레이드라마와 육성 시뮬레이션으로 경험하는 프로젝트. 1인 운영 · 독립 웹게임으로 바로 검증.

## 게임 시험판
**▶ [지금 플레이](https://360-degree-parallax.github.io/debut/play/)** — 값은 모두 가안. 주소 끝에 `#dev`를 붙이면 개발자 도구. 코드 [`game/`](game/README.md) · 기술 사양 [`game/docs/tech-spec.md`](game/docs/tech-spec.md). 플레이 파일 `play/`는 `cd game && npm run build-play`로 다시 만듦.

## 폴더 지도
| 폴더 | 무엇 |
|---|---|
| [`00-overview/`](00-overview/project-vision.md) | 프로젝트 정의 · 3C · 시장조사 통합본 · 전략 리뷰 |
| `01-market-research/` | 시장조사 원문(RES별 문서 · 원자료 CSV) |
| `02-product/` · `03-gtm/` | 제품 3C · BM 가격 · 마케팅 |
| [`04-scenario/`](04-scenario/README.md) | 매니저판 시나리오 · 세계관 · 첫 팀 캐릭터 · 첫 주 장면. 옛 서바이벌(블룸)판은 `bloom-archive/` |
| `05-validation/` | 검증: [RES 번호 장부](05-validation/res-ledger.md) · [조사 품질 기준](05-validation/research-quality-standard.md) · 실험 · 매출 모델 · [플레이 시험 질문지](05-validation/playtest-1-questionnaire-2026-12-13.md) |
| `06-decisions/` | [결정 기록(DEC)](06-decisions/decision-log.md) · 일정표 |
| [`07-ideation/`](07-ideation/README.md) | 기획안(결정 전후): 방향 정리 · 주간표 전환 · 목표 미리 알기 · 돈 쓸 곳 · 대화 화면 · 1년 밸런스 시뮬 |
| [`08-spec/`](08-spec/README.md) | 게임 사양. `systems/` = 시스템 설계서(하루 루프 · 관계 · 활동 · 회사 등 con-05-*) |
| [`09-handoff/`](09-handoff/README.md) | 아직 열린 Codex ↔ Claude 인계 · 지시서(끝나면 지움) |
| [`game/`](game/README.md) | 게임 코드 · 데이터 · 그림. 문서는 [`game/docs/`](game/docs/README.md)(사양 · 에셋 지시서 · 화면 기획 · 화면 글 인계) |
| `research-db/` | 시장조사 DB(생성 파일) |
| `play/` | 공개 플레이 빌드(생성 파일) |

## 먼저 볼 문서
1. [방향 정리와 다음 기획](07-ideation/direction-and-next-2026-12-13.md) — 지금 방향 8원칙 · 다음 후보
2. [주간표를 게임 전체로(A1 · A2)](07-ideation/weekly-everywhere-plan-2026-12-13.md) · [주간 운영(Codex)](game/docs/plans/studio.md)
3. [첫 출근 → 데뷔 무대 흐름](07-ideation/flow-to-debut-2026-12-12.md)
4. [시나리오 v2 — 매니저판](04-scenario/scenario-baseline-v2-manager.md) · [세계관 · 고유명사](04-scenario/world-baseline.md) · [첫 팀 캐릭터](04-scenario/first-team-character-bible.md)
5. [돈 · 인지도 쓰임](07-ideation/money-recognition-uses-2026-12-12.md) · [목표 미리 알기](07-ideation/goal-signposting-2026-12-13.md) · [1년 밸런스 시뮬](07-ideation/year-balance-sim-2026-12-12.md)
6. [결정 기록](06-decisions/decision-log.md) · [게임 사양](08-spec/README.md)
7. [프로젝트 정의](00-overview/project-vision.md) · [시장조사 통합본](00-overview/research-integrated-2026-12-11.md)

## 시장조사 DB
조사 문서의 숫자와 정성 관찰을 한곳에 모은 DB. 모든 줄에 근거 등급과 출처. 찾기 `python3 research-db/find.py 낱말`, 웹페이지 https://claude.ai/artifact/HNkHjVMu6N1sxjgkyhkTic (원본 `research-db/index.html`), 상태 [research-db/STATUS.md](research-db/STATUS.md). 원본 CSV를 고친 뒤 `python3 research-db/build.py`. RES 목록 · 상태는 [RES 번호 장부](05-validation/res-ledger.md) 하나만 기준(번호는 Claude가 발급).

## 정보 규약
- FACT: 출처 또는 사용자 제공 정보로 확인. 시장 수치는 과거 조사 스냅샷.
- INSIGHT: 자료 해석. 인과관계 입증 아님.
- HYPOTHESIS: 실험 전 가설.
- IDEA: 미채택 기획안.
- DECISION: 사용자 지시로 확정된 방향.
- RESULT: 실제 관측 결과. 현재 없음.
- 근거 수준(숫자): 사실(출처) · 계산 · 가정 · 모름.
- ID: RES / PROD / GTM / SCN / EXP / DEC + 세 자리 번호.
- P0 초기 검증, P1 검증 후 확장, P2 장기 후보. 우선순위 자체는 제안.
- 정규 설정과 AI 개인 플레이 기록은 분리하는 방향을 검토한다.
- 조사와 아이디어를 덮어쓰지 않고 결정 기록에 채택/보류/폐기 사유를 남긴다.

## 지난 기준 (참고)
- 2026-12-11 통합 기준본(전면 수정 전 스냅샷): [current-baseline](00-overview/current-baseline-2026-12-11.md)
- 옛 서바이벌판(PROJECT : BLOOM, DEC-076으로 이벤트용 보류): [04-scenario/bloom-archive/](04-scenario/bloom-archive/README.md)
- 2026-12-11 BM 안(블룸 기준, 회차/시즌 패스 · LINK 대화권 V5): [bloom-bm-pricing](02-product/bloom-bm-pricing.md) — 매니저판 BM은 [초안](07-ideation/bm-manager-draft-2026-12-13.md)(결정 전)
- 전략 재평가 · 리뷰: [strategy-update](00-overview/strategy-update-2026-12-10.md) · [review](00-overview/review-2026-12-10.md) · [매출 모델](05-validation/revenue-model.md)

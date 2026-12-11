# DEBUT — 프로젝트 기획 지식베이스

> **지금 단계: 기본 시나리오·콘셉트 및 세계관 핵심 명칭 확정(2026-12-11).** [시나리오 기준안](04-scenario/scenario-baseline.md)과 [결정 기록](06-decisions/decision-log.md)이 최신 기준. 세부 제품 기획·퍼널·일정·매출 모델은 초안(DEC-018).

2026-12-10 · v0.4 · 1인 운영 · 여성향 · 2.5D 세미리얼 · 독립 웹게임으로 바로 검증 · 앱 출시는 최종 목표 후보

여성향 2.5D 세미리얼 K-POP 오리지널 IP를 숏폼 웹드라마로 발견하고, AI 플레이드라마와 육성 시뮬레이션으로 경험하는 프로젝트.

## 시장조사 DB
조사 문서의 숫자와 정성 관찰을 한곳에 모은 DB입니다. 모든 줄에 근거 등급과 출처가 붙어 있습니다. 찾기는 `python3 research-db/find.py 낱말`, 웹페이지는 https://claude.ai/artifact/HNkHjVMu6N1sxjgkyhkTic (원본 `research-db/index.html`), 상태는 [research-db/STATUS.md](research-db/STATUS.md)에서 봅니다. 원본 CSV를 고친 뒤 `python3 research-db/build.py`로 다시 만듭니다.

## 읽는 순서
1. [프로젝트 정의](00-overview/project-vision.md) / [통합 3C](00-overview/3c-summary.md) / [기획 리뷰 2026-12-10](00-overview/review-2026-12-10.md)
2. [시장 조사](01-market-research/market-landscape.md) / [아이돌 웹소설](01-market-research/idol-webnovels.md) / [출처](01-market-research/sources.md)
3. [제품 3C](02-product/3c-analysis.md) / [제품 아이디어](02-product/product-ideas.md)
4. [GTM 3C](03-gtm/3c-analysis.md) / [마케팅 아이디어](03-gtm/marketing-ideas.md)
5. [확정 시나리오 기준안](04-scenario/scenario-baseline.md) / [세계관·고유명사](04-scenario/world-baseline.md) / [시나리오 3C](04-scenario/3c-analysis.md)
6. [검증 백로그](05-validation/hypothesis-backlog.md) / [실험 설계](05-validation/experiment-design.md) / [매출 모델](05-validation/revenue-model.md)
7. [결정 기록](06-decisions/decision-log.md) / [1인 PM 일정표](06-decisions/roadmap.md)

## 시장조사 목록 (RES)
**어떤 RES가 중요한지·어디에 쓰는지는 [RES 전체 분석](00-overview/res-analysis-2026-12-10.md)**. 번호 발급·상태는 [RES 번호 장부](05-validation/res-ledger.md), 조사 방법은 [공통 품질 기준](05-validation/research-quality-standard.md)이 기준.
완료한 조사. 번호가 없는 옛 문서(market-landscape · idol-webnovels)는 RES-001~010을 담음. 계획만 있는 번호는 [조사 계획](05-validation/research-plan-2026-12-10.md).
| ID | 주제 | 문서 | 쓴 곳 |
|---|---|---|---|
| RES-011 | 실사형 AI·가상 아이돌 팬 반응 | [res-011](01-market-research/res-011-ai-idol-reception.md) | Claude, 원문 대조 |
| RES-012 | 활자돌·웹툰 팬의 실사화 수용 | [res-012](01-market-research/res-012-webnovel-live-action.md) | Claude, 원문 대조 |
| RES-013 | 팬 채널과 반응 형식 | [res-013](01-market-research/res-013-fan-channels.md) | Claude, 원문 대조 |
| RES-014 | 사전 등록·초기 전환 벤치마크 | [res-014](01-market-research/res-014-preregistration-benchmarks.md) | Claude, 원문 대조 |
| RES-015 | 법·약관 점검(법률 자문 아님) | [res-015](01-market-research/res-015-legal-terms.md) | Claude, 원문 대조 |
| RES-016 | 경쟁: 유월 | [res-016](01-market-research/res-016-yuwol.md) | Claude |
| RES-017 | 해외 실사형 AI 채팅(여성 대상) | [res-017](01-market-research/res-017-global-realistic-ai-chat.md) | Claude, 원문 대조 |
| RES-018 | 경쟁: 러브앤딥스페이스 | [res-018](01-market-research/res-018-love-and-deepspace.md) | Claude, 원문 대조 |
| RES-019 | 경쟁: 포니(Phonie) | [res-019](01-market-research/res-019-phonie.md) | Claude |
| RES-020 | 반실사 미형 인스타 계정 IP·웹드라마 | [res-020](01-market-research/res-020-semi-real-insta-ip.md) | Claude |
| RES-021 | 2.5D 캐릭터 IP·AI 숏드라마(밍아이코어·CLIFF·muuo:23) | [res-021](01-market-research/res-021-2p5d-character-ip.md) | Codex |
| RES-025 | 댓글 애착·유료화·웹 육성 경쟁작 | [res-025](01-market-research/res-025-fan-attachment-followup.md) | Codex |
| RES-027 | CLIFF 무료·유료 회차 구조 | [res-027](01-market-research/res-027-cliff-paywall-benchmarks.md) | Codex |
| RES-022 | 육성×연애×군상극 구조 비교 | [res-022](01-market-research/res-022-structure-comparison.md) | Claude |
| RES-024 | 프롤로그(첫 화) 성과별 비교 | [res-024](01-market-research/res-024-prologue-benchmarks.md) | Claude |
| RES-029 | 공식 서사 vs 개인 분기 | [res-029](01-market-research/res-029-canon-vs-personal.md) | Claude |
| RES-030 | 4개 시장 크기 | [res-030](01-market-research/res-030-market-size-4-markets.md) | Claude |
| RES-031 | 실패·중단한 여성향 IP·서비스 | [res-031](01-market-research/res-031-failed-ip.md) | Claude |
| RES-043 | 4개 시장 소재 수용성 | [res-043](01-market-research/res-043-cross-market-acceptance.md) | Claude |
| RES-044 | 4개 시장 채널·광고비 | [res-044](01-market-research/res-044-channels-ad-costs.md) | Claude |
| RES-045 | 4개 시장 결제·법·현지화 | [res-045](01-market-research/res-045-payments-law-localization.md) | Claude |
| RES-032 | 여성향 결제 동기(리뷰 500건) | [res-032](01-market-research/res-032-willingness-to-pay.md) | Claude |
| RES-033 | 소비층 교집합(탐색) | [res-033](01-market-research/res-033-audience-overlap.md) | Codex |
| RES-034 | 숏폼→유료 외부 서비스 전환 | [res-034](01-market-research/res-034-shortform-conversion.md) | Codex |
| RES-036 | IP 콘텐츠 수명·장기 운영 | [res-036](01-market-research/res-036-ip-lifecycle.md) | Codex |
| RES-035 | 캐릭터 흥행 요인(탐색) | [res-035](01-market-research/res-035-character-hit-factors.md) | Codex |
| RES-037 | 세션 경쟁(탐색) | [res-037](01-market-research/res-037-session-competition.md) | Codex |
| RES-038 | 해외 여성향 시장(탐색) | [res-038](01-market-research/res-038-overseas-market.md) | Codex |
| RES-039 | 프론티아 공개 인기 랭킹 105개 | [frontia-ranking](01-market-research/frontia-ranking-2026-12-10.md) | Codex |
| RES-040 | 프론티아 프롤로그·본편 7개 | [frontia-prologue](01-market-research/frontia-prologue-benchmarks.md) | Codex |
| RES-041 | 프론티아 리뷰·3C 인사이트 | [frontia-review](01-market-research/frontia-review-insights.md) | Codex |
| RES-042 | 프론티아 상위작 여성향 여부(글로벌판) | [res-042](01-market-research/res-042-frontia-female-orientation.md) | Claude |

- 번호 정리(2026-12-10, 2차): Codex 지시서 [RES-031~038](05-validation/research-handoff-res-031-038.md)이 main에 먼저 올라가 그 번호를 그대로 씀. 프론티아 문서 3개는 RES-039~041, 프론티아 상위작 여성향 분석은 RES-042로 옮김. Codex 계획의 옛 RES-019·020(여성향 세그먼트·플레이어 역할)은 지시서 RES-033에 합침. Codex 가설 EXP-009~011은 EXP-012~014.
- 지시서 RES-031~038: 전 항목 미실행(2026-12-10). 통합 DB 목표 수치는 장기 상한이며 아직 착수 안 함.
- 프론티아는 MVP 플랫폼이 아니라 경쟁 참고(DEC-007 폐기). 활동 수치는 매출이 아님.
- 전략 재평가: [strategy-update](00-overview/strategy-update-2026-12-10.md) · 리뷰: [review](00-overview/review-2026-12-10.md) · [매출 모델](05-validation/revenue-model.md)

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

## 2026-12-11 최신 BM 확정안
- [PROJECT : BLOOM — 회차/시즌 패스 및 LINK 대화권 V5](02-product/bloom-bm-pricing.md): 본편 현금 결제, 대화권 장수 차감, 4종 충전팩, 블룸 패스. 이전 가격안과 충돌 시 이 문서 우선.

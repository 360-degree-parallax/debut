# DEBUT — 프로젝트 기획 지식베이스

> **지금 단계: 기본 시나리오·콘셉트 및 세계관 핵심 명칭 확정(2026-12-11).** [시나리오 v2 — 매니저판](04-scenario/scenario-baseline-v2-manager.md)(DEC-076, 옛 서바이벌판은 이벤트용 보류)과 [결정 기록](06-decisions/decision-log.md)이 최신 기준. 세부 제품 기획·퍼널·일정·매출 모델은 초안(DEC-018).

2026-12-10 · v0.4 · 1인 운영 · 여성향 · 2.5D 세미리얼 · 독립 웹게임으로 바로 검증 · 앱 출시는 최종 목표 후보

여성향 2.5D 세미리얼 K-POP 오리지널 IP를 숏폼 웹드라마로 발견하고, AI 플레이드라마와 육성 시뮬레이션으로 경험하는 프로젝트.

## 게임 시험판 플레이
**▶ [지금 플레이](https://360-degree-parallax.github.io/debut/play/)** — 매니저 텍스트 게임 시험판(v0.2, 값은 모두 가안). 주소 끝에 `#dev`를 붙이면 개발자 도구. 코드는 [`game/`](game/README.md), 플레이 파일은 `play/`(`cd game && npm run build-play`로 다시 만듦).

## 시장조사 DB
조사 문서의 숫자와 정성 관찰을 한곳에 모은 DB입니다. 모든 줄에 근거 등급과 출처가 붙어 있습니다. 찾기는 `python3 research-db/find.py 낱말`, 웹페이지는 https://claude.ai/artifact/HNkHjVMu6N1sxjgkyhkTic (원본 `research-db/index.html`), 상태는 [research-db/STATUS.md](research-db/STATUS.md)에서 봅니다. 원본 CSV를 고친 뒤 `python3 research-db/build.py`로 다시 만듭니다.

## 읽는 순서
1. [프로젝트 정의](00-overview/project-vision.md) / [통합 3C](00-overview/3c-summary.md) / [기획 리뷰 2026-12-10](00-overview/review-2026-12-10.md)
2. **[시장조사 통합본](00-overview/research-integrated-2026-12-11.md)** — RES-001~078 한 줄 결론 / [시장 조사](01-market-research/market-landscape.md) / [아이돌 웹소설](01-market-research/idol-webnovels.md) / [출처](01-market-research/sources.md)
3. [제품 3C](02-product/3c-analysis.md) / [제품 아이디어](02-product/product-ideas.md)
4. [GTM 3C](03-gtm/3c-analysis.md) / [마케팅 아이디어](03-gtm/marketing-ideas.md)
5. **[통합 기준본](00-overview/current-baseline-2026-12-11.md)** — 전면 수정 전 스냅샷 / [시나리오 문서 지도](04-scenario/README.md) — 확정 · 가안 · 옛 버전 구분 / [시나리오 v2 — 매니저판](04-scenario/scenario-baseline-v2-manager.md) / [옛 시나리오(이벤트용 보류)](04-scenario/bloom-archive/scenario-baseline.md) / [세계관·고유명사](04-scenario/world-baseline.md)
6. [검증 백로그](05-validation/hypothesis-backlog.md) / [실험 설계](05-validation/experiment-design.md) / [매출 모델](05-validation/revenue-model.md)
7. [결정 기록](06-decisions/decision-log.md) / [1인 PM 일정표](06-decisions/roadmap.md)

## 시장조사 목록 (RES)
**전체 목록 · 상태 · 문서 링크는 [RES 번호 장부](05-validation/res-ledger.md) 하나만 기준**으로 둔다(RES-001~078, 다음 RES-079). 어떤 RES가 중요한지는 [시장조사 통합본](00-overview/research-integrated-2026-12-11.md), 조사 방법은 [공통 품질 기준](05-validation/research-quality-standard.md). 숫자 찾기는 시장조사 DB(`python3 research-db/find.py`).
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

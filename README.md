# DEBUT!

네 명의 첫 팀을 데뷔시키는 아이돌 매니지먼트 게임입니다. 한 주의 연습 일정을 짜고, 멤버에게 온 LINK에 답하고, PULSE에 올라온 반응을 살피며 다음 일정을 결정합니다.

**[시험판 플레이](https://360-degree-parallax.github.io/debut/play/)** · [게임 개발 안내](game/README.md) · [분야별 바이블](00-bible/README.md) · [원문으로 확인한 사례](02-reference/source-review.md) · [결정 기록](06-decisions/decision-log.md)

## 어디서 시작할까요?

| 하고 싶은 일 | 출발점 |
|---|---|
| 게임의 흐름 이해하기 | [첫 출근부터 데뷔까지](07-ideation/flow-to-debut-2026-12-12.md) · [주간 운영](game/docs/plans/studio.md) |
| 장면 쓰기·캐릭터 그리기 | [분야별 바이블](00-bible/README.md) · [원문으로 확인한 사례](02-reference/source-review.md)에서 작업에 맞는 기준을 고른 뒤 [시나리오 지도](04-scenario/README.md)에서 장면을 찾습니다. |
| 기능 설계·구현하기 | [시스템 설계](08-spec/README.md) · [기술 사양](game/docs/tech-spec.md) · [작업 중인 파일](game/docs/claims.md) |
| 제안과 확정 사항 구분하기 | [기획안](07-ideation/README.md)의 채택 여부를 [결정 기록](06-decisions/decision-log.md)에서 확인합니다. |

## 로컬 실행과 검사

Node.js 22와 npm을 사용합니다. 저장소 루트에서 실행하세요.

```sh
cd game
npm ci
npm run dev
```

개발 서버가 출력한 주소를 엽니다. 개발자 도구는 주소 끝에 `#dev`를 붙여 엽니다. 같은 폴더에서 `npm run check`로 타입·테스트·설정을 검사하고 `npm run build`로 빌드를 확인합니다.

## 배포

[Pages 워크플로](.github/workflows/pages.yml)가 main 변경 시 `npm run build-play`로 `play/`를 만듭니다. 빌드 결과는 커밋하지 않습니다. 현재 사이트는 저장소 루트에서 생성되므로 기획 문서와 원본 데이터도 공개될 수 있습니다. 비공개 자료는 올리지 마세요.

## 폴더 지도
| 폴더 | 무엇 |
|---|---|
| [`00-overview/`](00-overview/project-vision.md) | 프로젝트 정의 · 3C · 시장조사 통합본 · 전략 리뷰 |
| `01-market-research/` | 시장조사 원문(RES별 문서 · 원자료 CSV) |
| `02-product/` · `03-gtm/` | 제품 3C · BM 가격 · 마케팅 |
| [04-scenario](04-scenario/README.md) | 매니저 본편의 세계관·캐릭터·첫 주 장면과 추후 출시할 [프로젝트 블룸](04-scenario/bloom-archive/side-content.md) |
| `05-validation/` | 검증: [RES 번호 장부](05-validation/res-ledger.md) · [조사 품질 기준](05-validation/research-quality-standard.md) · 실험 · 매출 모델 · [플레이 시험 질문지](05-validation/playtest-1-questionnaire-2026-12-13.md) |
| `06-decisions/` | [결정 기록(DEC)](06-decisions/decision-log.md) · 일정표 |
| [`07-ideation/`](07-ideation/README.md) | 기획안(결정 전후): 방향 정리 · 주간표 전환 · 목표 미리 알기 · 돈 쓸 곳 · 대화 화면 · 1년 밸런스 시뮬 |
| [`08-spec/`](08-spec/README.md) | 게임 사양. `systems/` = 시스템 설계서(하루 루프 · 관계 · 활동 · 회사 등 con-05-*) |
| [`09-handoff/`](09-handoff/README.md) | 아직 열린 Codex ↔ Claude 인계 · 지시서(끝나면 지움) |
| [`game/`](game/README.md) | 게임 코드 · 데이터 · 그림. 문서는 [`game/docs/`](game/docs/README.md)(사양 · 에셋 지시서 · 화면 기획 · 화면 글 인계) |
| `research-db/` | 시장조사 DB(생성 파일) |
| `play/` | 공개 플레이 빌드(생성 파일) |

## 시장조사 DB
조사 문서의 숫자와 정성 관찰을 한곳에 모은 DB. 모든 줄에 근거 등급과 출처. 찾기 `python3 research-db/find.py 낱말`, 웹페이지 https://claude.ai/artifact/HNkHjVMu6N1sxjgkyhkTic (원본 `research-db/index.html`), 상태 [research-db/STATUS.md](research-db/STATUS.md). 원본 CSV를 고친 뒤 `python3 research-db/build.py`. RES 목록 · 상태는 [RES 번호 장부](05-validation/res-ledger.md) 하나만 기준(번호는 Claude가 발급).

## 정보 규약
- FACT: 출처 또는 사용자 제공 정보로 확인. 시장 수치는 과거 조사 스냅샷.
- INSIGHT: 자료 해석. 인과관계 입증 아님.
- HYPOTHESIS: 실험 전 가설.
- IDEA: 미채택 기획안.
- DECISION: 사용자 지시로 확정된 방향.
- RESULT: 실제 관측 결과.
- 근거 수준(숫자): 사실(출처) · 계산 · 가정 · 모름.
- ID: RES / PROD / GTM / SCN / EXP / DEC + 세 자리 번호.
- P0 초기 검증, P1 검증 후 확장, P2 장기 후보. 우선순위 자체는 제안.
- 정규 설정과 AI 개인 플레이 기록은 분리하는 방향을 검토한다.
- 조사와 아이디어를 덮어쓰지 않고 결정 기록에 채택/보류/폐기 사유를 남긴다.

## 후속 콘텐츠와 상품 기획

- [PROJECT : BLOOM](04-scenario/bloom-archive/side-content.md) · 출시 예정인 서바이벌 사이드 기능. 방송·인물·관계·가격 기획 원문을 보존한다.
- [매니저판 BM 검토](07-ideation/bm-management-chat-2026-12-13.md) · [LINK 대화권의 산정 근거(보류, DEC-243)](02-product/bloom-bm-pricing.md) · [실제 지급 설정](game/config/rules.json)

## 지난 기준 (참고)

- 2026-12-11 통합 기준본(전면 수정 전 스냅샷): [current-baseline](00-overview/current-baseline-2026-12-11.md)
- 전략 재평가 · 리뷰: [strategy-update](00-overview/strategy-update-2026-12-10.md) · [review](00-overview/review-2026-12-10.md) · [매출 모델](05-validation/revenue-model.md)

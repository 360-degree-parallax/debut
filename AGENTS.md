# DEBUT 협업 규칙

## RES 번호 관리 — 사용자 확정 (2026-12-10)
- 신규 RES 번호 발급·예약·중복 조정은 Claude 전담. 다른 AI(ChatGPT, Codex 등)는 번호를 자체 발급하거나 다음 번호를 추정하지 않는다.
- 새 조사 주제는 번호 없는 제목/slug, 목적, 범위, 우선순위, 기존 RES 연동을 제안하여 Claude에 인계한다. 필요하면 번호 없는 작업 초안으로 저장한다.
- Claude는 main 및 진행 중인 모든 관련 브랜치의 실제 파일·예약된 계획·작업 중인 번호를 확인한 후 단일 번호 장부([05-validation/res-ledger.md](05-validation/res-ledger.md))에 예약하고 승인 번호를 전달한다. 번호 장부를 최신 상태로 유지한다.
- 다른 AI는 Claude가 지정한 번호로만 결과 파일을 생성한다. 기존 번호 보완은 동일 RES의 후속 문서 또는 기존 문서 업데이트로 처리하며 새 번호를 발급하지 않는다.
- 기존 RES-001~038 등의 번호는 확정/예약/충돌 상태를 Claude가 점검한다. 기존 문서를 임의로 재번호화·삭제하지 않는다. 충돌 발견 시 양쪽 파일을 보존하고 Claude에게 조정 요청한다.
- 다른 AI에게 조사를 맡길 때도 이 규칙을 포함한다. Claude와 직접 통신할 수 없는 환경에서는 사용자에게 전달할 인계 문구/번호 없는 제안서를 제공한다.

## 시장조사 품질 기준
- 모든 시장조사는 [05-validation/research-quality-standard.md](05-validation/research-quality-standard.md)를 따른다(근거 등급 A·B·C·D·U, 숫자 종류, MD 10단, 공통 CSV 헤더, 원문 대조, 체크리스트). Codex 방법론 원문은 01-market-research/codex-research-methodology.md.

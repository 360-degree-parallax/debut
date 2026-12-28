---
name: play-check
description: 일정 편성부터 저장 복원과 1년 진행을 검사한다.
disable-model-invocation: true
---

game에서 `npm test -- tests/week-plan.test.ts tests/save-export.test.ts`를 실행한다. 이어 `YEAR_BAL=1 npm test -- tests/year-balance.print.test.ts --silent=false`를 실행하고 같은 시드에 YEAR_REFILL=1을 추가해 비교한다. 화면 변경은 가로 전용 여섯 크기에서 `npm run check-layout`으로 확인한다.

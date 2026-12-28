---
name: cleanup
description: 미사용 코드와 중복 계산을 안전하게 정리한다.
disable-model-invocation: true
---

game에서 `npm run lint:runtime`을 실행한다. 삭제 전 부작용, 동적 경로, 옛 저장 변환을 확인한다. 동작을 고정하는 테스트를 먼저 추가하고 같은 시드 결과를 비교한다. 공유 자산과 이벤트 원고는 자동 삭제하지 않는다.

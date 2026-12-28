---
name: ship-check
description: 출시 전 점검 결과와 미확인 조건을 구분한다.
disable-model-invocation: true
---

루트에서 `python3 check_docs.py`와 `python3 check_bible.py`, game에서 `npm run lint:runtime`, `npm run check-all`, `npm run build-release`를 실행한다. 출시 정책과 실제 기기 검수는 별도로 근거를 확인한다. 재시도와 실패를 포함해 보고한다. 이 스킬은 업로드·병합·배포를 수행하지 않는다.

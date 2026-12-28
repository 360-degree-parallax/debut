---
name: bible-check
description: 바이블과 실행 설정의 차이를 찾는다.
disable-model-invocation: true
---

루트에서 `python3 check_bible.py`와 `python3 check_docs.py`를 실행한다. 불일치는 해당 DEC와 설정 출처부터 확인한다. 승인된 값이 바뀐 경우에만 `python3 check_bible.py --write` 후 표의 변경분을 대조한다.

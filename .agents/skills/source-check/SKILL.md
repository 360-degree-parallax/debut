---
name: source-check
description: REF 근거를 원문과 대조하고 사용처를 찾는다.
disable-model-invocation: true
---

루트에서 `python3 review_sources.py /tmp/debut-review-신규.csv`로 새 파일을 만든다. 해당 REF의 원문에서 단위, 시점, 모집단과 문장 뜻을 대조한다. 캡처나 접속 성공을 검증으로 세지 않는다. 근거를 찾지 못하면 채택 설명에서 제외하고 직접 인용 문서도 고친다. DB를 재생성하고 문서 검사를 실행한다.

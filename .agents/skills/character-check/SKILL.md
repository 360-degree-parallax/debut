---
name: character-check
description: 첫 팀의 인물 설정과 관계, 지식 범위를 검토한다.
disable-model-invocation: true
---

루트에서 `python3 check_bible.py`, game에서 `npm test -- tests/first-cast.test.ts tests/link-voice.test.ts tests/voice.test.ts`를 실행한다. 인물 ID, 대사 상대, 발생 시각을 기준으로 그 전에 알게 된 사실과 공개 가능 여부를 원고와 대조한다. 호칭 예외와 비밀 노출 후보는 장면과 근거를 보고한다. 이벤트 글은 직접 수정하지 않는다.

# 확인 필요 — 관계 사양 이관

**현행 대조**　[관계 코드](../game/src/core/relations.ts)

근거 범위: DEC-053~056 · 060 · 069~072 · 138 · 154
마지막 반영: 2026-12-14

> 바뀜(2026-12-14): 관계 세 값 공개(DEC-138)와 고정 4인 시작값(DEC-154)은 [05-relations.md](05-relations.md)의 「2026-12-14 반영」에 있다. 아래 중 「공통 시작값」 · 「구간 경계」는 그 값(rules.json relations, 모두 가안)으로 구현됨. DEC-159(진행 중, 값 미정)는 신뢰도 오름 · 경계심 내리는 길을 다룸.
DEC-069~072 등록 확인, 05-relations.md 반영. 전체 spec 지시서(DEC-065~068 정정 및 09-world 등)는 별도 범위. 결정 기록 원본은 claude/optimistic-rubin-ahrn7n.
## 사용자 승인 또는 검토 대기 — DEC 미등록
- 8축 상세 게임 효과·가드/크랙 부가 상태 결합: 관련 DEC-056. 명칭 일부 가안.
- 밸런스 V2(공통 시작값, 사건37개, 성장 지수1.6, 반복 보정, 가드 사건/회복): 사용자 진행 승인, 세부 수치는 구현용 후보. DEC 신규 발급 대기.
- 매니저 유형 이름, 구간 경계, 꼬리표 발생/해제, 기억 수명/사전, Voice Card 상세 구간/분포, 한줄평 및 대사 데이터: 가안/콘텐츠 검토.
- 하트 대상, 개인 스토리, 매니저 나이, 시간·확률, 실제 게임 통합 검증: 미정.
## 개발 자료
- [밸런스 V2](https://github.com/360-degree-parallax/debut/blob/codex/con05-relations/07-ideation/data/con05-relations-balance-v2.json)
- [가드 개선](https://github.com/360-degree-parallax/debut/blob/codex/con05-relations/08-spec/systems/con-05-relations-guard-revision.md)
- [한줄평 87개](https://github.com/360-degree-parallax/debut/blob/codex/con05-relations/07-ideation/data/con05-oneliners.json)
- [Voice Card 통합](https://github.com/360-degree-parallax/debut/blob/codex/con05-relations/08-spec/systems/con-05-voice-card-integration.md)
- 공백기 DEC-059 상세는 별도 과제.

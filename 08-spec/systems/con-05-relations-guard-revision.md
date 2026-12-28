# CON-05 가드 보정 및 밸런스 v2

가드 보정 전후를 비교할 때는 같은 초기 관계와 같은 선택을 사용한다. [관계 처리](../../game/src/core/relations.ts)

2026-12-11 | 사용자 요청: 가드만 개선하고 반영. 기존 5년 추천 공식 및 반복 보정 채택 방향, 상세 신규 사건값은 구현용 가안·DEC 등록 대기. 기존 밸런스 원본 보존.
## 문제와 수정
이전 긍정 일정에 실제 가드 증가 사건이 없어서 20 고정. 친목/실적이 좋다는 이유로 방어 상승하지 않음. 자연변동 0 유지. 새 가드 전용 사건 5개 및 원인별 회복 2개 추가. 기존 30종 델타·초기값·다른 축 및 한줄평 유지. JSON v2는 기존 30개+7개, 직전 장기 추천안의 성장 공식/반복 보정/정밀도를 포함. 기존 JSON을 대체하는 개발용 후보이며 공식 DEC/spec 이관은 Claude 등록 이후.
|사건|가드 변화|실제 조건|
|---|---:|---|
|unexplained_schedule_change|3|멤버에게 영향을 주는 변경을 사전 설명하지 못했고 실제로 멤버가 불확실성을 느낀 사건. 단순 지연 제외.|
|dismissed_concern|4|멤버가 표현한 우려를 묵살한 실제 사건.|
|observed_favoritism|6|실제 불공정 배분을 당사자가 인지. 단순 친목 제외.|
|company_side_taken|9|부당한 회사 결정에 매니저가 가담하고 멤버가 인지.|
|public_reprimand|8|공개적으로 부당하게 질책한 실제 사건.|
|clarification_repair|-3|해당 미해결 설명 누락 사건의 실제 설명 및 당사자의 이해 확인.|
|concern_repair|-4|해당 우려 묵살 사건에 대한 인정과 실질적 개선 확인.|
감정_무시·편애_목격·회사편_들음·공개_질책·사과_이행은 기존 태그. memory:null도 사건 원장에 미해결 원인 ID/잔여 가드 기여량 저장; 기존 기억 사전 추가 없음. 해결은 같은 원인 ID의 기여량 이내에서 실제 개선 확인 후 한 번씩, 잔여 0이면 종료. 기존 사건의 가드 하락 역시 실제 경계 존중/피해 보호/개선 조건 필요; 신규 회복 사건은 반복 감쇠 제외. 초기 가드 20은 기본 거리감이지 미해결 사건이 아님. 신규 사건 동일 event_id+대상+축 중복 금지, 기존 사건과 같은 원인 중복 지급 금지. 고집 등 확률 연동은 미정. 정상적인 업무, 정당한 거절, 휴식, 사적 경계, 단순 연락 지연에 페널티 없음.
## 90일 가드 단독 사건 시나리오
초기20, 자연감소0. 각 행은 가드 단독 검증용 독립 사건 일정으로 이전 5년 일정 재사용 아님. 각 회복은 적격 원인과 잔여량 확인을 가정. 실제 게임 이벤트 빈도/확률 모델 아님.
|유형|7일|30일|60일|90일|최고|
|---|---:|---:|---:|---:|---:|
|균형형|20|20|24|20|24|
|집중형|20|20|20|20|24|
|실적형|23|27|27|23|30|
|방치형|20|20|20|20|20|
|독단형|28|57|57|57|57|
|회복형|35|23|23|23|35|
|공백형|20|20|20|20|23|
- 균형형: 14일 unexplained_schedule_change, 21일 clarification_repair, 49일 dismissed_concern, 63일 concern_repair
- 집중형: 10일 unexplained_schedule_change, 17일 clarification_repair, 35일 dismissed_concern, 49일 concern_repair
- 실적형: 7일 unexplained_schedule_change, 21일 dismissed_concern, 35일 unexplained_schedule_change, 49일 clarification_repair, 63일 concern_repair
- 방치형: 없음
- 독단형: 7일 work_promise_broken, 14일 company_side_taken, 21일 public_reprimand, 28일 blame_shift
- 회복형: 7일 secret_disclosed, 14일 apology_repair, 21일 apology_repair, 35일 unexplained_schedule_change, 42일 clarification_repair
- 공백형: 21일 unexplained_schedule_change, 28일 clarification_repair
균형/집중은 실제 마찰과 해결로 20↔24, 실적형 미해결 누적 최고30, 독단형 57. 방치형 실제 피해 없음 가정이라 20 유지. 가드70+는 중대/누적 사건으로만. 이전 5년 수치와 직접 비교 금지. 본 검증은 단독 산술이며 실제 엔진/원인 추적 구현 테스트 미실행.
## 인계
data/con05-relations-balance-v2.json을 개발 설정 후보로 사용, 이전 JSON 보존. DEC 신규 번호 없음. 관계 시스템 종합 검수/Spec 등록 대기 후 공백기.

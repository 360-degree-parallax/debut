# CON-05 관계 공통 시작값 및 밸런스

**현행 대조**　[관계 코드](../../game/src/core/relations.ts)

2026-12-11 | [제안] 사용자 검토용. DEC-056·060 및 승인된 자연변동률 기반. 개인별 초기화 금지. 확정 사양 아님.
## 시작값
|축|공통값|이유|
|---|---:|---|
|라포|50|직책에 대한 기본 업무 신뢰|
|케미|30|아직 사적 친분 없음|
|가드|20|낮은 방어, 기본 경계|
|하트|null|대상 미정, 비활성. 0과 구분|
|콤비|40|공동 업무 가능, 친밀 조합 미성립|
|배틀|25|약한 경쟁 가능성, 상호 경쟁 미확립|
|크랙|0|미해결 마찰의 초기 기록 없음|
|로열|60|기본 소속 유지 의향|
초기 존중/가드 낮음, 비즈니스/크랙 낮음, 잔류, 관계 S=30 단계1. 새 양방향 쌍은 동일값 1회 생성, 기존 구성원 관계 재설정 금지. 회사/매니저가 실제 변경되면 새 대상의 기본값 사용, 구 대상 기록 보존. 모든 초기 기억/꼬리표 없음. 배틀25는 초기 잠재 경쟁 수치, 실제 경쟁 행동 기록은 0. 24인 포텐 씨앗/기질/화법으로 시작 관계 차등 없음.
## 변화량 30종
단위 %p. 아래는 대표 사건 제안, 아직 발생하지 않은 사건에 적용 금지. JSON: [con05-relations-balance.json](../../07-ideation/data/con05-relations-balance.json).
|사건 ID|대상|등급|변화|기억|
|---|---|---|---|---|
|schedule_adjust|manager|routine|rapport +2|일정_조정|
|promise_kept|manager|routine|rapport +3|약속_이행|
|opportunity_secured|manager|major|rapport +6|기회_확보|
|crisis_protection|manager|major|rapport +7 / guard -4|위기_보호|
|schedule_missed|manager|major|rapport -5 / guard +3|일정_누락|
|work_promise_broken|manager|major|rapport -7 / guard +8|업무_약속위반|
|blame_shift|manager|critical|rapport -10 / guard +12|책임_전가|
|meal|manager|routine|chemistry +2|식사_동행|
|empathy|manager|routine|chemistry +3|고민_공감|
|boundary_respected|manager|routine|guard -2|거절_존중|
|secret_disclosed|manager|critical|chemistry -8 / guard +15|비밀_누설|
|privacy_intrusion|manager|major|chemistry -5 / guard +10|사생활_침해|
|apology_repair|manager|major|guard -6|사과_이행|
|joint_success|pair|routine|combi +3|합동_성공|
|help|pair|routine|combi +2|상호_도움|
|fair_competition|pair|routine|battle +3|공정_경쟁|
|credit_recognized|pair|routine|combi +2|공로_인정|
|role_avoidance|pair|major|combi -5 / crack +5|역할_회피|
|credit_theft|pair|critical|combi -8 / crack +12|공로_침해|
|room_conflict|pair|major|combi -3 / crack +6|숙소_마찰|
|conflict_repair|pair|major|crack -6 / combi +2|갈등_해소|
|competition_resolved|pair|major|battle -6|없음|
|activity_support|company|routine|royal +3|활동_지원|
|rest_guaranteed|company|routine|royal +2|휴식_보장|
|settlement_corrected|company|major|royal +5|정산_정정|
|contract_improved|company|major|royal +7|계약_개선|
|settlement_hidden|company|critical|royal -12|정산_숨김|
|forced_ad|company|major|royal -7|광고_강요|
|vacation_revoked|company|major|royal -6|휴가_뺏김|
|loss_reported|company|routine|royal 0|정산_마이너스|
평상시 정상 업무 0, 의미 있는 경험만 변화. 일상 1~3, 주요 4~8, 중대 9~15 정도. 방향/축별 예외는 위 표 우선. 하트 사건·대상 보류.
## 반복 및 처리
- 동일 event_id+target+axis는 한 번만 적용. 결과/귀책/인지 확인 후 스냅샷으로 계산. 하나의 사건에서 축별 최대 한 효과만; 복수 후보는 실제 원인 기준으로 선택(중대 우선, 같은 등급 절댓값 큰 것, 동점은 사건 정의 우선순위).
- 반복 보정 [제안]: routine의 유리한 변화(라포·케미·콤비·배틀·로열 증가 및 가드 감소)는 동일 사건 종류+동일 관계 대상 기준 직전 6일 및 당일 포함 7게임일 내 앞선 적격 발생 횟수 0/1/2/3+에 1/0.5/0.25/0. 실제 독립 사건만 카운트. 불이익/주요/중대 및 실질 회복은 반복 감쇠 제외, 실제 해결 사건 ID 중복 금지. 배틀 증가는 상호 경쟁 경험일 때만; 일방 의식은 방향 기록만.
- 정상 업무 0에는 반복 카운트/기억 생성 안 함. 정산 손실 보고는 사실 기록만, 로열 0. 실질 해결 없이 사과 반복으로 가드/크랙 감소 금지. 경계 존중의 가드 감소는 실제 경계가 등장한 경우에만.
- 모든 값 clamp 0~100. 계산 소수점 2자리 보존. 실제 시간 가속 상품이 게임일 변화량 자체를 곱하지 않음. 주간 집계도 날짜 순서대로 처리. 자연변동은 승인된 decay 문서 그대로(무접점 N일 이후부터, N+1일 정산 최초 감소 제안; 하한 아래 상승 없음).
- 초기 상태 및 구간은 bands 문서와 일치. 관계 유형 히스테리시스 최초 >=50, 낮음→높음 >=55, 높음→낮음 <45. 가드/크랙 30/70, 로열 20폭. 값은 가안. 하트 null은 변화·단계·표시에서 제외.
## 간단한 산술 점검(무접점 자연변동 없음 가정)
- 일정 조정 +2를 서로 다른 날에 7일 내 4회 반복: +2+1+0.5+0=3.5. 라포50→53.5, 높은 상태 유지.
- 식사 +2를 7일 내 4회: 케미30→33.5. 같은 행동만으로 단기간 절친 방지.
- 비밀 누설: 케미30→22, 가드20→35(보통). 사과·실제 개선 한 번 -6→29(낮음), 케미 자동 복구 없음. 중대 갈등이 다 회복되었다고 단정하지 않음.
- 공정 경쟁: 배틀25→28, 크랙0 유지. 실제 공로 침해: 콤비40→32, 크랙0→12. 관계 악화와 경쟁 독립.
- 정산 은폐: 로열60→48(유보), 정산 정정 +5→53(유보). 소속 결정 자동 변경 금지.
## 검증 범위
JSON 구조와 30개 ID/대상별 축 일치 확인. 수치는 테스트 설정이며 전체 게임 시뮬레이션/실제 엔진 미실행. 사건별 수치의 세부 근성·고집 등 보정은 아직 미정; 중복 적용 위험 때문에 기본표에 곱하지 않는다. 다음 시뮬레이션에서 7/30/90/365일 정상·집중·방치·갈등·회복·공백 루틴을 비교하고 변화 속도/고착/꼬리표/경계값을 검증한다.

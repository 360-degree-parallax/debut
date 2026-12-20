# DEBUT 프로젝트 관리

《데뷔만 시키고 퇴사하겠습니다》 · 2026-12-21 KST · [main b3da723f](https://github.com/360-degree-parallax/debut/commit/b3da723f1703b1586d6929906d5985af22ee5fb2)

**현재 단계는 웹 시험판의 핵심 경험을 처음부터 끝까지 검증하는 단계로 본다.** 주간 편성·메신저·평가 화면은 main에서 함께 다룰 수 있다. 가장 큰 미확인 구간은 데뷔한 뒤 첫 활동을 마치고 공백기를 거쳐 다음 앨범을 준비할 때까지다. 그동안 내 선택이 팀과 멤버에게 남았다고 느낄 수 있는지가 다음 제작 판단의 기준이다.

[시험판](https://360-degree-parallax.github.io/debut/play/) · [제작 기준 5종](00-bible/README.md) · [데이터](01-database/README.md) · [결정 기록](06-decisions/decision-log.md) · [담당 범위](game/docs/claims.md) · [인계](09-handoff/README.md)

## 1. 본편의 범위와 마일스톤

첫 직원으로 입사한 매니저가 표승재·진태건·남도하·안준희를 맡는다. [GAME](00-bible/01-game.md) 기준으로 데뷔 준비 기간은 데뷔 후 24개월과 별도로 센다. 1부의 도착점은 2주년 공연이다. 재계약 시즌과 PROJECT : BLOOM은 별도 관리한다.

| 구간 | 근거가 있는 현재 상태 | 다음 구간으로 넘어갈 검수 기준 |
|---|---|---|
| M1 첫 출근 → 첫 자유 편성 | 첫 LINK와 주간표 개선 병합 | 처음 하는 사람이 도움 없이 첫 일정을 짜고 선택 이유를 설명한다. 잠긴 앱을 눌러도 돌아올 수 있다. |
| M2 첫 금요일 → 다음 월요일 | 평일 3블록과 주말 개인 일정 반영 | 같은 저장에서 약속을 수락한 판과 거절한 판의 토요일 카드, 월요일 연락과 기록이 각각 맞는다. |
| M3 월말 → 데뷔 평가 | 월말·데뷔 평가 화면 반영. 최신 전략별 통과율 미측정 | 연습·현장·혼합 전략으로 평가와 연장을 거친다. 실패한 플레이어가 다음 주 바꿀 행동을 고를 수 있다. |
| M4 첫 활동 → 공백기 → 컴백 | 활동 데이터와 개발용 진입점 존재. 주간표 통합안 보류 | 일반 플레이로 곡 준비부터 정산까지 진행한 뒤 다음 앨범에서 이전 활동 기록과 약속을 확인한다. |
| M5 데뷔 후 24개월 → 2주년 공연 | 기획 기준 확인. 완주 및 결말별 구현 범위 미확인 | 중간 저장과 연속 플레이에서 공연 진입, 멤버별 기록, 결산과 종료 후 저장 상태를 대조한다. |

## 2. 분야별 제작 현황

‘병합’은 main 반영, ‘자료 확인’은 원고·설정·데이터 존재, ‘미확인’은 이번 조사에서 실행 근거가 부족한 상태다. 각 행은 해당 분야의 다음 산출물까지 추적한다.

| 분야 | 현재 확인한 것 | 다음 산출물과 판단 기준 |
|---|---|---|
| 게임 기획 | 월간 과제, 주간 목표, 평일 편성, 주말과 평가가 [운영 규칙](00-bible/01-game.md)에 정리됨 | 초반 4주 선택표. 지난주와 같은 편성을 반복한 이유가 전략인지 선택지 부족인지 기록 |
| 성장·경제 | [규칙 수치](game/config/rules.json)와 [이전 시뮬레이션](08-spec/systems/balance-plan.md) 존재 | 동일 시드 3전략 비교표. 데뷔일 중앙값, 실패 수, 자금 부족 주수, 첫 1위와 수상률을 분모와 함께 기재 |
| 앨범·활동 | [활동 데이터](game/data/activity.json)에 방송 5개, 시상 2개, 예능 3개, 업무 17개 항목 | 첫 앨범과 두 번째 앨범 비교표. 콘셉트·참여자·일정의 차이가 반응과 수익에 남는지 확인 |
| 캐릭터·시나리오 | [인물 기준](00-bible/02-character.md), [집필 기준](00-bible/03-scenario.md), [관계 대본](game/data/bond-scenes.json) 존재 | 네 명 각각 약속 이행·불이행 후 첫 대사를 나란히 검토. 당사자가 보지 못한 정보, 반복 대사, 미회수 분기를 표시 |
| LINK·PULSE·POST | 첫 연락, 답장 대기, 제안 기한 개선 병합 | 제안 수락 → 참여 → 검수 보류 → 게시 → 팬 반응을 한 건으로 추적. 취소한 일정의 후일담과 중복 게시가 없어야 함 |
| UX·정보 구조 | [화면 지도](game/docs/plans/user-flow.md)와 [화면 DB](01-database/screens.md) 연결 | 첫 주·본편 동일 과업의 탭 수, 되돌아간 위치, 저장 복귀 지점 비교. 마감 전 보류 원고를 다시 찾을 수 있어야 함 |
| BX·UI·모션 | [FANLIGHT / CLEAR](00-bible/04-ux-bx.md) 기준과 HOME·메뉴·평가 개편 확인 | HOME·주간표·VN·결산 4장면 비교 시트. 버튼 위계, 긴 이름과 대사, 연출 중 중복 입력과 건너뛰기 확인 |
| 원화·도트·배경 | [ART](00-bible/05-art.md)와 [업무 배경 매핑](game/data/scene-map.json) 존재. B09 대본은 대기실 컷을 호출하며 B15는 원화 연동 보류 | 장면 ID별 승인본·실제 표시·저장 복귀·LINK 해금 대조표. B09는 이전 인계와 현행 지시가 달라 화면 확인 후 재제작 여부 결정 |
| 사운드 | [개발 안내](game/README.md)에 상황별 BGM 전환과 음원 관리 방식 기재 | 홈 → 통화 → VN → 홈에서 곡 겹침·복귀 음량 확인. 사용 음원별 출처 및 출시 사용 범위 기록 |
| 엔진·세이브 | [검사·빌드 명령](game/package.json)과 제보 통합 검사 기록 존재 | 이전 버전 저장·새 저장·내보내기 복원 비교. 진행일, 잔액, 선택, 해금과 보상 횟수가 같아야 함 |
| 플랫폼·운영 | 웹 시험판과 iPhone 홈 화면 실행 안내 존재. 제보 이미지 코드 병합 | 브라우저와 설치 실행에서 저장 이전·화면 회전·키보드 복귀 확인. 운영 제보 증빙은 하단 표에 연결 |
| BM·계정 | STORE 출석·상품 기준 존재. 실결제·계정 연동·구매 복원은 미확인 | 본편 이용권·LINK 이용량·보상별 권한표 작성. 로그인 전후와 재설치 때 소유권·잔여량·중복 지급을 대조 |
| 출시·유입 | 시험판 링크와 출시 빌드 명령 존재. 스토어 제출 상태 미확인 | 출시 대상 기기, 소개 영상·스크린샷, 고객지원, 데이터 처리 안내, 음원·이미지 권리, 출시 빌드의 DEV 접근 여부를 점검 |

## 3. 다음 제작 순서 제안

진척은 실제로 검수한 구간 수로 갱신한다. 이번 조사에서 M1~M5 전체를 직접 플레이하지 않아 완주율과 출시 완성도는 산정하지 않았다.

| 순위 | 작업 묶음 | 시작 조건과 완료 기준 |
|---|---|---|
| P0 | 첫 주 통합 플레이와 저장 복원 | 새 저장으로 M1~M2를 진행한다. 첫 연락 도중, 금요일 결정 직전, 월요일 복귀 후 저장을 남기고 재시작 결과를 비교한다. |
| P0 | 데뷔 뒤 한 사이클 검증 | 데뷔 직전 저장에서 M3~M4를 잇는다. 진행 차단·정산 오류·사라진 약속을 먼저 분리한 뒤 주간표 통합 범위를 정한다. |
| P1 | 24개월 밸런스와 서사 회수 | 진행 차단 해소 후 M5까지 전략별 측정. 사건이 몰리는 주와 연락도 선택도 없는 주를 찾아 원고·수치 보강 순서를 정한다. |
| P1 | 디자인·아트·사운드 검수 | M1~M4 저장을 재사용한다. 568×320, 667×375, 844×390, 1363×800에서 같은 장면을 비교하고 실기기 음향을 확인한다. |
| P2 | 출시 후보 검증 | 플랫폼·상품 범위를 결정한 뒤 출시 빌드로 설치, 계정, 결제 복원, 고객지원까지 한 번에 검수한다. 결제 연동 전에 권한표를 먼저 확정한다. |

**첫 플레이에서 기록할 질문**  
첫 월요일에 무엇을 바꾸고 싶었나? 금요일 약속 때문에 주말에 어떤 일이 생겼나? 첫 앨범 때 기회를 덜 받은 멤버가 다음 활동에서 어떻게 반응했나? 답을 못 한 경우 해당 장면을 못 봤는지, 봤지만 이유를 몰랐는지 나눠 기록한다.

## 4. 개발·운영 상세

### 운영·PR 점검표

우선순위는 제안이다. 분모는 아래 6개 작업으로 한정한다. P0 0/1 · P1 0/3 · P2 0/2. 운영 확인 전에는 완료로 세지 않는다.

| ID | 상태 | 다음 행동 | 완료 근거 |
|---|---|---|---|
| P0-1 | 운영 미확인 | [#281](https://github.com/360-degree-parallax/debut/pull/281) 운영 D1의 0003_screenshot.sql 적용 이력 → 접수·관리자 Worker 버전 → 게임 배포 버전 순으로 확인 | 시험용 제보 2건에서 선택한 건만 이미지가 보이고 권한 없는 조회는 거부됨. 배포 버전과 결과 기록 |
| P1-1 | 충돌 | [#280](https://github.com/360-degree-parallax/debut/pull/280)에서 DEV 버튼 이동·검색 변경만 최신 main과 비교. [#282](https://github.com/360-degree-parallax/debut/pull/282) 화면 지도 보존 | 가로폰·PC에서 탭과 끌기 구분, 화면 밖 이동 방지, 검색 후 닫기와 재진입 확인 |
| P1-2 | 보류 | [#237](https://github.com/360-degree-parallax/debut/pull/237)에서 데뷔 전후 주간표 전환을 최신 코드로 재현. 인계 당시 실패한 밸런스 기준 1건 재측정 | 같은 시드·기간·판수의 전략별 결과와 실패 원인, 채택 여부 기록 |
| P1-3 | 결정 대기 | 관리자 전용 store-gacha 분류를 유지할지 정리할지 결정 | 유지 시 진입 불가 사유 명시, 제거 시 관리자 지도와 DB·화면 지도 건수 일치 |
| P2-1 | 선행 작업 대기 | [#237](https://github.com/360-degree-parallax/debut/pull/237) 방향 결정 후 [#238](https://github.com/360-degree-parallax/debut/pull/238) 자작곡 변경만 분리 검토 | 공백기 진입·제작·활동 복귀·저장 복원에서 곡과 참여자 기록 확인 |
| P2-2 | 대조 대기 | 아래 과거 PR 14건을 담당 파일별로 대조 | 각 건에 반영 근거, 남은 변경, 보류 사유 중 해당 내용 기록. 종료는 별도 판단 |

### main에 들어온 범위

| 영역 | 확인한 변경 | 근거 |
|---|---|---|
| 주간 운영 | 평일 3블록과 개인 연습, 주말 이틀과 매니저의 방, 개인 기력 폐지 | [#230](https://github.com/360-degree-parallax/debut/pull/230) · [#242](https://github.com/360-degree-parallax/debut/pull/242) · [#277](https://github.com/360-degree-parallax/debut/pull/277) |
| 화면 | 전체 메뉴 3개 그룹, 짧은 가로 화면 주간표 겹침 수정, 월말·데뷔 평가 전체 화면 | [#274](https://github.com/360-degree-parallax/debut/pull/274) · [#275](https://github.com/360-degree-parallax/debut/pull/275) · [#276](https://github.com/360-degree-parallax/debut/pull/276) · [#279](https://github.com/360-degree-parallax/debut/pull/279) |
| 대화와 팬 활동 | 첫 LINK 수신·답장, 답장 전 일상 톡 보류, 팬 라이브 POST 회신 기한 | [#270](https://github.com/360-degree-parallax/debut/pull/270) · [#271](https://github.com/360-degree-parallax/debut/pull/271) · [#272](https://github.com/360-degree-parallax/debut/pull/272) · [#273](https://github.com/360-degree-parallax/debut/pull/273) |
| 제작 기준 | 바이블 5종 통합, DB와 레퍼런스 분리, 제보 키 9건 수정 | [#282](https://github.com/360-degree-parallax/debut/pull/282) |
| 제보 | 접수·비공개 관리자, 창을 열기 전 화면 자동 캡처, 선택 첨부와 관리자 상세 조회 | [#278](https://github.com/360-degree-parallax/debut/pull/278) · [#281](https://github.com/360-degree-parallax/debut/pull/281) |

[제보 통합 검사 기록](https://github.com/360-degree-parallax/debut/pull/281) 기준으로 게임 검사 3,228건 통과·8건 건너뜀, 접수·관리자 검사 13건 통과, 빌드와 가로 화면 회귀 검사 통과. 이번 문서 작업에서는 직접 재실행하지 않았다. 해당 SHA의 Actions 조회 결과가 비어 있어 운영 배포 성공 여부는 미확인이다.

### 화면 검수 범위

47개 분류 = 실화면 39장 + 대표 화면 연결 7개 + 미연결 1개. 대표 연결은 주간표·주말·평가·LINK·PULSE·POST·STORE다. [뽑기](game/docs/plans/user-flow.md#view-store-gacha)는 게임에 진입 경로가 없다. 캡처 수로 플레이 검수율을 계산하지 않는다.

### 검토 대기열

[열린 PR](https://github.com/360-degree-parallax/debut/pulls) 17건을 관리 문서 PR 생성 전에 집계했다. [#280](https://github.com/360-degree-parallax/debut/pull/280)은 화면 지도와 DEV 기능을 분리해 검토한다. [#237](https://github.com/360-degree-parallax/debut/pull/237) 위에 [#238](https://github.com/360-degree-parallax/debut/pull/238)이 쌓여 있어 두 건 모두 일괄 병합을 피한다. [인계 이슈 [#256](https://github.com/360-degree-parallax/debut/issues/256)](https://github.com/360-degree-parallax/debut/issues/256)을 함께 본다.

| 과거 PR 14건 | 먼저 비교할 내용 |
|---|---|
| [#63](https://github.com/360-degree-parallax/debut/pull/63) · [#128](https://github.com/360-degree-parallax/debut/pull/128) · [#129](https://github.com/360-degree-parallax/debut/pull/129) · [#178](https://github.com/360-degree-parallax/debut/pull/178) · [#179](https://github.com/360-degree-parallax/debut/pull/179) | 첫 휴무, 첫 주 타이머와 LINK, HOME, 출석을 현재 첫 주 동선과 비교 |
| [#138](https://github.com/360-degree-parallax/debut/pull/138) · [#149](https://github.com/360-degree-parallax/debut/pull/149) · [#160](https://github.com/360-degree-parallax/debut/pull/160) · [#186](https://github.com/360-degree-parallax/debut/pull/186) | VN 통합, PULSE 교정, 관계 이벤트, 첫 정산 이후 LINK와 주말 연결 확인 |
| [#189](https://github.com/360-degree-parallax/debut/pull/189) · [#200](https://github.com/360-degree-parallax/debut/pull/200) · [#209](https://github.com/360-degree-parallax/debut/pull/209) | 통합 바이블과 매니저 외형, 주간 카드 원화의 실제 연결 확인 |
| [#220](https://github.com/360-degree-parallax/debut/pull/220) · [#221](https://github.com/360-degree-parallax/debut/pull/221) | POST 대조·게시 확인과 VN 선택지·판정 창의 현재 동작 비교 |

[열린 이슈](https://github.com/360-degree-parallax/debut/issues) 4건은 작업 인계 [#256](https://github.com/360-degree-parallax/debut/issues/256), 에셋 우편함 [#259](https://github.com/360-degree-parallax/debut/issues/259)·[#260](https://github.com/360-degree-parallax/debut/issues/260), 협업 테스트 [#252](https://github.com/360-degree-parallax/debut/issues/252)다. 버그 수 집계에는 사용하지 않는다.

## 5. 갱신 방법

1. 작업 시작 시 [담당 범위](game/docs/claims.md)와 열린 PR을 확인한다. 표에 담당자와 PR을 붙이고, 결정 변경은 결정 기록에 연결한다.
2. 병합하면 기준 SHA와 변경 근거를 갱신한다. 운영 작업은 배포 버전과 재현 결과를 받은 뒤 완료 처리한다.
3. 검수 기록은 ‘화면 ID / 기기·저장 상태 / 조작 / 기대 결과 / 실제 결과 / 수정 PR / 재검수’ 순으로 남긴다. 개인 정보와 비공개 이미지는 제외한다.
4. 이 표의 완료 수와 분모를 함께 갱신한다. 새 점검 주기를 시작하면 완료 근거를 main 반영 표로 옮긴다.

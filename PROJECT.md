# DEBUT 프로젝트 관리

《데뷔만 시키고 퇴사하겠습니다》 · 2026-12-21 KST · [main b3da723f](https://github.com/360-degree-parallax/debut/commit/b3da723f1703b1586d6929906d5985af22ee5fb2)

**현재 단계는 웹 시험판의 핵심 경험을 처음부터 끝까지 검증하는 단계로 본다.** 주간 편성·메신저·평가 화면은 main에서 함께 다룰 수 있다. 가장 큰 미확인 구간은 데뷔한 뒤 첫 활동을 마치고 공백기를 거쳐 다음 앨범을 준비할 때까지다. 그동안 내 선택이 팀과 멤버에게 남았다고 느낄 수 있는지가 다음 제작 판단의 기준이다.

[시험판](https://360-degree-parallax.github.io/debut/play/) · [제작 기준 5종](00-bible/README.md) · [데이터](01-database/README.md) · [결정 기록](06-decisions/decision-log.md) · [담당 범위](game/docs/claims.md) · [인계](09-handoff/README.md)

## 제작 진행판

**선정한 산출물 33건 중 16건 완료 확인 · 3건 진행 또는 보류 · 14건 미확인**  
2026-12-21 · [main b3da723f](https://github.com/360-degree-parallax/debut/commit/b3da723f1703b1586d6929906d5985af22ee5fb2) 기준 · [관리 방식 도입 #283](https://github.com/360-degree-parallax/debut/pull/283)

아래 6개 묶음은 13개 제작 분야의 대표 산출물을 집계한다. 한 항목은 한 번만 센다. 첫 집계에서는 문서는 기준 파일 존재, 기능과 화면은 main 반영, 검수는 결과 기록을 완료 근거로 삼았다. ‘미확인’은 근거를 아직 확보하지 못한 항목이다. 항목마다 작업량이 다르므로 이 비율을 전체 공수나 출시 완성률로 환산하지 않는다.

| 분야 | 완료 확인 | 완료한 산출물 | 진행·보류 | 미확인 |
|---|---|---|---|---|
| 기획 | **2/5** | 주간 편성 규칙·데뷔 후 24개월 범위 [GAME](00-bible/01-game.md) · 평가·경제 수치 [규칙](game/config/rules.json) | 공백기 주간표 통합안 [#237](https://github.com/360-degree-parallax/debut/pull/237) | 최신 3전략 비교표 · 평가 연장 후 재도전 검수표 |
| 개발 | **4/6** | 주간 편성·주말 [#230](https://github.com/360-degree-parallax/debut/pull/230)·[#242](https://github.com/360-degree-parallax/debut/pull/242) · LINK 답장 제어 [#272](https://github.com/360-degree-parallax/debut/pull/272) · POST 회신 기한 [#273](https://github.com/360-degree-parallax/debut/pull/273) · 제보 이미지 선택 첨부 [#281](https://github.com/360-degree-parallax/debut/pull/281) | DEV 이동·검색 [#280](https://github.com/360-degree-parallax/debut/pull/280) | 이전 저장 복원 비교표 |
| 디자인 | **4/6** | [UX/BX 기준서](00-bible/04-ux-bx.md) · [화면 지도와 실화면 39장](game/docs/plans/user-flow.md) · 전체 메뉴 개편 [#274](https://github.com/360-degree-parallax/debut/pull/274) · 평가 화면 개편 [#276](https://github.com/360-degree-parallax/debut/pull/276) | — | 가로 화면 4규격 비교 시트 · 연출 중 입력·건너뛰기 검수표 |
| 시나리오·아트 | **3/6** | [인물 기준서](00-bible/02-character.md) · [집필 기준서](00-bible/03-scenario.md) · [업무 배경 매핑](game/data/scene-map.json) | B15 후속 원고·원화 연결 보류 | 네 멤버별 약속 후속 대사 비교표 · B09 실제 노출·해금 확인 |
| 사운드·운영 | **2/5** | [상황별 음원 운용 문서](game/README.md) · 비공개 제보 관리자 [#278](https://github.com/360-degree-parallax/debut/pull/278) | — | 음원별 출시 권리 확인표 · 통화·VN 복귀 음량 검수표 · 운영 이미지 조회 증빙 |
| BM·출시 | **1/5** | [출시 빌드 명령](game/package.json) | — | 상품별 권한표 · 계정·구매 복원 결과 · 출시 빌드 DEV 차단 확인 · 스토어 제출 기록 |

완료한 일은 근거와 함께 왼쪽으로 옮긴다. 새 산출물을 추가하거나 범위를 제외할 때는 분모와 변경 사유를 함께 갱신한다. 아래 운영 점검표는 별도 작업 목록이므로 합계에 더하지 않는다.

## 1. 관리 범위

**이 문서**에서 13개 제작 분야의 현황, 다음 산출물, 담당자와 운영 이슈를 갱신한다. **[MILESTONES.md](MILESTONES.md)**에서 첫 출근부터 2주년 공연까지의 통과 여부, 저장 조건과 재검수 기록을 관리한다. 구간별 통과 수는 그 문서에만 기록한다.

## 2. 분야별 제작 현황

‘병합’은 main 반영, ‘자료 확인’은 원고·설정·데이터 존재, ‘미확인’은 이번 조사에서 실행 근거가 부족한 상태다. 각 행은 해당 분야의 다음 산출물까지 추적한다.

| 분야 | 현재 확인한 것 | 다음 산출물과 판단 기준 | 담당·작업 PR |
|---|---|---|---|
| <a id="area-1"></a>게임 기획 | 월간 과제, 주간 목표, 평일 편성, 주말과 평가가 [운영 규칙](00-bible/01-game.md)에 정리됨 | 초반 4주 선택표. 지난주와 같은 편성을 반복한 이유가 전략인지 선택지 부족인지 기록 | 미배정 |
| <a id="area-2"></a>성장·경제 | [규칙 수치](game/config/rules.json)와 [이전 시뮬레이션](08-spec/systems/balance-plan.md) 존재 | 동일 시드 3전략 비교표. 데뷔일 중앙값, 실패 수, 자금 부족 주수, 첫 1위와 수상률을 분모와 함께 기재 | 미배정 |
| <a id="area-3"></a>앨범·활동 | [활동 데이터](game/data/activity.json)에 방송 5개, 시상 2개, 예능 3개, 업무 17개 항목 | 첫 앨범과 두 번째 앨범 비교표. 콘셉트·참여자·일정의 차이가 반응과 수익에 남는지 확인 | 미배정 |
| <a id="area-4"></a>캐릭터·시나리오 | [인물 기준](00-bible/02-character.md), [집필 기준](00-bible/03-scenario.md), [관계 대본](game/data/bond-scenes.json) 존재 | 네 명 각각 약속 이행·불이행 후 첫 대사를 나란히 검토. 당사자가 보지 못한 정보, 반복 대사, 미회수 분기를 표시 | 미배정 |
| <a id="area-5"></a>LINK·PULSE·POST | 첫 연락, 답장 대기, 제안 기한 개선 병합 | 제안 수락 → 참여 → 검수 보류 → 게시 → 팬 반응을 한 건으로 추적. 취소한 일정의 후일담과 중복 게시가 없어야 함 | 미배정 |
| <a id="area-6"></a>UX·정보 구조 | [화면 지도](game/docs/plans/user-flow.md)와 [화면 DB](01-database/screens.md) 연결 | 첫 주·본편 동일 과업의 탭 수, 되돌아간 위치, 저장 복귀 지점 비교. 마감 전 보류 원고를 다시 찾을 수 있어야 함 | 미배정 |
| <a id="area-7"></a>BX·UI·모션 | [FANLIGHT / CLEAR](00-bible/04-ux-bx.md) 기준과 HOME·메뉴·평가 개편 확인 | HOME·주간표·VN·결산 4장면 비교 시트. 버튼 위계, 긴 이름과 대사, 연출 중 중복 입력과 건너뛰기 확인 | 미배정 |
| <a id="area-8"></a>원화·도트·배경 | [ART](00-bible/05-art.md)와 [업무 배경 매핑](game/data/scene-map.json) 존재. B09 대본은 대기실 컷을 호출하며 B15는 원화 연동 보류 | 장면 ID별 승인본·실제 표시·저장 복귀·LINK 해금 대조표. B09는 이전 인계와 현행 지시가 달라 화면 확인 후 재제작 여부 결정 | 미배정 |
| <a id="area-9"></a>사운드 | [개발 안내](game/README.md)에 상황별 BGM 전환과 음원 관리 방식 기재 | 홈 → 통화 → VN → 홈에서 곡 겹침·복귀 음량 확인. 사용 음원별 출처 및 출시 사용 범위 기록 | 미배정 |
| <a id="area-10"></a>엔진·세이브 | [검사·빌드 명령](game/package.json)과 제보 통합 검사 기록 존재 | 이전 버전 저장·새 저장·내보내기 복원 비교. 진행일, 잔액, 선택, 해금과 보상 횟수가 같아야 함 | 미배정 |
| <a id="area-11"></a>플랫폼·운영 | 웹 시험판과 iPhone 홈 화면 실행 안내 존재. 제보 이미지 코드 병합 | 브라우저와 설치 실행에서 저장 이전·화면 회전·키보드 복귀 확인. 운영 제보 증빙은 하단 표에 연결 | 미배정 |
| <a id="area-12"></a>BM·계정 | STORE 출석·상품 기준 존재. 실결제·계정 연동·구매 복원은 미확인 | 본편 이용권·LINK 이용량·보상별 권한표 작성. 로그인 전후와 재설치 때 소유권·잔여량·중복 지급을 대조 | 미배정 |
| <a id="area-13"></a>출시·유입 | 시험판 링크와 출시 빌드 명령 존재. 스토어 제출 상태 미확인 | 출시 대상 기기, 소개 영상·스크린샷, 고객지원, 데이터 처리 안내, 음원·이미지 권리, 출시 빌드의 DEV 접근 여부를 점검 | 미배정 |

## 3. 제작 순서 제안

- **P0** 기획·개발이 [첫 주](MILESTONES.md#m1)와 [데뷔 이후 첫 활동](MILESTONES.md#m4)의 저장을 준비하고 진행 차단과 정산 오류부터 분리한다.
- **P1** 같은 저장을 디자인·아트·사운드 검수에 활용한다. [장기 플레이](MILESTONES.md#m5) 실측을 바탕으로 밸런스와 추가 원고의 우선순위를 정한다.
- **P2** 플랫폼과 상품 범위를 정하고 권한표를 확정한 뒤 출시 빌드에서 설치·복원·결제·고객지원 동선을 점검한다.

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
3. 플레이 검수 결과는 [마일스톤 판정표](MILESTONES.md)에 기록하고, 수정이 필요한 경우 이 문서의 해당 분야에 작업 PR을 연결한다.
4. 이 표의 완료 수와 분모를 함께 갱신한다. 새 점검 주기를 시작하면 완료 근거를 main 반영 표로 옮긴다.

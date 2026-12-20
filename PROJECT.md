# DEBUT 프로젝트 관리

《데뷔만 시키고 퇴사하겠습니다》 · 2026-12-21 KST · [main b3da723f](https://github.com/360-degree-parallax/debut/commit/b3da723f1703b1586d6929906d5985af22ee5fb2)

**이번 목표는 시험판에서 발견한 문제를 화면 단위로 재현하고 수정 결과까지 확인하는 것.** 제보 이미지 첨부까지 병합됐다. 다음 확인 지점은 운영 관리자에서 실제 첨부가 열리는지다.

[시험판](https://360-degree-parallax.github.io/debut/play/) · [화면 지도](game/docs/plans/user-flow.md) · [화면 DB](01-database/screens.md) · [바이블](00-bible/README.md) · [결정 기록](06-decisions/decision-log.md) · [인계](09-handoff/README.md)

## 이번 점검표

우선순위는 제안이다. 분모는 아래 6개 작업으로 한정한다. P0 0/1 · P1 0/3 · P2 0/2. 운영 확인 전에는 완료로 세지 않는다.

| ID | 상태 | 다음 행동 | 완료 근거 |
|---|---|---|---|
| P0-1 | 운영 미확인 | [#281](https://github.com/360-degree-parallax/debut/pull/281) 운영 D1의 0003_screenshot.sql 적용 이력 → 접수·관리자 Worker 버전 → 게임 배포 버전 순으로 확인 | 시험용 제보 2건에서 선택한 건만 이미지가 보이고 권한 없는 조회는 거부됨. 배포 버전과 결과 기록 |
| P1-1 | 충돌 | [#280](https://github.com/360-degree-parallax/debut/pull/280)에서 DEV 버튼 이동·검색 변경만 최신 main과 비교. [#282](https://github.com/360-degree-parallax/debut/pull/282) 화면 지도 보존 | 가로폰·PC에서 탭과 끌기 구분, 화면 밖 이동 방지, 검색 후 닫기와 재진입 확인 |
| P1-2 | 보류 | [#237](https://github.com/360-degree-parallax/debut/pull/237)에서 데뷔 전후 주간표 전환을 최신 코드로 재현. 인계 당시 실패한 밸런스 기준 1건 재측정 | 같은 시드·기간·판수의 전략별 결과와 실패 원인, 채택 여부 기록 |
| P1-3 | 결정 대기 | 관리자 전용 store-gacha 분류를 유지할지 정리할지 결정 | 유지 시 진입 불가 사유 명시, 제거 시 관리자 지도와 DB·화면 지도 건수 일치 |
| P2-1 | 선행 작업 대기 | [#237](https://github.com/360-degree-parallax/debut/pull/237) 방향 결정 후 [#238](https://github.com/360-degree-parallax/debut/pull/238) 자작곡 변경만 분리 검토 | 공백기 진입·제작·활동 복귀·저장 복원에서 곡과 참여자 기록 확인 |
| P2-2 | 대조 대기 | 아래 과거 PR 14건을 담당 파일별로 대조 | 각 건에 반영 근거, 남은 변경, 보류 사유 중 해당 내용 기록. 종료는 별도 판단 |

## main에 들어온 범위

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

## 검토 대기열

[열린 PR](https://github.com/360-degree-parallax/debut/pulls) 17건을 관리 문서 PR 생성 전에 집계했다. [#280](https://github.com/360-degree-parallax/debut/pull/280)은 화면 지도와 DEV 기능을 분리해 검토한다. [#237](https://github.com/360-degree-parallax/debut/pull/237) 위에 [#238](https://github.com/360-degree-parallax/debut/pull/238)이 쌓여 있어 두 건 모두 일괄 병합을 피한다. [인계 이슈 [#256](https://github.com/360-degree-parallax/debut/issues/256)](https://github.com/360-degree-parallax/debut/issues/256)을 함께 본다.

| 과거 PR 14건 | 먼저 비교할 내용 |
|---|---|
| [#63](https://github.com/360-degree-parallax/debut/pull/63) · [#128](https://github.com/360-degree-parallax/debut/pull/128) · [#129](https://github.com/360-degree-parallax/debut/pull/129) · [#178](https://github.com/360-degree-parallax/debut/pull/178) · [#179](https://github.com/360-degree-parallax/debut/pull/179) | 첫 휴무, 첫 주 타이머와 LINK, HOME, 출석을 현재 첫 주 동선과 비교 |
| [#138](https://github.com/360-degree-parallax/debut/pull/138) · [#149](https://github.com/360-degree-parallax/debut/pull/149) · [#160](https://github.com/360-degree-parallax/debut/pull/160) · [#186](https://github.com/360-degree-parallax/debut/pull/186) | VN 통합, PULSE 교정, 관계 이벤트, 첫 정산 이후 LINK와 주말 연결 확인 |
| [#189](https://github.com/360-degree-parallax/debut/pull/189) · [#200](https://github.com/360-degree-parallax/debut/pull/200) · [#209](https://github.com/360-degree-parallax/debut/pull/209) | 통합 바이블과 매니저 외형, 주간 카드 원화의 실제 연결 확인 |
| [#220](https://github.com/360-degree-parallax/debut/pull/220) · [#221](https://github.com/360-degree-parallax/debut/pull/221) | POST 대조·게시 확인과 VN 선택지·판정 창의 현재 동작 비교 |

[열린 이슈](https://github.com/360-degree-parallax/debut/issues) 4건은 작업 인계 [#256](https://github.com/360-degree-parallax/debut/issues/256), 에셋 우편함 [#259](https://github.com/360-degree-parallax/debut/issues/259)·[#260](https://github.com/360-degree-parallax/debut/issues/260), 협업 테스트 [#252](https://github.com/360-degree-parallax/debut/issues/252)다. 버그 수 집계에는 사용하지 않는다.

## 갱신 방법

1. 작업 시작 시 [담당 범위](game/docs/claims.md)와 열린 PR을 확인한다. 표에 담당자와 PR을 붙이고, 결정 변경은 결정 기록에 연결한다.
2. 병합하면 기준 SHA와 변경 근거를 갱신한다. 운영 작업은 배포 버전과 재현 결과를 받은 뒤 완료 처리한다.
3. 검수 기록은 ‘화면 ID / 기기·저장 상태 / 조작 / 기대 결과 / 실제 결과 / 수정 PR / 재검수’ 순으로 남긴다. 개인 정보와 비공개 이미지는 제외한다.
4. 이 표의 완료 수와 분모를 함께 갱신한다. 새 점검 주기를 시작하면 완료 근거를 main 반영 표로 옮긴다.

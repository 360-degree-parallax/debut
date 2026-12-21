# DEBUT 프로젝트 관리

《데뷔만 시키고 퇴사하겠습니다》 · 2026-12-21 KST · [main bda118e7](https://github.com/360-degree-parallax/debut/commit/bda118e7c87f1da8b8d62223991c49bbe9542e11)

**현재 단계는 웹 시험판의 핵심 경험을 처음부터 끝까지 검증하는 단계로 본다.** 주간 편성·메신저·평가 화면은 main에서 함께 다룰 수 있다. 가장 큰 미확인 구간은 데뷔한 뒤 첫 활동을 마치고 공백기를 거쳐 다음 앨범을 준비할 때까지다. 그동안 내 선택이 팀과 멤버에게 남았다고 느낄 수 있는지가 다음 제작 판단의 기준이다.

[시험판](https://360-degree-parallax.github.io/debut/play/) · [제작 기준 5종](00-bible/README.md) · [데이터](01-database/README.md) · [결정 기록](06-decisions/decision-log.md) · [담당 범위](game/docs/claims.md) · [인계](09-handoff/README.md)

## 제작 진행판

[24건 직접 점검과 증빙](05-validation/production-1221/README.md) · [#287](https://github.com/360-degree-parallax/debut/pull/287) · 기존 71건에 14건을 추가했다. 10건은 외부 환경이나 증빙이 더 필요하다. 각 기준은 동일 비중이며 세 칸을 모두 확인하면 산출물 한 건으로 센다.

| 분야 | 확인/전체 | 확인율 | 보류·진행 | 미확인 | 산출물 충족 |
|---|---:|---:|---:|---:|---:|
| [기획](#work-1) | 13/15 | 86.7% | 2 | 0 | 4/5 |
| [개발](#work-2) | 18/18 | 100.0% | 0 | 0 | 6/6 |
| [디자인](#work-3) | 18/18 | 100.0% | 0 | 0 | 6/6 |
| [시나리오·아트](#work-4) | 16/18 | 88.9% | 2 | 0 | 5/6 |
| [사운드·운영](#work-5) | 10/15 | 66.7% | 0 | 5 | 2/5 |
| [BM·출시](#work-6) | 10/15 | 66.7% | 0 | 5 | 3/5 |
| **전체** | 85/99 | 85.9% | 4 | 10 | 26/33 |

**읽는 법** · ✓는 명시한 규칙·구현·검사 코드 또는 결과가 main에 있다. △는 보류 또는 진행 중이다. ?는 해당 범위의 결과를 확인하지 못했다. 검사 코드를 작성한 것과 그 검사를 실행해 통과한 것은 별도로 본다. 마지막 열은 확인한 근거 또는 미확인 항목의 관련 경로다.

제작 근거 확인율은 71.7%에서 85.9%로 바뀌었다. 이번에 확인한 항목에는 검수 결과표 작성도 포함한다. 결함 수정, 전체 개발 공수, 실기기 완주율은 별도로 추적한다.

**남은 미확인 10건** · 음원별 권리와 실기기 음량 2건, 운영 DB·첨부 조회·외부 차단 3건, 계정·구매 복원 2건, 스토어 최종 소재·양대 마켓 제출 3건이다. 기존 진행·보류 4건은 공백기 주간표 2건과 B15 2건이다.

**검수에서 발견한 문제** · DEV 실행 시 작은 가로 화면의 제안 문구가 넘쳤다. 출시 빌드 4규격에서는 재현되지 않았다. 기본 도구는 관계 선택에서 멈춰 검증용 복사본으로 측정했다. [조건과 결과](05-validation/production-1221/README.md)를 참고한다.

<a id="work-1"></a>

### 기획

| 산출물 | ① | ② | ③ | 확인 | 근거·관련 경로 |
|---|---|---|---|---:|---|
| 01 주간·커리어 범위 | ✓ 평일 세 블록 | ✓ 개인 연습 유지 | ✓ 데뷔 뒤 24개월 | 3/3 | [01-game.md](00-bible/01-game.md) |
| 02 평가·경제 수치 | ✓ 데뷔 평가 기준 | ✓ 연장 완화값 | ✓ 회사 수입·비용 값 | 3/3 | [rules.json](game/config/rules.json) |
| 03 공백기 주간표 통합 | ✓ 통합안 작성 | △ 기존 주간표로 통합 | △ 잔여 밸런스 기준 해소 | 1/3 | [README.md](09-handoff/README.md) · [#237](https://github.com/360-degree-parallax/debut/pull/237) |
| 04 최신 3전략 비교 | ✓ 전략·시드·분모 기준 | ✓ 현행 버전 3전략 실측 | ✓ 자금·수상·실패 비교표 | 3/3 | [01-game.md](00-bible/01-game.md) · [balance-plan.md](08-spec/systems/balance-plan.md) · [검증](05-validation/production-1221/README.md) |
| 05 평가 재도전 | ✓ 미달·연장 테스트 작성 | ✓ 재평가 날짜 산식 | ✓ 재편성부터 재평가까지 실행 기록 | 3/3 | [dec117.test.ts](game/tests/dec117.test.ts) · [opening.ts](game/src/core/opening.ts) · [검증](05-validation/production-1221/README.md) |

<a id="work-2"></a>

### 개발

| 산출물 | ① | ② | ③ | 확인 | 근거·관련 경로 |
|---|---|---|---|---:|---|
| 06 주간 편성·주말 | ✓ 평일 배정 | ✓ 개인 연습 설정 | ✓ 주말 한 화면과 VN | 3/3 | [#230](https://github.com/360-degree-parallax/debut/pull/230) · [#242](https://github.com/360-degree-parallax/debut/pull/242) |
| 07 LINK 답장 제어 | ✓ 같은 방 수신 보류 | ✓ 기존 이력 유지 | ✓ 다음 날 중복 수신 방지 검사 | 3/3 | [link-casual-delivery.test.ts](game/tests/link-casual-delivery.test.ts) · [#272](https://github.com/360-degree-parallax/debut/pull/272) |
| 08 POST 회신 기한 | ✓ 라이브 주간 기한 | ✓ 읽음·UID 유지 검사 | ✓ 만료·거절 건 제외 검사 | 3/3 | [hand.ts](game/src/core/hand.ts) · [post-weekly-fan.test.ts](game/tests/post-weekly-fan.test.ts) |
| 09 제보 이미지 | ✓ 제보 전 캡처 | ✓ 미리보기·선택 첨부 | ✓ 관리자 상세 조회 구현 | 3/3 | [Feedback.tsx](game/src/ui/Feedback.tsx) · [#281](https://github.com/360-degree-parallax/debut/pull/281) |
| 10 DEV 도구 | ✓ 손잡이 끌기 | ✓ 버튼 검색 | ✓ 닫기 시 필터 초기화 | 3/3 | [DevPanel.tsx](game/src/dev/DevPanel.tsx) · [#284](https://github.com/360-degree-parallax/debut/pull/284) |
| 11 이전 저장 복원 | ✓ 버전 변환 경로 | ✓ 내보내기·가져오기 | ✓ 구버전·신규 저장 장부와 진행일 대조 | 3/3 | [save.ts](game/src/core/save.ts) · [검증](05-validation/production-1221/README.md) |

<a id="work-3"></a>

### 디자인

| 산출물 | ① | ② | ③ | 확인 | 근거·관련 경로 |
|---|---|---|---|---:|---|
| 12 UX·BX 기준 | ✓ 화면 위계 | ✓ FANLIGHT 색상·표현 | ✓ 저장·결과 화면 기준 | 3/3 | [04-ux-bx.md](00-bible/04-ux-bx.md) |
| 13 화면 지도 | ✓ 47개 분류 등록 | ✓ 39장 실화면 연결 | ✓ 대표 7개와 미연결 1개 구분 | 3/3 | [screens.md](01-database/screens.md) · [user-flow.md](game/docs/plans/user-flow.md) |
| 14 전체 메뉴 | ✓ 세 묶음 배치 | ✓ 잠긴 항목 표시 | ✓ 닫기·이동 연결 | 3/3 | [StatusBar.tsx](game/src/ui/StatusBar.tsx) · [#274](https://github.com/360-degree-parallax/debut/pull/274) |
| 15 평가 화면 | ✓ 월말·데뷔 전체 장면 | ✓ 판정 근거 펼치기 | ✓ 연장 안내 분기 | 3/3 | [EvalScene.tsx](game/src/ui/EvalScene.tsx) · [#276](https://github.com/360-degree-parallax/debut/pull/276) |
| 16 가로 4규격 비교 | ✓ 4개 규격 정의 | ✓ 동일 장면 4규격 캡처 세트 | ✓ 겹침·잘림 결과표 | 3/3 | [04-ux-bx.md](00-bible/04-ux-bx.md) · [layout-check.mjs](game/tools/layout-check.mjs) · [검증](05-validation/production-1221/README.md) |
| 17 연출 조작 검수 | ✓ 회차 제목 건너뛰기 검사 코드 | ✓ 연속 탭 중복 입력 결과 | ✓ 건너뛴 뒤 복귀·보상 대조 | 3/3 | [layout-check.mjs](game/tools/layout-check.mjs) · [검증](05-validation/production-1221/README.md) |

<a id="work-4"></a>

### 시나리오·아트

| 산출물 | ① | ② | ③ | 확인 | 근거·관련 경로 |
|---|---|---|---|---:|---|
| 18 인물 기준 | ✓ 첫 팀 설정 | ✓ 호칭·화법 | ✓ 매니저 기본 외형 | 3/3 | [02-character.md](00-bible/02-character.md) · [#284](https://github.com/360-degree-parallax/debut/pull/284) |
| 19 집필 기준 | ✓ 기준 원고 | ✓ 문장 검수 원칙 | ✓ 사건 발생·회수 조건 | 3/3 | [03-scenario.md](00-bible/03-scenario.md) |
| 20 업무 배경 | ✓ 업무별 배정 | ✓ 영역별 대체 배경 | ✓ 미지정 시 처리 규칙 | 3/3 | [scene-map.json](game/data/scene-map.json) |
| 21 B15 후속 제작 | ✓ 도입 원고 | △ 선택·결과 원고 | △ 원화 연결 | 1/3 | [bond-scenes.json](game/data/bond-scenes.json) · [05-art.md](00-bible/05-art.md) |
| 22 네 멤버 약속 대사 | ✓ 약속 미룸·수습 검사 사례 | ✓ 네 명 이행·불이행 대사 대조표 | ✓ 인물별 정보·말투 검수 결과 | 3/3 | [bond-scenes.test.ts](game/tests/bond-scenes.test.ts) · [03-scenario.md](00-bible/03-scenario.md) · [검증](05-validation/production-1221/README.md) |
| 23 B09 노출·해금 | ✓ 대기실 컷 연결 | ✓ 사진첩·이전 저장 복원 검사 코드 | ✓ 실화면 첫 노출·LINK 재진입 확인 | 3/3 | [bond-scenes.json](game/data/bond-scenes.json) · [bond-scenes.test.ts](game/tests/bond-scenes.test.ts) · [검증](05-validation/production-1221/README.md) |

<a id="work-5"></a>

### 사운드·운영

| 산출물 | ① | ② | ③ | 확인 | 근거·관련 경로 |
|---|---|---|---|---:|---|
| 24 음원 운용 | ✓ 상황별 목록 | ✓ 반복 재생 정보 | ✓ 볼륨·페이드 설정 | 3/3 | [bgm.json](game/data/bgm.json) · [bgm.ts](game/src/ui/bgm.ts) |
| 25 비공개 관리자 | ✓ 접수 목록·상세 | ✓ 상태 관리 | ✓ Access 접근 제한 구성 | 3/3 | [README.md](game/infra/feedback/admin/README.md) · [#278](https://github.com/360-degree-parallax/debut/pull/278) |
| 26 출시 권리표 | ✓ 곡별 파일 목록 | ✓ 작곡·사용 샘플 출처 기재 | ? 곡별 사용 조건·출시 크레딧 대조 | 2/3 | [README.md](game/public/audio/README.md) · [검증](05-validation/production-1221/README.md) · [출시 후 점검](game/docs/audio-post-release.md) |
| 27 음량 복귀 검수 | ✓ 통화 상황 분기 | ✓ 저장 볼륨 읽기 | ? 통화·VN·홈 실기기 음량 대조 | 2/3 | [bgm.ts](game/src/ui/bgm.ts) · [검증](05-validation/production-1221/README.md) |
| 28 운영 이미지 검증 | ? 운영 DB·Worker 적용 이력 | ? 선택·미선택 제보 조회 증빙 | ? 외부 비인증 차단 결과 | 0/3 | [#281](https://github.com/360-degree-parallax/debut/pull/281) · [README.md](game/infra/feedback/admin/README.md) · [검증](05-validation/production-1221/README.md) |

<a id="work-6"></a>

### BM·출시

| 산출물 | ① | ② | ③ | 확인 | 근거·관련 경로 |
|---|---|---|---|---:|---|
| 29 출시 빌드 명령 | ✓ 타입 검사 선행 | ✓ release 모드 지정 | ✓ 해당 버전 출시 빌드 성공 기록 | 3/3 | [package.json](game/package.json) · [검증](05-validation/production-1221/README.md) |
| 30 상품 권한표 | ✓ 패스 즉시·일별 지급 규칙 | ✓ 무료·유료 차감 순서 검사 | ✓ 본편·계정별 소유권 통합표 | 3/3 | [wallet.ts](game/src/core/wallet.ts) · [wallet.test.ts](game/tests/wallet.test.ts) · [검증](05-validation/production-1221/README.md) |
| 31 계정·구매 복원 | ✓ 로컬 영구 해금 복원 검사 코드 | ? 로그인 전후 소유권 대조 | ? 재설치 후 실제 구매 복원 | 1/3 | [wallet.test.ts](game/tests/wallet.test.ts) · [Shop.tsx](game/src/ui/Shop.tsx) · [검증](05-validation/production-1221/README.md) |
| 32 DEV 차단 | ✓ 출시 모드 패널 로딩 차단 | ✓ 주소로 DEV 진입 차단 조건 | ✓ 출시 산출물에서 직접 진입 시험 | 3/3 | [App.tsx](game/src/ui/App.tsx) · [main.tsx](game/src/main.tsx) · [검증](05-validation/production-1221/README.md) |
| 33 스토어 제출 | ? 소개문·스크린샷 최종본 | ? iOS 제출 내역 | ? Android 제출 내역 | 0/3 | [README.md](game/README.md) · [검증](05-validation/production-1221/README.md) |

갱신할 때는 산출물 번호와 열 번호를 함께 사용한다. 예를 들어 32③은 출시 빌드 DEV 진입 시험이다. 근거를 연결하고 행·분야·전체 합계를 갱신한다. 아래 13개 분야와 운영 점검표는 같은 작업을 다른 관점으로 보여 주므로 합산하지 않는다.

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
| <a id="area-9"></a>사운드 | [개발 안내](game/README.md)에 상황별 BGM 전환과 음원 관리 방식 기재 | 홈 → 통화 → VN → 홈에서 곡 겹침·복귀 음량 확인. 기본 12곡 보관본 대조 완료. [30개 음향 비교](game/docs/audio-post-release.md)에서 후보 확인 후 원본 악기표와 출시 고지 대조 | [Codex #290](https://github.com/360-degree-parallax/debut/pull/290) |
| <a id="area-10"></a>엔진·세이브 | [검사·빌드 명령](game/package.json)과 제보 통합 검사 기록 존재 | v16 → v17 초기 저장 비교 완료. 장기 저장으로 확대. 진행일, 잔액, 선택, 해금과 보상 횟수가 같아야 함 | 미배정 |
| <a id="area-11"></a>플랫폼·운영 | 웹 시험판과 iPhone 홈 화면 실행 안내 존재. 제보 이미지 코드 병합 | 브라우저와 설치 실행에서 저장 이전·화면 회전·키보드 복귀 확인. 운영 제보 증빙은 하단 표에 연결 | 미배정 |
| <a id="area-12"></a>BM·계정 | STORE 출석·상품 기준 존재. 실결제·계정 연동·구매 복원은 미확인 | 권한표 작성 완료. 로그인 전후와 재설치 때 소유권·잔여량·중복 지급을 대조 | 미배정 |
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
| P1-1 | 구현 반영 | [#284](https://github.com/360-degree-parallax/debut/pull/284)의 이동·검색을 실기기에서 확인 | 탭과 끌기 구분, 화면 경계와 필터 초기화 확인 |
| P1-2 | 보류 | [#237](https://github.com/360-degree-parallax/debut/pull/237)에서 데뷔 전후 주간표 전환을 최신 코드로 재현. 인계 당시 실패한 밸런스 기준 1건 재측정 | 같은 시드·기간·판수의 전략별 결과와 실패 원인, 채택 여부 기록 |
| P1-3 | 결정 대기 | 관리자 전용 store-gacha 분류를 유지할지 정리할지 결정 | 유지 시 진입 불가 사유 명시, 제거 시 관리자 지도와 DB·화면 지도 건수 일치 |
| P2-1 | 선행 작업 대기 | [#237](https://github.com/360-degree-parallax/debut/pull/237) 방향 결정 후 [#238](https://github.com/360-degree-parallax/debut/pull/238) 자작곡 변경만 분리 검토 | 공백기 진입·제작·활동 복귀·저장 복원에서 곡과 참여자 기록 확인 |
| P2-2 | 대조 대기 | 남은 과거 PR을 담당 파일별로 대조 | 각 건에 반영 근거, 남은 변경, 보류 사유 중 해당 내용 기록. 종료는 별도 판단 |

### main에 들어온 범위

| 영역 | 확인한 변경 | 근거 |
|---|---|---|
| 주간 운영 | 평일 3블록과 개인 연습, 주말 이틀과 매니저의 방, 개인 기력 폐지 | [#230](https://github.com/360-degree-parallax/debut/pull/230) · [#242](https://github.com/360-degree-parallax/debut/pull/242) · [#277](https://github.com/360-degree-parallax/debut/pull/277) |
| 화면 | 전체 메뉴 3개 그룹, 짧은 가로 화면 주간표 겹침 수정, 월말·데뷔 평가 전체 화면 | [#274](https://github.com/360-degree-parallax/debut/pull/274) · [#275](https://github.com/360-degree-parallax/debut/pull/275) · [#276](https://github.com/360-degree-parallax/debut/pull/276) · [#279](https://github.com/360-degree-parallax/debut/pull/279) |
| 대화와 팬 활동 | 첫 LINK 수신·답장, 답장 전 일상 톡 보류, 팬 라이브 POST 회신 기한 | [#270](https://github.com/360-degree-parallax/debut/pull/270) · [#271](https://github.com/360-degree-parallax/debut/pull/271) · [#272](https://github.com/360-degree-parallax/debut/pull/272) · [#273](https://github.com/360-degree-parallax/debut/pull/273) |
| 제작 기준 | 바이블 5종 통합, DB와 레퍼런스 분리, 제보 키 9건 수정 | [#282](https://github.com/360-degree-parallax/debut/pull/282) |
| 제보 | 접수·비공개 관리자, 창을 열기 전 화면 자동 캡처, 선택 첨부와 관리자 상세 조회 | [#278](https://github.com/360-degree-parallax/debut/pull/278) · [#281](https://github.com/360-degree-parallax/debut/pull/281) |

[검증 기록](05-validation/production-1221/README.md) · 로컬 제보 13건 통과, 출시 빌드·DEV 차단 확인. 운영 제보는 별도 검증이 필요하다.

### 화면 검수 범위

47개 분류 = 실화면 39장 + 대표 화면 연결 7개 + 미연결 1개. 대표 연결은 주간표·주말·평가·LINK·PULSE·POST·STORE다. [뽑기](game/docs/plans/user-flow.md#view-store-gacha)는 게임에 진입 경로가 없다. 캡처 수로 플레이 검수율을 계산하지 않는다.

### 검토 대기열

[실시간 열린 PR](https://github.com/360-degree-parallax/debut/pulls)을 우선 확인한다. 집계 시점의 검토 대상은 [#237](https://github.com/360-degree-parallax/debut/pull/237) 주간표 통합과 그 위에 쌓인 [#238](https://github.com/360-degree-parallax/debut/pull/238) 자작곡, [#128](https://github.com/360-degree-parallax/debut/pull/128) 첫 주 타이머, [#160](https://github.com/360-degree-parallax/debut/pull/160) 관계, [#186](https://github.com/360-degree-parallax/debut/pull/186) 정산·주말, [#220](https://github.com/360-degree-parallax/debut/pull/220) POST 대조다. [인계 이슈 #256](https://github.com/360-degree-parallax/debut/issues/256)과 최신 변경을 함께 본다.

[열린 이슈](https://github.com/360-degree-parallax/debut/issues) 4건은 작업 인계 [#256](https://github.com/360-degree-parallax/debut/issues/256), 에셋 우편함 [#259](https://github.com/360-degree-parallax/debut/issues/259)·[#260](https://github.com/360-degree-parallax/debut/issues/260), 협업 테스트 [#252](https://github.com/360-degree-parallax/debut/issues/252)다. 버그 수 집계에는 사용하지 않는다.

## 5. 갱신 방법

1. 작업 시작 시 [담당 범위](game/docs/claims.md)와 열린 PR을 확인한다. 표에 담당자와 PR을 붙이고, 결정 변경은 결정 기록에 연결한다.
2. 병합하면 기준 SHA와 변경 근거를 갱신한다. 운영 작업은 배포 버전과 재현 결과를 받은 뒤 완료 처리한다.
3. 플레이 검수 결과는 [마일스톤 판정표](MILESTONES.md)에 기록하고, 수정이 필요한 경우 이 문서의 해당 분야에 작업 PR을 연결한다.
4. 이 표의 완료 수와 분모를 함께 갱신한다. 새 점검 주기를 시작하면 완료 근거를 main 반영 표로 옮긴다.

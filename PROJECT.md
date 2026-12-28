# DEBUT 프로젝트 관리

2026-12-28 · Codex · codex/source-bibles · [추가 대조](02-reference/source-followup.md)에서 보류한 98건을 재조사해 공개 근거가 있는 78건을 반영하고 20건을 삭제. [바이블](00-bible/README.md)과 [근거 자료](02-reference/README.md)를 정리하고 평일 편성 설명을 구현에 맞춤. 제작물 추가·삭제가 없어 완료 수와 분모 유지.

[이전 제작 기록](WORK-HISTORY.md#production)

《데뷔만 시키고 퇴사하겠습니다》 · 2026-12-21 KST · [main 055a7b0f](https://github.com/360-degree-parallax/debut/commit/055a7b0fa57b0214f05fd859076c31a2429117b6)

**현재 단계는 웹 시험판의 핵심 경험을 처음부터 끝까지 검증하는 단계로 본다.** 주간 편성·메신저·평가 화면은 main에서 함께 다룰 수 있다. 첫 주말은 두 경로로 통과했다. 일반 앨범은 준비부터 결산까지 화면으로 확인했다. 자작곡도 다음 앨범 결산까지 확인했다. 첫 이용자 관찰과 운영 이미지 접수 복구가 남았다. 그동안 내 선택이 팀과 멤버에게 남았다고 느낄 수 있는지가 다음 제작 판단의 기준이다.

[시험판](https://360-degree-parallax.github.io/debut/play/) · [제작 기준 5종](00-bible/README.md) · [데이터](01-database/README.md) · [결정 기록](06-decisions/decision-log.md) · [담당 범위](game/docs/claims.md) · [인계](09-handoff/README.md)

[작업 순서](BACKLOG.md) · [원고·에셋](CONTENT.md) · [결함·검수](QA.md) · [출시 계획](#release-plan)

2026-12-21 · Codex #302 · [가상 OTT](00-bible/01-game.md#ott)와 [시안 10종](04-scenario/content-series-1221.md) 채택 기록. 원고 연결과 화면 검수 전으로 제작 진행판 수량·판정 유지.

## 제작 진행판

#305 · 첫 팀 원고 80건과 대본 154편을 연결했다. [234건 검수표](05-validation/series-234.md)에서 제보 동선과 재현 조건을 확인한다. [재편성 실측](05-validation/series-234.md)에서 전후 각 48판을 비교했다. [#308 조건부 276건](05-validation/conditional-276.md)은 게임 연결 후 24판을 검증했다. 검수 모수 510건, 기존 제작판 87/99·27/33 유지. 첫 이용자 관찰 판정은 유지한다.

[24건 직접 점검과 증빙](05-validation/production-1221/README.md) · [#287](https://github.com/360-degree-parallax/debut/pull/287) · 기존 71건에 14건을 추가했고, [#289](https://github.com/360-degree-parallax/debut/pull/289) 병합 기준으로 주간표 2건을 더 확인했다. 10건은 외부 환경이나 증빙이 더 필요하다. 각 기준은 동일 비중이며 세 칸을 모두 확인하면 산출물 한 건으로 센다.

| 분야 | 확인/전체 | 확인율 | 보류·진행 | 미확인 | 산출물 충족 |
|---|---:|---:|---:|---:|---:|
| [기획](#work-1) | 15/15 | 100.0% | 0 | 0 | 5/5 |
| [개발](#work-2) | 18/18 | 100.0% | 0 | 0 | 6/6 |
| [디자인](#work-3) | 18/18 | 100.0% | 0 | 0 | 6/6 |
| [시나리오·아트](#work-4) | 16/18 | 88.9% | 2 | 0 | 5/6 |
| [사운드·운영](#work-5) | 10/15 | 66.7% | 0 | 5 | 2/5 |
| [BM·출시](#work-6) | 10/15 | 66.7% | 0 | 5 | 3/5 |
| **전체** | 87/99 | 87.9% | 2 | 10 | 27/33 |

**읽는 법** · ✓는 명시한 규칙·구현·검사 코드 또는 결과가 main에 있다. △는 보류 또는 진행 중이다. ?는 해당 범위의 결과를 확인하지 못했다. 검사 코드를 작성한 것과 그 검사를 실행해 통과한 것은 별도로 본다. 마지막 열은 확인한 근거 또는 미확인 항목의 관련 경로다.

제작 근거 확인율은 85.9%에서 87.9%로 바뀌었다. 이번에 확인한 항목에는 검수 결과표 작성도 포함한다. 결함 수정, 전체 개발 공수, 실기기 완주율은 별도로 추적한다.

**남은 미확인 10건** · 음원별 권리와 실기기 음량 2건, 운영 DB·첨부 조회·외부 차단 3건, 계정·구매 복원 2건, 스토어 최종 소재·양대 마켓 제출 3건이다. 진행·보류는 B15 2건이다.

**검수에서 발견한 문제** · DEV 실행 시 작은 가로 화면의 제안 문구가 넘쳤다. 출시 빌드 4규격에서는 재현되지 않았다. 기본 도구는 관계 선택에서 멈춰 검증용 복사본으로 측정했다. [조건과 결과](05-validation/production-1221/README.md)를 참고한다.

<a id="work-1"></a>

### 기획

| 산출물 | ① | ② | ③ | 확인 | 근거·관련 경로 |
|---|---|---|---|---:|---|
| 01 주간·커리어 범위 | ✓ 평일 하루씩 편성 | ✓ 개인 연습 유지 | ✓ 데뷔 뒤 24개월 | 3/3 | [01-game.md](00-bible/01-game.md) |
| 02 평가·경제 수치 | ✓ 데뷔 평가 기준 | ✓ 연장 완화값 | ✓ 회사 수입·비용 값 | 3/3 | [rules.json](game/config/rules.json) |
| 03 공백기 주간표 통합 | ✓ 통합안 작성 | ✓ 기존 주간표로 통합 | ✓ 경제 검증 11건 통과 | 3/3 | [#289](https://github.com/360-degree-parallax/debut/pull/289) · [검사](game/tests/money-balance.test.ts) |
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
| 12 UX·BX 기준 | ✓ 화면 위계 | ✓ FANLIGHT 어두운 톤(DEC-209) | ✓ 저장·결과 화면 기준 | 3/3 | [04-ux-bx.md](00-bible/04-ux-bx.md) |
| 13 화면 지도 | ✓ 42개 분류 등록 | ✓ 34장 실화면 연결 | ✓ 대표 7개와 미연결 1개 구분 | 3/3 | [screens.md](01-database/screens.md) · [user-flow.md](game/docs/plans/user-flow.md) |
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
| 26 출시 권리표 | ✓ 곡별 파일 목록 | ✓ 작곡·사용 샘플 출처 기재 | ? 곡별 사용 조건·출시 크레딧 대조 | 2/3 | [README.md](game/public/audio/README.md) · [검증](05-validation/production-1221/README.md) |
| 27 음량 복귀 검수 | ✓ 통화 상황 분기 | ✓ 저장 볼륨 읽기 | ? 통화·VN·홈 실기기 음량 대조 | 2/3 | [bgm.ts](game/src/ui/bgm.ts) · [검증](05-validation/production-1221/README.md) |
| 28 운영 이미지 검증 | ? 운영 DB·Worker 적용 이력 | ? 선택·미선택 제보 조회 증빙 | ? 외부 비인증 차단 결과 | 0/3 | #301 [자작곡·제보 실측](05-validation/field-1221.md) 첨부 거부 · [#281](https://github.com/360-degree-parallax/debut/pull/281) · [README.md](game/infra/feedback/admin/README.md) · [검증](05-validation/production-1221/README.md) |

<a id="work-6"></a>

### BM·출시

| 산출물 | ① | ② | ③ | 확인 | 근거·관련 경로 |
|---|---|---|---|---:|---|
| 29 출시 빌드 명령 | ✓ 타입 검사 선행 | ✓ release 모드 지정 | ✓ 해당 버전 출시 빌드 성공 기록 | 3/3 | [package.json](game/package.json) · [검증](05-validation/production-1221/README.md) |
| 30 상품 권한표 | ✓ 패스 즉시·일별 지급 규칙 | ✓ 무료·유료 차감 순서 검사 | ✓ 본편·계정별 소유권 통합표 | 3/3 | [wallet.ts](game/src/core/wallet.ts) · [wallet.test.ts](game/tests/wallet.test.ts) · [검증](05-validation/production-1221/README.md) |
| 31 계정·구매 복원 | ✓ 로컬 영구 해금 복원 검사 코드 | ? 로그인 전후 소유권 대조 | ? 재설치 후 실제 구매 복원 | 1/3 | [wallet.test.ts](game/tests/wallet.test.ts) · Shop.tsx(구 경로 `game/src/ui/Shop.tsx`) · [검증](05-validation/production-1221/README.md) |
| 32 DEV 차단 | ✓ 출시 모드 패널 로딩 차단 | ✓ 주소로 DEV 진입 차단 조건 | ✓ 출시 산출물에서 직접 진입 시험 | 3/3 | [App.tsx](game/src/ui/App.tsx) · [main.tsx](game/src/main.tsx) · [검증](05-validation/production-1221/README.md) |
| 33 스토어 제출 | ? 소개문·스크린샷 최종본 | ? iOS 제출 내역 | ? Android 제출 내역 | 0/3 | [README.md](game/README.md) · [검증](05-validation/production-1221/README.md) |

갱신할 때는 산출물 번호와 열 번호를 함께 사용한다. 예를 들어 32③은 출시 빌드 DEV 진입 시험이다. 근거를 연결하고 행·분야·전체 합계를 갱신한다. 아래 13개 분야와 운영 점검표는 같은 작업을 다른 관점으로 보여 주므로 합산하지 않는다.

**2026-12-21 · Codex [#298](https://github.com/360-degree-parallax/debut/pull/298)** · [서술 실측](05-validation/narration-1221.md)에 따라 첫 팀 나레이션의 성명을 통일했다. 기존 원고 표기 보강으로 제작 수량 유지. 다음은 작은 화면에서 지문과 원화 전환 확인이다.
**2026-12-21 · Codex [#295](https://github.com/360-degree-parallax/debut/pull/295)** · [관계 25편 검수](05-validation/bond-review-1221.md) 후 초안 21편 교정. 기존 산출물 보강으로 집계 유지. 다음은 멤버별 거리감 재시도와 회복 화면 확인이다.

## 1. 관리 범위

**이 문서**에서 13개 제작 분야의 현황, 다음 산출물, 담당자와 운영 이슈를 갱신한다. **[MILESTONES.md](MILESTONES.md)**에서 첫 출근부터 2주년 공연까지의 통과 여부, 저장 조건과 재검수 기록을 관리한다. 구간별 통과 수는 그 문서에만 기록한다.

## 2. 분야별 제작 현황

‘병합’은 main 반영, ‘자료 확인’은 원고·설정·데이터 존재, ‘미확인’은 이번 조사에서 실행 근거가 부족한 상태다. 각 행은 해당 분야의 다음 산출물까지 추적한다.

| 분야 | 현재 확인한 것 | 다음 산출물과 판단 기준 | 담당·작업 PR |
|---|---|---|---|
| <a id="area-1"></a>게임 기획 | 월간 과제, 주간 목표, 평일 편성, 주말과 평가가 [운영 규칙](00-bible/01-game.md)에 정리됨 | 초반 4주 선택표. 지난주와 같은 편성을 반복한 이유가 전략인지 선택지 부족인지 기록 | [배정안 A3·A4](BACKLOG.md) |
| <a id="area-2"></a>성장·경제 | [규칙 수치](game/config/rules.json)와 [이전 시뮬레이션](08-spec/systems/balance-plan.md) 존재 | 동일 시드 3전략 비교표. 데뷔일 중앙값, 실패 수, 자금 부족 주수, 첫 1위와 수상률을 분모와 함께 기재 | [배정안 A2·C2](BACKLOG.md) |
| <a id="area-3"></a>앨범·활동 | [활동 데이터](game/data/activity.json)에 방송 5개, 시상 2개, 예능 3개, 업무 17개 항목 | 첫 앨범과 두 번째 앨범 비교표. 콘셉트·참여자·일정의 차이가 반응과 수익에 남는지 확인 | [배정안 A1·A2](BACKLOG.md) |
| <a id="area-4"></a>캐릭터·시나리오 | [인물 기준](00-bible/02-character.md), [집필 기준](00-bible/03-scenario.md), [관계 대본](game/data/bond-scenes.json) 존재 | 네 명 각각 약속 이행·불이행 후 첫 대사를 나란히 검토. 당사자가 보지 못한 정보, 반복 대사, 미회수 분기를 표시 | [배정안 C1·C3](BACKLOG.md) |
| <a id="area-5"></a>LINK·PULSE·POST | 첫 연락, 답장 대기, 제안 기한 개선 병합 | 제안 수락 → 참여 → 검수 보류 → 게시 → 팬 반응을 한 건으로 추적. 취소한 일정의 후일담과 중복 게시가 없어야 함 | [배정안 C1·D2](BACKLOG.md) |
| <a id="area-6"></a>UX·정보 구조 | [화면 지도](game/docs/plans/user-flow.md)와 [화면 DB](01-database/screens.md) 연결 | 첫 주·본편 동일 과업의 탭 수, 되돌아간 위치, 저장 복귀 지점 비교. 마감 전 보류 원고를 다시 찾을 수 있어야 함 | [배정안 C5·D1](BACKLOG.md) |
| <a id="area-7"></a>BX·UI·모션 | [FANLIGHT 어두운 톤](00-bible/04-ux-bx.md) 기준과 HOME·메뉴·평가 개편 확인 | HOME·주간표·VN·결산 4장면 비교 시트. 버튼 위계, 긴 이름과 대사, 연출 중 중복 입력과 건너뛰기 확인 | [배정안 C5](BACKLOG.md) |
| <a id="area-8"></a>원화·도트·배경 | [ART](00-bible/05-art.md)와 [업무 배경 매핑](game/data/scene-map.json) 존재. B09 대본은 대기실 컷을 호출하며 B15는 원화 연동 보류 | 장면 ID별 승인본·실제 표시·저장 복귀·LINK 해금 대조표. B09는 이전 인계와 현행 지시가 달라 화면 확인 후 재제작 여부 결정 | [배정안 C3](BACKLOG.md) |
| <a id="area-9"></a>사운드 | [개발 안내](game/README.md)에 상황별 BGM 전환과 음원 관리 방식 기재 | 홈 → 통화 → VN → 홈에서 곡 겹침·복귀 음량 확인. 사용 음원별 출처 및 출시 사용 범위 기록 | [배정안 C4·C5](BACKLOG.md) |
| <a id="area-10"></a>엔진·세이브 | [검사·빌드 명령](game/package.json)과 제보 통합 검사 기록 존재 | v16 → v17 초기 저장 비교 완료. 장기 저장으로 확대. 진행일, 잔액, 선택, 해금과 보상 횟수가 같아야 함 | [배정안 A6](BACKLOG.md) |
| <a id="area-11"></a>플랫폼·운영 | 웹 시험판과 iPhone 홈 화면 실행 안내 존재. 제보 이미지 코드 병합. 제보 버튼은 게임 위에 띄우고 드래그로 이동. 화면 폭 유지와 회전·열기·닫기 검사 추가 | 브라우저와 설치 실행에서 저장 이전·화면 회전·키보드 복귀 확인. 운영 제보 증빙은 하단 표에 연결 | [배정안 A5](BACKLOG.md) |
| <a id="area-12"></a>BM·계정 | STORE 출석·상품 기준 존재. 실결제·계정 연동·구매 복원은 미확인 | 권한표 작성 완료. 로그인 전후와 재설치 때 소유권·잔여량·중복 지급을 대조 | [배정안 C6·C8](BACKLOG.md) |
| <a id="area-13"></a>출시·유입 | 시험판 링크와 출시 빌드 명령 존재. 스토어 제출 상태 미확인 | 출시 대상 기기, 소개 영상·스크린샷, 고객지원, 데이터 처리 안내, 음원·이미지 권리, 출시 빌드의 DEV 접근 여부를 점검 | [배정안 C7](BACKLOG.md) |

## 3. 제작 순서 제안

- **P0** 기획·개발이 [첫 주](MILESTONES.md#m1)와 [데뷔 이후 첫 활동](MILESTONES.md#m4)의 저장을 준비하고 진행 차단과 정산 오류부터 분리한다.
- **P1** 같은 저장을 디자인·아트·사운드 검수에 활용한다. [장기 플레이](MILESTONES.md#m5) 실측을 바탕으로 밸런스와 추가 원고의 우선순위를 정한다.
- **P2** 플랫폼과 상품 범위를 정하고 권한표를 확정한 뒤 출시 빌드에서 설치·복원·결제·고객지원 동선을 점검한다.

## 4. 개발·운영 상세

2026-12-25 · Codex · [#384](https://github.com/360-degree-parallax/debut/pull/384) 2026-12-25 배포 · [UX1 진행·복귀](game/docs/ux1.md) · 밤 HOME에서 오늘 마감과 미응답 장면을 먼저 안내한다. 새 질문의 주별 중복을 막고 저장된 진행 중 질문에서 다시 멈춘다. 기존 산출물 보강으로 제작 집계 유지.

### 운영·PR 점검표

[통합 백로그](BACKLOG.md)에서 종료 수와 담당을 갱신한다. 이전 P0-1은 A5, P1-1은 C5, P1-2는 C2, P1-3은 D1, P2-1은 A1·A2로 이관했다. P2-2는 기존 PR 정리로 종료했다.
기존 #238의 작업실 카드 S03과 #289의 전용 검사 23건에 이어 #293에서 진입 누락을 수정했다. [재검 결과](QA.md)에서 주간표 화면과 발매 이후 자동 진행을 구분한다.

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

42개 분류 = 실화면 34장 + 대표 화면 연결 7개 + 미연결 1개. 대표 연결은 주간표·주말·평가·LINK·PULSE·POST·STORE다. [뽑기](game/docs/plans/user-flow.md#view-store-gacha)는 게임에 진입 경로가 없다. 캡처 수로 플레이 검수율을 계산하지 않는다.

### 검토 대기열

[실시간 열린 PR](https://github.com/360-degree-parallax/debut/pulls)을 우선 확인한다. 기존 대기열에서 [#237](https://github.com/360-degree-parallax/debut/pull/237) 주간표와 [#238](https://github.com/360-degree-parallax/debut/pull/238) 자작곡은 #289로 통합했다. #128·#160·#186·#220은 브랜치를 보존하고 닫았다.

[열린 이슈](https://github.com/360-degree-parallax/debut/issues) 4건은 작업 인계 [#256](https://github.com/360-degree-parallax/debut/issues/256), 에셋 우편함 [#259](https://github.com/360-degree-parallax/debut/issues/259)·[#260](https://github.com/360-degree-parallax/debut/issues/260), 협업 테스트 [#252](https://github.com/360-degree-parallax/debut/issues/252)다. 버그 수 집계에는 사용하지 않는다.

## 5. 갱신 방법

1. 작업 시작 시 [담당 범위](game/docs/claims.md)와 열린 PR을 확인한다. 표에 담당자와 PR을 붙이고, 결정 변경은 결정 기록에 연결한다.
2. 병합하면 기준 SHA와 변경 근거를 갱신한다. 운영 작업은 배포 버전과 재현 결과를 받은 뒤 완료 처리한다.
3. 플레이 검수 결과는 [마일스톤 판정표](MILESTONES.md)에 기록하고, 수정이 필요한 경우 이 문서의 해당 분야에 작업 PR을 연결한다.
4. 이 표의 완료 수와 분모를 함께 갱신한다. 새 점검 주기를 시작하면 완료 근거를 main 반영 표로 옮긴다.

<a id="release-plan"></a>

## 6. 기능별 제작 근거와 1부 범위

2026-12-21 · #301 [자작곡·제보 실측](05-validation/field-1221.md)에서 Q02 종료, Q03 운영 첨부 실패로 28번 유지. [컴백·공연 재검](05-validation/season-1221.md) 기준 제작 87/99, [본편](MILESTONES.md) 19/20, 통과 4/5. [첫 팀 32판](05-validation/play-1221.md)에서 연습 위주 첫 평가 미달은 인기 부족으로 확인했다. 공연 점수 검사를 수정했다. 첫 평가 미달 후 한 달 현장 전환 시 적자 주가 55→2로 줄었다. 게임 수치는 유지한다.

숫자는 위 산출물 번호, C는 [실측 원고](CONTENT.md), G는 [게임 기준](00-bible/01-game.md)이다. 각 칸에 해당 기능의 구체적인 근거가 하나 이상 있으면 1, ?는 해당 단계의 통합 근거 부족으로 0이다. QA는 해당 구간 전체 통과나 운영 증빙이 필요하다. 8개 대표 흐름의 근거 분포이며 작업 공수나 출시 확률로 환산하지 않는다.

| 흐름 | 기획 | 디자인 | 개발 | 콘텐츠 | QA | 확인 |
|---|---|---|---|---|---|---:|
| 첫 출근·편성 | 01 | 13 | 06 | C 튜토리얼 | ? M1 | 4/5 |
| 첫 주말·복귀 | 01 | 13 | 06 | [주말](game/data/weekend-scenes.json) | M2 통과 | 5/5 |
| 평가·데뷔 | 05 | 15 | 05 | [월말](game/data/month-report.json) | M3 통과 | 5/5 |
| 앨범·공백기 | 03 | 13 | #289 | [작업실](game/data/studio-scenes.json) | M4 통과 | 5/5 |
| LINK·PULSE·POST | G | 13 | 07·08 | C LINK | M4 통과 | 5/5 |
| 관계·후일담 | 18 | 23 | 23 | C 관계 | M5 통과 | 5/5 |
| 2주년 공연·결산 | G | ? | [진입 조건](game/src/core/one-song.ts) | [공연 원고](game/data/one-song.json) | M5 통과 | 4/5 |
| 상점·구매 복원 | 30 | 상점(구 경로 `game/src/ui/Shop.tsx`) | 31 | 상품 문구(구 경로 `game/data/shop-ui.json`) | ? Q06 | 4/5 |
| 근거 확인 | 8/8 | 7/8 | 8/8 | 8/8 | 6/8 | 37/40 |

**1부 출시 제안** — 첫 출근부터 데뷔 준비를 거쳐 데뷔 후 24개월과 2주년 공연까지. 첫 팀 4인, 주간 편성, 평가·재도전, 앨범·활동·공백기·정산·컴백, 관계 반응, 기본 LINK·PULSE·POST, 저장·복귀를 포함한다. 준비 기간은 24개월에서 제외한다.

- 내부 알파는 웹·게스트·모의 상품으로 검증한다. 외부 모집 전 PM이 지원 채널과 계정 이전 경로를 확정한다.
- 판매 전 본편 유료화 시점, 로그인 방식, AI 자유대화와 패스 동시 출시 여부를 결정한다. AI는 비용·안전·장애 시 미차감, 유료 상품은 C6 복원 검증까지 공개 판매 보류를 권한다. 기본 대본 대화는 유지한다.
- 재계약 시즌·새 팀·BLOOM 확장은 후속 후보로 보존한다. B15 채택과 관리자 전용 분류는 각각 C3·D1에서 결정한다. 기존 DEC 변경이나 출시일 확정은 없다.

## 7. 일정과 위험

T는 내부 검수 착수 주다. 주차는 인력·기기 확보를 가정한 검토 시점이다. 통과 증빙이 부족하면 다음 단계 진입과 모집 일정을 미룬다.

| 단계 | 목표 시점 | 종료 근거 | 위험 발생 시 담당과 대응 |
|---|---|---|---|
| Alpha | T~T+1주 | A1~6 결과, M1~4 통과 | 개발이 저장 오류·작업실 차단부터 수정 |
| 비공개 Alpha | +2주 | 첫 이용자 5명 목표, 도움 없이 첫 편성한 인원과 이탈 지점 기록 | UX가 반복 막힘 수정 후 새 이용자로 재검 |
| Beta | +3~4주 | M5 포함 20/20, 월별 공백·관계 검토 | 기획이 누락 결말·보상부터 재검 |
| 비공개 Beta | +5주 | 채널별 복원·기기 QA, 고지·비용 검토 | 운영이 미검증 상품·채널 제외안 제출 |
| RC | +6주 이후 | S0·S1 잔여 0, 버전 고정, 복구 연습, 제출 자료 승인 | 개발이 이전 빌드와 저장 호환성 재검 |
| 출시 | 채널 승인 후 | C7 채널별 승인·설치·첫 저장 확인 | PM이 장애 채널 확대 중단 |
| 라이브 | 당일·1일·7일·30일 | 장애·유입·비용과 다음 패치 기록 | 운영이 재발 건을 QA에 재등록 |

## 8. 비용과 운영

[상품 설정](game/config/rules.json)의 chatPacks 가격과 보너스 포함 지급량을 사용한다. 아래는 전량 사용, 1장당 응답 1회, 가상 공제율 20%, 응답당 20원인 예시다. 실제 계약·청구·세금·환불은 미확인이다. 응답 원가는 입력·출력 토큰별 단가와 재시도·필터 비용을 합쳐 성공 응답 수로 나눈다.

| 가격 | 지급량 | 가상 공제 후 | AI 비용 | 고정비 전 잔액 |
|---:|---:|---:|---:|---:|
| 3,000 | 40 | 2,400 | 800 | 1,600 |
| 10,000 | 140 | 8,000 | 2,800 | 5,200 |
| 30,000 | 440 | 24,000 | 8,800 | 15,200 |
| 50,000 | 770 | 40,000 | 15,400 | 24,600 |

월 예시로 서버·DB·전송 5만원, 이미지 3만원, 음악 2만원, 무료 응답 5천 회 10만원을 잡으면 월 부담은 20만원이다. 1만원 상품만 1인 1회 구매하면 39명부터 이 비용을 충당한다. 월 이용자 1,000명에서 전환 1%·3%·5%일 때 각각 −148,000원·−44,000원·+60,000원이다. 인건비·본편 수입은 제외했다. 응답당 52원을 넘으면 최대 묶음부터 잔액이 음수가 된다. 패스·출석 지급과 실제 사용량을 포함해 C8에서 다시 계산한다.

- 모집 전 홍보 담당이 첫 편성·멤버 답장·앨범 결과를 보여 주는 가로 캡처와 짧은 영상을 준비한다. 유입 채널별 방문→시작→첫 편성→첫 금요일→첫 컴백을 동일 유입 집단으로 비교한다.
- 운영 담당이 버전·SHA·저장 버전·채널·변경점·알려진 문제·이전 빌드·문의 경로를 배포마다 남긴다. 음원·폰트·외부 리소스가 바뀌면 해당 버전의 고지와 배포 파일을 대조한다.
- 문의는 익명 접수 번호로 중복을 묶고 Q03 권한을 확인한다. S0는 즉시 확대 중단→영향 공지→저장 사본 보존→호환 시 이전 빌드 복귀, 호환 불가 시 수정 빌드 검증→복구 공지 순서로 처리한다.
- D+1에 저장 실패·구매 누락, D+7에 첫 주 이탈·재방문·문의, D+30에 컴백 도달·결제 전환·응답 원가를 분자와 분모로 기록한다. 측정 수단이 없는 지표는 미수집으로 남긴다.

## 2026-12-21 · [출시 전 점검 #306](05-validation/local-release-1221.md)

P0 4/6 · P1 1/11 · P2 0/5. 태건 반복 원고 해결. 패스는 전량 사용 시 손익 재검토가 필요하다. 스토어 소개와 화면 3종은 초안이다.

- 2026-12-21 · #313 [첫 금요일](05-validation/friday-main.md) 자유 편성에서 현수막 원고와 공개·보관 후속 복구. 기존 제작물 연결 수정으로 87/99, 27/33, 근거 37/40 유지.

## 2026-12-21 · #315 [주차별 프롤로그](05-validation/weekly-prologue.md)

첫 주에 몰린 원고를 본편 1~7주에 나눴다. #313의 태건 첫 인사는 5주 금요일로 이동했다. 6주 토요일과 7주 일요일에는 주말 일정과 LINK를 연결한다. 제작판 87/99, 완료 27/33, 근거 37/40 유지.

- codex/life-01 · 미병합 · 팬레터와 일반 게시물 위임 · 평일 저녁 운영에서 자동 처리를 전환합니다. 사진과 위험 글을 자동 승인하지 않습니다. 기존 합계 및 플레이 판정 유지.

- codex/life-02 · 미병합 · 트레이너 상담과 훈련 적성 · 저녁 상담으로 훈련 적성을 확인하면 해당 방식의 성장량만 한 번 보정합니다. 기존 합계 및 플레이 판정 유지.

- codex/life-03 · 미병합 · 주간 편성안 비교와 지난주 활동 복사 · 일정 메뉴에서 현재안을 보관하고 본업·체력·지출을 비교합니다. 지난주 활동은 비어 있는 칸에만 제안합니다. 기존 합계 및 플레이 판정 유지.

- codex/life-04 · 미병합 · 합동 연습과 경쟁·갈등 중재 · 선택한 두 사람의 관계에 따라 함께 연습하거나 갈등을 조정합니다. 기존 합계 및 플레이 판정 유지.

- codex/life-05 · 미병합 · 센터 선발과 무대 파트 분배 · 개인·더블·공개 선발과 주간 편중 반응을 연결합니다. 현장 성장 보정은 훈련 적성과 중복하지 않습니다. 기존 합계 및 플레이 판정 유지.

- codex/life-06 · 미병합 · 개인 약속 변경과 2주 뒤 회상 · 사흘 약속과 한 차례 변경, 이행·불참·누설에 따른 신뢰 변화와 후속 회상을 저장합니다. 기존 합계 및 플레이 판정 유지.

- codex/life-07 · 미병합 · 평가와 자금·체력 위기 회복 경로 · 잔액 부족 시 외부 보조, 저체력 회복과 평가 미달 후 취약 과목 보충을 선택합니다. 기존 합계 및 플레이 판정 유지.

- codex/life-08 · 미병합 · 멤버별 저녁 장소와 주말 외출 · 체력과 날짜에 따른 방문·혼자 쉬기, 플레이어가 개입하지 않은 토요일 외출을 기록합니다. 기존 합계 및 플레이 판정 유지.

- codex/life-09 · 미병합 · 네 멤버의 개인 목표와 후일담 · 목표 상담, 사흘 뒤 방향 선택, 일주일 뒤 결과 확인으로 진행합니다. 신뢰와 체력에 따라 거절할 수 있습니다. 기존 합계 및 플레이 판정 유지.

- codex/life-10 · 미병합 · 멤버 원본 게시물과 경쟁 팀 대응 · 실제 공개한 글을 한 번 소개하고 최근 순위표의 다른 팀과 합동 챌린지 또는 단독 라이브를 선택합니다. 기존 합계 및 플레이 판정 유지.

- codex/life-11 · 미병합 · 면담과 현장 정보 수집 · 출처와 날짜를 기록하고 신뢰가 쌓인 멤버의 추가 상담을 엽니다. 기존 합계 및 플레이 판정 유지.

- codex/life-12 · 미병합 · 매니저 전문 분야와 휴가 · 분야별 수업과 주간 전문 활동, 피로 회복을 추가합니다. 개인 지출은 회사 장부와 분리합니다. 기존 합계 및 플레이 판정 유지.

- codex/life-13 · 미병합 · 활동 주기별 정산·팬미팅·공연·재계약 · 활동 주기와 달성 조건을 확인하고 주기당 한 번만 해당 활동을 실행합니다. 기존 합계 및 플레이 판정 유지.

- codex/life-14 · 미병합 · 기념일과 실제 사진 회상 · 입사·데뷔 기념일에 그때까지 보관한 사진의 날짜와 멤버를 사용합니다. 사진이 없으면 별도 기록을 남깁니다. 기존 합계 및 플레이 판정 유지.

- codex/life-15 · 미병합 · 그룹·회사·개인 결산과 회차 도감 · 연말과 마지막 장면에 기기별 결산 도감을 추가합니다. 읽은 안내 장면은 선택이 없는 경우에만 건너뜁니다. 기존 합계 및 플레이 판정 유지.

# DEBUT 후속 기획 백로그

2026-12-16에 등록한 30개 검토 과제다. 번호는 이 문서 안에서만 쓰며 우선순위는 기획 검토 순서다. [개발 로드맵](../06-decisions/roadmap.md)과 [사용자 결정 기록](../06-decisions/decision-log.md)을 함께 확인한다.

## 먼저 검토할 묶음 — 01 HOME과 02 멤버 터치

플레이어가 HOME에 돌아왔을 때 **지금 결정할 일 하나와 멤버의 상태**를 알아보고, 대화 후 하던 일정으로 돌아올 수 있는지 본다. 모바일 가로와 웹에서 같은 시간·같은 네 멤버·같은 일정으로 비교한다. 세 안은 모두 검토 중이다.

| 안 | 첫 화면 | 멤버를 누르면 | 확인할 점 |
|---|---|---|---|
| A 캐릭터 중심 | 큰 인물과 오늘의 결정 | 표정과 말풍선으로 반응 | 다른 세 멤버에게도 쉽게 접근하는가 |
| B 공간 중심 | 네 명이 각자 행동하는 연습실 | 그 자리에서 대화 | 작은 화면에서도 행동과 터치 대상이 구분되는가 |
| C 혼합형 | 공간에서 멤버 선택 | 큰 일러스트와 대화 후 같은 공간 복귀 | 전환이 일정 확인을 늦추지 않는가 |

C는 추천안이다. 월요일 아침, 합동 연습 직후, 컨디션 저하, 관계 심화·갈등, 컴백 준비, 데뷔 후를 비교한다. 예를 들어 연습 직후 준희가 물을 마시고, 갈등 중인 두 사람이 떨어져 있는 모습을 검토한다. 실제 상태 데이터와 연결 가능한 사례만 구현 범위로 넘긴다.

## 과제 목록

상태는 이 문서의 후속 기획에만 적용한다. 이미 있는 기능의 구현률과 구분한다. 착수 시 담당과 관련 PR을 마지막 열에 남기고 검토 대기 → 기획 중 → 검토 요청 → 확정 순으로 갱신한다. 확정 시 채택 근거와 원문을 연결한다. 보류 시 재개 조건을 적는다.

### P0 · 핵심 플레이 경험

| 번호 | 과제 | 다음에 결정할 것 | 기획 상태 |
|---|---|---|---|
| 01 | HOME 메인 화면 | 시간대별 공간과 멤버 배치, 오늘의 결정 한 가지를 보여줄 위치 | 검토 대기 · Codex · [#159](https://github.com/360-degree-parallax/debut/pull/159) |
| 02 | 멤버 터치 인터랙션 | 컨디션과 관계에 따른 반응, 반복 터치, 대화 종료 후 복귀 | 검토 대기 · Codex · [#159](https://github.com/360-degree-parallax/debut/pull/159) |
| 03 | 통합 알림 | LINK·SNS·일정·사건의 우선순위와 읽음, 원래 화면 복귀 | [검토 요청](entry-feedback.md) · Codex · [#159](https://github.com/360-degree-parallax/debut/pull/159) · [#163](https://github.com/360-degree-parallax/debut/pull/163) |
| 04 | 비주얼노벨 화면 | 대사창·표정·선택지·로그·장면 전환과 수동 진행 | 검토 대기 · Codex · [#159](https://github.com/360-degree-parallax/debut/pull/159) |
| 05 | 관계 변화 연출 | 호감·신뢰 변화와 관계 해금을 언제 어떻게 알릴지 | [검토 요청](entry-feedback.md) · Codex · [#159](https://github.com/360-degree-parallax/debut/pull/159) · [#163](https://github.com/360-degree-parallax/debut/pull/163) |
| 06 | 세이브·로드 | 자동 저장, 수동 슬롯, 진행 중 장면을 불러올 기준 | 검토 대기 · Codex · [#159](https://github.com/360-degree-parallax/debut/pull/159) · 엔진 가안 Claude [#165](https://github.com/360-degree-parallax/debut/pull/165) |
| 07 | 타이틀·게임 진입 | 첫 시작과 복귀의 로딩·모션·이어하기 동선 | [검토 요청](entry-feedback.md) · Codex · [#159](https://github.com/360-degree-parallax/debut/pull/159) · [#163](https://github.com/360-degree-parallax/debut/pull/163) |

### P1 · 아이돌 매니지먼트

| 번호 | 과제 | 다음에 결정할 것 | 기획 상태 |
|---|---|---|---|
| 08 | 앨범 프로듀싱 | 기존 콘셉트 보드에 타이틀곡·센터·파트 배분을 연결하는 순서 | [검토 요청](management-review.md) · Codex · [#157](https://github.com/360-degree-parallax/debut/pull/157) · 엔진 가안 Claude [#165](https://github.com/360-degree-parallax/debut/pull/165) |
| 09 | 컴백 티저 | 콘셉트 포토·트랙리스트·티저의 공개 순서와 일정 변경 | [검토 요청](management-review.md) · Codex · [#157](https://github.com/360-degree-parallax/debut/pull/157) · 엔진 가안 Claude [#165](https://github.com/360-degree-parallax/debut/pull/165) |
| 10 | 음악방송 현장 | 대기실·사전 녹화·생방송 중 직접 개입할 사건과 자동 진행 범위 | [검토 요청](management-review.md) · Codex · [#157](https://github.com/360-degree-parallax/debut/pull/157) |
| 11 | 개인 활동 | 광고·화보·드라마 섭외와 팀 일정 충돌 시 선택과 장기 영향 | [검토 요청](management-review.md) · Codex · [#157](https://github.com/360-degree-parallax/debut/pull/157) · 엔진 가안 Claude [#165](https://github.com/360-degree-parallax/debut/pull/165) |
| 12 | 팬덤 성장 | 팬덤명·응원봉 해금과 팬 규모에 따른 문화 변화 | [검토 요청](management-review.md) · Codex · [#157](https://github.com/360-degree-parallax/debut/pull/157) |
| 13 | 콘서트 | 공연장·세트리스트·의상·좌석 판매를 실제 공연 결과에 연결 | [검토 요청](management-review.md) · Codex · [#157](https://github.com/360-degree-parallax/debut/pull/157) · 엔진 가안 Claude [#165](https://github.com/360-degree-parallax/debut/pull/165) |
| 14 | 매니저 커리어 | 승진·연봉 협상·사내 영향력(업무 위임은 2026-12-17 삭제, DEC-177) | [검토 요청](management-review.md) · Codex · [#157](https://github.com/360-degree-parallax/debut/pull/157) · 엔진 가안 Claude [#165](https://github.com/360-degree-parallax/debut/pull/165) |
| 15 | 회사 경영 | 제작비·투자·정산과 회사 성장에 따른 사옥 변화 | [검토 요청](management-review.md) · Codex · [#157](https://github.com/360-degree-parallax/debut/pull/157) · 엔진 가안 Claude [#165](https://github.com/360-degree-parallax/debut/pull/165) |

### P2 · 관계와 캐릭터

| 번호 | 과제 | 다음에 결정할 것 | 기획 상태 |
|---|---|---|---|
| 16 | 멤버별 관계 단계 | 단계별로 달라지는 행동과 열리는 활동 | 검토 대기 · Codex · [#160](https://github.com/360-degree-parallax/debut/pull/160) |
| 17 | AI 자유 대화 | 추천 답변·직접 입력, 참조할 기억, 호출 비용과 실패 시 대안 | 검토 대기 · Codex · [#160](https://github.com/360-degree-parallax/debut/pull/160) |
| 18 | 전화 | 수신·발신·부재중 전화와 통화 전용 사건의 재진입 | 검토 대기 · Codex · [#160](https://github.com/360-degree-parallax/debut/pull/160) |
| 19 | 선물 | 취향·소지품·기념일과 착용 후 반응 | 검토 대기 · Codex · [#160](https://github.com/360-degree-parallax/debut/pull/160) |
| 20 | 멤버 간 관계 | 둘만의 사건, 매니저 개입 여부, 갈등과 화해 조건 | 검토 대기 · Codex · [#160](https://github.com/360-degree-parallax/debut/pull/160) |
| 21 | 기념일 | 생일·데뷔 100일·첫 만남·계절 행사가 겹칠 때의 순서 | 검토 대기 · Codex · [#160](https://github.com/360-degree-parallax/debut/pull/160) |
| 22 | 멤버 개인 서사 | 네 명의 장기 목표와 관계 에피소드 진입·회수 조건 | 검토 대기 · Codex · [#160](https://github.com/360-degree-parallax/debut/pull/160) |
| 23 | 관계 심화 이후 | 개인 서사 완주 뒤 일상 변화와 기억 활용, 대화 반복 방지 | 검토 대기 · Codex · [#160](https://github.com/360-degree-parallax/debut/pull/160) |

### P3 · 수집과 장기 플레이

| 번호 | 과제 | 다음에 결정할 것 | 기획 상태 |
|---|---|---|---|
| 24 | 앨범 컬렉션 | 실제 발매 이력을 앨범별로 감상하는 방식 | 검토 대기 · [연동 조건](collection-season-review.md) · Codex · [#158](https://github.com/360-degree-parallax/debut/pull/158) · [#162](https://github.com/360-degree-parallax/debut/pull/162) · 엔진 가안 Claude [#165](https://github.com/360-degree-parallax/debut/pull/165) |
| 25 | 포토카드 | 멤버별 앞뒷면·친필 메시지·기존 등급 표시와 수집 경로 | [검토 요청](collection-season-review.md) · Codex · [#158](https://github.com/360-degree-parallax/debut/pull/158) · [#162](https://github.com/360-degree-parallax/debut/pull/162) |
| 26 | 의상 컬렉션 | 기존 옷장과 무대별 코디·착용 기록·세트 수집 연결 | 검토 대기 · [연동 조건](collection-season-review.md) · Codex · [#158](https://github.com/360-degree-parallax/debut/pull/158) · [#162](https://github.com/360-degree-parallax/debut/pull/162) · 엔진 가안 Claude [#165](https://github.com/360-degree-parallax/debut/pull/165) |
| 27 | 트로피 전시 | 첫 1위·신인상·본상 기록에서 시상 장면 다시 보기 | 검토 대기 · [연동 조건](collection-season-review.md) · Codex · [#158](https://github.com/360-degree-parallax/debut/pull/158) · [#162](https://github.com/360-degree-parallax/debut/pull/162) · 엔진 가안 Claude [#165](https://github.com/360-degree-parallax/debut/pull/165) |
| 28 | 시즌 결산 | 1·2주년의 선택 기록과 관계 하이라이트 선정 | [검토 요청](collection-season-review.md) · Codex · [#158](https://github.com/360-degree-parallax/debut/pull/158) · [#162](https://github.com/360-degree-parallax/debut/pull/162) |
| 29 | 본편 이후 생활 | 2주년 공연 다음 날 같은 저장에서 이어갈 활동과 관계 | [검토 요청](collection-season-review.md) · Codex · [#158](https://github.com/360-degree-parallax/debut/pull/158) · [#162](https://github.com/360-degree-parallax/debut/pull/162) |
| 30 | 차기 시즌 | 신규 그룹 담당 시 기존 멤버 재회와 경력 계승 범위 | [검토 요청](collection-season-review.md) · Codex · [#158](https://github.com/360-degree-parallax/debut/pull/158) · [#162](https://github.com/360-degree-parallax/debut/pull/162) |

## 기존 작업과의 경계

- [LINK 인계](../09-handoff/ux-20261216/01-link.md)와 [공통 화면·STORE](../09-handoff/ux-20261216/02-shell.md)의 승인 흐름을 먼저 확인한다. 출석·보상·아이돌 유형·주사위·데뷔·첫 1위·목표 달성은 디자인 승인 완료다. 첫 정산은 개인과 전원 모두 B 클로즈업을 유지한다. 05의 관계 변화, 27의 전시는 별도 검토 대상이다.
- 작업자 2의 [소셜·수첩 범위](https://github.com/360-degree-parallax/debut/pull/147)와 03·09·12가 만나는 지점은 알림 목적지와 발행 조건이다. PULSE·BUZZ·SCOOP·POST와 수첩 상세는 해당 원문과 대조한다.
- 작업자 3의 [주간 운영 범위](https://github.com/360-degree-parallax/debut/pull/148)와 01·02·11·14가 만나는 지점은 일정 상태와 복귀 위치다. 주간표·주말 매니저의 방·금요일 LINK 약속 흐름은 담당 작업을 확인한다.
- 위 담당 범위는 등록 당시 기준이다. 착수 전 [작업 중 파일](../game/docs/claims.md)과 열린 PR, 현재 구현을 대조한다. 중복된 과제는 이 표에서 원문으로 연결한다.

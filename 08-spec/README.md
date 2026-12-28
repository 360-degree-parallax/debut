# 게임 사양

[운영 기준](../00-bible/01-game.md) · [관계 사양](05-relations.md) · [승인 대기](_check.md) · [설계 제안](../07-ideation/README.md)

시스템별 문서는 결정 당시의 선택지와 근거를 보존한다. 평일 편성은 [하루 단위](../game/src/core/week-blocks.ts)다. 매니저 기력, 계정 활력과 패스, AI 자유 대화와 대화권은 현행 기능에서 제외됐다([결정 기록](../06-decisions/decision-log.md) DEC-241·243 및 [기력 검사](../game/tests/no-manager-energy.test.ts)).

## systems/ 목록

### 루프
- [con-05-day-loop.md](systems/con-05-day-loop.md) — CON-05 Day 루프 — 하루 단위 · 지표로 진행을 제어 (가안)
- [첫 팀의 운영과 선택](design-theory/game-design.md#first-team-loop) · [주간 편성](../game/docs/plans/week-ac.md)
- [con-05-opening.md](systems/con-05-opening.md) — CON-05 시작 흐름 — 창업 · 캐스팅 · 첫 주 · 월말 노트북 (가안)
- [con-05-task-cards.md](systems/con-05-task-cards.md) — CON-05 하루 업무 카드 — 오전 · 오후 두 칸 + 남는 손패 (가안)
- [con-05-devices.md](systems/con-05-devices.md) — CON-05 화면 = 현실 물건 — 매니저의 업무폰 · 노트북 (기획 1차)
- [con-05-uxui.md](systems/con-05-uxui.md) — CON-05 UX · UI 방향 — 시장조사 기반 아이데이션 (가안)

### 관계
- [con-05-relations-axis-definitions.md](systems/con-05-relations-axis-definitions.md) — CON-05 관계 지표 상세 정의
- [con-05-relations-balance-longterm.md](systems/con-05-relations-balance-longterm.md) — CON-05 5년 관계 밸런스 검증 및 보정 추천
- [con-05-relations-balance.md](systems/con-05-relations-balance.md) — CON-05 관계 공통 시작값 및 밸런스
- [con-05-relations-bands.md](systems/con-05-relations-bands.md) — CON-05 관계 유형·부가 상태·단계
- [con-05-relations-decay.md](systems/con-05-relations-decay.md) — CON-05 관계 자연 변동률
- [con-05-relations-gameplay.md](systems/con-05-relations-gameplay.md) — CON-05 관계 시스템 실제 플레이 연동
- [con-05-relations-guard-revision.md](systems/con-05-relations-guard-revision.md) — CON-05 가드 보정 및 밸런스 v2
- [con-05-relations-interactions.md](systems/con-05-relations-interactions.md) — CON-05 관계 지표 상호작용
- [con-05-relations-memory.md](systems/con-05-relations-memory.md) — CON-05 기억 시스템
- [con-05-relations-oneliner-policy.md](systems/con-05-relations-oneliner-policy.md) — CON-05 관계 한줄평 출력 규칙
- [con-05-relations-simulation.md](systems/con-05-relations-simulation.md) — CON-05 관계 밸런스 시뮬레이션
- [con-05-relations-source-cleanup.md](systems/con-05-relations-source-cleanup.md) — CON-05 관계 자료 정리 — 개인화 보류·현행 지표 우선
- [con-05-relations-tag-names.md](systems/con-05-relations-tag-names.md) — CON-05 관계 꼬리표 명칭
- [con-05-relations-tags.md](systems/con-05-relations-tags.md) — CON-05 관계 꼬리표
- [con-05-relations-triggers.md](systems/con-05-relations-triggers.md) — CON-05 관계 상승·하락 조건 (가안)
- [con-05-oneliners.md](systems/con-05-oneliners.md) — CON-05 관계 한줄평 87개 데이터

### 활동 · 공백기
- [con-05-activity.md](systems/con-05-activity.md) — CON-05 활동기 — 데뷔 뒤 준비 · 활동 · 공백 순환
- [con-05-offseason-actions.md](systems/con-05-offseason-actions.md) — 공백기 행동 카드 데이터 사용 규칙
- [con-05-offseason-cards-merge.md](systems/con-05-offseason-cards-merge.md) — CON-05 공백기 카드 합치기 (DEC-106)
- [con-05-offseason-rules.md](systems/con-05-offseason-rules.md) — CON-05 공백기 규칙 — 과제 1 시간 전환
- [con-05-debut-album.md](systems/con-05-debut-album.md) — CON-05 데뷔 장면 · 포지션 / 앨범 · 콘셉트 고르기 (기획 초안)
- [con-05-concert.md](systems/con-05-concert.md) — CON-05 팬미팅 · 콘서트 (기획 초안)
- [con-05-overseas.md](systems/con-05-overseas.md) — CON-05 해외 활동 (기획 초안)
- [con-05-next-gen.md](systems/con-05-next-gen.md) — CON-05 세대교체 · 2기 (기획 초안)
- [con-05-sns.md](systems/con-05-sns.md) — CON-05 SNS · 팬 반응 — PULSE(공개) · BUZZ(팬 커뮤니티)

### 회사 · 매니저
- [con-05-manager-company.md](systems/con-05-manager-company.md) — CON-05 매니저 · 회사 · 관계 설계 (지금 기준)

### 캐릭터 · 목소리
- [con-05-character-schema.md](systems/con-05-character-schema.md) — CON-05 3급 글 스키마 — 공통 문장 틀 + 캐릭터 끼움 (기획 1차)
- [con-05-idol-growth-v2.md](systems/con-05-idol-growth-v2.md) — CON-05 7축 성장 및 포텐 연결 제안
- [con-05-idol-types-proposal.md](systems/con-05-idol-types-proposal.md) — CON-05 아이돌 역량 7축·유형 표시 제안
- [con-05-member-potential.md](systems/con-05-member-potential.md) — CON-05 멤버 바탕 지표 — 포텐 · 센스 · 기질 (2026-12-11)
- [첫 팀 인장과 외형](../04-scenario/first-team-character-bible.md#faces) · [인물과 사건 집필 기준](../04-scenario/scenario-writing-bible.md#first-week-continuity)
- [con-05-voice-card-integration.md](systems/con-05-voice-card-integration.md) — CON-05 화법 통합 Voice Card — 개발용 상세 가안
- [con-05-voice-card-rules.md](systems/con-05-voice-card-rules.md) — CON-05 지표 연동 Voice Card
- [con-05-voice-disposition-proposal.md](systems/con-05-voice-disposition-proposal.md) — CON-05 인물 고유 화법 지표 확장안
- [con-05-chat.md](systems/con-05-chat.md) — CON-05 채팅 — 선연락 엔진 (LINK 탭)

### 기타

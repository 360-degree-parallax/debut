# 09-handoff — 열린 인계

Codex ↔ Claude 인계 · 지시서 중 아직 열려 있는 것. 끝나면 지움(git 기록에 남음).
게임 화면 글 인계는 game/docs/text-handoff/.

## 시작 전에 확인할 것

- **구현 기준:** 최신 `main`과 [협업 지침](../AGENTS.md), [작업 중 파일](../game/docs/claims.md)을 먼저 확인한다. 시안·인계·열린 PR은 main에 반영됐다는 뜻이 아니다.
- **반영된 주간 운영(DEC-173):** 평일 3블록·개인 연습 설정·주말 2일·매니저 개인 기력 폐지는 [#230](https://github.com/360-degree-parallax/debut/pull/230), 주말 한 화면·평일 확정 안내·주말 VN은 [#242](https://github.com/360-degree-parallax/debut/pull/242)에서 병합됐다. [당시 지시서](weekly-ab.md)와 [조작 시안](weekly-ab.html)은 비교용이다.
- **통합** [#289](https://github.com/360-degree-parallax/debut/pull/289)에서 #237 주간표와 #238 자작곡을 함께 반영했다. 이전 브랜치는 보존하며 중복 병합하지 않는다. 경제 검사 11건 통과. 공백기 저장 후 발매까지 화면 검수는 남아 있다. [인계 이슈 #256](https://github.com/360-degree-parallax/debut/issues/256)
- **에셋 제작 인계 전:** [픽셀 에셋 바이블](../game/docs/assets/asset-plan-pixel-bible.md)과 [업무별 배경 연결](../game/data/scene-map.json)을 먼저 확인한다. 예를 들어 `scene/practice-room.webp`는 HOME과 연습 진행에서 공유한다. 후보는 게임 경로 밖에서 비교하고 채택 전에는 기존 파일을 덮어쓰지 않는다.

## 그 밖의 인계

- [본 순간이 팀이 된다](seen-moments/README.md) — 첫 4주 화면 기획서와 시안 13장. 칸별 편집을 없애고 요일 고르기의 「챙기기」와 아침 방 고르기로 옮기는 기획을 합침. **구현 1 ~ 3단계(칸별 편집 없애기)는 개발 진행 중**(DEC-340, Claude). 4 · 5단계는 제안이며 사용자 결정 3개 필요 (2026-12-25)
- [weekend-stories-draft.md](weekend-stories-draft.md) — 주말 「매니저의 방」 이야기 8편 초안 · Codex 재집필 8편 · 선택 16갈래와 재회 16갈래(게임 연결, 배포 시 적용, 2026-12-22)
- [asset-mailbox-claude-code.md](asset-mailbox-claude-code.md) — 에셋 우편함(이슈 #259 · #260) Claude Code 예약 답장 인계 (2026-12-18)
- [bond-cg-request.md](bond-cg-request.md) — 관계 장면 원화 요청 · B09 1컷(편성표와 다른 그림, 2026-12-18)
- [codex-incident-copy-review-handoff-2026-12-12.md](codex-incident-copy-review-handoff-2026-12-12.md) — 기존 사건 답장 검수 · Claude 인계
- [codex-instruction-member-types-2026-12-28.md](codex-instruction-member-types-2026-12-28.md) — Codex 지시서 — 팀원 성격 유형과 팀원끼리의 공통 글 (2026-12-28)
- [codex-instruction-late-game-2026-12-12.md](codex-instruction-late-game-2026-12-12.md) — Codex 지시서 — 후반 기획: 재계약 시즌 세부 · 라이벌 명단 (2026-12-12)
- [codex-oneliners-expansion-candidates-2026-12-12.md](codex-oneliners-expansion-candidates-2026-12-12.md) — 관계 한줄평 추가 후보 29종 — Claude 구조 요청

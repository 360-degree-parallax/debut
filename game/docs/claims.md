# 작업 중 파일 (겹침 막기)

Claude · Codex가 지금 고치는 파일을 적는다. 끝나면 줄을 지운다. 규칙은 AGENTS.md 「Codex ↔ Claude 협업」.

| 누가 | 기능 | 파일 | 시작 |
|---|---|---|---|
| Claude | 주간 일정 A+B · 매니저 기력 폐지(DEC-173, 브랜치 `claude/sweet-cannon-stx4qd`) | `src/core/week-blocks.ts` · `week-auto.ts` · `weekend.ts` · `week-plan.ts` · `studio.ts`(묶음 검사) · `src/ui/WeekBlocks.tsx` · `WeekRunSummary.tsx` · `WeekendPlanFor.tsx` · `week-run.ts` · `week-blocks.css` · `WeekGrid.tsx`(블록 진입) · `PersonalWeekend.tsx` · `HomeStudio.tsx`(이어 가기) · `DayHand.tsx`(하루 마치기 뒤 이어 가기) · `config/rules.json weekBlocks` | 2026-12-17 |
| Claude | 데뷔 뒤 주간표 하나로 · 공백기 주간 화면 삭제(DEC-179, 브랜치 `claude/post-debut-one-weekgrid`) | `src/core/week.ts`(삭제) · `src/ui/Week.tsx`(삭제) · `data/offseason.json`(삭제) · `model.ts` · `save.ts` · `hand.ts` · `chat.ts` · `day.ts` · `week-plan.ts` · `raising.ts` · `game.ts` · `App.tsx` · `config/rules.json offseason · chat` | 2026-12-18 |
| Claude | 공백기 멤버 프로듀싱(DEC-180, 브랜치 `claude/member-work-1218`) | 새 파일 `src/core/member-work.ts` · `data/member-work.json` · `tests/member-work.test.ts`, 몇 줄씩 `chat.ts` · `day.ts` · `game.ts` · `week-blocks.ts`(카드 한 장) · `concept.ts` · `album-shelf.ts` · `concert.ts` · `feed.ts` · `ShowDesk.tsx` · `Team.tsx` · `AlbumBoard.tsx` · `data/tasks.json` · `hand.json` · `config/rules.json memberWork` | 2026-12-18 |

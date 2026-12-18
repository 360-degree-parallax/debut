# 작업 중 파일 (겹침 막기)

Claude · Codex가 지금 고치는 파일을 적는다. 끝나면 줄을 지운다. 규칙은 AGENTS.md 「Codex ↔ Claude 협업」.

| 누가 | 기능 | 파일 | 시작 |
|---|---|---|---|
| Claude | 주간 일정 A+B · 매니저 기력 폐지(DEC-173, 브랜치 `claude/sweet-cannon-stx4qd`) | `src/core/week-blocks.ts` · `week-auto.ts` · `weekend.ts` · `week-plan.ts` · `studio.ts`(묶음 검사) · `src/ui/WeekBlocks.tsx` · `WeekRunSummary.tsx` · `WeekendPlanFor.tsx` · `week-run.ts` · `week-blocks.css` · `WeekGrid.tsx`(블록 진입) · `PersonalWeekend.tsx` · `HomeStudio.tsx`(이어 가기) · `DayHand.tsx`(하루 마치기 뒤 이어 가기) · `config/rules.json weekBlocks` | 2026-12-17 |
| Claude | 평일 확정 막힘 이유 표시 · 주말을 주간표 한 화면에 · 주말 VN 장면(브랜치 `claude/week-confirm-weekend-1218`) | `src/core/week-blocks.ts` · `weekend.ts` · `src/ui/WeekBlocks.tsx` · `WeekGrid.tsx` · `WeekendPlanFor.tsx` · `PersonalWeekend.tsx` · `week-blocks.css` · `weekend.css` · `data/weekend-scenes.json` · `config/rules.json weekBlocks.text` | 2026-12-18 |
| Claude | 데뷔 뒤 주간표 하나로 · 공백기 주간 화면 삭제(DEC-181, 브랜치 `claude/post-debut-one-weekgrid`) | `src/core/week.ts`(삭제) · `src/ui/Week.tsx`(삭제) · `data/offseason.json`(삭제) · `model.ts` · `save.ts` · `hand.ts` · `chat.ts` · `day.ts` · `week-plan.ts` · `raising.ts` · `game.ts` · `App.tsx` · `config/rules.json offseason · chat` | 2026-12-18 |

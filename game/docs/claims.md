# 작업 중 파일 (겹침 막기)

Claude · Codex가 지금 고치는 파일을 적는다. 끝나면 줄을 지운다. 규칙은 [협업·권한·병합](../../AGENTS.md#협업권한병합)을 따른다. 열린 PR에서 맡은 범위도 함께 확인한다.

| 누가 | 기능 | 파일 | 시작 |
|---|---|---|---|
| Claude · `claude/fandom-watch-1225`(#397) | 팬층 첫 조각(DEC-339) | `core/fan-watch.ts` · `core/fan-plan.ts` · `data/fan-watch.json` · `ui/FanWatch.tsx` · `ui/fan-watch.css` · 이어 붙인 자리(`core/feed.ts` · `core/fan-life.ts` · `ui/NotebookBook.tsx` · `ui/WeekBlocks.tsx` · `ui/WeekGrid.tsx` · `ui/WeekAC.tsx`) · `config/rules.json` `fanWatch` | 2026-12-25 |
| Claude · `claude/team-pairs-1225` | 둘이 정한 연습(인계 #374, #387 위에 쌓음) | `core/pair-practice.ts` · `data/pair-practice.json` · 이어 붙인 자리(`core/member-practice.ts` · `core/day.ts` · `core/chat.ts` · `core/week-plan.ts` · `core/morning-detail.ts` · `ui/PracticeLine.tsx` · `ui/WeekBlocks.tsx` · `ui/DayLights.tsx` · `ui/MorningDetail.tsx` · `ui/DayFlow.tsx`)와 검사 | 2026-12-25 |
| Claude · `claude/seen-stage-1225`(`claude/seen-stories-1225` 위) | 금요일 사진 · 첫 월말 평가의 마지막 장면(DEC-343 · 344, 인계 #369) | `core/album.ts` · `core/friday-bye.ts` · `core/month-eval.ts` · `core/seen-night.ts` · `ui/Snap.tsx` · `ui/MonthStage.tsx` · `ui/MonthEval.tsx` · `ui/FridayBye.tsx` · `ui/FirstWeekPhoto.tsx` · 관련 CSS와 검사 | 2026-12-25 |
| Claude · `claude/seen-stories-1225`(`claude/seen-schedule-1225` 위) | 직접 본 장면 · LINK 방문 약속(DEC-341 · 342, 인계 #368) | `data/seen-moments.json` · `core/seen.ts` · `core/seen-night.ts` · `core/life-night.ts` · `core/link-life.ts` · `ui/Life.tsx` · `ui/MorningDetail.tsx` · 저장 형식 35 | 2026-12-25 |
| Claude · `claude/team-growth-1225` | 멤버가 고른 연습(인계 #372) | `core/member-practice.ts` · `data/member-practice.json` · `ui/PracticeLine.tsx` · 이어 붙인 자리(`core/day.ts` · `core/chat.ts` · `core/week-plan.ts` · `ui/WeekBlocks.tsx` · `ui/WeekPick.tsx` · `ui/DayLights.tsx` · `ui/DayFlow.tsx` · `ui/TeamMembers.tsx`)와 검사 | 2026-12-25 |
| Claude | POST 「이번 주에 넣어 보기」(#370) | `game/src/core/offer-fit.ts` · `game/src/ui/OfferFit.tsx` · `offer-fit.css` · `Post.tsx` · `post-thread.tsx` · `data/post-ui.json` fit · `lazy.tsx` · `lazy-load.ts`(기다림 화면 멈춤) | 2026-12-25 |
| Claude | 촬영 현장 선택 · 같은 제작팀의 다음 의뢰(#371) | `game/src/core/shoot-partner.ts` · `data/shoot-partner.json` · `data/incidents.json` shoot_two_left · `day.ts` · `incidents.ts` · `post-thread.tsx` · `App.tsx` IncidentScene | 2026-12-25 |
| — | 이 표에 남아 있던 두 점유 항목은 병합 완료 | 열린 PR의 점유는 각 PR의 「맡은 범위」 참고 | — |

완료 근거: [#230](https://github.com/360-degree-parallax/debut/pull/230) · [#242](https://github.com/360-degree-parallax/debut/pull/242). 이 정리는 다른 열린 PR의 점유를 해제하지 않는다.

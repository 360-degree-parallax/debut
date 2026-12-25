# 작업 중 파일 (겹침 막기)

Claude · Codex가 지금 고치는 파일을 적는다. 끝나면 줄을 지운다. 규칙은 [협업·권한·병합](../../AGENTS.md#협업권한병합)을 따른다. 열린 PR에서 맡은 범위도 함께 확인한다.

| 누가 | 기능 | 파일 | 시작 |
|---|---|---|---|
| Claude · `claude/team-pairs-1225` | 둘이 정한 연습(인계 #374, #387 위에 쌓음) | `core/pair-practice.ts` · `data/pair-practice.json` · 이어 붙인 자리(`core/member-practice.ts` · `core/day.ts` · `core/chat.ts` · `core/week-plan.ts` · `core/morning-detail.ts` · `ui/PracticeLine.tsx` · `ui/WeekBlocks.tsx` · `ui/DayLights.tsx` · `ui/MorningDetail.tsx` · `ui/DayFlow.tsx`)와 검사 | 2026-12-25 |
| Claude · `claude/seen-stories-1225`(`claude/seen-schedule-1225` 위) | 직접 본 장면 · LINK 방문 약속(DEC-341 · 342, 인계 #368) | `data/seen-moments.json` · `core/seen.ts` · `core/seen-night.ts` · `core/life-night.ts` · `core/link-life.ts` · `ui/Life.tsx` · `ui/MorningDetail.tsx` · 저장 형식 35 | 2026-12-25 |
| Claude · `claude/team-growth-1225` | 멤버가 고른 연습(인계 #372) | `core/member-practice.ts` · `data/member-practice.json` · `ui/PracticeLine.tsx` · 이어 붙인 자리(`core/day.ts` · `core/chat.ts` · `core/week-plan.ts` · `ui/WeekBlocks.tsx` · `ui/WeekPick.tsx` · `ui/DayLights.tsx` · `ui/DayFlow.tsx` · `ui/TeamMembers.tsx`)와 검사 | 2026-12-25 |
| — | 이 표에 남아 있던 두 점유 항목은 병합 완료 | 열린 PR의 점유는 각 PR의 「맡은 범위」 참고 | — |

완료 근거: [#230](https://github.com/360-degree-parallax/debut/pull/230) · [#242](https://github.com/360-degree-parallax/debut/pull/242). 이 정리는 다른 열린 PR의 점유를 해제하지 않는다.

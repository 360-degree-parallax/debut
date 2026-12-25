# 작업 중 파일 (겹침 막기)

Claude · Codex가 지금 고치는 파일을 적는다. 끝나면 줄을 지운다. 규칙은 [협업·권한·병합](../../AGENTS.md#협업권한병합)을 따른다. 열린 PR에서 맡은 범위도 함께 확인한다.

| 누가 | 기능 | 파일 | 시작 |
|---|---|---|---|
| Claude · `claude/seen-stage-1225`(`claude/seen-stories-1225` 위) | 금요일 사진 · 첫 월말 평가의 마지막 장면(DEC-343 · 344, 인계 #369) | `core/album.ts` · `core/friday-bye.ts` · `core/month-eval.ts` · `core/seen-night.ts` · `ui/Snap.tsx` · `ui/MonthStage.tsx` · `ui/MonthEval.tsx` · `ui/FridayBye.tsx` · `ui/FirstWeekPhoto.tsx` · 관련 CSS와 검사 | 2026-12-25 |
| Claude · `claude/seen-stories-1225`(`claude/seen-schedule-1225` 위) | 직접 본 장면 · LINK 방문 약속(DEC-341 · 342, 인계 #368) | `data/seen-moments.json` · `core/seen.ts` · `core/seen-night.ts` · `core/life-night.ts` · `core/link-life.ts` · `ui/Life.tsx` · `ui/MorningDetail.tsx` · 저장 형식 35 | 2026-12-25 |
| Claude · `claude/seen-schedule-1225`(앞서 `claude/sleepy-dirac-92v60b`를 이어받음) | 칸별 편집 없애기 · 월요일은 큰 일정, 아침은 세부(DEC-319 · 320 · 340, 인계 #367) | `core/studio.ts` · `core/week-*.ts` · `core/company-slots.ts` · `core/morning-detail.ts` · `core/plan-tools.ts` · `ui/MorningDetail.tsx` · `ui/WeekAC.tsx` · `ui/WeekBlocks.tsx` · `ui/WeekPick.tsx` · `ui/DayLights.tsx` · `ui/HomeStudio.tsx` · 관련 CSS와 검사 | 2026-12-25 |
| — | 이 표에 남아 있던 두 점유 항목은 병합 완료 | 열린 PR의 점유는 각 PR의 「맡은 범위」 참고 | — |

완료 근거: [#230](https://github.com/360-degree-parallax/debut/pull/230) · [#242](https://github.com/360-degree-parallax/debut/pull/242). 이 정리는 다른 열린 PR의 점유를 해제하지 않는다.

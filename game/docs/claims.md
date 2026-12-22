# 작업 중 파일 (겹침 막기)

Claude · Codex가 지금 고치는 파일을 적는다. 끝나면 줄을 지운다. 규칙은 [협업·권한·병합](../../AGENTS.md#협업권한병합)을 따른다. 열린 PR에서 맡은 범위도 함께 확인한다.

| 누가 | 기능 | 파일 | 시작 |
|---|---|---|---|
| — | 이 표에 남아 있던 두 점유 항목은 병합 완료 | 열린 PR의 점유는 각 PR의 「맡은 범위」 참고 | — |
| Claude | DEC-210 하루씩 고르기 · 둘이 연습 화면 (branch duo-week, 배포 전 확인 대기) | `src/ui/{WeekBlocks,WeekPick,DayLights,DuoFull,week-lights,week-duo}` · `src/core/{week-blocks,duo-practice,week-recommend,recommend,post-book}.ts` · `HomeStudio.tsx` · `DayFlow.tsx` 월요일 · 결과 부분 | 2026-12-22 |

완료 근거: [#230](https://github.com/360-degree-parallax/debut/pull/230) · [#242](https://github.com/360-degree-parallax/debut/pull/242). 이 정리는 다른 열린 PR의 점유를 해제하지 않는다.

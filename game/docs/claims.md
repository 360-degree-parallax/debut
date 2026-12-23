# 작업 중 파일 (겹침 막기)

Claude · Codex가 지금 고치는 파일을 적는다. 끝나면 줄을 지운다. 규칙은 [협업·권한·병합](../../AGENTS.md#협업권한병합)을 따른다. 열린 PR에서 맡은 범위도 함께 확인한다.

| 누가 | 기능 | 파일 | 시작 |
|---|---|---|---|
| Claude | DEC-224 도트 전신 폐지(`sd-cleanup`, 병합 전) | `src/ui/DayFlow.tsx` · `DayHand.tsx` · `Studio.tsx` · `Week*.tsx` · `PhotoHome.tsx` · `Home.tsx` · `HomeStudio.tsx` · `Wardrobe.tsx`와 관련 CSS · 테스트 | 2026-12-23 |
| — | 이 표에 남아 있던 두 점유 항목은 병합 완료 | 열린 PR의 점유는 각 PR의 「맡은 범위」 참고 | — |

완료 근거: [#230](https://github.com/360-degree-parallax/debut/pull/230) · [#242](https://github.com/360-degree-parallax/debut/pull/242). 이 정리는 다른 열린 PR의 점유를 해제하지 않는다.

# 작업 중 파일 (겹침 막기)

Claude · Codex가 지금 고치는 파일을 적는다. 끝나면 줄을 지운다. 규칙은 [협업·권한·병합](../../AGENTS.md#협업권한병합)을 따른다. 열린 PR에서 맡은 범위도 함께 확인한다.

| 누가 | 기능 | 파일 | 시작 |
|---|---|---|---|
| Claude | 촬영 현장 선택 · 같은 제작팀의 다음 의뢰(#371) | `game/src/core/shoot-partner.ts` · `data/shoot-partner.json` · `data/incidents.json` shoot_two_left · `day.ts` · `incidents.ts` · `post-thread.tsx` · `App.tsx` IncidentScene | 2026-12-25 |
| Claude | POST 「이번 주에 넣어 보기」(#370) | `game/src/core/offer-fit.ts` · `game/src/ui/OfferFit.tsx` · `offer-fit.css` · `Post.tsx` · `post-thread.tsx` · `data/post-ui.json` fit · `lazy.tsx` · `lazy-load.ts`(기다림 화면 멈춤) | 2026-12-25 |
| — | 이 표에 남아 있던 두 점유 항목은 병합 완료 | 열린 PR의 점유는 각 PR의 「맡은 범위」 참고 | — |

완료 근거: [#230](https://github.com/360-degree-parallax/debut/pull/230) · [#242](https://github.com/360-degree-parallax/debut/pull/242). 이 정리는 다른 열린 PR의 점유를 해제하지 않는다.

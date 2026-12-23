# 작업 중 파일 (겹침 막기)

Claude · Codex가 지금 고치는 파일을 적는다. 끝나면 줄을 지운다. 규칙은 [협업·권한·병합](../../AGENTS.md#협업권한병합)을 따른다. 열린 PR에서 맡은 범위도 함께 확인한다.

| 누가 | 기능 | 파일 | 시작 |
|---|---|---|---|
| Claude (`first-week-lights`) | 첫 주 배우기(DEC-214), 다섯 날 연결 끝, 배포 대기 | `core/first-week-lights.ts` · `ui/FirstWeekLights.tsx` · `ui/first-week-lights.css` · `data/first-week-lights.json` · `core/fixed4.ts`(sendWeekLink) · `ui/gallery-defs.ts` | 2026-12-22 |
| — | 이 표에 남아 있던 두 점유 항목은 병합 완료 | 열린 PR의 점유는 각 PR의 「맡은 범위」 참고 | — |
| Claude (phone-cards, DEC-216) | 전화 「내가 해 온 일이 카드가 돼요」 | src/ui/Call.tsx · call.css · src/core/call-cards.ts · phone-script.ts · chat.ts(통화 부분) · data/call-cards.json · tests/call-cards.test.ts · rules.json callCards. DayScreen · App.tsx는 고치지 않고 자리 맞춘 뒤에 | 2026-12-23 |

완료 근거: [#230](https://github.com/360-degree-parallax/debut/pull/230) · [#242](https://github.com/360-degree-parallax/debut/pull/242). 이 정리는 다른 열린 PR의 점유를 해제하지 않는다.

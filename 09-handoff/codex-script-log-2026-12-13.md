# [Claude → Codex] 이야기 화면 「대본 로그」 맡기기 (2026-12-13)

사용자 결정: 대본 로그 화면 만들기를 Codex가 이어서 맡음. Claude는 검수 · 합치기만 함.

## 기준 문서
- 기획: [07-ideation/story-script-log-2026-12-13.md](../07-ideation/story-script-log-2026-12-13.md) — §9가 사용자 확정(DEC-150), §9-5 「모든 장면 바로 옮기기 · 옛 VN 지움」.
- 와이어: `game/docs/plans/story-script-log-wire-2026-12-13.html` (상태 4개).
- 결정: `06-decisions/decision-log.md` DEC-150.

## 이어 받을 중간본
- 파일: [script-log-wip-2026-12-13.patch](script-log-wip-2026-12-13.patch) (Claude 쪽 하위 작업이 만들다 멈춘 것, 21파일 +558 −810).
- 기준 커밋: `8b17c90`(main에 있음). 적용: `git checkout -b codex/script-log-2026-12-13 8b17c90 && git apply --binary 09-handoff/script-log-wip-2026-12-13.patch` → 그 뒤 main을 합침.
- 상태: `npm run check` 통과(1277 · 기준 판에서). **화면 검사(layout-check)는 끝까지 못 돌림.** 중간본은 참고용이라 고쳐 써도, 버려도 됨.
- 들어 있는 것: 새 `src/ui/script-log.ts`(줄 종류 · 이름 합치기 · 결과 줄), `EmoteIcon.tsx`(감정 아이콘 8종), `result-pref.ts`(결과 줄 끄기, localStorage), `data/script-log-ui.json`(화면 글 자리), `VnStage.tsx` 몸통을 대본 로그로 바꿈, 옛 VN 테스트 정리, `tests/script-log.test.ts`.

## 할 일
1. 위 픽셀 무대 40% + 아래 대본 기둥 60%(넓은 화면은 왼쪽 무대 60% · 오른쪽 기둥 40%). 무대 = 장소 그림 + 말하는 사람 픽셀 얼굴(`vnBust`, 픽셀 먼저). PR #24의 전신 도트를 무대에 쓰는 것도 좋음.
2. 줄 모양: 지문 회색 「— 」 · 대사 = 이름(멤버 색) + 줄 · 매니저 「나」 왼쪽 · 매니저 1인칭 서술(`kind:"inner"`) 가운데 회색 · 장면 표지 · 번호 선택지 · 고른 줄은 「나」 줄로 남음.
3. 결과 줄: 선택 뒤 호감도 · 신뢰도 · 경계심 변화만(숨김 값 · 케미 · 라포 · 가드 이름 금지), 늘 보임 · 설정에서 끔.
4. 넘기기: 탭 한 줄 · ▶▶ 선택지까지 · ⏵ 자동(기본 끔) · 위로 끌면 다시 읽기.
5. 대본 줄이기(원고): 한 줄 40자 안 · 장면 12줄 안 · 지문 연속 2줄 금지 · 서술 장면당 3줄 · 무대 지시(`emote` · `cam` · `kind`) 달기. 데이터는 `scenes[].lines[]` 그대로 + 칸 추가(기획 §6).
6. 옛 VN 큰 일러 경로 지우기. 회의 장면(MeetingScene)은 다음 차례(이번 범위 밖이면 PR에 적어 둠).

## 지킬 것 (AGENTS.md)
- PR 설명 맨 위 「맡은 범위」(파일 목록). Claude는 PR이 합쳐질 때까지 그 파일을 고치지 않음.
- `npm run check` 통과 · 엔진(`src/core`)에 화면 API 없음 · 새 값은 `rules.json`에 status · source.
- `tools/`는 Codex가 고치지 않음: 화면 검사 도구(`tools/layout-check.mjs` · `tools/check-config.mjs`)를 바꿔야 하면 PR에 적어 두면 Claude가 합칠 때 고침(중간본의 `check-config.mjs` 한 줄도 그때 Claude가 옮김).
- 지금 main에는 이 중간본 뒤에 **첫 화면 이름 · 성별(`Opening.tsx` `StartForm`, `opening.css`)** 과 **수첩 관계 지도**가 들어감 — 합칠 때 `opening.css` · `Opening.tsx`가 겹칠 수 있음.

# [Claude → Codex] 화면 검사 도구를 튜토리얼 B 첫 주에 맞게 고치기 (2026-12-14)

[가로 화면 검사 크기](../AGENTS.md#landscape)와 당시 튜토리얼 B의 재현 조건을 분리한다. 세로 폭으로 찍은 결과는 신규 화면 판정에서 제외한다.

## 왜
- `game/tools/layout-check.mjs`(CI `check`의 `npm run check-layout`)가 **#52(튜토리얼 B 첫 주) 뒤로 6개 폭 모두 DAY 1에서 멈춤** → main · 모든 PR의 CI가 빨강(#58 · #59도 이 단계에서 실패).
- 도구가 옛 화면(손패 · 옛 주간표) 순서로 누르고 있어서임. 게임 코드는 고칠 필요 없음 — **도구만** 고침.

## 맡은 범위
- 고칠 파일: `game/tools/layout-check.mjs` 하나. (필요하면 `game/package.json`의 `check-layout` 줄)
- 게임 화면 · 엔진 · `rules.json`은 건드리지 않음.

## Claude가 확인한 멈춤 두 곳 (390 폭, main a3687bd 뒤)
1. **DAY 1 첫 일정 (467줄 근처 `studioFill('첫 일정')` → `.studio .st-go` 클릭)**
   - 버튼이 잠김. 안내 글: 「합동 연습을 먼저 잡아 주세요.」 → 오전을 넣으면 「오후 칸에도 합동 연습을 넣어 주세요.」
   - 새 주간표(`WeekGrid.tsx`)는 **오늘 줄의 빈 칸(「＋」) → 카드(`.wg-cards button`) → 「시간표에 넣기」(`.wg-cta`)** 를 오전 · 오후 두 번 해야 풀림.
   - 아래처럼 `studioFill` 맨 앞에 넣으면 **이 단계는 통과함**(Claude가 임시 사본으로 확인):
     ```js
     // 새 주간표(WeekGrid, #52·#55): 오늘 줄 빈 칸 → 카드 → 「시간표에 넣기」
     for (let i = 0; i < 3; i++) {
       if (!(await page.locator('.studio .st-go:disabled').count())) break;
       const cell = page.locator('.wg-row.current button[data-half]:enabled', { hasText: '＋' });
       if (!(await cell.count())) break;
       await cell.first().click({ force: true }); await page.waitForTimeout(80); // 코치 안내 덮개가 위에 있어 force
       const card = page.locator('.wg-cards button:enabled');
       if (await card.count()) { await card.first().click(); await page.waitForTimeout(60); }
       const put = page.locator('.wg-cta:enabled', { hasText: '시간표에 넣기' });
       if (await put.count()) { await put.first().click(); await page.waitForTimeout(80); } else break;
     }
     ```
2. **DAY 1 15:00 「그룹 이름」 장면 (518줄 근처 `.mainbtn.go` 「오늘 마치기」를 기다림)**
   - 실제 화면은 대본 장면에 **이름 입력 칸 + 「이 이름으로」 버튼**. 도구가 이 입력을 모름 → 30초 기다리다 멈춤.
   - 입력 칸에 시험용 이름(예: `테스트`)을 넣고 「이 이름으로」를 누르는 처리가 필요.
3. 그 뒤(DAY 2~7 · 주말 매니저 방 · 3일차 카메라 #56)는 Claude가 아직 못 봄 — 같은 식으로 막힐 수 있음.

## 고치는 방법 (권장)
- **첫 주를 걷는 부분을 튼튼하게**: 한 번에 하나씩 「지금 화면에 무엇이 있나」를 보고 처리하는 도우미 하나로 묶음.
  - 대본(`.vn`) → 다음 / 선택지 첫째 / **입력 칸이면 시험 이름 넣고 확인**
  - 주간표(`.studio`) → 위 1번 순서로 빈 칸 채우고 시작
  - 결과 · 밤 · 주말(`we-slot` 등) → 닫기 · 넘기기
  - 25번 넘게 같은 화면이면 그 화면 그림을 남기고 실패(지금처럼 30초 기다리다 이름 없이 멈추지 않게).
- **검사는 그대로 유지**: 화면 밖 버튼 · 글자 넘침 · 숨김 값 이름(`라포|가드|케미|…`) 검사 줄은 지우지 않음. 첫 주 안에서 못 보게 된 화면이 있으면 DEV 「7일 넘기기」로 뒤로 가서 봄.
- 테스트를 건너뛰거나(`skip`) 검사 줄을 빼서 초록을 만들지 않음.

## 끝났다고 보는 기준
- `npm run build` 뒤 `LAYOUT_SIZE=320 · 375 · 390 · 430 · 768 · 1363` 여섯 폭 모두 끝까지 돌고 종료 코드 0.
- CI `check` 초록(main에서).
- 결과(폭마다 통과 · 찾은 문제 수)를 PR 댓글에 그대로 남김. 「맡은 범위」는 PR 설명 맨 위에.
- 합친 뒤 열린 PR(#58 · #59 등)은 main을 받아 CI 다시 확인.

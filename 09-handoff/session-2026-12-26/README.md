# 새 세션으로 옮기는 작업 (2026-12-26)

이 폴더는 작업 브랜치에만 둔다. **main에 합치지 않는다.** 다 옮겨 받으면 지운다.
기준 main = `354e3f06` (관계 지도 DEC-369 + 검사 · 배포 도구).. 배포 확인됨(2026-12-26 03:06 UTC). DEC-369 기록의 상태가 아직 배포로 안 바뀌었으면 다음 배포 때 고친다.

## 1. 일하는 방식 (사용자가 「토큰을 줄여 달라」고 함)

- 개발 맡기기(소넷)는 한 번에 최대 2개. 하나가 끝나면 닫고, 다음 일은 짧은 지시서로 새로 시작한다.
- 전체 검사는 배포할 때 GitHub에서 한 번만. `cd game && node tools/ship.mjs <작업 브랜치>` → 여섯 묶음 동시 검사(약 7분) → main → Pages. 도는 동안 그 폴더의 파일과 HEAD를 바꾸지 않는다.
- 화면 2~3개를 묶어 합치고 배포한다. 시안은 세 개, 핵심 화면 한 장씩. 로그와 긴 파일을 통째로 읽지 않는다.
- 설계 · 검토 · 합치기는 본 세션, 화면 코드는 소넷. 결정 번호는 Claude만 발급. 다음 번호 **DEC-384 · RES-107** (먼저 main의 기록 확인).
- 같은 사용자의 다른 세션과 Codex도 main에 합친다. 항상 `git fetch origin main` 먼저, 강제 push 금지, `play/` 커밋 금지.

사용자가 준 허락: 「나머지 개발도 되는 대로 배포해줘」 — 확정 시안대로 끝난 화면은 확인 · 검사 뒤 main과 작업 브랜치에 배포한다. 시안과 달라지거나 게임 규칙이 바뀌면 먼저 묻는다. PR은 요청할 때만.

## 2. 코드 묶음 받기

```bash
git fetch 09-handoff/session-2026-12-26/work.bundle 'refs/heads/*:refs/heads/move/*'
```

| 브랜치 (`move/…`) | 결정 | 상태 | 시안 |
|---|---|---|---|
| `bank-flow` | 376 회사 통장 | 끝. 「콘서트 준비」 단추를 되살렸고 그 화면은 아직 눈으로 못 봄. **company-page와 같이 배포**(목표 그림을 누르면 회사 성장에서 삼) | `mocks/bank*.webp` |
| `company-page` | 383 회사 성장 | 거의 끝. 최종 보고 없음, 마지막 CSS 한 줄 확인 전. 체급 조건 목록이 여기서 보이는지 확인 | `mocks/company*.webp` |
| `goal-page` | 382 일정과 보고 | 끝. 「이뤘어요」 한 번 보여 주기와 인지도 오른 만큼은 저장이 필요해 못 함 | `mocks/goal*.webp` |
| `day-swap` | 379 오늘 일 바꾸기 | 거의 끝. 마지막 손질 확인 전, 최종 보고 없음 | `mocks/day-swap.webp` 3번 |
| `night-home` | 378 HOME 밤 | 거의 끝. 마지막 자리 손질 확인 전, 최종 보고 없음 | `mocks/night.webp` 3번 |
| `link-album` | 377 · 370 ① LINK 사진첩 · 포스터 | 커밋됨, 최종 보고 없음 | `mocks/link-album.webp` 1번 |
| `pulse-accounts` | 380 PULSE 계정 · 상세 | 끝. 993×459만 봄. 720 · 844 · 1363, 데뷔 뒤 · 긴 글 확인 필요 | `mocks/pulse-*.webp` |
| `scene-fall` | 플레이에서 찾은 오류 | 9건 커밋, 최종 보고 없음 | — |
| `vn-solo` | 372 직접 본 장면 · 371 | 아래 5번의 결정이 먼저 | `mocks/live-compare.webp` |

어느 브랜치도 마지막 커밋에서 전체 검사를 돌리지 않았다. GitHub 검사로 확인한다.

**합칠 때**
- 기록(DEC 표 · PROJECT · MILESTONES)은 거의 다 겹친다: 저장소 맨 위에서 `python3 kit/union.py` 뒤 빈 줄 · 겹친 줄을 지운다. 사건 지도는 `python3 04-scenario/event-map.py`로 다시 만든다.
- 코드 겹침: bank-flow = `App.tsx` · day-swap = `WeekGrid.tsx`, `fan-watch.css` · night-home = `px-btn.css` · company-page = `team-pair.test.ts`, `layout-check.mjs`. main과만 견준 것이라 서로 합치면 더 나온다(link-album ↔ pulse-accounts의 `Pulse.tsx`, bank-flow ↔ company-page의 옛 장부 파일은 지우는 쪽).
- `team-rel.css`의 `.tr-line` 규칙이 다른 화면까지 번진다. 관계 화면 안으로 좁힌다.
- 배포하면 결정 상태를 `확정(구현 · 날짜 배포)`로, `00-bible/04-ux-bx.md`에 한 줄.

권하는 순서: ① bank-flow + company-page + goal-page ② day-swap + night-home + scene-fall ③ link-album + pulse-accounts ④ 수첩.

## 3. 확정됐고 개발 전

- **DEC-381 수첩** → LINK 맨 위 「나에게」 방. `mocks/notebook.webp` 3번, `kit/수첩.html`. ①~③을 합친 뒤 시작.
- **DEC-367 대표 이야기** → 월말 대표실 비주얼노벨 + LINK 대표 방, 결과만 PULSE. 「회사 성장」의 답 단추는 이것이 나올 때까지 둔다.

## 4. 사용자 답을 기다리는 것

- **콘셉트 회의 고치기 · 결과** 시안 세 개를 보냄(`mocks/concept.webp`). 추천 1번 「앨범 재킷」. 세 안 모두 「회의 기록」을 없애고 의견은 LINK 단톡에 남김. 아직 고르지 않음 → 고르면 DEC-384.

## 5. 물어봐야 할 것

- **연습실 라이브가 두 벌**: main에는 다른 세션의 DEC-374(`PracticeLive`)가 이미 배포됨. `vn-solo`에는 DEC-371(`DayLive`, 사건이 라이브 채팅 안에서 일어남)이 있음. 비교 그림 `mocks/live-compare.webp`를 보여 주고 어느 쪽으로 합칠지 묻는다. 정해지기 전에는 DEC-374를 유지하고 `vn-solo`에서 「직접 본 장면」(DEC-372)만 옮긴다.
- PULSE: 사진 있는 글을 첫 화면 위로 더 올릴지. 팔로워 값(3주차: 공식 478 · 승재 323 · 태건 338 · 도하 281 · 준희 326)과 데뷔 전 · 뒤 값을 보여 주기로 약속함.

## 6. 그다음 할 일

- 목표 카드 그림: 「안무 집중」이 T08(노래 그림), 「래핑 집중」이 도하인데 T03은 준희 → 확인하고 고침.
- 멤버 비교 화면을 새 멤버 화면처럼 매끈하게(추천).
- 남은 둥근 상자: 첫 주 보고 창, 급한 일 확인 시트, 전화 창, 주간 반응.
- 관계 지도: 「함께한 순간」 작은 그림 상당수가 장소 배경.
- 44px보다 작은 단추: 「예상 성적표」, `wg-cta`, `wr-face`, 「나중에 걸기」.
- 새 그림 80장 목록(#399 기준, ★24 먼저)을 [그림 지시서](https://claude.ai/artifact/4fFLtC637pm2HNe2MJx4tY)에 번호와 장면 태그로 넣기 — 제안했고 답 없음. 원본 스크립트는 옛 세션에만 있으니 페이지에서 읽어 이어 감.
- 사용자가 새 그림을 보내면: 투명 처리만 하고 넣음(변환 · 디더링 금지), 옛 그림은 새 그림이 온 것만 바꿈.
- 그림을 기다리는 자리: eval-pass · eval-fail · first-win · ending-T02 · ending-T03 · exit-stay-T03, 9주차 태건.
- Codex에 넘길 글: 5주차 이후 사건, 수첩 「본 것」 메모(승재 · 도하 없음), `_todo: codex` 자리글, 대표 말투를 반말로 통일.
- 실제 아이폰 확인 안 됨. npm 검사에 없는 옛 시험(tutorial-flow · navigation.browser · frame-check · day1-mobile · map-captures)은 실패 상태.
- PR #361은 그대로 합치지 않는다. `codex/junik-manuscript-2026-12-12`는 합치거나 지우지 않는다.

## 7. 사용자의 디자인 취향

- 가로 화면만. 어두운 바탕, 보라 중심. 민트와 대각선은 HOME · TEAM만. 답 단추는 항상 보라. 글꼴은 Pretendard 하나, 단추는 얇은 밑줄.
- 그림이 주인공이고 옆으로 부드럽게 번지는 구성을 좋아함. 글자 크기 차이는 작게, 요소는 적게. 지표와 자세한 시각화도 좋아함.
- 싫어함: 두꺼운 단추, 둥근 상자(연락 알림만 예외), 점무늬, 회색 · 흰 바탕 섞기, 따로 뜬 경고 줄, 얼굴을 가리는 글, 옛 그림체(보라 톤 애니풍), 겹치는 화면을 하나 더 만드는 것. 되도록 LINK · PULSE · 비주얼노벨로 합친다.
- LINK · 비주얼노벨 · PULSE에서는 무엇이 오르는지 미리 알리지 않고, 고른 뒤 움직임으로 보여 줌. 숨은 값은 화면에 내지 않음.
- 「디벨롭」 = 콘셉트는 두고 세부만 다듬기. 만든 화면은 확정 시안과 같아야 함. 시안에는 실제 게임 글만 쓰고 초안은 초안이라고 밝힘.
- 답은 쉬운 한국어로 짧게, 끝에 ① 놓친 것 ② 체크리스트 ③ 진행 상황. 고를 것은 추천과 함께. 폰으로 봄.

## 8. 이 폴더의 도구

`kit/union.py` 기록 충돌 합치기 · `kit/*.html` 시안 원본(그림 경로 `p/` = `game/public`) · `kit/save-*.json.gz` 화면 확인용 저장 파일(`localStorage['debut-save']`에 넣음, 주소 `?dev&layoutProbe&freeze&seed=5`).

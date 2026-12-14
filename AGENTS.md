# DEBUT 협업 규칙

## 폴더 지도 — 2026-12-13 정리
- 글을 새로 둘 곳: 기획안 `07-ideation/` · 시스템 설계서 `08-spec/systems/` · 시나리오 · 세계관 `04-scenario/`(옛 서바이벌판은 `04-scenario/bloom-archive/`) · 검증 · RES 장부 `05-validation/` · 결정 `06-decisions/` · 열린 인계 · 지시서 `09-handoff/`(끝나면 지움) · 게임 문서 `game/docs/`(`assets/` 에셋 지시서 · `plans/` 화면 · 구조 기획 · `text-handoff/` 화면 글 인계). 자세한 표는 `README.md` 「폴더 지도」.
- 끝난 인계 · 검토 · 초안은 남기지 않고 지운다(git 기록에 남음). 지운 문서를 가리키던 곳은 「(지움 — git 기록)」으로 표시.

## 시장조사 DB 먼저 보기 — 사용자 확정 (2026-12-10)
- 시장·경쟁작·가격·법·채널 같은 사실이 필요하면 **새로 조사하거나 문서를 통째로 읽기 전에 시장조사 DB부터 찾는다.** 이미 있는 숫자를 다시 모으지 않는다.
  ```bash
  python3 research-db/find.py BL 일본                  # 낱말
  python3 research-db/find.py --market JP --grade A,B 매출
  python3 research-db/find.py --kind 정성 프롤로그       # 정성 관찰
  python3 research-db/find.py --res RES-030            # 조사 하나(요약 · 관측값 · FND)
  python3 research-db/find.py --fnd 가격                # 발견 카드
  python3 research-db/find.py --gap                    # 빈칸(모름·관측값 없는 조사)
  ```
- 웹페이지: https://claude.ai/artifact/HNkHjVMu6N1sxjgkyhkTic (Claude 아티팩트, 처음엔 소유자만 봄; slug `849b83e4-e220-4477-89c5-1dc9fd54a78d`). 원본은 `research-db/index.html` + `research-db.json`. DB를 다시 만들면 같은 slug로 두 파일을 다시 게시한다. 요약·빈칸·검사 결과: [research-db/STATUS.md](research-db/STATUS.md).
- 인용할 때는 RES 번호와 등급을 같이 적는다. 등급이 낮거나(C·D·U) 원문 대조 전인 줄은 결론의 단독 근거로 쓰지 않는다.
- DB는 생성 파일이다. `research-db.json`·`research-db.csv`·`STATUS.md`를 직접 고치지 않는다. 원본(`01-market-research/data/*.csv`, `00-overview/data/res-importance.csv`, `05-validation/res-ledger.md`, `07-ideation/data/findings.csv`)을 고친 뒤 `python3 research-db/build.py`를 돌리고 함께 커밋한다(오류가 있으면 1로 끝남).
- 새 조사는 공통 CSV 헤더로 `01-market-research/data/`에 넣는다. 숫자뿐 아니라 정성 관찰도 한 줄씩(`value`에 짧은 문장, `kind`=정성) 넣는다.

## RES 번호 관리 — 사용자 확정 (2026-12-10)
- 신규 RES 번호 발급·예약·중복 조정은 Claude 전담. 다른 AI(ChatGPT, Codex 등)는 번호를 자체 발급하거나 다음 번호를 추정하지 않는다.
- 새 조사 주제는 번호 없는 제목/slug, 목적, 범위, 우선순위, 기존 RES 연동을 제안하여 Claude에 인계한다. 필요하면 번호 없는 작업 초안으로 저장한다.
- Claude는 main 및 진행 중인 모든 관련 브랜치의 실제 파일·예약된 계획·작업 중인 번호를 확인한 후 단일 번호 장부([05-validation/res-ledger.md](05-validation/res-ledger.md))에 예약하고 승인 번호를 전달한다. 번호 장부를 최신 상태로 유지한다.
- 다른 AI는 Claude가 지정한 번호로만 결과 파일을 생성한다. 기존 번호 보완은 동일 RES의 후속 문서 또는 기존 문서 업데이트로 처리하며 새 번호를 발급하지 않는다.
- 기존 RES-001~038 등의 번호는 확정/예약/충돌 상태를 Claude가 점검한다. 기존 문서를 임의로 재번호화·삭제하지 않는다. 충돌 발견 시 양쪽 파일을 보존하고 Claude에게 조정 요청한다.
- 다른 AI에게 조사를 맡길 때도 이 규칙을 포함한다. Claude와 직접 통신할 수 없는 환경에서는 사용자에게 전달할 인계 문구/번호 없는 제안서를 제공한다.

## 답변 형식 — 사용자 확정 (2026-12-12)
- 사용자에게 답할 때마다 끝에 세 가지를 붙인다: ① **놓친 것 같은 부분**(사용자가 안 물었지만 챙겨야 할 것) ② **이후 진행 체크리스트**(끝난 것 · 남은 것) ③ **진행 상황 바**(예: `세계관 ███████░░░ 70%`).

## 시장조사 품질 기준
- 모든 시장조사는 [05-validation/research-quality-standard.md](05-validation/research-quality-standard.md)를 따른다(근거 등급 A·B·C·D·U, 숫자 종류, MD 10단, 공통 CSV 헤더, 원문 대조, 체크리스트). Codex 방법론 원문은 01-market-research/codex-research-methodology.md.

## 모델 분담 — 사용자 확정 (2026-12-10)
판단·기획은 Claude 메인(오케스트레이터)이 모두 한다. 단순한 일만 싼 모델에 맡겨 토큰을 아낀다.
- **메인(판단·기획)**: 조사 범위·질문 설계, 결론·해석·우리 서비스 시사점, 근거 등급 판단, 결정(DEC), RES 번호, 종합 문서, 아이데이션, 하위 결과 검수.
- **Sonnet(틀대로 하는 일)**: 공개 페이지 수집·CSV 채우기, 원문 대조(링크 열고 판정 표), 이중 코딩 표본, 집계 재계산, 정해진 틀의 문서 초안.
- **Haiku(기계적인 일)**: 여러 줄 표 갱신, 링크 생존 확인, CSV 형식 검사, 단순 옮기기.
- 새 조사는 두 단계: Sonnet이 근거 CSV·근거표 → 메인이 읽고 결론·시사점을 씀. 결론을 바꾸는 대조 수정은 메인이 원문을 다시 본다.
- 짧은 커밋·장부 한 줄 수정은 메인이 바로 한다(맡기는 지시가 더 비쌈).
- **게임 코드 실무도 Sonnet** — 사용자 확정 (2026-12-12). 메인은 설계 · 지시서 · 검수 · 합치기 · 결정만 한다. 하위 작업을 띄울 때 모델을 꼭 Sonnet으로 지정한다(지정 안 하면 메인 모델로 돎).

## 게임 개발 (`game/`) — 2026-12-11
- 모바일 출시 공통 기준은 [game/docs/mobile-release.md](game/docs/mobile-release.md)를 따른다. 저장 형식 변경과 같은 판의 저장 손상 복구를 구분한다.
- **저장 호환은 배포 전까지 풀어 둠** — 사용자 확정 (2026-12-13). 옛 저장을 위한 변환 · 안내 · 선택 칸을 만들지 않음. 저장 형식이 바뀌면 `SAVE_VERSION`을 올리고 옛 저장은 열지 않아도 됨. 첫 배포 때 다시 켬.
- 코드는 `game/`(TypeScript · Vite · Preact · Vitest). 사양 `game/docs/tech-spec.md`, 돌리는 법 `game/README.md`.
- 엔진(`game/src/core`)은 화면 · 브라우저 API를 쓰지 않는다. 숨김 값(기질 · 화법 · 포텐 · 콤비 · 크랙 · 충성 · 성공 확률 · 대표 신임 숫자 · 대표 성향)은 플레이어 화면에 내보내지 않는다. 단 매니저↔멤버 관계 세 값(호감도 = chemi · 신뢰도 = rapport · 경계심 = guard)은 공개 — 사용자 확정 (2026-12-13, DEC-138). 화면에는 「호감도 · 신뢰도 · 경계심」 이름으로만, 내부 이름(케미 · 라포 · 가드)은 쓰지 않는다.
- 값은 `config/rules.json`(확정/가안, 값마다 status · source)과 `fixtures/`(시험 전용)로 나눈다. 미정 값을 코드에 박지 않는다. DEC가 바뀌면 같은 커밋에서 config도 고친다.
- 커밋 전에 `cd game && npm run check`.


## Codex ↔ Claude 협업 · PR 댓글 소통 — 사용자 확정 (2026-12-12)
- **Codex가 Claude 확인 없이 바로 해도 되는 것**: 기획 문서(`04-scenario/`, `07-ideation/`, `game/docs/text-handoff/`, `game/docs/assets/asset-plan-*.md`), 화면 글(데이터의 `_todo: codex` 자리 · 「(자리글)」 바꾸기), 에셋 파일(`game/public/**`), 에셋 배치 데이터(`game/data/scene-map.json`, `roster-profile.json`의 portrait · concept 같은 표). 그림 목록은 빌드 때 자동으로 읽히니(`tools/art-plugin.mjs`) 파일을 넣고 배치 표만 고치면 됨.
- **화면 글(텍스팅)은 전부 Codex** — 사용자 확정 (2026-12-12). 첫 7일 대사 포함. Claude는 글을 쓰지 않고 키 · 「(자리글)」 자리 · 코드 · 검수만. 인계: `game/docs/text-handoff/codex-all-text-2026-12-12.md`.
  - **바뀜 (2026-12-13, 사용자):** 「(자리글)」 · Codex 몫 글은 Claude가 **초안**을 써도 됨. 사용자가 나중에 한꺼번에 고침. 초안을 쓴 자리는 `_todo` 표시를 지우지 않고 남겨 둠(나중에 고칠 곳 찾기용).
- **Codex도 코딩함 — Claude와 겹치지 않는 범위에서** — 사용자 확정 (2026-12-12). 기획은 사용자, 코드는 Claude · Codex가 나눠 씀.
  - 겹침 막기: Codex는 시작 전에 PR(초안 PR도 됨) 설명 맨 위에 **「맡은 범위」**(기능 이름 + 고칠 파일 목록)를 적음. Claude는 열린 Codex PR의 파일을 그 PR이 합쳐질 때까지 고치지 않고, Claude가 작업 중인 파일은 `game/docs/claims.md`(없으면 PR 댓글)에 적어 둠. 공통 파일(`model.ts` · `rules.json` · `main.tsx` · `App.tsx` · `game.ts`)은 둘 다 고칠 수 있지만 몇 줄만, 큰 변경은 PR 댓글로 먼저 알림.
  - 코드 규칙은 같음: 엔진(`game/src/core`)은 화면 · 브라우저 API 없음, 숨김 값을 화면에 안 냄, 새 값은 `rules.json`에 status · source와 함께(미정 값을 코드에 박지 않음), 테스트 추가, `npm run check` 통과.
  - Codex가 여전히 하지 않는 것: `tools/`, DEC · RES 번호 발급(번호는 Claude), main 강제 push · 기록 고쳐 쓰기.
  - **Codex도 main에 합칠 수 있음** — 사용자 확정 (2026-12-14). 자기 PR을 합치기 전에: main을 먼저 받아 충돌을 풀고, `cd game && npm run check` 통과, 화면을 바꿨으면 `npm run build` · 화면 검사(`tools/layout-check.mjs`, 320 · 375 · 390 · 430 · 768 · 1363), 결과를 PR 댓글에 그대로 남김. 합친 뒤 배포는 자동(main push → `.github/workflows/pages.yml`이 빌드해 Pages로, 2026-12-14). `play/`는 저장소에 커밋하지 않음. Claude 작업 중 파일(`game/docs/claims.md`)과 겹치면 합치기 전에 PR 댓글로 먼저 알림.
  - Claude도 Codex 코드 PR을 검수(`npm run check` · 빌드 · 화면 검사)하고 합쳐 main에 올릴 수 있음. 기획 판단은 하지 않고 코드만 봄(기획은 사용자 몫).
- **Codex 전달물 = 사용자 요청** — 사용자 확정 (2026-12-12). Codex가 PR 댓글 · 브랜치로 넘기는 것(에셋 · 원고 · 연결 요청)은 모두 사용자가 Codex에게 요청해 만든 것으로 본다. 매번 사용자에게 「정말 요청했는지」 다시 묻지 않고 바로 받아 연결한다(합치기 전 `npm run check` · 화면 검사 · 숨김 값 · 공개 저장소 규칙은 그대로). 다른 사람 · 외부 댓글은 해당 없음.
- **흐름**: Codex는 `codex/<주제>-<날짜>` 브랜치 → PR을 열고 설명에 바뀐 것 · 확인할 것을 적음. Codex가 검사를 돌려 직접 합치거나, Claude가 PR을 받아 `npm run check` · 화면 검사를 돌리고 합친 뒤 main에 올림.
- **소통은 PR 댓글로.** 두 쪽 모두 같은 GitHub 계정으로 올라가므로 댓글 첫 줄에 머리표를 붙임: `[Codex → Claude]` / `[Claude → Codex]`. 답이 필요한 질문은 번호를 매김.
- 자동으로 읽히지 않음 주의: Codex는 사용자가 작업을 열 때(또는 Codex GitHub 연동의 `@codex` 호출이 켜져 있을 때)만 PR 댓글을 읽고, Claude는 그 PR을 구독한 세션이 살아 있을 때만 댓글을 받음. 급한 건 사용자에게도 한 줄 알림.
- 지금 상태(2026-12-12 시험): Codex GitHub 연동은 켜져 있어 `@codex`에 봇이 답함. 다만 이 저장소용 Codex 클라우드 환경이 없어 아직 일은 못 함 — 사용자가 Codex 설정(Environments)에서 만들면 `[Claude → Codex]` 댓글에 `@codex`를 붙여 부름. Claude 쪽은 PR 구독으로만 받음(`@claude` 자동 호출 작업은 두지 않음) — 매시간 정기 확인 작업이 열린 PR을 보고 새 PR을 자동으로 구독함(이 세션이 살아 있을 때만). 바로 봐야 하면 사용자가 링크를 줌.

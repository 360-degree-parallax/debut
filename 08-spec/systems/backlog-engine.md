# 후속 과제 엔진 설계 — 08 · 09 · 11 · 13 · 14 · 15 · 24 · 26 · 27 · 06 (2026-12-16)

작성: Claude(메인). 사용자 지시(2026-12-16): PR #157의 08·09·11·13·14·15, #158의 24·26·27, #159의 06 과제를 **데이터 구조 · 상태 관리 · 계산식 · 조건 판정 · 저장 · 테스트까지만** 만든다. 기존 화면 · UI/UX · CSS · 모션 · 대사 · 나레이션 · 캐릭터 설정 · 이미지 에셋은 고치지 않는다. 구현: [#165](https://github.com/360-degree-parallax/debut/pull/165). 값은 모두 가안이고, 기획이 정해지면 이 문서와 `rules.json`을 함께 고친다.

과제 원문: [후속 기획 백로그](../../07-ideation/planning-backlog.md). 과제들의 기획 상태는 아직 「검토 대기」다. 그래서 **새 값은 모두 `rules.json`에 status 「가안」**으로 넣는다. 확정 원문이 있는 값(콘서트 DEC-096 등)만 그 원문을 source로 적는다.

## 공통 규칙

- **엔진만 고친다.** 새 코드는 `game/src/core/`의 새 파일(화면 · 브라우저 API 없음). 06 슬롯 저장만 `game/src/ui/save-store.ts`(저장소 층, 화면 아님)를 고친다. `.tsx` · `.css` · `data/*` 대사 · 화면 글 · `public/**`은 고치지 않는다.
- **게임 흐름과 밸런스를 바꾸지 않는다.** 돈 · 관계 · 팬 · 기력처럼 지금 판에 쓰이는 값을 바꾸는 계산은 함수로만 두고, 기존 흐름에서 자동으로 부르지 않는다(화면이 붙을 때 부름). 예외: 이미 일어난 일을 **기록만** 하는 훅(앨범 발매 · 1위 · 시상 · 무대 의상)은 기존 core 흐름에 한 줄로 붙여도 된다. 기록 훅은 어떤 값도 바꾸지 않는다.
- **겹치지 않는다.** 이미 있는 함수 · 상태를 다시 만들지 않고 불러 쓴다. 아래 「있는 것」을 먼저 읽는다.
- **저장:** 새 GameState 칸은 모두 선택 칸(`?:`)으로. `SAVE_VERSION`은 메인이 합칠 때 한 번만 올린다(하위 작업은 건드리지 않음). 옛 저장에 없는 칸은 처음 쓸 때 만든다(`ensureX(s)` 형식).
- **숨김 값:** 성공 확률 · 기질 · 화법 · 포텐 · 콤비 · 크랙 · 충성 · 대표 신임 숫자 · 대표 성향을 반환 값의 표시용 글이나 요약에 넣지 않는다. 판정 함수는 결과(성공/실패 · 단계)만 돌려준다.
- **값:** 숫자는 `rules.json` 새 묶음에 `{ value, status, source }` 형식(기존 묶음과 같은 꼴). 코드에 숫자를 박지 않는다.
- **테스트:** 기능마다 `game/tests/<기능>.test.ts`. 계산식 경계 · 조건 판정 · 저장 왕복(serialize → deserialize 후 같음) · 기록 훅이 다른 값을 바꾸지 않음을 확인.
- 커밋 전에 `cd game && npm run check`.

## 묶음 A — 앨범 (08 · 09 · 24)

**있는 것:** `team.roles`(리더 · 센터 · 파트 · 비주얼, team.ts), `ConceptMeeting.step`(center → budget → concept → title), `pickCenter`(concept.ts:114) · `pickTitle`(:218, 타이틀 3종), `ConceptPlan.album: Album`(album-board.ts), `CycleRecord.albumPlan`(activity.ts:61), `feedTeaser`(feed.ts:331, 컨셉 정할 때 티저 1개), `proposeShift`(activity.ts:682, 컴백 앞당기기 · 미루기), `calendar.comebacks[]`.

**08 앨범 프로듀싱** — `album-producing.ts`
- 상태 `GameState.producing?: Record<컴백 번호, AlbumProduction>`.
- `AlbumProduction { cycle, title: TitleId, tracks: { id, kind: 'title'|'b' }[], center: 멤버 id, parts: Record<멤버, 몫 %>, locked }`.
- 처음 값은 지금 회의 결과(`ConceptPlan` · `team.roles`의 센터 · 파트)에서 만든다. 새로 고르게 하지 않는다.
- 조건: 파트 몫 합 100, 멤버마다 최소 몫, 센터는 최소 센터 몫 이상(가안 값). 발매되면 `locked`.
- 계산: 파트 쏠림 정도(0~1)와 멤버별 「무대 몫」 — 나중 질투 · 기대 사건과 콘서트 세트리스트가 읽을 값. 지금 흐름엔 적용하지 않음.

**09 컴백 티저** — `teaser-plan.ts`
- 상태 `GameState.teasers?: Record<컴백 번호, TeaserPlan>`. 단계 `concept_photo` · `tracklist` · `teaser` · `mv`, 각 단계는 컴백 날 기준 며칠 전(가안 기본 순서와 날).
- 조건: 순서 규칙(가안: 트랙리스트 → 티저 → 뮤비 순서 고정, 콘셉트 포토는 맨 앞), 같은 날 두 단계 금지, 컴백 날 이후 불가.
- 일정 변경: 컴백이 앞당겨지거나 밀리면(`proposeShift` 결과) 아직 안 나간 단계만 같은 간격으로 옮기는 순수 함수. 이미 나간 단계는 그대로.
- `dueTeasers(s, day)` · `markPublished`. 기존 `feedTeaser`(한 개)는 그대로 둔다. 화제 계산(단계 사이 간격 보너스)은 함수로만.

**24 앨범 컬렉션** — `album-shelf.ts`
- 상태 `GameState.albumShelf?: AlbumEntry[]`. 개수 제한 없음(`plans`는 8개, `records`는 보관 수 제한이 있어 따로 둠).
- `AlbumEntry { cycle, day, name, theme, visual, sound, title, center?, parts?, sales?, bestRank?, win? }` — `Album` · `CycleRecord` · `producing`에서 복사.
- 기록 훅: 컴백 활동 기록(`CycleRecord`)이 닫히는 곳에서 한 번 기록, 같은 컴백은 덮어씀(성적 갱신). 조회 함수: 순서 · 멤버 센터별 · 1위한 앨범.

## 묶음 B — 무대 (13 · 26 · 27)

**있는 것:** 콘서트 기획 [con-05-concert.md](../../08-spec/systems/con-05-concert.md) §1~4(DEC-096 확정, 값은 §4 가안, 코드 없음), 일 `concert_door` · `fan_meeting`(tasks.json), 졸업 공연 `groupLevel.graduation`(group-level.ts), 시상 `activity.awards: AwardResult[]` · `ranks[].win` · `stats` · `annual.prizes/firsts`, `pendingActivity`/`markSeen`(activity.ts:785), 의상은 화면 쪽 `Wardrobe.tsx` · `costume-guard.ts`(빈 상품 목록)뿐, 컴백마다 `album-board.json` visual 줄의 `outfit` 글.

**13 콘서트** — `concert.ts`
- con-05-concert.md §1~4를 그대로 옮긴다. `rules.json` `concert` 묶음(계단 다섯 · 열리는 조건 · 준비 주 · 표값 칸 · 매진률 식 · 라이벌 공연 감점 · 결과 표 · 망했을 때 고르기). §4의 값 표가 기준.
- 상태 `GameState.concert?: { plan?: ConcertPlan, history: ConcertResult[] }`. `ConcertPlan { tier, kind: 'fanmeet'|'concert', day, price, setlist: { song, members[] }[], costume?: 의상 id }`.
- 함수: `openTiers(s, R)`(열린 계단), `makePlan` · 검사, `sellThrough(s, plan, R)`(매진률), `settleConcert`(매출 − 대관 · 제작 · 인건비 = 손익, 멤버 정산은 DEC-057 비율 함수 재사용), 망했을 때 할인 · 초대권 · 취소 결과. 세트리스트 솔로 몫(멤버별)은 08의 몫 계산과 같은 꼴. **돈 · 팬 반영은 함수로만**, 흐름에서 부르지 않음.

**26 의상 컬렉션** — `costumes.ts`
- 목록은 데이터에서 만든다: 연습복(DEC-038) + 앨범 보드 visual의 `outfit`(컴백 무대 의상). 새 그림 · 상품 · 글을 만들지 않는다. `costume-guard.ts`는 그대로.
- 상태 `GameState.costumes?: { owned: string[], worn: { day, member, costume, stage: 'show'|'concert'|'shoot' }[] }`.
- 조건: 세트 완성 = 같은 의상을 네 멤버가 모두 한 번 이상 입음(가안). 착용 기록 훅: 컴백 무대(활동기 무대)에서 그 컴백 의상을 입은 것으로 기록. 기록 수 상한(가안)을 넘으면 오래된 것부터 접어 멤버 · 의상별 횟수만 남김.

**27 트로피 전시** — `trophies.ts`
- 상태 `GameState.trophies?: Trophy[]`. `Trophy { id, kind: 'first_win'|'show_win'|'rookie'|'main'|'popular'|'concert', day, cycle?, award?, ref }`.
- 기록 훅: 음악방송 1위(`ranks` win이 생기는 곳 — 첫 번째면 `first_win`도), 시상(`AwardResult`가 생기는 곳), 콘서트 성공(13). 같은 일은 한 번만.
- 다시 보기: `replayOf(s, trophyId)`는 원래 장면을 다시 그릴 자료(그 `WeekRank` · `AwardResult` 등)를 돌려준다. `seen` 같은 1회 표시 칸은 바꾸지 않는다.

## 묶음 C — 경영 · 저장 (11 · 14 · 15 · 06)

**있는 것:** 개인 활동 파이프라인 `personal-settlement.ts`(제안 · 예약 · 정산) · `project-casting/brand/field/release/fandom.ts`, 일정 옮기기 `post.ts`(`post.maxMoveDays`), 고정 칸 `activity.isLocked`, `recog.clients`; 매니저 `manager {xp, apt, fame(안 쓰임), conscience, energy}` · `manager.ts` 역량 단계, 회사 `company.ts`(체급 · 월 수입 · 고정비 · 체급 오름 · 구조조정 · 투자 · 대출) · `budget.ts`(제작비) · `ledger.ts`(월 장부) · `ops.history`, 기획 [con-05-manager-company.md](../../08-spec/systems/con-05-manager-company.md) §15-4(체급 · 실장 자리 체급 3) · §15-5 · ⑦ 맡기기, [late-game-spending.md](../../08-spec/systems/late-game-spending.md) B(연습실 600만 · 부스 500만 · 스태프 60만/달); 저장 `save.ts`(serialize · migrations · export/import) · `ui/save-store.ts`(메인 1 + 백업 2).

**11 개인 활동** — `solo-career.ts`
- 기존 제안 · 정산은 그대로 쓰고 **바꾸지 않는다**(`issueOffers` 동작 그대로). 새로 만드는 건 그 위의 판정층.
- 종류: 광고(advert) · 화보(shoot, 새 종류) · 드라마(acting 확장). 화보는 `rules.json` 새 묶음에만 두고 기존 제안 목록에 넣지 않는다.
- `scheduleConflict(s, member, dates, R)`: 팀 고정 칸 · 컴백 준비/활동 주 · 이미 잡힌 개인 일과 겹치는지와 그 종류.
- 고르기 결과 함수: 받기(팀 일정 빠짐 → 팀 쪽 손해 값) · 거절(그 클라이언트와 관계 −) · 미루기(`post.maxMoveDays` 안일 때만). 값은 가안.
- 장기 영향 `GameState.soloCareer?: Record<멤버, { ads, shoots, dramas, exposure, teamStrain }>` — 누적 · 감쇠 식. 지금 흐름엔 적용하지 않음.

**14 매니저 커리어** — `manager-career.ts`
- 상태 `GameState.career?: { rank: 'manager'|'senior'|'chief', salary, influence, delegated: string[], history }`. 실장(chief)은 §15-4대로 체급 3부터 시험.
- 승진 조건 판정(체급 · 근속 달 · 성과: 1위 · 시상 · 신임 구간 — 숫자 신임은 화면에 내지 않음), 연봉 협상(요구액 · 영향력 → 결과 단계만 반환), 영향력 계산(회사 신임 구간 · 성과 · 근속).
- 맡기기: `delegated`에 넣은 일 종류는 매니저 시간을 안 씀 → 하루 확보 시간(분) 계산, 결과는 스태프 능력 기준 · 매니저 역량은 안 자람(⑦). 스태프 수는 15의 시설에서 읽음.

**15 회사 경영** — `company-growth.ts`
- 시설 `GameState.facilities?: { id, bought, upkeep }[]` — late-game-spending B의 연습실 · 녹음 부스 · 스태프(값 그대로, 가안). 사기 · 유지비 · 효과(연습 +10% · 녹음 시간 −20% · 기력 +1)는 함수로만.
- 사옥 단계 `officeStage(s, R)`: 체급(§15-4 사옥 표) + 시설 수로 정함. 표시 글 없이 단계 id만.
- 회사 장부 요약: 컴백별 제작비(`budget`) · 투자(`ops.invested`) · 정산 손익을 묶은 조회 함수. 새 장부를 만들지 않고 `ledger` · `ops.history` · `CycleRecord`를 읽는다.

**06 세이브 · 로드** — `save-slots.ts`(core) + `ui/save-store.ts`
- core: `saveMeta(s)` → `{ day, week, phase, group 이름, 잔고 구간 없이 날짜 · 단계만, version }`, `resumePoint(s)` → 불러올 때 다시 열 곳(`opening.t4.reading` · `week` 단계 · `team.meeting.step` · `pendingActivity` · `oneSong` 책갈피 등 지금 있는 칸을 순서대로 읽어 하나 고름). 새 장면 저장 칸을 만들지 않는다.
- 저장소: 수동 슬롯 n개(가안 3) — `listSlots` · `writeSlot` · `readSlot` · `deleteSlot`. 자동 저장(메인 키 + 백업 2)은 그대로. 슬롯 값은 `exportSave` 봉투(체크섬) 재사용. 더 새 판이 쓴 슬롯은 덮지 않음(메인 키와 같은 규칙).
- 테스트는 가짜 저장소로.

## 하위 작업 분담 (Sonnet)

| 묶음 | 과제 | 새 파일 | 기존 파일(몇 줄만) |
|---|---|---|---|
| A | 08 · 09 · 24 | album-producing.ts · teaser-plan.ts · album-shelf.ts | model.ts(선택 칸) · rules.json(새 묶음) · activity.ts(기록 훅) |
| B | 13 · 26 · 27 | concert.ts · costumes.ts · trophies.ts | model.ts · rules.json · activity.ts(기록 훅) |
| C | 11 · 14 · 15 · 06 | solo-career.ts · manager-career.ts · company-growth.ts · save-slots.ts | model.ts · rules.json · ui/save-store.ts |

메인이 세 갈래를 합치고 `SAVE_VERSION`을 한 번 올린 뒤 개발 PR을 연다.

## Codex 검토 반영 (2026-12-16)

[Codex 검토](https://github.com/360-degree-parallax/debut/pull/165)를 반영해 위 설계에서 바뀐 점. 참조 원문: [management-review](../../07-ideation/management-review.md), PR #162 `collection-season-review.md`, PR #163 `entry-feedback.md`(모두 상세 검토안, 사용자 확정 전).

- **08** 파트 몫은 곡(트랙)마다 `{center, parts}`. 처음 값은 `pickCenter`가 정한 `team.roles` 등급 × `team.parts.weight`(자체 계산 없음). 포지션은 만들 때의 사본 `snapshot`으로 보존, 나중에 역할이 바뀌어도 자동으로 안 바뀜(`resyncFromRoles`로만).
- **09** 기존 `feedTeaser` 콘셉트 사진 = 첫 공개(나간 것으로 시작). 순서 콘셉트 포토 → 트랙리스트 → 영상 티저. 뮤비는 선택 단계. 남은 날이 `combineWithinDays`(가안 1) 이하면 트랙리스트 + 영상 같은 날 허용. 나간 단계는 다시 안 냄. 컴백 날이 바뀌면 안 나간 단계만 이동.
- **09 기존 버그 수정(흐름 변경 1줄):** `proposeShift`로 컴백을 옮기면 `team.plans[].comeback`이 옛 날짜로 남아 `planFor`가 비었다(컨셉 효과 · 결산 `albumPlan` 유실). 수락 직후 `relinkComeback`이 plan · meeting · producing · teasers를 새 날짜로 옮긴다.
- **24** 실제 발매(활동 첫날)에 등록, 결산 때 성적(sales · bestRank · win)만 갱신. 발매일 · 참여 멤버 · 센터 · 곡별 파트 보존. `records` · `plans` 둘 다 8개 제한(테스트).
- **26** 앨범 보드 의상 설명으로 기록하던 훅 삭제. 승인된 실제 의상 id(`approved && artMatched`, costume-guard와 같은 조건, 상품 목록은 인자로 받음) + 가진 의상 + 무대 당일 정보가 있을 때만 착용 기록. 지금 가진 의상은 없음. 세트 완성(네 명)은 가안.
- **13** 가진 곡(데뷔곡 · 지난 컴백 타이틀)만 세트리스트, 가진 승인 의상만, 실제 팔린 좌석(정수) 기준. 이미 낸 의상 값은 다시 안 뺌(`billed`). 적자 그대로 반영. 졸업 공연과 상태 분리. 콘서트 트로피는 `concert.trophy`(기본 끔, 미확정).
- **27** 첫 1위는 트로피 하나(`first_win`), 나머지 1위는 `show_win`. 후보는 트로피가 아님(`nominationsOf`). `ranks`가 컴백마다 비워지고 `records`가 8개라서 `trophies.kept`에 보관 — 실제 1위 · 실제 수상 직후 `syncTrophies` 기록 훅(activity.ts 2줄). 옛 저장은 남은 기록에서 복원. 다시 보기는 상태 · 보상 불변.
- **11** 고정 방송 · 컴백 준비/활동 · 이미 잡힌 일과 겹치면 `negotiate`(다른 날) 또는 `decline`만, 다른 날이 없으면 `decline`만. 자유 연습과 겹치면 `swap` 또는 `keep`. 방송 불참 선택지 없음. 실제 공개된 활동만 장기 기록.
- **14** 월말 `monthEndReview` 뒤에만 승진 · 연봉 협상(확인 한 번에 협상 한 번). 맡기기는 스태프 일 위임이고 DEC-104 현장 매니저 고용과 별개(엔진 상태 없음). 멤버 일정 불변.
- **15** 사옥 단계 = 체급만. 시설 구매와 분리. 장부 요약에서 투자 · 대출 유입과 영업이익 분리.
- **06** 슬롯을 불러오면 원래 장면(`resumePoint`)으로, 두 번 불러도 보상 중복 없음(테스트).

## 화면 연결 지점 (프론트 인계)

모두 `game/src/core/`. 반환 오류는 화면 글이 아니라 코드 문자열. 「자동」은 엔진 흐름에서 이미 불림(기록만).

| 과제 | 함수 | 부를 곳 |
|---|---|---|
| 08 | `startProduction(s, comeback, R)` | 컨셉 회의가 끝나 `team.plans`에 계획이 생긴 뒤 |
| 08 | `setPartShares(s, comeback, parts, R, trackId?)` · `resyncFromRoles` · `productionView` · `stageShares` · `partSkew` | 파트 배분 화면 |
| 08 | `lockReleased(s)` | 발매 뒤(아직 흐름에 안 붙음) |
| 09 | `startTeaserPlan(s, comeback, R)` | 컨셉 결정 직후 |
| 09 | `dueTeasers(s, day)` → `markPublished(s, comeback, step, day)` | 하루 시작에 PULSE 공식 글 · BUZZ를 띄우고, 올린 직후 표시. false면 올리지 않음 |
| 09 | `setTeaserDay` · `addOptionalStep(…'mv'…)` · `removeOptionalStep` | 티저 일정 편집 |
| 09 | `relinkComeback` | 자동(proposeShift 안). `noRoom`이면 화면 처리 필요 |
| 24 | `registerRelease` · `recordAlbum` | 자동(발매 첫날 · 결산) |
| 24 | `shelfInOrder` · `shelfByCenter` · `shelfByMember` · `shelfWins` | 앨범 컬렉션 화면 |
| 26 | `eligibleProducts(products)` · `grantCostume(s, products, id, day, {billed})` | 의상 구매 · 선물 완료 때 |
| 26 | `recordWear(s, R, {day, member, costume, stage}, products)` | 방송 · 콘서트 · 촬영 당일 착용이 정해질 때 |
| 26 | `ownedCostumes` · `wearCount` · `setComplete` · `completedSets` | 의상 컬렉션 화면(세트는 가안) |
| 13 | `openTiers` · `missingFor` · `ownedSongs` · `makePlan` · `setPlan` · `settleConcert`(미리보기) | 콘서트 준비 화면 |
| 13 | `applyConcert(s, R, plan, {products})` · `flopChoices` · `chooseRescue` | 공연 날 · 예매 실패 때 |
| 27 | `trophiesOf` · `nominationsOf` · `replayOf` | 트로피 전시 화면 |
| 27 | `syncTrophies` | 자동(1위 · 수상 직후) |
| 11 | `scheduleConflict` · `soloOptions` → `chooseSolo` → `commitSolo` | 개인 활동 제안 화면. `choices`에 있는 것만 보여 줌 |
| 11 | `releaseSolo` · `creditPublished` | 개인 일이 실제로 공개될 때 · 하루 끝 |
| 14 | `monthEndReview(s, R)` | 월말 보고(buildMonthReport · runCompanyMonth) |
| 14 | `promote` · `canNegotiate` · `negotiate` · `delegate` · `takeBack` · `freedMinutes` | 커리어 화면 |
| 15 | `buyFacility` · `chargeUpkeep` · `officeStage` · `companySummary` | 회사 화면 · 월말 |
| 06 | `slotStore`(list · write · read · delete) · `saveMeta` · `resumePoint` | 저장 · 불러오기 화면 |

### 확인할 것 (Codex · 사용자)
1. 11: 자유 연습과 겹칠 때 `keep`(일정 유지)을 클라이언트 거절과 같게 보고 관계 −1을 줬다. 맞는지.
2. 26: 멤버 전용 의상은 「같은 의상을 네 명이 입으면 세트」에 걸릴 수 없다. 세트를 묶음 id 기준으로 바꿀지.
3. 09: 컴백을 옮길 자리가 없으면(`noRoom`) 티저 일정은 옛 날짜에 남는다. 화면에서 어떻게 알릴지.
4. 작업자가 정한 가안: 파트 최소 10% · 센터 25% · 수록곡 2 · 티저 21/14/7/3일 전 · 콘서트 비용 4:4:2 · 취소 뒤 3달 지연 · 승진 성과 = 1위 또는 시상 · 스태프 4종과 칸 수 · 월급 값 · 첫 주 책갈피 7일.

## #165 후속 · 09·26·11과 회의 연결 (2026-12-16)

이 절을 위의 초기안과 확인 목록보다 우선한다. [결정 기록 DEC-113](../../06-decisions/decision-log.md)에 맞춰 주간표에 날짜 이동 버튼을 추가하지 않는다.

- 09 · 날짜 변경 전 공개 일정을 먼저 검증한다. 트랙리스트와 영상만 허용 구간에서 통합한다. 자리가 없으면 원래 날짜와 신임, 제안 횟수를 유지하고 재편성 사유를 반환한다. 공개된 글은 다시 올리지 않는다.
- 08·09 · 타이틀과 앨범 계획이 정해지면 곡별 배분을 생성한다. 콘셉트 사진 발행 후 티저 계획을 잡고 회의 결과에서 확인한다. 발매일에는 배분을 먼저 잠그고 앨범을 기록한다.
- 26 · 승인된 멤버별 의상의 공통 setId로 묶는다. 각 멤버가 본인 소유 의상을 입은 기록만 인정한다. 기존 단일 상품 보유와 새 세트 완성은 구분한다.
- 11 · 자유 연습 유지(keep)는 고객 관계와 팀 일정에 영향을 주지 않는다. 명시적 거절(decline)은 기존 규칙을 유지한다.

## #168 후속 · 회의부터 컬렉션까지

- 회의 결과에서 곡별 파트를 편집한다. 합계와 최소 지분을 확인하고 적용한 곡만 저장한다. 발매 후에는 선반의 당시 배분을 읽는다.
- PULSE 공식 계정에서 예정일이 된 트랙리스트와 영상 티저 안내를 한 번씩 발행한다. 같은 날 두 단계를 묶고, 이미 올라간 콘셉트 사진을 재발행하지 않는다. 실제 영상이 없으면 재생 버튼을 만들지 않는다.
- 월말 개인 활동 제안에서 다음 달 실제 출연일을 검사한다. 방송과 겹치는 날은 막고 가능한 다른 참여일을 안내한다. 자유 연습은 유지하거나 해당 멤버의 일정만 교체한다.
- TEAM → 그룹 → 컬렉션에서 발매 앨범, 승인된 보유 의상의 착용 기록, 실제 수상 기록을 열람한다. 조회로 보상·관계·날짜는 바뀌지 않는다.

## #170 후속 · 저장과 운영

- 설정에서 수동 저장 3칸을 쓰고 타이틀에서 불러온다. 자동 저장과 백업은 별도다.
- 월말에 승진 자격을 확인하고 해당 평가에서 한 번 협상한다. 선임 이후 실장으로 일할 기간을 24개월 안에 남긴다.
- 회사 체급과 시설은 별도로 표시한다. 구입 전 잔고와 다음 달 유지비를 함께 확인한다.
- 공연은 보유곡과 보유 의상으로 구성한다. 예매와 실제 결산을 분리하고 같은 공연의 비용과 보상은 한 번만 처리한다.

### 운영 화면 검수 기준

- 06 · 타이틀의 첫 출근 화면은 저장 기록이 있을 때 불러오기를 표시한다. TEAM 설정과 수첩 저장에서 3칸을 관리한다. 불러올 때 슬롯은 그대로 두고 자동 저장과 백업을 순환한다. 더 높은 버전의 슬롯은 보호한다.
- 13 · 그룹에서 졸업 전, 컴백·고정 일정과 겹치지 않는 평일을 선택한다. 예매 당시 판매율을 보존한다. 초대 좌석은 매출에서 제외한다. 공연 당일 밤 한 번 정산하고 다음 화면에서 무대와 티켓을 확인한다. 녹음은 곡당 60분 가안이며 하루 최대 60분씩 기력 회복에 반영한다. 투어는 해외 활동 조건이 열릴 때까지 잠근다.
- 14 · 24개월 안에 실장으로 플레이할 기간을 남기기 위해 선임 승진 6개월, 선임 이후 9개월을 적용한다. 월말에 한 번 평가하고 선임은 위임 2건, 실장은 4건까지 담당한다. 선임 승진 시 인상 대신 위임 한도 1건을 더 받을 수 있다. 스태프 수를 초과할 수 없다.
- 15 · 연습실은 연습 성장, 부스는 공연 녹음 시간, 스태프는 일일 기력과 업무 위임에 연결한다. 회사의 기존 체급 명칭과 장부를 유지한다.

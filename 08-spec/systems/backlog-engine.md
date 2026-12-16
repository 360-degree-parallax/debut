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

# RES-061 게임 정식 제목 후보 겹침 확인 (관측 메모)

[RES-061 전체 관측 93행 · 연결 페이지 발췌 19행](../02-reference/observation-audit.csv)

작성: Claude 하위 조사, 2026-12-10. 상태: 탐색(부분 완료). 법률 판단 아님. 판단·결론·시사점은 쓰지 않음(메인이 씀).
근거표: [data/res-061-title-check.csv](data/res-061-title-check.csv) (R061-001~093, 행마다 URL·등급).
접속 지역: 이 실행 환경(한국어 판 `hl=ko&gl=KR`, iTunes는 kr·jp·us 각각 요청). 지역은 바꾸지 않음.
방법: 공개 API·공개 페이지만, 요청은 하나씩 약 2초 간격. 원자료는 세션 작업 폴더에만 둠.

## 1. 후보별 표

[사실] 앱 이름은 정규화 후 비교. iTunes는 검색어당 상위 50건 안에서만 봄(전수 아님). 0건은 "못 찾음"이지 "없음"이 아님.

| 후보 | App Store 같은 이름 수 (kr / jp / us) | Google Play (KR, 첫 화면) | Steam | itch.io (첫 페이지 54건) | 상표 | 같은 이름 엔터 IP |
|---|---|---|---|---|---|---|
| DEBUT | 3 / 3 / 1. 장르: 게임 아님(Lifestyle·Sports·Music). 같은 이름 중 `DEBUT: 셀프 데뷔 시뮬레이터`(Lifestyle, 2026-12-03, 개인 개발자)는 아이돌 데뷔 소재 습관 관리 앱 | 이름이 정확히 Debut인 앱은 못 봄. 이름에 Debut 포함 12건 안팎, 아이돌 소재 게임 `Debut: Idol Girl Group Story`(Simulation)·`연습생 일지`(Simulation)·`idoLiv`(Simulation) | 정확히 Debut인 게임 0. 이름에 Debut 포함 `K-pop Idol Stories: Road to Debut`·`Debut Project: Cooking Café`·`The Last Debut` 등 | 정확히 Debut 1건. K-pop 소재 `Debut Chance: A K-Pop Survival Show`·`Project: DEBUT`·`Debut / Japan Idol`·`IDOLife: debut or defeat` | 못 봄(아래 4장) | 제목에 데뷔가 들어간 방송: 「더 데뷔: 드림아카데미」(HYBE), 「데뷔스 플랜」(2025), 드라마 「데뷔조」(2024). "DEBUT" 웹툰은 못 찾음 |
| PROJECT BLOOM / PROJECT : BLOOM / 프로젝트 블룸 | 0 / 0 / 0 (us 검색은 이름에 Bloom이 든 게임 20건 이상, 정확히 같은 이름은 없음) | 정확히 같은 이름 앱 못 봄. `Bloom Project`(Sports, SPORTIGO), `Bloom G2W`(개발사 이름이 Project Bloom, Education) | `Project Bloom` 1건: Edom Games, Action·RPG·Strategy 턴제 로그라이크, 출시 예정(날짜 미정). 한국어 검색은 빈 결과 | 이름이 Project Bloom류인 것 5건 (개인 작품) | 못 봄 | `Project Bloom`(Game Freak 개발·Private Division 발행 액션 어드벤처 가제, 검색 요약만), `Project Bloomwalker`→`Bloomwalker`(Netmarble, 2026-09 보도). 아이돌 프로젝트·오디션·웹툰 이름으로는 못 찾음 |
| BLOOM (게임) | 5 / 8 / 7. 장르: Music·Productivity·Finance·Health 등 비게임이 대부분, 정확히 `Bloom`인 게임은 못 봄(Pikmin Bloom·Merge Bloom 등 이름에 포함 게임은 다수) | 이름이 Bloom·블룸·BLOOM인 앱 10건 이상. 게임은 `BLOOM`(Oxtail, Puzzle)·`Bloom`(AJS Studio, Puzzle). `블룸 Bloom`(Plain Bagel, Entertainment) | `Bloom` 3건(2020-01 Action·Indie / 2026-05 Casual·Sim / 2026-10 Adventure·Casual), `Bloom!` 1건(출시 예정) | 이름이 Bloom인 것 13건 | 못 봄 | BLOOM 이름의 아이돌 그룹·2025~26 오디션은 못 찾음. 비슷한 것: IZ*ONE 앨범 `Bloom*Iz`(2020), ZEROBASEONE `In Bloom`(곡·2023 데뷔쇼), THE BOYZ `Bloom Bloom`(2019), PRIMROSE 팬덤명 Bloom, 후쿠오카 K-POP 트레이닝 `Bloom In`(2023) |
| BLUV | 0 / 0 / 0 정확히 같은 이름. 포함형: `BLUV 빌럽`(Zenith Labs, Lifestyle, 2025-01-17, 성인 커뮤니티)·`Bluv AI`(Business, 2026-04-13)이 kr·jp·us 모두 노출 | `BLUV(빌럽)`(Zenith Labs, Social) 1건 | 결과 없음 | 정확히 같은 것 0. `Bluvtaggers` 등 포함형 | 못 봄 | 이름의 브랜드·그룹·게임·웹툰은 못 찾음 (비슷한 이름 블루브라운·블루바이블루만 나옴) |

## 2. 부분 관측
- [사실] `DEBUT`는 kr 스토어 개발사 `阳 孙`의 앱이 이름이 같고(2026-12-03 출시, 한국 iOS는 kr·jp 두 판) 소재가 연습생·프로듀서 구도임. 장르는 Lifestyle(자기관리). 게임 카테고리는 아님.
- [사실] `BLUV`는 정확히 같은 이름 앱이 없고, `BLUV 빌럽`이 이름을 먼저 쓰고 있음(iOS 2025-01-17). 소재는 성인 커뮤니티.
- [사실] `BLOOM`은 이름이 같은 앱이 분야별로 많음(투자·생산성·건강 등). 게임 카테고리에서 정확히 `Bloom` 한 단어인 앱은 iOS 검색 상위 50건에서 못 봄.
- [사실] `PROJECT BLOOM`은 Steam에 같은 이름 게임 1건(미출시), itch.io에 개인 작품 5건 있음. 큰 회사의 `Project Bloom`(Game Freak·Private Division)은 가제로 보도된 것을 검색 요약에서만 봄(원문 미확인).
- [모름] 위 이름들의 상표 등록·출원 여부와 상품류 9·41류 상태.

## 3. 같은 이름 IP (기사·검색 요약, 등급 D)
기사 검색은 미국 기준 검색 도구의 요약만 봄. 원문 대조 전이라 단독 근거 금지.
- `PROJECT : BLOOM`·`프로젝트 블룸`이 아이돌 프로젝트·오디션·웹툰 제목으로 쓰인 기사: 못 찾음.
- 이름이 BLOOM인 아이돌 그룹: 못 찾음. 어블룸(ablume, 피프티 피프티 출신 3인조)은 철자가 달라 참고로만 기록.
- 근거 링크는 CSV의 `기존 IP` 행.

## 4. 막힌 곳 · 직접 확인 방법 (우회하지 않음)
| 대상 | 관측 | 직접 확인 방법 |
|---|---|---|
| KIPRIS `www.kipris.or.kr` | TLS 연결이 상대편에서 끊김(connection reset). 화면 자체를 못 받음. 원인은 모름 | 브라우저에서 kipris.or.kr → 상표 검색에 DEBUT·데뷔·BLOOM·블룸·BLUV·빌럽·프로젝트 블룸을 넣고 상품류 9·41(필요하면 28·35)을 확인 |
| KIPRIS Plus `plus.kipris.or.kr` | 홈은 열림. 상표 검색은 API 키(가입)가 필요해 시도 안 함 | 위와 같음 |
| USPTO 상표 검색 | 페이지는 열리나 BLOOM·DEBUT 등 모든 검색이 "No results found". BLOOM이 0건일 수 없어 이 접속 결과는 못 씀 | tmsearch.uspto.gov에서 Wordmark 검색 후 Class 9·41 필터 |
| J-PlatPat | 첫 화면만 받음. 검색이 화면 조작·약관 동의형이라 안 함 | 商標 → 商標検索 → 称呼에 ブルーム·デビュー·ブルブ |
| WIPO Global Brand Database | 첫 요청 301. 검색은 안 함 | branddb.wipo.int에서 이름 검색, 상품류 9·41 |
| itch.io | DEBUT·BLUV 첫 요청 429. 20초 쉰 뒤 한 번 다시 받아 성공 | — |
| Steam | 연령 확인 화면은 만나지 않음. 한국어 "프로젝트 블룸"·BLUV 검색은 빈 결과 | — |
| Gematsu `project-bloom` | 직접 열면 404 | 검색 요약만 근거(D) |
| 가상 이름 VANTA·PULSE·LINK·BUZZ | 이번 범위 아님. 앱 이름 충돌은 확인하지 않음 | — |

## 5. 한계
- iOS는 검색어당 상위 50건, Google Play는 첫 화면, itch는 첫 페이지만 봄. 하위 순위는 못 봄.
- 앱 수는 스토어에 노출되는 앱이며 삭제·비공개 앱은 안 보임. 출시일은 iOS releaseDate(첫 출시)이고 Google Play는 확인하지 않음(NA).
- 상표는 이번에 한 건도 확인하지 못함(전부 막힘).
- Steam·itch의 장르·개발사는 일부만 읽음(NA 표기).

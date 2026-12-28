# RES-050 원문 대조 결과

[RES-050 관측 77행 · 근거 위치와 대조 범위](../02-reference/observation-audit.csv)

당시 표본 46건 중 확인 32건, 수정 6건, 삭제 0건, 미확인 8건.

- 대상 문서: [res-050-custom-protagonist-survival.md](res-050-custom-protagonist-survival.md) + [data/res-050-custom-protagonist-survival.csv](data/res-050-custom-protagonist-survival.csv)
- 대조일: 2026-12-10 · 별도 세션 검토
- 방법: 인용된 공개 페이지를 하나씩 열어 봄(위키백과 action=raw, 카카오페이지·네이버 시리즈는 Chrome 렌더, Steam·논문 PDF는 curl). 요청은 하나씩 2초 이상 간격. 로그인·가입·결제·내부 API 호출 없음. 연령 확인이 걸린 페이지(19세 작품, 성인 게임, 18+ 인디 게임)는 열지 않음. 대조표 한 줄은 같은 원문에서 온 CSV 행 묶음을 함께 센 것.
- 접속: 이 환경의 클라우드(미국 쪽) 프록시. 카카오페이지·네이버 시리즈·Steam은 한국어/영어 공개 화면이 열림.
- 우선 확인한 것: PRODUCE 101 시즌2 결승 5.2%·투표, Boys Planet 5,243만 표, 조작 판결·X1 해체, 카카오페이지 아이돌 소재 작품 조회수, 네이버 시리즈 4건, BL 게임 고정 주인공, 커스텀 주인공 사례.

## 대조표

| # | 항목(값) | 위치(MD 절·CSV record_id) | 판정 | 원문에서 본 것 | 고칠 것 |
|---|---|---|---|---|---|
| 1 | Togainu no Chi: 고정 주인공 Akira, 성우 Kosuke Toriumi(PS2·애니·드라마CD) | §5 A1 · R050-001 | 확인 | 위키 Characters: 'The game's protagonist' Akira, Toriumi (PS2, Anime, Drama CD) | 없음 |
| 2 | DRAMAtical Murder: 고정 주인공 Aoba Seragaki, 23세, 능력 Scrap | §5 A1 · R050-002 | 확인 | 위키(Dramatical Murder로 넘어감) Gameplay·Characters: 플레이어가 Aoba 역 | 없음. URL 표기만 Dramatical_Murder가 맞음 |
| 3 | 萌娘百科: BL 게임 남주는 입체적, 플레이어는 상제 시점, 乙女·Galgame은 대입 중시 | §5 A1 · R050-003~004 | 확인 | 문장 「相对注重玩家本人代入恋爱体验的乙女游戏与Galgame，BL游戏的男主角通常有着更加立体的设定…」(등급 C 유지) | 없음 |
| 4 | Love and Deepspace 주인공 「이름·외모·목소리를 바꿈」 | §2 TL;DR 1 · §5 A3 · R050-012 | 수정 | 위키에는 이 서술이 없음(customiz는 IGN의 피부색 조명 비판 문장뿐). PocketGamer 리뷰는 「deep customisation options for your main character」 + 1인칭. 이름·목소리 변경은 원문에서 못 찾음 | 「외모 커스터마이징(리뷰·위키 IGN 평 근거)」으로 줄임. CSV 값 고침. MD A3 표·TL;DR은 메인이 고침 |
| 5 | L&D 글로벌 3일 다운로드 1,000만, 2025년 가입 5,000만 | §5 A3 · R050-013~014 | 확인 | 위키 Reception: surpassed 10 million by the third day, 50 million registered by 2025(위키 서술, 원 출처 미확인은 MD가 이미 적음) | 없음 |
| 6 | L&D 일본 2024-01~09 약 3,000만 달러(Sensor Tower) | §5 A3 · R050-015 | 확인 | 위키: Sensor Tower, 일본에서 가장 많이 받고 매출 1위 interactive story, nearly $30 million | 없음 |
| 7 | Tears of Themis 「이름만 변경, 말 없는 주인공, 24세 여성 변호사」 | §2 TL;DR 1 · §5 A3 · R050-016 | 수정 | 위키: playable silent protagonist, 24-year-old female attorney. 이름을 바꿀 수 있다는 서술은 위키에 없음 | 「이름만 변경」 부분은 미확인으로 표시. CSV 값 고침. MD A3 표·TL;DR은 메인이 고침 |
| 8 | Mystic Messenger 이름 고름, 루트당 11일, 출시 1년 뒤 250만 다운로드 | §5 A3 · R050-017~018 | 확인 | 위키 Plot: 이름은 플레이어가 고름. Gameplay: 첫날+공통 3일+개별 6일+파티 1일 = 11일. 1년 뒤 2.5 million downloads | 없음 |
| 9 | L&D 리뷰: 커스텀·1인칭이라 대입 부추김 / 주인공이 자기 성격이 뚜렷함 (「리뷰어 의견이 갈림」) | §5 A3 · R050-019 | 수정 | PocketGamer 리뷰 한 편이 두 말을 함께 함(self-insert를 부추기는데 주인공은 badass한 성격) | 「리뷰어가 갈림」→「한 리뷰 안에 두 평이 같이 있음」. CSV 메모. 결론 영향 없음 |
| 10 | 筑波大 2016(松崎愛): 인터뷰 5명, E 俯瞰 / D(남성) 感情移入, 대부분 対等な関係性 | §5 A4 · R050-021~023 | 확인 | 초록(PDF)과 같음 | 없음 |
| 11 | Zhou 외 2021 IJOC: 중국 여성 174명, BL 편향 → 동일시 → 몰입 | §5 A4 · R050-024~025 | 확인 | PDF 초록·방법: 174 Chinese female participants, 같은 줄거리를 BL/이성애로 읽힘 | 없음 |
| 12 | 브런치 칼럼: BL은 관찰자 자리 | §5 A4 · R050-026 | 확인 | 본문 문장 같음(필자 의견, 등급 C 유지) | 없음 |
| 13 | 나무위키 드림물 pixiv 별도 태그(검색 요약) | §5 A4 · R050-027 | 미확인 | 나무위키는 Cloudflare 확인 화면이라 열지 않음 | 직접 확인 필요 |
| 14 | 大阪大 2024 졸업논문 夢小説 | §5 A4 · R050-028 | 미확인 | 이 세션에서 열지 않음(등급 D 행) | 없음 |
| 15 | itch.io 포럼 글 BL 커스텀 MC 요청 | R050-006 | 미확인 | HTTP 429(요청 제한)로 열리지 않음 | 없음 |
| 21 | 「14년 차 천재 연습생의 데뷔 공략」 262.1만 · 9.7 · 회귀 | R050-043~045 | 확인 | 화면 같음. 줄거리: 7년 전으로 회귀, 프로그램 성공 | 없음 |
| 23 | 「먼치킨 아이돌의 역대급 서바이벌」 조회 5,648 | §5 B1 표 · R050-052~054 | 수정 | 2026-12-10 화면 5,658(10 늘었음), 평점 10.0, 회귀 키워드, 소개 한 줄 같음 | 5,648 → 5,658(조회수는 계속 변함). CSV 값 고침. 결론 영향 없음 |
| 25 | 「전남친을 아이돌 서바이벌에서 만나면」 카카오 19세판 조회 2,877 | R050-058 | 미확인 | 19세 작품 페이지라 열지 않음(연령 확인 대상) | 없음 |
| 26 | 네이버 시리즈 「아이돌 서바이벌」 검색 결과 4건 모두 BL 19금 (127화·6권·1권) | §2 TL;DR 3 · §5 B1 · R050-059~062 | 수정 | 웹소설 탭 4건 모두 19금 BL은 맞음. 그러나 4건 중 2건이 같은 작품(전남친을 아이돌 서바이벌에서 만나면 연재판 127화 + 단행본 4권) → 작품은 3개. 평점 0.0 표기도 같음 | 「4건」→「4건(작품 3개)」. MD §2·§5는 메인이 고침 |
| 27 | 리디 페이지 봇 확인에 막힘, 리디 작품 2개 값(148화·113화) | R050-063~065 | 미확인 | 다시 열어 보니 403 'Just a moment...'. 우회 안 함. R050-063(막혔다는 서술)은 사실 확인, 064·065(값)는 못 열어 미확인 | 직접 확인: https://ridibooks.com/books/111116041 |
| 28 | 「데뷔 못 하면 죽는 병 걸림」 소설 7.3억 · 웹툰 1.2억 | §5 B1 · R050-066 | 확인 | 카카오페이지 검색: 웹소설 조회수 7.3억, 웹툰 1.2억(연재중) | 없음 |
| 30 | Next Star(Steam): 15주 서바이벌 쇼 연습생, 출시 전, 리뷰 없음, Character Customization·Romance 태그 | §2 TL;DR 4 · §5 B2 · R050-068~069 | 확인 | 스토어: 15-week survival show, five performances, 'No user reviews', Coming soon, 태그 확인 | 없음 |
| 31 | Love in the Spotlight(Steam): 고정 여주 Amber Collins, 걸그룹 서바이벌, 남주 4명, 출시 전 | §5 B2 · R050-070~071 | 확인 | 스토어 설명 같음. 'No user reviews', Coming soon | 없음 |
| 32 | K-pop Idol Stories 54% 긍정 187건(본편) · 데모 96% 162건 | §5 B2 · R050-072~073 | 확인 | 스토어: 54% of the 187 user reviews / 96% of the 162 (demo) | 없음 |
| 33 | Idol Manager 90% 긍정 1,366건(영어 기준), Idling Idol 74% 27건 | §5 B2 · R050-074~075 | 확인 | 스토어: 90% of the 1,366 user reviews in your language / 74% of the 27 | 없음 |
| 34 | 더 루키(프론티아) 활동 표시 48.5만 (RES-024 재사용) | §5 B2 · R050-076 | 미확인 | RES-024 CSV 값을 옮긴 행이고 프론티아는 이 세션에서 열지 않음 | RES-024 대조에서 확인 |
| 35 | PRODUCE 101 시즌2 결승 5.197%(전국, 「TNMS 각주」) | §2 TL;DR 5 · §5 B3 · R050-079 | 수정 | 시청률 표: 11화 5.197%는 AGB Nielsen 전국(서울 5.088%), TNmS 전국은 같은 줄 6.4%. 값 5.197은 맞고 기관 표기가 틀림 | 「TNMS 각주」→「AGB Nielsen 전국(TNmS는 6.4%)」. CSV 메모. MD §5는 메인이 고침 |
| 36 | PRODUCE 101 시즌2 결승 투표 약 1,600만 | §2 TL;DR 5 · §5 B3 · R050-078 | 미확인 | 위키 문장: 「More than 16 million people cast their votes … around 30% of population」(투표한 사람 수). 이 문장이 인용한 Billboard(2017-11-12) 원문은 「over 10 million votes … one-fifth of South Korea's population」. 두 값이 달라 1,600만을 확인 못 함. 한국 보도 원문은 못 찾음 | 「약 1,600만 표」→「위키는 1,600만 명 이상, 인용 원문 Billboard는 1,000만 표 이상(둘이 다름)」. 단위도 표가 아니라 명. 결론 영향 있음(아래). CSV 메모만 |
| 37 | PRODUCE X 101 결승 3.892%, 12회 평균 2.300% (AGB Nielsen) | §5 B3 · R050-080~081 | 확인 | 시청률 표 12화 3.892%, 평균 2.300% (AGB Nielsen 전국) | 없음 |
| 38 | Boys Planet 1차 생존 발표 52,434,522표, 176개국 | §2 TL;DR 5 · §5 B3 · R050-082 | 확인 | 헤럴드뮤즈 2023-03-02 원문: 진행자가 「176개국에서 52,434,522표」라고 말함. 위키도 같음 | 없음 |
| 39 | Boys Planet 한국 약 1,190만·글로벌 약 4,050만 | §5 B3 | 확인 | 위키: Koreans 11.9 million, global 40.5 million (위키 서술) | 없음 |
| 40 | Boys Planet 최종 주 9,398,916표(184개국) | §5 B3 · R050-083 | 확인 | 위키: 8,177,501 + 1,221,415 = 9,398,916, 184개국. 인용 일간스포츠 기사는 안 열음 | 없음 |
| 41 | Boys Planet 평균 시청률 0.818%, 결승 시청자 약 33.8만, 10주 연속 10대 여성 1위 | §5 B3 · R050-084~086 | 확인 | 위키 표 평균 0.818%(Nielsen Korea 전국), 12화 0.338(백만 명), 인용 스타뉴스 제목 「女10대 시청률 전채널 10주 연속 1위」 | 없음 |
| 42 | I-LAND 국내 0.7~1.7%(Mnet+tvN), 국제 온라인 화당 약 1,360만 조회, 숨은 카메라 논란 | §5 B3 · R050-087~089 | 확인 | 위키 표 합계 0.7~1.7%, 「13.6 million views per episode」(누적). 숨은 카메라 문장은 위키가 '신뢰 어려운 출처' 표시 | 없음 |
| 43 | 조작 사건: 2019-08-01 272명 고소 → 2019-11-05 PD 구속 → 2020-05-29 1심 PD 징역 2년·벌금 3,700만원, 총괄 PD 20개월, 네 시즌 인정 | §2 TL;DR 5 · §5 B3 · R050-090 | 확인 | 위키: 272 viewers 08-01, arrested(체포 영장은 같은 날 발부) 11-05, 2020-05-29 Ahn two years + ₩37 million, Kim 20 months, 네 시즌 인정 | 없음. 위키 서술 기준(판결문은 열지 않음) |
| 44 | X1 2020-01-06 해체, 일부 브랜드 광고 취소·보류, Iz*One 활동 중단 | §2 TL;DR 5 · R050-091 | 확인 | 위키 Produce X 101: disbanded on January 6, 2020. 광고: several brands cancelled or on hold. 조작 문서: Iz*One going on hiatus | 없음 |
| 45 | 2020-11 법원이 조작 피해 연습생 2명(성현우·강동호) 이름 공개 | §5 B3 · R050-092 | 확인 | 위키: 2020-11-18 항소심에서 명단 공개, 시즌2 문서: 성현우·강동호 순위 조작 | 없음. 위키엔 「서울고법」·「판결」 표기 없이 항소심 재판으로만 적힘 |
| 46 | PRODUCE X 101 PD수첩(2019-10-15) 익명 주장 / 위키 「조사가 대중 인식에 영향」 | §5 B3 · R050-093~094 | 확인 | 위키 문장 같음(익명 주장은 주장 그대로 적혔음) | 없음 |

## 정리

- Guilded Hearts(R050-007·008)는 조사자가 이미 지운 행이라 대조 대상에서 뺌.
- 위키 값은 위키가 인용한 원문 일부(헤럴드뮤즈, Billboard)만 열어 봄. 닐슨·기사 원문 전체와는 다시 맞추지 않음.
- 결론 영향: **있음(수치·표현 3곳, 방향은 안 바뀜)**.
  1. §2 TL;DR 5 · §5 B3 · R050-078: 「투표 약 1,600만」 — 위키는 16 million **people**(인구의 약 30%)이라 적었는데, 그 문장이 인용한 Billboard 원문은 「over 10 million votes … one-fifth of population」. 1,600만은 확인하지 못함. 맞는 값 후보: 「1,000만 표 이상(Billboard 2017-11-12)」. 근거 https://www.billboard.com/music/music-news/k-pop-audition-shows-produce-big-results-south-korea-music-industry-8031250/ · https://en.wikipedia.org/wiki/Produce_101_season_2. 결승 5.2% 시청률은 맞음.
  2. §2 TL;DR 3 · §5 B1: 네이버 시리즈 「서바이벌 제목 BL 19금 4건」 → 4건은 3개 작품(전남친… 연재판 + 단행본). 근거 https://series.naver.com/search/search.series?t=novel&q=%EC%95%84%EC%9D%B4%EB%8F%8C%20%EC%84%9C%EB%B0%94%EC%9D%B4%EB%B2%8C
  3. §2 TL;DR 1 · §5 A3: 「L&D·Mystic Messenger·Tears of Themis는 이름을 바꿀 수 있는 쪽」 — 인용한 위키로 확인되는 것은 Mystic Messenger뿐. L&D는 외모 커스텀(PocketGamer·IGN), Tears of Themis는 말 없는 24세 여성 변호사까지만 확인. 이름 변경은 원문에서 못 찾음(없다는 증거는 아님).
  - 결론 아닌 수정: 5.197%는 AGB Nielsen 전국(TNmS 아님, TNmS는 6.4%), 먼치킨 조회 5,648 → 5,658.
- MD 결론 문장(§1·§2·§7·§8)은 고치지 않았다. 위 수정은 메인이 반영.
- CSV: 확인 70행·수정 6행·미확인 9행에 문구를 붙임. 값을 바꾼 행: R050-012(커스텀 서술 줄임), R050-016(이름 변경 서술 뺌), R050-052(5648 → 5658). R050-078 값(16000000)은 결론 영향이라 그대로 두고 메모만 붙임. `python3 research-db/build.py` 오류 0(경고 1은 다른 조사).

[작품 소개와 주인공 설정](res-050-custom-protagonist-survival.md)을 기준으로 갱신했다. 플랫폼 평점과 과거 조회수는 제외했다.

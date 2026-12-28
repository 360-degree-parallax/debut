# RES-076 Steam 업적 구조와 달성률 분포 — 수집 메모

[RES-076 전체 관측 225행 · 연결 페이지 발췌 161행](../02-reference/observation-audit.csv)

관측일 2026-12-11. 결론·시사점은 쓰지 않음(메인이 씀). 근거 등급 A(Steam 공개 업적 페이지를 직접 읽음), 숫자 종류 관측.

## 파일
- `data/res-076/steam-games.csv` — 게임 23개, 한 줄씩(업적 수·숨김 수·최고/중앙/최저·첫 진행·첫 엔딩·전 엔딩·수집·유형별 개수)
- `data/res-076/steam-achievements.csv` — 업적 1,105줄(이름·짧은 설명·달성률·유형)
- `data/res-076-steam-achievements.csv` — 공통 22칸, 138줄(R076A-001~138, 게임당 6줄)
- 원자료(HTML)는 세션 작업 폴더에만 둠.

## 표본 (23개)
- 여성향·연애 VN 7: Hakuoki Kyoto Winds(589530), Hakuoki Edo Blossoms(733340), Cinderella Phenomenon: Evermore(1496180), Dream Daddy(654880), Boyfriend Dungeon(674930), Ladykiller in a Bind(560000), Date Everything!(2201320)
- 육성·아이돌·경영 8: Idol Manager(821880), Princess Maker 5(724250), Princess Maker 2 Refine(523000), Long Live The Queen(251990), Monster Prom(743450), Monster Prom 2(1140270), Valthirian Arc(785850), Hustle Cat(453340)
- 군상극·분기 스토리 8: Danganronpa THH(413410), Zero Escape Nonary Games(477740), DDLC Plus(1388880), Slay the Princess Pristine Cut(1989270), Detroit(1222140), Pentiment(1205520), Kentucky Route Zero(231200), VA-11 Hall-A(447530)
- RES-072에 이미 있는 6개(310080, 745960, 1618230, 359390, 568770, 1129190)는 다시 모으지 않음.

## 빠진 게임과 이유
- Collar x Malice, Piofiore, Mystic Messenger, 13 Sentinels: Steam에 없거나 검색에서 못 찾음(모름).
- Nameless(337930), Dandelion(321290): 업적 통계 페이지가 오류 화면(업적 없음 추정, 확인 못 함) → 제외.
- Code: Realize, Norn9, Café Enchanté, Tokimeki Memorial, Our Life: Beginnings & Always 등: Steam 검색에서 못 찾았거나 RES-072에 있음.
- Hatoful Boyfriend: RES-072 것을 씀(다시 안 모음).
- 예정 분량 20~25개 안에서 23개로 멈춤.

## 방법과 한계
- 주소: `steamcommunity.com/stats/<appid>/achievements?l=english` → 로그인 없이 열림, 302로 `/achievements/<appid>`에 넘어가는 공개 페이지. 달성률은 페이지 안 `globalpercentages`, 이름·설명·숨김 표시는 같은 페이지 데이터에서 읽음. 요청은 2초 간격, 우회 없음. 막힌 곳 없음(위 두 게임 제외).
- 앱 번호·출시 연도는 Steam 공개 상점 검색·appdetails 응답으로 확인.
- 달성률 분모는 Steam 보유자(방치 계정 포함, 분모 비공개). 구매자 중 비율이고 플레이한 사람 중 비율이 아님. 스냅샷 날짜에 따라 변함.
- 숨김(hidden) 표시가 true여도 이 페이지에는 설명이 보이는 게임이 있음(Detroit 47/48 등). 숨김 개수는 표시값 그대로.
- 업적 유형은 조사자 판단 한 사람의 분류(자기 검수 없음, 이중 코딩 안 함). 이름·설명 기준 규칙 + 게임별 손 분류. 애매한 것: 루트 시작·클리어는 '관계', 육성 게임의 '알바·수업 해보기'는 '반복'(행동 1회), 경영 게임 이벤트 결과는 '선택'.
- 설명(description_ko)은 패턴 번역 + 나머지는 '(원문 요약)'으로 영문 원문을 70자 안쪽으로 줄여 둠. 한국어 번역이 아닌 줄이 많음.
- 첫 엔딩 칸은 게임마다 기준이 다름(별도 '첫 엔딩' 업적이 없으면 엔딩/루트 클리어 최고값 또는 본편 완주 업적). 기준은 steam-games.csv `note`에 있음.
- Dream Daddy·Boyfriend Dungeon·Ladykiller·Date Everything!은 여성향이라기보다 연애 시뮬(일부 성인 내용 포함). 장르 칸은 '여성향·연애' 묶음으로 둠.
- 출시 연도가 서로 다름(2013~2025). 오래된 게임일수록 분모에 방치 계정이 많음.

## 관측 [사실]
- 23개 합 업적 1,105개. 달성률 중앙값 17.0%, 5% 미만 20.1%, 50% 이상 12.2%.
- 게임별 중앙값: 여성향 7개 중앙 16.5%, 육성 8개 중앙 15.2%, 군상극 8개 중앙 19.7%(게임 중앙값들의 중앙).
- 유형별 중앙 달성률(업적 단위, 유형 분류는 조사자 판단): 진행 36.5%(92개) · 반복 24.5%(67) · 관계 20.5%(184) · 숙련 20.5%(105) · 선택 16.4%(224) · 발견 14.9%(135) · 수집 12.8%(74) · 엔딩 3.9%(188) · 메타 1.8%(23). 엔딩 3.9%는 Princess Maker 2 Refine의 숨김 직업 엔딩 약 70개가 크게 영향.
- 첫 진행 업적(챕터·프롤로그가 있는 게임): 41.1~94.3%. 챕터를 이어 가는 게임에서 다음 챕터로 갈수록 값이 줄어듦(Hakuoki Kyoto Winds 83.8→69.4→59.6→53.1→50.2, Danganronpa 78.6→57.0→46.8→41.0→38.2→37.0, Detroit 첫 장 87.9 · 완주 39.7).
- Hakuoki 두 편은 인물 루트 시작·클리어 업적이 한 인물당 2개씩이고, 전부 클리어한 비율은 3~5%대(모든 엔딩 영상 4.8·5.3%, CG 4.7·4.3%).
- 한 게임 안 모든 엔딩류 업적이 같은 값대에 몰린 게임: Zero Escape VLR 엔딩 29~32%, Cinderella Evermore 17.9~44.8%.
- 중앙값이 가장 낮은 게임: Monster Prom 2(2.1%), Monster Prom(5.4%), Kentucky Route Zero(5.9%), Date Everything!(6.8%). 가장 높은 게임: Hustle Cat(40.6%), Detroit(31.9%), Zero Escape(30.1%). Hustle Cat은 업적 12개뿐.
- 전 업적·전 엔딩·전 수집류('메타') 달성률: Hakuoki 3.6·3.3%, Ladykiller 3.3%, Valthirian 1.4%, VA-11 4.0%, Date Everything 0.1~0.5%, Monster Prom 1.0%.
- 첫 엔딩 업적이 따로 있는 게임: Monster Prom 53.4%(첫 비밀 엔딩), Slay the Princess 66.3%, Long Live The Queen 43.9%, Zero Escape VLR 35.3%.

## [모름]
- 분모(실제 플레이한 사람 수)와 게임별 판매량. 위 비율은 플레이 완주율이 아님.
- 같은 게임의 시간에 따른 변화(1회 스냅샷).

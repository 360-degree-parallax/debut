# RES-038 원문 대조 (해외 여성향 시장)

원문 대조 결과: 확인 24 / 수정 5 / 삭제 0 / 미확인 0 (대상 29)

- 날짜: 2026-12-10
- 대조자: Claude (조사자 Codex와 다른 조사자)
- 대상: [res-038-overseas-market.md](res-038-overseas-market.md) (35줄) · [data/res-038-overseas-cases.csv](data/res-038-overseas-cases.csv) (20행)
- 기준: [research-quality-standard.md](../05-validation/research-quality-standard.md) §2 등급 · §6 CSV 규격 · §7 원문 대조
- 방법: 공개 페이지·PDF를 `curl`로 하나씩(2초 간격) 받고 `pdftotext`·`python3 -I`로 읽음. Sensor Tower PDF 26쪽은 그림으로도 그려 막대 색(범례)을 눈으로 맞춤. 접속 지역은 이 환경 기본(Google Play는 `hl=en&gl=US`로 봄).
- CSV에 `record_id`가 없어 행 번호(헤더 빼고 r1~r20)로 적음. MD 6~25줄은 CSV r1~r20과 같은 내용이라 CSV 행으로 한 번만 셈.
- 원자료(PDF·HTML)는 세션 작업 폴더에만 둠. 저장소에 올리지 않음.

## 대조 표

| # | 주장 | 위치 | 판정 | 원문 근거 (URL + 짧은 요약) | 고칠 내용 |
|---|---|---|---|---|---|
| 1 | 사례 20개, 고유 19개(LADS 중복) | MD 2 | 확인 | CSV 20행, Love and Deepspace가 r3·r11 두 번 | — |
| 2 | 여성향 게임 글로벌 매출 중 일본 34% (2025 H1) | MD 4 | 확인 | [Sensor Tower 2025 Japan Mobile Gaming Insights p26](https://assets.ctfassets.net/vfkpgemp7ek3/5nAPzKbgTyMvloJMc9zmXz/bc0ac76c138457cb6950a75b11b58817/2025_Japan_Mobile_Gaming_Insights_Report.pdf#page=26): 본문 "Japan accounts for 34% of otome game revenue in 2025 H1, ranking second globally" | 등급 B · 추정으로 적기 |
| 3 | 중국 37% (2025 H1) | MD 4 | 확인 | 같은 쪽 막대그림. 청록(China) 37%, 보라(Japan) 34%. 본문 "일본 2위"와도 맞음 | 그림에서 읽은 값이라고 적기 |
| 4 | 2023 H2 일본 69% · 중국 17% | MD 4 | 확인 | 같은 그림. 2023 H2 보라 69%, 청록 17%. (참고: 2024 H1 일본 43%·중국 41%, 2024 H2 일본 37%·중국 41%) | 중간 두 반기 값도 같이 적으면 흐름이 보임 |
| 5 | 범위: 앱스토어·Google Play 추정, 서드파티 안드로이드·웹 매출 제외 | MD 4 | 수정 | p26 주석: App Store·Google Play 추정. 사전 설치·재다운로드·서드파티 안드로이드 스토어 제외. 매출은 **총액(스토어 수수료 포함)**. 기준 시점 2025-09-01. '웹 제외'는 원문에 글로 없음(두 스토어만 세니 범위 밖일 뿐) | "웹 결제는 범위 밖(원문 명시 아님)", "총액 기준", "2025-09-01 기준"을 덧붙임 |
| 6 | '여성향 로맨스 테마 게임' 번역 | MD 4 | 확인 | p26: 'Otome'은 Sensor Tower Game IQ의 테마. "여성 대상 스토리 중심 연애 게임, 여러 남성 캐릭터와 관계를 쌓음" | 번역은 맞음. 'Otome(오토메) 테마, Game IQ 분류'라고 원어를 같이 적으면 좋음 |
| 7 | 이 수치를 DEBUT 웹게임 TAM으로 쓰지 않음 | MD 4 | 확인 | 원문 범위가 모바일 앱 스토어 매출뿐. 웹·PC 없음 | 적절함. 그대로 둠 |
| 8 | Ensemble Stars Music 1위 (2025 1~7월 일본 매출) | CSV r1 · MD 6 | 확인 | p26 오른쪽 표 "Japan Top Otome Games Unified · Jan 1–Jul 31, 2025 · Revenue" 1위 Ensemble Stars!! Music (Happy Elements) | 정식 이름은 'Ensemble Stars!! Music'. 'Unified'(iOS+Google Play 합침) 적기 |
| 9 | Disney Twisted Wonderland 2위 | CSV r2 · MD 7 | 확인 | 같은 표 2위 (Sony) | — |
| 10 | Love and Deepspace 3위 | CSV r3 · MD 8 | 확인 | 같은 표 3위 (Paper Games). 다운로드 표에선 2위 | — |
| 11 | IDOLiSH7 4위 | CSV r4 · MD 9 | 확인 | 같은 표 4위 (BANDAI NAMCO) | — |
| 12 | 18TRIP 5위 | CSV r5 · MD 10 | 확인 | 같은 표 5위 (Liberent) | — |
| 13 | Uta no Prince-sama 6위 | CSV r6 · MD 11 | 확인 | 같은 표 6위 (BROCCOLI) | — |
| 14 | A3! 7위 | CSV r7 · MD 12 | 확인 | 같은 표 7위 (Liberent) | — |
| 15 | Promise of Wizard 8위 | CSV r8 · MD 13 | 확인 | 같은 표 8위 (coly) | — |
| 16 | Devil Butler and the Black Cat 9위 | CSV r9 · MD 14 | 확인 | 같은 표 9위 (Kousuke Wakayama). 다운로드 표에선 3위 | — |
| 17 | Break My Case 10위 | CSV r10 · MD 15 | 확인 | 같은 표 10위 (coly) | — |
| 18 | Love and Deepspace 'market breakout' (China/global) | CSV r11 · MD 16 | 수정 | [Sensor Tower 블로그 2024 일본 리포트](https://sensortower.com/blog/2024-japan-mobile-gaming-market-insights): 2023년 일본이 오토메 글로벌 매출 70%. 2024 H1 LADS 출시로 중국 비중 45%. LADS 일본 2024 1~7월 2,100만 달러 넘음(일본 오토메 매출 3위). LADS 글로벌 2억 달러(2024-08-11까지) 중 중국 65%, 일본 11% 넘음 | 'market breakout'은 뜻이 흐림. 위 숫자와 기간을 적고 B · 추정. **주의**: 같은 Sensor Tower인데 2024 H1 중국 비중이 블로그 45% vs 2025 보고서 그림 41%로 다름(추정값 수정으로 보임). 두 값을 섞지 않기 |
| 19 | Tears of Themis 'official listing' (China/global) | CSV r12 · MD 17 | 수정 | [Google Play `com.miHoYo.tot.glb`](https://play.google.com/store/apps/details?id=com.miHoYo.tot.glb): 공식 페이지 있음. 제공사 COGNOSPHERE PTE. LTD.(HoYoverse). 다운로드 100만+. 2026-09-02 업데이트. "법정 연애 추리 게임" | `glb`는 **중국 밖 글로벌판**이라 중국 시장 근거가 아님. 시장 칸을 'global(중국 개발사)'로. 등록 사실만 보여 주며 매출 근거 아님. 등급 A · 관측(스토어 표시값) |
| 20 | GMMTV YouTube 공식 채널 유통 | CSV r13 · MD 18 | 확인 | [BKK News 24 태국 BL 가이드 2026](https://bkknews24.com/en/entertainment/thai-bl-series-guide-2026/): "GMMTV는 방송 뒤 공식 YouTube에 전편, 다수 영어 자막" | 보도 기사 = B. 시청 수·매출 근거는 아님 |
| 21 | iQIYI 유통 | CSV r14 · MD 19 | 확인 | [World of BL / iQIYI](https://world-of-bl.com/index.php/Main/IQIYI): 태국 BL 작품 다수가 iQIYI 목록에 있음. 일부는 VIP 유료 | 팬 위키 = 비공식 목록 → D(후보 찾기용). 단독 결론 금지 |
| 22 | WeTV 유통 | CSV r15 · MD 20 | 확인 | [BLGL Hub 태국 BL](https://blglhub.com/thai-bl/): 2026년 태국 BL 여러 편 방영처 WeTV(예: Police in Love) | 비공식 일정 사이트 = D |
| 23 | Viki 유통 | CSV r16 · MD 21 | 확인 | [World of BL / Platform](https://world-of-bl.com/index.php/Main/Platform): 여러 작품 "Also on Viki". BLGL Hub에도 태국 작품 방영처 Rakuten Viki | 인용한 쪽은 플랫폼 전체 색인. 'Main/Viki' 쪽이 더 정확. D |
| 24 | Our Life: Beginnings & Always — 목록·평가 수 보임 | CSV r17 · MD 22 | 확인 | [itch.io Games like Blooming Panic](https://itch.io/games-like/1103651/blooming-panic): 목록에 있음(GB Patch), 평가 수 표시됨(약 7.9천) | 'games-like'는 추천 알고리즘 목록. 순위·매출 아님. 평가 수는 대리 지표 |
| 25 | Blooming Panic — 제작자 프로필 | CSV r18 · MD 23 | 확인 | [robobarbie.itch.io](https://robobarbie.itch.io/): Blooming Panic 있음 | — |
| 26 | A Date with Death — 목록·평가 수 보임 | CSV r19 · MD 24 | 확인 | 같은 games-like 쪽에 있음(Two and a Half Studios), 평가 수 표시 | 위 24와 같은 한계 |
| 27 | Seek / Query / Love — 목록·평가 수 보임 | CSV r20 · MD 25 | 수정 | 같은 쪽 첫 칸. itch 이름은 **'seekL'**(부제 Seek / Query / Love). 제작자 robobarbie = Blooming Panic 제작자와 같음 | 이름을 'seekL (Seek / Query / Love)'로. r18과 같은 제작자라 독립 사례 2개로 세지 않기 |
| 28 | 태국 = 영상 유통 인접 증거, itch = 리스팅 기반, 매출·국적 미확인 | MD 26 | 확인 | 위 21~27 원문과 맞음 | 적절함 |
| 29 | 근거 등급·CSV 규격 | CSV 전체 · MD 전체 | 수정 | 기준 §2·§6: `record_id`, `evidence_grade`(A~D·U), `value_type`, `value`·`unit`·`denominator`, `observed_at` 필요 | CSV 헤더가 `market,case,evidence,source` 4칸뿐. 등급·숫자 종류 없음. 순위를 `metric=revenue_rank`, `value=1`, `unit=rank`로 나누기. 권장 등급: Sensor Tower = B·추정, Google Play·itch 표시값 = A·관측, BKK News 24 = B·보도, 팬 위키·일정 사이트 = D. MD 머리 상태도 '원문 대조 완료'로 |

## 해석 점검

- [사실] 일본 비중이 69% → 34%로 줄었다. [해석] 이것은 일본 시장이 줄었다는 뜻이 아니다. 같은 그림에서 전체 막대가 약 2.4억 달러(2023 H2)에서 약 4.9억 달러(2025 H1)로 커졌다. 일본 금액은 둘 다 약 1.6~1.7억 달러로 비슷하다. [계산 · 그림 눈대중, 등급 D] 중국이 커져서 비중이 희석된 것이다. MD에 이 점을 적어야 '일본 축소'로 오해하지 않는다.
- [해석] 중국 비중은 실제보다 작게 잡혔을 수 있다. 중국 안드로이드는 대부분 서드파티 스토어인데, Sensor Tower는 이를 뺀다. 그래서 '일본 vs 중국' 비교는 일본·iOS 쪽으로 기운다.
- [사실] 같은 회사(Sensor Tower)의 두 자료가 2024 H1 중국 비중을 45%와 41%로 다르게 적었다. 추정값은 나중에 고쳐진다. 반기 값을 비교할 땐 한 보고서 안에서만 한다.
- [사실] p26 본문은 상위권을 '오래 운영된 프랜차이즈(아이나나·우타프리 등)가 받치고, 신작 히트(Devil Butler and the Black Cat·18TRIP)가 새 힘'이라고 설명한다. 회사 국적은 이번에 따로 확인하지 않음. [해석] RES-038의 '일본: 경쟁/현지화 리스크'와 맞다. RES-018의 LADS 값(중국 60%·일본 9%, AppMagic, 2년 누적)과 블로그 값(중국 65%·일본 11% 넘음, Sensor Tower, 2024-08까지)은 기간·집계가 달라 모순 아님.
- [해석] 태국 BL 근거는 '어디서 볼 수 있나'만 보여 준다. 시청 수·결제·이용자 성별은 없다. BL 시청자와 오토메 게임 이용자가 같은 사람이라는 근거도 없다. MD 26줄과 33줄이 이미 그렇게 적었다.
- [해석] itch 사례 5개 중 2개(Blooming Panic, seekL)가 한 제작자 것이다. 'games-like' 목록은 Blooming Panic과 비슷한 것을 고른 추천이라 표본이 그쪽으로 치우친다. 영어권 수요 크기를 말할 근거가 아니다.
- 과한 주장(삭제 대상)은 찾지 못했다. Codex가 'TAM으로 쓰지 않음', '우선순위는 가설', '중국 법률 판단 안 함'을 스스로 적었다.

## 결정에 주는 영향

- 숫자 자체(일본 34%·중국 37%, 69%·17%, 상위 10 순위)는 원문과 맞다. 그대로 써도 된다. 단 'B · 추정, 모바일 앱 스토어 총액, 웹 제외'를 꼭 붙인다.
- '일본은 국내 검증 뒤 소규모 테스트' 권고는 흔들리지 않는다. 오히려 일본 금액은 줄지 않았고, 오래된 프랜차이즈가 상위를 받친다. 그래서 진입 장벽(현지화·팬덤 IP)이 크다는 쪽이 강해진다.
- 중국 행의 근거(r11·r12)는 '중국 시장'이 아니라 '중국 회사의 글로벌 성과'다. '중국 출시 보류' 권고와는 별개로, 중국 시장 크기 근거로 쓰지 않는다.
- 태국·영어권은 근거 등급이 대부분 D다. '반응 실험만'이라는 MD 권고가 맞다. 이 근거로 시장 순위를 정하지 않는다.
- Codex에 넘길 일: CSV를 §6 공통 헤더로 바꾸고 등급·숫자 종류를 채우기, r12 시장 칸·r20 이름 고치기, MD 4줄에 범위(총액·2025-09-01 기준·웹 범위 밖)와 '비중 하락 = 희석' 문장 넣기.

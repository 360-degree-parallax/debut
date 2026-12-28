# RES-062 파트 B 작업 노트: 총공 · 팬덤 조합 · 논란 후 회복 · 연구 자료

[당시 검증표](res-062-verification.md) · [RES-062 전체 관측 117행 · 연결 페이지 발췌 87행](../02-reference/observation-audit.csv)

작성: Sonnet(수집), 기준일 2026-12-10. 상태: 탐색(부분 완료). 결론·시사점은 쓰지 않음(메인이 씀). 관측과 근거표만.
근거 CSV: [data/res-062-p1-b.csv](data/res-062-p1-b.csv) (R062B-001~075, 75행). 같은 폴더의 파트 A: [res-062-part-a-notes.md](res-062-part-a-notes.md).
접속: 공개 페이지·검색 요약만. 이 환경은 미국 접속이라 한국 포털 일부가 막힐 수 있음.

## 1. 방법
- 검색으로 후보를 찾고, 가능한 것은 기사·위키·초록 원문을 직접 열어 읽음(등급 B). 열지 못하고 검색 요약만 본 것은 D. 위키 '출처 보강 필요' 표시가 있는 문서는 C.
- 실제 인물 규칙: 보도된 사실만. 논란의 시비·인성·외모·사생활 판단 없음. 발언 내용은 옮기지 않음(범주만). 미성년 나이 안 씀. 팬 계정 아이디·이름 수집 안 함(기사에 나온 팬 개인 사례는 행동만 요약).
- 재사용: `find.py`로 총공·팬덤·관계성·논란·RES-049를 조회. 총공·관계성 직접 항목은 0건. 논란은 RES-050(프로듀스 조작·X1 해체·편집 인식 영향)을 재사용으로만 표시(R062B-067, 새 수집 아님). RES-049(킹덤 투표 점수 구성: 영상 조회 15,000·음원 15,000·문자투표 35,000 등)는 투표 구조 맥락으로만 참고.
- 요청은 간격을 두고 하나씩 보냄. 403·402는 우회하지 않음(5장).

## 2. B1 총공 (12건: B 11 · D 1)
등급은 CSV 기준. 수치가 없는 칸은 NA 또는 '기사에 없음'.

| # | 사례 | 종류 | 조직 방식(보도) | 규모·지표(보도) | 결과·소속사 반응 | 기간 | 등급 | URL |
|---|---|---|---|---|---|---|---|---|
| 1 | 프로듀스101 시즌2 팬덤(2017) | 서바이벌 투표·갤러리 인증·서포트 광고 | 팬 갤러리 순회 인증('총공'), 가족 계정 투표, 직캠 반복 재생. 연합 공지 원문은 못 봄 | 1위 약 158만 표, 투표자 20대 39%·30대 30%·10대 10% | KBS가 부작용 최소화 방안 검토. 평론가는 정치 팬덤과 비슷하다고 해석 | 방송 기간 | B | [KT](https://www.koreatimes.co.kr/lifestyle/trends/20170629/produce-101-creates-new-fandom-culture) · [위키트리](https://www.wikitree.co.kr/articles/304808) |
| 2 | 프로듀스48(2018) | 서바이벌 투표 | 보너스 표 규칙(팀 승리 1,000표 등) | 최종 1위 338,366표·12위 221,273표 | 이후 조작 수사(RES-050 재사용) | 2018-06~08 | B | [위키](https://en.wikipedia.org/wiki/Produce_48) |
| 3 | 보이즈 플래닛(2023) | 글로벌 앱 투표 | 앱 투표, 한 표를 K·G그룹에 절반씩 | 파이널 9,398,916표(184개국) | 삼일PwC 감사 서술 | 2023-04 | B | [위키](https://en.wikipedia.org/wiki/Boys_Planet) |
| 4 | 퀸덤2(2022) | 스트리밍 점수(음원 스밍 규칙) | 공식 플레이리스트 계정당 하루 1회 인정 | 수치 없음 | 결선 다음 날 제작진 서면 해명 | 2022-06-02~03 | B | [Soompi](https://soompi.com/article/1529338wpp/mnet-responds-to-queendom-2-manipulation-allegations) |
| 5 | 멜론 차트 개편(2021) | 음원 스밍 총공 | 반복 재생(스밍 총공) | 24Hits+1시간 이용량 50:50 | 개편 직후 팬덤 경쟁 과열 보도 | 기사 2021-08-12 | B | [텐아시아](https://www.tenasia.co.kr/article/2021081174374) |
| 6 | 뉴진스 팬덤 일부(2025) | 트럭 시위(대화 촉구) | 일부 팬이 LED 트럭 | 대수·모금액 없음 | 팬덤 내 반대 집단 등장, 소속사 반응 기사에 없음 | 2025-03 | B | [KT](https://www.koreatimes.co.kr/entertainment/k-pop/20250328/newjeans-fans-divided-as-protest-trucks-call-for-reconciliation-with-agency) |
| 7 | BTS 팬덤 일부(2024) | 트럭·근조화환·해시태그 트렌드·청원 | 조직 주체 기사에 없음 | 해시태그가 K-pop 카테고리 트렌드(순위 수치 없음) | 소속사 보도자료로 부인·법적 대응 예고 | 2024-05 3일 안팎 | B | [Korea Herald](https://www.koreaherald.com/view.php?ud=20240506050106) |
| 8 | TXT 팬덤 일부(2026) | 트럭 시위(활동 지원 요구) | 일부 팬 | 대수·모금액 없음 | 팬덤 분열(시점 논쟁), 소속사 입장 기사에 없음 | 2026-08-04 | B | [Khan](https://sports.khan.co.kr/en/article/202608041532007) |
| 9 | 트럭→근조화환 흐름(2026 보도) | 시위 형태 변화 | 팬 모금 공지 | 1차 모금 20분 만에 159%, 2차 600만 원·업체 70곳 | 소속사 반응 없음, 평론가 해석만 | 보도 2026-02-28 | B | [Dailian](https://www.dailian.co.kr/news/view/1615164) |
| 10 | 현역가왕3(2026) | 응원 투표 독려 경고 | 출연자가 팬 투표 독려 | 수치 없음 | 제작진이 우려 표명·모니터링 | 2026-03 | B | [Khan](https://sports.khan.co.kr/en/article/202603031452007) |
| 11 | K-pop 팬덤 해시태그 점령(2020) | 해시태그 점령·제보 앱 도배 | 경로 기사에 없음 | 수치 없음 | 한 경찰 제보 앱이 '기술 문제'로 중단 안내 | 2020-06-03 | B | [Mic](https://www.mic.com/p/k-pop-stans-are-drowning-out-white-supremacist-hashtags-online-22955757) |
| 12 | LOONA 팬덤(2022) | 구매 보이콧(팬 연합) | 팬 연합이 2022-12-08부터 구매 중단 선언 | 첫 20시간 예약 93건 vs 직전 5,098건(한 매장·팬 통계) | 소속사가 1월 발매 연기 발표라는 요약 | 2022-12~ | D | [allkpop(403)](https://www.allkpop.com/article/2022/12/pre-orders-for-loonas-new-album-drop-by-more-than-98-after-fans-boycott-against-blockberry-creative) |

- [모름] 서포트 광고(지하철) 규모·비용 수치는 1번 기사에 건수·비용이 없음. 트럭 비용·대수는 6·8번 기사에 없음.
- [모름] 서바이벌 투표 팬 연합의 공지·가이드 원문은 팬 커뮤니티(디시·트위터·카페)에 있고, 로그인·캡처 문제로 이 조사에서 접근하지 않음.
- 투표 표 수 ≠ 사람 수 ≠ 방송 시청. 표 수는 방송·플랫폼 공개값이고 조작 수사 사례(2번)가 있음.

## 3. B2 팬덤 조합 (5건: B 4 · 일부 행 D 1)
요청 6~10건에 못 미침. 이유는 5장. 연애·실제 관계 추측은 쓰지 않음.

| # | 사례 | 계기 | 공식 활용 | 지표 | 반대 반응 | 등급 | URL |
|---|---|---|---|---|---|---|---|
| 1 | EXO-CBX(2016) | 콘서트 영상(07-29)·OST(08-23)→유닛 추측 | 2016-10-05 확정, 공식 채널 티저, 미니앨범·음악방송 | 국내 판매 303,389장(가온 연말, 위키 인용) | 인도네시아 매체 요약: 구성 질문·시상식 아쉬움(D, 개인팬 반발 확인 아님) | B(반응 D) | [위키](https://en.wikipedia.org/wiki/Exo-CBX) · [KT](https://www.koreatimes.co.kr/amp/lifestyle/people-events/20161025/exo-returns-in-unit-group) |
| 2 | NCT DOJAEJUNG(2023) | 2022-10 콘서트·가요대전 무대로 먼저 소개 | 2023-03 데뷔 확정, 미니앨범 4/17 | 843,659장(6/22), 서클 앨범 2위 | 못 찾음 | B | [위키](https://en.wikipedia.org/wiki/NCT_DoJaeJung) |
| 3 | 알파드라이브원 2인 조합(UPICK 2026-04) | 팬 플랫폼 '케미 맛집' 투표 | 1위 특전으로 사이니지 광고(주최 플랫폼) | 18,015,075표 | 못 찾음 | B | [Khan](https://sports.khan.co.kr/article/202604290629003) |
| 4 | KO1KEYZ 2인 조합(UPICK 2026-09) | 'Idol Chemistry Hotspot' 예선 12팀 | 데뷔 싱글 일정 안내 | 득표수 NA | 못 찾음 | B | [Khan](https://sports.khan.co.kr/en/article/202609230038007) · [후보](https://sports.khan.co.kr/en/article/202609161456007) |
| 5 | 보이즈 II 플래닛 듀오 무대(2025) | 방송 내 듀오 무대 사전 클립(07-14) | 방송사 제공 클립 | 기사 표시 21.5M은 조회수인지 불명 → NA | 못 찾음 | B | [Pinkvilla](https://www.pinkvilla.com/entertainment/boys-ii-planet-who-are-leo-and-sangwon-know-about-ex-bighit-trainee-a-members-going-viral-for-covering-enhypen-1393748) |

- [해석 주의] 3·4번은 팬 플랫폼 투표라 공식 콘텐츠가 아님. 투표 참여 방식(무료 표·유료 표)·중복 규칙은 기사에 없음.
- 1·2번의 앨범 판매량은 조합 선호 때문이라는 증거가 아님(팬덤 규모·소속사 기획 교란).

## 4. B3 논란 후 회복 (10건 + RES-050 재사용)
범주는 보도된 말 그대로. 시비 판단 없음. 범죄·성 관련 사건 제외. 이후 지표는 대부분 기사에 없어 NA/모름.

| # | 사례 | 보도된 범주 | 공식 대응(형태·시점) | 이후(보도) | 등급 | URL |
|---|---|---|---|---|---|---|
| 1 | ILLIT 모카(2026) | 건강 휴식 | 4월 첫 휴식·5월 복귀, 6/19 두 번째 휴식, 11/27 점진 복귀 발표 | 본인 감사 글. 지표 없음 | B | [KT](https://www.koreatimes.co.kr/entertainment/k-pop/20261127/illits-moka-announces-return-after-5-month-health-hiatus) |
| 2 | ITZY 리아(2023~24) | 건강 휴식 | 2023-09 휴식 발표 → 2024-07 라이브로 첫 등장 | 정식 복귀는 하반기 신보부터. 지표 NA | B | [Tribune](https://tribune.net.ph/2024/07/08/itzys-lia-returns-from-hiatus) |
| 3 | 트와이스 정연(2020~21) | 건강 휴식 | 2020-10 휴식, 약 3개월 뒤 2021-01 시상식 복귀, 2021-08-19 무기한 휴식 공지 | 이후 복귀: 모름 | B | [KT](https://www.koreatimes.co.kr/entertainment/k-pop/20210819/twices-jeongyeon-to-halt-group-act-again-due-to-mental-health-issues) |
| 4 | 강다니엘(2019~20) | 건강 휴식 | 2019 중단, 2020-03 미니앨범 복귀·방송 출연 | 차트·판매 지표 기사에 없음 | B | [Asiae](https://view.asiae.co.kr/en/article/2020032522041762070) |
| 5 | 더보이즈 선우(2025) | 태도 논란 | 영상 확산 뒤 소속사 4/13 저녁 사과·법적 대응 예고, 본인 글(사과 표현 없음) | 이후 지표: 모름 | B | [JoongAng](https://www.koreajoongangdaily.com/entertainment/the-boyz-agency-apologizes-after-sunwoo-criticized-for-alleged-impolite-behavior/12392013) |
| 6 | 엑스디너리 히어로즈 준한(2025) | 과거(팬 채팅) 발언 | 본인 서면 사과+소속사 사과·교육 강화, 징계 언급 없음 | 이후 지표: 모름 | B | [KT](https://www.koreatimes.co.kr/entertainment/k-pop/20250701/xdinary-heroes-jun-han-apologizes-for-racial-eugenic-comments) |
| 7 | 알파드라이브원 건우(2026) | 과거 발언 | 소속사 4/8 사실 인정·사과, 활동 중단, 7인 체제 | 두 달간 응원 감소 서술, 트럭 시위. 복귀: 모름 | B | [KbizoOm](https://kbizoom.com/kim-geonwoo-controversy-alpha-drive-one-hiatus-after-debut-issue/) |
| 8 | 스트릿 월드 파이터: 디렉터스 워(2026) | 편집 논란(티저 인터뷰) | 영상 삭제, '오해 소지 인정·조작 의도 없음' 입장 | 시청 지표 없음 | B | [KT](https://www.koreatimes.co.kr/entertainment/shows-dramas/20260427/mnets-credibility-on-trial-again-over-street-world-fighter-editing-controversy) |
| 9 | 쇼미더머니6(2017) | 편집 논란 | 출연자 SNS 비판 보도, 제작진 입장 기사에 없음 | 이미지 변화 기사에 없음 | B | [주간경향](https://weekly.khan.co.kr/article/201707241652341) |
| 10 | 퀸덤2(2022) | 조작 논란(점수 산정) | 결선 다음 날 서면 해명 | 이후 지표 못 봄 | B | [Soompi](https://soompi.com/article/1529338wpp/mnet-responds-to-queendom-2-manipulation-allegations) |
| 재사용 | 프로듀스 조작·X1 해체 | 조작(형사 사건) | — | RES-050 | — | [위키](https://en.wikipedia.org/wiki/Mnet_vote_manipulation_investigation) |

- 보도 날짜 불일치: 건우 건을 다룬 Dailian(기사 입력 2026-02-28 표기)과 KbizoOm(2026-04-08)이 어긋남. 한쪽 날짜가 크롤링 표기일 수 있어 날짜 표기를 믿지 않고, 두 기사를 시점 단독 근거로 쓰지 않음(CSV 한계 칸에 적음).
- 복귀 후 순위·판매·팬덤 성명 같은 '이후 지표'는 10건 중 거의 못 얻음. 복귀 후 활동은 별도 조사 필요.

## 5. 막힌 곳 · 못 찾은 것
| 항목 | 상태 | 직접 확인 방법 |
|---|---|---|
| allkpop LOONA 기사 | 403 | 같은 URL을 브라우저로 열기. Fanlore 'LOONA Boycott' 문서도 |
| Fanlore Protest trucks | 403 | https://fanlore.org/wiki/Protest_trucks |
| SCMP 블랙핑크 트럭 | 403 | scmp.com 기사 3127637 |
| thewiki.kr 총공 문서 | 403 | 총공 종류·가이드 설명은 검색 요약(D)으로만 확인 |
| Rolling Stone 해시태그 기사 | 402(유료) | Mic 기사로 대체 |
| 멜론 24시간 개편(한경 2020) | 403 | 텐아시아 2021 기사로 대체. 2020 개편 수치(집계 40:60 등)는 검색 요약뿐이라 CSV에 안 넣음 |
| 멜론·서클 음소거 재생 집계 제외 | 본문 비어 있음 | digitalmusicnews 제목만 확인(D) |
| Wikitree 프로듀스48 '2,755만 표' | 검색 요약만 | 위키에는 회차별 총표 수 없음. 방송사·보도 원문 확인 필요 |
| B2: 서바이벌 안 멤버 페어 + 개인팬 반발 | 못 찾음 | 검색이 연애 루머·팬픽 중심. 보도 사례 중 공식 활용이 있는 건 유닛(1·2번)과 팬 투표뿐. 방송 클립→유닛·굿즈 연결 사례와 개인팬 반발 보도는 별도 조사 필요 |
| B3: 편집 논란으로 방송 이미지가 바뀐 사례의 '이후' | 못 찾음 | 쇼미6 기사에 이후 변화 없음. 슈퍼스타K 계열(2010~15) 기사 제목만 봄 |
| B1 서포트 광고 규모 | 못 찾음 | 지하철 광고 건수·단가는 기획사 광고 대행 자료 필요 |
| 팬 연합 공지·가이드 원문 | 접근 안 함 | 팬 계정·커뮤니티는 수집 금지 규칙, 로그인 문제 |

## 6. B4 연구·분석 자료 (7건: B 4 · C 1 · D 2)
| # | 자료 | 방법 | 초록 내용(요약) | 등급 | URL |
|---|---|---|---|---|---|
| 1 | Kang 외, "Alliance for My Idol", CHI'19 | DCinside 대규모 활동 데이터, 네트워크 분석 | 팬덤 협력이 흔함, 호혜 기반이나 협력량은 불균형, 소수 팬덤이 큰 역할 | B | [PDF](https://ji1kang.github.io/resources/chi19lbw.pdf) |
| 2 | Xiao 외, "Let's Influence Algorithms Together", CHI'25 | 2년 민족지, 핵심 팬 43명 | 핵심 팬이 일반 팬 수백만 명을 동원, 알고리즘 공동 이해와 집단 행동 | B | [arXiv](https://arxiv.org/abs/2409.10670) |
| 3 | Phoborisut·Park, IJoC 18(2024) | 질적 연구 | 태국 2020 시위에서 팬덤 기술의 정치 참여 이전 | B | [IJoC](https://ijoc.org/index.php/ijoc/article/download/22257/4848) |
| 4 | Sung·장영균, 경영학연구 55(1) 2026 | 귀추법 이론화 | 'Proactive Fan', 목적지향적 공식화 | B | [Sogang](https://scholarworks.sogang.ac.kr/item/047c1434-e383-4bcf-8cc3-37b395be9e32) |
| 5 | 위키 Fandom culture in South Korea | — | 스트리밍 팀·계정, 지하철 광고 서술 | C | [위키](https://en.wikipedia.org/wiki/Fandom_culture_in_South_Korea) |
| 6 | Singh 학부 글, shipping | 글 | 기획사가 shipping을 활용한다는 주장 | D | [링크](https://edspace.american.edu/atrium/portfolio-item/singh-sophie-shipping-male-idols-in-k-pop) |
| 7 | 이우석(2022) 대중음악 30호 | 논문 | 팬덤-스타 상호 파트너십 | D | [PDF](https://easc.osu.edu/sites/default/files/2024-09/Wonseok_Lee2022.pdf) |

- [모름] 관계성(멤버 페어) 소비를 직접 다룬 심사 논문의 초록은 이번에 못 찾음(6·7번은 검색 요약). KCI/RISS에서 '관계성', '커플링', '팬픽' 검색이 필요.
- 1·2번은 초록·서론만 읽음. 표본·기간 세부는 원문 대조 전.

## 7. 건수 요약
- CSV 75행: B1 35행 · B2 15행 · B3 17행 · B4 8행. 등급 B 67 · C 1 · D 7. 정성 64 · 수치 11.
- 사례 수: B1 12(목표 8~12 충족, D 1) · B2 5(목표 6~10 미달) · B3 10(목표 6~10 충족, 재사용 1 별도) · B4 7.
- 재사용: RES-050(프로듀스 조작) 1건, 신규 수집 수에 안 더함.

# 원문 대조 결과: RES-085 ~ RES-095 (핵심 숫자 66줄)

66건은 선별한 표본이다. 직접 읽은 자료 세 건과 요약을 통한 확인을 구분한다. [관측 ID별 재열람 결과](../02-reference/observation-audit.csv)

- 날짜: 2026-12-11 · 대조: Claude(Sonnet) · 상태: 부분 대조(RES마다 핵심 6줄 안팎, 나머지 줄은 「원문 대조 전」 그대로)
- 결과 합계: 확인 65 / 수정 1 / 삭제 0 / 미확인 0 (총 66줄)
- 방법: 줄마다 source_url의 공개 페이지를 열어 값을 찾음. 로그인·결제·가입 없음, 요청은 하나씩 간격을 둠. 대부분 웹 가져오기 도구(요약기)로 읽었고, 다음 셋은 원문을 직접 읽음: 문체부 표준전속계약서 PDF(텍스트 추출), 문체부 2011 보도자료 HTML, Steam 상점 API(cc=kr, 원래 수집과 같은 방법). 요약기로 읽은 줄은 숫자가 문장에 그대로 나온 것만 「확인」으로 둠.
- 막힌 곳: 없음(캡차·403·연령 확인 화면 없음).
- 줄 고르기: 각 RES 노트의 결론·핵심 사실에 쓰인 숫자 가운데 등급 A·B 수치 줄 위주. 결론을 바꾸는 수정은 1건(아래 RES-086 R086-023, 방향은 그대로).
- CSV 반영: 대조한 줄의 limitations에 「원문 대조 2026-12-11: …」를 적음(수정 줄은 value도 바꿈). `python3 research-db/build.py` 오류 0.

## RES별 집계

| RES | 확인 | 수정 | 삭제 | 미확인 |
|---|---|---|---|---|
| RES-085 | 12 | 0 | 0 | 0 |
| RES-086 | 5 | 1 | 0 | 0 |
| RES-087 | 6 | 0 | 0 | 0 |
| RES-088 | 6 | 0 | 0 | 0 |
| RES-089 | 6 | 0 | 0 | 0 |
| RES-090 | 6 | 0 | 0 | 0 |
| RES-091 | 6 | 0 | 0 | 0 |
| RES-092 | 6 | 0 | 0 | 0 |
| RES-094 | 6 | 0 | 0 | 0 |
| RES-095 | 6 | 0 | 0 | 0 |

## 주목할 점

- **수정 1건**: R086-023(하츠투하츠 첫 해 일본 행사) 4건 → 6건. 위키에 2025-05-28(Asia Star Entertainer Awards, 요코하마)과 2025-12-13(Music Bank Global Festival, 도쿄)이 더 있었음. 「일본 데뷔 전에 행사로 먼저 노출」이라는 결론은 그대로이고 더 강해짐. RES-086 노트 본문의 「4건」 표현은 노트가 손글 문서라 고치지 않음(메인이 정리).
- R094-001(연습생 약 100명): 보도자료 문장이 「기획사의 연습생은 100명 내외」라 기획사당 평균인지 전체 합계인지 불분명. 값은 맞지만 metric 이름 「기획사별」로 단정하지 말 것.
- R090-007(멜론 비율): 한국어 위키 현재 표로 60/20/20 확인. 영문판(음원 80)과의 불일치는 남음 → 공식 규정 확인 필요.
- R092-044(aespa 일본 데뷔 7월 3일): 요약기가 연도를 직접 보여 주지 못해 월일만 확인.
- R090-037: 기사 본문에 방송일(10-06·07·08)이 있어 「추정」 딱지는 풀어도 됨.
- 평점·리뷰 수·할인가(R087-003·007, R091-017·036, R095-001)는 조회 시점마다 바뀌는 값. 2026-12-11 값이 같았다는 뜻.

## 대조 표

| record_id | metric | 원래 값 | 원문에서 본 값 | 판정 | 메모 | URL |
|---|---|---|---|---|---|---|
| R085A-003 | start_setup | 어려움(리스키) 난이도·스토리 튜토리얼 끔으로 시작하면 대출이 안 되고, 프로듀서실·사무실 2·휴게실을 먼저 짓는다. 초기 자금은 약 250만 엔(기사 기재). | 초기 자금 "250만 가까이", 난이도 리스키·스토리 튜토리얼 끔, 은행 대출 불가, 프로듀서실·사무실 2·휴게실을 먼저 지으라고 권함 | 확인 | 기자 1명 플레이라는 한계는 그대로 | https://www.gamespark.jp/article/2021/08/01/110765.html |
| R085A-010 | first_goal_fans | 첫 목표는 팬 1,000명(사진 촬영 Lv2 해금), 다음은 5,000명. 스토리 난이도별로 다름. | 첫 목표 팬 1,000명(사진 촬영 Lv2 해금), 다음 5,000명 | 확인 | 같은 기사 | https://www.gamespark.jp/article/2021/08/01/110765.html |
| R085A-012 | roster_size | 처음엔 한 명만 육성하고, 경험이 쌓이면 최대 3명까지 동시에 육성한다. Xbox 360판은 미키 호시이가 추가됨. | 처음 1명, 경험이 쌓이면 최대 3명. Xbox 360판은 호시이 미키 추가 | 확인 | 위키 문장 | https://en.wikipedia.org/wiki/The_Idolmaster_(video_game) |
| R085A-014 | time_limit | Xbox 360판은 데뷔 전 3주 + 52주 안에 아이돌 유닛을 키운다. 아케이드판은 랭크 상승 기한이 있고 A·S랭크는 62주차에 은퇴한다. | Xbox 360판은 52주 + 사전 3주. 아케이드판은 랭크업 한도, A·S랭크는 62주째 강제 은퇴 | 확인 | 위키 문장 | https://en.wikipedia.org/wiki/The_Idolmaster_(video_game) |
| R085A-036 | endings | 18세에 직업을 골라 끝나며 엔딩은 74가지. 첫 성공까지의 시간은 서술 없음(모름). | 엔딩 74가지(Polygon 인용), 10~18세 | 확인 | 위키 문장 | https://en.wikipedia.org/wiki/Princess_Maker_2 |
| R085A-040 | career_start | 커리어는 '바닥부터 쌓기' 또는 '즉시 영광 노리기' 중에서 시작할 수 있고, 전작 세이브를 가져올 수 있다. 2023-11-06 출시. | 2023-11-06 출시. "바닥부터 쌓는" 감독과 "즉시 영광을 쫓는" 감독으로 소개, FM2023 커리어 가져오기 가능 | 확인 | 스토어는 선택지 이름이 아니라 설명문. Real World·Your World 모드도 따로 있음. 지금은 스토어 판매 종료 표시 | https://store.steampowered.com/app/2252570/Football_Manager_2024/ |
| R085B-021 | stagecoach_net | 역마차는 쓰러진 영웅을 대신할 새 영웅을 데려오며 고용은 무료지만 수가 제한되고 매주 바뀐다. 업그레이드로 주당 후보가 3→7명(레벨 1~5). | 역마차 레벨 1~5에 따라 주당 3·4·5·6·7명, 고용 무료이고 매주 바뀜 | 확인 |  | https://gamepressure.com/darkestdungeon/stage-coach/z675b8 |
| R085B-042 | first_review | 약 한 달 게임 시간 뒤 위원회가 성적을 평가한다. 기사 속 호주는 공황 3/5, XCOM은 거의 파산이었다. | 약 한 달 게임 시간 뒤 위원회 평가. 호주 공황 3/5. 기사 문장은 "XCOM is broke" | 확인 | "거의 파산"은 의역. 한 사람의 진행이라는 한계 그대로 | https://gameinformer.com/games/xcom_enemy_unknown/b/xbox360/archive/2012/09/28/surviving-xcom-enemy-unknown-39-s-first-three-hours.aspx |
| R085B-048 | goal_deadline | 목표 50만 달러, 기한 180일. | 목표 50만 달러, 180일(위키 Story·Gameplay 양쪽) | 확인 |  | https://en.wikipedia.org/wiki/This_Is_the_Police |
| R085B-058 | scale | 이야기 분량 약 75만 단어, 한 번 일주하면 약 2%만 본다(개발자 추정). 공식 페이지는 경로 수천 개. | 텍스트 75만 단어, 한 번 일주하면 약 2%를 봄(개발사 추정, LA Times 2014 · inkle 블로그 2015 인용) | 확인 |  | https://en.wikipedia.org/wiki/80_Days_(2014_video_game) |
| R085B-065 | scale_and_choice | 이야기 340개, 매주 업데이트. 선택은 능력·보상을 얻거나 상처·스트레스를 남기고, 어떤 선택은 도시 전체 미래를 바꾼다. 1.0은 2021-10-27 출시, 앱 무료+인앱 결제. | "매주 업데이트되는 340개 이야기", 선택이 능력·보상 또는 상처·스트레스를 남기고 도시 미래도 바꿈 | 확인 | App Store 영국 아닌 미국 판 설명문 | https://apps.apple.com/us/app/-/id1585938647 |
| R085B-068 | time_limit | 탈출 제한 시간 1시간. 행동마다 시계가 흐르고 단서 모으기·이동·싸움 중 고른다. 한 번에 못 깨며 재시작을 권장한다. | 남은 시간 1시간, $1.99, 20.8MB, iOS 10.0 이상, "다시 시작해도 부끄럽지 않다" 안내 | 확인 |  | https://apps.apple.com/us/app/-/id1474819291 |
| R086-007 | first_comeback_interval | 2022-05-02 → 2022-10-17 (EP Antifragile) = 168일, 약 5.5개월 | 2022-05-02 데뷔, 두 번째 EP Antifragile 2022-10-17. 간격 계산 168일이 맞음 | 확인 | 위키 문장 + 날짜 계산 | https://en.wikipedia.org/wiki/Le_Sserafim |
| R086-021 | first_music_show_win | 2025-03-11 The Show, 데뷔 15일 뒤 | 2025-03-11 The Show 첫 음악방송 1위, 데뷔 15일 뒤 | 확인 |  | https://en.wikipedia.org/wiki/Hearts2Hearts |
| R086-023 | overseas_and_festival_schedule | 첫 해 일본 행사 4건: 2025-03-30 · 05-03 · 07-05 · 08-09 (일본 데뷔 앨범은 2026-08-12) | 일본 행사 6건: 2025-03-30(TV Asahi 요코하마) · 05-03(GirlsAward) · 05-28(Asia Star Entertainer Awards 요코하마) · 07-05(Show! Music Core 벨루나돔) · 08-09(SM Town 도쿄돔) · 12-13(Music Bank Global Festival 도쿄 국립경기장). 일본 데뷔곡 2026-08-12 | 수정 | 원래 4건(03~08)은 05-28 시상식과 12-13 페스티벌을 뺀 값. 노트의 "일본 방송·페스 4건"도 6건으로 읽어야 함(결론 방향은 같음: 일본 데뷔 전에 행사로 먼저 노출). 위키 요약기로 읽음 | https://en.wikipedia.org/wiki/Hearts2Hearts |
| R086-027 | comeback_cycle_now | 2~3년 전 연 2회 정도였던 신곡 주기가 짧아졌다는 서술. 올해 이미 1회 이상 낸 팀 39, 2회 이상 26팀(과반). ILLIT 4-30 → 10-26 예고, 약 6개월 | 2~3년 전 연 2회였던 주기. 올해 1회 이상 39팀, 2회 이상 26팀(과반). ILLIT 4-30 이후 10-26 예고 | 확인 |  | https://news.tf.co.kr/read/ogmeta/2370446.htm |
| R086-028 | music_show_structure | 음악방송 한 번에 10~12팀 무대, 세트 사전녹화는 2~3팀만 가능, 출연 대기 평균 30~40팀. 사녹 종류: 세트 사녹·생방송 사녹·생방송 | 한 번 방송에 10~12팀 무대, 세트 사녹은 2~3팀만, 출연 대기 30~40팀 | 확인 | 뉴스토마토 2024-04-30 | https://newstomato.com/ReadNews.aspx?no=1228812 |
| R086-030 | fansign_structure | 앨범 구매 수량만큼 응모, 구매량 순 '줄세우기'라는 팬 인식을 소속사는 공식 인정 안 함. 써클차트 연간 앨범 판매 2019 약 2,459만 → 2022 약 8,074만 장 | 써클차트 TOP400 연간 앨범 판매 2019 약 2459만장, 2022 약 8074만장. 앨범 수량만큼 응모, 줄세우기 인식 | 확인 | 바이라인 | https://byline.network/?p=9004111222508900 |
| R087-003 | app_store_rating | 3.0 | 3.0점, "1천개의 평가" | 확인 | 정확한 수는 스토어가 반올림해 보여 줌. 평점은 조회 시점마다 바뀜 | https://apps.apple.com/kr/app/%EC%98%A8%EB%8D%94%ED%9B%85-%EC%96%B4%EC%9E%A5-%EA%B4%80%EB%A6%AC-%EC%8B%9C%EB%AE%AC%EB%A0%88%EC%9D%B4%EC%85%98/id1445466436?l=ko |
| R087-007 | app_store_rating | 2.9 | 2.9점, 6.1k 평가(영국 스토어) | 확인 | 평점은 조회 시점마다 바뀜 | https://apps.apple.com/gb/app/id6443467666?l=en-gb |
| R087-008 | iap_price_range | 인앱 구매 10개 표시, 가격 £0.49~£27.99. 월정액 성격 'Aurum Pass(30일)' £4.99. | 인앱 10개, £0.49(Pack 19)~£27.99(Pack 17), Aurum Pass(30일) £4.99 | 확인 |  | https://apps.apple.com/gb/app/id6443467666?l=en-gb |
| R087-015 | release_revenue | 2024-01-18 출시. Sensor Tower 인용: 2025-03 기준 누적 5억 달러 넘음(중국 밖 40%). | 2024-01-18 출시. 위키: 2025-03 기준 누적 5억 달러 넘음, 중국 밖 40%(Sensor Tower, 각주는 France 24 2025-03-21) | 확인 | 2차 인용 구조 그대로. "중국 밖 40%"는 매출 비중으로 읽힘 | https://en.wikipedia.org/wiki/Love_and_Deepspace |
| R087-022 | iap_price_range | 인앱 구매 $0.99~$49.99. 임의 가상 아이템(랜덤) 포함 명시. | 인앱 $0.99~$49.99, "랜덤 가상 아이템" 문구, 연령 항목에 Loot Boxes 표시 | 확인 |  | https://apps.apple.com/us/app/id1517957388?l=en-us |
| R087-032 | day_structure | 루트 하나가 11일: 프롤로그 1일, 공통 3일, 개별 6일, 파티 1일. 첫 4일에 호감(하트)을 쌓고, 하트·채팅방 참여에 따라 이어가거나 배드엔딩. 실시간 메신저와 단톡. | 루트당 11일: 1일 프롤로그, 2~4일 공통 3일, 5~10일 개별 6일, 11일 파티. 첫 4일 호감(하트) | 확인 |  | https://en.wikipedia.org/wiki/Mystic_Messenger |
| R088-021 | posts_comments_2025 | 2025년 팬 글 9,000만 건·댓글 2억 1,300만 건(합 약 3억 300만). 글 1건당 댓글 약 2.4건(계산: 213÷90). | 글 9,000만 건·댓글 2억 1,300만 건(합 약 3억 300만), 활동 아티스트 178 | 확인 | MBW 보도(회사 주장). 2.4건은 계산 | https://www.musicbusinessworldwide.com/hybe-says-weverse-hit-12m-monthly-users-last-year-and-that-its-turning-casual-fans-into-superfans |
| R088-022 | time_spent_mau | 월간 이용자 1,200만 명(2025, 3분기 1,160만). 1인 월 체류 263분. 활동 아티스트 178팀. | 월간 이용자 1,200만(3분기 1,160만), 1인 월 263분, 아티스트 178 | 확인 |  | https://www.musicbusinessworldwide.com/hybe-says-weverse-hit-12m-monthly-users-last-year-and-that-its-turning-casual-fans-into-superfans |
| R088-023 | live_sessions | 아티스트 라이브 6,558회, 누적 조회 10억 이상(2025). | 위버스 라이브 6,558회, 누적 조회 10억 이상 | 확인 |  | https://www.musicbusinessworldwide.com/hybe-says-weverse-hit-12m-monthly-users-last-year-and-that-its-turning-casual-fans-into-superfans |
| R088-024 | fan_stage_conversion | 팬을 4단계(가볍게 둘러보는 이용자~가장 열성)로 나눔. DM·라이브 같은 기능을 쓴 이용자 약 15%가 시간이 갈수록 더 활발해졌고, 지금 '슈퍼팬'인 이용자의 20%는 가벼운 이용자에서 올라옴. | DM·라이브 등을 쓴 이용자 약 15%가 점점 더 활발해짐. 현재 슈퍼팬의 20%는 가벼운 이용자에서 올라옴 | 확인 | 기사 본문에서 "4단계"·"3,000만 명·기능 32개" 문구는 이번에 따로 확인하지 않음(핵심 두 비율만 확인) | https://www.musicbusinessworldwide.com/hybe-says-weverse-hit-12m-monthly-users-last-year-and-that-its-turning-casual-fans-into-superfans |
| R088-028 | views_after_release | 2026-03-20 13:00(KST) 공개. 약 1시간 50분 만에 1,000만 회, 20시간 만에 3,100만 회 이상. 공개 직후 한국 유튜브 음악 인기 급상승 1위, 2시간째 미국·영국 등 여러 나라 1위. | 2026-03-20 오후 1시 공개, 약 1시간 50분에 1,000만, 20시간에 3,100만 돌파, 한국 급상승 1위, 2시간째 미국·영국 등 1위 | 확인 |  | https://www.mt.co.kr/society/2026/03/21/2026032109125563738 |
| R088-030 | view_count_rule | 2026-08-24부터 재생이 시작되면 공개 조회수에 잡힘(쇼츠·긴 영상·라이브). 유효 조회·유효 시청 시간은 따로 셈. 전문가는 공개 조회수가 참여보다 도달·화제 신호라고 말함. 이전 영상과 직접 비교 불가. | 지난달 24일(2026-08-24)부터 재생이 시작되면 공개 조회수에 잡힘(쇼츠·긴 영상·라이브). 유효 조회수는 따로. 원이 근황 약 1,170만(9-6), 하츠투하츠 4화 약 410만 | 확인 | 기사 2026-09-07. 전문가 발언 부분은 이번에 따로 확인하지 않음 | https://www.dailian.co.kr/news/view/1686994 |
| R089-001 | contract_term_max | 계약기간은 7년을 초과할 수 없음. 연장은 서면 합의로만 | 표준전속계약서 PDF 본문: 계약기간은 7년을 초과할 수 없음(연장은 서면 합의) | 확인 | PDF 직접 읽음 | https://www.law.go.kr/LSW/flDownload.do?flSeq=140964467 |
| R089-005 | penalty_cap | 멤버가 일방 파기 목적으로 계약을 어기면 손해배상과 별도로 남은 기간 매출액의 __%를 위약벌로 지급. 상한은 매출액의 15% | 위약벌은 매출액의 15%를 넘지 못함 | 확인 | PDF 직접 읽음 | https://www.law.go.kr/LSW/flDownload.do?flSeq=140964467 |
| R089-009 | payment_deadline | 제3자에게서 대가를 받은 날부터 45일 안에 지급. 정당한 사유 있으면 45일 범위에서 연장 가능 | 수령일부터 45일 안에 지급, 정당한 사유가 있으면 45일 범위에서 연장 | 확인 | PDF 직접 읽음 | https://www.law.go.kr/LSW/flDownload.do?flSeq=140964467 |
| R089-015 | debut_cost | 한국콘텐츠진흥원 인용: 4·5세대 아이돌 그룹 1팀 론칭~손익분기까지 평균 100억 원 이상. 중소사 관계자: 신인 1팀 데뷔에 평균 30~50억 원, 전부 회사 선투자 | 콘진원 인용 2025년 기준 그룹 1팀 론칭~BEP 평균 100억 원 상회. 중소 기획사 관계자: 신인 1팀 데뷔 평균 30~50억 원, 전부 선투자 | 확인 | 콘진원 원자료는 확인 못 함(기사 인용 그대로) | https://www.dailian.co.kr/news/view/1585280 |
| R089-021 | effective_rate_case | 6인 그룹 사례: 계약상 5 대 5, 실제 정산율은 순수익의 5~16%. 매출 최고 시기 약 29억 원 중 한 멤버가 받은 돈은 순수익의 5%인 약 1억 2,700만 원 | 계약 5 대 5, 실제 순수익의 5~16%. 2년 차 3분기 매출 29억 2639만 원, 한 멤버 수령 1억 2688만 원(약 5%) | 확인 | 기사가 입수한 정산표·당사자 주장 | https://bizhankook.com/articles/28087.html |
| R089-027 | trainee_std_contract_use | 2025 콘진원 실태조사 기준 연습생 표준계약서 사용률 52.7%. 변호사: 그대로 쓰는 경우는 드물고 회사가 입맛대로 고침. 표준서는 권고라 미사용 제재 없음 | 2025 콘진원 조사 연습생 표준계약서 사용률 52.7%. 변호사: 그대로 쓰는 경우는 거의 없음. 쓰지 않아도 제재 없는 권고 양식 | 확인 |  | https://weekly.khan.co.kr/article/202612080600011 |
| R090-007 | ratio_by_division | 올해의 아티스트·앨범·베스트송·올해의 신인·TOP10·베스트상 모두 음원 60 + 심사 20 + 투표 20(%). 인기상 투표 80 + 심사 20. 올해의 레코드·글로벌-K·특별상 심사 100 | 한국어 위키 현재 표: 올해의 아티스트·앨범·베스트송·신인·TOP10 = 음원 60 + 심사 20 + 투표 20, 인기상 투표 80 + 심사 20, 올해의 레코드·글로벌-K는 심사 100 | 확인 | 연도별 비율은 페이지에 없음. 영문판(본상 음원 80·투표 20)과의 불일치는 해결 못 함. 공식 규정 확인 필요 | https://ko.wikipedia.org/wiki/멜론_뮤직_어워드 |
| R090-010 | ceremony_month | 1993~2010년 주로 12월 → 2012년(제26회)부터 주로 1월. 제40회 2026-01-10 타이베이, 제41회 2027-01-09~10 하노이 예정 | 제8회(1993)~제25회(2010) 모두 12월. 제26회 2012-01-11~12 오사카 돔부터 1월. 제40회 2026-01-10 타이베이, 제41회 2027-01-09~10 하노이 | 확인 |  | https://en.wikipedia.org/wiki/Golden_Disc_Awards |
| R090-031 | recording | 2019-08-12 추석 회차 녹화(44팀 231명). 2020 설 회차 명단 2019-12-13 확정(51팀 202명) | 위키 인용 기사 제목: 2019-08-12 녹화 "44그룹 231명", 2019-12-13 설특집 "51그룹 202명 출전 확정" | 확인 | 위키가 단 기사 제목으로 확인. 기사 본문은 열지 않음 | https://en.wikipedia.org/wiki/Idol_Star_Athletics_Championships |
| R090-034 | stop_reasons | 중단 이유 보도: 약 17시간 장시간 녹화·잦은 부상(진·레오·남우현·정한 사례)·인권 논란. 최고 시청률 18.7%(닐슨 전국 유료가구) → 2022년분 3.9% | 약 17시간 장시간 녹화, 진·레오·남우현·정한 등 부상, 최고 시청률 18.7%, 2022년 3.9% | 확인 | 2022 시청률이 스타뉴스(1.2%)와 다른 점은 그대로 남음 | https://news.tf.co.kr/read/ogmeta/2075101.htm |
| R090-036 | substitute | SBS '골림픽'이 빈자리 대체: 2023 설 시청률 6.1%, 2024 설 1회 4.6%, 출전 73명(역대 최다) | 골림픽 2023 설 6.1%, 2024 설 1회 4.6%, 1회 73명 출전(역대 최다) | 확인 |  | https://news.tf.co.kr/read/ogmeta/2075101.htm |
| R090-037 | 2025_chuseok | 2025 추석 3회분(10월 6·7·8일로 추정), 61팀 373명, 종목 5개(육상·씨름·승부차기·댄스스포츠·신설 권총 사격), 2024 추석 시청률 3.4%, 2022 추석 1.2% | 2025 추석 61팀 373명, 종목 5개(육상·씨름·승부차기·댄스스포츠·권총 사격), 3회 편성 10월 6·7·8일, 2024 추석 3.4%, 2022 추석 1.2% | 확인 | 기사 본문에 방송 날짜(10-06·07·08)가 있어 "추정" 딱지는 풀어도 됨. 2022 값이 더팩트(3.9%)와 다른 점은 그대로 | https://www.starnewskorea.com/broadcast-show/2025/10/03/2025100216561048482 |
| R091-002 | ending_count | 74 | 엔딩 74가지(Polygon 인용) | 확인 |  | https://en.wikipedia.org/wiki/Princess_Maker_2 |
| R091-009 | forced_retire | A·S 랭크 아이돌은 62주째에 강제 은퇴 | A 또는 S 랭크면 62주째 강제 은퇴(위키 일반 설명, 아케이드판으로 읽힘) | 확인 | 위키가 아케이드판이라고 명시하진 않음 | https://en.wikipedia.org/wiki/The_Idolmaster_(video_game) |
| R091-017 | user_reviews | 90% 긍정 (1,366건, 영어 기준) | Very Positive 90%, 1,366건(영어) | 확인 | 리뷰 수·비율은 조회 시점마다 바뀜 | https://store.steampowered.com/app/821880/Idol_Manager/?l=english |
| R091-027 | ending_count | 1,300개 넘는 사건, 비밀 엔딩 47개 | "1,300개 넘는 사건과 비밀 엔딩 47개", 6주 제한. 확장 Second Term은 비밀 엔딩 10개를 더함으로 따로 표시 | 확인 | 47개에 확장이 들어가는지는 문장상 불분명(그대로) | https://en.wikipedia.org/wiki/Monster_Prom |
| R091-032 | play_span | 공주를 40주 동안 살려 15세에 즉위시키는 것이 목표. 주마다 오전·오후 수업 2개, 주말은 자유 시간 | 공주가 15세 즉위일(지금부터 40주)까지 살아남기. 매주 오전·오후 수업 하나씩, 주말은 자유 활동 | 확인 |  | https://en.wikipedia.org/wiki/Long_Live_the_Queen_(video_game) |
| R091-036 | user_reviews | 94% 긍정 (4,727건, 영어 기준) | Very Positive 94%, 4,727건(영어) | 확인 | 리뷰 수·비율은 조회 시점마다 바뀜 | https://store.steampowered.com/app/251990/Long_Live_the_Queen/?l=english |
| R092-002 | japan_debut | 2017-06-28 (컴필 앨범 #TWICE, 워너 뮤직 재팬) | 2017-06-28 워너 뮤직 재팬 컴필 #Twice로 일본 데뷔. 데뷔 2015-10-20부터 20.3개월(계산 맞음) | 확인 |  | https://en.wikipedia.org/wiki/Twice_(group) |
| R092-007 | japan_debut | 2018-05-30 (일본 EP We Make You(위키 목록, 레이블 Pledis 표기)) | 일본 EP We Make You 2018-05-30, 레이블 표기 Pledis(위키 일본 EP 표) | 확인 |  | https://en.wikipedia.org/wiki/Seventeen_discography |
| R092-025 | first_overseas_event | 2019-03-01 Expedition Tour 시작(2019-03, 정확한 날 없음, 첫 도시 뉴욕) | Expedition Tour는 3월 미국 5도시(뉴욕 첫 도시) + 4월까지 유럽 10도시로 확장. 일본 데뷔 앨범 2019-12-04 | 확인 | 정확한 시작일은 위키에 없음. CSV의 2019-03-01은 월 단위 표기용 값 | https://en.wikipedia.org/wiki/Ateez |
| R092-044 | japan_debut | 2024-07-03 (싱글 Hot Mess(레이블 위키에 없음)) | 일본 첫 싱글 Hot Mess 7월 3일 발매(6월 3일 발표 문장). 일본 쇼케이스 2022-08-06~07 요코하마 | 확인 | 요약기가 연도(2024)를 문장에서 직접 못 보여 줌. 문단 위치로만 2024-2025 구간. 월일만 확인 | https://en.wikipedia.org/wiki/Aespa |
| R092-094 | japan_kpop_album_export | 8978.5만 달러(지난해, 2024년 추정 기준 연도 표기) | 지난해 일본 대상 K팝 앨범 수출 약 $89.79백만(약 1,303억 원), 올해 상반기 약 $39.10백만 | 확인 | 8978.5만은 89.785백만의 반올림 표기. 기사에 연도 숫자는 "지난해"로만 나옴(기사 2025-11-13이라 2024년으로 읽음) | https://news.mtn.co.kr/news-detail/2025111113402136146 |
| R092-095 | japan_share_of_major_kpop_shows | 공연 횟수 40% · 모객 53%(지난해) | NH투자증권 분석: 지난해 주요 K팝 공연 횟수의 40%, 모객의 53%가 일본 | 확인 | 증권사 추정치를 기사가 인용 | https://news.mtn.co.kr/news-detail/2025111113402136146 |
| R094-001 | trainees_per_agency | 약 100 | "현재 기획사의 연습생은 100명 내외, 청소년 연예인은 70명 내외"(2010년 조사, 보도자료 2011-03-29) | 확인 | 문장이 기획사당 평균인지 기획사 전체 합계인지 불분명. metric 이름 "기획사별"은 그대로 두되 해석 주의 | https://www.mcst.go.kr/site/s_notice/press/pressView.jsp?pSeq=11268 |
| R094-002 | trainee_period_avg | 14.57 | 연습생 기간 평균 14.57개월, 준비 기간 16.30개월, 연습생 평균 계약기간 4.22년(일부는 무계약) | 확인 | 같은 보도자료(R094-003도 맞음) | https://www.mcst.go.kr/site/s_notice/press/pressView.jsp?pSeq=11268 |
| R094-007 | trainees_total | 963 | 연습생 총 963명(기획 사업체 211곳, 4.7%), 2022년보다 207명 감소 | 확인 |  | https://www.hankyung.com/article/2026012387157 |
| R094-010 | trainees_2020_vs_2024 | 2020년 1,895명 → 2024년 963명 | 2024년 기획사 소속 연습생 963명, 2020년 1,895명의 절반 수준 | 확인 |  | https://www.tenasia.co.kr/article/2026111717794 |
| R094-017 | sample | 16명(여 11·남 5), 평균 22.2세, 연습생 시작 평균 15.9세, 데뷔 경험 2명 | 2019년 이후 연습생 경험자 16명(여 11·남 5), 평균 22.2세, 시작 평균 15.9세, 데뷔 경험 2명. 평균 훈련 약 30개월, 계약 회사 약 2.3곳 | 확인 |  | https://nocutnews.co.kr/news/6586058 |
| R094-044 | kca_complaints | 소비자원 피해구제 신청 2023년 41건, 2025년 148건, 2023~2026년 6월 합계 366건 | 학원형 연예기획사 피해구제 신청 2023년 41건 → 2025년 148건, 2023~2026-06 합계 366건 | 확인 | 단순 변심 해지 분쟁도 포함 | https://www.tenasia.co.kr/article/2026111717794 |
| R095-001 | Steam 정가(한국 원화 판) | 20500 | 정가 ₩20,500 (확인 때 -50%로 ₩10,250). Steam 상점 API cc=kr | 확인 | 페이지는 USD만 보여 KRW는 상점 API(cc=kr, 원래 수집과 같은 방법)로 확인. 데모 표시 없음 | https://store.steampowered.com/app/821880/ |
| R095-002 | Steam 정가(미국 달러 판) | 19.99 | 정가 $19.99 (확인 때 -50%, $9.99) | 확인 |  | https://store.steampowered.com/app/821880/ |
| R095-003 | Steam 정가(한국 원화 판) | 22500 | 정가 ₩22,500, 할인 없음. Steam 상점 API cc=kr | 확인 | KRW는 API로 확인 | https://store.steampowered.com/app/1662160/ |
| R095-006 | Steam 정가(한국 원화 판) | 41000 | 정가 ₩41,000, 할인 없음. Steam 상점 API cc=kr. 페이지에 $39.99, 데모 없음 | 확인 | KRW는 API로 확인 | https://store.steampowered.com/app/1025960/ |
| R095-008 | Steam 정가(한국 원화 판) | 6500 | 정가 ₩6,500, 할인 없음. Steam 상점 API cc=kr | 확인 | KRW는 API로 확인 | https://store.steampowered.com/app/1826450/ |
| R095-010 | Steam 정가(한국 원화 판) | 21000 | 정가 ₩21,000, 할인 없음. Steam 상점 API cc=kr | 확인 | KRW는 API로 확인 | https://store.steampowered.com/app/523000/ |

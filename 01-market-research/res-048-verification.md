# RES-048 원문 대조 결과

[RES-048 관측 107행 중 재열람 텍스트가 있는 행 92개](../02-reference/observation-audit.csv)

당시 표본 49건 중 확인 41건, 수정 4건, 삭제 0건, 미확인 4건.

- 대상 문서: [res-048-idol-game-post-debut.md](res-048-idol-game-post-debut.md) · [data/res-048-idol-game-post-debut.csv](data/res-048-idol-game-post-debut.csv)
- 대조일: 2026-12-10 · 별도 세션 검토
- 방법: 인용된 공개 페이지(앱스토어 KR·US·JP, 구글 플레이 ko, 스팀, 위키백과 영·일, 게임 매체, OpenCritic)를 하나씩 열어 봄(curl + 미리 깔린 Playwright로 구글 플레이 렌더, `python3 -I`로 읽음). 요청은 하나씩 2초 이상 간격. 로그인·가입·결제 안 함. 스팀 나이 확인 화면은 나오지 않았고 우회도 안 함. 앱스토어 JP는 첫 요청에 429(요청 한도)가 와서 몇 초 기다린 뒤 한 번 더 열었고 열림.
- 접속: 이 환경의 클라우드 접속 지역(미국 쪽 프록시). 영문 표시 화면이 많음. 열리지 않은 곳: wikiwiki.jp(원문서에서도 403), tech-gaming, 나무위키(열지 않음).
- 범위: §1·§2·§7이 기대는 값 전부(월간 아이돌 계약·시상식·투어, K-pop Idol Stories 4~6시간·스팀 54%·평론, Idol Manager 기능·평점, 일본 육성 게임 런 구조)와 평점·가격·출시 행. 리뷰 20건 집계는 재현 불가라 미확인. 값 NA·U 행(R048-006·049·077·083·096)과 설명 문장 행 일부(R048-001·004·011·014), IDOLiSH7 스토리 부(R048-098, D)는 대상에서 뺌.
- 판정 뒤 CSV limitations 끝에 「원문 대조 확인/수정/미확인 2026-12-10」을 붙임.

## 대조표

| # | 항목(값) | 위치(MD 절·CSV record_id) | 판정 | 원문에서 본 것 | 고칠 것 |
|---|---|---|---|---|---|
| 1 | 월간 아이돌: 기본 계약 5년 · 5년 뒤 재계약 가능 | §1-2 · §7 · §4-3 · R048-005 | 확인 | 앱스토어(KR, 영문 표시)와 구글 플레이(ko) 소개문: 「아이돌과의 기본적인 계약 기간은 5년… 5년이 지난 뒤 재계약도 가능」 | 없음 |
| 2 | 월간 아이돌: 음반 제작(판매·스트리밍·유튜브) · 스케줄 · 연말 시상식 MC · 세계투어 콘서트(잭팟) | §1-2 · §4-3 · R048-008·009 | 확인 | 구글 플레이 소개문: 음반(판매·스트리밍·유튜브 조회), 「그 해 최고의 인기스타만 할 수 있다는 연말 시상식 MC」, 「세계투어 콘서트 … 일확천금의 기회는 오로지 콘서트에만」. 시상식 효과·수상 규칙은 소개문에 없음 | 없음 |
| 3 | 월간 아이돌: 무료 + 인앱 + 광고 · 1,100원~45,000원 · 코스튬 19,000원 | §4-4 · R048-012·013 | 확인 | 앱스토어 KR 인앱 목록: Gem 100 ￦1,100 … All buff Package ￦45,000, Theme Costume Package(Girl) ￦19,000, 자동 클릭 버프 ￦10,000. 「Contains Advertising」 | 없음 |
| 4 | 월간 아이돌: 출시 2018(저작권 표기) | §4-1 · R048-002 | 확인 | 앱스토어 「© 2018 608factory Inc.」, 구글 플레이 리뷰 중 2018-09-12 글. 정확한 출시일은 여전히 모름(추정 그대로) | 없음 |
| 5 | 월간 아이돌: 서비스 중, 마지막 업데이트 2026-09-29 | §4-1 · R048-003 | 확인 | 구글 플레이 「업데이트 날짜 2026. 9. 29」. 앱스토어 최신 20.5(9월 30일) | 없음 |
| 6 | 월간 아이돌 iOS(KR): 4.4 · 평점 16,388개 | §4-5 · R048-015 | 확인 | 앱스토어 구조 데이터 ratingValue 4.4 · ratingCount 16388 | 없음 |
| 7 | 월간 아이돌 iOS: 5점 73.1% · 1점 6.3% (막대 순서 추정) | §4-5 · R048-016·017 | 수정 | 구조 데이터 ratingCounts 11,985·2,154·861·357·1,031(합 16,388). 5점 11,985/16,388=73.1%, 1점 1,031/16,388=6.3%. 평균 4.4와 맞아 순서 5→1 확정 | limitations의 「추정」 → 「확인」. CSV 고침. MD §4-5의 「(막대 순서를 5→1로 읽음, 추정)」은 메인이 고칠 것 |
| 8 | 월간 아이돌 Android: 4.66 · 평점 95,475개 | §4-5 · R048-018 | 확인 | 구글 플레이 표시 4.7 · 리뷰 9.55만개(95,475와 맞음). 둘째 자리 4.66은 화면에서 못 봄 | 없음(limitations에 적음) |
| 9 | 월간 아이돌 Android: 설치 100만+ | §4-5 · R048-019 | 확인 | 구글 플레이 「100만+ 다운로드」 | 없음 |
| 10 | 월간 아이돌 리뷰 20건 · 주제 집계(뽑기 대기 6 · 할 게 없다 3 · 혼성 요청 5 · 비용 3 · 칭찬 2 · 광고 2) | §1-2 · §4-6 · §7 · R048-020~026 | 미확인 | 구글 플레이 페이지는 열면 리뷰 3건만 렌더됨. 20건 표본 목록은 다시 만들 수 없어 건수 합계를 대조 못 함. 3건 안에서는 「캐스팅 6명 뽑는 데 1분」(대기), 「광고 보고 뽑기 추억」 등 주제가 같은 방향 | 결론 영향 있음(아래 정리 1) |
| 11 | 월간 아이돌 캐스팅 6명 1분 대기 (리뷰 자기보고) | R048-007 | 확인 | 구글 플레이 리뷰(2026-10-08): 「6명 뽑는데 1분이… 너무 길어요」. 훈련 5초·콘서트 1분은 이번 3건에서 못 찾음 | 없음(limitations에 적음) |
| 12 | 월간 엔터테인먼트: 앨범·자체 콘텐츠·세계 투어·오디션 프로 출연 후 글로벌 그룹 데뷔·팬 소통 | §1·§4-3·§7 · R048-030 | 확인 | 구글 플레이 소개문 그대로. 단 「연습생들을 오디션프로에 출연시켜 글로벌 그룹으로 데뷔시켜주세요」는 하는 일 목록의 한 줄이며 게임을 어떻게 시작하는지는 쓰여 있지 않음 | MD §7 「오디션 프로그램에서 데뷔로 시작한다(A)」는 과장(아래 정리 2) |
| 13 | 월간 엔터: 2023(저작권) · 서비스 중 · 마지막 업데이트 2026-11-30 | §4-1 · R048-028·029 | 확인 | 앱스토어 「© 2023 608factory Inc.」, 구글 플레이 「업데이트 날짜 2026. 11. 30」 | 없음 |
| 14 | 월간 엔터: 4.65 · 평점 25,739 · 설치 10만+ · iOS 4.7(1,969) | §4-5 · R048-034·035·036 | 확인 | 구글 플레이 4.7 · 리뷰 2.57만 · 10만+. 앱스토어 US 4.7 · 1,969. 둘째 자리는 못 봄 | 없음 |
| 15 | 월간 엔터: 인앱 0.49~11.99달러 · 광고 제거 9.99 | §4-4 · R048-032·033 | 확인 | 앱스토어 US 인앱 목록에 $0.49·$0.99·$6.99·$9.99·$11.99 | 없음 |
| 16 | 월간 엔터: 전작은 끝까지 쉬워 빨리 끝남, 이번은 어렵다 (리뷰) | §1 · R048-010·031 | 확인 | 구글 플레이 리뷰(2026-06-28): 「월간 아이돌은 끝까지 달성하는 게 쉬워 게임이 빨리 끝났는데, 월간엔터는 어려워서 좋아요」 | 없음 |
| 17 | 월간 엔터 리뷰 20건 · 주제 집계(버그 7 · 난이도 5 · 가격 3 · 소진 2 · 칭찬 5) | §1·§4-6 · R048-037~042 | 미확인 | 페이지에 리뷰 3건만 보여 20건 목록을 다시 만들 수 없음. 3건 안에는 렉 불만 1건, 뽑기 확률 불만 1건, 칭찬 2건 | 결론 영향 있음(아래 정리 1) |
| 18 | Idol Manager: Glitch Pitch(러시아 인디) · PLAYISM · 스팀 2021-07-26 · 콘솔 2022-08-25 | §4-1 · R048-043~045 | 확인 | 스팀 「Jul 26, 2021, Glitch Pitch, PLAYISM」. 위키 「indie game studio located in Russia」, 위키 정보상자 PC 2021-07-27, 콘솔 2022-08-25 | 없음(하루 차이는 문서에 이미 적힘) |
| 19 | Idol Manager: 후속작 Virtual Venture 2026-05-10 발표 · 2027 앞서 해보기 | §4-1 · R048-046 | 확인 | 위키 Legacy 「announced on May 10, 2026 … 2027 early access release on Steam」 | 없음 |
| 20 | Idol Manager: 스토리 모드 난이도 3단계·여러 엔딩 + 자유 플레이 | §4-3 · R048-048 | 확인 | 위키 「free-play mode and a story mode … three difficulties and multiple endings」 | 없음 |
| 21 | Idol Manager: 위기(소문·기물 파손·스토커·협박) · 멤버 관계(패거리·불화·괴롭힘) · 팬층 · 싱글 · 콘서트 · TV 이벤트 · 해외 투어 · 건물(카페·극장) | §1-2 · §4-3 · R048-051 | 확인 | 스팀 소개 Features 목록 그대로 | 없음 |
| 22 | Idol Manager: 연애 스캔들 · 연애 금지 정책 선택 | §4-3 · R048-052 | 확인 | Siliconera 리뷰: 「You can even date some of them! Though you risk scandal … no-dating policy」 | 없음 |
| 23 | Idol Manager: 돈·체력 두 자원 · 오디션 카드(은·금) | §4-3 · R048-053 | 확인 | Goomba Stomp: 「two resources: money and idol stamina」, 「silver and gold cards」 | 없음 |
| 24 | Idol Manager: 일회성 구매 정가 19.99달러 (D, 검색 요약) | §4-4 · R048-054 | 수정 | 스팀 상품 페이지에 「$19.99 normally, discounted to $9.99」(-50%, 12-14까지) | 값 「19.99달러(검색 요약…)」 → 「스팀 상품 페이지 확인」, 등급 D → A. CSV 고침. MD §4-4 표의 D와 §9 「정가 19.99달러」(D) 표기는 메인이 고칠 것 |
| 25 | Idol Manager: 스팀 영어 리뷰 Very Positive 90% (1,366건) | §1-2 · §4-5 · R048-055 | 확인 | 스팀 「Very Positive (1,366) - 90%」 | 없음 |
| 26 | Idol Manager: 전 언어 리뷰 3,788건 (D) | §4-5 · R048-056 | 미확인 | 스팀 화면에는 영어 1,366건만 보이고 OpenCritic에도 3,788이 없음 | 값은 그대로 D, 미확인 표시 |
| 27 | Idol Manager: 메타크리틱 73/100 · Pocket Tactics 8/10(UI 불편) | §4-5 · R048-057·061 | 확인 | 위키 「Metacritic 73/100」, 「Tilly Lawton of Pocket Tactics rated … 8 out of 10 … UI system … inconvenient」. 스팀 화면도 73 | 없음 |
| 28 | Idol Manager: 태그 Replay Value·Nonlinear·Moddable | R048-058 | 확인 | 스팀 사용자 태그에 모두 있음 | 없음 |
| 29 | Idol Manager: OpenCritic 평론 「돈이 들어오면 도전이 사라져 단조로움」 | §1-2 · §4-6·§7 · R048-059 | 수정 | OpenCritic 페이지에서 평론 1건 발췌를 직접 읽음: 「Once you overcome those early financial hurdles … the challenge ends, making for a stale simulated day-to-day experience」. 평론가 1명의 글 | 등급 D → B. CSV 고침. MD가 「검색 요약 D」로 쓴 곳(§1 · §7 · §9)은 평론 1건을 직접 읽은 것으로 고칠 것. 단 한 명의 글이라는 한계는 그대로 |
| 30 | Idol Manager: 시작 자금이 제작자·안무가 시설에 들어가 런이 비슷해짐 | R048-060 | 확인 | Goomba Stomp: 「Some flexibility here to invest in something like choreography later on would've been welcome for build diversity」 | 없음 |
| 31 | K-pop Idol Stories: 스팀 Mixed 54%(187건) · 2026-07-16 · Wisageni Studio / PQube · $19.99 | §1-1 · §4-5 · R048-063~065 | 확인 | 스팀 「Mixed (187) - 54% of the 187 user reviews … positive」, 「Jul 16, 2026」, 「$19.99」. Push Square: 인도네시아 개발사 | 없음 |
| 32 | K-pop Idol Stories: 목표 데뷔 · 소녀 그룹 「Hall of Fame」 · 연습생 8명 · 주간 스케줄 · RPG식 대결 · 데뷔 앨범 | §4-3 · R048-066 | 확인 | 스팀 소개문 「Your ultimate goal? Debut」, 「journey to the Hall of Fame」, 「eight unique trainees」, 「rivals in … RPG-style battles」, 「produce a debut album」 | 없음 |
| 33 | K-pop Idol Stories: 한 판 약 4~6시간(첫 오디션 → 마지막 시상식) · 새 게임+ 이월 적음 | TL;DR 1 · §4-2 · R048-067·069 | 확인 | Noobfeed: 「A full playthrough, from first audition to closing awards ceremony, runs roughly four to six hours」, 「New Game Plus … doesn't carry over much beyond a modest head start on funds」. 리뷰어 1명의 어림 | 없음 |
| 34 | K-pop Idol Stories: 주 단위 · 주당 사회 상호작용 2회 · 데뷔 콘서트 포즈 재사용 | §4-2 · R048-068·070 | 확인 | Noobfeed: 「two social interaction points a week」, 「Your debut concert reuses the same standing poses」 | 없음 |
| 35 | K-pop Idol Stories: Push Square 7/10 · 단점 「재플레이 가치 낮음·경직된 진행 구조·RNG 의존」 | TL;DR 1 · §7 · R048-071·072 | 확인 | Push Square 요약: 「Heavy RNG reliance · Limited idol customisation · Low replay value · Rigid progression structure · Good 7/10」, 정가 $19.99/£15.99 | 없음 |
| 36 | K-pop Idol Stories: 한 명과 친해지면 다른 이의 서사가 막힘 | R048-073 | 확인 | Noobfeed: 「bonding with one trainee can lock you out of everyone else's arc」 | 없음 |
| 37 | K-pop Idol Stories: 「반복적 구조·단일 고정 엔딩」 (D, tech-gaming) | §9 · R048-074 | 미확인 | tech-gaming 원문은 열지 않음. 스팀 사용자 태그에 「Multiple Endings」 「Story Rich」가 있어 이 비판과 부딪힘. 스팀 화면에 메타크리틱 58도 보임(MD에 없는 값) | 값은 그대로 D. 메인이 참고할 것(아래 정리 3) |
| 38 | 샤이니컬러즈: 브라우저 2018-04-24 · 앱 2019-03-13 · Bandai Namco Nexus · 4시즌 · 「전 8주, 합계 8회를 1턴으로 4번」 | §4-1·§4-2·§4-3 · R048-075·076·078 | 확인 | 일문 위키: 2018年4月24日 / 2019年3月13日, 開発元 バンダイナムコネクサス, 「全8週間、合計8回を１ターンとして4回」, 4시즌 노르마 | 없음 |
| 39 | 샤이니컬러즈: W.I.N.G. 우승 + 희귀도별 True End · 페스(30분당 도전권 1회 · 20회 저장) · 가챠 · 프리미엄 상점 | §1-3 · §4-3·§4-4 · R048-079~082 | 확인 | 일문 위키: 「優勝後にTrue Endを迎えることができる」, 「30分ごとに挑戦権が回復し、20回までストック」, 그레이드 페스 1~7, 마치 라이브 월 갱신, 「プレミアムショップ」 | 없음 |
| 40 | 학원 아이돌마스터: QualiArts · 모바일 2024-05-16 · PC 2025-03-18 · 주 단위 · 로그라이크 덱 빌딩 | §4-1·§4-2 · R048-084·085·089 | 확인 | 영·일문 위키 정보상자와 「プロデュース中はスケジュールが週単位」, 「roguelike deck-building」 | 없음 |
| 41 | 학원 아이돌마스터: 중간·최종 시험 3위 이상 합격, 중간시험 불합격이면 런 종료 | §4-2·§4-3 · R048-086 | 확인 | 일문 위키 「試験では3位以上の入賞が合格条件、中間試験で不合格となった場合はその時点でプロデュース終了」 | 없음 |
| 42 | 학원 아이돌마스터: 추가 시나리오 NEXT IDOL AUDITION(2024-12-26) · Hatsuboshi IDOL FESTIVAL(2026-05-15부터) | §4-3 · R048-087 | 확인 | 일문 위키 「2024年12月26日に「STEP2」として実装」, 「2026年5月15日より「STEP4」として順次実装」 | 없음 |
| 43 | 학원 아이돌마스터: 콘테스트(25회 클리어 후) · 「아이돌의 길」(True End 후 개방) · 가챠 250/2500 · 하루 1회 60개 | §1-3 · §4-3·§4-4 · R048-088·090 | 확인 | 일문 위키 コンテスト 「初星課題を25回クリア」, 「アイドルへの道 … True End達成で開放」, 「ジュエル250個で1回、2500個で10連 … 1日1回限定で有償ジュエル60個」 | 없음 |
| 44 | 학원 아이돌마스터: 출시 첫 주 앱스토어 무료 게임 다운로드 주간 1위(Oricon) | R048-091 | 확인 | 영문 위키 Reception 「According to Oricon … ranked first in the weekly ranking of the number of downloads among free-to-play games on the App Store … in its first week」 | 없음 |
| 45 | 앙상블 스타즈!! Music: 4.4 · 평점 74,391 · 200곡 이상 · 무료 · Basic/Music 두 앱, 2020 리뉴얼 이후 스토리 같음 | §4-5 · R048-092·093·095 | 확인 | 일본 앱스토어: 評価 4.4 · 評価件数 74,391 · 「収録楽曲は200曲以上」 · 「ストーリーやイラストはBasicとMusicどちらも同じ(2020年リニューアル以降の追加分のみ)」 | 없음(「이미 데뷔한 유닛과 학원」은 이 화면에 없어 [해석]으로 limitations에 적음) |
| 46 | 앙상블 스타즈: 시리즈 누적 1,600만 다운로드(2023-07) · 2016-03 150만 | §4-5 · R048-094 | 확인 | 영문 위키 Reception 「By March 2016, over 1.5 million users … By July 2023, over 16 million」. 문장 주어는 「the game」(원 게임)이며 Music 앱 합산 여부 안 적힘 | 없음(limitations에 범위 적음) |
| 47 | IDOLiSH7: 리듬 게임 · G2Studios · 배급 Bandai Namco Entertainment · 2015-08-20 · 애니 3기 | §4-1 · R048-097 | 수정 | 영문 위키 정보상자: developer G2studios, publisher 「Bandai Namco Online (2015–2025), Bandai Namco Entertainment (2025–present)」, 「August 20, 2015」, 애니 3기까지 방영(4기 발표) | 배급 표기를 「Bandai Namco Online(2015~2025) → Bandai Namco Entertainment(2025~)」로 CSV 고침. MD §4-1 「G2Studios / Bandai Namco Ent.」는 메인이 고칠 것 |
| 48 | KPOP Story: Idol Manager: iOS 4.7 · 2,003개 · 5점 74.6% · 인앱 0.99~4.99달러 · 한국 16곳 · 빌보드 기반 차트 | §4-4·§4-5 · R048-099~103 | 확인 | 앱스토어 US: ratingCounts 1,495·367·111·12·18(합 2,003), 1,495/2,003=74.6%, 「16 unique locations in Korea」, 「Music charts are sourced from Billboard」, 인앱 $0.99·$1.99·$4.99, 개발자 William Zhuang · © 2018 Cucumber Co. | 없음 |
| 49 | KPop Manager: Boy Band Tycoon: iOS 4.4 · 평점 17개 · 젬 0.49~299.99달러 · 연습생 5명 → 월드투어 · 방치 성장 | §4-4·§4-5 · R048-104~107 | 확인 | 앱스토어 US: ratingValue 4.4 · ratingCount 17, 「5 talented trainees」, 「100+ outfits」, 「world tour」, 「Idle System」, 인앱 $0.49~$299.99. © 2025 Haedeunnal | 없음 |

## 정리

- 결과: 평점·가격·출시·구조 관련 사실 값은 거의 모두 맞음. 수정 4건은 등급·설명 정리이고 값이 바뀐 것은 IDOLiSH7 배급사 한 곳뿐. 미확인 4건은 월간 아이돌·월간 엔터 리뷰 20건 집계 2건, Idol Manager 전 언어 3,788건, tech-gaming 「단일 엔딩」(둘 다 D).
- 수정(CSV 반영함):
  1. R048-016·017 iOS 평점 비율: 「추정」 → 「확인」(구조 데이터로 순서 확정).
  2. R048-054 Idol Manager 정가 19.99달러: D → A(스팀 화면에서 직접 확인). 이번 열람일에는 -50%(9.99달러) 할인 중.
  3. R048-059 Idol Manager 「후반 단조」 평론: D → B(OpenCritic 페이지에서 평론 1건 직접 읽음). 1명의 글이라는 한계는 그대로.
  4. R048-097 IDOLiSH7 배급: 「Bandai Namco Entertainment」 → 「2015~2025 Bandai Namco Online, 2025~ Bandai Namco Entertainment」.
- 미확인(CSV에 표시): 월간 아이돌·월간 엔터 리뷰 20건 표본과 주제 건수(R048-020~026, 037~042). 구글 플레이 페이지가 리뷰를 3건만 렌더해 20건 표본을 다시 만들 수 없음. 그 외 Idol Manager 전 언어 3,788건(R048-056, 어디에도 안 보임), 검색 요약 1건(R048-062), tech-gaming 「단일 엔딩」(R048-074), 앱스토어 리뷰 1건(R048-027).
- **결론 영향: 있음(문장 수준, 메인이 고칠 것).**
  1. **§1 관측 2 「가장 흔한 불만은 '진행하면 할 게 줄어든다'(월간 20건 중 3건 · Idol Manager 평론 1건)」**: 이 건수 3은 재현이 안 되고(미확인), 문서 자기 표(§4-6)로도 월간 아이돌에서 「할 게 없다」(3)는 「뽑기 대기」(6)와 「혼성 요청」(5)보다 적고, 월간 엔터는 「버그」(7)·「난이도」(5)가 더 많음(「할 게 없다」 2). 즉 「가장 흔한」은 근거가 없다. 「자주 나오는 불만 중 하나(월간 아이돌 20건 중 3건, 재현 못 함 + 평론 1건)」 정도로 낮춰야 함. §7 「①의 불만은 '진행 뒤 할 게 줄어듦'」, §2 H2도 같은 문제. 제안 부분(2부는 12턴 사건 이야기, 끝없는 자유 경영 두지 않음)이 이 한 줄에 크게 기대고 있으니 근거 강도 「약」으로 두는 것이 맞음.
  2. **§7 「[사실] 월간 엔터테인먼트(월간아이돌2)는 오디션 프로그램에서 데뷔로 시작한다(A)」**: 구글 플레이 소개문은 「연습생들을 오디션프로에 출연시켜 글로벌 그룹으로 데뷔시켜주세요」라고 하는 일 목록 한 줄만 적고, 게임이 그렇게 시작한다는 말은 없음. 「소개문에 오디션 프로그램 출연→글로벌 그룹 데뷔 기능이 있다」로 낮출 것(DEC-028 연결 근거로는 약함).
  3. (참고, 값은 그대로) K-pop Idol Stories 스팀 화면에 메타크리틱 58도 있고(MD는 Push Square 7/10만), 사용자 태그에 Multiple Endings가 있어 §9 「단일 고정 엔딩」(D)과 부딪힘. 「재플레이 가치 낮음」(Push Square, B)은 확인됨.
- 확인된 §1·§2·§7 핵심: 4~6시간(Noobfeed 1명), 스팀 54%(187건), Push Square 「재플레이 가치 낮음·경직」, 월간 아이돌 5년 계약·재계약·연말 시상식 MC·세계투어(회사 소개문), Idol Manager 위기·스캔들·멤버 관계·건물·해외 투어, 샤이니컬러즈·학원 아이돌마스터의 런 구조·대전·가챠·추가 시나리오.
- 한계: 위키백과·소개문은 2차 서술이거나 회사 주장이라 사실 확인의 근거 수준은 문서의 등급대로임(대조로 높아진 것이 아님). 샤이니컬러즈 위키는 2024-03 시점 서술이며 이번에도 2026-12 상태는 확인 못 함.
- 막힌 URL: wikiwiki.jp 샤이니컬러즈(https://wikiwiki.jp/shinycolors/プロデュース, 원문서에서 403, 이번엔 열지 않음), tech-gaming(https://www.tech-gaming.com/k-pop-idol-stories-road-to-debut-review/, 열지 않음). 앱스토어 JP는 한 번 429를 받았다가 다시 열려 읽음.


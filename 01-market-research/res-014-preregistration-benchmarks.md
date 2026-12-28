# RES-014 사전 등록·초기 전환 벤치마크

첫 주 총판매량을 출시 전 찜 수로 나눈 값에는 찜하지 않은 구매자도 포함된다. 찜한 사람의 구매 확률로 쓰지 않는다. [개발사 설문](https://newsletter.gamediscover.co/p/the-state-of-steam-wishlist-conversions) · [추가 대조표](../02-reference/source-followup.md)

사전등록 수와 출시 뒤 설치 수의 분모를 맞춘다. 둘의 비율을 개인별 전환율로 해석하려면 같은 이용자를 추적한 기록이 필요하다.

[관측표](data/res-014-preregistration-benchmarks.csv) · [RES-014 관측 58행 · 근거 위치와 대조 범위](../02-reference/observation-audit.csv)

- 조사일: 2026-12-10 (공개 웹 검색만. 로그인·가입·결제 없음)
- 원문 대조: 2026-12-10. 표의 링크를 직접 열어 숫자를 맞춰 봄(맨 끝 「원문 대조 기록」). 맞은 숫자는 「원문 미열람」을 지우고 확인일을 붙임.
- 근거 수준: **감사**(감사받은 공시) · **보도**(언론·플랫폼 공식 글) · **2차**(업체 블로그·분석 뉴스레터·포럼) · **계산**(이 문서에서 직접 계산) · **추정**(근거 약한 판단)
- 남은 한계: 원문을 못 연 곳이 있음(Unbounce·인디해커스·linkie.bio·Medium은 사이트가 403으로 막음, Panzerdog 구글 사례는 옮긴 주소가 404). 이 숫자들은 「원문 접근 불가」로 둠. 우회하지 않음.
- 감사 수준 자료는 이번 질문에서 하나도 찾지 못함.

## 결론
- [수집 기록] 사전 등록 → 실제 설치 전환율 공개 수치는 **구글이 낸 사례 2건뿐**. 넥슨 약 50%(원문 확인), Panzerdog 약 60%(원문 접근 불가). 둘 다 앱스토어·대형사·보상 있는 경우라 우리보다 유리한 조건임.
- [수집 기록] 다른 "미리 손 든 사람 → 실제 행동" 전환: 킥스타터 팔로워 → 후원 25~35%(킥스타터 담당자 웨비나 정리), 한 출판사 12개 캠페인 20~30%. 대기명단 → **무료 가입** 25~85%, 한 달 안에 열면 평균 약 50%, 3달 넘게 기다리면 20% 아래(Lenny Rachitsky, 2022, 창업자들에게 물어 모은 값). 대기 기간이 길수록 떨어진다는 점이 공통.
- [계산] 300명 × 20~50% = **시험 플레이어 60~150명**. 이 수로는 D1·D7을 ±6~9%p 오차로만 볼 수 있고, 유료 3~5%는 3~6명이라 판단이 안 됨. D7·유료를 제대로 보려면 플레이어 약 370~390명, 즉 **사전 등록 약 750~1,300명**이 필요함.
- [해석] 300명은 "개발을 시작해도 될 최소 관심"의 하한선으로는 유지할 만함. 하지만 "120명이면 지표를 읽을 수 있다"는 근거는 약함. 300을 **하한(진행)**, 1,000을 **충분(지표까지 읽힘)**으로 나누고, 신규 비율·랜딩 전환율을 같이 보는 편이 나음.
- [해석] 실험 설계 목표 D1 25%·D7 10%는 **웹게임에는 낙관적**임. 원문 대조로 근거가 더 분명해짐: CrazyGames 공식 문서가 "강한 게임은 D1 10~15%"라고 적음(이전엔 미확인). 모바일도 2025년 중앙값이 D1 약 22%·D7 4% 아래이고, D7 10%는 모바일 상위 10~25% 사이 수준임.

## 벤치마크 표
| 지표 | 값 | 표본·장르·플랫폼·시기 | 근거 수준 | 출처 | 우리와 다른 점 |
|---|---|---|---|---|---|
| 사전 등록 → 설치 | 약 50% (넥슨의 예전 평균). 보상을 넣어 전환율을 "20% 올렸다"고 함(상대 20%인지 %p인지 원문에 없음) | 넥슨 FAITH(MMORPG), 구글 플레이 사전 등록, 일본 단독 출시, 약 한 달 캠페인, 보상 300 다이아, 2019년 8월 글 | 보도(구글 공식 사례, 홍보성·넥슨이 낸 수치) · 원문 확인 2026-12-10 | https://android-developers.googleblog.com/2019/08/nexon-increases-day-60-retention-and.html · https://play.google.com/console/about/nexon-casestudy/ (지금은 google.play로 옮김, 같은 글) | 앱스토어가 출시 날 등록자 모두에게 설치 알림을 보내 줌. 우리는 이메일·SNS 알림 → 웹 방문이라 한 단계 더 있음. 대형사·TV 광고·보상 있음 |
| 사전 등록 → 설치 | 거의 60% | Panzerdog Tacticool(슈팅), 구글 플레이, 시기 모름 | 보도(구글 공식 사례) · **원문 접근 불가**(옮긴 주소가 404) | https://developer.android.com/stories/games/panzerdog | 위와 같음. 검색 요약으로는 "인스턴트 체험판을 해 본 사람이 체험판 없이 스토어만 본 사람보다 설치 전환 3배"라고 함(원문 접근 불가) |
| 킥스타터 사전 팔로워 → 후원 | 25~35%. 광고로 모은 팔로워는 "5~7% 낮다"(%p인지 원문에 없음). 비교: 이메일 명단 → 후원 1~5% | 킥스타터 전반. 2026년 1월 27일 킥스타터 담당자(Heather Swift Hunt)와 대행사 TCF 웨비나 정리, 2026-03-02 글 | 2차(대행사 블로그가 킥스타터 발표를 정리) · 원문 확인 2026-12-10 | https://www.tcf.team/blog/crowdfunding-day-one-strategy | 후원은 돈을 내는 행동. 우리 첫 플레이는 무료라 더 쉬움. 대신 킥스타터는 플랫폼이 알림을 대신 보냄 |
| 킥스타터 사전 팔로워 → 후원(한 출판사) | 20~30% | EN Publishing(TRPG 하드커버) 자사 캠페인 12개, 평균 후원액 약 50달러, 2025-06 포럼 글 | 2차(업체 대표의 포럼 글) · 원문 확인 2026-12-10 | https://www.enworld.org/threads/kickstarter-pre-launch-followers-vs-total-funded.713826/ | 표본 12개. 최종 후원자 수는 팔로워 수와 거의 1:1이지만 약 70%는 팔로워가 아니었다고 함. 이전에 달았던 같은 사이트 글(2024)에는 전환율이 없어 이 글로 바꿈 |
| 킥스타터 팔로워 → 후원(광고 유입) | 2~5% (한 사례: 237명 → 9명, 3.8%) | 개인 사례, 인디해커스 글 | 2차(포럼) · **원문 접근 불가**(403) | https://www.indiehackers.com/post/launched-my-kickstarter-237-followers-but-only-9-backers-where-am-i-going-wrong-9dbaf1e4de | 표본 1건. "찬 관심"일 때 바닥값 참고용. 2~5% 폭의 출처는 모름 |
| 대기명단 → 무료 가입(활성) | 25~85%, 한 달 안에 열면 평균 약 50%, 3달 넘게 기다리면 20% 아래 | Lenny Rachitsky가 창업자들에게 트위터·이메일·직접 물어 모은 값, 2022-03-01. 표본 수 미공개 | 2차(뉴스레터, 비공식 수집) · 원문 확인 2026-12-10(유료 글이나 이 숫자는 공개 부분에 있음) | https://www.lennysnewsletter.com/p/what-is-good-waitlist-conversion · 재인용: https://blog.mean.ceo/startup-waitlist-conversion-statistics/ | 주로 SaaS·앱. mean.ceo는 이 값을 ScaleMath 출처로 적었으나 같은 숫자가 Lenny 원문에 먼저 있음. **무료로 바로 쓰는 행동이라 우리 첫 플레이와 가장 비슷한 비교 대상** |
| 대기명단 → 유료 | 5~25%, 한 달 안에 열면 평균 약 20%, 3달 넘게 기다리면 10% 아래. 실물 제품 구매는 5% 아래 | 위와 같음(Lenny, 2022) | 2차 · 원문 확인 2026-12-10 | https://www.lennysnewsletter.com/p/what-is-good-waitlist-conversion | SaaS 유료 전환. 우리 결제와 다름. **대기 기간 효과**만 참고 |
| 랜딩 방문 → 전환(가입 등) | 중앙값 6.6%, SaaS 상위 25%는 11.6% 이상 | Unbounce 2024 보고서, 랜딩 4.1만 개 · 전환 5,700만 건, 전 업종 | 2차(업체 자체 데이터) · **원문 접근 불가**(403). 6.6%는 다른 글도 같은 값으로 재인용함(blog.mean.ceo) | https://unbounce.com/conversion-benchmark-report/methodology/ | 전환 정의가 업종마다 섞임(문의·가입 등). 게임 사전 등록 따로 없음 |
| 인스타그램 프로필 링크 클릭률 | 흔히 1~3%(분모 프로필 방문). 관심 높은 틈새 계정은 5~10%·8~10%. 비공식 표본(470계정, 30일)은 중앙값 0.5~1.5% | 프로필 방문 대비 클릭. hopp.co 블로그, ReachLab 텔레그램 글(시기 미표기) | 2차 · hopp·텔레그램 원문 확인 2026-12-10, linkie.bio는 **원문 접근 불가**(403) | https://www.hopp.co/post/understanding-ctr-and-clicks-on-your-link-in-bio · https://t.me/s/ReachLabReports/17 · https://linkie.bio/blog/how-to-get-more-clicks-from-instagram-bio | **분모가 프로필 방문**. hopp도 "분모가 노출이면 같은 3%가 아님"이라고 적음. 우리 목표(SNS→웹 1%)는 분모가 노출·조회라 직접 비교 안 됨. 이전 표의 "평균 2~4%"는 linkie.bio 글이라 확인 못 함 |
| 틱톡 프로필 링크 클릭률 | 모름 | — | 미확인 | — | — |
| 스팀 위시리스트 → 첫 주 판매 | 중앙값 0.15배(출시가 10달러 넘는 게임만 보면 0.10배, 성인 게임 빼면 0.14배) | GameDiscoverCo, 출시 때 위시리스트 2.5만 이상인 게임, 2024~2025(1년, 8월까지), **외부 추정치**. 2025-10-17 글 | 2차(분석 뉴스레터, 추정 데이터) · 원문 확인 2026-12-10 | https://newsletter.gamediscover.co/p/the-state-of-steam-wishlist-conversions · https://gamedevreports.substack.com/p/gamediscoverco-the-state-of-steam | 유료 PC 게임 구매. 위시리스트 없이 산 사람도 분자에 들어감. 같은 글: 작품마다 10~20배 차이. 2024 개발사 설문은 위시리스트 1만 이상이면 중앙값 0.17배 |
| 스팀 위시리스트 → 첫 주 판매(예전) | 중앙값 0.2, 평균 0.36 | Simon Carless 개발자 설문(응답 게임 수 미기재), 2020-06-15 글. 대상은 주로 2018~2020 출시작 | 2차 · 원문 확인 2026-12-10 | https://www.gamedeveloper.com/business/steam-the-new-wishlists-to-first-week-sales-expectations | 위와 같음. "2020~22 0.45 → 2023~25 0.22"로 낮아졌다는 재인용 수치는 원문을 못 찾아 **미확인**. 다만 0.2(2020) → 0.15(2024~25)로 떨어진 것은 위 두 원문으로도 보임 |
| 인디 "출시해도 될" 위시리스트 기준 | 7,000~10,000 최소(2022 글, 2024 글에서 다시 인용). 2026년 6월 개정 기준표는 5,000(브론즈)·8,000(실버)·5만(골드)·9만(다이아). 공식 기준 아님 | Chris Zukowski(howtomarketagame.com), 스팀 인디. 2026년 6월 스팀 개편으로 「인기 출시 예정」이 약 1주 → 약 한 달치를 보여 줘 인디 문턱이 올랐다고 함 | 2차(컨설턴트 블로그·도구 업체 정리) · 원문 확인 2026-12-10 | https://howtomarketagame.com/2024/01/29/do-wishlists-matter-any-more/ · https://www.steampageanalyzer.com/blog/how-many-wishlists-before-launch | 스팀 "인기 출시 예정" 목록에 오르는 선. 유료·PC·스팀 노출 구조라 우리에겐 **형식(사전 수치로 진행 판단)**만 참고 |
| 인디 크라우드펀딩 출시 전 메일 명단 규모 | 약 300~1,300명(Moon Hunters 출시 때 약 1,300 → 캠페인 중 2,100, CodeSpells 약 300). 보드게임 340명은 출처 링크가 없어 미확인 | 인디 게임 킥스타터, 2014 | 2차(개발자 회고) · 원문 확인 2026-12-10 | https://gamedeveloper.com/business/moon-hunters-kickstarter-post-mortem-stats-anxieties-and-success · https://gamedeveloper.com/business/lessons-learned-in-a-successful-indie-game-kickstarter-campaign-how-codespells-raised-120k- | 오래된 사례(이전 표의 2016~2019는 틀림, 둘 다 2014). Moon Hunters는 스퀘어에닉스 Collective 덕에 1,000명 넘게 모음. 비주얼노벨·웹게임 사례는 수치를 못 찾음 |
| 모바일 D1 리텐션 | 중앙값 약 22%(연초), 상위 25% 30% 조금 넘음, 상위 10% 약 40% | GameAnalytics 2026 보고서(2025 데이터), 모바일 게임 1.6만 개 이상, iOS·안드로이드, 전 장르 | 2차(업체 자체 데이터) · 원문 확인 2026-12-10 | https://www.gameanalytics.com/reports/2026-mobile-pc-gaming-benchmarks · https://gamedevreports.substack.com/p/gameanalytics-mobile-and-pc-game | **모바일**. 같은 보고서 PC 중앙값 D1은 약 7%라 플랫폼마다 크게 다름 |
| 모바일 D7 리텐션 | 중앙값 4% 조금 아래, 상위 25%(P75) 6~7%, 상위 10% 11~12% | 위와 같음 | 2차 · 원문 확인 2026-12-10 | 위와 같음 | **모바일**. 이전 표의 "2018년 상위작 D1 40%·D7 15%"는 출처 링크가 없어 미확인 |
| 모바일 D1·D7 평균 | D1 29.46%, D7 8.7% | AppsFlyer 2022년 3분기(앱 1.1만 개·설치 110억 건 중 게임 평균, Mistplay 재인용), 모바일 | 2차(재인용) · 원문 확인 2026-12-10(Mistplay 글) | https://business.mistplay.com/resources/mobile-game-retention-benchmarks | **모바일**. 평균이라 상위작에 끌려 중앙값보다 높음. 유입 경로 구분은 원문에 없음 |
| 웹게임(포털) D1 리텐션 | "강한 게임은 흔히 D1 10~15%" | CrazyGames 공식 문서, Basic Launch(7~21일, 500회 이상 플레이) 시험 기준. 확인한 판은 2026-11-23 지표 개편 안내가 붙은 판 | 보도(플랫폼 공식 문서) · 원문 확인 2026-12-10 | https://docs.crazygames.com/resources/basic-launch-metrics/ | 포털 무작위 유입. 우리는 사전 등록한 따뜻한 유입이라 더 높을 수 있음(추정). 이전 문서는 "공식 문서에 없다"며 미확인이었으나 원문에 있음 |
| 웹게임(포털) 방문 → 1분 이상 플레이 | 상위 게임은 흔히 80% 이상 | CrazyGames 공식 문서, 같은 판. 분모는 게임 페이지 방문 | 보도(플랫폼 공식 문서) · 원문 확인 2026-12-10 | https://docs.crazygames.com/resources/basic-launch-metrics/ | 포털에서 게임을 하려고 들어온 사람이 분모. 우리 랜딩 방문자와 의도가 다름 |
| 웹게임 D7 리텐션 | 모름 | Playgama·Yandex 모두 지표 정의만 있고 수치 없음(원문 확인). Playgama도 "모든 포털에 통하는 공개 리텐션 수치는 없다"고 적음 | 미확인 | https://playgama.com/blog/business-faqs/what-player-retention-benchmarks-define-success-on-web-game/ · https://yandex.com/dev/games/doc/en/concepts/metric.md | — |

## Gate A 기준 제안
### 1. 지금 계산의 문제
- 실험 설계의 「웹→플레이 40%」는 분모가 **웹 고유 방문자**임. 로드맵은 이것을 **사전 등록자**에 곱함. 사전 등록자는 "알림을 받고 → 다시 와서 → 시작"해야 하므로 다른 단계임.
- 그래서 사전 등록 → 첫 플레이 전환율을 따로 둬야 함. 공개 자료로는 20~50%가 그럴듯한 폭(해석). 원문 대조 뒤에도 폭은 그대로 둠.
  - 위쪽 50%: 구글 플레이 넥슨 사례(앱스토어가 알림·설치를 대신 해 줌, 보상 있음, 우리보다 유리). 그리고 Lenny의 대기명단 → 무료 가입 "한 달 안에 열면 평균 약 50%".
  - 아래쪽 20%: 킥스타터 25~35%, 한 출판사 20~30%의 아래쪽. Lenny 원문의 "3달 넘게 기다리면 무료 가입 20% 아래"가 직접 근거가 됨. 사전 등록(3주 말) → MVP(7주 이후)까지 4주 넘게 기다려 "한 달" 경계에 걸리므로, 대기가 늘어지면 20% 쪽으로 감(해석).

### 2. 계산 (근거 수준: 계산)
입력값(전환율 20·30·50%, D1 25%, D7 10%, 유료 4%)은 원문 대조로 바뀌지 않아 계산 결과도 그대로임.

**사전 등록 300명이면 몇 명이 플레이하나**
- 300 × 20% = 60명 / 300 × 30% = 90명 / 300 × 50% = 150명

**90명으로 지표를 얼마나 정확히 읽나** (95% 신뢰구간 반폭 = 1.96 × √(p(1−p)/n))
- D1 25%: 1.96 × √(0.25×0.75/90) = 1.96 × 0.0456 ≈ ±8.9%p → 16~34% 사이라는 뜻
- D7 10%: 1.96 × √(0.10×0.90/90) = 1.96 × 0.0316 ≈ ±6.2%p → 4~16%
- 유료 4%: 90 × 0.04 ≈ 3.6명 → 판단 불가
- (참고) D1이 웹 포털 수준 12.5%라면: 1.96 × √(0.125×0.875/90) ≈ ±6.8%p → 6~19%. 목표 25%와 구분은 되나 10%와 15%는 구분 못 함

**D7·유료를 쓸 만하게 읽으려면** (n = 1.96² × p(1−p) / 오차²)
- D7 10%를 ±3%p로: 3.84 × 0.09 / 0.0009 ≈ 384명
- 유료 4%를 ±2%p로: 3.84 × 0.0384 / 0.0004 ≈ 369명
- 필요한 사전 등록: 약 380명 ÷ 50% ≈ 760명, ÷ 30% ≈ 1,270명

**300명을 모으려면 위 퍼널에서 얼마가 필요한가** (Unbounce 6.6%·11.6%는 원문 접근 불가 값이라 참고로만)
- 랜딩 방문 → 등록을 Unbounce 중앙값 6.6%로 두면: 300 ÷ 0.066 ≈ 4,550명 방문
- 실험 설계의 SNS→웹 1%(분모 조회)를 쓰면: 4,550 ÷ 0.01 ≈ 45.5만 조회(2주간)
- 랜딩 전환이 상위 수준 11.6%면: 300 ÷ 0.116 ≈ 2,590명 방문 → 약 26만 조회
- 기존 팔로워 3만 명 기준으로 300명은 팔로워의 1%. 300명이 모두 기존 팔로워라면 "새 IP가 사람을 끈다"는 증거로는 약함(해석).

### 3. 제안 (해석)
원문 대조 뒤에도 숫자 기준(하한 300 · 충분 1,000 · 실패 150 미만)은 바뀌지 않음. 바뀐 것은 근거 문구와 리텐션 목표에 대한 판단뿐임.
- **300명은 하한으로 유지.** MVP 4주 투자를 시작할 최소 관심의 선으로는 무리가 없음. 단, 근거 문구를 "120명이면 지표를 읽는다"에서 "**60~150명으로 D1 방향만 보고, Gate B·초기 운영에서 사전 등록을 계속 늘린다**"로 바꿈.
- **충분 기준 1,000명을 따로 둠.** 1,000명이면 플레이어 약 300~500명(30~50%). 계산: D7 10%는 n=300에서 ±3.4%p, n=500에서 ±2.6%p. 유료 4%는 n=300에서 ±2.2%p, n=500에서 ±1.7%p. 즉 ±2~3%p 안팎으로 읽힘(계산).
- **실패 선 150명 미만.** 150 × 50% = 75명도 안 되면 D1 방향조차 흔들림(계산). 이때는 캐릭터·콘셉트 수정(로드맵의 2주 재시험).
- **대기 기간을 한 달 안으로.** Lenny 원문에서 대기 한 달 안 / 3달 넘음의 차이가 무료 가입 약 50% / 20% 아래로 큼. 사전 등록 마감에서 첫 플레이 공개까지 4주를 넘기지 않는 편이 전환율 가정(20~50%)을 지키는 길임.
- 같은 300명이어도 질이 다르므로 아래를 함께 봄.

### 4. 사전 등록 외 함께 볼 지표
| 지표 | 제안 기준(가설) | 까닭 |
|---|---|---|
| 신규(기존 팔로워 아닌) 등록 비율 | 기준은 첫 주 측정 뒤 정함. 채널별 링크로 기존 계정 / 새 숏폼 계정 / 기타를 나눔 | 기존 팔로워만이면 IP 끌림 증거가 약함 |
| 랜딩 방문 → 등록 | 5% 이상(Unbounce 중앙값 6.6% 근처, 원문 접근 불가 값) | 등록 수가 낮을 때 "유입이 적은지 / 랜딩이 약한지" 구분 |
| 프로필 방문 → 링크 클릭 | 1% 이상(흔히 인용되는 1~3% 아래쪽, hopp 원문 확인) | 숏폼 조회가 프로필·링크로 이어지는지 |
| 조회 → 프로필 방문 | 기록만(공개 벤치마크 못 찾음) | SNS→웹 1%가 어느 단계에서 깨지는지 나눠 보기 |
| 이름·관계 언급 댓글, 저장, "다음 편" 요청 | 로드맵 기존 지표 유지 | 조회수 대신 IP 애착 |
| 등록 후 알림 메일 열람·클릭 | 기록만 | 4주 대기 중 관심이 식는지 → 사전 등록 → 플레이 전환율 예측 |

## 실험 설계 목표표(SNS→웹 1%, 웹→플레이 40%, D1 25%, D7 10%, 유료 3~5%)와 비교
| 목표 | 공개 자료 | 판단(해석) |
|---|---|---|
| SNS→웹 1% (분모 노출·조회) | 인스타 프로필 링크 클릭 0.5~3%(틈새 5~10%)는 **분모가 프로필 방문**. 조회 → 프로필 방문 비율은 못 찾음 | 조회 대비 1%는 "프로필 방문률 × 링크 클릭률"이라 실제로는 더 낮을 수 있음. 직접 비교할 공개 수치 없음 → 모름. 단계를 나눠 측정 |
| 웹→플레이 40% (분모 고유 방문자) | CrazyGames: 게임 페이지 방문 → 1분 이상 플레이, 상위 게임 80% 이상(원문 확인). 다만 분모가 "게임을 하려고 포털에 온 사람". 랜딩 가입 중앙값 6.6%는 다른 행동 | 가입 없이 바로 시작하고 로딩이 빠르면(CrazyGames 기준 10초 안·20MB 아래) 40%는 가능해 보임. 우리 랜딩은 SNS에서 온 사람이라 포털보다 낮을 것(추정). **사전 등록자 → 플레이(20~50%)와 섞지 말 것** |
| D1 25% | 웹 포털 "강한 게임" 10~15%(CrazyGames 공식, 원문 확인). 모바일 2025 중앙값 약 22%, 상위 25% 30% 조금 넘음, 상위 10% 약 40%. 평균 29.46%(2022) | **웹 기준으로는 강한 게임의 거의 2배라 낙관적**(이전엔 "낙관적일 수 있음"). 다만 사전 등록 유입은 무작위 포털 유입보다 높을 수 있음(추정). 목표를 15~25% 폭으로 두고 15%를 진행 하한으로 보는 방안도 검토할 만함 |
| D7 10% | 모바일 2025 중앙값 4% 아래, 상위 25% 6~7%, 상위 10% 11~12%. 평균 8.7%(2022) | 모바일 상위 10% 근처 → **도전적**. 웹게임 D7 공개 수치는 여전히 없음. "7일 육성" 구조가 D7을 끌어올릴 수 있다는 것은 가설 |
| 유료 3~5% | 이번 조사에서 웹게임·인터랙티브 스토리 결제 전환 공개 수치 못 찾음 | 모름. 또 표본 90명이면 3~5명이라 측정 자체가 어려움(계산) |

## 모름·다음 확인
- 원문 접근 불가로 남은 것: Unbounce 6.6%(403), Panzerdog 60%(404), 인디해커스 3.8%(403), linkie.bio(403). 브라우저로 직접 열어 확인하거나 같은 값을 담은 다른 원문을 찾아야 함.
- 웹게임 리텐션: CrazyGames D1 10~15%는 확인함. D7은 여전히 모름. Poki 「State of Web Gaming 2026」 보고서(https://poki.com/blog/state-of-web-gaming-report-2026)에 리텐션 수치가 있는지는 이번에 열어 보지 않음.
- 이메일·카카오 알림 사전 등록 → 웹 재방문 전환율: 공개 수치 못 찾음. 국내 사전예약 기사도 예약자 수만 있고 실제 설치 비율은 없음.
- 틱톡 프로필 링크 클릭률, 숏폼 조회 → 프로필 방문 비율: 못 찾음.
- 인디·1인 웹게임, 비주얼노벨, 인터랙티브 스토리의 사전 등록 규모: 수치 있는 공개 사례 못 찾음(킥스타터 메일 명단 300~1,300명, 2014 정도만).
- 웹게임·스토리 게임 유료 전환율 공개 수치: 이번에 따로 찾지 않음. 다음 조사 대상.
- 우리 자체 수치: 기존 SNS 3만 팔로워의 최근 게시물 조회 → 프로필 방문 → 링크 클릭 실측(이미 계정 통계에 있음). 이것이 어떤 벤치마크보다 Gate A에 직접 쓸 수 있음.

### 막힌 사이트 (2026-12-10 원문 대조 때, 우회 안 함)
- 이전 세션에 막혔던 android-developers.googleblog.com · lennysnewsletter.com · docs.crazygames.com · google.play는 이번에 열림.
- 사이트가 403으로 막음: unbounce.com, indiehackers.com, linkie.bio, medium.com
- 404: google.play/business/case-studies/panzerdog/ (developer.android.com 사례 주소가 옮겨 간 곳. 사례 목록에 제목만 있고 본문 없음)
- investgame.net(GameAnalytics PDF)은 열지 않음. GameAnalytics 공식 보고서 페이지가 같은 수치를 담고 있어 그것으로 확인함.
- gameworldobserver.com은 이 문서 표에서 출처로 쓰지 않아 대조 대상 아님.

## 원문 대조 기록 (2026-12-10)
| 항목 | 이전 값 | 원문 값 | 결과 | URL |
|---|---|---|---|---|
| 넥슨 사전 등록 → 설치 | 약 50%, 보상으로 20% 올림, 일본, 2019 | 약 50%(예전 평균), 보상으로 전환율 20% 올림, 일본 단독, 2019-08-13, 보상 300 다이아·약 한 달 캠페인 | 일치 | https://android-developers.googleblog.com/2019/08/nexon-increases-day-60-retention-and.html |
| 넥슨 사례(플레이 콘솔) | 위와 같음 | 같은 글이 google.play/business/case-studies/nexon/ 으로 옮겨 있음, 같은 수치 | 일치 | https://play.google.com/console/about/nexon-casestudy/ |
| Panzerdog 사전 등록 → 설치 | 거의 60% | 원문 열람 못 함(옮긴 주소 404). 검색 요약엔 60% 없이 "체험판 → 설치 3배"만 나옴 | 접근 불가 | https://developer.android.com/stories/games/panzerdog |
| Panzerdog 인스턴트 체험판 효과 | 약 3배 더 전환 | 검색 요약: 체험판을 한 사람 vs 체험판 없이 스토어만 본 사람 3배(원문 아님) | 접근 불가 | https://developer.android.com/stories/games/panzerdog |
| 킥스타터 팔로워 → 후원(웨비나) | 25~35% | 25~35%, 2026-01-27 웨비나(킥스타터 담당자 발표) | 일치 | https://www.tcf.team/blog/crowdfunding-day-one-strategy |
| 킥스타터 광고 유입 팔로워 | 5~7%p 낮음 | "5 to 7% lower"(%·%p 구분 없음) | 수정 | https://www.tcf.team/blog/crowdfunding-day-one-strategy |
| 킥스타터 평균 31%(직원 발언 전언) | 31% | 두 출처 어디에도 31% 없음 | 미확인 | https://www.tcf.team/blog/crowdfunding-day-one-strategy · https://www.enworld.org/threads/fun-kickstarter-stats.703069/ |
| ENWorld 킥스타터 통계 | 팔로워 → 후원 근거 | 2024 글은 "최종 후원자 = 팔로워의 약 120%"만 있고 전환율 없음 → 같은 사이트 2025 글(12개 캠페인 20~30%)로 바꿈 | 수정 | https://www.enworld.org/threads/kickstarter-pre-launch-followers-vs-total-funded.713826/ |
| 인디해커스 237 → 9명(3.8%), 광고 유입 2~5% | 3.8%, 2~5% | 사이트 403 | 접근 불가 | https://www.indiehackers.com/post/launched-my-kickstarter-237-followers-but-only-9-backers-where-am-i-going-wrong-9dbaf1e4de |
| 대기명단 → 활성 | 25~85%, 빨리 열면 약 50%, ScaleMath 인용, 2026 | mean.ceo 글에 그대로 있음. 같은 숫자가 Lenny 2022 원문에 먼저 있고 "3달 넘으면 20% 아래"도 있음 | 수정(원출처·시기) | https://blog.mean.ceo/startup-waitlist-conversion-statistics/ · https://www.lennysnewsletter.com/p/what-is-good-waitlist-conversion |
| 대기명단 → 유료 | 5~25%, 1달 안 약 20%, 3달 넘으면 10% 아래 | 같음, 2022-03-01, 창업자들에게 물어 모은 값 | 일치 | https://www.lennysnewsletter.com/p/what-is-good-waitlist-conversion |
| Unbounce 랜딩 전환 | 중앙값 6.6%, SaaS 상위 25% 11.6% | 사이트 403 | 접근 불가 | https://unbounce.com/conversion-benchmark-report/methodology/ |
| 인스타 링크 클릭률(hopp) | 흔히 1~3% | 1~3%, 틈새 고의도 8~10%·5~10% | 일치 | https://www.hopp.co/post/understanding-ctr-and-clicks-on-your-link-in-bio |
| 인스타 링크 클릭률(linkie) | 평균 2~4%·상위 8~10% | 사이트 403 | 접근 불가 | https://linkie.bio/blog/how-to-get-more-clicks-from-instagram-bio |
| 인스타 링크 클릭률(텔레그램) | 중앙값 0.5~1.5%, 470계정·30일 | 같음 | 일치 | https://t.me/s/ReachLabReports/17 |
| 스팀 위시리스트 → 첫 주(GameDiscoverCo) | 0.15배, "1달러 이상 10달러 넘는 게임" 0.10배 | 0.15배(2.5만 이상), 출시가 10달러 넘는 게임 0.10배, 외부 추정치, 2025-10-17 | 수정(조건 문구) | https://newsletter.gamediscover.co/p/the-state-of-steam-wishlist-conversions |
| 스팀 위시리스트 → 첫 주(예전) | 중앙값 0.2, 평균 0.36, 시기 미확인 | 같음, 2020-06-15 Simon Carless 설문 | 일치 | https://www.gamedeveloper.com/business/steam-the-new-wishlists-to-first-week-sales-expectations |
| 위시리스트 전환 하락 0.45 → 0.22 | 2020~22 0.45 → 2023~25 0.22 | 확인한 원문에 없음 | 미확인 | https://www.gamedeveloper.com/business/steam-the-new-wishlists-to-first-week-sales-expectations |
| 인디 위시리스트 기준 | 7,000(2022 글 7,000~10,000), 2026-06 개편으로 올랐을 수 있음 | 7,000~10,000 최소(2022 글 인용). 2026-06 개정 기준표 5,000·8,000·5만·9만, 「인기 출시 예정」 범위가 약 한 달로 늘어 문턱 오름 | 일치 | https://howtomarketagame.com/2024/01/29/do-wishlists-matter-any-more/ · https://www.steampageanalyzer.com/blog/how-many-wishlists-before-launch |
| 크라우드펀딩 메일 명단 | 300~2,100명, 주로 2016~2019 | Moon Hunters 1,300(출시 때) → 2,100(캠페인 중), CodeSpells 약 300, 둘 다 2014 | 수정(시기·범위) | https://gamedeveloper.com/business/moon-hunters-kickstarter-post-mortem-stats-anxieties-and-success · https://gamedeveloper.com/business/lessons-learned-in-a-successful-indie-game-kickstarter-campaign-how-codespells-raised-120k- |
| 보드게임 메일 명단 340명 | 340명 | 출처 링크가 없음 | 미확인 | — |
| 모바일 D1(GameAnalytics) | 중앙값 약 22%, 상위 10% 약 40% | 같음(1.6만 개 이상 모바일 게임, 2025) | 일치 | https://www.gameanalytics.com/reports/2026-mobile-pc-gaming-benchmarks |
| 모바일 D7(GameAnalytics) | P75 6~7% | 같음. 중앙값 4% 조금 아래·상위 10% 11~12%도 같은 원문에 있어 함께 적음 | 일치 | https://www.gameanalytics.com/reports/2026-mobile-pc-gaming-benchmarks |
| 2018 상위작 D1 40%·D7 15% | 40%·15% | 출처 링크가 없음 | 미확인 | — |
| 모바일 D1·D7 평균(AppsFlyer) | 약 29.5%, 약 8.7%, 2022 3분기 | 29.46%, 8.7%, 2022 3분기, 앱 1.1만 개·설치 110억 건 | 일치 | https://business.mistplay.com/resources/mobile-game-retention-benchmarks |
| CrazyGames 웹 D1 | "10~15%"는 공식 문서에 없다는 결과 → 미확인 | 공식 문서에 "Strong games often achieve 10-15% Day 1 Retention" 있음 | 수정(미확인 → 확인) | https://docs.crazygames.com/resources/basic-launch-metrics/ |
| CrazyGames 방문 → 플레이 | 지표로 쓰지만 수치 미공개 | 방문 → 1분 이상 플레이, 상위 게임 80% 이상 | 수정 | https://docs.crazygames.com/resources/basic-launch-metrics/ |
| 웹게임 D7(Playgama·Yandex) | 수치 없음 | 정의만 있고 수치 없음 | 일치 | https://playgama.com/blog/business-faqs/what-player-retention-benchmarks-define-success-on-web-game/ · https://yandex.com/dev/games/doc/en/concepts/metric.md |
| AI 인플루언서 초기 팔로워 관찰 | 급성장 → 정체 1건 | 사이트 403 | 접근 불가 | https://medium.com/@renzo7/the-first-native-ai-influencer-just-hit-one-million-fans-guess-who-an-ai-grandma-f888bf266b62 |

- 개수: 일치 12 · 수정 7 · 미확인 4 · 접근 불가 6 (항목 29개)

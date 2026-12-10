# RES-034 원문 대조 결과

원문 대조 결과: 확인 24 / 수정 4 / 삭제 0 / 미확인 11 (대상 39)

- 날짜: 2026-12-10
- 대조: Claude
- 대상: [res-034-shortform-conversion.md](res-034-shortform-conversion.md) · [data/res-034-shortform-conversion.csv](data/res-034-shortform-conversion.csv)
- 방법: MD의 숫자·주장 전부, CSV에서 숫자가 있는 행 전부와 경로 주장. 출처 URL을 `curl`로 하나씩(2초 간격) 받아 `python3 -I`로 읽음. 로그인·결제 없음.
- 막힌 곳: Patreon(5곳)·Forbes·verifiedher·igdatahub·imginn·urlebird는 403. 우회하지 않음. 해당 항목은 미확인. 직접 확인은 표의 URL을 브라우저로 열면 됨.
- 기준: [research-quality-standard.md](../05-validation/research-quality-standard.md) §2 등급, §4 같지 않은 것, §5 금지 해석, §7.

## 대조표
| # | 주장 | 위치 | 판정 | 원문 근거 (URL + 요약) | 고칠 내용 |
|---:|---|---|---|---|---|
| 1 | 30경로 / 28단위, 6범주 × 5건 | MD TL;DR · CSV | 확인 | CSV 30행. 밍아이코어(6·11), Lore Olympus(2·30)가 두 번 → 고유 28. 범주별 5행씩 | — |
| 2 | "직접 관측 전환 수치가 있는 사례 7개(광고 5, 익명 1, CarynAI 1)" | MD 연구질문·방법 | 수정 | 7개 모두 플랫폼·대행사·언론이 낸 수치. 우리가 관측한 값이 아님 | "관측" → "회사·대행사 주장 수치(유료 광고 6, 언론 보도 1)". 숫자 종류 = 회사 주장 |
| 3 | Snake.io 미국 2주 설치 +67% | MD · CSV 034-21 | 확인 | https://ads.tiktok.com/business/en-US/inspiration/kooapps-x-snake.io-438 — "Within two weeks … 67% increase in installations … in the US market". Spark Ads + 크리에이터 협업 | 유료 광고(Spark Ads)라고 MD에도 적기 |
| 4 | Snake.io 최고 click→install 52% (평균 아님) | MD · CSV 034-21 | 확인 | 같은 URL — "account-highest recorded click-to-install rate was 52%" | — |
| 5 | Genify 6M 노출 / 275K 클릭 / 61K 설치 | MD · CSV 034-22 | 확인 | https://ads.tiktok.com/business/en/inspiration/genify-studio-vietnam-229 — "over six million impressions and 275,000 clicks … total installations rise to 61,000" | 61K는 "총 설치가 61,000으로 늘었다"는 표현. 캠페인 설치인지 누적인지 불명이라고 덧붙이기 |
| 6 | Genify CVR 30.85% 분모 불명, 클릭/노출 4.58% | MD · CSV 034-22 | 확인 | 같은 URL — "conversion rate hit 30.85%". 계산: 275K/6M = 4.58%, 61K/275K = 22.2% → 30.85%와 안 맞음. 분모 불명 맞음 | 4.58%는 CTR(클릭률)이라고 이름 붙이기 |
| 7 | HOMA 6개월 250만 설치, CPI -55%, 구매당 비용 -50% (다른 광고 대비) | MD · CSV 034-23 | 확인 | https://ads.tiktok.com/business/en/inspiration/homa-clean-it — "2.5 million installs on TikTok within just six months", "CPI was 55% lower … cost per purchase was reduced by 50%" (TTCC 광고 vs 다른 광고 유형) | — |
| 8 | Niantic 설치 +35%, 주요 인게임 행동 평균 +26% | MD · CSV 034-24 | 확인 | https://ads.tiktok.com/business/en/inspiration/niantic-monster-hunter-now-case-study — 전환 증분 연구, "35% incremental lift in app installs", "26% average lift in key in-game actions". 같은 글에 "26% relative lift in in-app purchases"도 있음 | 인앱 구매 상대 상승 26%도 있다고 적되, 구매율이 아니라 상대 상승이라고 명시 |
| 9 | Dragon City CPA -59%, CPI -65% (이전 캠페인 대비) | MD · CSV 034-25 | 확인 | https://ads.tiktok.com/business/en/inspiration/socialpoint-1024 — "cost-per-action also dropped by 59% … cost-per-install dropped by … 65%" | — |
| 10 | Dragon City 경로 "native gameplay video→purchase optimization", MD "게임 광고는 실제 플레이를 보여주고" | CSV 034-25 · MD 데이터 표 | 수정 | 같은 URL — 하락 원인을 "Due to the use of VBO"(가치 기반 입찰)로 설명. 원문에 gameplay 낱말 없음. 비교 대상은 "VBO를 안 쓴 이전 캠페인" | 경로를 "In-Feed 광고 + 가치 기반 입찰(VBO)"로. 영상 내용 효과로 읽지 않기 |
| 11 | 익명 숏드라마 앱 유료 구독 매출 +300%, 유료 전환 +40% (히트작 공개 달) | MD · CSV 034-10 | 확인 | https://bluesea.global/work/short-drama — "In the month a hit series went live, paid subscription revenue grew 300% and paid conversion rose 40%". 1개월, 북미·중남미 | — |
| 12 | 같은 사례 등급 C, 경로 "TikTok/Meta Reels→subscription" | CSV 034-10 | 수정 | 같은 URL — 채널은 TikTok · Meta Reels · AppLovin **유료 광고**, D0 구매 최적화, Spark Ads, 10화까지 보고 안 낸 사람 재타깃 광고. 앱 이름 없음 | 등급 C → D(익명 대행사 자기 홍보, 기준 §2). 경로에 "유료 광고 + 재타깃"과 AppLovin 추가 |
| 13 | CarynAI 출시 초기 $71,610, 1,000명 초과, $1/분 | MD · CSV 034-14 | 미확인 | https://www.forbes.com/sites/martineparis/2023/05/11/carynai-virtual-date-earned-70000-with-sexy-chatgpt-ai-heres-how/ — 403. 원문 못 읽음 | 브라우저로 원문 확인 전까지 숫자 옆에 "미확인" 표시 |
| 14 | ReelShort IAP+IAA 신호 활용, 유기 퍼널 수치 없음 | MD · CSV 034-9 | 확인 | https://www.moloco.com/case-studies/reelshort — "Dual ROAS evaluating IAP and IAA revenue together". 숫자는 D7 ROAS 약 +60%p(약 6주), Dual ROAS 비중 1.5%→40%, 주간 예산 2.35배. 모두 Moloco 내부 데이터 | 이 숫자들이 있다고 적되, 광고 효율 지표이지 전환율이 아님을 함께 |
| 15 | 밍아이코어 CLIFF 5편 무료 | MD · CSV 034-6 | 확인 | https://watchcliff.com/en/work/minhaicore — 1~5화 모두 access state FREE, 유료 회차 없음 | — |
| 16 | RIMO 3화 무료 후 100/100/100/50 코인 | CSV 034-7 | 확인 | https://watchcliff.com/en/work/work-003215 — 1~3화 무료, 4·5·6화 priceCoins 100, 7화 50 (0화 예고편 별도) | — |
| 17 | Blank Space 확장판 30코인 | CSV 034-8 | 수정 | https://watchcliff.com/en/work/work-07qquv — 3화 "[Extended Cut]" priceCoins **50**. 설명 "YouTube 공개분에 미공개 약 2분 추가" | 30 → 50코인 (2026-12-10 기준) |
| 18 | Melloy 신규 가입 300 크레딧 | CSV 034-11 | 확인 | https://melloy.io/ — "신규 가입 시 300 크레딧 무료" | — |
| 19 | 밍아이코어 링크 허브 → 외부 AI 챗(Melloy) | CSV 034-11 경로 | 미확인 | https://linktr.ee/minh.ai.core — 대조 시점 링크는 Instagram·TikTok·YouTube·Facebook·PixVerse·Dreamina뿐. Melloy·CLIFF 링크 없음 | "링크 허브에서 Melloy 연결 미관측(2026-12-10)". 연결 근거 URL을 새로 달거나 경로를 미확인으로 |
| 20 | Heartstopper 무료 연재 + $1/$3 멤버십, 선공개 | CSV 034-1 | 미확인 | https://linktr.ee/aliceoseman0 — Tapas·WEBTOON·Tumblr·Spotify 링크. Patreon 링크 없음. Patreon 페이지 403 | 가격은 미확인. 경로의 "→Patreon"은 링크 허브에서 안 보임 |
| 21 | Lore Olympus 작가 사이트 → WEBTOON·책·굿즈(오라클 덱 등) | CSV 034-2 · 034-30 | 확인 | https://rachelsmythe.com/lore-olympus/ — "Read on WEBTOON", Merch: Oracle Deck·Notebook·Cookbook·Coloring Book 등 | — |
| 22 | Cursed Princess Club 작가 링크 → Instagram/Patreon | CSV 034-3 | 확인 | https://ff.webtoons.com/en/comedy/cursed-princess-club/list?title_no=1537 — 작가 Instagram·Twitter·Patreon 링크 | — |
| 23 | Marionetta 작가 SNS 링크, 결제 미확인 | CSV 034-4 | 확인 | https://www.webtoons.com/en/fantasy/marionetta/list?title_no=4425 — Instagram·Twitter·TikTok 링크. Patreon 없음 | — |
| 24 | tartkwi 선공개·보너스 화 | CSV 034-5 | 미확인 | https://www.patreon.com/cw/tartkwi — 403 | — |
| 25 | muuo:23 1:1 챗·카드·소설 | CSV 034-12 | 확인 | https://play.google.com/store/apps/details?id=app.muuo.mobile — "1:1 AI chats with all five muuo:23 members, photocards & a web novel", "In-App Purchases (Includes Random Items)" | 인앱 결제(랜덤 아이템 포함) 표시가 있다고 덧붙이기 |
| 26 | Kuki IG 소개 → 챗 사이트 | CSV 034-13 | 미확인 | https://verifiedher.com/kuki-ai — 403 | — |
| 27 | Meta AI Studio = 플랫폼 안 대조군 | MD · CSV 034-15 | 확인 | https://about.fb.com/news/2024/07/create-your-own-custom-ai-with-ai-studio/ — Meta 공식 글(2024-07-29) 존재 | "결제 없음"은 글이 직접 말한 것이 아니라 해석이라고 표시 |
| 28 | Michi 링크 허브 → Patreon(선공개) | CSV 034-16 | 확인 | https://linktr.ee/michiaiart — "Patreon — Exclusive content & early access to new episodes" | — |
| 29 | Michi 월 $3.50 | CSV 034-16 | 미확인 | https://www.patreon.com/cw/Michiaiart/membership — 403 | — |
| 30 | Sarah Andersen 독점 만화·배경화면 | CSV 034-17 | 미확인 | https://www.patreon.com/cw/SarahsScribbles — 403 | — |
| 31 | PALtae 확장판·다운로드 | CSV 034-18 | 미확인 | https://www.patreon.com/cw/paltae/sitemap — 403 | — |
| 32 | KawaAI OST $5 | CSV 034-19 | 미확인 | https://www.patreon.com/cw/kawaai — 403 | — |
| 33 | sin.milk 무료 만화 + 멤버십/프린트 | CSV 034-20 | 확인 | https://linktr.ee/sin.milk — 공식 사이트·WEBTOON 무료 만화, Patreon, 커미션 신청 링크. "prints"는 안 보임 | "prints" 빼거나 미확인 |
| 34 | Pusheen 공식 굿즈 샵 | CSV 034-26 | 확인 | https://pusheen.com/pages/about — "About – Pusheen Shop"(Shopify 샵) | — |
| 35 | Ketnipz 컬러링북 £14.99 | CSV 034-27 | 확인 | https://ketnipz.shop/ — "Ketnipz Colouring Book Vol.1 £14.99" (디지털판 £3.99도 있음) | — |
| 36 | Chibird 달력·책 | CSV 034-28 | 미확인 | https://igdatahub.com/profile/chibirdart/ — 403 | 제3자 프로필이라 원 계정 확인 필요 |
| 37 | Liz Climo 홀리데이 프린트 | CSV 034-29 | 미확인 | https://imginn.com/p/DganezlmhQw/ — 403 | 미러 사이트. 원 게시물로 바꾸기 |
| 38 | TikTok Story Selection은 있으나 참여용, 수익 증거 아님 | MD 한계 | 확인 | https://ads.tiktok.com/resources/help/article/about-interactive-add-on-story-selection — "lets audiences choose the next video". 성과 수치 없음 | — |
| 39 | 40%→50%, α=.05, power .8 → 군당 약 388명 | MD Gate A | 확인 | 계산: 합동 분산식 387.3 → 388 | 40%는 가정값이라고 이미 적음 |

## 해석 점검
- 좋은 점: MD가 이미 "유료 광고 사례를 자연 유입 전환에 일반화 금지"라고 적었다. "조회수 기반 매출 역산"도 REJECT로 두었다. 기준 §5와 맞다.
- 넘친 곳 1: 숫자가 있는 7개를 "직접 관측"이라고 불렀다. 모두 회사·대행사·언론의 주장이다. 플랫폼 사례 페이지는 성공작만 고른 것이다(선정 편향).
- 넘친 곳 2: 게임 광고 5개를 "실제 플레이를 보여줘서 잘됐다"로 묶었다. Dragon City는 원문이 입찰 방식(VBO) 덕이라고 말한다. Snake.io의 "기대 일치"도 TikTok의 해석이다. 영상 내용 → 전환이라는 인과는 원문에 없다.
- 넘친 곳 3: 익명 숏드라마 앱은 유료 광고 + 재타깃 + 히트작 공개가 겹쳤다. +300%·+40%는 상대값이고 기준값이 없다. 등급은 D로 읽는다.
- 단계가 섞이지 않게: 노출(6M) → 클릭(275K) → 설치(61K)는 광고 지표다. 결제와는 다르다(기준 §4: 조회 ≠ 클릭 ≠ 가입 ≠ 결제). 유료 단계 수치는 Niantic의 "인앱 구매 상대 +26%"와 HOMA의 "구매당 비용 -50%"뿐이다. 둘 다 비율이 아니라 비교값이다.
- 가격 숫자 중 1개 틀림(Blank Space 50코인). 나머지 가격(Patreon 3곳)은 403으로 못 봤다.

## 결정에 주는 영향
- "숏폼 → 유료 전환율"을 쓸 공개 근거는 여전히 없다. 우리 전환율은 Gate A 실험으로만 채운다. RES-034의 결론(HOLD: 실제 결제 전환 수치)은 그대로 맞다.
- ADOPT 후보("광고와 제품 내용 일치")는 근거 강도를 '약'으로 둔다. 근거가 TikTok 자사 홍보 해석뿐이다.
- CLIFF 관측(무료 3~5화 → 회당 50~100코인, 유튜브 공개분 + 미공개 2분 확장판 50코인)은 가격 설계 참고로 쓸 만하다. 단 판매량은 모른다.
- 밍아이코어가 숏폼 → Melloy 챗으로 보낸다는 경로는 지금 링크 허브에서 안 보인다. 이 경로를 근거로 "AI 챗 연결" 결정을 하지 않는다.

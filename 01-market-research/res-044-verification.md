# RES-044 원문 대조 결과

[RES-044 관측 83행 중 재열람 텍스트가 있는 행 42개](../02-reference/observation-audit.csv)

당시 표본 41건 중 확인 30건, 수정 6건, 삭제 0건, 미확인 5건.

- 대상 문서: [res-044-channels-ad-costs.md](res-044-channels-ad-costs.md) · [data/res-044-channels-ad-costs.csv](data/res-044-channels-ad-costs.csv)
- 대조일: 2026-12-10 · 대조자: Claude
- 방법: 인용된 공개 페이지·PDF를 하나씩 열어 봄(curl 간격 2초 이상, PDF는 pdftotext, 설명 부분이 스크립트로 그려지는 페이지는 Playwright로 본문 글자만 읽음). 로그인·가입·결제·광고 계정 없음. 막힌 페이지(ppc.land 등)는 우회하지 않음.
- 접속: 이 환경의 클라우드 접속 지역(미국 쪽 프록시). 영어판·원문 언어판을 그대로 읽음.
- 범위: MD 4장 표의 모든 값과 TL;DR 3개 관측, 5장 예산 계산을 봄. CSV 83행은 값·등급 칸을 MD와 맞춰 보고, 출처 열기는 출처 ID 18개 중 16개를 열어 봄. 2개(S02 뉴시스, S17 ppc.land)는 열지 않음(ppc.land는 MD가 Cloudflare 확인 화면이라 적었고 우회하지 않음).
- CSV: 83행, 고유 record_id 83, 출처 18개, 셀 값이 `NA`인 칸 156개(행 단위 NA 값 0). MD 3장 표와 같음. 등급 A25 · B38 · C10 · D10.

## 대조표

| 주장(짧게) | 위치 | 판정 | 원문 근거 | 고칠 내용 |
|---|---|---|---|---|
| 한국 숏폼 이용률 62.1%, 숏폼 이용자 중 쇼츠 93.7% · 릴스 31.6% · 틱톡 26.8%, 10세 이상 6,540명, 2026-07~09 | MD TL;DR 1 · 4-1, CSV 044-1~4 | 확인 | Korea Herald: "62.1 percent ... YouTube Shorts 93.7 percent, Instagram Reels 31.6 percent, TikTok 26.8 percent", "6,540 Koreans aged 10 and older", July to September | 복수 응답이라 합이 100%를 넘음을 한 줄. 성별·연령 값은 기사에 없음(MD도 적음) |
| 한국 부가통신사업 실태조사: 가장 많이 쓰는 SNS 1위 인스타 | MD 4-1, CSV 044-5 | 미확인 | newsis 2026-06-02 기사를 이번에 안 엶 | 나중에 대조 |
| 일본 총무성 R7: 여성 LINE 94.1 · YouTube 78.6 · Instagram 63.4 · X 44.7 · TikTok 41.7 · Facebook 27.3% | MD TL;DR 1 · 4-1, CSV 044-6~11 | 확인 | 보고서 표 5-1-1 (令和7年度) 여성 열: LINE 94.1, X 44.7, Facebook 27.3, Instagram 63.4, YouTube 78.6, TikTok 41.7 | 없음 |
| 남성 Instagram 46.2% · TikTok 31.8% (3C 비교용) | MD 6장 Customer | 확인 | 같은 표 남성 열: Instagram 46.2, TikTok 31.8 | 없음 |
| 일본 20대(남녀 합 218명) YouTube 96.3 · LINE 97.7 · Instagram 82.6 · X 73.4 · TikTok 61.5% | MD 4-1, CSV 044-12~16 | 확인 | 같은 표 20代(N=218): LINE 97.7, X 73.4, Instagram 82.6, YouTube 96.3, TikTok 61.5. 218 = 남 112 + 여 106 | 없음 |
| 조사 대상 13~79세 1,800명(여성 900), 2025-12-01~07 | MD 4-1 | 확인 | 보고서 조사개요: 13~79세 1,800명, 성별 각 900명, "令和７年１２月１日～１２月７日" | "방문 유치" 방식은 이번에 문구를 못 맞춤(미확인 칸에 포함) |
| 일본 "이용"의 정의 | MD 4-1 읽는 법 | 수정 | 보고서: PC·모바일에서 "보거나 쓰거나" 하나라도 한 사람을 이용자로 셈(보기만 해도 이용). 미국 Pew는 "ever use" | MD 읽는 법에 일본은 '보기 또는 쓰기', 미국은 '쓴 적 있음'이라고 적기. 같은 '쓴다'라도 완전히 같지 않음 |
| H2 "일본 여성 X 44.7%, 20대 73.4%는 미국 여성 14%보다 훨씬 높음 → 지지" | MD 2장 H2 | 수정 | 값은 맞음(일본 표, Pew 여성 X 14%). 다만 일본은 "보기 포함 이용", 미국은 "ever use", 대상 연령 범위도 다름(일본 13~79세, 미국 성인) | "지지"를 "방향은 같지만 정의가 달라 비교 약함"으로. 4-1 읽는 법의 경고와 H2 문장이 서로 어긋남 |
| LINE 국내 월간 이용자 1억 명 넘음 | MD 4-1, CSV 044-17 | 확인 | lycorp.co.jp 공지 제목: "LINE、国内月間利用者数が1億ユーザーを突破" | 정의(앱 1회 이상 실행 계정)·2025-12말 날짜는 이번에 문장 단위로 안 맞춤. 회사 주장 표시는 맞음 |
| 대만 '가장 많이 쓰는 SNS' Facebook 45.59 · Instagram 18.70 · Threads 4.06 · TikTok 3.72 · PTT 2.25 · X 1.06 · Dcard 0.24% | MD TL;DR 1 · 4-1, CSV 044-18~24 | 확인 | TWNIC 전문 표: 977명 45.59%, 401명 18.70%, 87명 4.06%, 80명 3.72%, 48명 2.25%, 23명 1.06%, 5명 0.24% (n=2,142) | 같은 보고서 요약본은 "FB 51.38% · IG 21.07%"로 적음(인터넷 이용자만 분모). MD의 45.59%는 전체 응답자 분모이니 분모를 적어 두기. 원문 본문 문장 하나(TikTok 2.25%)는 표와 엇갈림 → 표 값이 맞음(MD 자기 검수 기록과 같음) |
| 대만 숏폼 시청(3개월) 78.46%, 그중 하루 여러 번 49.98% | MD 4-1, CSV 044-25 | 수정 | TWNIC: 78.46% 맞음. "一天數次" 1,071명 = **전체 응답자 2,142명의 49.98%**. 숏폼 시청자 안에서는 63.71%(요약본: 63.71%) | "그중"을 "전체 응답자의 49.98%(시청자 중 63.7%)"로. 분모를 잘못 읽을 수 있음 |
| 대만 SNS 이용 여성 79.73% · 남성 73.82% · TikTok 이용 여성 23.91% · 남성 26.48%(차이 유의하지 않음) · 18~29세 37.98% | MD 4-1, CSV 044-26·27 | 확인 | TWNIC 전문: 남 73.82 < 여 79.73(χ² p=.001), 남 26.48 · 여 23.91(유의하지 않음), 18-29세 37.98% | 없음 |
| 미국 Pew 여성 YouTube 83 · Facebook 77 · Instagram 56 · TikTok 43 · Snapchat 30 · Reddit 23 · X 14%, 남성 값 | MD TL;DR 1 · 4-1 · 6, CSV 044-28~34 | 확인 | Pew Social Media Fact Sheet 성별 표 값 모두 일치. 남성 Instagram 45, TikTok 31도 맞음 | 없음 |
| 미국 18~29세 YouTube 95 · Instagram 79 · TikTok 65 · Snapchat 56 · X 31%, n 5,511, 2026-01-30~06-18, ±1.8%p | MD 4-1, CSV 044-35~39 | 확인 | 같은 페이지: "5,511 U.S. adults ... Jan. 30-June 18, 2026 ... plus or minus 1.8 percentage points", 18-29 값 일치 | 없음 |
| Pew 값 등급 B | CSV 044-28~39 | 수정 | Pew 자체 공개 통계 원문을 직접 읽음. 총무성·TWNIC(A)와 같은 종류인데 Pew만 B. 기준 §2: 공식 조사 원자료는 A | A·관측으로 맞추기. 아니면 A/B 판단 기준을 한 줄 |
| Lebesgue 메타 CPM 한국 5.80 · 일본 6.73 · 미국 16.08, 대만 없음 | MD TL;DR 2 · 4-2, CSV 044-40~42 | 확인 | lebesgue.io: "South Korea $5.80", "Japan $6.73", 최고 "$16.08 in the United States", 자사 이커머스 벤치마크. 대만은 표에 없음(Taiwan 검색 0건) | 없음 |
| AdAmigo 메타 CPM 일본 11.50(9.50~13.50) · 한국 10.20(8.50~12.00) · 대만 8.80(7.20~10.50) | MD 4-2, CSV 044-43~45 | 확인 | adamigo.ai 표: "Japan $11.50 ... $9.50–$13.50", "South Korea $10.20 ... $8.50–$12.00", "Taiwan $8.80 ... $7.20–$10.50" | 원자료·표본 없음이라 D 유지가 맞음 |
| Gupta 틱톡 CPM 6.21 · 클릭당 0.31 · 링크 CTR 2.01% (2025-06) | MD 4-2 · 5장, CSV 044-46~48 | 확인 | guptamedia.com: "June 2025 is $6.21 CPM ... $0.31 ... 2.01%" | 같은 페이지 월별 표에서 링크 CTR은 0.56%(2025-03)~2.01%(2025-06)로 크게 변함. 2.01%는 최고치라 "CTR 0.5~1.5% 가정"을 이 값으로 받쳤다고 읽히지 않게 "월별 범위 0.56~2.01%"를 적기. 시장 표기 없음(MD가 '미국 추정'이라 적음) |
| TikTok TopView CPM 대만 6.06 · 미국 10, 하루 최소 3,636 · 375,000달러 | MD 4-2, CSV 044-49·50 | 확인 | Gupta 페이지 표: "United States $10 ... $375,000", "Taiwan $6.06 ... $3636", 출처 "TikTok, 2024", H1 2024 | 표에 한국·일본은 없음. CSV 출처 ID가 S09(Gupta 인용)라 맞음 |
| AppsFlyer 게임 CPI 시뮬레이션 일본 iOS 3.24 / Android 2.76, 미국 4.23 / 2.50 | MD 4-2, CSV 044-51~54 | 확인 | appsflyer.com: "iOS Simulation Japan $3.24, Android $2.76, iOS Simulation US $4.23, Android $2.50", "100,000+ apps", 2026 Q3 | 없음 |
| RPG CPI 일본 3.52 / 7.21, 미국 7.93 / 8.95 | MD 4-2, CSV 044-55~58 | 확인 | 같은 페이지 값 일치. 원문도 "Japan Android more than double iOS" 서술 | 없음 |
| 한국·대만 게임 CPI는 공개 표에 없음 | MD TL;DR 2 · 9장 | 확인 | AppsFlyer 페이지에서 한국·대만 CPI 값을 못 찾음(한국은 광고비 비중만 있음) | 없음. CSV 044-59·60은 Puzzle 장르 값(미국 iOS 9.48, 일본 Android 2.40)이라 MD 표(시뮬레이션·RPG)에 안 나옴. 장르를 MD 한 줄에 적기 |
| DramaWave 설치 중 유료 광고 80% 넘음(2024-09~12) → 73% 넘음(2025-03) | MD TL;DR 3 · 4-3, CSV 044-61 | 확인 | Sensor Tower PDF: "over 80% ... more than 73% of total app installs" | "73% 넘음(more than)"을 73%로 적었으니 하한값임을 표시 |
| DramaWave 인앱 광고 노출 중 Unity 98% | MD 4-3, CSV 044-62 | 수정 | PDF: "Unity was the dominant platform for DramaWave's **user acquisition ads** ... 98% of all global ad impressions" — 설치를 얻으려고 산 광고 노출 중 Unity 비중 | "인앱 광고"가 아니라 "설치 획득용 광고 노출". 인앱 광고 수익 이야기로 읽히기 쉬움 |
| 미국 DramaWave 틱톡 광고 노출 지수 평균보다 200% 높음 | MD 4-3, CSV 044-63 | 확인 | PDF: "In the U.S. market, DramaWave's ad impressions on TikTok are 200% higher" | 비교 지표이고 절대량 아님(CSV에 적힘) |
| 숏드라마 광고주 1위 일본·한국 DramaBox (2025 Q1) | MD 4-3, CSV 044-65 | 확인 | PDF 표 일본·한국 열 1위 DramaBox. 표 머리글 'Advertiser'(순위만, 금액 없음) | 없음 |
| 미국 앱 인앱 매출 글로벌의 약 49%(2025 Q1) | MD 4-3 | 확인 | PDF "49% of the total revenue" | 없음 |
| 미국 상위 8개 앱 설치 중 유료 약 68%(2026), 2024 77%, 2025 67% | MD TL;DR 3 · 4-3, CSV 044-66 | 미확인 | ppc.land는 이번에도 열지 않음(Cloudflare 확인 화면이라고 MD가 적음, 우회 금지). Sensor Tower 2026 블로그 본문에는 68% 문장이 없음 | D 유지. 사람이 직접 확인: ppc.land 기사 |
| Sensor Tower 2026 흐름: 유료 획득 + 현지화 소재 + 웹·검색·영상 경로 혼합 | MD 4-3 | 확인 | st 2026 블로그: "growth is increasingly shaped by a combination of paid acquisition, localized creatives, market-specific content strategies, and broader discovery channels across web, search, and video platforms" | 없음 |
| DataEye 해외 숏드라마 소재 442.7만 세트(신규 83.4%), 여성향 77.05%, 정서·도시·역전 약 70%, 현지 제작 161.6만 vs 번역 150.6만 | MD TL;DR 3 · 4-3, CSV 044-67~69 | 확인 | 钛媒体 전재문: "在投素材投放量达442.7万组 ... 新增 83.4%", "女频素材占比达77.05%", "三大题材素材占比达70%", "本土剧素材161.6万组，译制剧素材150.6万组" | 숫자는 맞음 |
| "번역 소재가 현지 제작과 거의 같은 양 → 소재 하나 + 자막 현지화 전략이 업계 관행과 맞음" | MD 2장 H4 · 6장 Fit | 수정 | 원문 译制剧는 **더빙·번역판**(자막만이 아님). 같은 문단: 6월에는 현지 제작이 번역을 추월, Q2에 현지 제작 수요 증가, 현지 제작비 상승 | 숫자는 같은 양이 맞으나 "자막만" 전략의 근거로는 약함. 방향은 번역에서 현지 제작으로 이동하는 중이라고 읽힘. H4 "지지"를 "부분 지지(더빙 포함, 최근엔 현지 제작 증가)"로 |
| ReelShort × Moloco D7 ROAS 약 +60%p(약 6주) | MD 4-3, CSV 044-70 | 미확인 | moloco.com 페이지(Playwright로 렌더한 본문 포함)에는 "Dual ROAS expanded from 1.5% to 40% of UA spend, weekly budget 2.35×", "approximately six weeks"는 있으나 **+60%p 숫자는 글자로 없음**(그림 속일 수 있음). RES-034 대조에는 있다고 적혔음 | 값 위치(그림 번호)를 적거나, 글에 있는 값(1.5% → 40%, 2.35×)으로 바꾸기. 회사 주장 표시는 맞음 |
| TikTok: AIGC 라벨 또는 자막·워터마크·스티커로 표시하면 허용, 2026-11 갱신 | MD 4-4, CSV 044-71 | 확인 | ads.tiktok.com: "Last updated: November 2026", "Significantly edited media and AIGC content is allowed if ... Apply the AIGC label, or ... clear disclaimer, caption, watermark, or sticker" | "표시 안 하면 거절·제한", "실존 공인 얼굴·목소리 무단 사용 금지"는 이번에 문장 단위로 안 맞춤(미확인 칸) |
| Meta: 메타 도구 실사형 AI 인물은 '스폰서' 옆 라벨, 제3자 AI 도구도 업계 신호로 감지해 'AI info' 라벨, 2026-06-01 갱신 | MD 4-4, CSV 044-72 | 확인 | about.fb.com 2025-02-03 글, "Update on June 1, 2026": photorealistic human → label "next to the Sponsored label", 제3자 도구는 "industry-standard signals" 감지 후 "AI info" 라벨 | 없음 |
| Google·YouTube: 2026-07부터 AI 표시를 소재 안에 넣어도 됨(글자 겹침 금지의 예외), EU·인도·뉴욕 법 | MD 4-4, CSV 044-73 | 확인 | support.google.com "Updates to AI labeling requirements (July 2026)": 라벨은 "not ... in violation of ... prohibiting text overlays and watermarks", "European Union, India, and New York" | "선거 광고만 체크 필수"는 이번에 못 맞춤(미확인 칸) |
| 시험 예산 계산: 노출 · 링크 클릭 · 사전 등록(한국 메타 4.9만~8.6만 노출 등 5행) | MD 4-5, CSV 044-74~83 | 확인 | 다시 계산: 500÷5.80×1000 = 86,207, 500÷10.20 = 49,020, 클릭 0.5~1.5% = 245~1,293 등 MD·CSV 값이 5개 행 모두 일치 | 계산은 맞음. 전환 10%·CTR 0.5~1.5%는 가정(MD가 적음) |
| TL;DR "틱톡 CPM이 메타의 약 40%"(미국) | MD 7장 | 확인 | 6.21 ÷ 16.08 = 38.6%. 단 두 값은 서로 다른 출처·기간 | MD가 "같은 출처 비교가 아님"이라고 이미 적음. 같은 Gupta 페이지는 "홀리데이 시즌 틱톡이 메타보다 49~53% 저렴"이라 적어 방향은 맞음 |
| 한국·대만 CPI, 한국 원화 CPM, LINE VOOM, 대만 LINE 2,200만은 못 찾음 | MD 9장 | 확인 | AppsFlyer(한국·대만 CPI 없음) 확인. 나머지는 MD가 '못 엶'으로 적고 사람 확인 링크를 줌 | 없음 |
| 일본 SNS 광고 CPM 「500~1,200엔」 삭제 | MD 3장 | 미확인 | onamae 원문을 이번에 안 엶. 삭제 판단 자체는 보수적이라 해가 없음 | 없음 |
| 오가닉 숏드라마 계정: 밍아이코어 틱톡 18편 중 상위 2편에 조회 76.3% | MD 4-3 | 미확인 | RES-036 재사용(대조 전). 이번에 안 엶 | RES-036 대조를 따름 |
| CSV: 83행 · 고유 83 · 출처 18 · NA 156 · MD 값과 일치 | MD 3장, CSV | 확인 | 직접 세어 같음. 값 컬럼도 표 값과 대조해 불일치 없음 | 없음 |

## 해석 점검
- [사실] MD가 가장 조심스러운 곳은 **광고 단가는 공식값이 없고 벤더값뿐**이라는 점이며 원문 확인 결과 맞음. 같은 한국 메타 CPM이 5.80(이커머스 자사 고객)과 10.20("2026 전망", 원자료 없음)으로 갈라지는 것도 원문 그대로.
- [해석] 일본·미국·대만·한국 SNS 이용률은 **질문이 모두 다름**(일본: 보기 포함 이용, 미국: 써 본 적 있음, 대만: 가장 많이 쓰는 하나, 한국: 숏폼 이용자 안 복수 응답). MD가 4-1에서 경고했지만 TL;DR 1에서는 한 줄에 나란히 놓였고, H2는 일본 vs 미국을 직접 비교함. 시장 간 순위처럼 읽으면 안 됨.
- [해석] "대만은 메타 하나로 묶는다(adopt, 중)"는 '가장 많이 쓰는 하나' 분모에서 나온 결론. Facebook 45.59% 대 Instagram 18.70%는 확인되나, 보조 채널 이용률(예: X · Dcard)은 질문에 없음. MD가 이미 한계로 적음.
- [해석] 숏드라마 "광고로 큰다"는 DramaWave **한 앱**의 값(73%, 80%)과 광고비를 많이 쓰는 후발 앱의 사례. 업계 전체 값이 아님. 미국 상위 8개 앱 68%는 원문을 못 봐서 D.
- [해석] DataEye "번역 소재 ≈ 현지 제작"은 중국 업계 데이터(钛媒体)이며 더빙 포함. DEBUT식 "같은 영상 + 자막"과는 다른 작업. 결론 방향(소재를 여러 컷으로 쪼개 시험)은 영향 없음.
- [해석] 한국 오가닉 주 채널 = 쇼츠는 "숏폼 이용자 중 93.7%가 쇼츠를 본다"에서 나왔고 10~30대 여성 값이 없음. MD가 "성별 없음, 근거 중"으로 이미 적음. 상관(많이 봄)을 오가닉 효과(우리 영상이 노출됨)로 읽지 않기.
- [한계] 같은 원자료를 옮긴 기사 중복은 없음. Sensor Tower PDF와 블로그를 증거 하나로 셈(MD도 같음).
- [한계] 번역 점검: 일본어(총무성 · LINE야후) · 중국어(TWNIC · 钛媒体) · 한국어(Korea Herald) · 영어(Pew · AppsFlyer 등) 요약이 원문 뜻과 맞음. 단 총무성 PDF는 표를 pdftotext로 읽어 열 순서(남·여)를 내용상 맞춤.

## 결정에 주는 영향
- 7장 결정표 7개 중 **숫자가 바뀌는 것은 없음**. "한국 오가닉 = 쇼츠", "일본 X 반응 채널", "대만 메타 하나", "AI 표시를 영상 안에 처음부터"는 확인된 값과 맞음.
- 결정 문장에 닿는 수정은 둘: **H2 '지지'의 약화**(일본 X vs 미국 X는 정의가 달라 증거로 약함)와 **H4 '지지'의 약화**(번역 소재 ≈ 현지 제작은 더빙 포함이고 6월엔 현지 제작이 추월). 둘 다 결정을 뒤집지는 않고 근거 강도만 낮춤.
- 대만 숏폼 49.98% 문장은 분모만 고치면 됨(시청자 중 63.7%).
- 미확인 5건 중 결정에 닿는 것은 미국 68%(D 유지)와 Moloco +60%p(보조 사례)뿐. 위 수정 6건을 반영하면 '원문 대조 완료'로 올릴 수 있음.

# RES-031 확장: AI 크리에이터·AI 캐릭터 계정의 성장 정체 (관측 노트)

[당시 검증표](res-031-verification.md) · [RES-031 전체 관측 129행 · 연결 페이지 발췌 89행](../02-reference/observation-audit.csv)

조사일 2026-12-10(KST). 기준 문서: [res-031-failed-ip.md](res-031-failed-ip.md) (여성향 IP·버추얼 아이돌 본조사, 이 확장은 거기서 '시간 부족으로 안 함'으로 남긴 묶음). 원자료: [data/res-031-ext-ai-creator.csv](data/res-031-ext-ai-creator.csv) (76행, 사례 ID `R031X-X01~X17`, 대조군 `C01~C05`, 막힘 `M01~M06`).
이 문서는 **관측만** 적습니다. 결론·DEBUT 시사점은 쓰지 않았습니다.
근거 등급: A = 공개 페이지·공식 표시를 직접 읽음 · B = 언론·기관 기사 원문을 직접 읽음 · C = 제3자 집계·백과를 읽음(미러·집계는 C) · D = 검색 요약만 봄 · U = 확인 못 함.
표시: [사실] · [모름] · [한계]. 종료 구분은 본조사와 같음: EOS / 갱신 정지 / 정체 / 휴식 후 복귀 / 운영 중. 정체는 실패로 단정하지 않습니다.

## 1. 방법
- 대상: AI·CG로 만든 캐릭터·가상 인플루언서·AI 아티스트의 **공식·브랜드 계정**(개인 계정 제외). 한국·일본·중국·영어권·브라질, 2015~2026.
- 수집: WebSearch로 후보를 찾고, 열리는 기사·백과·집계 페이지는 WebFetch로 직접 읽음. TikTok·YouTube 공개 HTML은 curl로 한 번씩, 요청 사이 2초 간격.
- 재사용(재수집 안 함): 로지·한유아·Lil Miquela는 [RES-011](res-011-ai-idol-reception.md)·[RES-020](res-020-semi-real-insta-ip.md)·본조사에 이미 있어 **새로 찾은 수치만** 더함. MAVE·SUPERKIND·BABYQUEEN·이터니티·HOLOSTARS·PLAVE·몽땅거침없이순풍감자별·함반·STEELCUT은 다시 모으지 않음(find.py로 확인, RES-011·020·034에 있음).
- 건수: 사례 17(X01~X17; 이 중 로지·한유아는 기존 사례에 새 수치를 더한 것이라 완전 신규는 15) + 대조군 5(C01~C05; Lil Miquela·PLAVE/이터니티는 기존 사례 재사용) = 22개, 막힘 기록 6개, CSV 76행. 등급 분포 A 2 · B 29 · C 24 · D 10 · U 11.
- [한계] 팔로워 값 대부분이 제3자 집계(creatordb)입니다. 같은 사이트의 Instagram 값은 로그인 없이 열리지 않아 직접 대조하지 못했습니다.
- [한계] "최고값"은 대부분 **보도에 나온 시점의 값**이지 진짜 최고점이 아닙니다. 정체인지는 '최고→지금' 두 점으로만 보였고, 흐름은 못 봤습니다.

## 2. 사례 표
상태 열: 본조사의 종료 구분. 최고값·현재값의 괄호는 시점. 행 번호는 CSV `entity_id`.

| ID | 계정·플랫폼 | 시작 | 최고값(시점) | 현재값(관측일) | 마지막 게시 | 상태 | 공개된 이유 | 수익화 | 등급 | URL |
|---|---|---|---|---|---|---|---|---|---|---|
| X01 | Meta AI 캐릭터 계정(Liv·Carter 등), Instagram·Facebook, US | 2023-09 시험 공개 | 모름 | 계정 삭제 | 삭제 직전 모름 | EOS | Meta: 차단 기능 버그로 계정 제거(회사 설명) | 없음(실험) | B | https://www.nbcnews.com/tech/social-media/meta-ai-insta-shuts-character-instagram-fb-accounts-user-outcry-rcna186177 |
| X02 | りんな, LINE·X·YouTube, JP | 2015 | 모름 | 전 SNS 무기한 휴지(2025-10-29~) | 2025-10-29 | 휴식(복귀 여부 모름) | 캐릭터 본인 말: "주변이 변했다, 보호자와 상의, 끝 아님". 운영사 별도 발표 못 찾음 | 기사에 없음 | B | https://kai-you.net/article/93699 |
| X03 | 로지, Instagram, KR(RES-011 재사용) | 2021 | 모름 | 모름 | 모름 | 정체 후보 | 운영사 로커스엑스: 매물설 부인, 모델 계약 계속, 투자 유치 중 | 광고·모델 계약. 매출 2021 18억 · 2022 40억 · 2023 2021년 수준(회사 발표) | B | https://byline.network/2023/10/16-316 |
| X04 | 위니(크래프톤), Instagram 등, KR | 모름 | 모름 | 모름 | 모름 | 정체 후보(묶음 서술) | 익명 업계 관계자: 개발비를 많이 썼으나 관심이 멀어짐. 기사 해석: 식상함·소통 한계 | 스포츠·패션·엔터 협업 | B | https://v.daum.net/v/20241025204146861 |
| X05 | 리나(넷마블), Instagram 등, KR | 모름 | 모름 | "완전히 사라짐"(기사 서술, 2024-10) | 모름 | 정체(기사 서술) | 위와 같은 기사 | 연예기획사 전속, 매거진 커버 | B | https://v.daum.net/v/20241025204146861 |
| X06 | 한유아(스마일게이트), KR(본조사 재사용) | 모름 | 모름 | "관심에서 멀어짐"(2024-10) | 모름 | 정체 | 위와 같은 기사 | YG 계약, 음원·MV, 음료 광고 | B | https://v.daum.net/v/20241025204146861 |
| X07 | 김래아(LG), Instagram, KR | 2021 | 모름 | 모름(2025 이후 활동 보도 못 찾음) | 모름 | 모름 | 없음 | 2022 Mystic Story 음악 활동(검색 요약) | D | https://techradar.com/news/lgs-virtual-human-is-a-singer-now-welcome-to-the-mind-bending-world-of-reah-keem |
| X08 | 柳夜熙, 抖音, CN | 2021-10-31 | 400만 이상(2021-11-09, 영상 2개) | 모름 | 모름 | 모름 | 운영사 创壹: 보름에 1편, 2~3개월 뒤 협업 고려(2021 계획) | 계획만 | B(2021) / U(현재) | https://www.36kr.com/p/1477542738473475 |
| X09 | AYAYI, 小红书, CN | 2021-05 | 모름(초기 6.4만 D) | 약 12만(2024-03) | 모름. 2024 초 이후 게시 드묾(기사) | 정체(기사 서술) | 기사 평가(영향력 약화, AI 흔적). 운영사 직접 발언 없음 | 렌즈 협업(매출 약 100만 위안), 알리마마 전시, Dyson 광고, NFT | B | https://sspai.com/post/87195 |
| X10 | imma, Instagram, JP | 모름 | 35만 이상(2021-12, WIPO) | 376,099 (2026-12-01) | 약 2026-11-22 | 운영 중, 완만 정체 | 없음 | Lenovo·PUMA 협업, 자체 가상 패션 계획(2021) | B / C | https://www.wipo.int/web/wipo-magazine/articles/digital-influencers-herald-a-new-era-of-branding-42382 , https://creatordb.app/creatorstats/imma.gram/ |
| X11 | Noonoouri, Instagram, DE | 모름 | 40만 이상(2023-09, D) | 451,697 (2026-12-01) | 약 2026-11-11 | 운영 중, 365일 -1.5% | 없음 | Warner Music 음반 계약(2023-09) | C | https://creatordb.app/creatorstats/noonoouri/ |
| X12 | Shudu Gram, Instagram, UK | 2017-04 | 10만(2018, 위키 인용) | 234,941 (2026-12-01) | 약 2026-11 | 운영 중, 365일 -0.4% | 없음 | 모름 | C | https://creatordb.app/creatorstats/shudu.gram/ |
| X13 | FN Meka, TikTok·Instagram, US | 2019-04 | 약 1,000만(TikTok, 2021) | 활동 기록 2022년까지 | 2022년 | EOS | Capitol: "충분히 묻지 않고 계약". 반발은 고정관념 표현 | Capitol 계약, NFT | C | https://en.wikipedia.org/wiki/FN_Meka |
| X14 | 华智冰, Weibo, CN | 2021-06 | 약 1만(2021, D) | 모름 | 모름 | 모름 | 없음 | 없음 | D / U | https://globaltimes.cn/page/202106/1225392.shtml |
| X15 | Mia Zelu, Instagram, UK | 2025 | 15만 이상(2025-07-11, B) / 16.5~16.9만(D) | 모름 | 모름 | 운영 중(모름) | 제작자 익명, 성명 없음 | 모름 | B / U | https://www.ibtimes.co.uk/wimbledon-it-girl-mia-zelu-isnt-real-ai-influencer-fools-150k-fans-sports-star-fake-1738138 |
| X16 | Tilly Norwood, Instagram·YouTube, UK | 2025-05 | 5만(2025-10-03) | 모름 | 2026-09 영상(위키) | 운영 중 | (정체 아님) 업계 반발에도 제작사는 계속 확장 | 광고 출연(조롱 소재), 다큐 제작, 영화 발표 | C | https://en.wikipedia.org/wiki/Tilly_Norwood |
| X17 | The Velvet Sundown, Spotify | 2025 | 월 100만 이상(2025-07) | 모름 | 모름 | 모름 | 없음 | 모름 | C | https://en.wikipedia.org/wiki/The_Velvet_Sundown |

## 3. 대조군(계속 성장·유지)
| ID | 계정 | 값 | 비고 | 등급 | URL |
|---|---|---|---|---|---|
| C01 | Lu do Magalu(Magalu, BR) | 2022: Facebook 약 1,500만 · YouTube 260만+ · X 130만(합계 약 5,500만). Instagram 약 850만(2026, D) | 2003 제작. 플랫폼 합산이라 Instagram과 비교 불가. 2024 수입 250만 달러 이상은 D | B / D | https://forbes.com.br/forbes-tech/2022/05/por-que-a-lu-do-magalu-tornou-se-a-maior-influenciadora-virtual-do-mundo/ |
| C02 | Aitana López(The Clueless, ES) | 약 40.3만(creatordb 2026-12-01) · 39.1만(위키 2026-05-11) | 2023~24 보도 12.2~20만(D). Fanvue·브랜드 협업. 수입 수치는 에이전시 주장 | C / D | https://creatordb.app/creatorstats/fit_aitana/ |
| C03 | Lil Miquela(US) | TikTok 330만, 좋아요 4,890만, 영상 220개(2026-12-10, 인증 계정) | 2018-04 약 90만 → 상자 값 230만(날짜 없음). 신곡 소개문 확인. 위키: 2022~2026 싱글 공백 | A / C | https://www.tiktok.com/@lilmiquela |
| C04 | Xania Monet(US) | 2025-09 Hallwood Media 300만 달러 계약, 2026-01 앨범 | 청취자 수는 못 확인. 업계 비판도 있음 | C | https://en.wikipedia.org/wiki/Xania_Monet |
| C05 | PLAVE·이터니티 | RES-011에 있음(재수집 안 함) | 이터니티 2021~ 활동, PLAVE 초동 125만(미니 4집) | B | https://sbsstar.net/article/N1008527059/plave-caligo-pt-2-sells-125-million-first-week-sets-new-career-high |
- [사실] 이 대조군 5건 중 **'성장 중'을 같은 방식으로 잰 것은 없습니다**(플랫폼·시점이 서로 달라 비교 불가). 대조군이 누구보다 잘 큰다는 말은 이 표로 못 합니다.
- 재사용 포인터: 몽땅거침없이순풍감자별(인스타 4.5만, 릴스 최고 292만, 2026 기사, RES-020), STEELCUT·함반(RES-020)은 광고·유료 광고 연계 사례로 거기 있음.

## 4. 관측 요약 (해석 없음)
- [사실] 이름이 있는 공식 종료는 Meta AI 캐릭터(EOS, 계정 삭제)와 FN Meka(Capitol 해지, 9일)입니다. 둘 다 이유가 **이용자·업계 반발과 같은 시기**에 나왔고, 회사 설명은 각각 "차단 기능 버그", "충분히 묻지 않았다"였습니다(상관, 인과 아님).
- [사실] 정체·휴식은 **운영사 설명 없이** 기사 서술로만 나옵니다(로지 제외: 운영사가 매물설 부인). 한국 가상인간 3건(위니·리나·한유아)은 같은 2024-10 기사 한 건이 근거라 **독립 증거 1개**입니다.
- [사실] 값이 둘 이상 시점으로 이어진 계정은 imma(35만→37.6만), Shudu(10만→23.5만), Noonoouri(40만 이상→45만), AYAYI(6.4만→12만), Aitana(12~20만→39~40만)입니다. 이 중 **최근 365일 변화**가 있는 것은 imma -0.5%, Noonoouri -1.5%, Shudu -0.4%(모두 제3자 집계)뿐입니다. 즉 이 세 계정은 몇 년 전보다는 크지만 최근 1년은 완만히 줄거나 제자리입니다.
- [사실] 게시는 이어지고 있습니다(imma 약 9일 전, Noonoouri 약 20일 전, Shudu 약 1개월 전). '활동 중 + 팔로워 정체' 형태입니다.
- [사실] 수익화 시도가 공개된 계정은 AYAYI(렌즈 협업 매출 약 100만 위안, 회사·브랜드 발표 인용), 로지(매출 2021 18억 · 2022 40억 · 2023 하락, 회사 발표), Aitana(구독·브랜드, 월 수입은 에이전시 주장)입니다. 수익화 성과가 정체 후에도 이어졌는지 보이는 자료는 없습니다.
- [사실] 반발이 큰 계정도 계속 운영됩니다(Tilly Norwood: 노조·에이전시 비판 뒤에도 2026-09까지 영상, 위키 C).
- [모름] 柳夜熙·华智冰·김래아·Mia Zelu·Velvet Sundown의 **현재 값·마지막 게시일**은 확인 못 했습니다. Instagram·抖音는 로그인 필요, 중국어·일본어 후속 기사도 못 찾음.
- [모름] 정체 이유를 운영사가 직접 말한 사례는 위 22건 중 로지(매물설 부인)·りんな(캐릭터 말투)·Meta(버그)뿐이고, 모두 '왜 성장이 멈췄나'에 답하지 않습니다.

## 5. 막힌 곳과 직접 확인 방법
| ID | 막힌 곳 | 사정 | 직접 확인 |
|---|---|---|---|
| M01 | Instagram 공식 계정(예: https://www.instagram.com/lilmiquela/) | 로그인 없이 302 리다이렉트. 우회 안 함 | 로그인한 브라우저로 팔로워·최근 게시일 확인 |
| M02 | TikTok의 noonoouri·shudu.gram·imma.gram·fit_aitana | 열리지만 값이 0~45로 공식 계정이 아닌 동명 계정으로 보임. 사용 안 함 | 앱에서 인증 표시 확인 |
| M03 | YouTube 채널 구독자 수 | HTML에서 해당 채널 값을 확정해 읽지 못함(추천 채널 값과 섞임) | 채널 About 탭 |
| M04 | Magalu Instagram(creatordb) | 브랜드 계정(약 10만)이라 Lu 값 아님. 사용 안 함 | Lu 공식 계정 확인 |
| M05 | Neural Viz 등 AI 시리즈 채널 | 신뢰할 출처를 못 찾음 | YouTube 채널 About·최근 영상 날짜 |
| M06 | 柳夜熙 抖音·Meta 삭제 계정 | 抖音는 앱·로그인 필요라 안 열음. Meta 계정은 삭제됨 | 抖音 앱에서 계정 확인 |
| 기타 | WebFetch 403: Axios(Meta 기사), Axios(Lu do Magalu 2026-06-15 기사) | 봇 차단. 우회 안 함 | 링크 직접 열기 https://www.axios.com/2025/01/03/meta-liv-social-media-ai-profiles , https://www.axios.com/2026/06/15/lu-do-magalu-virtual-influencer-brazil |

## 6. 한계
- 목표는 사례 약 20건이었고 22건(대조군 포함)을 채웠으나, **신뢰도 B 이상이 사례당 1~2개 수치**뿐이고 시계열이 있는 계정이 거의 없습니다.
- 제3자 집계(creatordb)·백과는 갱신일·산식이 불투명합니다. 위키 Aitana 문서에는 출처·홍보 어조 경고가 붙어 있습니다.
- 한국 가상인간 3건은 같은 기사 하나에 의존합니다. 일본 사례는 りんな 1건, 중국 사례는 2021년 값이 대부분입니다.
- 시기별 최고값은 보도 시점의 값이라 진짜 최고점과 다를 수 있습니다. 상관은 인과가 아닙니다.
- AI 숏드라마 계정(순풍감자별 등)은 RES-020에 있어 다시 모으지 않았고, Neural Viz 같은 영어권 AI 시리즈는 출처를 못 찾아 뺐습니다.

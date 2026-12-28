# RES-059 인물 DB 검증: 이중 코딩 + 원문 대조

[RES-059 관측 412행 중 재열람 텍스트가 있는 행 329개](../02-reference/observation-audit.csv)

당시 표본 128건 중 확인 117건, 수정 8건, 삭제 0건, 미확인 3건.

- 날짜: 2026-12-10. 대상: 인물 114명(CHR). 이중 코딩은 카드 값을 보지 않고 근거 칸만 보고 따로 매김.
- 원문 대조는 A·B 등급 사실 칸에서 작품마다 20%를 뽑음(시드 59, 해석 칸 archetype·narrative_function·arc_type·cast_tier·layer_gap 제외).
- 공개 페이지만 읽음. 로그인·결제 없음. 막힌 곳은 우회하지 않음.

## 1. 작품별 대조 집계

| 작품 | 대상 | 확인 | 수정 | 삭제 | 미확인 |
|---|---|---|---|---|---|
| demot | 2 | 1 | 0 | 0 | 1 |
| junik | 11 | 11 | 0 | 0 | 0 |
| buried | 7 | 6 | 0 | 0 | 1 |
| jackjeanne | 34 | 28 | 6 | 0 | 0 |
| pd101s2 | 26 | 25 | 0 | 0 | 1 |
| iland | 25 | 23 | 2 | 0 | 0 |
| boysplanet | 23 | 23 | 0 | 0 | 0 |
| 합계 | 128 | 117 | 8 | 0 | 3 |

- [사실] 삭제 0건. 실제 인물 칸 전체(pd101s2·iland·boysplanet)를 훑었을 때 나이 · 성격 판단 · 외모 평가 · 사생활 · 소문 문구는 카드 값에 없었음.
- [사실] 재사용 행(R058·R052)은 DB 값 일치만 봄. 원문 대조는 해당 RES 몫.

## 2. 이중 코딩 일치율 (n=114)

방법: 카드의 archetype · narrative_function · arc_type · cast_tier 값을 가리고, 근거 칸(소속 · 노출 · 순위 · 결과 · 방송 이미지 · 욕망 · 두려움 · 모순 · 말투 · 갈등 · 대표 사건 · 이후 · 관계)만 보고 taxonomy `chr_*` 값으로 매김. κ는 손으로 계산(Cohen).

| 칸 | 일치 | κ | 비고 |
|---|---|---|---|
| cast_tier | 66.7% | 0.52 | 카드 서브 ↔ 내 단역 15건, 핵심 ↔ 주요 9건 |
| arc_type | 90.4% | 0.85 | 둘 다 모름이 많음(카드 67 · 내 61). 둘 다 값이 있는 47쌍 중 42쌍(89%) 일치 |
| archetype (주 유형) | 61.4% | 0.54 | 둘 다 값이 있는 67쌍은 71.6% |
| archetype (겹침 있음) | 69.3% | - | 값 있는 67쌍은 85.1%. 모름끼리는 일치로 셈 |
| narrative_function (주 기능) | 68.4% | 0.61 | 값 있는 70쌍은 74.3% |
| narrative_function (겹침 있음) | 74.6% | - | 값 있는 70쌍은 84.3% |

작품별 (주 유형 · 주 기능은 첫 값 기준)

| 작품 | n | cast_tier | arc_type | archetype 주 | function 주 |
|---|---|---|---|---|---|
| demot | 17 | 64.7% | 94.1% | 88.2% (κ0.81) | 100% |
| junik | 10 | 90.0% | 70.0% (κ0.00) | 80.0% | 70.0% |
| buried | 10 | 70.0% | 100% | 40.0% | 50.0% |
| jackjeanne | 32 | 40.6% (κ0.16) | 93.8% (κ0.48) | 62.5% (κ0.52) | 53.1% (κ0.42) |
| pd101s2 | 15 | 80.0% | 100% | 73.3% | 86.7% |
| iland | 15 | 66.7% | 86.7% | 46.7% | 66.7% |
| boysplanet | 15 | 93.3% | 80.0% | 33.3% (κ0.18) | 60.0% (κ0.32) |
| 가상 인물 | 69 | 58.0% (κ0.42) | 91.3% (κ0.38) | 68.1% (κ0.60) | 66.7% (κ0.53) |
| 실제 인물 | 45 | 80.0% (κ0.68) | 88.9% | 51.1% (κ0.40) | 71.1% (κ0.52) |

[해석] 사실 칸에서 읽는 cast_tier · arc_type는 쓸 만하게 맞음. archetype 주 유형은 보통 수준, 값이 있는 쌍에서는 겹침 85%로 같은 방향. 가상 인물 arc_type은 모름이 많아 일치율이 높게 보이는 효과가 있음(κ 0.38).
[해석] 불일치는 두 갈래. (1) 카드는 서브, 나는 단역(jackjeanne 학교 직원·학생), (2) boysplanet 카드가 모름인 archetype을 내가 에이스로 매김. 코딩 기준 문서에 에이스·서브의 선을 더 적을 필요가 있음.

## 3. 불일치 목록 (87줄: 카드 값 ↔ 내 값)

형식: CHR 이름 (작품): 칸 카드=… 대조=…. 내 값은 근거 칸만 보고 매긴 것. 카드는 고치지 않음.

- CHR-0005 선아현 (demot): arch 카드=['아티스트형'] 대조=['언더독']
- CHR-0008 청려(신재현) (demot): arc 카드=모름 대조=하락; arch 카드=['귀환자', '미스터리형'] 대조=['미스터리형', '귀환자']
- CHR-0012 비한(최태준) (demot): tier 카드=서브 대조=단역
- CHR-0013 회운 (demot): tier 카드=서브 대조=단역
- CHR-0014 최원길 (demot): tier 카드=서브 대조=단역
- CHR-0015 적태성 (demot): tier 카드=서브 대조=단역
- CHR-0016 권희승 (demot): tier 카드=서브 대조=단역
- CHR-0017 영린 (demot): tier 카드=서브 대조=단역
- CHR-0100 김준익 (junik): arc 카드=모름 대조=하락; arch 카드=['에이스', '언더독'] 대조=['센터형', '아티스트형']
- CHR-0102 매튜 (junik): func 카드=['조력자'] 대조=['모름']
- CHR-0103 고승범 (junik): tier 카드=주요 대조=서브
- CHR-0104 박현규 (junik): arch 카드=['센터형'] 대조=['미스터리형', '귀환자']
- CHR-0106 이재휘 (junik): arc 카드=모름 대조=정체
- CHR-0107 해준(소희) (junik): arc 카드=모름 대조=하락
- CHR-0108 시아 (junik): func 카드=['모름'] 대조=['관찰자']
- CHR-0109 소속사 실장(이름 모름) (junik): func 카드=['모름'] 대조=['장애물']
- CHR-0200 이규혁 (buried): tier 카드=주요 대조=핵심; arch 카드=['센터형', '미스터리형'] 대조=['에이스']; func 카드=['조력자', '비밀 보유자'] 대조=['거울']
- CHR-0201 민주영 (buried): func 카드=['경쟁자', '비밀 보유자'] 대조=['모름']
- CHR-0202 오인하 (buried): tier 카드=주요 대조=서브; arch 카드=['냉소형', '미스터리형'] 대조=['모름']; func 카드=['경쟁자', '비밀 보유자'] 대조=['모름']
- CHR-0203 한도윤 (buried): arch 카드=['논란형', '아티스트형'] 대조=['미스터리형', '논란형']
- CHR-0204 서혜성 (buried): arch 카드=['막내형', '논란형'] 대조=['논란형']
- CHR-0205 장세일 (buried): arch 카드=['분위기 메이커형'] 대조=['모름']
- CHR-0206 신승연 (buried): arch 카드=['리더형'] 대조=['모름']; func 카드=['모름'] 대조=['비밀 보유자']
- CHR-0207 정체 불명 인물(위키 「??」) (buried): tier 카드=모름 대조=단역
- CHR-0209 이규혁의 아버지 (buried): func 카드=['거울'] 대조=['모름']
- CHR-0300 立花 希佐 (Kisa Tachibana) (jackjeanne): arc 카드=모름 대조=상승
- CHR-0301 高科 更文 (Sakafumi Takashina) (jackjeanne): tier 카드=핵심 대조=주요
- CHR-0302 睦実 介 (jackjeanne): tier 카드=핵심 대조=주요
- CHR-0303 根地 黒門 (jackjeanne): tier 카드=핵심 대조=주요; arch 카드=['리더형', '아티스트형'] 대조=['아티스트형']; func 카드=['멘토'] 대조=['모름']
- CHR-0304 白田 美ツ騎 (jackjeanne): tier 카드=핵심 대조=주요; func 카드=['조력자'] 대조=['모름']
- CHR-0305 織巻 寿々 (jackjeanne): tier 카드=핵심 대조=주요; func 카드=['조력자'] 대조=['경쟁자']
- CHR-0306 世長 創司郎 (jackjeanne): tier 카드=핵심 대조=주요; arch 카드=['언더독'] 대조=['모름']; func 카드=['비밀 보유자', '조력자'] 대조=['조력자', '비밀 보유자']
- CHR-0307 鳳 京士 (jackjeanne): tier 카드=주요 대조=서브
- CHR-0308 海堂 岳信 (jackjeanne): tier 카드=주요 대조=서브; arch 카드=['리더형', '에이스'] 대조=['에이스', '리더형']; func 카드=['경쟁자'] 대조=['멘토']
- CHR-0309 菅知 聖治 (jackjeanne): arch 카드=['에이스'] 대조=['모름']; func 카드=['경쟁자'] 대조=['모름']
- CHR-0310 加斎 中 (jackjeanne): func 카드=['관찰자'] 대조=['모름']
- CHR-0311 長山 登一 (jackjeanne): arch 카드=['막내형'] 대조=['모름']
- CHR-0313 忍成 司 (jackjeanne): tier 카드=주요 대조=서브; arch 카드=['리더형', '에이스'] 대조=['에이스', '리더형']; func 카드=['경쟁자'] 대조=['모름']
- CHR-0314 御法川 基絃 (jackjeanne): func 카드=['경쟁자'] 대조=['모름']
- CHR-0315 忍成 稀 (jackjeanne): arch 카드=['막내형'] 대조=['모름']
- CHR-0316 宇城 由樹 (jackjeanne): tier 카드=서브 대조=단역; arch 카드=['분위기 메이커형'] 대조=['모름']
- CHR-0317 鳥牧 英太 (jackjeanne): tier 카드=서브 대조=단역; arch 카드=['미스터리형'] 대조=['모름']
- CHR-0318 一ノ前 衣音 (jackjeanne): tier 카드=서브 대조=단역; arch 카드=['아티스트형'] 대조=['모름']
- CHR-0319 田中右 宙為 (jackjeanne): tier 카드=주요 대조=서브; func 카드=['경쟁자'] 대조=['모름']
- CHR-0320 紙屋 写 (jackjeanne): arch 카드=['아티스트형'] 대조=['모름']
- CHR-0323 長山 山門 (jackjeanne): tier 카드=서브 대조=단역; func 카드=['멘토'] 대조=['모름']
- CHR-0324 丹頂 ミドリ (jackjeanne): tier 카드=서브 대조=단역; func 카드=['멘토'] 대조=['모름']
- CHR-0325 箍子 数弥 (jackjeanne): tier 카드=서브 대조=단역; func 카드=['멘토'] 대조=['조력자']
- CHR-0327 茜 あお (jackjeanne): tier 카드=서브 대조=단역
- CHR-0328 茂成 秀吾 (jackjeanne): tier 카드=서브 대조=단역; func 카드=['멘토'] 대조=['모름']
- CHR-0329 安西 アキカ (jackjeanne): tier 카드=서브 대조=단역; func 카드=['조력자'] 대조=['모름']
- CHR-0330 オナカ (jackjeanne): arch 카드=['모름'] 대조=['미스터리형']
- CHR-0331 立花 継希 (jackjeanne): arc 카드=모름 대조=하락
- CHR-0404 옹성우 (pd101s2): arch 카드=['분위기 메이커형'] 대조=['에이스']
- CHR-0406 라이관린 (pd101s2): tier 카드=핵심 대조=주요
- CHR-0407 윤지성 (pd101s2): func 카드=['조력자'] 대조=['경쟁자']
- CHR-0411 김종현 (pd101s2): func 카드=['경쟁자', '희생'] 대조=['희생']
- CHR-0412 정세운 (pd101s2): arch 카드=['아티스트형'] 대조=['모름']
- CHR-0413 김사무엘 (pd101s2): tier 카드=주요 대조=서브; arch 카드=['귀환자', '에이스'] 대조=['에이스']
- CHR-0414 장문복 (pd101s2): tier 카드=주요 대조=서브; arch 카드=['귀환자'] 대조=['모름']
- CHR-0500 양정원(Jungwon) (iland): tier 카드=핵심 대조=주요; func 카드=['주인공'] 대조=['경쟁자']
- CHR-0501 제이(Jay) (iland): arch 카드=['리더형', '귀환자'] 대조=['귀환자', '리더형']
- CHR-0502 제이크(Jake) (iland): tier 카드=주요 대조=서브
- CHR-0504 이희승(Heeseung) (iland): tier 카드=핵심 대조=주요
- CHR-0505 박성훈(Sunghoon) (iland): tier 카드=주요 대조=서브; arch 카드=['에이스'] 대조=['모름']
- CHR-0506 김선우(Sunoo) (iland): arc 카드=전환 대조=추락 후 회복; arch 카드=['센터형', '언더독'] 대조=['귀환자', '논란형']; func 카드=['주인공', '경쟁자'] 대조=['경쟁자']
- CHR-0507 케이(K) (iland): func 카드=['조력자', '희생'] 대조=['희생']
- CHR-0508 다니엘(Daniel) (iland): tier 카드=주요 대조=서브; func 카드=['경쟁자', '희생'] 대조=['희생']
- CHR-0509 타키(Taki) (iland): arch 카드=['언더독', '귀환자'] 대조=['에이스']
- CHR-0510 한빈(Hanbin) (iland): arc 카드=전환 대조=하락; func 카드=['경쟁자'] 대조=['희생']
- CHR-0511 이건우(Geonu) (iland): arch 카드=['귀환자'] 대조=['모름']
- CHR-0512 김윤원(Kim Yoon-won) (iland): arch 카드=['언더독'] 대조=['모름']
- CHR-0513 김태용(Kim Tae-yong) (iland): arch 카드=['언더독'] 대조=['모름']
- CHR-0514 최세온(Choi Se-on) (iland): arch 카드=['센터형'] 대조=['에이스']
- CHR-0601 성한빈 (boysplanet): func 카드=['주인공', '경쟁자'] 대조=['경쟁자']
- CHR-0602 석매튜 (boysplanet): arc 카드=상승 대조=추락 후 회복; func 카드=['주인공', '경쟁자'] 대조=['경쟁자']
- CHR-0603 리키 (boysplanet): arch 카드=['에이스'] 대조=['언더독']
- CHR-0604 박건욱 (boysplanet): arch 카드=['모름'] 대조=['언더독']
- CHR-0605 김태래 (boysplanet): arc 카드=상승 대조=정체; arch 카드=['모름'] 대조=['에이스']
- CHR-0606 김규빈 (boysplanet): arch 카드=['모름'] 대조=['에이스']
- CHR-0607 김지웅 (boysplanet): arch 카드=['모름'] 대조=['에이스']; func 카드=['조력자'] 대조=['경쟁자']
- CHR-0608 한유진 (boysplanet): arch 카드=['모름'] 대조=['에이스']
- CHR-0609 이회택 (boysplanet): arch 카드=['에이스'] 대조=['센터형', '에이스']; func 카드=['경쟁자'] 대조=['희생']
- CHR-0610 케이타 (boysplanet): arc 카드=전환 대조=하락; arch 카드=['모름'] 대조=['에이스']
- CHR-0611 이다을 (boysplanet): arch 카드=['모름'] 대조=['에이스']
- CHR-0613 나캠든 (boysplanet): tier 카드=서브 대조=주요; func 카드=['희생'] 대조=['경쟁자']
- CHR-0614 제이 (boysplanet): arch 카드=['에이스'] 대조=['언더독']; func 카드=['희생'] 대조=['경쟁자']

## 4. 원문 대조표 (128건)

판정: 확인 · 수정 · 삭제 · 미확인. 위치 = 카드 칸이 쓰는 근거 행 id.

| # | 항목 | 위치(CSV id) | 판정 | 원문에서 본 것 | 고칠 것 |
|---|---|---|---|---|---|
| S000 | demot CHR-0001 박문대(류건우) / desire = 1년 안에 데뷔해 살아남기 | R059-DEMOT-041, R059-DEMOT-042 | 확인 | pedia.watcha.com, tapas.io 원문과 값이 같음 | 없음 |
| S001 | demot CHR-0001 박문대(류건우) / exposure = 주인공. 웹소설 644화 완결, 웹툰 연재 중 | R059-DEMOT-016, R059-DEMOT-033, R059-DEMOT-042 | 미확인 | 웹소설 644화는 RES-007 DB 값. 이 조사에서 다시 보지 않음 | RES-007 대조 때 확인 |
| S002 | junik CHR-0100 김준익 / signature_event = 21화 독백: 팬의 세세한 피드백을 받으며 부응해야 한다고 다짐 | R059-junik-027 | 확인 | kmas.or.kr 원문과 값이 같음 | 없음 |
| S003 | junik CHR-0100 김준익 / private_self = SNS 중독 수준으로 팬 계정을 추적하고 반응에 맞춰 움직임. 소심하고 … | R059-junik-020, R059-junik-024, R059-junik-007, R059-junik-018 | 확인 | ch.yes24.com, kmas.or.kr, postype.com 원문과 값이 같음 | 없음 |
| S004 | junik CHR-0107 해준(소희) / exposure = 네이버·봄툰 소개문에 이름이 직접 올라 있고, 비평에서 또 다른 주인공 | R059-junik-031, R059-junik-032, R059-junik-021 | 확인 | series.naver.com, bomtoon.com, ch.yes24.com 원문과 값이 같음 | 없음 |
| S005 | junik CHR-0103 고승범 / group = 트루퍼즈(TRUPERZ) 7인조 보이그룹, 프라임엔터 산하 레이블 케이원 | R059-junik-001, R059-junik-002 | 확인 | postype.com 원문과 값이 같음 | 없음 |
| S006 | junik CHR-0100 김준익 / exposure = 작품 제목 인물. 채널예스·만화규장각이 두 주인공 중 하나로 소개. 캐릭… | R059-junik-019, R059-junik-025, R059-junik-016 | 확인 | ch.yes24.com, kmas.or.kr, postype.com 원문과 값이 같음 | 없음 |
| S007 | junik CHR-0100 김준익 / fear = 팬이 원하는 기준이 흐려지는 것, 팬 반응이 줄어드는 것 | R059-junik-026 | 확인 | kmas.or.kr 원문과 값이 같음 | 없음 |
| S008 | junik CHR-0101 최바다 / private_self = 혼내기만 하면 가버리고, 혼내면서도 따뜻하게 품어 주는 사람을 원함. 무… | R059-junik-034 | 확인 | postype.com 원문과 값이 같음 | 없음 |
| S009 | junik CHR-0107 해준(소희) / fandom_image = 팬덤 안의 '네임드'(영향력 있는 계정) | R059-junik-021, R059-junik-026 | 확인 | ch.yes24.com, kmas.or.kr 원문과 값이 같음 | 없음 |
| S010 | junik CHR-0107 해준(소희) / speech = 지친 날 최애에게 반말로 푸념하는 말을 읊조림(기사 인용 요지) | R059-junik-022 | 확인 | ch.yes24.com 원문과 값이 같음 | 없음 |
| S011 | junik CHR-0107 해준(소희) / broadcast_image = 팔로워 많은 유명 계정과 영상 편집·아카이브 계정을 동시에 돌리는 열성 … | R059-junik-021 | 확인 | ch.yes24.com 원문과 값이 같음 | 없음 |
| S012 | junik CHR-0106 이재휘 / fandom_image = 바다가 챙기는 존재로 팬에게 보임(캐릭터톡 팬 설정) | R059-junik-013 | 확인 | postype.com 원문과 값이 같음 | 없음 |
| S013 | buried CHR-0203 한도윤 / exposure = 주인공 시점으로 전편이 진행. 중간 투표 4위로 소개 뒤쪽 | R052-A008, R059-BUR-004, R052-A022 | 확인 | ko.wikipedia.org 원문과 값이 같음; 재사용 행 R052-A008·R052-A022과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S014 | buried CHR-0201 민주영 / broadcast_image = 탈주자: 걸그룹 출신 보컬리스트. 온라인에서는 아픈 척으로 동정을 산다는… | R059-BUR-002, R059-BUR-020, R052-A006 | 확인 | ko.wikipedia.org, rpgfan.com 원문과 값이 같음; 재사용 행 R052-A006과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S015 | buried CHR-0205 장세일 / signature_event = 붕괴 뒤 한도윤을 함께 구함 | R059-BUR-010 | 미확인 | Noisy Pixel 403으로 못 읽음. Nook는 "붕괴 때 구한 사람" 서술만 있고 FD 부분은 없음 | FD 부분은 직접 확인 필요(막힌 곳 참고) |
| S016 | buried CHR-0200 이규혁 / private_self = 슬픔과 버림받음의 사연이 있고, 이성적이며 한도윤이 의견을 나누는 상대(… | R059-BUR-011, R059-BUR-021 | 확인 | nookgaming.com, rpgfan.com 원문과 값이 같음 | 없음 |
| S017 | buried CHR-0200 이규혁 / signature_event = 붕괴 순간 한도윤에게 구조됨(첫 사건). 이후 「금수저」 이미지와 실제 … | R059-BUR-010, R059-BUR-021 | 확인 | Nook 서술(1위 참가자는 붕괴 때 구조된 사람)과 같음. BUR-010 FD 부분은 이 칸에 안 쓰임 | 없음 |
| S018 | buried CHR-0205 장세일 / desire = 출연자들을 돕는 것 | R059-BUR-016 | 확인 | nookgaming.com 원문과 값이 같음 | 없음 |
| S019 | buried CHR-0201 민주영 / conflict_trigger = 여진 때 공황 반응이 보임 | R059-BUR-012 | 확인 | nookgaming.com 원문과 값이 같음 | 없음 |
| S020 | jackjeanne CHR-0307 鳳 京士 / broadcast_image = Kisa·織巻를 눈엣가시로 보는 야심가 | R058A-079, R058A-077 | 확인 | 재사용 행 R058A-079·R058A-077과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S021 | jackjeanne CHR-0302 睦実 介 / position = 잭 에이스(남성역 주연 격) | R058A-024 | 확인 | 재사용 행 R058A-024과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S022 | jackjeanne CHR-0329 安西 アキカ / broadcast_image = 茂成 秀吾의 조수 | R058A-299 | 확인 | 재사용 행 R058A-299과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S023 | jackjeanne CHR-0318 一ノ前 衣音 / desire = 굵게 울리는 노래 추구 | R058A-188 | 확인 | 재사용 행 R058A-188과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S024 | jackjeanne CHR-0300 立花 希佐 (Kisa Tachibana) / agency_expectation = 교장 中座의 입학 조건: 성별 숨김 + 최종공연 주연 | R058B-019, R058B-010 | 확인 | 재사용 행 R058B-019·R058B-010과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S025 | jackjeanne CHR-0304 白田 美ツ騎 / exposure = 공략 6인 중 하나. 레슨 가창과 연결 | R058A-046, R058A-339, R058A-341 | 확인 | 재사용 행 R058A-046·R058A-339·R058A-341과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S026 | jackjeanne CHR-0312 ダンテ 軍平 / exposure = 공략 대상 표기 없음. 소개문 나열 순서상 Onyx 구간이나 반 명시 없… | R058A-126, R058A-339, R058A-341 | 확인 | 재사용 행 R058A-126·R058A-339·R058A-341과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S027 | jackjeanne CHR-0330 オナカ / exposure = 족제비. 주인공 앞에 반복해서 나타남 | R058A-306, R058A-339, R058A-341 | 수정 | 카드 값은 재사용 행과 같음. 근거 id가 카드 ev에서 빠져 있었음 | ev에 R058A-304·310 추가 |
| S028 | jackjeanne CHR-0328 茂成 秀吾 / exposure = 숙장 '모나'. 신인공연 뒤 주말 활동 Mona Star School이 … | R058A-286, R058A-339, R058A-341 | 수정 | 카드 값은 재사용 행과 같음. 근거 id가 카드 ev에서 빠져 있었음 | ev에 R058A-284, R058B-045 추가 |
| S029 | jackjeanne CHR-0300 立花 希佐 (Kisa Tachibana) / position = 잭·잔느 양쪽 가능. 신인공연 아르잔느, 여름공연 잭 | R058A-004 | 확인 | 재사용 행 R058A-004과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S030 | jackjeanne CHR-0320 紙屋 写 / desire = 田中右 옆에 서기 위해 입학 | R058A-208 | 확인 | 재사용 행 R058A-208과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S031 | jackjeanne CHR-0315 忍成 稀 / broadcast_image = 높은 가창력과 여성 같은 외모 | R058A-157, R058A-159 | 확인 | 재사용 행 R058A-157·R058A-159과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S032 | jackjeanne CHR-0328 茂成 秀吾 / position = 숙장 '모나' | R058A-284 | 확인 | 재사용 행 R058A-284과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S033 | jackjeanne CHR-0324 丹頂 ミドリ / group = Rhodonite 담임 | R058A-242, R058A-243 | 확인 | 재사용 행 R058A-242·R058A-243과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S034 | jackjeanne CHR-0329 安西 アキカ / exposure = 접수 담당 | R058A-296, R058A-339, R058A-341 | 수정 | 카드 값은 재사용 행과 같음. 근거 id가 카드 ev에서 빠져 있었음 | ev에 R058A-294 추가 |
| S035 | jackjeanne CHR-0305 織巻 寿々 / exposure = 공략 6인 중 하나. 원래 핵심 6인에 없다가 들어옴(R058A-365) | R058A-056, R058A-339, R058A-341 | 수정 | 카드 값은 재사용 행과 같음. 근거 id가 카드 ev에서 빠져 있었음 | ev에 R058A-059·365 추가 |
| S036 | jackjeanne CHR-0326 中座 秋吏 / position = 교장. 18대 玉阪比女彦 襲名 | R058A-264 | 확인 | 재사용 행 R058A-264과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S037 | jackjeanne CHR-0313 忍成 司 / habit = 동생 忍成 稀 | R058A-140 | 수정 | habit 칸에 가족 관계("동생 忍成 稀")가 들어 있음. 습관이 아님 | habit=모름·U로 고침(관계는 relations에 있음) |
| S038 | jackjeanne CHR-0305 織巻 寿々 / conflict_trigger = 鳳이 눈엣가시로 봄 | R058A-060 | 확인 | 재사용 행 R058A-060과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S039 | jackjeanne CHR-0323 長山 山門 / broadcast_image = 컨템퍼러리 댄스계의 저명인 | R058A-239 | 확인 | 재사용 행 R058A-239과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S040 | jackjeanne CHR-0303 根地 黒門 / position = Quartz 조장. 잭·잔느 양쪽 소화 + 각본 집필·연출 | R058A-034 | 확인 | 재사용 행 R058A-034과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S041 | jackjeanne CHR-0302 睦実 介 / signature_event = 작가가 가장 먼저 만든 인물이고 작품 방향을 정해 줌(제작 증언, 작중 … | R058A-364, R058A-369 | 확인 | 재사용 행 R058A-364·R058A-369과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S042 | jackjeanne CHR-0315 忍成 稀 / position = 잔느 | R058A-154 | 확인 | 재사용 행 R058A-154과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S043 | jackjeanne CHR-0300 立花 希佐 (Kisa Tachibana) / signature_event = 신인공연에서 아르잔느, 여름공연에서 잭을 맡음 | R058A-004 | 확인 | 재사용 행 R058A-004과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S044 | jackjeanne CHR-0313 忍成 司 / group = Rhodonite · 학년 모름 | R058A-132, R058A-133 | 확인 | 재사용 행 R058A-132·R058A-133과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S045 | jackjeanne CHR-0312 ダンテ 軍平 / broadcast_image = 아름다운 것을 좋아하고 주인공에게 다가옴. 중동계 아버지와 일본인 어머니 | R058A-129, R058A-127 | 확인 | 재사용 행 R058A-129·R058A-127과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S046 | jackjeanne CHR-0302 睦実 介 / broadcast_image = 高科의 '그릇'으로 서는 지원형 에이스 | R058A-029 | 확인 | 재사용 행 R058A-029과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S047 | jackjeanne CHR-0301 高科 更文 (Sakafumi Takashina) / group = Quartz · 3학년 | R058A-012, R058A-013 | 확인 | 재사용 행 R058A-012·R058A-013과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S048 | jackjeanne CHR-0306 世長 創司郎 / position = 잔느 배역(잭 지망으로 입학했으나 잔느로 호명됨) | R058A-064 | 확인 | 재사용 행 R058A-064과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S049 | jackjeanne CHR-0330 オナカ / position = 족제비. 산에서 멀리 떨어진 곳에도 주인공 앞에 나타남 | R058A-304 | 확인 | 재사용 행 R058A-304과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S050 | jackjeanne CHR-0325 箍子 数弥 / exposure = 교직원. 이론 강사. 玉阪座 전 배우 | R058A-256, R058A-339, R058A-341 | 수정 | 카드 값은 재사용 행과 같음. 근거 id가 카드 ev에서 빠져 있었음 | ev에 R058A-254 추가 |
| S051 | jackjeanne CHR-0308 海堂 岳信 / skills = {'보컬': '모름', '댄스': '모름', '랩': '모름', '비주얼… | R058A-084, R058A-089 | 확인 | 조장·이끄는 에이스 서술에서 나온 값. 원문이 능력 평가를 직접 쓴 것은 아님 | 해석 경계. 칸은 그대로 두고 표시만 |
| S052 | jackjeanne CHR-0327 茜 あお / position = 주인공의 중학 시절 친구 | R058A-274 | 확인 | 재사용 행 R058A-274과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S053 | jackjeanne CHR-0324 丹頂 ミドリ / broadcast_image = 학생 애칭이 특징인 담임 | R058A-249 | 확인 | 재사용 행 R058A-249과 DB 값이 같음(원문은 해당 RES에서 대조) | 없음 |
| S054 | pd101s2 CHR-0406 라이관린 / start_rank = 1화 10위 | R059-pd101s2-025 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S055 | pd101s2 CHR-0402 이대휘 / skills = {'보컬': '모름', '댄스': '모름', '랩': '모름', '비주얼… | R059-pd101s2-010 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S056 | pd101s2 CHR-0413 김사무엘 / skills = {'보컬': '모름', '댄스': '모름', '랩': '모름', '비주얼… | R059-pd101s2-054 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S057 | pd101s2 CHR-0400 강다니엘 / skills = {'보컬': '모름', '댄스': '모름', '랩': '모름', '비주얼… | R059-pd101s2-002 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S058 | pd101s2 CHR-0401 박지훈 / signature_event = 5화 비주얼 투표 1위(클립 제목 「박지훈 vs 배진영」), 11화 2위… | R059-pd101s2-075, R059-pd101s2-096, R059-pd101s2-061 | 확인 | en.wikipedia.org, youtube.com, mobile.busan.com 원문과 값이 같음 | 없음 |
| S059 | pd101s2 CHR-0412 정세운 / exposure = 순위 발표 8회 등장(위키 표). 방송 분량 시간은 미측정 | R059-pd101s2-049 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S060 | pd101s2 CHR-0404 옹성우 / exposure = 순위 발표 8회 등장(위키 표). 방송 분량 시간은 미측정 | R059-pd101s2-017 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S061 | pd101s2 CHR-0410 하성운 / exposure = 순위 발표 8회 등장(위키 표). 방송 분량 시간은 미측정 | R059-pd101s2-041 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S062 | pd101s2 CHR-0414 장문복 / start_rank = 1화 2위 | R059-pd101s2-057 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S063 | pd101s2 CHR-0409 배진영 / conflict_trigger = 5화 비주얼 센터 투표에서 박지훈과 맞붙음(클립 제목) | R059-pd101s2-096 | 확인 | youtube.com 원문과 값이 같음 | 없음 |
| S064 | pd101s2 CHR-0408 황민현 / after = NU'EST 복귀(2019-04, 위키) | R059-pd101s2-094 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S065 | pd101s2 CHR-0400 강다니엘 / exposure = 순위 발표 8회 등장(위키 표). 방송 분량 시간은 미측정 | R059-pd101s2-001 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S066 | pd101s2 CHR-0411 김종현 / signature_event = 8화 2차 탈락 발표 1위, 11화 14위(704,148표) 결승 탈락 | R059-pd101s2-077, R059-pd101s2-048 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S067 | pd101s2 CHR-0406 라이관린 / signature_event = 10화 20위 생존, 11화 7위(905,875표) | R059-pd101s2-079, R059-pd101s2-066 | 확인 | en.wikipedia.org, mobile.busan.com 원문과 값이 같음 | 없음 |
| S068 | pd101s2 CHR-0405 박우진 / start_rank = 1화 72위 | R059-pd101s2-021 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S069 | pd101s2 CHR-0413 김사무엘 / exposure = 순위 발표 8회 등장(위키 표). 방송 분량 시간은 미측정 | R059-pd101s2-053 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S070 | pd101s2 CHR-0411 김종현 / start_rank = 1화 15위 | R059-pd101s2-045 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S071 | pd101s2 CHR-0407 윤지성 / final_result = 데뷔 | R059-pd101s2-029, R059-pd101s2-067 | 확인 | en.wikipedia.org, mobile.busan.com 원문과 값이 같음 | 없음 |
| S072 | pd101s2 CHR-0414 장문복 / group = ONO Entertainment | R059-pd101s2-059 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S073 | pd101s2 CHR-0410 하성운 / signature_event = 10화 3위 급등, 11화 「Super Hot」 팀 센터, 11위(790… | R059-pd101s2-079, R059-pd101s2-091, R059-pd101s2-070 | 확인 | en.wikipedia.org, mobile.busan.com 원문과 값이 같음 | 없음 |
| S074 | pd101s2 CHR-0402 이대휘 / exposure = 순위 발표 8회 등장(위키 표). 방송 분량 시간은 미측정 | R059-pd101s2-009 | 미확인 | 3화 센터 이대휘와 첫 선택권은 위키와 같음. "2위 이우진"은 위키 표에서 못 찾음 | 2위 이우진 부분은 직접 확인 필요. CSV limitations에 적음 |
| S075 | pd101s2 CHR-0410 하성운 / position = 「Super Hot」 팀 센터(방송 지정) | R059-pd101s2-091 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S076 | pd101s2 CHR-0408 황민현 / skills = {'보컬': '모름', '댄스': '모름', '랩': '모름', '비주얼… | R059-pd101s2-034 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S077 | pd101s2 CHR-0404 옹성우 / signature_event = 11화 5위(984,756표) | R059-pd101s2-064 | 확인 | mobile.busan.com 원문과 값이 같음 | 없음 |
| S078 | pd101s2 CHR-0409 배진영 / final_result = 데뷔 | R059-pd101s2-037, R059-pd101s2-069 | 확인 | en.wikipedia.org, mobile.busan.com 원문과 값이 같음 | 없음 |
| S079 | pd101s2 CHR-0402 이대휘 / position = 「나야나」 센터(방송 지정) | R059-pd101s2-074 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S080 | iland CHR-0503 니키(Ni-Ki) / position = 주제곡 미션 센터(1파트) | R059-ILAND-046 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S081 | iland CHR-0501 제이(Jay) / group = I-LAND 참가자(아이랜드↔그라운드 이동 규칙) | R059-ILAND-001 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S082 | iland CHR-0514 최세온(Choi Se-on) / group = I-LAND 참가자(아이랜드↔그라운드 이동 규칙) | R059-ILAND-001 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S083 | iland CHR-0509 타키(Taki) / final_result = 2차 탈락 | R059-ILAND-086 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S084 | iland CHR-0514 최세온(Choi Se-on) / position = 주제곡 미션 5파트 | R059-ILAND-100 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S085 | iland CHR-0506 김선우(Sunoo) / fandom_image = 글로벌 투표 연속 1위로 보도됨(파트2 초중반) | R059-ILAND-068 | 확인 | xportsnews.com 원문과 값이 같음 | 없음 |
| S086 | iland CHR-0500 양정원(Jungwon) / skills = {'보컬': '모름', '댄스': '상', '랩': '모름', '비주얼'… | R059-ILAND-029 | 확인 | osen.co.kr 원문과 값이 같음 | 없음 |
| S087 | iland CHR-0501 제이(Jay) / signature_event = 3화 그라운드 이동 → 4화 충원 복귀 | R059-ILAND-032, R059-ILAND-034 | 확인 | en.wikipedia.org, osen.co.kr 원문과 값이 같음 | 없음 |
| S088 | iland CHR-0512 김윤원(Kim Yoon-won) / final_result = 중도 하차 | R059-ILAND-097 | 수정 | 위키 서술이 서로 다름: 리드 "발목 부상 악화", 표 주석 "다리 부상", 각주 "예기치 못한 사정". 건강 사유는 사생활 | 카드 값은 사유 없음이라 그대로. CSV 097 값에서 부상 사유를 뺌 |
| S089 | iland CHR-0504 이희승(Heeseung) / position = 주제곡 리더·1파트를 니키에게 양보, 팀워크 테스트 리더·센터 | R059-ILAND-052, R059-ILAND-053 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S090 | iland CHR-0510 한빈(Hanbin) / final_result = 2차 탈락 | R059-ILAND-090 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S091 | iland CHR-0514 최세온(Choi Se-on) / exposure = 입장 100% 득표, 주제곡 파트, 7화 탈락 | R059-ILAND-023, R059-ILAND-100, R059-ILAND-101 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S092 | iland CHR-0509 타키(Taki) / after = &TEAM 데뷔(2022-12-07) | R059-ILAND-087 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S093 | iland CHR-0508 다니엘(Daniel) / signature_event = 6화 글로벌 투표 2위 복귀 | R059-ILAND-079 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S094 | iland CHR-0500 양정원(Jungwon) / exposure = 글로벌 투표 1위, 4화 방출 위기 장면, 정국 언급 등 보도 다수 | R059-ILAND-024, R059-ILAND-025, R059-ILAND-027, R059-ILAND-030 | 확인 | osen.co.kr, xportsnews.com 원문과 값이 같음 | 없음 |
| S095 | iland CHR-0512 김윤원(Kim Yoon-won) / exposure = 방출 투표 첫 호명, 5화 하차 | R059-ILAND-096, R059-ILAND-097 | 수정 | 위와 같음 | CSV 097 값에서 부상 사유를 뺌. events-iland E-iland-031 유형 "부상·컨디션"을 "기타"로(분류에 하차 없음) |
| S096 | iland CHR-0506 김선우(Sunoo) / after = ENHYPEN 데뷔(2020-11-30) | R059-ILAND-070 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S097 | iland CHR-0505 박성훈(Sunghoon) / final_result = 데뷔 | R059-ILAND-061 | 확인 | xportsnews.com 원문과 값이 같음 | 없음 |
| S098 | iland CHR-0512 김윤원(Kim Yoon-won) / conflict_trigger = 방출 투표 11표(4화) | R059-ILAND-096 | 확인 | osen.co.kr 원문과 값이 같음 | 없음 |
| S099 | iland CHR-0511 이건우(Geonu) / signature_event = 8화 11위로 탈락(12위 타키는 유닛 면제) | R059-ILAND-094 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S100 | iland CHR-0507 케이(K) / final_result = 결승 탈락 | R059-ILAND-076 | 확인 | xportsnews.com 원문과 값이 같음 | 없음 |
| S101 | iland CHR-0513 김태용(Kim Tae-yong) / conflict_trigger = 방출 투표 10표(4화) | R059-ILAND-098 | 확인 | osen.co.kr 원문과 값이 같음 | 없음 |
| S102 | iland CHR-0511 이건우(Geonu) / exposure = 총대 유닛 보컬, 파이널12 이동, BTS 테스트 탈락 | R059-ILAND-092, R059-ILAND-093, R059-ILAND-094 | 확인 | osen.co.kr, en.wikipedia.org 원문과 값이 같음 | 없음 |
| S103 | iland CHR-0502 제이크(Jake) / exposure = 이동·복귀·혜택 서술, 최종 3위 | R059-ILAND-039, R059-ILAND-040, R059-ILAND-043 | 확인 | en.wikipedia.org, osen.co.kr, xportsnews.com 원문과 값이 같음 | 없음 |
| S104 | iland CHR-0510 한빈(Hanbin) / conflict_trigger = 입장 테스트 득표 7/22 | R059-ILAND-019 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S105 | boysplanet CHR-0603 리키 / exposure = 발표 순위 전 구간 포함(12→4위), 그룹 배틀 Back Door G팀… | R059-boysplanet-029, R059-boysplanet-018 | 확인 | en.wikipedia.org, edaily.co.kr 원문과 값이 같음 | 없음 |
| S106 | boysplanet CHR-0601 성한빈 / exposure = Ep1~Ep11 1위 유지, K그룹 센터·전체 킬링파트(Ep3), 공식 … | R059-boysplanet-025, R059-boysplanet-004, R059-boysplanet-016, R059-boysplanet-017 | 확인 | en.wikipedia.org, youtube.com, starnewskorea.com 원문과 값이 같음 | 없음 |
| S107 | boysplanet CHR-0610 케이타 / broadcast_image = 3차 발표 6위까지 올랐다가 결승에서 12위로 내려와 데뷔권(9위) 밖 | R059-boysplanet-043 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S108 | boysplanet CHR-0607 김지웅 / position = 그룹 배틀 Back Door K팀 서브랩3 | R059-boysplanet-066 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S109 | boysplanet CHR-0600 장하오 / position = 그룹 배틀 Kill This Love G팀 메인보컬. 시그널송 G그룹 센… | R059-boysplanet-064, R059-boysplanet-004, R059-boysplanet-019 | 확인 | en.wikipedia.org, osen.co.kr 원문과 값이 같음 | 없음 |
| S110 | boysplanet CHR-0601 성한빈 / signature_event = 발표 1~3차 모두 1위 → 결승 2위. 공식 클립 제목 "성한빈 vs … | R059-boysplanet-025, R059-boysplanet-016 | 확인 | en.wikipedia.org, youtube.com 원문과 값이 같음 | 없음 |
| S111 | boysplanet CHR-0614 제이 / group = FM Entertainment · G그룹 · 미국 팀 표기(위키 표) | R059-boysplanet-052 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S112 | boysplanet CHR-0604 박건욱 / start_rank = Ep1 실시간 15위(2023-02-02 21시 기준) | R059-boysplanet-031 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S113 | boysplanet CHR-0611 이다을 / signature_event = Ep1 상위 4위 → Ep6 실시간 46위 → 2차 발표 탈락(47위) | R059-boysplanet-045 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S114 | boysplanet CHR-0614 제이 / position = 듀얼 포지션 Home 팀 메인보컬·서브댄서4, 그룹 배틀 Love Me … | R059-boysplanet-058, R059-boysplanet-007 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S115 | boysplanet CHR-0611 이다을 / position = 듀얼 포지션 Love 101 팀 서브보컬1·서브랩1. 그룹 배틀 Dang… | R059-boysplanet-062 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S116 | boysplanet CHR-0610 케이타 / exposure = 1차~2차 발표 8위, 3차 발표 6위, 결승에서 12위로 탈락(데뷔권 … | R059-boysplanet-043 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S117 | boysplanet CHR-0600 장하오 / exposure = G그룹 센터 지정(Ep3), 듀얼 포지션·아티스트 배틀 팀 내 1위로 추… | R059-boysplanet-004, R059-boysplanet-006, R059-boysplanet-007, R059-boysplanet-012 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S118 | boysplanet CHR-0607 김지웅 / conflict_trigger = Say My Name 팀 파트 배분(파트 교체 제안) | R059-boysplanet-017 | 확인 | starnewskorea.com 원문과 값이 같음 | 없음 |
| S119 | boysplanet CHR-0605 김태래 / signature_event = Ep1 상위 9위, 그룹 배틀 Back Door K팀 승리 | R059-boysplanet-033, R059-boysplanet-005 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S120 | boysplanet CHR-0613 나캠든 / exposure = Ep1 82위 → 결승 17위(큰 상승), 그룹 배틀 Back Door … | R059-boysplanet-049, R059-boysplanet-018, R059-boysplanet-002 | 확인 | en.wikipedia.org, edaily.co.kr 원문과 값이 같음 | 없음 |
| S121 | boysplanet CHR-0608 한유진 / final_result = 데뷔 | R059-boysplanet-039, R059-boysplanet-010 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S122 | boysplanet CHR-0613 나캠든 / signature_event = Ep3 그룹 배틀 장면이 방송 뒤 온라인 반응으로 논란이라고 보도(이데일… | R059-boysplanet-018 | 확인 | 이데일리 2023-02-17 기사가 논란 보도를 전함. 기사 제목은 "따돌림 논란". 제작진 입장 없음 | 칸은 그대로. 실제 인물 논란 칸이라 결론 바꿀 만한 수정 목록에 올림 |
| S123 | boysplanet CHR-0602 석매튜 / position = 듀얼 포지션 Love Killa 팀 메인보컬·서브댄서2. Say My N… | R059-boysplanet-054, R059-boysplanet-017 | 확인 | en.wikipedia.org, starnewskorea.com 원문과 값이 같음 | 없음 |
| S124 | boysplanet CHR-0612 금준현 / exposure = Ep1·Ep2 31위, 1차 발표 14위, Ep6 깡 무대 기사, 2차 … | R059-boysplanet-047, R059-boysplanet-019, R059-boysplanet-015 | 확인 | en.wikipedia.org, osen.co.kr 원문과 값이 같음 | 없음 |
| S125 | boysplanet CHR-0609 이회택 / start_rank = Ep1 실시간 6위(2023-02-02 21시 기준) | R059-boysplanet-041 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S126 | boysplanet CHR-0605 김태래 / exposure = Back Door K팀(그룹 배틀 우승·엠카 무대), 1차 발표 9위 경… | R059-boysplanet-005, R059-boysplanet-014, R059-boysplanet-033 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |
| S127 | boysplanet CHR-0611 이다을 / group = 143 Entertainment · K그룹 · K그룹 | R059-boysplanet-046 | 확인 | en.wikipedia.org 원문과 값이 같음 | 없음 |

## 5. 막힌 곳

| URL | 막힌 모습 | 영향 | 직접 확인하는 법 |
|---|---|---|---|
| https://noisypixel.net/buried-stars-review-ps4-switch/ | 403 | R059-BUR-010(장세일 FD 구조) 미확인 | 브라우저로 열어 붕괴 장면 문단에서 "FD"가 한도윤을 구했다는 문장이 있는지 봄 |
| https://www.youtube.com/watch?v=48qIw7tnB90 (및 IpBedkQlsRo) | 429(캡차). 우회하지 않음 | 클립 제목만 공개 oEmbed 제목 주소로 확인. 영상 내용은 안 봄 | 브라우저로 열어 제목이 카드 값과 같은지 봄 |

## 6. 고친 것

- jackjeanne CHR-0313 `habit`: "동생 忍成 稀"(가족 관계)를 모름·U로 바꿈. 노트에 "원문 대조 수정(칸 오류)".
- jackjeanne 근거 id 보충(exposure): CHR-0330 R058A-304·310 / CHR-0328 R058A-284·R058B-045 / CHR-0305 R058A-059·365 / CHR-0325 R058A-254 / CHR-0329 R058A-294.
- iland R059-ILAND-097(김윤원 하차): 값을 "5화에 하차(이유는 위키 서술이 서로 달라 적지 않음)"로. events-iland E-iland-031 유형을 "기타"로(분류에 하차 없음).
- CSV `limitations`: 뽑힌 칸이 쓰는 res-059 행 122개에 "원문 대조 확인/수정/미확인 2026-12-10"을 덧붙임. 삭제한 행은 없음.

## 7. 결론을 바꿀 만한 수정

- [사실] 값이 달라져 결론이 바뀌는 수정은 없음. 순위 · 득표 · 팀 편성 · 출처 표 값은 모두 원문과 같았음.
- [사실] 미확인 3건: BUR-010 FD 구조(막힘) · pd101s2-074 "2위 이우진" · 웹소설 644화(RES-007 값). 이 셋은 단독 근거로 쓰지 않을 것.
- [해석] boysplanet 나캠든(CHR-0613) 그룹 배틀 "논란" 보도(이데일리): 실제 인물 논란 칸. 카드는 "시비 판단 안 함"으로 썼으나, 삭제 기준(소문 · 논란)에 걸릴 수 있음. 결정 필요. 같은 기사 행 BOYS-018에는 팀원 7명 이름이 있음(카드엔 없음).
- [해석] iland 김윤원 하차 사유(건강)는 사생활이라 뺌. 하차 사실만 남음.
- [사실] skills 칸: 7개 능력이 모두 모름인데 등급이 B인 카드가 많음(노트에 종합 등급이라고 적힘). 오류는 아니나 B로 읽으면 오해 소지.
- [해석] jackjeanne CHR-0308 리더십=상(S051)은 "조장·이끄는 에이스" 서술에서 나온 해석. iland 리더십=상 한 건도 해석 혼합이라고 노트에 적힘.

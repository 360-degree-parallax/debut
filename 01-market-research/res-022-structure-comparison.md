# RES-022 육성×연애×군상극 — 육성만 / 선택 연애 / 공략 중심 / 군상극 비교

주간 일정 선택은 104주, 주마다 발생할 수 있는 사건은 전체 88개다. 진행 기간과 사건 종류를 분리해 비교한다. [PLAYORA 공식 소개](https://playora.lol/idol/) · [추가 대조표](../02-reference/source-followup.md)

[월간아이돌과 Idol Manager](../02-reference/source-review.md)는 각각 계약 종료와 회사 운영을 기준으로 비교한다. 설치 구간은 게임 구조의 효과를 보여 주지 않는다.

[당시 검증표](res-022-verification.md) · [RES-022 관측 173행 · 근거 위치와 대조 범위](../02-reference/observation-audit.csv)

## ① 머리
- RES 번호: RES-022 · 주제: 육성×연애×군상극 구조 비교 · 작성: Claude · 기준일: 2026-12-10(KST)
- 상태: **탐색**(원문 대조 전, 코딩 1인 자기 검수)
- 원자료: [data/res-022-structure-comparison.csv](data/res-022-structure-comparison.csv) (176행, 작품 39개). 원본 HTML·JSON은 세션 작업 폴더(저장소에 안 올림).
- 재사용 기준 커밋: `9a4d44c`(HEAD). 재사용 문서: market-landscape · idol-webnovels(RES-001~010), RES-016 · 018 · 019 · 024 · 025 · 031 · 032 · 042.
- 접속 지역: Google Play·App Store는 **미국판 영문 화면**(`gl=US`, `country=us`), 프론티아는 RES-042의 글로벌판 값. 앙상블스타즈만 한국판 스토어. 지역을 바꾸지 않음.
- 표시: [사실] FACT · [해석] INSIGHT · [가설] HYPOTHESIS · [제안] IDEA · [한계] LIMITATION.

## ② TL;DR
- [수집 기록] **공개 신호가 큰 작품은 (c) 공략 중심과 (d) 군상극에 몰려 있습니다.** Mystic Messenger(c) 설치 500만+·평가 44.7만, Obey Me!(c+d) 500만+·18.9만, 아이나나(d+a) 누적 700만 DL(회사 주장 보도), 데못죽(d) 7.2억 조회. (a) 육성만은 월간아이돌(설치 100만+·평가 9.5만) 하나가 크고, 웹·인디 육성 시뮬은 신호가 거의 없습니다(CENTER 평가 1개). 플랫폼·지표가 다 달라 **순위 비교가 아니라 '어느 칸에 큰 사례가 있나'만** 읽습니다.
- [수집 기록] **리뷰가 말하는 것이 구조마다 다릅니다**(App Store 미국 최근 리뷰 1,007건 · 앱 11개, 낱말 코딩). (a) 육성만은 이야기 언급 1/300 · 연애 7/300, 대신 경영·시스템 56/300 · 버그 47/300 · 돈 55/300. (c) 공략 중심은 이야기 61/250 · 캐릭터 73/250 · 연애 67/250 · 돈 62/250. (d) 군상극은 이야기 66/200 · 캐릭터 67/200, 연애 8/200, 반복 노동 5/200.
- [수집 기록] **아이돌 주제에서 (b) '육성 + 선택 연애'는 드뭅니다.** 찾은 6개 중 4개가 2025~2026년 신작·데모·팬게임이고, 성과가 확인된 건 인접 장르 「ときメモ GS4」(능력치 육성 + 연애, 19만 본, 회사 발표 보도) 하나입니다. 빈칸이라 기회일 수도, 안 팔려서 빈 것일 수도 있습니다(모름).
- [제안] DEBUT 조합 후보: **(d) 그룹 군상극을 뼈대 + (a) 데뷔 목표·가벼운 경영을 판 + 최애 1명과의 관계를 AI 채팅으로 깊게(연애는 열어 두되 공략 루트로 만들지 않음).** (c) 다수 루트·보이스 공략형은 reject 후보(1인 제작비·종료 사례). 확정 아님.
- [한계] 가장 큰 불확실성: **여성 이용자만의 반응을 따로 볼 수 없습니다.** 스토어 지표에 성별이 없고, 큰 (d) 사례(앙스타·트위스테·아이나나)는 학생·미성년 캐스트라 연애 비교에서 빠져야 합니다. 구조가 성과를 만들었는지(인과)도 모릅니다(IP·회사 규모·출시 시점 교란).

## ③ 질문 · 가설 · 반박 증거 · 포함/제외
**결정과의 연결**: 아이데이션(제품 골격 DEC-017 안에서 비주얼노벨·타이쿤·AI 채팅을 어떻게 섞을지)의 입력. 확정 결정은 만들지 않습니다.

| ID | 가설(조사 전) | 반박 증거로 정한 것 | 결과 |
|---|---|---|---|
| H1 | 여성향 시장에서 연애가 핵심인 구조(c)가 가장 큰 신호를 낸다 | (d)·(a)에서 (c)만큼 큰 사례가 여럿 나오면 반박 | **부분 반박.** (c)도 크지만 (d)에도 같은 급(아이나나·데못죽·트위스테)이 있음 |
| H2 | 육성만(a)은 여성향 리뷰에서 관계·서사 반응이 약하다 | (a) 리뷰에 이야기·캐릭터 언급이 (c)·(d)와 비슷하면 반박 | **지지.** 이야기 0~1%, 캐릭터 8% |
| H3 | 공략 중심(c)은 1인 제작에서 비용이 콘텐츠 수와 같이 커진다 | 루트·보이스가 많은데 오래 살아남은 1인·소규모 사례가 있으면 반박 | **지지 방향**(RES-031 Mr Love 글로벌·束縛彼氏 종료, Ikemen Revolution 영문판 갱신 정지 추정). 소규모 생존 반례는 못 찾음(=없다는 뜻 아님) |
| H4 | 군상극(d)은 연애 없이도 관계 애착을 만든다 | (d) 리뷰에 캐릭터·관계 반응이 (c)보다 확실히 낮으면 반박 | **지지.** 캐릭터 언급 34%로 (c) 29%와 비슷, 연애 언급은 4% |

- 관련 RES: 001~010(월간아이돌·Idol Manager·앙스타·데못죽·더 루키), 016(유월), 018(LADS), 019(포니), 024(프롤로그 목표 우선), 025(CENTER·PLAYORA 설명), 031(종료작), 032(결제 동기: 관계·서사·소유, 성취 약함 19/500), 035(+검증: 미성년 분리), 037(세션), 042(아이돌물은 여성 목록에만).
- 포함: 아이돌·엔터 주제 작품 + 인접 여성향(오토메·채팅 연애·학원 군상·연애 리얼리티). 게임·인터랙티브 스토리·웹소설.
- 제외: 남성향 아이돌(아이마스 본가·신데마스 등. 단 RES-031에 있던 SideM 파생은 여성향 취급 그대로), 리듬게임만 있는 실존 아이돌 앱(SUPERSTAR 시리즈 — 구조가 '수집'이라 4유형에 안 맞음), 성인 게임, 걸그룹 육성이면서 남성 대상으로 보이는 신작(Newbla 등).

## ④ 방법 · 표본
| 항목 | 값 |
|---|---|
| 목표 n | 24~40(상한) |
| 실제 n | 작품 39개 · CSV 176행 |
| 고유 n | 39(작품 단위, 시리즈 앱은 한 작품으로) |
| 재사용 n | 작품 16개는 기존 RES 값만 씀(17행). 출처 커밋 `9a4d44c` |
| 신규 n | 작품 23개 신규 수집(159행: 스토어 지표 38행, 리뷰 집계 121행) |
| 리뷰 표본 | App Store 미국 최근 리뷰 RSS, 앱 11개 × 최대 2쪽 = 1,007건(Mystic Messenger 50, Idols of Starlight 57, 나머지 100). 기간은 앱마다 다름(CSV `limitations`) |

**유형 코딩(주 유형 기준, 섞이면 다중 라벨)**
- (a) 육성·경영만: 능력치·일정·회사 운영이 중심, 연애 없음.
- (b) 육성 + 선택 연애: 육성이 중심이고 연애는 고를 수 있음(안 골라도 끝까지 감).
- (c) 공략 중심: 특정 상대와의 연애 루트가 중심. 육성·경영은 껍데기면 `c+a`.
- (d) 군상극: 여러 인물 사이 관계·그룹 서사가 중심. 플레이어 1:1 연애가 핵심이 아님.

| 주 유형 | n | 작품 |
|---|---|---|
| (a) | 10 | 월간아이돌, 월간엔터, K-POP Idol Producer, Idol Manager(a+d), PLAYORA, CENTER, Kpop Idol Life Simulator, K-pop Idol Stories, KPOP Idol Factory(a+d), 망나니 PD |
| (b) | 6 | Four Weeks to Stardom, GS4(b+d), if: K-pop Idol Producer, 더 루키(b+d), CH ENT.(b+d), Isekai Trainee |
| (c) | 13 | Idols of Starlight(c+a), Mystic Messenger, Tears of Themis, Ikemen Revolution, Ikemen Villains, Mr Love(c+a), LADS, 유월, 키스 앤 텔, My School Bully…, 束縛彼氏, Obey Me!(c+d), Solo in Hell(c+d) |
| (d) | 9 | 앙스타(d+a), 아이나나(d+a), SideM GS(d+a), BTS WORLD(d+a), 트위스테, Tokyo Debunker, 데못죽, 우주대스타, 초심돌 |

- 다중 라벨까지 세면: a 17 · b 6 · c 13 · d 16(합 52 > 39).
- 리뷰 코딩: 낱말 규칙(이야기·캐릭터·연애·반복 노동·돈·버그·경영·콘텐츠 부족·보이스/그림). 무작위 45건을 눈으로 읽어 규칙을 확인한 **자기 검수**이며 이중 코딩이 아닙니다. 일치율은 재지 않았습니다.
- 수집: curl로 공개 페이지·공개 API(iTunes 검색, App Store 리뷰 RSS, Steam appdetails)만, 요청 사이 2초. 로그인·결제 없음. 프론티아 내부 API 안 부름(RES-042 값 재사용).
- 접근 실패: Steam 리뷰 요약 주소는 첫 화면으로 돌아가 못 읽음 → appdetails의 「추천 수」만 씀. Steam 상점 페이지의 연령 확인은 넘기지 않음. 유형 판정이 소개문뿐인 작품은 '추정'으로 둠.
- 수집 중단 이유: 상한(40)에 가까움. (b) 칸은 더 찾아도 신작·데모라 신호가 없을 가능성이 커서 멈춤.

## ⑤ 관측
### 5-1. 유형별 대표 신호 (단위가 달라 서로 비교 금지)
| 유형 | 큰 신호 사례 | 작은·미확인 사례 | 등급 |
|---|---|---|---|
| (a) | 월간아이돌 설치 100만+ · 평가 95,475 / K-POP Idol Producer 50만+ · 8,966 / 월간엔터 10만+ · 25,738 / Idol Manager Steam 추천 3,803 / 망나니 PD 1억 조회(RES) | CENTER itch 평가 1, K-pop Idol Stories 11, Kpop Idol Life Sim 1천+, PLAYORA·KPOP Idol Factory 미확인 | A(스토어) · B(웹소설 조회) · U |
| (b) | GS4 19만 본(회사 발표 보도) / 더 루키 프론티아 활동 48.5만(RES-042) | if: 1만+ · iOS 평가 2, CH ENT. 4.3만, Four Weeks·Isekai Trainee 미확인 | B · A · U |
| (c) | Mystic Messenger 500만+ · 447,031 / Obey Me! 500만+ · 189,191 / Tears of Themis 100만+ · 44,590 / LADS 2년 약 9.34억 달러(추정, RES-018) / Solo in Hell 활동 1,754.7만(RES-042) | Idols of Starlight 10만+ · 11,275, Ikemen 2종 10만+, 유월 5천+, 키스 앤 텔 미확인 | A · B(추정) |
| (d) | 아이나나 700만 DL 초과(보도, 회사 주장) / 데못죽 7.2억 조회 / Tokyo Debunker 100만+ · 71,494 / 트위스테 iOS 평가 22,891 / 앙스타 한국판 50만+ | [줄거리 비교](idol-webnovels.md) | A · B |

- [수집 기록] 설치 구간·평가 수는 누적값이고 매출·활성 이용자가 아닙니다. 웹소설 조회는 회차 합산이라 앱 설치와 단위가 다릅니다.
- [한계] 오래된 앱일수록 누적이 큽니다(Mystic Messenger 2016, 월간아이돌 2018). 출시 시기 교란.

### 5-2. 리뷰가 말하는 것 (App Store 미국 최근 리뷰, 낱말 코딩, 등급 C)
분모 = 그 유형 리뷰 수. 한 리뷰에 여러 태그 가능.

| 유형(앱 수) | n | 별 1~2 | 이야기 | 캐릭터 | 연애 | 경영·시스템 | 반복 노동 | 돈 | 버그 | 콘텐츠 부족 | 보이스·그림 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| (a) 월간아이돌·월간엔터·K-POP Idol Producer (3) | 300 | 49 (16%) | 1 (0%) | 26 (9%) | 7 (2%) | 56 (19%) | 24 (8%) | 55 (18%) | 47 (16%) | 35 (12%) | 22 (7%) |
| (c+a) Idols of Starlight (1) | 57 | 3 (5%) | 23 (40%) | 30 (53%) | 25 (44%) | 0 | 3 (5%) | 24 (42%) | 1 (2%) | 8 (14%) | 14 (25%) |
| (c) Mystic Messenger·Ikemen Revolution·Tears of Themis (3) | 250 | 56 (22%) | 61 (24%) | 73 (29%) | 67 (27%) | 4 (2%) | 21 (8%) | 62 (25%) | 25 (10%) | 28 (11%) | 36 (14%) |
| (c+d) Obey Me! (1) | 100 | 15 | 29 | 31 | 16 | 2 | 5 | 14 | 2 | 7 | 10 |
| (d+a) Ensemble Stars Music (1) | 100 | 33 | 15 | 29 | 1 | 1 | 8 | 8 | 10 | 10 | 25 |
| (d) 트위스테·Tokyo Debunker (2) | 200 | 38 (19%) | 66 (33%) | 67 (34%) | 8 (4%) | 1 (1%) | 5 (3%) | 26 (13%) | 6 (3%) | 5 (3%) | 16 (8%) |

- [수집 기록] 바꿔 쓴 예(20자 이하): (a) "앨범 종류를 더 세분화해 줘" · "업데이트 뒤 바로 꺼짐". (c) "스토리 한 편이 너무 비쌈" · "루트 다 안 내고 종료". (d) "스토리·캐릭터가 좋다" · "운영사 대응이 나쁨".
- [수집 기록] Idols of Starlight 리뷰 57건 중 4건, Tokyo Debunker 100건 중 6건이 그림을 **AI 생성으로 의심하며 감점**했습니다. itch.io의 아이돌 오토메 신작 3개(Four Weeks to Stardom · Isekai Trainee · K-pop Idol Stories)는 「생성형 AI 안 씀」을 표시했습니다.
- [수집 기록] Ikemen Revolution 영문판 리뷰 100건 중 5건이 종료를 말합니다(마지막 업데이트 2022-09-28, Google Play). 공식 종료 공지는 확인 못 함 → '갱신 정지 추정'.
- [수집 기록] (a) K-pop Idol Stories 공개 댓글 중 1건이 "주인공 연애 경로를 넣어 달라"고 요청(댓글 1건, 비율 아님).
- [한계] 'group'·'member' 같은 낱말은 아이돌 그룹 자체를 가리킬 수 있어 (a)의 캐릭터 수치가 부풀었을 수 있음. 'pay'는 결제 칭찬·불만을 구분 안 함.

### 5-3. 재사용: 결제 동기 리뷰(RES-032, 결제 낱말로 고른 표본)
| 작품 | 유형 | n | 관계 | 서사 | 소유 | 성취 |
|---|---|---|---|---|---|---|
| 앙상블스타즈!! | d+a | 39 | 12 | 5 | 16 | 3 |
| 러브앤딥스페이스 | c | 46 | 17 | 17 | 15 | 0 |
| 빛과 밤의 사랑 | c | 15 | 4 | 10 | 5 | 6 |
- [수집 기록] 군상극(앙스타) 결제 리뷰는 '소유(카드)'가 1위, 공략형(LADS)은 관계·서사가 같이 1위. 작은 수이고 결제 낱말로 골라서 이용자 비율이 아닙니다.

### 5-4. 종료·정체 (RES-031 연결)
| 작품 | 유형 | 상태 | 원인 |
|---|---|---|---|
| Mr Love 글로벌 | c+a | EOS, 약 7년 | 운영비·보이스 비용(확인, RES-031) |
| 束縛彼氏 | c(AI 대화 + 노벨) | EOS, 34.3개월 | 미상 |
| SideM GROWING STARS | d+a | EOS, 21.8개월 | 미상 |
| BTS WORLD | d+a | EOS, 54개월 | 미상 |
| Ikemen Revolution 영문판 | c | 갱신 정지 추정 | 미상 |
- [수집 기록] 끝난 작품은 (c)·(d) 모두에 있습니다. 원인이 확인된 것은 Mr Love 하나(보이스·운영비). 종료만 셌으므로 유형별 종료율이 아닙니다.
- [수집 기록] 장수 사례: 월간아이돌(a, 2018~, 고정 캐릭터 없이 부품 조합), 아이나나·앙스타(d+a, 2015~, 앙스타는 2020년 구조 개편), Mystic Messenger(c, 2016~).

### 5-5. 제작 부담 신호 (공식 설명 기준)
| 유형 | 관측된 부담 | 예 |
|---|---|---|
| (a) | 시스템·밸런스·버그. 캐릭터 그림은 부품 조합으로 줄임 | 월간아이돌 부품 조합, PLAYORA 사건 88개·곡 자동 합성, CENTER 일상 장면 190·사건 160+ |
| (b) | 육성 시스템 + 루트 글이 곱으로 늘어남 | Four Weeks: 일정·능력치 + 남주 루트·멀티 엔딩, GS4 보이스 + 집단 데이트 |
| (c) | 상대마다 루트·그림·보이스. 상대 수가 곧 제작량 | Ikemen Revolution 14명, Villains 12명, Idols of Starlight 6명 풀보이스 + 전화·문자, LADS 3D·성우 |
| (d) | 캐스트가 크고 관계 조합이 많음. 대신 한 장면에 여럿이 나와 장면이 공유됨 | 앙스타 58명·16유닛, 더 루키 15명, CH ENT. 13명 |

## ⑥ 해석 · 대안 해석 · 반례 · 교란
- [해석] (a) 육성만은 **'숫자 키우는 재미'로 오래 사는 길**이 있지만(월간아이돌), 리뷰가 이야기·캐릭터를 거의 말하지 않습니다. DEBUT의 핵심 동기(관계·서사, RES-032)와 다른 손님을 모을 가능성이 큽니다.
- [해석] (c) 공략 중심은 큰 사례가 많지만, 리뷰에서 **돈 불만이 함께 큽니다**(25%). 상대가 늘수록 제작이 늘고, 상대를 늘리면 기존 팬이 반발합니다(LADS, RES-018). 1인 제작에 가장 무거운 구조입니다.
- [해석] (d) 군상극은 **연애 언급 없이도 캐릭터·이야기 반응이 (c)와 같은 수준**입니다. 데못죽(DEC-004)도 이 칸입니다. 다만 큰 (d) 게임은 대형 IP·3D·대형 성우진이 있어 1인 제작과 다릅니다. 1인에게 맞는 (d)는 웹소설형(글 중심)입니다.
- [해석] (b)가 빈 것은 두 가지로 읽힙니다. ① 육성과 연애를 같이 만들기가 비싸서 아무도 안 함 ② 수요가 갈라져(육성파·연애파) 어느 쪽도 만족 못 함. 공개 자료로는 못 가립니다.
- 대안 해석: 리뷰 차이는 구조가 아니라 **회사·장르·가격 모델 차이**일 수 있습니다((a) 3개는 같은 계열 경영 시뮬, (c)는 가챠·티켓 모델이 많음).
- 반례: Tears of Themis(c)는 별 1~2가 40%로 높음 — 공략형이라고 반응이 좋지 않음. Ensemble Stars Music(d+a)도 별 1~2 33%(로딩·언어 문제).
- 교란: 출시 연도(누적), IP 크기(디즈니·실존 BTS), 회사 규모, 미국판 스토어만 봄, 프론티아 활동 수치 정의 비공개.
- **미성년 분리**(RES-035 검증 반영): 앙스타·트위스테·Tokyo Debunker·GS4·Kpop Idol Life Simulator는 학생·미성년 캐스트나 주인공이라 **연애 비교에서 뺐습니다**. 연애 관련 결론((b)·(c))은 성인 캐스트 작품(Mystic Messenger·Ikemen·Idols of Starlight·Tears of Themis·LADS·유월·포니·프론티아 성인물)에서만 나옵니다. (d)의 '연애 없이 애착' 결론은 학생 캐스트 작품이 많아 성인 그룹에 그대로 옮겨진다는 보장이 없습니다.

## ⑦ 3C · Fit · Why not yet
- Customer [해석]: 여성향 이용자는 결제·리뷰에서 관계·서사·소유를 말하고 성취는 약합니다(RES-032). 육성 숫자보다 '누구와 무슨 일이 있었나'가 남습니다.
- Competitor [사실]: 아이돌 웹 육성(PLAYORA·CENTER·KPOP Idol Factory)은 (a) 칸에 몰렸고 신호가 작습니다. 아이돌 연애는 프론티아·포니·Idols of Starlight처럼 (c) 칸. **아이돌 (d)+관계 깊이 + 가벼운 육성을 웹에서 하는 사례는 못 찾았습니다**(못 찾음 ≠ 없음).
- Company [해석]: 1인 + 생성형 AI는 그림·영상 양은 감당하지만, 상대별 루트·보이스는 감당하기 어렵습니다. AI 그림 의심 감점(리뷰 C)도 실제 위험입니다.
- Fit [가설]: 데못죽형 그룹 서사(d) + 데뷔 목표(a, RES-024 '목표 먼저') + AI 채팅으로 최애 1명 관계(c의 관계 동기를 루트 없이)를 합치면, 큰 칸 두 개((c)의 관계, (d)의 그룹)의 동기를 1인 제작량으로 노릴 수 있습니다.
- Why not yet [가설]: ① AI 채팅으로 '루트 없이 1:1 관계'를 만드는 비용이 내려간 것은 최근(2024~). ② 대형 (d)는 3D·성우가 표준이라 가벼운 (d)는 웹소설로만 있었음. ③ 반대 이유: AI 그림·대화 거부, 그룹 여러 명이면 애착이 얕아짐(RES-018).

## ⑧ DEBUT 결정 제안 (확정 아님)
| 제안 | 내용 | 근거 강도 |
|---|---|---|
| adopt | **(d) 그룹 군상극을 서사 뼈대로.** 멤버끼리 관계·갈등을 공식 서사로 | 중 (리뷰 캐릭터·이야기 반응, 데못죽·아이나나 신호. 미성년 캐스트 교란) |
| adopt | **(a)는 데뷔 목표·기한·평가를 주는 '판'으로만.** 숫자 반복 노동은 최소 | 중 (RES-024 목표 먼저, (a) 리뷰의 이야기 0%, 성취 동기 약함 RES-032) |
| modify | **연애는 (b)식 '열어 둠'.** 최애 1명과의 관계 깊이는 AI 채팅·외전으로, 공략 루트·엔딩 분기는 만들지 않거나 1개만 | 약 (성인 (c) 신호는 크나, (b) 성공 사례가 아이돌 주제에 없음) |
| reject | **(c) 다수 공략 루트 + 보이스**를 첫 제품으로 | 중 (제작량이 상대 수에 비례, Mr Love 보이스 비용 종료, Ikemen 영문판 루트 미완 정지) |
| hold | 연애를 얼마나 드러낼지(아이돌 '열애' 금기 vs 여성향 연애 기대) | — 실험 필요 |
| hold | AI 생성 그림을 어떻게 알릴지 | 약 (AI 의심 감점 리뷰 4/57 · 6/100, 인디는 'AI 안 씀' 표시) |

## ⑨ 다음 검증
- 가설: 같은 캐릭터 5인으로 만든 숏폼·랜딩 3안 중 **B(그룹 군상극 + 최애 1명 관계 선택)** 가 A(그룹 군상극, 연애 없음)·C(1:1 공략 소개)보다 시작·재방문이 높다.
- 대조: A(d+a) / B(d+a+선택 관계) / C(c). 그림·길이·편집·CTA·예산을 같게, 여성 타기팅, 무작위 균등 배정.
- 지표(분모·기간): 노출→클릭(분모 노출), 클릭→첫 선택 완료(분모 랜딩 방문), D1·D7 재방문(분모 첫 선택 완료자), 외전 '미리 사기' 클릭(분모 첫 선택 완료자). 최소 7일.
- 판정 기준(제안값, 업계 평균 아님): B가 A·C 대비 첫 선택 완료율과 D7에서 모두 상대 +20% 이상이고 신뢰구간이 겹치지 않으면 B 채택 후보. C가 이기면 ⑧의 reject를 다시 봄.
- 실패하면: A가 이기면 연애 요소를 외전 한정으로 줄임. 차이가 없으면 제작비가 가장 낮은 안(A)으로.
- 조사로 더 할 것: (b) 아이돌 사례의 한국어판·일본어판 추가, 성인 캐스트 (d) 사례(성인 그룹 IP) 보강, 리뷰 코딩 이중 코딩(다른 조사자 30~50건).

## ⑩ 한계 · 미확인 · 출처 · 변경 이력
**한계**
- 플랫폼마다 지표가 달라(설치 구간 · 평가 수 · 판매 본 · 프론티아 활동 · 웹소설 조회) 유형끼리 크기를 비교할 수 없습니다.
- 스토어 지표에 성별이 없어 '여성 반응'을 따로 못 봅니다. 미국판 스토어만 봤습니다.
- 리뷰는 최근 100건 이하·불만 쓴 사람이 많이 씀. 낱말 코딩 1인 자기 검수.
- 유형 판정은 공식 소개문 기준. 실제 플레이 안 함. (b)·(c) 경계(예: Four Weeks의 연애가 선택인지)는 '추정'.
- 살아남은 작품 위주(생존 편향). 실패한 (b)는 거의 안 보입니다.

**미확인**: Idol Manager의 플레이어 연애 여부, Mystic Messenger 루트 수, 트위스테·Tokyo Debunker 캐스트 수, PLAYORA 성과, 데못죽 완결 여부, 아이나나 700만 DL의 원 보도자료.

**출처(주요)**
- Google Play(미국 영문): [Monthly Idol](https://play.google.com/store/apps/details?id=com.factory608.MI) · [Monthly Entertainment](https://play.google.com/store/apps/details?id=com.factory608.ME) · [K-POP Idol Producer](https://play.google.com/store/apps/details?id=com.buildupstudio.idolproducer) · [Idols of Starlight](https://play.google.com/store/apps/details?id=com.KuroKittyLtd.IdolsofStarlight) · [Mystic Messenger](https://play.google.com/store/apps/details?id=com.Cheritz.MysticMessenger) · [Obey Me!](https://play.google.com/store/apps/details?id=com.nttsolmare.game.android.obeyme) · [Tears of Themis](https://play.google.com/store/apps/details?id=com.miHoYo.tot.glb) · [Ikemen Revolution](https://play.google.com/store/apps/details?id=jp.co.cybird.appli.android.als.en) · [Ikemen Villains](https://play.google.com/store/apps/details?id=jp.co.cybird.appli.android.vil.en) · [Tokyo Debunker](https://play.google.com/store/apps/details?id=com.zigzagame.tokyodebunker) · [앙상블스타즈 한국판](https://play.google.com/store/apps/details?id=com.happyelements.es2.kr.gp) · [if: K-pop Idol Producer](https://play.google.com/store/apps/details?id=com.abovetech.if) · [Kpop Idol Life Simulator](https://play.google.com/store/apps/details?id=com.booblyc.kpop.idol.life.simulator.trainee)
- App Store 리뷰 RSS(미국): `https://itunes.apple.com/us/rss/customerreviews/page=N/id=ID/sortby=mostrecent/json` (앱 ID는 CSV)
- Steam: [Idol Manager](https://store.steampowered.com/app/821880/) · [KPOP Idol Factory](https://store.steampowered.com/app/5356480/)
- itch.io·웹: [CENTER](https://afterwork-game.itch.io/center-kpop) · [K-pop Idol Stories](https://wisageni-studio.itch.io/kpop-idol-stories) · [Four Weeks to Stardom](https://daintylovegames.itch.io/4-weeks-to-stardom) · [Isekai Trainee](https://twinz-light.itch.io/isekai-trainee) · [PLAYORA](https://playora.lol/idol/)
- 보도: [GS4 19만 본(전파미니코게이머, 2024-05-15)](https://news.denfaminicogamer.jp/news/2405152b) · [아이나나 700만 DL(공모 가이드, PR TIMES 인용)](https://koubo.jp/article/71971)
- 재사용: [market-landscape](market-landscape.md) · [idol-webnovels](idol-webnovels.md) · [RES-016](res-016-yuwol.md) · [RES-018](res-018-love-and-deepspace.md) · [RES-019](res-019-phonie.md) · [RES-024](res-024-prologue-benchmarks.md) · [RES-025](res-025-fan-attachment-followup.md) · [RES-031](res-031-failed-ip.md) · [RES-032](res-032-willingness-to-pay.md) · [RES-035 검증](res-035-verification.md) · [RES-042](res-042-frontia-female-orientation.md)

**변경 이력**
- 2026-12-10: 첫 작성(Claude, 탐색). 장부 상태 변경·커밋은 하지 않음(인계).

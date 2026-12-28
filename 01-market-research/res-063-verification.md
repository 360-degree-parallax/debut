# RES-063 원문 대조 결과

[RES-063 관측 71행 중 재열람 텍스트가 있는 행 66개](../02-reference/observation-audit.csv)

당시 대조 결과: 확인 30 / 수정 7 / 삭제 1 / 미확인 20 (대상 58, 전체 71행)

- 대상 문서: [res-063-notes.md](res-063-notes.md) · CSV [res-063-cast-production-scale.csv](data/res-063-cast-production-scale.csv)(71행)
- 대조일: 2026-12-10 · 대조자: Claude Sonnet(수집자와 다른 세션). 결론·시사점은 쓰지 않음.
- 방법: 수치·건수 행은 등급과 상관없이 전부(A·B 전부 + 위키 요약 C 수치 전부), 나머지 정성 행은 무작위 20%(`random.seed(63)`, 16행 중 3행: 054·058·068). 표본 밖 13행(042·043·047·051·055·056·059·061·062·063·065·066·069)은 대조하지 않음(위키 서술 그대로, 미대조). 공개 페이지만 읽음(Steam 상점 API·공식 사이트·인터뷰·위키 원문). 요청 사이 약 2초. 접속 지역은 이 환경, 가격은 미국 달러 표시.
- 위키 값(C)을 올리는 기준: ① 개발자·퍼블리셔가 직접 쓴 글(Steam 상품 소개문·개발자 인터뷰 답변) → A 또는 B ② 보도를 직접 열어 확인 → B ③ 원문을 못 열거나 못 찾으면 C 유지 + '미확인'. 수치가 원문에서 안 나오면 값을 지우지 않고 limitations에 '못 찾음'. 단 어디에도 근거가 없으면 삭제(R063-046).
- 막힌 곳(우회 안 함): CGWorld 218호(Persona 5 인력, 인쇄 잡지) 열람 불가. ASCII.jp Hatoful 인터뷰는 1~5쪽을 읽었으나 '7개월'·'1인+보조'를 못 찾음(다른 지면일 수 있음). Team17 보도자료·TechRaptor·GamesBeat는 이번에 열지 않음(앞선 조사에서 403·미열람). 직접 확인: 위키 인용 목록의 원문 주소.
- 접속 확인한 원문: 파미통 2021-02-25 · Game Developer 2023-02-16 · Nintendo Life 2022-08 · Game Informer 2024-07-26 · 4Gamer 2016 · Steam(Exocolonist·Our Life·Idol Manager·Monster Prom·Citizen Sleeper·Date Everything·Princess Maker 2 Regeneration) · Stardew Valley Wiki · 위키백과 raw(13편).
- CSV 반영: 확인은 limitations 끝에 '원문 대조 확인 2026-12-10 (이유)', 수정은 값·등급·출처를 고침, 삭제는 value=NA·등급 U. `python3 research-db/build.py`: 이 CSV 반영 직후 오류 0, 이후 오류 1건은 E-iland-031(다른 조사 파일, 이 대조와 무관).

## 대조표

| # | 항목 | 위치(CSV id) | 판정 | 원문에서 본 것 | 고칠 것 |
|---|---|---|---|---|---|
| 1 | 베리드 스타즈 팀 10·인물 7·가격 | R063-001·002·004 | 확인 | RES-052 대조(#16 디지털데일리 "10여명", #4, #30 Steam 39.99달러)와 DB 값 일치(재사용) | 없음 |
| 2 | 잭 잔느 개발 기간 4.5 | R063-005 | 확인 | 파미통: 2016년 여름 기획서 제출 후 "4年半近く". 4.5는 '가까이' 근사, 기점은 기획서 제출 | 없음. 발언 주체는 기자 서술(제작사 발언인지 구분 불가) |
| 3 | 잭 잔느 분량 20·엔딩 20·입 그림 30 | R063-006~008 | 확인 | 파미통: "小説20冊以上", "20種類以上のエンディング", "立ち絵は30人分の表情差分" | 20·20은 하한('이상') |
| 4 | 잭 잔느 스태프·이벤트 일러스트 | R063-010 | 확인 | 파미통: 원작·시나리오·세계관·디자인 石田スイ, 160枚超 직접 작화, SD는 東山マキ | 없음 |
| 5 | 잭 잔느 루트 7 | R063-009 | 미확인 | 6=공략 대상은 RES-058 대조에서 확인. '+주인공 루트=7'은 계산이며 공식 문구로 직접 확인 못 함 | C 유지 |
| 6 | 잭 잔느 보이스·출시 형태 | R063-011·012 | 확인 | 브로콜리 PDF 1,200円·무료 범위, "ボイスはそのまま"; 파미통 "ボイスON/OFF切り換え可能" | 없음 |
| 7 | Exocolonist 분량 60만 단어 | R063-013 | 수정 | Game Developer 2023-02-16 'Road to the IGF' 인터뷰에서 Sarah Northway(디자이너·코더·리드 작가) 본인이 "The nearly-600,000 word narrative"라고 답함. 스폰서 글이 아님 | 값을 '약 600000 미만'으로 고침. 발언 주체는 개발자 본인(자기보고)로 확정, 등급 B 유지 |
| 8 | Exocolonist 작가 2 | R063-014 | 확인 | 같은 인터뷰 "my co-writer Lindsay Ishihiro and I" | **노트 §2 '아티스트 1' 정정 필요**: Nintendo Life 인터뷰에서 콘셉트 Sarah Webb, 캐릭터 Meilee Chao, 배경·3D·애니 Eduardo Vargas 외로 아티스트가 여러 명 |
| 9 | Exocolonist 이벤트 800 | R063-017 | 수정 | Steam 소개문 "800+ story events", Nintendo Life 개발자 답변 "800 smaller triggered scenes" | 값 '800+', 위키 C → Steam A |
| 10 | Exocolonist 엔딩 29 | R063-018 | 확인 | Steam 소개문 "29 wildly different endings"(같은 글에 "dozens of different endings"도 있음) | 등급 C → A |
| 11 | Exocolonist 보이스·출시 형태 | R063-019·020 | 수정 | Steam 언어 표 English: 인터페이스·자막만(풀 오디오 표시 없음). Steam 정가 24.99달러(접속 시 50% 할인 12.49), 퍼블리셔 Finji | 019 NA → '풀보이스 표시 없음', 020에 가격 추가, 둘 다 A. Switch·PS 플랫폼은 못 열음 |
| 12 | Exocolonist 개발 시작 2017·인물 27 | R063-015·016 | 미확인 | 위키 문장은 일치("started development in 2017", "10 of the 27 characters"). 개발자 글(GD·Nintendo Life)·Steam에 2017·27 없음. Steam은 dateable 10만 | C 유지 |
| 13 | Citizen Sleeper 1인 | R063-021 | 확인 | Steam 소개문 "Jump Over the Age is a one-person game development studio" | 등급 C → A. 외부 협업자(음악 등) 여부는 모름 |
| 14 | Citizen Sleeper DLC 3편 | R063-022 | 확인 | Steam: "all three post-launch DLC episodes FLUX, REFUGE and PURGE … additional characters and locations" | 괄호 안 월 표기는 미확인 |
| 15 | Citizen Sleeper 엔딩·단어 수(NA) | R063-023·024 | 미확인 | Steam 소개문에도 없음 | NA 유지 |
| 16 | Our Life 39.7만 단어·공략 1·풀보이스 아님·DLC 9종 | R063-025~028 | 확인 | Steam: "397,000 words, 16-24 hours", "1 love interest, Cove Holden", 언어 표 Full Audio 칸 비어 있음 + 무료 DLC "Voiced Name Expansion", Free to Play·콘텐츠 9종·합 42.92달러 | 없음 |
| 17 | Our Life 팀(NA) | R063-029 | 미확인 | Steam에 인원·기간 없음 | NA 유지 |
| 18 | Idol Manager 크레딧 | R063-030 | 확인 | 위키 infobox: 디자이너 2(Justin Kuiper·Max Rogozin)·아티스트 Aiwa·작곡가 Kobishi·Naisu | 디자이너의 프로그래머·작가 구분은 원문 미확인 |
| 19 | Idol Manager 가격 | R063-031 | 확인 | Steam: 2021-07-26, 정가 19.99달러, 접속 시 50% 할인 9.99달러 | 없음 |
| 20 | Idol Manager 아이돌 수(NA) | R063-032 | 미확인 | Steam 소개문에 없음 | NA 유지 |
| 21 | Date Everything 연애 대상 100 | R063-033 | 수정 | Steam 소개문 "100 fully voice acted datable characters" | 등급 C → A |
| 22 | Date Everything 120만 단어·7만 대사 | R063-034·035 | 확인 | Game Informer 2024-07-26 미리보기: "1.2 million words and 70,000 voiced lines", "over 100 voiced characters" | 등급 C → B(출시 전 미리보기 보도). **노트의 '배우 100명 이상'은 GI에서 '100명 넘는 목소리 캐릭터(voiced characters)'**이며 배우 수 아님(위키가 'actors'로 옮김) |
| 23 | Date Everything 약 4년·50명 이상 | R063-036·037 | 미확인 | GI·Steam에 4년·인원 없음. Team17 보도자료 미열람(D 유지) | 변동 없음 |
| 24 | Hatoful 1인+보조 1·약 7개월 | R063-038·039 | 미확인 | ASCII.jp 인터뷰 1~5쪽에서 못 찾음(2쪽은 Flash 샘플을 혼자 반나절에 만들었다고만). 위키 문장은 일치("roughly seven-month", Damurushi 보조) | 1인 비교의 핵심 값이라 원문 대조 필요: 위키 인용 ASCII 2011-11-18 외 다른 지면 확인 |
| 25 | Hatoful 연애 대상 8·엔딩 13 | R063-040·041 | 확인 | 위키 재열람: "eight potential love interests in the original", "thirteen (fourteen in the 2014 remake)". 위키 1건(C) | 없음 |
| 26 | Monster Prom 크레딧 | R063-044 | 확인 | Steam: 작가 Cory O'Brien·Maggie Herskowitz·Julián Quijano, 아티스트 Arthur Tien으로 위키 크레딧(작가 1+2·아티스트 1)과 일치 | 프로그래머·작곡가는 Steam에 없음 |
| 27 | Monster Prom 연애 대상 6 | R063-045 | 수정 | Steam 소개문 "6 fully fledged lovable classmates" | 등급 C → A |
| 28 | Monster Prom 엔딩 47 | R063-046 | 삭제 | 위키 현재 판·Steam 소개문에서 47을 못 찾음(위키는 Second Term의 "10 secret endings"만) | value NA, 등급 U |
| 29 | Stardew 1인·5년 | R063-048·049 | 미확인 | 공식 사이트는 ConcernedApe LLC만 표기. 위키 "Barone spent five years"(Eurogamer 2017 인용) 일치. 원 기사 미열람 | C 유지. 1인·5년은 노트 §3 묶음의 핵심 값이라 원문 대조 필요 |
| 30 | Stardew 연애 대상 12 | R063-050 | 확인 | Stardew Valley Wiki(커뮤니티 위키) Marriage 표 남 6 + 여 6. Steam 소개문은 "over 30 unique characters"(전체 주민) | 없음 |
| 31 | Persona 5 개발 기간 5 | R063-052 | 수정 | 4Gamer 2016 하시노 디렉터: "しっかり考えだしてから5年以上は経っている". 위키 "Development lasted five years"는 2011 본격 개발 기준(준비는 2008~) | 값 '5(이상)', 등급 B. 기점 정의에 따라 5~8년 |
| 32 | Persona 5 팀 40→70 | R063-053 | 미확인 | 위키가 CGWorld 218호(인쇄 잡지) 인용. 위키 문장은 일치(착수 약 40, 전성기 70: 기획 15·프로그래머 15·디자이너 30~45) | C 유지 |
| 33 | Persona 5 Confidant 수(NA) | R063-054 | 미확인 | 무작위 표본, 이번에 안 찾음 | NA 유지 |
| 34 | A3! 25명 | R063-057 | 확인 | 위키 목록 재집계: 4극단 24명 + 감독 立花いづみ 1명 = 25 | 극단원(배우)만이면 24. 공식 사이트(a3-liber.com)는 보관본만 |
| 35 | A3! 과금(NA) | R063-058 | 미확인 | 무작위 표본, NA 유지 | — |
| 36 | 앙상블 스타즈 출시 시점 인원(NA) | R063-060 | 미확인 | NA 유지 | — |
| 37 | IDOLiSH7 16명 | R063-064 | 확인 | 위키 목록 재집계: IDOLiSH7 7 + TRIGGER 3 + Re:vale 2 + ZOOL 4 = 16 | 공식 사이트 인물 수는 못 읽음 |
| 38 | 우타프리 루트 7 | R063-067 | 미확인 | 위키에서 '7 루트'를 못 찾음 | 삭제 후보(메인 판단) |
| 39 | 우타프리 출시 형태 | R063-068 | 미확인 | 위키: PSP 2010-06-24 출시 확인. "Shining Live 2017"·가챠는 위키에 없음(무작위 표본) | 가격·과금 방식 근거 없음 |
| 40 | 프린세스 메이커 2 엔딩 74·리메이크 | R063-070·071 | 확인 | 위키 "74 possible endings"(위키 1건). Steam Refine 2016-09-28, Regeneration 2024-07-10(2004 Refine 기반) | 없음 |
| 41 | (미대조) 보이스·후속 콘텐츠 정성 13행 | R063-042·043·047·051·055·056·059·061·062·063·065·066·069 | 미대조 | 표본에서 빠짐 | 위키 서술(C) 그대로 |

판정 합계는 CSV 행 기준(대상 58): 확인 30 / 수정 7(R063-013·017·019·020·033·045·052) / 삭제 1(R063-046) / 미확인 20.

## 정리

- 결론 영향: 노트 §2 표 숫자는 대부분 유지. 위키 C → 공식·보도 상향은 Exocolonist(800+·29·보이스 없음), Citizen Sleeper(1인 스튜디오), Date Everything(100·120만·7만), Monster Prom(6), Persona 5(5년 이상).
- **결론을 바꿀 만한 수정**
  1. 노트 §2 Exocolonist '아티스트 1' → 아티스트 여러 명(Sarah Webb 콘셉트, Meilee Chao 캐릭터, Eduardo Vargas 외). '작가 2(1명이 설계·코드·글)'는 맞음.
  2. 노트 §2 Date Everything '배우 100명 이상' → 원문(GI)은 '목소리 캐릭터 100명 넘음'. 배우 수는 미확인. 스튜디오 '50명 이상(D)'은 미확인 그대로.
  3. 노트 §2 Monster Prom '시크릿 47종'은 근거 없음(삭제). 확인된 것은 연애 대상 6(Steam)과 Second Term의 새 연애 대상 2·시크릿 엔딩 10(위키).
  4. 노트 §3의 1인 비교 값(Hatoful 약 7개월·1인+보조, Stardew 1인·5년)은 **원문 미확인**(위키 문장만 일치). Persona 5 40→70명도 잡지 원문 미확인. 이 값들로 '1인 제작 기간' 비교를 하려면 원문을 더 찾아야 함. Stardew 연애 대상 12는 커뮤니티 위키로 확인.
  5. 노트 §3 'Exocolonist 약 60만 단어(B)'는 '60만 미만 근사'. Persona 5는 기점에 따라 5년 이상.
  6. 우타프리 '루트 7'은 위키에서 못 찾음 → 노트에서 빼는 쪽이 안전.
- 남은 불확실: Hatoful·Stardew 개발 기간·인원 원문, Persona 5 인력, Exocolonist 개발 시작 2017·인물 27, Date Everything 약 4년·스튜디오 인원, 정성 13행.

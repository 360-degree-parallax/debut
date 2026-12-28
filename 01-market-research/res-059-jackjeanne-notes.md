# RES-059 캐릭터 DB: JACK JEANNE 수집 노트

[관측표](data/res-059-jackjeanne.csv) · [당시 검증표](res-059-verification.md) · [RES-059 전체 관측 412행 · 연결 페이지 발췌 329행](../02-reference/observation-audit.csv)

작성: Claude(서브 수집) · 기준일 2026-12-10 · 판단·결론·DEBUT 시사점은 쓰지 않음(메인 담당).

## 1. 산출물
- 인물 카드: `research-db/chars/cards/jackjeanne.jsonl` (CHR-0300~0331, 32명)
- 관계: `research-db/chars/relations-jackjeanne.csv` (R-jackjeanne-001~024, 24건)
- 사건: `research-db/chars/events-jackjeanne.csv`
- 근거 관측값: `01-market-research/data/res-059-jackjeanne.csv` (R059-JACKJEANNE-001~005, 5행)
- 카드·관계·사건의 근거는 거의 모두 RES-058의 record_id(R058A-…, R058B-…)를 그대로 가리킴.

## 2. 본 범위
- [사실] 새 웹 수집은 하지 않음. RES-058 파트 A(인물 표 398행)·B(초반 구조 70행)의 값만 옮김. 리뷰 집계(파트 C)는 인물별 값이 없어 인용하지 않음.
- [사실] 유료·본편은 읽지 않음. 인물 내면(공포·가치관·모순)과 이후 전개는 소개문에 없어 대부분 '모름'.
- [모름] 공식 캐릭터 프로필(학년·신장·생일). jackjeanne.com은 302(broccoli.co.jp 재개 안내)로 막혀 있고 이번에는 다시 시도하지 않음. 직접 확인: 브라우저로 jackjeanne.com 재개 여부 확인.
- [사실] 원문 인용 없음. 소개문과 인터뷰는 짧게 바꿔 요약.

## 3. 분류 기준
- cast_tier [해석]: 핵심 7 = 주인공 + Quartz 공략 6(Famitsu 기준). 주요 6 = 鳳(핵심 후보였음)·海堂·忍成司·田中右(반 대표)·中座(입학 조건 제시)·立花継希(이야기의 출발점). 서브 = 나머지, 단역 = 음성 없는 동물(オナカ). 공식이 '주요'를 따로 나눈 것이 아님(R059-JACKJEANNE-002).
- start_rank·final_result: 서바이벌이 아니라 전부 '해당 없음'(R059-JACKJEANNE-003).
- 원형·서사 기능·arc·layer_gap은 모두 D, note에 [해석]. 정보가 얇은 인물(13 ダンテ 등)은 '모름'.
- skills는 소개문에 직접 적힌 것만 채움(예: 白田 보컬 상). 나머지는 모름.
- 값이 Renote(D)뿐인 칸(加斎 반·학년, 田中右 학년, 継希 Quartz 출신)은 D로 표시(R059-JACKJEANNE-004).

## 4. 개수와 채움률
- 인물 32명: 핵심 7 · 주요 6 · 서브 18 · 단역 1. 모두 가상 인물.
- 관계 24건(동료 10 · 팬-아이돌 3 · 기타 3 · 가족 2 · 라이벌 2 · 선후배 2 · 멘토 1 · 보호 1). 등급은 B 21 · D 3.
- 사건 14건. 대부분 주인공(希佐) 7건. 인물별로 확인된 구조 사건만 넣음(입학 제안·반 배정·신인공연 발탁·결과 발표·전과 제안·여름공연 역).
- 칸 채움률(23칸 × 32명 = 736칸, 값이 모름이 아닌 칸): 전체 282칸 38.3%. 핵심 7명 48.4%(78/161). 칸별로는 group 31 · cast_tier 32 · exposure 32 · position 32 · broadcast_image 32 · private_self 25 · archetype 23 · narrative_function 24 · skills 10 · habit 9 · signature_event 9 · desire 7 · camera_gap 4 · conflict_trigger 3 · agency_expectation 2 · contradiction 2 · speech 2 · layer_gap 1 · arc_type 1 · after 1 · fandom_image 0 · fear 0 · value 0.
- start_rank·final_result는 전원 '해당 없음'이라 채움률 계산에서 뺌.

## 5. 한계
- 소개문은 출판사 제공 문구라 인물이 겉으로 어떻게 소개되는지만 보임. 본편 대조 없음.
- 공포·가치관·팬덤 이미지는 공개 소개문에 없어 0칸. 이들은 본편을 읽거나 팬 반응을 따로 모아야 채워짐.
- 반이 추정인 인물(加斎·長山登一·百無)과 반 미표기(ダンテ)는 카드에서 D 또는 U.
- 사건의 when이 '모름'인 것이 있음(菅知 전향 등). 신인공연 이후 개인상 결과는 유료 본편이라 읽지 않음.
- 분류(cast_tier 주요, 원형, 기능)는 해석이며 이중 코딩 안 함.

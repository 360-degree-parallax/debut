# RES-028 후속 소규모 팀 여성향·VN 제작 경제성 — 탐색 초안

[RES-028 전체 관측 21행 · 연결 페이지 발췌 12행](../02-reference/observation-audit.csv)

2026-12-11 탐색 기록 · 원문 대조 전

## 1. 핵심 질문과 가설
- 질문: 1~5인 팀이 오토메·BL·여성향 VN을 만들 때 제작비·기간·판매 수·매출의 공개값이 있는가.
- 사전 확인: `find.py --res RES-028`은 "예약(직접 제작 기록 필요)", 값 0줄. RES-063에 Our Life 글 분량(397,000단어)·가격 모델이 이미 있음(재수집 안 함).
- 가설 [해석]: 공개된 소규모 팀 값은 대부분 킥스타터 모금액이고 실제 제작비·매출은 거의 비공개일 것이다.

## 2. 레퍼런스 비교표
| 작품 | 팀 규모 | 모금(킥스타터) | 판매·이용 대리값 | 제작비·기간 | 등급 |
|---|---|---|---|---|---|
| Our Life (GB Patch) | 모름(성공 후 인력 모집) | 목표 10시간 만에 달성, 600+명, 금액 모름 | RES-063 참조 | 모름 | D |
| Dream Daddy | 모름 | 없음(자체) | 2차 추정 매출 293만 달러·25.7만 장(SteamData.AI), SteamSpy 100만~200만 소유(서로 크게 다름) | 모름, 계획 9개월→지연 | D |
| Boyfriend Dungeon | 모름 | 제목 27.2만, 보도 415%(계산상 약 20.7만) 불일치 | 못 찾음 | 모름 | D |
| Cinderella Phenomenon | 모름 | 4,147파운드, 187명 | Steam 리뷰 3,255(영어) 무료작 | 이미 쓴 개발비 보전 목적 | D |
| Save the Villainess | 모름 | 58,915 / 목표 28,000 | 모름 | 모름 | D |
| Mystic Messenger(Cheritz) | 못 찾음 | 없음 | 못 찾음 | 못 찾음 | - |
| Arcade Spirits | 못 찾음 | 못 찾음 | 못 찾음 | 못 찾음 | - |

## 3. 관측과 출처
값·등급·링크는 CSV([res-028-ext-small-team-vn.csv](data/res-028-ext-small-team-vn.csv), 19행)에 있음. 전부 검색 결과 스니펫이라 D 등급. 원문은 직접 열지 않음.
- [사실, D] Our Life 킥스타터는 약 10시간 만에 목표 달성: https://gbpatch.itch.io/our-life/devlog/104284/our-life-funded-stretch-goals
- [사실, D] Cinderella Phenomenon 모금 4,147파운드·187명: https://blerdyotome.com/2016/09/03/lets-show-our-support-for-cinderella-phenomenon-an-english-otome/
- [추정, D] Dream Daddy 매출 추정치: https://steamdata.ai/game/654880
- [사실, D] Boyfriend Dungeon 포스트모템(통화·총액 불일치 있음): https://gamedeveloper.com/business/boyfriend-dungeon-s-272k-kickstarter-postmortem

## 4. 성공 사례 · 실패 사례 · 반례
- 성공: Our Life, Boyfriend Dungeon, Save the Villainess, Cinderella Phenomenon(모금은 작음, 이용 규모는 큼).
- 실패·중단(스니펫 기준): Celestial Crowns 1차 킥스타터 실패, 서울 기반 모바일 오토메 킥스타터 미달, Valentyne Stories·Balance of Power 보류, Beyond the Mist VN 형식 포기.
- 저매출 반례: 머더미스터리 VN 약 1,000장(자기보고), 다른 VN 1년 500~600장·수익 약 3,000달러(자기보고, 게임 불명확).
- [사실, D] 환불 사태 사례는 이번에 못 찾음.
- [해석] 성공 사례는 이미 팬층·채널(Game Grumps, Kitfox 이메일 목록)이 있는 경우가 많아 1인 팀 일반화는 위험.

## 5. 막힌 곳 · 모름
- 제작비·인원·기간의 공개값을 거의 못 찾음. 모든 값이 스니펫이라 원문 대조 필요.
- Our Life·Boyfriend Dungeon 금액, Arcade Spirits 전부, Cheritz 초기 팀 규모(한국어 검색 필요), 일본 동인 여성향 값 못 찾음.
- Steam 리뷰 수는 판매 대리지표로만 쓸 것. 오토메 실패 사례의 구체적 손실액 없음.

## 6. 초안(메인 검수 전)
- [제안 초안] 적용 가능성: 소규모 VN은 킥스타터 모금 수천~수만 달러대가 관측되는 범위로 보이나, 근거가 약해 규모 판단에 쓰기 이르다.
- [제안 초안] 리스크: 저매출(수백~천 장) 사례가 있어 본편만으로 비용 회수는 불확실.
- [제안 초안] 바꿀 만한 것: 제작비 가정에 외부 인력 고용형(Our Life)과 1인형을 나눠 둘 것.
- [제안 초안] 검증 실험: 원문 열어 Boyfriend Dungeon·Our Life 금액을 대조하고, 한국어로 Cheritz·인디 오토메 값을 추가 수집.
- [제안 초안] 권장안·신뢰도: 보류, 신뢰도 하.

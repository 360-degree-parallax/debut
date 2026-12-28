# RES-100 키우기 · 매니지먼트 게임 플레이 영상 UX (유튜브 공개 프레임)

자동 추출한 정지 프레임만으로 입력 순서·대기 시간·터치 판정을 확인할 수 없다. 영상 주소와 시각이 없는 동작은 비교에서 제외한다.

[관측표](data/res-100-gameplay-video-ux.csv) · [RES-100 전체 관측 100행 · 연결 페이지 발췌 0행](../02-reference/observation-audit.csv)

> 머리
> - RES 번호: RES-100 (`res-100-gameplay-video-ux`)
> - 주제: 유튜브 플레이 영상의 공개 프레임(자동 프레임 hq1~hq3)으로 본 키우기 · 매니지먼트 · 채팅형 게임 UI. DEC-135(포스타입식 UX/UI) 개선점 찾기용.
> - 작성: Claude(수집 Sonnet) · 기준일: 2026-12-12 · 상태: **해석 끝(원문 대조 전)**
> - 접속 지역: 이 환경의 기본 접속(한국어 검색 결과가 나옴, 정확한 지역은 미확인). 지역을 속이지 않음.
> - 원자료: `01-market-research/data/res-100-gameplay-video-ux.csv` · 프레임 이미지는 저장소 밖(아래 「프레임 색인」)
> - 관련: RES-098(스토어 스크린샷, `find.py --res RES-098`) · `res-082-ux-visual-refs-notes.md` · `res-096-mobile-ui-reference.md` · 계획 `game/docs/plans/uxui-postype-2026-12-12.md`

## 1. TL;DR
- [해석] 참고작들은 **한 화면에 주인공 하나**를 둔다: 캐릭터 그림(학원마스 · Idol Manager 대화 화면은 화면의 절반 이상) 또는 큰 결과 기호(월간아이돌 금색 메달 · Idol Manager 큰 숫자 둘 + 별 줄). 정보는 그 아래 작게 둔다. 우리 화면은 상자 · 막대 · 칩이 같은 크기로 늘어서 주인공이 없다.
- [해석] 선택은 **적은 수 · 큰 모양**이다. 화산의 딸은 그림 카드 3장, 일정은 같은 틀 안에 3줄만 바꿔 끼우고 고른 줄만 칠한다. 결정 순간엔 뒤를 어둡게 눌러 한 곳만 밝힌다.
- [해석] 변화는 **문장 + 큰 숫자**로 따로 보여 준다: 프린세스 메이커 2는 한 줄 문장, 우마무스메는 능력별 큰 +숫자를 캐릭터 위에 겹친다.
- [반례] Long Live the Queen 능력치 창(화면 60%가 표) · 월간아이돌의 알림 자리 3곳은 빽빽함의 예 — 피할 쪽.
- 근거 수준: 자동 프레임(480×360)을 직접 본 B 등급, 글자는 거의 못 읽음. 배치 · 크기 · 색 위주 판단.

수집 요약(사실):
- [수집 기록] 8개 게임, 영상 37개, 프레임 약 111장 확보 → 직접 보고 쓸 수 있던 것은 36개 영상의 프레임. 관측 94줄(B) + 모름 6줄(U).
- [한계] 영상 자동 프레임은 480x360이라 폰 세로 화면은 폭 약 130~170px로 작게 잡힌다. 글자와 숫자는 대부분 읽지 못했고, 배치 · 색 · 덩어리 크기 위주로만 적었다.
- [한계] 얼굴창 · 방송 채팅이 화면을 가린 프레임이 많다. 한 영상 프레임 3장이 모두 같은 화면인 경우도 있다(프린세스 메이커 2 테스트 플레이).

## 2. 질문 · 가설 · 반박 증거
- 결정: DEC-135 화면 개편(여백 · 선택지 모양 · 탭 · 결과 연출)에서 참고할 구체 모양이 무엇인가.
- 질문: 키우기류가 (1) 일정 · 선택지 (2) 능력치 숫자 (3) 결과를 한 화면에 얼마나 담고, 어떤 모양으로 보여주나.
- 가설: H1 참고작은 한 화면에 시선 중심이 하나다. H2 선택지 수가 적고 모양이 크다. H3 결과는 큰 요약 하나 + 작은 세부로 나뉜다. 반박 증거: 요소가 고르게 빽빽한 화면(LLtQ 능력치 창 · 월간아이돌 홈)이 흔하면 H1 약화.
- 반박 증거: 프레임에서 선택지 · 일정 화면이 안 잡히면 그 항목은 U로 남김(6줄).
- 포함: 플레이 영상의 자동 프레임. 제외: 예고편 · 얼굴만 나온 프레임 · 메뉴 없는 검정 프레임.
- 관련 RES: RES-098(스토어 스크린샷), RES-082, RES-096.

## 3. 방법 · 표본
- 목표 n: 게임 8개 × 영상 3~5개. 실제: 아래 표(영상 37개). 고유 영상 ID 37개, 중 관측 행이 있는 영상 35개.
- 영상 찾기: 유튜브 검색 결과 페이지(공개, 로그인 없음)를 한 번에 하나씩 3초 간격으로 읽어 영상 ID와 길이를 얻음. 긴 일반 플레이 영상 우선, 예고편 제외.
- 프레임: `i.ytimg.com/vi/<ID>/hq1.jpg · hq2.jpg · hq3.jpg`(영상 약 25 · 50 · 75% 지점)를 curl로 받아 이미지를 직접 열어 확인. 썸네일(maxresdefault)은 쓰지 않아 C 등급 행은 없음.
- 등급: 직접 본 프레임 = B(제3자 영상, 게임 버전 미상, 관측). 확인 못 한 항목 = U.
- 채널명 · 댓글 작성자는 기록하지 않음. 이미지는 저장소에 넣지 않음.
- 막힌 곳: 없음(캡차 · 403 · 429 없음). 한계: `화산의 딸` 한국어 검색은 첫 시도에서 결과가 비어 영어 검색과 스팀 실황 검색으로 대체.
- 우마무스메 · 학원 아이돌마스터는 한국판 기준 검색이지만 영상에는 일본판 글자가 섞임 → 게임 버전 미상으로 표시.

## 4. 관측
### 4-1. 수집량
| 게임 | 영상 | 프레임 확인 | 관측 행(B) | 모름 행(U) |
|---|---|---|---|---|
| 월간아이돌 | 5 | 5개 영상 | 18 | 1 |
| 프린세스 메이커 2 | 5 | 5개 영상 | 15 | 0 |
| 화산의 딸 | 5 | 5개 영상 | 18 | 0 |
| 우마무스메 | 4 | 4개 영상 | 10 | 1 |
| 학원 아이돌마스터 | 4 | 4개 영상 | 9 | 1 |
| Idol Manager | 4 | 4개 영상 | 7 | 1 |
| Long Live the Queen | 4 | 3개 영상 | 7 | 1 |
| 수상한 메신저 | 6 | 6개 영상 | 10 | 1 |
| 합계 | 37 | 36개 영상 | 94 | 6 |

분모: 영상 · 프레임. 한 행 = 한 영상의 한 프레임에서 본 UI 한 가지. 같은 화면이 여러 프레임에 반복되면 한 번만 적음.

### 4-2. 게임별 비교 표 (프레임에서 보인 것만)
| 게임 | 화면 구성 | 선택지 모양 | 숫자 표시 | 결과 연출 | 탭 · 메뉴 | 색 · 밀도 |
|---|---|---|---|---|---|---|
| 월간아이돌(모바일) | 세로 폰, 위 재화 바 · 가운데 맵/무대 · 아래 탭 5개 | 종목 4칸 정사각 카드 가로 한 줄, 확인은 빨간 GO 버튼 하나 | 막대 + 작은 숫자 줄 | 가운데 큰 금색 P 메달 + 아래 멤버 점수표 | 하단 탭 5개, 선택 탭이 위로 올라옴 + 빨간 화살표 안내 | 노랑 바탕 + 청록 · 빨강 포인트, 위 상단은 빽빽 |
| 프린세스 메이커 2 | 방 그림이 70%, 왼쪽 위 달력, 오른쪽 상태 상자 | 하단 작은 "스케줄" 막대 하나(선택은 따로 창) | 숫자를 한 줄에 이음 + 오른쪽 빨간 막대 열 | 문장 한 줄("가슴이 2cm 커졌다") · 큰 일러스트 컷 | 상태 상자 안 버튼 | 갈색 + 금색 따뜻한 한 색조, 숫자는 작은 글 |
| 화산의 딸 | 아치 창 하나에 그림 + 일정 3줄, 맵 화면은 아래 왼쪽 능력치 패널 | 3줄 세로 목록(노랑 선택 줄), 큰 선택은 세로 카드 3장 | 막대 + 등급 글자, 증감은 작은 칩 | 선택 순간 충격선 · 번쩍 효과 | 위 게이지 · 골드, 아래 아이콘 줄 | 갈색 + 금색, 포인트 빨강 하나, 눈이 가운데로 모임 |
| 우마무스메 | 세로 폰, 캐릭터 전신 + 위 상태 줄 + 아래 버튼 | 오른쪽 위 작은 칩 3~4개 세로 쌓임(하트 아이콘 포함) | 훈련 성공 시 큰 숫자 4개를 능력별로 나열 | 컷인 클로즈업, 큰 흰 숫자 + 노랑 외곽선 | SKIP 류 작은 버튼 줄 | 캐릭터 일러스트 우선, 위쪽 상태는 빽빽 |
| 학원 아이돌마스터 | 세로 3D 전신 + 위 점수 줄 + 아래 카드 3장 | 카드 3장 가로 겹침(색 테두리로 종류) | 큰 숫자가 캐릭터 머리 위에 겹쳐 뜸 | 클로즈업 + 조명, UI 숨김 | 아래 아이콘 6개 줄 | 캐릭터가 중앙 60%, 여백 큼 |
| Idol Manager | VN형 대화(배경 + 입상 + 하단 대화 띠), 결과 화면은 흐린 배경 | (프레임에 선택지 없음) | New Fans · 명성 별 10개 줄 | 숫자 두 개 + 별 + 멤버 입상 | 타이틀에 세로 버튼 7개 | 요소가 적어 여백 큼 |
| Long Live the Queen | 일러스트 + 분홍 둥근 대사 상자, 능력치 창은 표가 60% | (프레임에 선택지 없음) | 분야 8개 · 기술 30개 이름 + 노랑 막대 + 숫자 + 분야 합계 | 장면 전환은 구불구불한 띠 | 오른쪽 세로 흘림체 메뉴 6개 + 주차 시계 | 표는 매우 빽빽, 방 화면은 UI 최소 |
| 수상한 메신저 | 채팅방: 얇은 헤더 + 하늘색 대화 영역 80% + 얇은 하단 바 | (프레임에 선택지 없음, 자동 진행 하단 Pause · 속도) | 홈에 시간 · 하트 · 재화 숫자 줄 | 특수 방은 배경만 바꿈(깨진 유리), 말풍선 색 변경 | 홈: 큰 원형 CHATROOM 버튼 + 작은 육각 아이콘 | 말풍선 흰색 하나, 큰 말풍선 모양으로 강조 |

## 5. 관측 메모 (분류별, [사실])
- 일정 고르기: 화산의 딸은 같은 창 틀에 후보 3줄만 바꿔 끼움(`N79SqnzP2vY` hq2·hq3, `i1ciXnugqB0` hq2·hq3). 월간아이돌은 하단 탭 5개로 메뉴를 나눔(`jvzkOY4VznY` hq2).
- 선택 확정 연출: 화산의 딸은 고른 카드에 충격선 · 번쩍(`5Iq5CFxwtuU` hq1, `4TXqgbk8HPk` hq1). 월간아이돌은 빨간 GO 하나(`wK5MeVS1hxM` hq2).
- 숫자 보여주기: 우마무스메는 큰 증감 숫자를 능력 이름 옆에 나열(`L7zlNFfm8aY` hq1), 학원마스는 점수를 캐릭터 위에 겹침(`c1HPMTQM5yg` hq1), 프린세스 메이커 2는 숫자 한 줄 + 막대 열(`kcfKaarSNBM` hq1·hq2), 롱리브는 표(`Gl4KrmZjoNs` hq2).
- 결과: 월간아이돌은 금색 메달 하나를 크게(`ehPVvaWZIzE` hq3), 프린세스 메이커 2는 문장 한 줄(`yZVRjE2se7c` hq2), Idol Manager는 숫자 · 별 몇 개만(`jEh9GdeY4Yk` hq3).
- 대화: 프린세스 메이커 2는 초상을 상자 옆에 따로(`HNUdRXW909g` hq1), Idol Manager는 하단 띠 + 이름표 색(`Ol0ibWagPfs` hq2).
- 채팅: 수상한 메신저는 얇은 헤더 · 하단 바, 말풍선은 흰색 하나(`vhCNs3a-rw4` hq1, hq3).
- 인상 깊은 패턴 후보 [해석 아님, 눈에 띈 것]: 아래 「주목 패턴」.

## 6. 해석 · 대안 해석 · 반례 · 교란
- 해석: H1 · H3은 8개 중 6개(월간아이돌 결과 · 학원마스 · Idol Manager · 우마무스메 · 화산의 딸 · 프린세스 메이커 2)에서 보여 지지된다. H2는 화산의 딸 · 프린세스 메이커 2에서 보이고, 나머지는 선택 순간 프레임이 없어 모름.
- 대안 해석: 시선 중심 하나는 '연출 순간 프레임이 잘 잡혀서'일 수 있다(자동 프레임은 긴 연출 화면에 걸리기 쉬움). 평소 홈 화면은 월간아이돌처럼 빽빽할 수 있다.
- 반례: 월간아이돌 홈(위 아이콘 줄 · EVENT 배지 · 아래 탭 5개 + 화살표)은 빽빽하지만 장수 흥행작 — 빽빽함 자체가 실패 요인은 아님. 다만 결과 순간은 월간아이돌도 메달 하나로 비운다.
- 교란: 영상 업로더 얼굴창 · 방송 채팅이 화면을 가림. 게임 버전 미상.

## 7. 3C · Fit · Why not yet
- 고객: 육성 · 연애 시뮬 플레이어는 큰 그림 · 큰 결과 순간에 익숙함 [해석].
- 경쟁: 화산의 딸 · 학원마스는 그림 자원이 많아 큰 그림으로 채움. 우리는 일러 수가 적어 **큰 일러 + 빈 여백**(포스타입 결, DEC-135)로 같은 효과를 노리는 것이 맞다.
- 우리: 대화 일러(상반신)는 이미 있음 → 프로필 · 결과 · 통화에 다시 쓰면 그림 추가 없이 시선 중심을 만들 수 있다.
- Why not yet: 선택 순간 · 일정 화면 프레임이 모자라 '몇 개가 적당한가'는 아직 못 정함.

## 8. DEBUT 결정 제안 (→ UX/UI 기획 §8에 반영)
1. **결과 화면 = 큰 요약 하나 + 접힌 세부.** 맨 위에 큰 결과 한 개(성공 등급 도장 또는 큰 +숫자 1~2개, 보이는 값만), 그 아래 한 줄 문장(프린세스 메이커식), 나머지 줄은 접기. 숨김 값은 그대로 숨김.
2. **변화는 큰 칩으로 그림 위에.** 하루 결과 · 연습 결과에서 오른 보이는 능력(본업 · 인기 등)을 멤버 일러 위에 큰 +N 칩으로(우마무스메식), 효과 한 줄 글은 아래.
3. **결정 순간은 뒤를 어둡게.** 콘셉트 · 예산 · 통화 같은 큰 선택은 지금 대화 선택지 덮개(.vn-choices.ov)처럼 뒤를 누르고 카드 2~3장만.
4. **일정 화면은 틀을 고정.** 주간표에서 요일을 바꿔도 그림 틀 · 위치는 그대로 두고 안의 줄만 바꿈(화산의 딸식), 고른 줄만 금색.
5. **캐릭터를 크게.** 프로필 · 통화 · 결과에 대화 일러를 크게(화면 폭 100%), 그 위아래로 얇은 정보 줄만.
6. **알림 자리는 한 곳.** 월간아이돌처럼 3곳에 흩지 않음 — 아래 탭 점 하나 + 홈의 「답이 필요한 일」 한 줄(BX 빈칸 #2와 같음).
7. **채팅 특수 방은 바탕만 바꿈.** 대표 · 회사 방은 말풍선 모양은 같고 바탕만 다르게(수상한 메신저식).

## 9. 다음 검증
- 선택 순간 · 일정 고르기 · 훈련 고르기 화면은 자동 프레임에 안 잡힘 → 사용자가 직접 볼 영상 2개 추천: 화산의 딸 한국어 실황 `N79SqnzP2vY`(일정 고르기 · 선택 카드), 학원마스 `x4YElv376z8`(레슨 카드 고르기 · 점수 연출).
- 플레이 시험(사용자 진행)에서 결과 화면 개편 전후 「무슨 일이 일어났는지 바로 알았나」를 물음.

## 10. 한계 · 미확인 · 출처 · 변경 이력
- [한계] 프레임은 영상 한 지점일 뿐이다. 화면의 평소 모습이 아닐 수 있다(예: 연출 중 UI가 숨겨진 프레임).
- [한계] 프레임이 480x360이라 글자 · 숫자를 읽지 못한 곳이 많다. "읽지 못함"은 "없음"이 아니다.
- [한계] 영상 제작자의 폰 해상도 · 방송 레이아웃(얼굴창 · 채팅창)이 섞여 있어 실제 화면 비율은 알 수 없다. 퍼센트는 프레임 안에서의 어림.
- [한계] 영어판 · 일본판 · 에뮬레이터판이 섞였고 게임 버전과 날짜는 미상. 한국 서비스판과 다를 수 있음.
- [한계] 선택자 편향: 검색 상위에 오른 영상 = 조회가 많거나 길이가 긴 영상.
- 못 확인한 것(U): Idol Manager 경영 화면, 학원마스 레슨 고르기, 수상한 메신저 선택지, 우마무스메 훈련 선택, 롱리브 수업 고르기, 월간아이돌 스케줄 세부.
- 출처: 각 영상 `https://www.youtube.com/watch?v=<ID>`(CSV `source_url`).
- 변경 이력: 2026-12-12 수집 Sonnet 초안(수집 끝, 해석 전).

### 영상 목록 (ID · 길이 · 메모)

**월간아이돌**
- `ehPVvaWZIzE` · 42:04 · 실황(캡처 + 방송 채팅) · https://www.youtube.com/watch?v=ehPVvaWZIzE
- `jvzkOY4VznY` · 6:27 · 실황 요약, 얼굴창 없음 · https://www.youtube.com/watch?v=jvzkOY4VznY
- `oJ2Xf2y4XV0` · 1:45:47 · 방송 실황(얼굴창) · https://www.youtube.com/watch?v=oJ2Xf2y4XV0
- `wK5MeVS1hxM` · 19:18 · 폰 실황(LIVE 표시) · https://www.youtube.com/watch?v=wK5MeVS1hxM
- `zXhTYJUoIDE` · 1:41:40 · 방송 실황(채팅창 옆) · https://www.youtube.com/watch?v=zXhTYJUoIDE

**프린세스 메이커 2**
- `kcfKaarSNBM` · 22:02 · 실황 + 채팅 · https://www.youtube.com/watch?v=kcfKaarSNBM
- `HNUdRXW909g` · 1:27:40 · 실황(얼굴창 큼, hq1 hq2는 얼굴만) · https://www.youtube.com/watch?v=HNUdRXW909g
- `yZVRjE2se7c` · 24:41 · 실황 · https://www.youtube.com/watch?v=yZVRjE2se7c
- `HCrZNMRZSls` · 32:51 · 실황(앞 두 프레임 얼굴만) · https://www.youtube.com/watch?v=HCrZNMRZSls
- `JGyLLsA7qys` · 2:57:39 · 테스트 플레이(프레임 3장 거의 같은 화면) · https://www.youtube.com/watch?v=JGyLLsA7qys

**화산의 딸**
- `4TXqgbk8HPk` · 7:40:53 · 영어판 첫 플레이(얼굴창) · https://www.youtube.com/watch?v=4TXqgbk8HPk
- `5Iq5CFxwtuU` · 5:21:25 · 영어판 무해설 · https://www.youtube.com/watch?v=5Iq5CFxwtuU
- `N195rqVn9Us` · 4:40:34 · 영어판(버추얼 얼굴창) · https://www.youtube.com/watch?v=N195rqVn9Us
- `i1ciXnugqB0` · 15:19:42 · 영어판 전체 플레이 · https://www.youtube.com/watch?v=i1ciXnugqB0
- `N79SqnzP2vY` · 38:59 · 한국어판 무해설 · https://www.youtube.com/watch?v=N79SqnzP2vY

**우마무스메**
- `7eEujl2nDQo` · 2:04:43 · 한국판 육성 실황(경주 영상 옆 폰 화면) · https://www.youtube.com/watch?v=7eEujl2nDQo
- `R6TvANluNG0` · 4:21:51 · 육성 실황(컷신 대화 프레임) · https://www.youtube.com/watch?v=R6TvANluNG0
- `q_XuIqBOySo` · 28:53 · 공략(대화 프레임 + 안내 카드) · https://www.youtube.com/watch?v=q_XuIqBOySo
- `L7zlNFfm8aY` · 34:08 · 무인도 시나리오 설명 플레이(훈련 성공 · 로그 · 지도 프레임) · https://www.youtube.com/watch?v=L7zlNFfm8aY

**학원 아이돌마스터**
- `c1HPMTQM5yg` · 1:42:04 · 방송 실황 · https://www.youtube.com/watch?v=c1HPMTQM5yg
- `pqjcV1AG-Gc` · 23:08 · 플레이 영상 · https://www.youtube.com/watch?v=pqjcV1AG-Gc
- `x4YElv376z8` · 14:15 · 플레이 영상 · https://www.youtube.com/watch?v=x4YElv376z8
- `P-X-DNe-_9I` · 21:19 · 플레이 영상 · https://www.youtube.com/watch?v=P-X-DNe-_9I

**Idol Manager**
- `Ol0ibWagPfs` · 16:03 · 영어 PC 플레이 · https://www.youtube.com/watch?v=Ol0ibWagPfs
- `jEh9GdeY4Yk` · 30:06 · 영어 PC 플레이 · https://www.youtube.com/watch?v=jEh9GdeY4Yk
- `zomq3kpzs58` · 3:17:58 · 4K 무해설 · https://www.youtube.com/watch?v=zomq3kpzs58
- `YpekiNKR1g8` · 36:46 · 무해설 · https://www.youtube.com/watch?v=YpekiNKR1g8

**Long Live the Queen**
- `Gl4KrmZjoNs` · 51:37 · longplay · https://www.youtube.com/watch?v=Gl4KrmZjoNs
- `Yay16APyPgw` · 39:08 · 플레이 · https://www.youtube.com/watch?v=Yay16APyPgw
- `_SS1JonTUwI` · 21:48 · 플레이 · https://www.youtube.com/watch?v=_SS1JonTUwI
- `QTsshZ78LS8` · 48:26 · 플레이(행 없음) · https://www.youtube.com/watch?v=QTsshZ78LS8

**수상한 메신저**
- `_eboi1CvBbM` · 24:41 · 영어 1일차 실황 · https://www.youtube.com/watch?v=_eboi1CvBbM
- `vhCNs3a-rw4` · 41:33 · 영어 워크스루 · https://www.youtube.com/watch?v=vhCNs3a-rw4
- `xsk8hNY_hgc` · 3:50 · 영어 V 루트 워크스루 · https://www.youtube.com/watch?v=xsk8hNY_hgc
- `_Y4FylUnokM` · 1:15:44 · 영어 렛츠플레이(홈 화면) · https://www.youtube.com/watch?v=_Y4FylUnokM
- `XuYMK1Ki2CM` · 41:28 · 한국어 실황(방송 채팅 옆) · https://www.youtube.com/watch?v=XuYMK1Ki2CM
- `59qUnOiP88c` · 27:37 · 영어 1일차 · https://www.youtube.com/watch?v=59qUnOiP88c

## 주목 패턴 (수집자 눈에 띈 것, 해석 아님)
1. 선택 카드 3장 세로형 + 선택 순간 충격선: 화산의 딸 `volcano-princess/5Iq5CFxwtuU-hq1.jpg`, `volcano-princess/N79SqnzP2vY-hq1.jpg`
2. 일정을 한 창 틀 안에 3줄만 바꿔 끼움, 선택 줄만 노랑: `volcano-princess/N79SqnzP2vY-hq2.jpg`, `volcano-princess/i1ciXnugqB0-hq2.jpg`
3. 뒤 배경을 어둡게 눌러 선택 창 하나만 밝게(시선이 가운데 한 곳): `volcano-princess/4TXqgbk8HPk-hq3.jpg`
4. 결과를 큰 금색 메달 하나로 먼저, 점수표는 아래 작게: 월간아이돌 `monthly-idol/ehPVvaWZIzE-hq3.jpg`
5. 결과 문장 한 줄만 큰 상자에("가슴이 2cm 커졌다"): `princess-maker2/yZVRjE2se7c-hq2.jpg`
6. 증감 숫자를 능력 이름 옆에 크게 나열 + 노랑 외곽선: 우마무스메 `uma-musume/L7zlNFfm8aY-hq1.jpg`
7. 점수 큰 숫자를 캐릭터 머리 위에 겹침, UI는 위 · 아래 줄 둘만: 학원마스 `gakumas/c1HPMTQM5yg-hq1.jpg`, `gakumas/x4YElv376z8-hq2.jpg`
8. 결과 화면을 흐린 배경 + 숫자 두 개 + 별 10개 줄로 최소화: Idol Manager `idol-manager/jEh9GdeY4Yk-hq3.jpg`
9. 능력치 표를 화면 60%에 이름 + 막대 + 숫자 30줄로 꽉 채움(반례: 매우 빽빽): Long Live the Queen `long-live-queen/Gl4KrmZjoNs-hq2.jpg`
10. 채팅: 얇은 헤더 · 하단 바, 흰 말풍선 하나로 통일하고 특수 방은 배경만 바꿈: `chat-ui/xsk8hNY_hgc-hq2.jpg`, `chat-ui/vhCNs3a-rw4-hq1.jpg`
11. 활성 탭이 위로 올라오고 빨간 화살표가 안내: 월간아이돌 `monthly-idol/jvzkOY4VznY-hq2.jpg`
12. 한 화면에 알림 자리가 3곳(상단 아이콘 · 왼쪽 EVENT 배지 · 탭): 월간아이돌 `monthly-idol/jvzkOY4VznY-hq3.jpg`
13. 타이틀 메뉴 세로 버튼 7개, 첫 버튼만 초록 · 마지막 분홍(위험 행동 구분): Idol Manager `idol-manager/jEh9GdeY4Yk-hq1.jpg`

## 프레임 색인 (저장소 밖, 세션 작업 폴더)
루트: `/tmp/claude-0/s/046933726883/scratchpad/res100/` (세션 작업 폴더라 정리되면 사라질 수 있음 — 필요하면 `https://i.ytimg.com/vi/<ID>/hq1.jpg`로 다시 받을 수 있음)
각 영상 3프레임 가로 묶음(미리보기): `/tmp/claude-0/s/046933726883/scratchpad/res100/_m/<게임>__<영상1>_<영상2>.jpg` (영상 최대 2개씩 위아래)

**월간아이돌** — `/tmp/claude-0/s/046933726883/scratchpad/res100/monthly-idol/`
- `ehPVvaWZIzE`: `/tmp/claude-0/s/046933726883/scratchpad/res100/monthly-idol/ehPVvaWZIzE-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/monthly-idol/ehPVvaWZIzE-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/monthly-idol/ehPVvaWZIzE-hq3.jpg`
- `jvzkOY4VznY`: `/tmp/claude-0/s/046933726883/scratchpad/res100/monthly-idol/jvzkOY4VznY-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/monthly-idol/jvzkOY4VznY-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/monthly-idol/jvzkOY4VznY-hq3.jpg`
- `oJ2Xf2y4XV0`: `/tmp/claude-0/s/046933726883/scratchpad/res100/monthly-idol/oJ2Xf2y4XV0-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/monthly-idol/oJ2Xf2y4XV0-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/monthly-idol/oJ2Xf2y4XV0-hq3.jpg`
- `wK5MeVS1hxM`: `/tmp/claude-0/s/046933726883/scratchpad/res100/monthly-idol/wK5MeVS1hxM-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/monthly-idol/wK5MeVS1hxM-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/monthly-idol/wK5MeVS1hxM-hq3.jpg`
- `zXhTYJUoIDE`: `/tmp/claude-0/s/046933726883/scratchpad/res100/monthly-idol/zXhTYJUoIDE-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/monthly-idol/zXhTYJUoIDE-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/monthly-idol/zXhTYJUoIDE-hq3.jpg`

**프린세스 메이커 2** — `/tmp/claude-0/s/046933726883/scratchpad/res100/princess-maker2/`
- `kcfKaarSNBM`: `/tmp/claude-0/s/046933726883/scratchpad/res100/princess-maker2/kcfKaarSNBM-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/princess-maker2/kcfKaarSNBM-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/princess-maker2/kcfKaarSNBM-hq3.jpg`
- `HNUdRXW909g`: `/tmp/claude-0/s/046933726883/scratchpad/res100/princess-maker2/HNUdRXW909g-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/princess-maker2/HNUdRXW909g-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/princess-maker2/HNUdRXW909g-hq3.jpg`
- `yZVRjE2se7c`: `/tmp/claude-0/s/046933726883/scratchpad/res100/princess-maker2/yZVRjE2se7c-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/princess-maker2/yZVRjE2se7c-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/princess-maker2/yZVRjE2se7c-hq3.jpg`
- `HCrZNMRZSls`: `/tmp/claude-0/s/046933726883/scratchpad/res100/princess-maker2/HCrZNMRZSls-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/princess-maker2/HCrZNMRZSls-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/princess-maker2/HCrZNMRZSls-hq3.jpg`
- `JGyLLsA7qys`: `/tmp/claude-0/s/046933726883/scratchpad/res100/princess-maker2/JGyLLsA7qys-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/princess-maker2/JGyLLsA7qys-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/princess-maker2/JGyLLsA7qys-hq3.jpg`

**화산의 딸** — `/tmp/claude-0/s/046933726883/scratchpad/res100/volcano-princess/`
- `4TXqgbk8HPk`: `/tmp/claude-0/s/046933726883/scratchpad/res100/volcano-princess/4TXqgbk8HPk-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/volcano-princess/4TXqgbk8HPk-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/volcano-princess/4TXqgbk8HPk-hq3.jpg`
- `5Iq5CFxwtuU`: `/tmp/claude-0/s/046933726883/scratchpad/res100/volcano-princess/5Iq5CFxwtuU-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/volcano-princess/5Iq5CFxwtuU-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/volcano-princess/5Iq5CFxwtuU-hq3.jpg`
- `N195rqVn9Us`: `/tmp/claude-0/s/046933726883/scratchpad/res100/volcano-princess/N195rqVn9Us-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/volcano-princess/N195rqVn9Us-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/volcano-princess/N195rqVn9Us-hq3.jpg`
- `i1ciXnugqB0`: `/tmp/claude-0/s/046933726883/scratchpad/res100/volcano-princess/i1ciXnugqB0-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/volcano-princess/i1ciXnugqB0-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/volcano-princess/i1ciXnugqB0-hq3.jpg`
- `N79SqnzP2vY`: `/tmp/claude-0/s/046933726883/scratchpad/res100/volcano-princess/N79SqnzP2vY-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/volcano-princess/N79SqnzP2vY-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/volcano-princess/N79SqnzP2vY-hq3.jpg`

**우마무스메** — `/tmp/claude-0/s/046933726883/scratchpad/res100/uma-musume/`
- `7eEujl2nDQo`: `/tmp/claude-0/s/046933726883/scratchpad/res100/uma-musume/7eEujl2nDQo-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/uma-musume/7eEujl2nDQo-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/uma-musume/7eEujl2nDQo-hq3.jpg`
- `R6TvANluNG0`: `/tmp/claude-0/s/046933726883/scratchpad/res100/uma-musume/R6TvANluNG0-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/uma-musume/R6TvANluNG0-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/uma-musume/R6TvANluNG0-hq3.jpg`
- `q_XuIqBOySo`: `/tmp/claude-0/s/046933726883/scratchpad/res100/uma-musume/q_XuIqBOySo-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/uma-musume/q_XuIqBOySo-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/uma-musume/q_XuIqBOySo-hq3.jpg`
- `L7zlNFfm8aY`: `/tmp/claude-0/s/046933726883/scratchpad/res100/uma-musume/L7zlNFfm8aY-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/uma-musume/L7zlNFfm8aY-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/uma-musume/L7zlNFfm8aY-hq3.jpg`

**학원 아이돌마스터** — `/tmp/claude-0/s/046933726883/scratchpad/res100/gakumas/`
- `c1HPMTQM5yg`: `/tmp/claude-0/s/046933726883/scratchpad/res100/gakumas/c1HPMTQM5yg-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/gakumas/c1HPMTQM5yg-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/gakumas/c1HPMTQM5yg-hq3.jpg`
- `pqjcV1AG-Gc`: `/tmp/claude-0/s/046933726883/scratchpad/res100/gakumas/pqjcV1AG-Gc-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/gakumas/pqjcV1AG-Gc-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/gakumas/pqjcV1AG-Gc-hq3.jpg`
- `x4YElv376z8`: `/tmp/claude-0/s/046933726883/scratchpad/res100/gakumas/x4YElv376z8-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/gakumas/x4YElv376z8-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/gakumas/x4YElv376z8-hq3.jpg`
- `P-X-DNe-_9I`: `/tmp/claude-0/s/046933726883/scratchpad/res100/gakumas/P-X-DNe-_9I-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/gakumas/P-X-DNe-_9I-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/gakumas/P-X-DNe-_9I-hq3.jpg`

**Idol Manager** — `/tmp/claude-0/s/046933726883/scratchpad/res100/idol-manager/`
- `Ol0ibWagPfs`: `/tmp/claude-0/s/046933726883/scratchpad/res100/idol-manager/Ol0ibWagPfs-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/idol-manager/Ol0ibWagPfs-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/idol-manager/Ol0ibWagPfs-hq3.jpg`
- `jEh9GdeY4Yk`: `/tmp/claude-0/s/046933726883/scratchpad/res100/idol-manager/jEh9GdeY4Yk-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/idol-manager/jEh9GdeY4Yk-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/idol-manager/jEh9GdeY4Yk-hq3.jpg`
- `zomq3kpzs58`: `/tmp/claude-0/s/046933726883/scratchpad/res100/idol-manager/zomq3kpzs58-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/idol-manager/zomq3kpzs58-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/idol-manager/zomq3kpzs58-hq3.jpg`
- `YpekiNKR1g8`: `/tmp/claude-0/s/046933726883/scratchpad/res100/idol-manager/YpekiNKR1g8-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/idol-manager/YpekiNKR1g8-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/idol-manager/YpekiNKR1g8-hq3.jpg`

**Long Live the Queen** — `/tmp/claude-0/s/046933726883/scratchpad/res100/long-live-queen/`
- `Gl4KrmZjoNs`: `/tmp/claude-0/s/046933726883/scratchpad/res100/long-live-queen/Gl4KrmZjoNs-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/long-live-queen/Gl4KrmZjoNs-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/long-live-queen/Gl4KrmZjoNs-hq3.jpg`
- `Yay16APyPgw`: `/tmp/claude-0/s/046933726883/scratchpad/res100/long-live-queen/Yay16APyPgw-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/long-live-queen/Yay16APyPgw-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/long-live-queen/Yay16APyPgw-hq3.jpg`
- `_SS1JonTUwI`: `/tmp/claude-0/s/046933726883/scratchpad/res100/long-live-queen/_SS1JonTUwI-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/long-live-queen/_SS1JonTUwI-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/long-live-queen/_SS1JonTUwI-hq3.jpg`
- `QTsshZ78LS8`: `/tmp/claude-0/s/046933726883/scratchpad/res100/long-live-queen/QTsshZ78LS8-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/long-live-queen/QTsshZ78LS8-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/long-live-queen/QTsshZ78LS8-hq3.jpg`

**수상한 메신저** — `/tmp/claude-0/s/046933726883/scratchpad/res100/chat-ui/`
- `_eboi1CvBbM`: `/tmp/claude-0/s/046933726883/scratchpad/res100/chat-ui/_eboi1CvBbM-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/chat-ui/_eboi1CvBbM-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/chat-ui/_eboi1CvBbM-hq3.jpg`
- `vhCNs3a-rw4`: `/tmp/claude-0/s/046933726883/scratchpad/res100/chat-ui/vhCNs3a-rw4-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/chat-ui/vhCNs3a-rw4-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/chat-ui/vhCNs3a-rw4-hq3.jpg`
- `xsk8hNY_hgc`: `/tmp/claude-0/s/046933726883/scratchpad/res100/chat-ui/xsk8hNY_hgc-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/chat-ui/xsk8hNY_hgc-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/chat-ui/xsk8hNY_hgc-hq3.jpg`
- `_Y4FylUnokM`: `/tmp/claude-0/s/046933726883/scratchpad/res100/chat-ui/_Y4FylUnokM-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/chat-ui/_Y4FylUnokM-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/chat-ui/_Y4FylUnokM-hq3.jpg`
- `XuYMK1Ki2CM`: `/tmp/claude-0/s/046933726883/scratchpad/res100/chat-ui/XuYMK1Ki2CM-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/chat-ui/XuYMK1Ki2CM-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/chat-ui/XuYMK1Ki2CM-hq3.jpg`
- `59qUnOiP88c`: `/tmp/claude-0/s/046933726883/scratchpad/res100/chat-ui/59qUnOiP88c-hq1.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/chat-ui/59qUnOiP88c-hq2.jpg`, `/tmp/claude-0/s/046933726883/scratchpad/res100/chat-ui/59qUnOiP88c-hq3.jpg`

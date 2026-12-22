# 데뷔만 시키고 퇴사하겠습니다
## 첫 팀 108주 메인 스토리 기획안

2026-12-22 · [main 기준본 fb3e847](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/04-scenario/event-map.json) · 일신기획 첫 팀 · 주당 메인 VN 한 편

**처음엔 월요일에 출근할 이유가 없었다. 두 번째 기념 공연이 끝나면, 내가 없어도 월요일을 시작할 수 있는 네 사람이 내 대답을 기다린다.**

| 집필 판정 | 주수 | 작가가 맡을 범위 |
|---|---:|---|
| 유지 | 7 | 기존 주간 회차를 그대로 사용. 날짜와 선택 기록만 회귀 검사 |
| 각색 | 46 | 기존 장면·대화의 일부를 살리고 진입·선택 후 반응·조건 미충족 대체 장면 집필 |
| 신규 | 55 | 중심 사건과 대사를 새로 집필. 연결할 업무·판정·과거 기록이 있어도 신규로 계산 |
| 합계 | 108 | 신규 집필이 들어가는 주는 각색 포함 101주 |

[사건 색인](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/04-scenario/event-map.json)의 live 980건 중 **161개 고유 ID**를 본표의 근거 또는 연동 후보로 골랐다. 사건 수에는 업무와 조건별 후속도 들어간다. 주수는 제작량 산정용이며 구현률과 별개다. 본표는 원고·편성 기획이며 게임 데이터 변경은 없다.

> WEEK 08~09 [리딩 원고](DEBUT-P08-P12.md)는 초안 분량을 넘어 확장했다. 아래 장·중·단은 최초 제작 예산이며 실제 원고 길이는 별도로 검수한다.

### 편성 기준

- [게임 기준](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/00-bible/01-game.md)과 [평가 단계](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/src/core/story-phase.ts)를 따른다. P01~12는 기본 준비 기간, D01~96은 실제 데뷔 후 24개월이다. 왼쪽 통권은 편집 순번이다. 평가 연장 주에는 통권을 추가하지 않는다.
- [프롤로그 배치](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/weekly-prologue.json)와 [회차별 검증](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/05-validation/weekly-prologue.md)을 옛 DAY 표기보다 우선한다. P04·08·12의 평가가 미뤄지면 해당 단계 다음 회차를 기다린다. 이미 본 주간 회차는 반복하지 않는다.
- D01은 실제 데뷔일부터 7일, D48은 경과 329~335일, D96은 665~671일이다. **+336일 기념일과 +672일 공연**은 각각 직전 주의 마무리로 묶는다. D49 첫 장면은 1주년 처리가 끝난 뒤 연다. [시즌 검증](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/05-validation/season-1221.md)
- 원본 조건이 맞으면 현장 사건을 먼저 보여 주고 주간 VN은 그 결과에서 잇는다. 이미 읽었다면 한 줄만 회상한다. 아직 발생하지 않았다면 대체 장면으로 진행하고 원본 열람·보상·약속 플래그는 건드리지 않는다. 같은 주의 LINK와 POST는 한 회차의 후속이다.
- 장 24편은 40~70줄, 중 36편은 15~30줄, 단 48편은 6~15줄을 목표로 한다. 기존 원고는 분량에 맞춰 자르지 않는다. [인물 기준](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/00-bible/02-character.md)과 [집필 규칙](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/00-bible/03-scenario.md)에 따라 지문은 성까지 쓰고 대화는 관계별 호칭을 쓴다.
- 아래 **근거**의 각 ID는 맨 뒤 색인에서 검색할 수 있다. 신규의 ID는 배경·연동만 가리킨다. ‘독립’은 직접 대응하는 원고를 선정하지 않은 주다. 여러 ID는 분기 후보를 포함하므로 일괄 실행하지 않는다.

## 프롤로그 · 출근할 이유

유지 7편 · 각색 2편 · 신규 3편

| 통권 · 주 | 판정 | 회차와 사건 | 집필 범위와 조건별 처리 | 근거 |
|---|---|---|---|---|
| 001 · P01 | 유지 · 장 | **저희 친한데요?**<br>첫 출근과 네 명의 첫인사, 안준희의 개인 연락에서 단톡까지 유지. | 추가 없음. 첫 연습 영상과 답변 유무를 마지막 공연까지 보존. | ‘TUT/d1.pro-a’<br>‘TUT/d1.meet’<br>‘TUT/d1.dm’<br>‘TUT/d1.group’ |
| 002 · P02 | 유지 · 단 | **저만 일찍 오면 안 돼요?**<br>인수인계 도중 안준희가 먼저 연습실을 쓰고 싶다고 한다. | 추가 없음. 화요일 입실 확인·음악·미약속을 각각 유지. | ‘TUT/d2.morning’<br>‘TUT/d2.office’<br>‘TUT/d2.junhee’<br>‘TUT/d3.time-a’<br>‘TUT/d3.time-b’<br>‘TUT/d3.none’ |
| 003 · P03 | 유지 · 중 | **한 명이 없는데요**<br>촬영자 선택 후 저녁에 첫 인사 파일명을 맞춘다. | 추가 없음. 매니저가 찍은 경우에만 표승재까지 나온다고 말한다. | ‘TUT/d1.greet’<br>‘TUT/d3.files’<br>‘TUT/d3.night’ |
| 004 · P04 | 유지 · 단 | **형이라고 불러도 돼요?**<br>남도하의 흉내와 드라마 대화 뒤 먼저 연락한 사람에 따라 단톡이 달라진다. | 추가 없음. 작품 얘기를 건너뛰어도 이후 첫 소개가 성립해야 한다. | ‘TUT/d4.morning’<br>‘TUT/d2.doha’<br>‘TUT/d4.group’ |
| 005 · P05 | 유지 · 장 | **태건아 너 벌써 팬 생겼다**<br>금요일 현수막집과 첫 인사 게시 판단을 유지한다. | 추가 없음. 공개·예약은 두 댓글 뒤 LINK, 보관은 어머니의 전화 경위로 닫는다. | ‘TUT/d5.office’<br>‘TUT/d5.react-tired’<br>‘TUT/d5.internal’<br>‘FIRST/day5’ |
| 006 · P06 | 유지 · 중 | **매니저님도 오세요?**<br>토요일 방문객에게 건넬 자료를 고르고 점심 투표를 받는다. | 추가 없음. 촬영본과 남도하 동의에 따른 후보 제한 유지. | ‘TUT/d6.visit’<br>‘TUT/d6.doha’<br>‘TUT/d6.pick’<br>‘FIRST/day6’ |
| 007 · P07 | 유지 · 장 | **다음 주에도 나오세요?**<br>일요일에 미납으로 돌아선 토요일을 떠올린다. 대표는 월요일 수습까지 맡긴다. | 추가 없음. 개인 일정 뒤 안준희의 일주일짜리 1열 1번 정기권과 답장을 보존. | ‘TUT/d7.report’<br>‘TUT/d7.exit’<br>‘FIRST/day7’ |
| 008 · P08 | 신규 · 단 | **월급날이 언제라고요?**<br>월요일 대표와 대관처를 찾아가 입금 확인을 기다린다. | 입금 알림을 대관료 처리 문자로 착각했다. 내 첫 급여다. 전 직장 실수령액과 비교하고 한 곳에 지원한다. 정기권 관람과 표승재의 야간 LINK까지 한 회차. 회사 비용은 대표가 처리. | 독립 |
| 009 · P09 | 각색 · 중 | **저희도 한 명 빠져요?** (대본 확정)<br>옛 동료의 취업 소식 뒤 진태건이 그만둔 사람들의 근황을 묻는다. | 타사에서 짐을 뺀 친구와 옛 사진. 구두 대여 세 명과 촬영 네 명을 구분하고 P10 단체 사진 요청을 남긴다. | ‘CHAT/arcs/arc_quit’<br>‘RIVAL/nova’ |
| 010 · P10 | 신규 · 단 | **[일단 네 명 다 찍어 주세요](#p10-plan)**<br>대표가 견적서에서 개인 사진 네 컷을 지운다. | 단체 원본에서 잘라 쓸지 촬영 시간을 줄여 네 컷을 건질지 선택. 결과를 소개서에 남기고 단체 원본을 받으면 P09 요청을 회수한다. | ‘TASK/field_shoot’ |
| 011 · P11 | 각색 · 중 | **떨어지면 뭐 해요?**<br>평가 전날 연락이 왔다면 그 발신자부터 묻는다. | 학원·이전 일터·오디션·동네 무대 중 각자 돌아갈 곳을 적는다. 연락이 없으면 차 안에서 귀가지를 묻다 시작. | ‘INC/eval_eve’ |
| 012 · P12 | 신규 · 장 | **데뷔만 시키고 퇴사하겠습니다**<br>평가 판정 직후 매니저가 이력서의 퇴사 예정일을 클릭한다. | 통과하면 첫 방송까지만 하기로 한다. 연장이면 날짜를 지우고 다음 대관부터 확보한다. | ‘MONTH/grade’ |

## 1막 · 일단 데뷔는 시켰는데

각색 6편 · 신규 6편

| 통권 · 주 | 판정 | 회차와 사건 | 집필 범위와 조건별 처리 | 근거 |
|---|---|---|---|---|
| 013 · D01 | 신규 · 장 | **대기실이 어디예요?**<br>첫 방송 복도에서 네 사람이 분장 가방을 무릎에 올린다. | 거울 하나를 돌리다 내 출입증 사진으로 머리를 확인한다. 방송 전이면 쇼케이스 복도로 옮긴다. | ‘TASK/act_prerec’<br>‘INC/hair_shop’ |
| 014 · D02 | 각색 · 단 | **저 보러 오신 것 같은데**<br>사전 녹화에 온 한 사람의 손짓을 넷이 각자 자기한테 한 줄 안다. | 실제 출석 인원은 유지. 현장이 없으면 공개 인사 영상의 손 흔드는 이모티콘 하나로 바꾼다. | ‘SERIES/F05’<br>‘SERIES/F06’ |
| 015 · D03 | 각색 · 중 | **댓글 하나**<br>첫 직캠의 구체적인 칭찬을 멤버들이 읽어 준다. | 내가 개인 계정으로 적은 댓글임을 밝힐지 선택. 공개본이 없으면 사내 영상 메모를 읽는다. | ‘INC/good_review’ |
| 016 · D04 | 각색 · 단 | **새로고침 안 했는데요**<br>반응을 확인하던 표승재가 휴대폰을 엎어 놓는다. | 수치 대신 몇 초가 좋았는지 물으면 본인이 찍어 둔 구간을 보여 준다. 미공개면 재생 위치로 시작. | ‘INC/act_fan_obsess’<br>‘TASK/pr_monitor’ |
| 017 · D05 | 각색 · 단 | **구겨지면 안 돼서**<br>팬레터 묶음에서 진태건이 자기 편지에 맞는 파일을 찾는다. | 봉투째 넣을지 복사할지 고민하다 큰 파일을 산다. 편지가 없으면 첫 출입증을 넣는다. | ‘INC/fan_letter’ |
| 018 · D06 | 각색 · 장 | **재하야, 여기 봐**<br>방송국에서 남도하만 배역 이름으로 불린다. 공개 직캠이 있으면 모녀의 검색 대화를 붙인다. | 팀 인사 타이밍을 놓친 남도하가 귀가 차에서 다시 해 본다. 직캠이 없으면 현장 목격만 남긴다. | ‘SERIES/F07’<br>‘SERIES/F08’ |
| 019 · D07 | 신규 · 단 | **안준… 누구요?**<br>진행자가 안준희 이름을 틀리고 안준희가 더 크게 웃는다. | 대기실에서 큐시트에 직접 세 글자를 쓴다. 정정 요청을 누가 할지 선택. 방송이 없으면 행사 리딩. | 독립 |
| 020 · D08 | 신규 · 중 | **다섯 개가 왔어요**<br>간식 네 개와 매니저 몫 하나가 온다. | 다섯 번째 포장에 내 이름이 있어 버리지 못한다. 반입 불가나 팬 선물 미발생 시 멤버들이 주문한 도시락. | 독립 |
| 021 · D09 | 신규 · 중 | **문 하나 차이**<br>옆 팀 대기실에는 의자마다 이름이 붙어 있다. | 진태건이 돌아와 종이테이프로 우리 가방 네 개에 이름을 쓴다. 외근이 없으면 대관실 비교. | ‘TASK/field_escort’ |
| 022 · D10 | 신규 · 단 | **그 사진이요?**<br>공식 후보에서 빼려던 단체 사진에 반응이 몰린다. | 잘린 가장자리에 누가 있었는지 확인하고 동의를 받는다. 미게시라면 내부 투표 결과까지만. | ‘POST/check’<br>‘SERIES/F03’<br>‘SERIES/F04’ |
| 023 · D11 | 신규 · 중 | **뭐 먹고 싶으세요?**<br>마감 회식에서 습관처럼 네 사람의 주문을 먼저 받는다. | 안준희가 내 메뉴부터 묻는다. 회식 미편성 시 포장 주문. 고른 메뉴는 마지막 뒤풀이에서 다시 묻는다. | ‘TASK/care_dinner’ |
| 024 · D12 | 각색 · 장 | **계산기 세 번**<br>정산 문의와 실제 지급 내역을 맞춰 본다. | 같은 숫자를 세 번 두드린 이유를 묻는다. 첫 양수 지급 전이면 예상 비용만 확인하고 입금 축하는 보류. | ‘MILE/deposit’<br>‘INC/settle_q’<br>‘CHAT/arcs/arc_money’ |

## 2막 · 우리 애들이 뭐가 어때서

각색 7편 · 신규 5편

| 통권 · 주 | 판정 | 회차와 사건 | 집필 범위와 조건별 처리 | 근거 |
|---|---|---|---|---|
| 025 · D13 | 각색 · 단 | **월요일이 잘렸어요**<br>표승재가 비어 있는 월요일을 일정표 오류로 여긴다. | 통화 뒤 내 달력의 작은 글씨를 확대한다. 활동 중이면 다음 휴무 초안에서 빈칸을 발견. | ‘SERIES/A29’ |
| 026 · D14 | 각색 · 단 | **오늘 쉬는 날 맞죠?**<br>숙소 비밀번호가 바뀐 줄 모르고 찾아간 매니저가 진태건에게 전화한다. | 쉬는 네 명과 반품·차량·대관을 돌리는 내 하루를 교차한다. 방문이 없으면 주소 확인 전화만. | ‘SERIES/H01’<br>‘TASK/sched_coord’ |
| 027 · D15 | 각색 · 중 | **한 분만 모실게요**<br>남도하의 이전 배역을 앞세운 제안서에 팀명이 없다. | 단독 출연과 팀 언급 허용을 따로 묻는다. 실제 후보가 다르면 남도하의 과거 소개서 교정으로 대체. | ‘JOB/acting/cast’<br>‘CHAT/outsiders/writer_offer’ |
| 028 · D16 | 신규 · 장 | **자막 한 줄**<br>남도하가 원하는 소개 순서를 직접 정한다. | 수락 시 공개 자막, 거절 시 수정 요청 메일, 미제안 시 다음 프로필 첫 줄을 확인한다. | ‘JOB/acting/fan’<br>‘JOB/acting/reply’ |
| 029 · D17 | 각색 · 단 | **거기서 왜 멈춰요?**<br>트레이너의 동작 피드백을 표승재가 끝까지 납득하지 못한다. | 본인이 가장 잘했다고 여긴 구간과 교사가 멈춘 구간을 나란히 재생한다. 메일이 없으면 현장 지도. | ‘CHAT/outsiders/trainer_tired’<br>‘TASK/act_prep_dance’ |
| 030 · D18 | 신규 · 중 | **뒤에서 한 번 볼래요?**<br>표승재가 다른 셋의 동선을 찍다가 자기 자리를 비운다. | 안준희가 카메라를 넘겨받고 같은 동작을 다시 찍는다. 두 버전 중 연습 기준을 정한다. | ‘TASK/act_card_dance_extra’ |
| 031 · D19 | 각색 · 단 | **밥은 먹었고요**<br>진태건이 식사 질문에만 대답하고 몸 상태는 넘긴다. | 실제 아픔 연락은 해당 발신자에게 유지. 진태건은 빈 도시락이나 늦은 식사로 피로를 드러낸다. | ‘INC/sick’<br>‘INC/skip_meal’ |
| 032 · D20 | 신규 · 장 | **누가 예약했어?**<br>진태건이 자기 회복 시간에 남의 보충 연습을 넣으려 한다. | 불편을 말하면 진료 동행을 제안하고 건강하면 예약 업무만 나눈다. 임의로 부상 처리하지 않는다. | ‘TASK/care_clinic’<br>‘WEEK/rest’ |
| 033 · D21 | 각색 · 중 | **검색어 자동 완성**<br>비교 글을 보던 안준희가 이름 세 글자를 검색창에서 지운다. | 모니터링을 맡길지 함께 볼지 고른다. 비교 글이 없으면 동명이인 검색 결과만 이어진다. | ‘INC/name_search’<br>‘INC/compare_post’ |
| 034 · D22 | 각색 · 단 | **첫 소절만 들어 보세요**<br>안준희가 검색 대신 녹음 파일을 내민다. | 기존 약속이 있으면 그 약속의 기준을 따른다. 없으면 몇 초인지 세지 않고 첫 소절을 두 번 듣는다. | ‘PROMISE/chairs’<br>‘PROMISE/chorus’ |
| 035 · D23 | 신규 · 중 | **한 명만 쓰라고요?**<br>대표가 다음 소개서 첫 장에 올릴 사람을 묻는다. | 한 사람의 강점으로 나머지 셋을 소개하는 순서를 짠다. 지시가 없으면 한 장짜리 양식이 제약. | ‘TASK/co_report’<br>‘INC/ceo_push_one’ |
| 036 · D24 | 신규 · 장 | **저희 넷으로 한번 보세요**<br>대표 앞에서 네 사람을 연결한 영상을 재생한다. | P10 사진 또는 현재 동의된 자료를 쓴다. 승인되면 제작 회의, 보류면 비용 없는 시연을 잡는다. | ‘TASK/co_ceo’ |

## 3막 · 처음으로 욕심이 났다

각색 7편 · 신규 5편

| 통권 · 주 | 판정 | 회차와 사건 | 집필 범위와 조건별 처리 | 근거 |
|---|---|---|---|---|
| 037 · D25 | 각색 · 장 | **두 번째 앨범의 첫 장**<br>대표가 안전한 콘셉트를 밀자 멤버들이 사진을 꺼낸다. 우정 테마라면 안준희의 결혼식 사진을 살린다. | 차기작 후보 두 장에 각자 포스트잇을 붙인다. 이미 발매했다면 당시 기획안과 다음 후보를 비교. | ‘SHOW/meeting’<br>‘SERIES/A04’ |
| 038 · D26 | 신규 · 단 | **한 소절만 바꿔 보죠**<br>회의에서 말로 설명하기 힘든 차이를 데모로 들려준다. | 자작곡 경로는 작업실 버전, 일반곡은 가이드 두 개, 제작 전은 휴대폰 허밍. 실제 선정은 제작 화면에 둔다. | ‘TASK/act_card_song’<br>‘TASK/prod_session’ |
| 039 · D27 | 각색 · 중 | **몇 초씩이에요?**<br>파트 표에서 한 사람의 분량만 눈에 띈다. | 길이와 무대에서 보이는 시간을 따로 적게 한다. 미배정이면 연습용 커버로 실험한다. | ‘INC/part_dispute’<br>‘TASK/act_card_part’ |
| 040 · D28 | 각색 · 장 | **노래가 끝나고도**<br>안준희가 진태건과 연습하며 자기 분량을 묻는 장면을 녹음 뒤에 잇는다. | 짧아도 기억나는 소절을 서로 짚는다. 조합·체력이 맞지 않으면 각자 보낸 음성 메모로 비교. | ‘준04’<br>‘TASK/act_prep_record’ |
| 041 · D29 | 각색 · 단 | **같은 금요일**<br>라이벌 발매 소식과 우리 공개 후보일을 겹쳐 본다. | 실제로 겹치면 변경 비용을 묻고, 아니면 대표가 가정한 대진표에서 위험을 계산한다. | ‘CHAT/outsiders/senior_rumor’<br>‘SHOW/shift’ |
| 042 · D30 | 신규 · 중 | **그날 우리 걸 누가 봐요?**<br>같은 시간에 쏟아진 티저 사이에서 안준희가 우리 썸네일을 한 번에 찾는다. | 그 이유로 홍보 첫 컷을 고친다. 공개 전이면 내부 미리보기만 교체. | ‘TASK/act_card_teaser’<br>‘POST/check’ |
| 043 · D31 | 신규 · 단 | **일정 좀 알 수 있을까요?**<br>타사 실무자가 먼저 가능한 시간을 묻는다. | 내가 섭외하려던 쪽의 명함을 찾는다. 인지도가 낮으면 출연 문의 대신 합동 리허설 시간 문의. | ‘CHAT/outsiders/senior_tip’<br>‘TASK/ext_meeting’ |
| 044 · D32 | 신규 · 단 | **전화한 사람 맞으세요?**<br>처음 제시한 조건을 되묻자 상대가 다른 멤버 이름을 댄다. | 초청 대상과 단가를 서면 확인한다. 미계약이면 보류 메일만 남기고 출연료는 발생시키지 않는다. | ‘TASK/ext_fee’<br>‘WEEK/meeting’ |
| 045 · D33 | 각색 · 중 | **한 명만 사진이 없어요**<br>개인 팬이 최근 노출 차이를 표로 정리한다. | 실제 공개 건수와 촬영 보류 사유를 분리한다. 항의가 없으면 게시 전 내부 검수로 발견. | ‘INC/compare_post’<br>‘TASK/pr_statement’ |
| 046 · D34 | 각색 · 단 | **누구 이름으로 답할까요?**<br>멤버 개인 해명과 회사 답변 사이에서 당사자가 원하는 선을 확인한다. | 기존 대응과 일치하는 후속 하나만 연결. 미게시라면 다음 촬영 순서를 바꾼다. | ‘PROMISE/company’<br>‘REPLY/T01/team’<br>‘REPLY/T02/team’<br>‘REPLY/T03/team’<br>‘REPLY/T20/team’ |
| 047 · D35 | 신규 · 중 | **미리 쓰는 축하 문구**<br>담당자가 축하용 문안을 먼저 달라고 한다. | 아직 달성하지 않은 기록은 빈칸으로 남긴다. 이미 달성했으면 그날 정확히 누가 먼저 알았는지 묻는다. | ‘MILE/fans’<br>‘MILE/rookie’ |
| 048 · D36 | 각색 · 장 | **오늘 제일 좋았던 데**<br>무대 뒤에서 저장된 순위·팬 수·판매 중 하나를 함께 확인한다. | 달성하면 축하 문구를 읽고, 미달이면 다음에도 할 동작 하나를 고른다. 공연 부진은 해당 공연에서만. | ‘INC/after_stage’<br>‘SHOW/rescue’ |

## 4막 · 우리가 벌써 1년이라고요?

각색 5편 · 신규 7편

| 통권 · 주 | 판정 | 회차와 사건 | 집필 범위와 조건별 처리 | 근거 |
|---|---|---|---|---|
| 049 · D37 | 신규 · 단 | **날짜 없는 파일**<br>첫 연습 영상과 첫 인사 영상을 구분하다가 촬영자가 빠진 이유를 발견한다. | P03 선택에 맞춰 화면 밖 목소리의 주인을 찾는다. 파일이 없으면 당시 파일명으로 기억을 맞춘다. | ‘PRACTICE/day1-practice/film’<br>‘TUT/d1.greet’ |
| 050 · D38 | 각색 · 단 | **원본 보내도 돼요?**<br>옛 영상의 공개 범위를 네 명에게 다시 묻는다. | 허락한 구간만 기념 영상 후보로 표시. 거절 시 같은 구도로 새로 찍되 거절 이유는 묻지 않는다. | ‘승09’<br>‘PROMISE/file’ |
| 051 · D39 | 각색 · 중 | **오늘 처음 오셨어요?**<br>팬이 멤버별로 기억하는 첫인상을 들려준다. | 팬미팅에서 첫 만남을 묻는다. 팬사인회 원문은 해당 기록이 있을 때만 인용하고 미개최면 사전 질문지. | ‘TASK/fan_meeting’<br>‘SERIES/F01’ |
| 052 · D40 | 각색 · 단 | **그날 하고 온 거예요**<br>다시 온 팬이 간직한 물건으로 기억을 바로잡는다. | 재방문 기록이 없으면 멤버의 출입증을 꺼낸다. 팬에게 받은 사진의 공개 여부는 따로 묻는다. | ‘SERIES/F02’<br>‘WEEK/fan-talk’ |
| 053 · D41 | 신규 · 단 | **매니저님 빼고요**<br>넷이 단톡에서 갑자기 대화를 멈춘다. | 누구 생일인지 달력을 뒤지던 내가 잘못 초대된 빈 대화방에서 조용히 나간다. | 독립 |
| 054 · D42 | 신규 · 중 | **다섯 번째 의자**<br>단체 사진을 찍자던 네 명이 의자를 한 개 더 빌린다. | 실제 사진 약속은 원래 상대와 이행한다. 약속이 없다면 삼각대 옆 빈 의자만 보여 준다. | ‘PROMISE/photo’ |
| 055 · D43 | 신규 · 단 | **줄여야 할 한 줄**<br>대표가 기념행사 견적을 돌려보낸다. | 잔고가 빠듯하면 대관 시간을 줄이고 여유가 있으면 추가 촬영의 효용을 따진다. 투자 승인과 분리. | ‘TASK/co_report’<br>‘COMPANY/invest’ |
| 056 · D44 | 신규 · 중 | **빌린 시간 안에**<br>녹화와 생방송 중 줄인 비용으로 가능한 방식을 고른다. | 방송이 어려우면 사내 상영본으로 만든다. P06 때 공개하지 않은 자료는 다시 동의를 받는다. | ‘TASK/field_shoot’<br>‘TASK/pr_fan’ |
| 057 · D45 | 신규 · 중 | **처음엔 좀 무서웠어요**<br>표승재와 진태건이 서로의 첫 연습 태도를 기억한다. | 카메라를 잡던 이유와 예약을 도맡은 이유를 각자 추측한 뒤 본인 답을 듣는다. 기록이 없으면 현재 인터뷰. | ‘TUT/d1.meet’<br>‘PRACTICE/day2-practice/watch’ |
| 058 · D46 | 신규 · 단 | **그때 왜 연락했어요?**<br>남도하와 안준희에게 처음 팀에 남고 싶어진 순간을 묻는다. | 배역을 몰라봤던 반응과 첫 연락 답장을 실제 선택에 맞춘다. 미열람이면 지금 대답을 받는다. | ‘TUT/d2.doha’<br>‘TUT/d1.dm’ |
| 059 · D47 | 각색 · 장 | **입사일을 세어 봤다**<br>대표의 경력증명서 이야기를 듣고 최초 이력서를 찾는다. | P08 구직 앱에서 지원 동기 한 줄을 다시 읽는다. 입사일과 데뷔일은 따로 표시. | ‘SERIES/C01’ |
| 060 · D48 | 각색 · 장 | **정기권 검사합니다**<br>기념일에 팬들이 공개 기록의 빈칸을 메운다. 넷은 내게 역조공을 건넨다. | 안준희가 일주일권의 유효기간을 지적한다. 팬의 표 사진과 내 정기권을 구분하고 미수령이면 의자만 내준다. | ‘SERIES/F13’<br>‘SERIES/F14’<br>‘FIRST/day7’ |

## 5막 · 잘될 줄은 몰랐지

각색 5편 · 신규 7편

| 통권 · 주 | 판정 | 회차와 사건 | 집필 범위와 조건별 처리 | 근거 |
|---|---|---|---|---|
| 061 · D49 | 신규 · 단 | **첫 후임**<br>대표가 일정 공유를 배울 사람을 데려온다. | 승진 여부에 따라 후임 또는 하루 지원 인력. 가르칠 일을 고르다 나도 인수인계 없이 배운 항목을 찾는다. | ‘CAREER/promotion’ |
| 062 · D50 | 신규 · 단 | **나만 아는 말**<br>P02에 받은 문서를 그대로 건넸더니 첫 줄부터 질문이 온다. | ‘늘 가던 곳’을 주소로 고친다. 지원자가 떠났다면 대표가 길을 묻는 전화로 전환. | ‘TUT/d2.office’<br>‘TASK/co_report’ |
| 063 · D51 | 신규 · 중 | **연락처를 바꿨는데**<br>공용 연락처를 안내하고도 개인 전화로 픽업 확인이 온다. | 첫 전화는 받아 주거나 새 담당에 연결한다. 직접 처리한 일만 인계표에 미완료로 남긴다. | ‘TASK/sched_coord’ |
| 064 · D52 | 신규 · 단 | **오늘은 전화가 없네**<br>조용한 단톡을 보고 하루 내내 휴대폰을 확인한다. | 업무 연락이 정리된 뒤 저녁 메뉴 질문만 내게 온다. 연락이 많던 경로는 공지 한 건으로 묶는다. | ‘INC/group_silence’ |
| 065 · D53 | 각색 · 단 | **같이 비는 날**<br>남도하가 두 대본을 놓고 단체 일정부터 확인한다. | 실제 개인 섭외가 없으면 각자 원하는 레슨을 적어 본다. 네 달력에서 겹치는 시간을 찾는다. | ‘SOLO/conflict’<br>‘SERIES/G09’ |
| 066 · D54 | 각색 · 중 | **사진 찍을 날짜**<br>촬영을 끝낸 남도하가 단체 사진 날짜를 먼저 묻는다. | 성사되면 사진을 남기고 불발이면 각자 같은 시각에 찍은 네 장을 합친다. 촬영이 없으면 연습 종료 후. | ‘TASK/sched_coord’<br>‘SERIES/G12’ |
| 067 · D55 | 각색 · 단 | **보증금까지 하면**<br>숙소와 연습실 중 먼저 바꿀 곳을 두고 비용을 펼쳐 놓는다. | 진태건이 이동 시간까지 더한다. 돈이 모자라면 이전 대신 고칠 곳 한 군데를 고른다. | ‘SERIES/H02’<br>‘INC/budget_cut’ |
| 068 · D56 | 신규 · 중 | **이건 버리지 마세요**<br>짐을 분류하다 접이식 의자가 폐기 목록에 들어간다. | 안준희가 의자 밑의 번호를 떼어 챙긴다. 이사하지 않으면 대청소로 처리. | ‘SERIES/H01’<br>‘TASK/train_joint’ |
| 069 · D57 | 각색 · 장 | **앞줄을 비워 둔 이유**<br>표승재가 뒤로 물러서서 후배들이 첫 박자를 찾도록 기다린다. | 회의도 맡아 보겠냐고 묻는다. 후배가 없으면 팀원이 먼저 설명할 때까지 기다리는 연습 장면. | ‘SERIES/G01’ |
| 070 · D58 | 각색 · 단 | **회의록에 남길 이름**<br>표승재가 회의에서 동작을 만든 사람들의 이름을 직접 확인한다. | 안무와 편집 기여를 따로 기록한다. 확정 전에는 초안만 돌리고 내게 빠진 사람을 묻는다. | ‘SERIES/G02’<br>‘PROMISE/credit’ |
| 071 · D59 | 신규 · 중 | **혹시 옮길 생각 있으세요?**<br>타사 실무자가 다음 앨범 일정을 묻다가 내 계약 종료일을 물어본다. | D31 연락처가 있으면 같은 사람, 없으면 공개 채용 담당자. 즉답과 조건표 요청을 구분한다. | 독립 |
| 072 · D60 | 신규 · 장 | **희망 연봉**<br>조건표에 연봉을 쓰다 현재 맡은 일의 범위를 다시 적는다. | 거절했으면 개인 메모에 원하는 근무 조건을 적는다. 실제 연봉 협상과 이직 제안을 분리한다. | ‘CAREER/pay’<br>‘SERIES/C01’ |

## 6막 · 매니저님도 힘드시잖아요

각색 5편 · 신규 7편

| 통권 · 주 | 판정 | 회차와 사건 | 집필 범위와 조건별 처리 | 근거 |
|---|---|---|---|---|
| 073 · D61 | 각색 · 단 | **하나만 더 하자고요?**<br>대표가 귀가 직전에 일정을 더 받을 수 있냐고 묻는다. | 실제 요청이 없으면 다음 달 희망표를 놓고 묻는다. 이동과 분장 시간까지 적어 빈칸을 지운다. | ‘INC/ceo_extra_gig’<br>‘INC/ceo_prerec_streak’ |
| 074 · D62 | 각색 · 단 | **차에서는 좀 잘 수 있잖아**<br>무대를 우선하라는 말에 차에서 보낸 시간을 합쳐 본다. | 내가 예전에 쓴 같은 문장을 찾는다. 추가 일정을 줄이거나 담당을 나누는 두 안을 낸다. | ‘INC/ceo_award_push’<br>‘TASK/sched_coord’ |
| 075 · D63 | 각색 · 중 | **빈자리가 났대요**<br>갑자기 생긴 기회에 진태건이 먼저 가능하다고 답한다. | 진태건의 실제 상태를 확인한다. 방송 제안이 없으면 공개 연습 추가 촬영 요청으로 바꾼다. | ‘INC/act_schedule_cancel’<br>‘INC/variety_offer’ |
| 076 · D64 | 신규 · 장 | **끝나는 시간부터**<br>진태건에게 가능한 종료 시각을 먼저 묻는다. | 기존 선택지에서 가능한 단축·대체·취소를 반영한다. 무리가 없으면 정상 수행 뒤 귀가 시간을 지킨다. | ‘WEEK/rest’<br>‘TASK/sched_rest’ |
| 077 · D65 | 신규 · 단 | **그날 약속 있었는데**<br>추가 일정과 겹친 실제 약속이 있는지 수첩을 확인한다. | 어겼으면 상대에게 먼저 전화하고 지켰으면 놓친 제안을 정리한다. 둘 다 없으면 내가 미룬 개인 약속. | ‘WEEKEND/invite’<br>‘PROMISE/chairs’ |
| 078 · D66 | 각색 · 중 | **다시 잡은 날짜**<br>밀린 약속에 대한 상대의 대답을 듣거나 제안 거절 다음 날을 보낸다. | 거절과 재약속을 모두 허용한다. 아무것도 어기지 않았다면 예정대로 만난 자리에서 안도한다. | ‘REPAIR/chairs’<br>‘HISTORY/chairs’<br>‘SERIES/C03’ |
| 079 · D67 | 각색 · 단 | **저는 반대예요**<br>일정의 근거를 묻던 멤버가 모두 앞에서 반대한다. | 직전 결정의 영향이 큰 사람이 말한다. 이견이 없었다면 다음 주에 같은 방식을 쓸지 묻는다. | ‘INC/guard_check’<br>‘TASK/rel_mediate’ |
| 080 · D68 | 신규 · 단 | **그럼 네가 한번 짜 봐**<br>반대했던 사람이 이동 시간까지 넣은 대안을 가져온다. | 내 안의 장점도 하나 남겨 합친다. 변경이 막힌 일정은 다음 편성에 쓸 메모로 남긴다. | ‘WEEK/mediate’<br>‘TASK/sched_coord’ |
| 081 · D69 | 신규 · 중 | **아까부터 왜 그래요?**<br>평소엔 네 사람 밥을 확인하던 내가 엉뚱한 날의 주문서를 보낸다. | 멤버가 내 식사를 물었을 때 짜증을 냈다가 바로 말을 거둔다. 멤버 결식 사건은 따로 보존. | ‘INC/skip_meal’ |
| 082 · D70 | 신규 · 장 | **제가 뭐 잘못했어요?**<br>퇴근길에 한 사람이 남아 낮에 자기 때문에 화가 났는지 묻는다. | 사과하고 이유를 말할지 내일 다시 이야기할지 선택. 대화를 마치면 그 사람이 다음 연락의 주체가 된다. | 독립 |
| 083 · D71 | 신규 · 중 | **답장 기한이 오늘까지**<br>이직 제안 메일이나 내가 저장한 구직 조건을 다시 연다. | 면담 요청·거절·보류 중 남아 있는 선택만 제시. 이미 거절했다면 현재 회사에 요구할 조건을 정한다. | 독립 |
| 084 · D72 | 신규 · 장 | **저한테는 얘기해 주셔도 돼요**<br>한 사람이 먼저 내 거취를 묻는다. D70 대화 상대를 우선한다. | 직접 알리거나 고민 중이라고 답한다. 거절한 경로는 오래 일하려면 바뀌어야 할 것을 묻는다. 반응은 아래 네 갈래. | 독립 |

## 7막 · 저희끼리 해 볼게요

각색 6편 · 신규 6편

| 통권 · 주 | 판정 | 회차와 사건 | 집필 범위와 조건별 처리 | 근거 |
|---|---|---|---|---|
| 085 · D73 | 신규 · 단 | **내일 하루만**<br>다음 하루의 연락 순서와 긴급 연락 기준을 직접 정한다. | 휴가를 쓸 수 있으면 전일, 아니면 회의 한 시간만 자리를 비운다. 담당자와 네 명이 기준을 확인한다. | ‘TASK/care_leave’<br>‘TASK/sched_coord’ |
| 086 · D74 | 신규 · 단 | **부재중 전화 0통**<br>돌아오니 문제를 처리한 기록이 시간순으로 남아 있다. | 긴급 연락이 실제로 왔다면 그 한 통이 왜 필요했는지 짚는다. 첫 줄은 표승재가 남긴 동선 변경. | 독립 |
| 087 · D75 | 신규 · 중 | **한 발만 뒤로**<br>표승재가 엇갈린 첫 박자를 바로잡으려다 카메라를 다른 사람에게 맡긴다. | D57의 기다리기를 동료에게 적용한다. 이미 원문을 봤다면 재생하지 않고 새 동선만 연습한다. | ‘TASK/act_prep_dance’<br>‘SERIES/G01’ |
| 088 · D76 | 각색 · 단 | **오늘 여기까지**<br>표승재가 지친 팀을 먼저 돌려보낸다. | 추가 연습이 없어도 해결된 구간을 다음 날 영상으로 확인한다. 컨디션이 좋으면 목표 테이크 달성으로 종료. | ‘SERIES/G03’ |
| 089 · D77 | 각색 · 단 | **마지막 거는 못 가요**<br>진태건이 연속 외근 중 마지막 일정만 어렵다고 먼저 말한다. | 가능한 구간은 직접 설명하게 둔다. 외근이 없다면 다음 주 요청서에 귀가 한계를 써 온다. | ‘SERIES/G07’ |
| 090 · D78 | 각색 · 중 | **제 것도 넣었어요**<br>진태건이 다른 사람 일정을 조정하면서 자기 순서를 지키고 왔다. | 리더가 다르면 실제 리더에게 직접 수정안을 보낸다. 빈 시간은 본인의 연습이나 휴식으로 남긴다. | ‘SERIES/G05’<br>‘TASK/sched_coord’ |
| 091 · D79 | 각색 · 단 | **그 질문은 해 주세요**<br>남도하가 삭제된 드라마 질문 하나를 다시 고른다. | 답변 끝에 팀 곡을 들려줄 구간을 직접 제안한다. 재섭외가 없으면 인터뷰 연습으로 전환. | ‘SERIES/G10’ |
| 092 · D80 | 신규 · 장 | **팀 이름부터요**<br>남도하가 개인 현장에서 배역을 알아본 사람에게 먼저 팀을 소개한다. | 방송이 있으면 실제 송출 범위까지만 확인한다. 없으면 길에서 만난 시청자에게 곡명을 알려 준다. | ‘JOB/acting/release’<br>‘SERIES/F07’ |
| 093 · D81 | 각색 · 중 | **그 얘기 빼고요**<br>안준희가 예능에서 반복되는 소재를 빼 달라고 한다. | 대신 준비한 첫 소절을 들려준다. 사전 미팅이 없으면 자체 콘텐츠 질문지에 직접 줄을 긋는다. | ‘SERIES/G15’ |
| 094 · D82 | 각색 · 단 | **두 번째 트랙**<br>안준희가 두 녹음본을 틀고 더 나은 쪽과 이유를 먼저 말한다. | D22에 골랐던 기준을 떠올린다. 녹음 전이면 휴대폰 연습본 두 개로 대체한다. | ‘SERIES/G13’<br>‘SERIES/G14’ |
| 095 · D83 | 신규 · 중 | **회의 시간이 언제예요?**<br>넷이 공연장 도면과 예상 시간을 달라더니 회의에서 나만 빼 둔다. | 확정 전에는 가상 평면도 두 장만 준다. 관객이 입장할 때 보이는 것부터 표시하게 한다. | ‘SHOW/plan’ |
| 096 · D84 | 신규 · 장 | **저희가 짜 봤는데요**<br>표승재는 동선, 진태건은 휴식, 남도하는 소개, 안준희는 첫 소절을 맡아 공연안을 가져온다. | 나는 안전과 비용 중 먼저 검토할 항목을 고른다. 네 사람에게 수정본을 돌려준다. | 독립 |

## 8막 · 데뷔만 시키고 퇴사하겠습니다

각색 3편 · 신규 9편

| 통권 · 주 | 판정 | 회차와 사건 | 집필 범위와 조건별 처리 | 근거 |
|---|---|---|---|---|
| 097 · D85 | 신규 · 단 | **맨 뒤에서도 보여요?**<br>공연장 두 후보에서 마지막 줄 시야를 비교한다. | 소극장에서는 표정, 대형에서는 화면 동선을 점검한다. 졸업 공연 실제 판정 전엔 후보로만 표기. | ‘SHOW/plan’<br>‘END/show’ |
| 098 · D86 | 신규 · 단 | **팔 수 없는 자리**<br>통로와 장비 때문에 판매할 수 없는 좌석에 선을 긋는다. | 여유가 없으면 장식을 줄이고 여유가 있으면 시야를 보완한다. 판매 데이터가 없으면 견적만 쓴다. | ‘SHOW/rescue’<br>‘TASK/co_report’ |
| 099 · D87 | 신규 · 중 | **그때 그 연습실**<br>미납으로 돌아섰던 곳을 다시 지나간다. 이번엔 대표가 먼저 확인증을 보낸다. | 재대관이 없으면 유리문 밖에서 사진만 찍는다. P07을 못 본 저장은 당시 사정을 한 문장으로 전한다. | ‘TUT/d7.exit’<br>‘FIRST/day7’ |
| 100 · D88 | 각색 · 단 | **초대할 사람**<br>멤버별 부탁을 받다가 대표가 명단에 자기 이름까지 적은 이유를 듣는다. | 가족 초대 여부를 확인하고 각자 원하는 연락 방식을 받는다. 좌석과 기존 공연 대본의 표 요청은 따로 둔다. | ‘SERIES/G16’<br>‘SERIES/C08’ |
| 101 · D89 | 신규 · 장 | **저도 드릴 말씀이 있어요**<br>대표에게 향후 역할과 근무 조건을 꺼낸다. | D71의 결정을 반영해 잔류 조건·휴가·인계·직무 조정을 상담한다. 확답은 공연 뒤로 둔다. | ‘CAREER/promotion’<br>‘CAREER/pay’ |
| 102 · D90 | 각색 · 중 | **첫 곡을 놓치지 않게**<br>팬들이 종이 배포를 교대로 맡는다. 나는 기념 영상의 공개 허락을 확인한다. | 공개 모집이 없다면 직원 교대표로 전환한다. 미동의 자료는 빼고 첫 곡 전에 모두 앉을 시간을 확보. | ‘SERIES/F15’<br>‘POST/check’ |
| 103 · D91 | 신규 · 단 | **그때 나 어땠어?**<br>D45와 D46의 인터뷰를 틀고 이번에는 네 사람이 내 첫인상을 말한다. | 당시 실제 선택 하나씩 대조한다. 영상이 없으면 인터뷰 메모를 읽고 틀린 기억을 고친다. | ‘TUT/d1.meet’<br>‘SERIES/F13’ |
| 104 · D92 | 신규 · 단 | **음악 끊어 주세요**<br>첫 박자가 어긋났을 때 네 사람이 먼저 리허설을 멈춘다. | D75의 동선과 D77의 휴식 기준을 적용한다. 사고 기록이 없으면 의도한 중단 연습으로 진행. | ‘INC/stage_mishap’<br>‘INC/live_mistake_dance’ |
| 105 · D93 | 신규 · 중 | **인수인계 최종본**<br>첫 문서와 지금 문서를 겹쳐 보고 주소, 비상 연락, 공개 동의 항목을 확인한다. | 후임이 없어도 공용 문서로 저장한다. 안준희가 적은 ‘매니저님 식사’ 한 줄을 지울지 고른다. | ‘TUT/d2.office’<br>‘TASK/co_report’ |
| 106 · D94 | 신규 · 단 | **빈 월요일**<br>네 사람의 다음 주 일정을 먼저 채우고 내 칸만 비워 둔다. | D13에 빈칸을 물었던 표승재가 이번에는 저장만 누른다. D13 미열람이면 내 달력만 보여 준다. | ‘SERIES/A29’ |
| 107 · D95 | 신규 · 중 | **읽지 않은 메시지 네 개**<br>표승재는 최종 동선, 진태건은 내 귀가편, 남도하는 소개 멘트, 안준희는 좌석 번호를 보낸다. | 네 연락을 한 회차에 묶는다. 첫 답장 상대만 선택하고 나머지도 읽는다. 공연 전 기존 전화와 중복 금지. | 독립 |
| 108 · D96 | 각색 · 장 | **다음 주에도 나오세요?**<br>2주년 공연과 〈한 곡만요〉의 관람 선택·가위바위보 결말을 보존한다. 해당 후일담 뒤 안준희가 묻는다. | 마지막 질문에 매니저의 진로를 고른다. 공연장·첫날·관람 위치별 기록을 따르고 졸업과 재계약을 분리한다. | ‘END/show’<br>‘END/one-song’<br>‘SERIES/F16’<br>‘SERIES/Z01’<br>‘SERIES/Z02’<br>‘SERIES/Z03’<br>‘SERIES/Z04’<br>‘SERIES/Z05’<br>‘SERIES/Z06’<br>‘SERIES/Z07’<br>‘SERIES/Z08’ |

<a id="p10-plan"></a>

## WEEK 10 · 일단 네 명 다 찍어 주세요

2026-12-22 기획안 · [이전 회차와 촬영장 2고](DEBUT-P08-P12.md) · [매니저 독백 기준](../00-bible/03-scenario.md#manager-work-fan)

**네 사람 중 누가 제일 잘 나왔는지 고르느라 바쁜 매니저가 자기 몫으로 제일 먼저 챙길 파일은 한 명도 자르지 않은 사진이다.** P09에서 진태건이 부탁한 사진을 보내는 일까지 한 회차다. 낮에는 표승재와 매니저를 따라가고, 밤에 진태건에게 돌아온다.

| 장면 | 진행과 연출 | 다음 행동 |
|---|---|---|
| 1. 피팅 | 대여 구두 세 켤레. 남도하는 자기 구두를 신는다. 진태건이 바닥에 붙은 사이즈를 확인하고 제 것을 챙긴다. 지난주 사정은 다시 설명하지 않는다. | 대표가 개인 컷 비용을 지운 견적서를 내민다. |
| 2. 첫 착장 | 이미 연결된 [w10 도입과 CG](../game/src/ui/WeeklyStill.ts)를 한 번만 쓴다. ‘그걸 누가 자르는데요’에서 화면을 넘기면 모니터가 보인다. ‘내가 잘라 갖고 싶은 게 벌써 여섯 장이었다.’ | 네 명이 다 나온 첫 착장 원본 한 장은 양쪽 선택에 공통으로 확보할 수 있게 요청한다. |
| 3. 모니터 | 남도하는 자기가 웃었다는 말을 듣고 플래시에 눈을 감은 게 어떻게 찍혔는지 보러 온다. 표승재는 남도하가 눈 감은 세 장을 추려 놓고 “그럼 여기서는요? 저만 보시면.” 하고 다시 묻는다. | 매니저가 대답하려는 순간 사진가가 두 번째 착장을 찍을지 묻는다. |
| 4. 촬영 선택 | 남은 시간은 한 착장 분량이다. 선택 전 개인 사진과 두 번째 단체 사진 중 어느 쪽을 포기하는지 알린다. | A와 B에서 표승재에게 각기 다른 컷을 짚어 준다. |
| 5. 사무실 | 소개서용 네 파일을 만든 뒤 원본을 별도로 연다. 단체 사진에 얼굴이 작게 나온 사람이 없는지 확대하다가 이번에는 구두까지 들어온 컷을 고른다. | 단체 원본이 도착했고 전달이 허용됐다면 진태건이 다시 묻기 전에 먼저 보낸다. |

### 선택에 따른 결과

- **A “두 번째 옷은 빼고요. 한 명씩도 찍어 주세요.”** 첫 착장 단체 사진과 개별 촬영본 네 장. 매니저가 고개를 살짝 돌린 사진을 고르자 표승재가 그대로 따라 한다. 정면을 보라는 사진가 말에 표승재가 매니저 쪽을 먼저 본다.
- **B “두 벌 다 찍을게요. 한 장만 간격 좀 띄워 주실래요?”** 두 착장 단체 사진과 소개서용으로 잘라 쓴 네 장. 표승재가 옆에 붙은 안준희를 조금만 옮기려다 화면 밖으로 보낸다. 퇴근 직전 네 장을 잘라야 하는 건 매니저다.
- 두 선택 모두 네 명을 촬영한다. D24 제안서에서 A는 개인 사진 네 장, B는 두 착장의 단체 사진을 넘겨 보여 준다. 당시 공개 범위를 확인하고 자료가 없으면 기존 대체 자료를 쓴다.

### 밤 LINK · 가족 공유가 허용된 경우의 리딩 예시

> **나**　태건아 이거 맞아?<br>
> **진태건**　네<br>
> **진태건**　저 이거 집에 보내도 돼요?<br>
> **나**　응<br>
> **나**　어머니가 사진 언제 나오냐고 안 물어보셔?<br>
> **진태건**　아직 사진 찍은 거 모르세요<br>
> **나**　왜 얘기 안 했어?<br>
> **진태건**　저번에 제가 찍고 바로 얘기했더니<br>
> **진태건**　엄마가 매주 물어보셔서요
>
> 나는 아까 잘라 놓은 진태건 사진도 한 장 더 보냈다.

### 연결 검수

- 위 예시는 P09의 촬영 후속 메모를 확장한 후보로 한 번만 재생한다. P09 미열람은 “태건아 이거 맞아?” 대신 “오늘 찍은 사진 왔어”로 시작하고 옛 촬영을 전제로 한 문답은 뺀다.
- 사진이 늦으면 당일은 매니저가 수령 예정일을 묻는 데서 닫고, 원본이 도착한 날에만 전송한다. 가족 공유가 보류되면 “아직은 너만 봐. 보내도 되면 내가 얘기해 줄게.”에서 멈춘다. 내부 전달까지 제한되면 파일 전송도 보류한다.
- 외부 촬영이 없으면 사내 테스트로 대체한다. 대여 견적과 사진가 대신 대표가 촬영을 맡고, 옷을 갈아입을 시간과 개별 촬영 시간 중 하나를 고른다. P12 연장 때 회수할 아침 연습 여부는 별도 기록으로 남긴다.
- 한 주 한 편을 유지한다. P11은 평가 전날 귀갓길로 시작한다. 사진 답장을 받았다는 이유로 관계 수치나 평가 결과를 바꾸지 않는다.

## 데뷔가 늦어진 경우

평가일은 기본 내부 day 27·55·83이다. 연장이 결정된 단계에서만 아래 대기 회차를 사용한다. 추가 연장이면 아직 보지 않은 사건과 해당 월 실제 연습 결과로 교체한다. 연장 중 데뷔가 확정되면 남은 대기 회차를 건너뛴다.

| 대기 주 | 기존 원고 | 새 연결 |
|---|---|---|
| 첫 주 | E01 조회수 또는 E02 앵콜 금지, 첫 연장 E03 케이크 맡기신 분 | 인기·본업 중 실제 미달 원인부터 확인. 복합 미달이면 케이크 예약을 바꾸며 다음 목표를 정한다. |
| 둘째 주 | E04 접수 마감 또는 E05 축하 꽃 | 외부 기회나 동기 연락이 없으면 이번 달에 더 할 연습을 한 명씩 제안한다. |
| 셋째 주 | E07 처음 온 전화 | 연장 뒤 첫 제안이 없으면 마지막으로 보낸 소개서에서 바꿀 첫 장을 고른다. |
| 넷째 주 | E06 두 번째 의자, E08 다시 찍은 사진 | E06은 두 번째 평가 직전에만, E08은 재평가 통과 후 데뷔 직전에만 쓴다. 실패하면 사진 약속은 남긴다. |

## 앞선 선택이 돌아오는 지점

- **P07 → D48 → D87 → D95 → D96**. 안준희의 일주일권은 개인 물건이다. 팬 기록에는 공개하지 않는다. 1주년 대사는 “매니저님, 이거 유효기간 지났어요.” “뭐가?” “정기권이요. 일주일짜리였잖아요.” “…….” “근데 일 년을 그냥 들어오셨네.” 미수령이면 “오늘은 제가 자리 맡아 뒀어요.”로 끝낸다.
- **P03·05·06 → D37·38 → D90**. 촬영자·파일 보유·공개 동의를 따로 확인한다. 과거 공개가 새 편집본에 대한 동의까지 뜻하지 않는다. 공개를 거절한 자료는 개인 회상에서만 쓴다.
- **D22 → D65·66 → D82**. 안준희와 한 실제 약속이 있으면 이행·취소·회복 기록에 따라 두 번째 녹음본을 바로 건넬지 먼저 시간을 확인할지 바꾼다. 다른 사람과 한 약속은 당사자에게 돌린다.
- **D59 → D70~72 → D89**. 먼저 알게 될 사람은 D70에서 직접 대화한 상대, 그 기록이 없으면 최근 관련 약속 당사자, 그래도 없으면 플레이어가 고른다. 거취를 공개하지 않았으면 눈치챈 정도로만 반응한다.

| D72 상대 | 그 사람이 먼저 하는 일 | 나중에 돌아오는 장면 |
|---|---|---|
| 표승재 | 본인만 아는 동선 파일을 공용으로 옮긴다. | D93 인계표의 빈 링크를 먼저 고쳐 둔다. |
| 진태건 | 예약을 혼자 다시 맡으려다 당번을 나눈다. | D78 자기 휴식까지 넣은 표를 보낸다. |
| 남도하 | 어떤 조건이면 다음 작품도 같이할 수 있는지 묻는다. | D89 대표에게 전할 조건을 내 말로 다시 쓴다. |
| 안준희 | 다음 주 출근 여부를 농담처럼 묻다가 대답을 기다린다. | D95 정기권 번호만 보내고 마지막 질문을 공연 뒤까지 아낀다. |

## 마지막 공연과 진로 선택

첫 팀 전원 조건을 충족할 때 기존 〈한 곡만요〉를 진행한다. Z01은 완독 뒤, Z02·03은 공연장별, Z04~06은 첫 연습 기록별, Z07·08은 관람 위치별 후보로 둔다. 동시에 열리는 후일담은 기존 순서대로 보존한다. 전원이 아니면 실제 졸업 결과를 먼저 보여 주고 현장에 있는 사람들로 인계 장면을 새로 쓴다. 안준희가 없으면 내가 빈 월요일을 보고 선택한다.

**“매니저님, 다음 주에도 나오세요?”** 아래 네 답은 새 후일담 제안이다. 공연 성적이나 계약 상태를 변경하지 않는다.

| 선택지 | 마지막 화면 |
|---|---|
| 월요일 몇 시까지 가면 되는데? | 잔류. 이번엔 네 사람이 작성한 일정표가 먼저 도착한다. |
| 나 다음 주는 휴가야. | 휴식 후 복귀. 진태건이 복귀일만 확인하고 업무 연락을 당번에게 돌린다. |
| 이제 너희끼리 해 봐야지. | 퇴사. 공용 문서의 관리자를 바꾸고 내 이름으로 공연 초대장을 받는다. |
| 그건 대표님이랑 얘기 좀 해 보고. | 역할 협의. 월요일 첫 일정에 대표와의 면담만 남긴다. |

## 제작 순서와 검수

1. P08~12와 연장 대체 장면을 먼저 쓴다. P05 보관, P06 자료 제한, P07 정기권 수령 여부를 바꿔 첫 평가 통과와 연장 저장을 모두 확인한다.
2. D48·72·96의 대사와 선행 기록을 먼저 확정한다. 이후 각 막을 순서대로 집필한다. 기획상 필요한 물건·연락·진로 기록은 실제 저장 키 존재를 확인한 뒤 연결한다.
3. 첫 정산 0원, 개인 활동 없음, 첫 컴백 지연, 팬 행사 없음, 약속 없음에서도 해당 주를 넘길 수 있어야 한다. 재접속 시 이미 받은 보상과 이미 읽은 대화가 반복되면 안 된다.
4. 소극장·대형, 첫 연습 기록 유무, 객석·무대 옆, 네 진로를 교차 검수한다. 공연 다음 날 후일담이 있어도 109번째 필수 주를 만들지 않는다.

## 원본 대조 색인

원본 ID를 누르면 기준 커밋의 파일이 열린다. 조건은 사건 색인의 요약이다. 추첨·대화 양식은 해당 주 발생을 보장하지 않는다. E01~08은 대기 회차 전용으로 본표 집계에서 제외했다.

| 원본 ID | 종류 · 원제 | 원본 시점과 조건 |
|---|---|---|
| [CAREER/pay](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/src/core/manager-career.ts) | 회사 운영 · 연봉 협상 | 조건 발생 · 협상 가능 조건 확인 |
| [CAREER/promotion](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/src/core/manager-career.ts) | 회사 운영 · 매니저 승진 심사 | 월말 · 승진 자격 검토 및 미처리 심사 확인 |
| [CHAT/arcs/arc_money](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/chat.json) | 연속 대화 · 혹시 정산은 언제쯤 나옵니까? | 조건 발생 · 대화 양식 · 실제 호출 조건은 원본 확인 |
| [CHAT/arcs/arc_quit](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/chat.json) | 연속 대화 · 혹시 연습생을 그만둔 사람들은 어떻게 지내는지 아십니까? | 조건 발생 · 대화 양식 · 실제 호출 조건은 원본 확인 |
| [CHAT/outsiders/senior_rumor](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/chat.json) | 외부 연락 · 노바 레이블 쪽 얘기 들었어? 다음 달에 신인 하나 더 낸대. 겹 | 조건 발생 · outsider · rumor · senior · day |
| [CHAT/outsiders/senior_tip](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/chat.json) | 외부 연락 · 방송국 쪽 담당 바뀌었어. 새 사람은 대기실 매너 엄청 따진다. | 데뷔 후 · outsider · rumor · senior · day |
| [CHAT/outsiders/trainer_tired](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/chat.json) | 외부 연락 · {이름} 오늘 동작이 다 반 박자 늦어. 잠 못 잔 거 아니야? | 조건 발생 · outsider · skill · trainer · day |
| [CHAT/outsiders/writer_offer](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/chat.json) | 외부 연락 · 안녕하세요, 예능 작가입니다. {그룹} 멤버 한 명 섭외 가능할까 | 데뷔 후 · outsider · work · writer · day |
| [COMPANY/invest](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/src/core/company.ts) | 회사 운영 · 투자 제안 | 조건 발생 · 재무 제안 생성 시 |
| [END/one-song](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/one-song.json) | 주요 사건 · 한 곡만요 | 졸업 · 기념 공연일 도달·첫 팀 전원 · 공연장 및 첫날 기록별 분기 |
| [END/show](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/src/core/group-level.ts) | 졸업 · 졸업 공연 | 데뷔 +672일 이후 · 기념일 도달 · 공연 미확정 · 최고 레벨이면 대형 |
| [FIRST/day5](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/day5.json) | 첫 주 연락 · 금요일 댓글 확인 | DAY 33 ~ DAY 34 · WEEK 05 · 첫 인사 게시와 댓글 두 개 확인 |
| [FIRST/day6](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/day6.json) | 첫 주 연락 · 토요일 점심 투표 | DAY 41 · WEEK 06 · 토요일 개인 일정 전 |
| [FIRST/day7](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/day7.json) | 첫 주 연락 · 일요일 저녁 답장 | DAY 49 · WEEK 07 · 일요일 개인 일정 후 |
| [HISTORY/chairs](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/fandom-attitude.json) | 관계 변화 · 연습 끝나고 준희랑 앉아 있기 · 다음 반응 | 조건 발생 · 해당 멤버가 실제로 마친 약속 최근 2건 · 마지막 이행과 회복 행동 확인 |
| [INC/act_fan_obsess](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/incidents.json) | 돌발·요청 · 반응만 보는 밤 | 활동기 · 멤버 · system · 조건 판정 및 추첨 |
| [INC/act_schedule_cancel](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/incidents.json) | 돌발·요청 · 오늘 무대, 설 수 있을까 | 활동기 · 현장 · dm · 조건 판정 및 추첨 |
| [INC/after_stage](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/incidents.json) | 돌발·요청 · 무대가 끝난 대기실 | 데뷔 후 · 현장 · system · 조건 판정 및 추첨 |
| [INC/budget_cut](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/incidents.json) | 돌발·요청 · 경영지원팀 메일: 연습실 줄이기 | 조건 발생 · 회사 · mail · 조건 판정 및 추첨 |
| [INC/ceo_award_push](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/incidents.json) | 돌발·요청 · 대표 메일: 무대는 무조건 | 데뷔 후 · 대표 지시 · 회사 · mail · 조건 판정 및 추첨 |
| [INC/ceo_extra_gig](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/incidents.json) | 돌발·요청 · 대표 메일: 행사 추가 | 데뷔 후 · 대표 지시 · 회사 · mail · 조건 판정 및 추첨 |
| [INC/ceo_prerec_streak](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/incidents.json) | 돌발·요청 · 대표 메일: 사녹은 다 간다 | 활동기 · 대표 지시 · 회사 · mail · 조건 판정 및 추첨 |
| [INC/ceo_push_one](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/incidents.json) | 돌발·요청 · 대표 메일: 한 명 밀어주기 | 데뷔 후 · 대표 지시 · 회사 · mail · 조건 판정 및 추첨 |
| [INC/compare_post](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/incidents.json) | 돌발·요청 · 모니터링: 멤버 비교 글 | 조건 발생 · 멤버 · news · 조건 판정 및 추첨 |
| [INC/eval_eve](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/incidents.json) | 돌발·요청 · 평가 전날 밤 | 데뷔 전 · 멤버 · dm · 조건 판정 및 추첨 |
| [INC/fan_letter](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/incidents.json) | 돌발·요청 · 팬레터 묶음 | 조건 발생 · 팬 · mail · 조건 판정 및 추첨 |
| [INC/good_review](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/incidents.json) | 돌발·요청 · 모니터링: 직캠 반응 | 조건 발생 · 기사 · news · 조건 판정 및 추첨 |
| [INC/group_silence](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/incidents.json) | 돌발·요청 · 단톡이 조용하다 | 조건 발생 · 쌍 · group · 조건 판정 및 추첨 |
| [INC/guard_check](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/incidents.json) | 돌발·요청 · 일정 근거를 묻는 톡 | 조건 발생 · 멤버 · dm · 조건 판정 및 추첨 |
| [INC/hair_shop](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/incidents.json) | 돌발·요청 · 새벽 숍 | 데뷔 후 · 현장 · system · 조건 판정 및 추첨 |
| [INC/live_mistake_dance](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/incidents.json) | 돌발·요청 · 라이브 실수: 동선 | 데뷔 후 · 현장 · dm · 조건 판정 및 추첨 |
| [INC/name_search](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/incidents.json) | 돌발·요청 · 새벽의 검색창 | 데뷔 후 · 멤버 · system · 조건 판정 및 추첨 |
| [INC/part_dispute](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/incidents.json) | 돌발·요청 · 파트 분배 신경전 | 조건 발생 · 쌍 · group · DAY 3 이후 · 조건 판정 및 추첨 |
| [INC/settle_q](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/incidents.json) | 돌발·요청 · 정산 질문 | 조건 발생 · 멤버 · dm · DAY 4 이후 · 조건 판정 및 추첨 |
| [INC/sick](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/incidents.json) | 돌발·요청 · 아프다는 톡 | 조건 발생 · 멤버 · dm · 조건 판정 및 추첨 |
| [INC/skip_meal](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/incidents.json) | 돌발·요청 · 거른 점심 | 조건 발생 · 멤버 · system · 조건 판정 및 추첨 |
| [INC/stage_mishap](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/incidents.json) | 돌발·요청 · 현장: 리허설 사고 | 조건 발생 · 현장 · dm · 조건 판정 및 추첨 |
| [INC/variety_offer](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/incidents.json) | 돌발·요청 · 예능 작가 메일: 빈자리 | 조건 발생 · 현장 · mail · 조건 판정 및 추첨 |
| [JOB/acting/cast](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/project-casting.json) | 개인 활동 · 연기 · 섭외 | 조건 발생 · 제안 및 후보 확인 |
| [JOB/acting/fan](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/project-fandom.json) | 팬덤 · 연기 · 공개 후 반응 | 조건 발생 · 공개 후 1일 · 2명 이상 · 인지도와 최근 35일 연속 공개 여부 |
| [JOB/acting/release](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/project-release.json) | 개인 활동 · 연기 · 공개 | 조건 발생 · 현장 판정 후 5일 · 성과 등급 고정 |
| [JOB/acting/reply](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/fandom-response.json) | 팬덤 · 연기 · 대응 | 조건 발생 · 해당 팬덤 대응 안건 확인 |
| [MILE/deposit](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/src/ui/milestones.ts) | 주요 사건 · 첫 입금 | 조건 발생 · 월말 정산서 전부 처리 · 첫 양수 지급 멤버 존재 |
| [MILE/fans](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/src/ui/milestones.ts) | 주요 사건 · 팬 1만 돌파 | 조건 발생 · 코어와 라이트 팬 합계 첫 상향 돌파 |
| [MILE/rookie](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/src/ui/milestones.ts) | 주요 사건 · 신인상 | 조건 발생 · 미열람 V 어워즈 결과에 신인상 포함 |
| [MONTH/grade](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/src/ui/reveal-flow.ts) | 주요 사건 · 월말 유형 공개 | 월말 · 이전 유형에 없던 배지 획득 · 월말 보고서 닫기 |
| [POST/check](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/src/core/wordReview.ts) | POST · 게시 전 검수 | 조건 발생 · 원고·검수 대상과 단서 확인 |
| [PRACTICE/day1-practice/film](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/day1-practice.json) | 연습 진행 · 1일차 연습 · film | DAY 1 · 연습 단계별 대사 묶음 |
| [PRACTICE/day2-practice/watch](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/day2-practice.json) | 연습 진행 · 2일차 연습 · watch | DAY 2 · 연습 단계별 대사 묶음 |
| [PROMISE/chairs](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/fandom-promise.json) | 약속 · 연습 끝나고 준희랑 앉아 있기 | 조건 발생 · 후속 답장과 당사자 일치 · 예약 +0일 |
| [PROMISE/chorus](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/fandom-promise.json) | 약속 · 초 세지 않고 후렴 부르기 | 조건 발생 · 후속 답장과 당사자 일치 · 예약 +0일 |
| [PROMISE/company](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/fandom-promise.json) | 약속 · 회사 명의로 답변 보내기 | 조건 발생 · 후속 답장과 당사자 일치 · 예약 +0일 |
| [PROMISE/credit](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/fandom-promise.json) | 약속 · 편집 크레딧 확인 | 조건 발생 · 후속 답장과 당사자 일치 · 예약 +0일 |
| [PROMISE/file](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/fandom-promise.json) | 약속 · 편집실에 원본 확인하기 | 조건 발생 · 후속 답장과 당사자 일치 · 예약 +0일 |
| [PROMISE/photo](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/fandom-promise.json) | 약속 · 연습 끝나고 단체 사진 | 조건 발생 · 후속 답장과 당사자 일치 · 예약 +0일 |
| [REPAIR/chairs](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/fandom-repair.json) | 관계 회복 · 연습 끝나고 준희랑 앉아 있기 · 회복 | 조건 발생 · 약속 취소 후 1일 경과 |
| [REPLY/T01/team](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/fandom-reply.json) | 팬덤 후속 · T01 · team 후일담 | 조건 발생 · 대응 +1일 아침 · 마지막 메시지 도착·미답변·멤버 재적 확인 |
| [REPLY/T02/team](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/fandom-reply.json) | 팬덤 후속 · T02 · team 후일담 | 조건 발생 · 대응 +1일 아침 · 마지막 메시지 도착·미답변·멤버 재적 확인 |
| [REPLY/T03/team](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/fandom-reply.json) | 팬덤 후속 · T03 · team 후일담 | 조건 발생 · 대응 +3일 아침 · 마지막 메시지 도착·미답변·멤버 재적 확인 |
| [REPLY/T20/team](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/fandom-reply.json) | 팬덤 후속 · T20 · team 후일담 | 조건 발생 · 대응 +1일 아침 · 마지막 메시지 도착·미답변·멤버 재적 확인 |
| [RIVAL/nova](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/first-cast.json) | 라이벌 · 라이벌 선데뷔 | DAY 49 · 고정 팀 진행 · 우리 데뷔일과 독립 |
| [SERIES/A04](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 앨범 비하인드 · 네 표 | 조건 발생 · 회의 · 우정 테마 |
| [SERIES/A29](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 앨범 비하인드 · 비어 있는 월요일 | 조건 발생 · 공백기 진입 · 표승재 |
| [SERIES/C01](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 회사 운영 · 경력증명서 | 조건 발생 · 데뷔 후 · 대표실 |
| [SERIES/C03](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 회사 운영 · 비 예보 | 조건 발생 · 외부 제안 거절 뒤 · 다음 날 |
| [SERIES/C08](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 회사 운영 · 전화 돌리기 | 조건 발생 · 2주년 공연 전 · 명단 확정 직전 |
| [SERIES/E01](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 재평가 · 조회수 | 조건 발생 · 첫 평가 인기만 미달 · 공개 연습 영상 있음 · 47회는 극중 고정 예시 |
| [SERIES/E02](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 재평가 · 앵콜 금지 | 조건 발생 · 첫 평가 본업만 미달 |
| [SERIES/E03](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 재평가 · 케이크 맡기신 분 | 조건 발생 · 첫 연장 확정 |
| [SERIES/E04](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 재평가 · 접수 마감 | 조건 발생 · 인기 부족 · 외부 기회 카드 존재 |
| [SERIES/E05](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 재평가 · 축하 꽃 | 조건 발생 · L02 동기 데뷔 축하 연락 후 · 재평가 대기 |
| [SERIES/E06](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 재평가 · 두 번째 의자 | 조건 발생 · 두 번째 평가 직전 |
| [SERIES/E07](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 재평가 · 처음 온 전화 | 조건 발생 · 연장 뒤 첫 외부 제안 · 수락 전 |
| [SERIES/E08](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 재평가 · 다시 찍은 사진 | 조건 발생 · 재평가 통과 · 데뷔 직전 |
| [SERIES/F01](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 팬덤 · 네 명 다 | 조건 발생 · 첫 팬사인회 · 여름밤 |
| [SERIES/F02](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 팬덤 · 목에 걸고 왔다 | 조건 발생 · F01 이후 다음 팬사인회 · 같은 팬 참석 |
| [SERIES/F03](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 팬덤 · 한 장만 먼저 | 조건 발생 · 촬영 허용 공개 행사 · AFTERGLOW |
| [SERIES/F04](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 팬덤 · 자르지 않은 쪽 | 조건 발생 · F03 공개 유지 · 원본 게시 동의 |
| [SERIES/F05](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 팬덤 · 첫차 | 조건 발생 · 공개 사전 녹화 공지 · 야간 |
| [SERIES/F06](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 팬덤 · 여섯 명 | 조건 발생 · F05 뒤 · 현장 출석 |
| [SERIES/F07](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 팬덤 · 수영부 선배 | 조건 발생 · 남도하 공개 직캠 유입 |
| [SERIES/F08](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 팬덤 · 엄마 폴더 | 조건 발생 · F07 이후 · 추천 영상 재생 가능 |
| [SERIES/F13](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 팬덤 · 빈칸 | 조건 발생 · 첫 데뷔 기념일 · 공개 자료만 |
| [SERIES/F14](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 팬덤 · 한 줄 추가 | 조건 발생 · F13 이후 · 표 사진 공개 허용 |
| [SERIES/F15](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 팬덤 · 교대 시간 | 조건 발생 · 2주년 프로젝트 · 공개 모집 |
| [SERIES/F16](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 팬덤 · 첫 곡 | 조건 발생 · F15 뒤 · 2주년 공연 종료 |
| [SERIES/G01](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 성장 기록 · 앞줄을 비워 둔 이유 | 조건 발생 · 2년 차 표승재 · 첫 안무 지도 |
| [SERIES/G02](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 성장 기록 · 뒷면의 이름 | 조건 발생 · 2년 차 표승재 · 안무 크레딧 확정 |
| [SERIES/G03](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 성장 기록 · 그만하자 | 조건 발생 · 2년 차 표승재 · 단체 연습 막판 |
| [SERIES/G05](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 성장 기록 · 늦은 출근 | 조건 발생 · 2년 차 진태건 · 리더 일정 조정 |
| [SERIES/G07](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 성장 기록 · 절반만 | 조건 발생 · 2년 차 진태건 · 연속 외근 제안 |
| [SERIES/G09](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 성장 기록 · 읽지 않은 두 장 | 조건 발생 · 2년 차 남도하 · 개인 작품 선택 |
| [SERIES/G10](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 성장 기록 · 질문 하나 | 조건 발생 · 2년 차 남도하 · 인터뷰 재섭외 |
| [SERIES/G12](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 성장 기록 · 단체 사진 날짜 | 조건 발생 · 2년 차 남도하 · 작품 촬영 종료 |
| [SERIES/G13](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 성장 기록 · 한 번만 더 | 조건 발생 · 2년 차 안준희 · 녹음 |
| [SERIES/G14](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 성장 기록 · 두 번째 트랙 | 조건 발생 · 2년 차 안준희 · 첫 소절 비교 |
| [SERIES/G15](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 성장 기록 · 그 얘기 빼고요 | 조건 발생 · 2년 차 안준희 · 예능 사전 미팅 |
| [SERIES/G16](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 성장 기록 · 동생 자리 | 조건 발생 · 2년 차 안준희 · 가족 초대 · 응원 자막이 있는 공연 |
| [SERIES/H01](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 공백기 생활 · 단체방 | 조건 발생 · 숙소 방문 |
| [SERIES/H02](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 공백기 생활 · 보증금 | 조건 발생 · 대청소 |
| [SERIES/Z01](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 공연 후일담 · 사진 12,846장 | 조건 발생 · 〈한 곡만요〉 완독 뒤 · 공통 · 대기실 |
| [SERIES/Z02](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 공연 후일담 · 맨 뒷줄 | 조건 발생 · 소극장 · 철수 중 |
| [SERIES/Z03](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 공연 후일담 · 시차 | 조건 발생 · 대형 공연장 · 모니터 회수 전 |
| [SERIES/Z04](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 공연 후일담 · 발끝까지 | 조건 발생 · 첫 연습 개인 영상 보유 · 공연 다음 날 |
| [SERIES/Z05](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 공연 후일담 · 왼발 | 조건 발생 · 첫 연습 왼발 피드백 · 공연 뒤 의상 반납 |
| [SERIES/Z06](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 공연 후일담 · 처음 들은 날 | 조건 발생 · 첫 연습 답변 기록 없음 · 공연 뒤 |
| [SERIES/Z07](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 공연 후일담 · 분실물 | 조건 발생 · 객석 관람 선택 · 공연 뒤 |
| [SERIES/Z08](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/series-154.json) | 공연 후일담 · 통로를 비워 주세요 | 조건 발생 · 무대 옆 관람 선택 · 철수 막바지 |
| [SHOW/meeting](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/src/core/concept.ts) | 주요 사건 · 콘셉트 회의 | 컴백 준비 · 컴백 준비 회의 진입 |
| [SHOW/plan](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/src/core/shows.ts) | 주요 사건 · 콘서트 예약 | 조건 발생 · 공연장·일정·공연안 판정 |
| [SHOW/rescue](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/src/core/shows.ts) | 주요 사건 · 공연 흥행 부진 | 조건 발생 · 공연일 이내 · 부진 판정 · 구제책 미사용 |
| [SHOW/shift](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/src/core/activity.ts) | 주요 사건 · 컴백 일정 조정 | 조건 발생 · 일정 변경 제안 가능 시 |
| [SOLO/conflict](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/src/core/solo-career.ts) | 개인 활동 · 개인 일정과 팀 일정 중복 | 조건 발생 · 멤버 일정 중복 시 가능한 조정안 조회 |
| [TASK/act_card_dance_extra](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/activity.json) | 업무 · 안무 보충 | 컴백 준비 · 활동 · 준비 3~4주차 카드 |
| [TASK/act_card_part](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/activity.json) | 업무 · 파트 분배 의견 | 컴백 준비 · 활동 · 준비 1~2주차 카드 |
| [TASK/act_card_song](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/activity.json) | 업무 · 곡 고르기 의견 | 컴백 준비 · 활동 · 준비 1~2주차 카드 |
| [TASK/act_card_teaser](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/activity.json) | 업무 · 티저 반응 보기 | 컴백 준비 · 활동 · 준비 5~6주차 카드 |
| [TASK/act_prep_dance](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/activity.json) | 업무 · 안무 연습 | 컴백 준비 · 활동 · 준비 3~4주차 고정 |
| [TASK/act_prep_record](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/activity.json) | 업무 · 녹음 | 컴백 준비 · 활동 · 준비 3~4주차 고정 |
| [TASK/act_prerec](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/activity.json) | 업무 · 음방 사전녹화 | 활동기 · 활동 |
| [TASK/care_clinic](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tasks.json) | 업무 · 병원 동행 | 조건 발생 · 컨디션 |
| [TASK/care_dinner](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tasks.json) | 업무 · 회식 | 조건 발생 · 관계 |
| [TASK/care_leave](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tasks.json) | 업무 · 짧은 휴가 | 조건 발생 · 컨디션 |
| [TASK/co_ceo](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tasks.json) | 업무 · 대표 면담 | 조건 발생 · 회사 |
| [TASK/co_report](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tasks.json) | 업무 · 보고서 작성 | 조건 발생 · 회사 |
| [TASK/ext_fee](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tasks.json) | 업무 · 출연료 협상 | 데뷔 후 · 대외 |
| [TASK/ext_meeting](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tasks.json) | 업무 · 섭외 미팅 | 조건 발생 · 대외 |
| [TASK/fan_meeting](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tasks.json) | 업무 · 팬미팅 | 조건 발생 · 현장 |
| [TASK/field_escort](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tasks.json) | 업무 · 현장 동행 | 조건 발생 · 현장 · 주간 블록 방송국 동행 · DAY 1부터 · 들어온 제안으로 열림 |
| [TASK/field_shoot](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tasks.json) | 업무 · 그룹 촬영 관리 | 조건 발생 · 현장 · 주간 블록 화보 촬영 · DAY 1부터 · 들어온 제안으로 열림 |
| [TASK/pr_fan](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tasks.json) | 업무 · 팬 소통 방송 | 조건 발생 · 여론 · 주간 블록 라이브 방송(live) · DAY 1부터 |
| [TASK/pr_monitor](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tasks.json) | 업무 · 모니터링 정리 | 조건 발생 · 여론 |
| [TASK/pr_statement](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tasks.json) | 업무 · 대응 문안 | 조건 발생 · 여론 |
| [TASK/prod_session](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tasks.json) | 업무 · 작업실 | 조건 발생 · 실력 · 주간 블록 작업실(lead) · 공백기 · 작업 중인 곡이 있을 때 / 주간 블록 작업실(partner) · 공백기 · 작업 중인 곡이 있을 때 |
| [TASK/rel_mediate](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tasks.json) | 업무 · 갈등 중재 | 조건 발생 · 관계 |
| [TASK/sched_coord](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tasks.json) | 업무 · 일정 조율 | 조건 발생 · 일정 |
| [TASK/sched_rest](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tasks.json) | 업무 · 휴일 배정 | 조건 발생 · 일정 |
| [TASK/train_joint](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tasks.json) | 업무 · 합동 연습 | 조건 발생 · 실력 |
| [TUT/d1.dm](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tutorial-scenes.json) | 주간 프롤로그 · 첫날 밤 | DAY 1 · night · 해당 순서 도달 |
| [TUT/d1.greet](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tutorial-scenes.json) | 주간 프롤로그 · WEEK 03 · 첫 단체 인사 | DAY 15 · morning · 해당 순서 도달 |
| [TUT/d1.group](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tutorial-scenes.json) | 주간 프롤로그 · 연습실 (5) | DAY 1 · night · 해당 순서 도달 |
| [TUT/d1.meet](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tutorial-scenes.json) | 주간 프롤로그 · WEEK 01 · 첫 만남 | DAY 1 · intro · 해당 순서 도달 |
| [TUT/d1.pro-a](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tutorial-scenes.json) | 주간 프롤로그 · 일신기획 | DAY 1 · prologue · 해당 순서 도달 |
| [TUT/d2.doha](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tutorial-scenes.json) | 주간 프롤로그 · WEEK 04 · 오후 | DAY 22 · morning · 도하와 드라마 이야기 선택 |
| [TUT/d2.junhee](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tutorial-scenes.json) | 주간 프롤로그 · WEEK 02 · 퇴근 전 | DAY 8 · night · 해당 순서 도달 |
| [TUT/d2.morning](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tutorial-scenes.json) | 주간 프롤로그 · WEEK 02 · 아침 | DAY 8 · morning · 해당 순서 도달 |
| [TUT/d2.office](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tutorial-scenes.json) | 주간 프롤로그 · WEEK 02 · 사무실 | DAY 8 · morning · 해당 순서 도달 |
| [TUT/d3.files](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tutorial-scenes.json) | 주간 프롤로그 · WEEK 03 · 낮 | DAY 15 · morning · 해당 순서 도달 |
| [TUT/d3.night](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tutorial-scenes.json) | 주간 프롤로그 · WEEK 03 · 저녁 | DAY 15 · night · seen:d3.files |
| [TUT/d3.none](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tutorial-scenes.json) | 주간 프롤로그 · WEEK 02 · 아침 | DAY 9 · morning · !ans:time&!ans:front |
| [TUT/d3.time-a](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tutorial-scenes.json) | 주간 프롤로그 · WEEK 02 · 아침 | DAY 9 · morning · ans:time&!done&roomok |
| [TUT/d3.time-b](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tutorial-scenes.json) | 주간 프롤로그 · WEEK 02 · 아침 | DAY 9 · morning · ans:time&!done&!roomok |
| [TUT/d4.group](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tutorial-scenes.json) | 주간 프롤로그 · WEEK 04 · 단톡 | DAY 22 · night · seen:d4.morning |
| [TUT/d4.morning](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tutorial-scenes.json) | 주간 프롤로그 · WEEK 04 · 아침 | DAY 22 · morning · 해당 순서 도달 |
| [TUT/d5.internal](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tutorial-scenes.json) | 주간 프롤로그 · WEEK 05 · 내부 자료 | DAY 33 · night · !fan:team&seen:d5.office |
| [TUT/d5.office](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tutorial-scenes.json) | 주간 프롤로그 · WEEK 05 · 사무실 | DAY 33 · morning · 해당 순서 도달 |
| [TUT/d5.react-tired](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tutorial-scenes.json) | 주간 프롤로그 · WEEK 05 · 댓글 | DAY 33 · night · react:tired |
| [TUT/d6.doha](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tutorial-scenes.json) | 주간 프롤로그 · WEEK 06 · 사무실 | DAY 41 · morning · dohaask |
| [TUT/d6.pick](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tutorial-scenes.json) | 주간 프롤로그 · WEEK 06 · 선택 | DAY 41 · morning · 해당 순서 도달 |
| [TUT/d6.visit](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tutorial-scenes.json) | 주간 프롤로그 · WEEK 06 · 사무실 | DAY 41 · morning · 해당 순서 도달 |
| [TUT/d7.exit](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tutorial-scenes.json) | 주간 프롤로그 · WEEK 07 · 현관 | DAY 49 · morning · 대관 답변 후 · 미납으로 연습실 입장 거절 회상 |
| [TUT/d7.report](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/tutorial-scenes.json) | 주간 프롤로그 · WEEK 07 · 아침 | DAY 49 · morning · 해당 순서 도달 |
| [WEEK/fan-talk](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/weekly-missions.json) | 주간 미션 · 팬 소통 | 주간 · 3주차부터 후보 · 팬덤 · 팬 소통 방송 제안 |
| [WEEK/mediate](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/weekly-missions.json) | 주간 미션 · 갈등 중재 | 주간 · 3주차부터 후보 · 멤버 관리 · 실제 갈등이 있는 당사자 |
| [WEEK/meeting](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/weekly-missions.json) | 주간 미션 · 섭외 미팅 | 주간 · 3주차부터 후보 · 대외 활동 · 섭외 미팅 제안 |
| [WEEK/rest](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/weekly-missions.json) | 주간 미션 · 회복 | 주간 · 2주차 고정 · 3주차부터 후보 · 멤버 관리 · 서로 다른 이틀 가능 |
| [WEEKEND/invite](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/src/core/weekend.ts) | 주말 · 주말 약속 | 주말 · 약속 제안과 응답 확인 |
| [승09](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/duo.json) | 조합극 · 원본 좀 보내 줘 | 데뷔 +16일 ~ +671일 · DAY 8 이후 평일 · 편집 또는 연습 · 참여·결원·당일 기록 확인 |
| [준04](https://github.com/360-degree-parallax/debut/blob/fb3e847cb98e4f235b11d05673b6d39ef99385ca/game/data/duo.json) | 조합극 · 저 몇 초예요? | 데뷔 +100일 ~ +671일 · DAY 8 이후 평일 · 연습 · 참여·결원·당일 기록 확인 · 두 사람의 체력 확인 |

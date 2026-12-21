# 첫 주 후속과 LINK 1차 검수 · 2026-12-21

[인물 기준](../00-bible/02-character.md) · [집필 기준](../00-bible/03-scenario.md) · [사건 색인](../04-scenario/event-map.json)

첫 주 토요일 투표에서 도하·준희의 승재 대상 종결어미를 교정했다. 메뉴, 투표자, 발신자와 순서는 유지했다. 축약판은 tutorial-b.ts에서 d2.office 앞 61줄을 b.handover로 분리한다. 기본 사무실 장면에서는 생략되므로 별도 진입과 미열람 경로는 실제 플레이로 확인한다. 강제 노출 변경은 없다.

## 검수 범위

개인 76, 외부 18, 단체 30, 통화 9, 연속 5, 상태 4, 전용 사건 28, 승재 2, 주간 1. 173개 ID와 원본을 대조했다. 아래는 먼저 발견한 문제와 다음 확인 사항이다. 빈 판정은 통과를 뜻하지 않는다. 선택지별 실제 플레이와 전체 문장 교정은 남아 있다.

- chat.ts의 styleOf는 text/voice.ts의 register를 따른다. 첫 팀은 공통 합쇼 변형이 있다는 이유만으로 오류로 판정하지 않는다. 직접 작성된 대사는 별도로 확인한다.
- core/seungjae.ts의 lineFor는 인물 이름으로 발신자를 찾고 sendFollow는 승재 방에 보낸다. 첫 장면은 단체방이고 후속은 개인방이다.
- chat.ts의 공통 사연 후보는 각 멤버에 대해 def.start를 확인한다. arc_money는 minDay 10과 stage 1만 지정한다. 태건은 누나 둘을 둔 막내다.
- 준익 관계 자료 R-junik-001~002처럼 같은 사건에서 팬이 실제 본 것과 멤버가 추측한 것을 구분한다. 첫 주 금요일 댓글의 작성자 오해를 비교 기준으로 삼는다.

## 우선 검수와 보존 후보

- **seungjae_shoot_role** P0 · 도하→승재 “형, 아직 안 정했어요. 형이 할래요?”로 존대. defer의 “알겠습니다”도 “네. 제 차례만 알려 주세요.”로 조정.
- **seungjae_center_take** P0 · one_more 후속은 승재 개인방이다. “매니저님, 이번엔 도하한테 제 것 좀 골라 달라고 해도 돼요?”로 수신자를 맞춘다.
- **arc_money** P0 · 2화의 동생 학원비 전제. 막내 태건에게도 배정 가능하다. 가족 정보가 맞는 멤버로 제한하거나 가족 공통 사정으로 교체한다.
- **ceo_praise** P1 · “감사합니다. 사장님 덕분입니다”의 호칭을 대표님으로 통일한다.
- **sl_bad_night** P1 · “괜찮다고 해 줘요. 그냥.”의 앞뒤에서 무엇을 망쳤다고 느꼈는지 확인한다. 단독 노출 시 사건을 한 가지 짚는다.
- **mem_ignored** P1 · “그때 일”의 대상이 이전 선택에서 유일하게 특정되는지 확인한다.
- **g_bday_secret** P1 · 다음 주 생일이라는 말과 실제 멤버 생일·발신자 대조.
- **ma:T02** 연결 · 인수인계 폴더를 건너뛴 경우에도 마지막 항목의 의미가 통하는지 확인한다.
- **ma:T01** 연결 · 촬영 담당과 출연 욕구를 승재 개인 이벤트와 함께 확인한다.
- **ma:T20** 연결 · 준희가 찍은 사진이 승재 프로필에 쓰이는 순서를 확인한다.
- **ma:T03** 연결 · 어머니가 먼저 알게 된 경로와 공개 전후 시점을 대조한다.
- **drawing** 유지 후보 · 팬에게 먼저 아는 척하는 것이 형의 그림을 요청하는 것처럼 보일까 망설이는 준희의 사정을 살린다.
- **l03** 유지 후보 · 취소 자리에 답해야 하는 시한과 태건이 직접 움직이는 이유를 보존한다.

## 원본 대조 목록

| ID | 원본 | 제목 또는 대표 문구 |
|---|---|---|
| LINK/rice | link-events.json | 한 공기 더 · 태건과 준희 |
| LINK/slate | link-events.json | 앞에 두 초 · 도하와 승재 |
| LINK/l01 | link-events.json | L01 남도하 전화 · 질문지 |
| LINK/l02 | link-events.json | L02 표승재 개인톡 · 편집 크레딧 |
| LINK/l04 | link-events.json | L04 안준희 개인톡 · 후렴 진입 |
| LINK/l03 | link-events.json | L03 진태건 개인톡 · 취소 자리 |
| LINK/g2 | link-events.json | G2 남는 명함 · 태건 톡 |
| LINK/c | link-events.json | C 숨소리 · 승재 × 준희 |
| LINK/f | link-events.json | F 추천인 · 도하 × 준희 |
| LINK/g1 | link-events.json | G1 상가 안내판 · 대표 톡 |
| LINK/a | link-events.json | A 새벽에 본 사람 · 승재 × 태건 |
| LINK/e | link-events.json | E 맨 뒤 · 태건 × 준희 |
| LINK/d | link-events.json | D 편의점 · 태건 × 도하 |
| LINK/b | link-events.json | B 첫 화면 · 승재 × 도하 |
| LINK/g4 | link-events.json | G4 누구 소속으로 · 노바 선배 톡 |
| LINK/g5 | link-events.json | G5 뒤에 찍힌 애 · 상대 팀 매니저 톡 |
| LINK/g6 | link-events.json | G6 이름을 불러 주세요 · 준희 톡 |
| LINK/g3 | link-events.json | G3 발신인 없음 · 대표 톡 |
| LINK/ep04 | link-events.json | EP04 잘했다고 한 날만 · 준희 |
| LINK/ep02 | link-events.json | EP02 그 계정 · 도하 × 준희 |
| LINK/drawing | link-events.json | 그 계정 · 그림 아래 네 줄 |
| LINK/ep03 | link-events.json | EP03 원래 저렇게 웃어요 · 승재 × 준희 |
| LINK/ep01 | link-events.json | EP01 선생님 · 태건 |
| LINK/ep06 | link-events.json | EP06 그 방에 저도 있어요 · 네 명 × 매니저 |
| LINK/ep05 | link-events.json | EP05 다음 팀 · 대표 × 매니저 |
| LINK/verse | link-events.json | 첫 소절 · 이름을 가리면 |
| LINK/paper | link-events.json | 뒷장 · 다음 컴백 회의 |
| LINK/drawer | link-events.json | 첫 달이 지난 뒤 · 두 번째 칸 |
| SJ/seungjae_shoot_role | seungjae-events.json | 카메라 앞의 세 자리 |
| SJ/seungjae_center_take | seungjae-events.json | 렌즈가 꺼지기 전 |
| CHAT/templates/st_early_sleep | chat.json | 오늘은 조금 일찍 자도 되겠습니까? |
| CHAT/templates/st_legs | chat.json | 다리가 조금 무겁습니다. 큰일은 아닙니다. |
| CHAT/templates/st_skip_dinner | chat.json | 저녁은 건너뛰었습니다. 입맛이 없어서요. |
| CHAT/templates/st_voice_tired | chat.json | 목이 조금 잠겼습니다. |
| CHAT/templates/st_backpain | chat.json | 허리가 조금 이상합니다. 별일 아닙니다. |
| CHAT/templates/mt_jayo | chat.json | 주무십니까? |
| CHAT/templates/mt_compare | chat.json | 다른 멤버들은 다 잘하는 것 같습니다. |
| CHAT/templates/mt_deleted | chat.json | (지운 메시지) |
| CHAT/templates/mt_rain | chat.json | 비가 오니 기분이 조금 가라앉습니다. |
| CHAT/templates/mt_selfdoubt | chat.json | 저 데뷔할 수 있겠습니까? |
| CHAT/templates/mt_fan_comment | chat.json | 댓글은 보지 말라고 하셨는데 보고 말았습니다. |
| CHAT/templates/mo_choreo | chat.json | 안무를 하나 짜 보았습니다. 봐 주실 수 있겠습니까? |
| CHAT/templates/mo_early_room | chat.json | 내일 아침 일찍 연습실을 열어 주실 수 있겠습니까? |
| CHAT/templates/mo_cover | chat.json | 커버곡을 하나 녹음해 보았습니다. |
| CHAT/templates/mo_live_idea | chat.json | 팬 방송에서 해 볼 만한 것이 있습니다. |
| CHAT/templates/mo_lyric | chat.json | 가사를 조금 써 보았습니다. |
| CHAT/templates/st_good_day | chat.json | 오늘은 몸이 가볍습니다. |
| CHAT/templates/sl_great | chat.json | 오늘 잘 해냈습니다. |
| CHAT/templates/sl_great_photo | chat.json | 끝나고 찍은 사진입니다. |
| CHAT/templates/sl_great_thanks | chat.json | 순서를 바꿔 주신 덕분입니다. |
| CHAT/templates/sl_bad_sorry | chat.json | 오늘은 죄송합니다. 제가 망쳤습니다. |
| CHAT/templates/sl_bad_night | chat.json | 괜찮다고 한 번만 말씀해 주십시오. |
| CHAT/templates/sl_bad_reason | chat.json | 그 방식은 처음부터 맞지 않았던 것 같습니다. |
| CHAT/templates/mem_protect | chat.json | 그때 막아 주신 일, 계속 생각났습니다. |
| CHAT/templates/mem_empathy | chat.json | 저번에 들어 주셔서 조금 나아졌습니다. |
| CHAT/templates/mem_rest | chat.json | 쉬는 날 잘 보냈습니다. |
| CHAT/templates/mem_promise | chat.json | 약속을 지켜 주셔서 조금 놀랐습니다. |
| CHAT/templates/mem_ignored | chat.json | 그때 일은 아직 조금 마음에 남아 있습니다. |
| CHAT/templates/mem_scolded | chat.json | 사람들 앞에서 하신 말씀 말입니다. |
| CHAT/templates/mem_bday | chat.json | 케이크가 아직 냉장고에 있습니다. |
| CHAT/templates/mem_meal | chat.json | 그 국밥집에 다시 가고 싶습니다. |
| CHAT/templates/mem_noreply | chat.json | 요즘 많이 바쁘신 것 같습니다. |
| CHAT/templates/pr_combi_photo | chat.json | {상대:와/과} 편의점에 다녀왔습니다. |
| CHAT/templates/pr_combi_duet | chat.json | {상대:와/과} 화음을 맞춰 보았습니다. |
| CHAT/templates/pr_crack_vent | chat.json | {상대:에 대해} 말씀드려도 되겠습니까? |
| CHAT/templates/pr_crack_room | chat.json | 방을 바꿀 수 있겠습니까? |
| CHAT/templates/pr_combi_secret | chat.json | {상대:이/가} 몰래 연습하는 것 같습니다. |
| CHAT/templates/pr_crack_rumor | chat.json | {상대:이/가} 한 말을 들으셨습니까? |
| CHAT/templates/lf_snack | chat.json | 야식을 먹어도 되겠습니까? 조금만 먹겠습니다. |
| CHAT/templates/lf_mom_thanks | chat.json | 어머니께서 매니저님께 감사하다고 전해 달라고 하셨습니다. |
| CHAT/templates/lf_hometown | chat.json | 고향 친구가 놀러 온다고 합니다. |
| CHAT/templates/lf_window | chat.json | 숙소 창문 밖입니다. |
| CHAT/templates/lf_cat | chat.json | 숙소 앞에 고양이가 있었습니다. |
| CHAT/templates/lf_phone | chat.json | 휴대폰 화면이 깨졌습니다. |
| CHAT/templates/lf_washer | chat.json | 숙소 세탁기가 또 멈췄습니다. |
| CHAT/templates/lf_sleepless | chat.json | 잠이 오지 않습니다. |
| CHAT/templates/lf_movie | chat.json | 영화를 보다가 울었습니다. |
| CHAT/templates/lf_hair | chat.json | 머리 색을 바꾸고 싶습니다. |
| CHAT/templates/lf_capture | chat.json | 이것을 보셨습니까? |
| CHAT/templates/lf_cold | chat.json | 오늘 많이 춥습니다. |
| CHAT/templates/lf_dad_bday | chat.json | 내일이 아버지 생신입니다. |
| CHAT/templates/lf_old_song | chat.json | 연습생 때 듣던 노래가 나왔습니다. |
| CHAT/templates/lf_noise | chat.json | 옆방 소리 때문에 잠들기 어렵습니다. |
| CHAT/templates/lf_lunch | chat.json | 오늘 점심입니다. |
| CHAT/templates/lf_stretch | chat.json | 스트레칭 방법을 알려 주실 수 있겠습니까? |
| CHAT/templates/lf_ask_mgr | chat.json | 매니저님께서는 쉬는 날 무엇을 하십니까? |
| CHAT/templates/lf_just_thanks | chat.json | 그냥, 감사하다는 말씀을 드리고 싶었습니다. |
| CHAT/templates/lf_morning | chat.json | 좋은 아침입니다. |
| CHAT/templates/lf_hum | chat.json | 자기 전에 흥얼거린 것입니다. |
| CHAT/templates/lf_book | chat.json | 요즘 읽는 책입니다. |
| CHAT/templates/lf_friend_debut | chat.json | {친구} 소식을 보셨습니까? |
| CHAT/templates/lf_room_clean | chat.json | 숙소 청소를 마쳤습니다. |
| CHAT/templates/lf_lost_item | chat.json | 연습실에 지갑을 두고 온 것 같습니다. |
| CHAT/templates/lf_bus | chat.json | 오늘 이동하는 차에서 잠들었습니다. |
| CHAT/templates/lf_name_talk | chat.json | {그룹:이라는/라는} 이름이 아직 어색합니다. |
| CHAT/templates/st_tired_short | chat.json | 피곤합니다. |
| CHAT/templates/mo_eval_ready | chat.json | 평가 준비는 잘되고 있습니다. |
| CHAT/templates/mt_homesick | chat.json | 집 생각이 조금 납니다. |
| CHAT/templates/lf_sing_req | chat.json | 녹음실을 잠깐 쓸 수 있겠습니까? |
| CHAT/templates/lf_hobby | chat.json | 요즘 쉬는 시간에는 {취미}입니다. 숨이 좀 트입니다. |
| CHAT/templates/lf_hobby_photo | chat.json | {취미} 하다가 찍은 사진입니다. |
| CHAT/templates/lf_specialty | chat.json | 숙소에서 {특기:을/를} 보여 드렸더니 다들 웃었습니다. |
| CHAT/templates/lf_home_food | chat.json | {고향}에서 반찬이 왔습니다. 나눠 먹겠습니다. |
| CHAT/templates/lk_like | chat.json | 요즘 {좋아함} 생각이 자주 납니다. |
| CHAT/templates/dk_dislike | chat.json | 솔직히 말씀드리면 {싫어함:은/는} 조금 힘듭니다. |
| CHAT/templates/mem_bday_forgot | chat.json | 괜찮습니다. 생일은 원래 조용히 지나갑니다. |
| CHAT/outsiders/ceo_push | chat.json | 이번 달 숫자 좀 올려 봐. 행사 하나 더 잡을 수 있지? |
| CHAT/outsiders/ceo_praise | chat.json | 요즘 애들 분위기 좋다며? 고생했다. |
| CHAT/outsiders/ceo_image | chat.json | {회사} 이름 걸고 나가는 거야. 밖에서 말 조심시키고. |
| CHAT/outsiders/ceo_check | chat.json | {이름} 요즘 어때? 표정이 안 좋던데. |
| CHAT/outsiders/senior_rumor | chat.json | 노바 레이블 쪽 얘기 들었어? 다음 달에 신인 하나 더 낸대. 겹 |
| CHAT/outsiders/senior_friend | chat.json | 너네 회사에서 셀렉 떨어진 애 있잖아, {친구}. 우리 쪽 연습실 |
| CHAT/outsiders/senior_tip | chat.json | 방송국 쪽 담당 바뀌었어. 새 사람은 대기실 매너 엄청 따진다. |
| CHAT/outsiders/producer_low | chat.json | {이름}, 녹음할 때 자꾸 숨이 짧아. 혼자 고칠 수 있는 건 아 |
| CHAT/outsiders/producer_high | chat.json | {이름} 이번 녹음 좋았어. 저 정도면 파트 늘려도 되겠는데. |
| CHAT/outsiders/trainer_tired | chat.json | {이름} 오늘 동작이 다 반 박자 늦어. 잠 못 잔 거 아니야? |
| CHAT/outsiders/trainer_good | chat.json | {이름} 요즘 기본기가 확 올라왔어. 혼자 뭐 하는 거 있어? |
| CHAT/outsiders/writer_offer | chat.json | 안녕하세요, 예능 작가입니다. {그룹} 멤버 한 명 섭외 가능할까 |
| CHAT/outsiders/writer_push | chat.json | 대본에 울컥하는 장면 하나 넣고 싶은데요, 실제 사연 같은 거 있 |
| CHAT/outsiders/reporter_check | chat.json | 안녕하세요, 연예부 기자입니다. {이름} 씨 관련해서 확인할 게  |
| CHAT/outsiders/family_worry | chat.json | 매니저님, {이름} 엄마예요. 애가 요즘 전화를 잘 안 받아서요. |
| CHAT/outsiders/family_favor | chat.json | {이름} 엄마예요. 반찬 좀 보냈는데 숙소로 받아 주실 수 있어요 |
| CHAT/outsiders/friend_compare | chat.json | {이름} 매니저님 맞으시죠? 연습생 때 같이 있던 친구예요. 걔  |
| CHAT/outsiders/friend_miss | chat.json | {이름} 연습생 친구예요. 걔 생일에 케이크 보내고 싶은데 괜찮을 |
| CHAT/group/g_snack_vote | chat.json | 야식 투표하자 |
| CHAT/group/g_chores | chat.json | 이번 주 청소 당번 누구야 |
| CHAT/group/g_aircon | chat.json | 연습실 에어컨 또 안 나와 |
| CHAT/group/g_playlist | chat.json | 연습 끝나고 들을 노래 추천 좀 |
| CHAT/group/g_who_ate | chat.json | 냉장고에 내 푸딩 누가 먹었어 |
| CHAT/group/g_wakeup | chat.json | 내일 몇 시 기상이야 |
| CHAT/group/g_combi_photo | chat.json | 오늘 같이 찍은 거 |
| CHAT/group/g_crack_sharp | chat.json | 내일 동선 바뀐 거 누구 때문이야 |
| CHAT/group/g_variety | chat.json | 어제 그 예능 봤어? |
| CHAT/group/g_name_ideas | chat.json | 팀 이름 정해지면 뭐 하고 싶어? |
| CHAT/group/g_bday_secret | chat.json | 다음 주에 생일 있잖아 |
| CHAT/group/g_rain_day | chat.json | 비 온다 |
| CHAT/group/g_monitor | chat.json | 오늘 무대 영상 올라왔다 |
| CHAT/group/g_ramen | chat.json | 라면 끓일 사람 |
| CHAT/group/g_trainee_pics | chat.json | 연습생 때 사진 찾았다 |
| CHAT/group/g_p1_eve_eval | chat.json | 평가 생각하니까 잠이 안 와 |
| CHAT/group/g_p1_nickname | chat.json | 단톡방 이름 좀 바꿀까 |
| CHAT/group/g_p1_practice_video | chat.json | 연습 영상 올라왔다 |
| CHAT/group/g_p1_laundry | chat.json | 건조대 누가 점령했어 |
| CHAT/group/g_p1_stage_fright | chat.json | 평가 때 첫 줄에서 틀리면 어떡해 |
| CHAT/group/g_p2_concept_vote | chat.json | 콘셉트 후보 세 개 중에 뭐가 좋아 |
| CHAT/group/g_p2_demo_song | chat.json | 데모 곡 계속 흥얼거리게 돼 |
| CHAT/group/g_p2_rec_day | chat.json | 녹음 부스 처음엔 숨소리까지 들려서 놀랐어 |
| CHAT/group/g_p2_lyrics_line | chat.json | 가사 한 줄만 바꿀 수 있다면? |
| CHAT/group/g_p2_second_eval | chat.json | 두 번째 평가는 안 떨릴 줄 알았는데 |
| CHAT/group/g_p3_name_reveal | chat.json | 이름 공개되면 댓글 볼 거야? |
| CHAT/group/g_p3_teaser_cut | chat.json | 티저에서 내 컷 길이 자꾸 신경 쓰여 |
| CHAT/group/g_p3_mv_set | chat.json | 뮤비 세트장 소품 진짜 많다 |
| CHAT/group/g_p3_showcase_eve | chat.json | 쇼케이스 전날인데 실감이 안 나 |
| CHAT/group/g_p3_group_photo | chat.json | 단체 사진 위치 정하자 |
| CHAT/calls/studio_frame | chat.json | 매니저님, 아까 올라간 단체 사진 있잖아요. |
| CHAT/calls/call_night_talk | chat.json | 늦은 시간에 죄송합니다. |
| CHAT/calls/call_cant_sleep | chat.json | 주무시는 중이셨습니까? |
| CHAT/calls/call_good_news | chat.json | 좋은 소식이 있습니다. |
| CHAT/calls/call_homesick | chat.json | 갑자기 전화 드려 죄송합니다. |
| CHAT/calls/call_after_fight | chat.json | 잠깐 통화 가능하십니까? |
| CHAT/calls/call_fan_worry | chat.json | 통화 괜찮으십니까? |
| CHAT/calls/call_urgent | chat.json | 매니저님, 지금 통화 가능하십니까? |
| CHAT/calls/mgr_call | chat.json | 네, 매니저님. |
| CHAT/arcs/arc_body | chat.json | 요즘 발목이 조금 뻐근합니다. 별일은 아닙니다. |
| CHAT/arcs/arc_quit | chat.json | 혹시 연습생을 그만둔 사람들은 어떻게 지내는지 아십니까? |
| CHAT/arcs/arc_friend | chat.json | {친구} 데뷔 소식 보셨습니까? |
| CHAT/arcs/arc_money | chat.json | 혹시 정산은 언제쯤 나옵니까? |
| CHAT/arcs/arc_misread | chat.json | {상대:이/가} 저를 피하는 것 같습니다. |
| STATUS/ma:T01 | chat.json | 프사에 내가 없다 |
| STATUS/ma:T02 | chat.json | 말씀드리기 목록의 마지막 한 줄 |
| STATUS/ma:T03 | chat.json | 엄마가 먼저 안다 |
| STATUS/ma:T20 | chat.json | 첫 번째는 아무도 모른다 |
| LINK/vocal-request | weekly-link.json | 승재의 금요일 보컬 요청 |

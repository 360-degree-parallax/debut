// A: LINK · 연락 · 톡. 뽑는 곳이 marks의 at을 읽게 한 뒤에 더한다(tests/move/link.ts에 종류마다 시험).
// 종류 이름 → '이름 이름 …'. 이름은 종류가 'KIND:갈래'면 KIND/ 아래 것. 종류 이름은 다른 파일과 겹치지 않게.
// 뺀 것: 첫 주 대본(LINK/d2-first) · 지금 게임이 안 뽑는 일상 톡(CHAT/templates·group·outsiders) · 사연 CHAT/arcs · 내가 먼저 거는 것(FIRST-TALK)
// · 뒤의 것이 모두 걸리는 초대(JUNK/j_trainee_group).
export default {
  'LINK:vocal': 'vocal-request ',
  'LINK:day':
    'rice slate l01 l02 l03 g2 c f g1 a e d b g4 g5 g6 g3 ep04 ep02 drawing ep03 ep01 ep06 ep05 verse drawer ',
  CALL:
    'phone01 phone02 phone03 phone04 phone05 phone06 phone07 phone08 phone09 phone10 phone11 phone12 phone13 phone14 phone15 phone16 phone17 ' +
    'phone18 phone19 phone20 ',
  CASUAL:
    'g01 g02 g03 g04 g05 g06 g07 g08 g09 g10 g11 g12 g13 g14 g15 g16 g17 g18 g19 g20 g21 g22 g23 g24 g25 g26 g27 g28 g29 g30 g31 g32 g33 g34 g35 ' +
    'g36 g37 g38 g39 g40 g41 g42 g43 g44 g45 g46 g47 g48 g49 g50 g51 g52 g53 g54 g55 g56 g57 g58 g59 g60 g61 g62 g63 g64 g65 g66 g67 g68 g69 g70 ' +
    'g71 g72 g73 g74 g75 g76 g77 g78 g79 g80 p01 p02 p03 p04 p05 p06 p07 p08 p09 p10 p11 p12 p13 p14 p15 p16 p17 p18 p19 p20 p21 p22 p23 p24 p25 ' +
    'p26 p27 p28 p29 p30 p31 p32 p33 p34 p35 p36 p37 p38 p39 p40 p41 p42 p43 p44 p45 p46 p47 p48 p49 p50 p51 p52 p53 p54 p55 p56 p57 p58 p59 p60 ' +
    'f01 f02 f03 f04 f05 f06 f07 f08 f09 f10 f11 f12 w01 w02 w03 w04 w05 w06 w07 w08 w09 w10 w11 w12 w13 w14 w15 w16 w17 w18 w19 w20 w21 w22 w23 ' +
    'w24 w25 w26 w27 w28 w29 w30 w31 w32 w33 w34 w35 w36 w37 w38 w39 w40 ',
  TALK:
    'cough mirror laugh end keys guide count water door ricebox thumb crop harmony back breath sleep order tag star window last file pin timer ' +
    'shoes bag pudding laundry menu quiet mic angle late again solo-eye mark older old pair pair-cut break copy alone ',
  WEEK2:
    'g_p1_nickname g_p1_practice_video g_playlist g_chores g_who_ate g_p1_laundry ',
  'CONTACT:day':
    'mom card school wedding job rent pay team receipt actor clip pick dot familyPhoto guide follow draft hall passed extended pinkBag secondLeft ' +
    'sixCards resolution ',
  FREETALK:
    'free-search free-flowers free-birthday free-rewatch free-letter ',
  'LINKLIFE:day':
    'blue zip rain tail rack seat piano ',
  'CARE:story':
    'sj jh ',
  MEMORY:
    'tg sj doha friend ',
  'FOLLOW:day':
    'public_fail practice_fail joint_friction public_good practice_good joint_good ',
  'CHAT:call':
    'calls/call_night_talk calls/call_cant_sleep calls/call_good_news calls/call_homesick calls/call_after_fight calls/call_fan_worry ',
  STATUS:
    'ma:T01 ma:T02 ma:T03 ma:T20 ',
  URGENT:
    'stamina:T01 stamina:T02 stamina:T03 stamina:T20 mental:T01 mental:T02 mental:T03 mental:T20 motivation:T01 motivation:T02 motivation:T03 ' +
    'motivation:T20 guard:T01 guard:T02 guard:T03 guard:T20 crack:T01 crack:T02 crack:T03 crack:T20 settle:T01 settle:T02 settle:T03 settle:T20 ' +
    'opinion:ceo ',
  JUNK:
    'j_loan j_parcel j_fake_reporter j_sasaeng1 j_sasaeng2 j_luck j_insure j_typo j_gym ',
};

// 날로 말할 수 없는 조건 · 옮기기 전에 알릴 것(종류마다). 화면에는 아직 잇지 않았다.
// 뽑기가 있는 종류는 정한 날(기간이면 마지막 날) 조건이 맞으면 확률 · 순서 · 횟수 한도를 건너뛰고 온다(src/core/moved-send.ts).
const MUST = '정한 날(기간이면 마지막 날)에는 조건만 맞으면 꼭 와요. 같은 방이 답을 기다리면 답한 뒤에 와요.';
export const NOTES = {
  'LINK:day': ['앞선 연습 · 곡 · 글 같은 원고의 조건은 그대로예요. 조건이 안 맞으면 안 나와요.', MUST, '그날 원래 오던 LINK 이야기는 하루이틀 밀릴 수 있어요.'],
  'LINK:vocal': ['이번 주 금요일에 보컬 연습을 넣을 수 있을 때만 와요.', '준희에게 답할 것이 있으면 답한 뒤 월~목에 와요.'],
  CALL: ['전화는 앞 통화가 끝나야 걸려 와요. 같은 날 여러 통을 놓으면 다음 밤으로 넘어갈 수 있어요.', MUST, '그날 원래 걸려 올 전화는 빠질 수 있어요.'],
  'CHAT:call': ['멤버 상태가 전화 조건에 맞아야 해요. 같은 통화를 한 지 얼마 안 됐으면 안 걸려 와요.', '앞 통화가 끝나야 걸려 와요.', MUST, '그날 원래 걸려 올 전화는 빠질 수 있어요.'],
  CASUAL: ['이어지는 말은 앞 말에 답한 저장에만 와요.', MUST, '그날 그 방에 원래 오던 안부는 밀리거나 빠질 수 있어요.'],
  TALK: ['그 장면에 맞는 일을 한 날에만 와요. 마지막 날에 그 일이 없으면 안 와요.', MUST, '그날 원래 나올 다른 장면은 빠질 수 있어요.'],
  WEEK2: ['옮긴 날에는 그날 원래 오던 편이 빠져요.', MUST, '같은 날 두 편을 놓으면 뒤따르는 개인 톡은 한 편 것만 와요.'],
  'CONTACT:day': ['옮긴 연락이 먼저 가서, 그 무렵 원래 오던 연락은 뒤로 밀리거나 안 올 수 있어요.', MUST, '앞선 장면을 봐야 오는 연락은 그 장면을 옮기면 같이 늦어져요.', '데뷔 뒤 연락은 그 저장이 아직 데뷔 전이면 안 와요.'],
  FREETALK: ['생일 글 · 팬 글에 거는 말은 그 글을 LINK로 보내야 나와요.', MUST, '그 주의 먼저 오는 연락 한도를 써서 원래 연락이 빠질 수 있어요.'],
  'LINKLIFE:day': ['연습생 단톡에 답했거나 읽은 저장에만 와요.', '선배 · 스태프 방은 그 사람에게서 연락이 온 적이 있어야 해요.', MUST, '그 주의 먼저 오는 연락 한도를 써서 원래 연락이 빠질 수 있어요.'],
  'CARE:story': ['멤버가 지쳤거나 사이가 조건에 맞을 때만 와요. 준희 이야기는 승재 이야기가 있어야 해요.', MUST, '그 주의 먼저 오는 연락 한도를 써서 원래 연락이 빠질 수 있어요.'],
  MEMORY: ['같이 연습하거나 급한 말에 답하는 것처럼 원고의 일이 있어야 시작해요.', 'friend · doha는 정한 날 밤에 꼭 와요. 그 밤의 다른 기억 이야기는 밀릴 수 있어요.'],
  'FOLLOW:day': ['그런 결과가 난 일이 있어야 오고, 결과가 난 지 며칠 안이어야 해요. 기한이 지나면 안 와요.', MUST],
  STATUS: ['그 멤버의 다른 사연이 진행 중이면 끝난 뒤에 와요.'],
  URGENT: ['LINK 말만 옮겨져요. 급한 카드는 원래대로 HOME에 떠요.', '그 급한 일이 생긴 날에만 와요.'],
  JUNK: ['정한 날(기간이면 마지막 날)에는 꼭 와요.'],
};

// 옮기면 원래 오던 다른 이벤트가 밀리거나 빠지는 종류. 옮기기 전에 확인 창을 띄운다.
export const ASK = ['LINK:day', 'CALL', 'CHAT:call', 'CASUAL', 'TALK', 'WEEK2', 'CONTACT:day', 'FREETALK', 'LINKLIFE:day', 'CARE:story', 'MEMORY'];

// B: PULSE · 시리즈 · 팬 글. 뽑는 곳이 marks의 at을 읽게 한 뒤에 더한다(tests/move/pulse.ts에 종류마다 시험).
// 종류 이름 → '이름 이름 …'. 이름은 종류가 'KIND:갈래'면 KIND/ 아래 것. 종류 이름은 다른 파일과 겹치지 않게.
// 넣지 않은 것(옮긴 때를 읽는 길이 없거나 앞이 때를 정함):
//   PP: 앞 글 · 답에 바로 이어 올라오는 글(J32 J19 J14 J40 J27 J47 J42 J49 J21 T35 T36 S38 D30 J43 J41 T13 S29 S25 T33 J51 J59 J60), 팬 인용(F01~F20), portrait · notice, 사진 원고로도 나가는 S02 · T03 · D05 · J01, 사진을 기다리는 글
//   STORY: invite interview drive shoes estimate shop monitor select(장면에 따라감) · photo-time(photo에 붙음) · first-post(올리는 행동) · friend month-photos(월말 장면에 따라감)
//   OFFICIAL: 콘셉트 결정 · 티저 일정 · 활동 시작 · 예약 · 직접 올리기에 바로 붙어요
export default {
  'SERIES:dated':
    'A07 A08 A10 A11 A12 A13 A14 A15 A16 A18 A19 A20 A21 A22 A23 A24 A29 A30 A31 A32 L01 L02 L04 L05 L06 L07 L08 L09 L10 L11 L12 L13 L14 L15 L16 ' +
    'L17 L19 L20 L21 L22 L23 L24 H01 H02 H03 H04 H05 H06 H07 H08 H09 H10 H11 H12 H13 H14 H15 H16 H17 H18 H19 H20 H21 H22 H23 H24 F03 F04 F05 F06 ' +
    'F07 F08 F09 F10 F11 F12 F13 F14 F15 F16 E01 E02 E03 E04 E05 E06 E07 R01 R02 R03 R05 R06 R07 R08 R09 R10 R11 R12 R13 R14 R15 R16 R17 R18 G01 ' +
    'G02 G03 G04 G05 G06 G07 G08 G09 G10 G11 G12 G13 G14 G15 G16 C01 C03 C04 C06 C07 C08 L2-01 L2-02 L2-03 L2-04 L2-05 L2-06 L2-07 L2-08 L2-09 ' +
    'L2-10 L2-11 L2-12 L2-13 L2-14 L2-15 L2-16 L2-17 L2-18 L2-19 L2-20 L2-21 L2-22 L2-23 L2-24 L2-25 L2-26 L2-27 L2-28 L2-29 L2-30 L2-31 L2-32 ' +
    'L2-33 L2-34 L2-35 L2-36 L2-37 L2-38 L2-39 L2-40 L2-41 L2-42 L2-43 L2-44 L2-45 L2-46 L2-47 L2-48 R2-01 R2-02 R2-03 R2-04 R2-05 R2-06 R2-07 ' +
    'R2-08 R2-09 R2-10 R2-11 R2-12 R2-13 R2-14 R2-15 R2-16 R2-17 R2-18 R2-19 R2-20 R2-21 R2-22 R2-23 R2-24 R2-25 R2-26 R2-27 R2-28 R2-29 R2-30 ' +
    'R2-31 R2-32 R2-33 R2-34 R2-35 R2-36 A2-01 A2-02 A2-03 A2-04 A2-05 A2-06 A2-07 A2-08 A2-09 A2-10 A2-11 A2-12 A2-13 A2-14 A2-15 A2-16 A2-17 ' +
    'A2-18 A2-19 A2-20 A2-21 A2-22 A2-23 A2-24 A2-25 A2-26 A2-27 A2-28 A2-29 A2-30 A2-31 A2-32 F2-01 F2-02 F2-03 F2-04 F2-05 F2-06 F2-07 F2-08 ' +
    'F2-09 F2-10 F2-11 F2-12 F2-13 F2-14 F2-15 F2-16 F2-17 F2-18 F2-19 F2-20 F2-21 F2-22 F2-23 F2-24 H2-01 H2-02 H2-03 H2-04 H2-05 H2-06 H2-07 ' +
    'H2-08 H2-09 H2-10 H2-11 H2-12 H2-13 H2-14 H2-15 H2-16 H2-17 H2-18 H2-19 H2-20 H2-21 H2-22 H2-23 H2-24 C2-01 C2-02 C2-03 C2-04 C2-05 C2-06 ' +
    'C2-07 C2-08 C2-09 C2-10 C2-11 C2-12 C2-13 C2-14 C2-15 C2-16 Z2-01 Z2-02 Z2-03 Z2-04 Z2-05 Z2-06 Z2-07 Z2-08 Z2-09 Z2-10 Z2-11 Z2-12 Z2-13 ' +
    'Z2-14 Z2-15 Z2-16 PP80-S01 PP80-S02 PP80-S03 PP80-S05 PP80-S07 PP80-S08 PP80-S09 PP80-S10 PP80-S11 PP80-S12 PP80-S13 PP80-S14 PP80-S15 ' +
    'PP80-S16 PP80-S17 PP80-S18 PP80-S20 PP80-T01 PP80-T03 PP80-T04 PP80-T05 PP80-T06 PP80-T07 PP80-T08 PP80-T09 PP80-T10 PP80-T11 PP80-T12 ' +
    'PP80-T13 PP80-T14 PP80-T15 PP80-T16 PP80-T17 PP80-T19 PP80-T20 PP80-D01 PP80-D02 PP80-D03 PP80-D04 PP80-D05 PP80-D07 PP80-D08 PP80-D09 ' +
    'PP80-D10 PP80-D11 PP80-D12 PP80-D13 PP80-D14 PP80-D15 PP80-D16 PP80-D17 PP80-D19 PP80-D20 PP80-J01 PP80-J02 PP80-J03 PP80-J04 PP80-J05 ' +
    'PP80-J07 PP80-J08 PP80-J09 PP80-J11 PP80-J12 PP80-J13 PP80-J14 PP80-J15 PP80-J16 PP80-J17 PP80-J20 P2-01 P2-02 P2-03 P2-04 P2-05 P2-06 P2-07 ' +
    'P2-08 P2-09 P2-10 P2-11 P2-12 P2-13 P2-14 P2-15 P2-16 P2-17 P2-18 P2-19 P2-20 P2-21 P2-22 P2-23 P2-24 P2-25 P2-26 P2-27 P2-28 P2-29 P2-30 ' +
    'P2-31 P2-32 P2-33 P2-34 P2-35 P2-36 P2-37 P2-38 P2-39 P2-40 P2-41 P2-42 P2-43 P2-44 P2-45 P2-46 P2-47 P2-48 P2-49 P2-50 P2-51 P2-52 P2-53 ' +
    'P2-54 P2-55 P2-56 P2-57 P2-58 P2-59 P2-60 P2-61 P2-62 P2-63 P2-64 P2-65 P2-66 P2-67 P2-68 P2-69 P2-70 P2-71 P2-72 P2-73 P2-74 P2-75 P2-76 ' +
    'P2-77 P2-78 P2-79 P2-80 ',
  PP:
    'S24 S26 S27 S28 S30 S13 S14 S15 S16 S17 S18 S20 S21 S22 S31 S32 S33 S35 S36 S37 S39 S40 S41 S42 S43 S44 S45 S46 S47 S48 S49 S50 S51 S53 T14 ' +
    'T15 T17 T18 T19 T20 T21 T22 T23 T24 T26 T27 T28 T29 T31 T32 T34 T37 T38 T39 T40 T41 T42 T43 T45 T46 T47 T48 T49 T50 D21 D22 D23 D24 D13 D15 ' +
    'D16 D17 D25 D26 D27 D28 D14 D29 D31 D32 D33 D34 D35 D37 D38 D39 D40 D41 D42 D43 D44 J13 J15 J16 J18 J20 J22 J23 J24 J25 J26 J28 J30 J31 J33 ' +
    'J34 J35 J36 J37 J38 J39 J44 J45 J46 J48 J50 J52 J53 J54 J55 J56 J57 J58 J61 J62 X01 S01 S03 S04 S05 T01 T02 T04 T05 D01 D03 D04 J03 shirt ' +
    'book recordShop poll egg jacket ',
  'DRAFT:phase':
    '7 8 11 13 14 17 19 20 23 25 26 29 30 ',
  EARLY:
    'saved-intro cast names link old credits lane lost mute text rank seat angle leave family save fourth tab wait album pause order crop left ' +
    'sound mother other notify ',
  STORY:
    'photo debut-photo clip station ',
  FANLIFE:
    '1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 ',
  FANACC:
    'fan_core fan_photo fan_skill fan_pair fan_all fan_edit fan_critic fan_light ',
  WATCH:
    'part/fan_core part/fan_edit grow/fan_core grow/fan_edit pair/fan_pair ',
  TROLL:
    '0 1 2 ',
};

/** 종류 → 날(range.mjs)로 말할 수 없는 조건과 옮기기 전에 알릴 것. 화면 연결은 아직 없다 */
const SERIES = [
  '앞 편을 본 뒤에 나오는 편은 당겨도 앞 편보다 먼저 나오지 않아요.',
  '데뷔 뒤 이야기는 나흘에 한 편이에요. 옮기면 다른 편이 최대 3일 당겨지거나 밀릴 수 있어요.',
  '공백기 이야기는 닷새에 한 편이에요. 옮기면 다른 공백기 편이 최대 5일 움직일 수 있어요.',
  '기간을 정해 옮긴 편은 차례를 먼저 받아서, 다른 편이 뒤로 밀려요.',
  '짝이 있는 팬덤 이야기는 앞 편을 옮기면 뒤 편도 같이 늦어져요.',
  '앨범 · 방송 이야기는 그 일이 있었던 저장에서만 나와요.',
  '뒤 글은 앞 글이 올라왔고 조건이 맞아야 나와요. 기간이 길수록 잘 만나요.',
  '원 테이크를 마친 뒤에는 2주년 마무리 편(Z2)이 나오지 않아요.',
];
export const NOTES = {
  SERIES,
  'SERIES:dated': SERIES,
  PP: [
    '첫 소개 글을 올리지 않고 보관한 저장에서는 데뷔 전까지 나오지 않아요.',
    '하루에 공개 글 하나를 뽑아요. 옮긴 글이 먼저 올라오고 다른 글은 뒤로 밀려요.',
    '앞 글을 받는 글은 앞 글이 올라온 다음 날부터예요. 앞 글을 뒤로 옮기면 같이 늦어져요.',
    '연습 · 촬영 · 공연 뒤에만 올라오는 글은 그 일이 없으면 나오지 않아요.',
  ],
  DRAFT: ['기간을 정해 옮긴 원고가 그 검수 차례를 먼저 써요.', '사진 글 차례인 날에는 글 검수가 오지 않아요.'],
  'DRAFT:phase': ['시기에 맞춰 쓴 글이라, 시기 밖으로 옮기면 글이 앞뒤와 안 맞을 수 있어요.', '기간을 정해 옮긴 원고가 그 검수 차례를 먼저 써요.'],
  EARLY: [
    '밤마다 하나씩 올려요. 옮긴 글이 먼저 올라오고, 밀린 글은 제 날을 놓치면 안 나와요.',
    '첫 소개 글의 사진이나 영상을 보고 쓴 글은 그 글이 피드에 남아 있어야 해요. 몇 주 뒤로 옮기면 안 올라올 수 있어요.',
    '글이 「어제 · 아까」처럼 그때를 말해서, 멀리 옮기면 앞뒤가 안 맞아요.',
  ],
  STORY: [
    'photo와 clip은 그 장면을 못 봤을 때 대신 오는 톡이에요. 장면을 본 저장에는 오지 않아요.',
    'photo는 첫 소개 글을 정하기 전에만 와요. debut-photo는 올리기로 한 저장에만 와요.',
  ],
  FANLIFE: ['팬 이야기는 일주일에 하나예요. 방송 · 사진 · 글처럼 따라 말할 일이 있어야 올라와요.'],
  FANACC: ['첫 두 달 안으로 당기면 그 계정이 조건이 맞는 밤마다 올려요.', '조용해졌거나 떠난 계정은 올리지 않아요.'],
  WATCH: ['합동 영상을 올려 그 계정이 짚은 댓글이 있어야 해요. 팬 이야기와 같은 주 1회 자리를 써요.'],
  TROLL: ['여론이 낮거나 인기가 높을 때, 6일에 하나만 와요.'],
};

/** 옮기면 원래 오던 다른 이벤트가 밀리거나 빠지는 종류(확인 창). */
export const ASK = ['SERIES', 'SERIES:dated', 'PP', 'DRAFT', 'DRAFT:phase', 'EARLY', 'FANLIFE', 'WATCH', 'TROLL'];

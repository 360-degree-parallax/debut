// C: 장면. 뽑는 곳이 marks의 at을 읽는다(tests/move/scene.ts에 종류마다 시험).
// 정해진 기간에만 나오는 것은 range.mjs에 범위를 적는다. 2주차에 고정인 주간 목표 넷은 뒤로 옮기면 잠긴 카드로 보여 뺌.
export default {
  ':둘': '승01 승02 승03 승04 승05 승06 승07 승08 승09 승10 태01 태02 태03 태04 태05 태06 태07 태08 태09 태10 도01 도02 도03 도04 도05 도06 도07 도08 도09 도10 준01 준02 준03 준04 준05 준06 준07 준08 준09 준10',
  ':숙소': 'W01 W02 W03 W04 W05 W06 W07 W08 W09 W10 W11 W12 S01 T01 D01 J01 W13 W14 W15 W16 H04 H07 H13 H17 H19 H02 H03 H09 H11 H14 H15 H18 H05 H06 H08 H10 H12 H16 H20',
  'PAIR': '0 1 2 3 4 5',
  'BOND': 'B01 B02 B03 B04 B05 B06 B07 B08 B09 B10 B11 B12 B13 B14 B15 B16-P B16 B17-T01 B18-T01 B17-T02 B18-T02 B17-T03 B18-T03 B17-T20 B18-T20',
  'STUDIO': 'T01 T02 T03 T20',
  'EVE': 'duo lesson joint free dinner studio photo',
  'BYE': 'T01 T02 T03 T20',
  'WEEK': 'shoot camera variety escort meeting solo-show listen meal mediate vocal dance rap joint monitor fan-talk fan-stage speech rehearsal concept practice big-ad overseas fee ad',
  'SEEN': 'T01-start T01-next T02-start T02-next T03-start T03-next T20-start T20-next link-offer link-clip-T03 link-clip-T01 link-ten',
  'CLIP': 'G1 G2 G3 G4 bonus-G1 bonus-G2 bonus-G3 bonus-G4 fridge retake',
  'FIELD': 'F1 F2 F3 F4 F5 F6 F7 F8 F9 F10',
  'WEEKEND': 'invite out-0 out-1 out-2 out-3 meet-0 meet-1 meet-2 meet-3',
  'SJ': 'seungjae_shoot_role seungjae_center_take',
  'CEO': 'forecast',
};

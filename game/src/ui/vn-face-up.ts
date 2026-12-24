// 넓은 그림에서 대사 판에 얼굴이 가리는 컷만 그림을 위로 올림(DEC-262). 값 = 화면 높이의 비율. 새 그림을 넣으면 1040×480에서 턱이 판 위에 있는지 보고 더함.
export const VN_FACE_UP: Record<string, number> = {
  'bond/B01': .07, 'bond/B02': .09, 'bond/B04': .04, 'bond/B06': .11, 'bond/B07': .07, 'bond/B08': .13, 'bond/B09': .06, 'bond/B10': .11,
  'bond/B11': .09, 'bond/B12': .07, 'bond/B13': .13, 'bond/B14': .13, 'bond/B15': .04,
  'bond/B17-T01': .04, 'bond/B17-T02': .09, 'bond/B17-T20': .09, 'bond/B18-T01': .04, 'bond/B18-T03': .07, 'bond/B18-T20': .09,
  w10: .04, w104: .13, w108: .1, 'w1-01': .1, 'w1-09': .04,
};

// 가로 새 장면 그림(1216×832)과, 화면 모양이 달라 잘릴 때 남길 자리. 새 장면 그림을 넣으면 여기 한 줄을 더한다.
// 값 = 잘리면 안 되는 것(얼굴 + 그 장면의 소품)의 가로 가운데(그림 너비에 대한 0~1). 세로는 머리가 위에 있어 늘 위에 맞춘다.
export const SCENE_W = 1216, SCENE_H = 832;
export const SCENE_RATIO = `${SCENE_W} / ${SCENE_H}`;

/** 월~금 카드의 그림. 이름 = 일정-멤버(DEC-419) */
const day = (k: string) => `art/day/${k}.webp`;
const bond = (k: string) => `art/bond/${k}.webp`, story = (k: string) => `art/story/${k}.webp`, practice = (k: string) => `art/practice/${k}.webp`;
/** 활동과 일상 · 개인 대화 · 팬 이야기 한 편의 그림. 이름 = 이야기 ID(DEC-479) */
const series = (k: string) => `art/series/${k}.webp`;
// 첫 장면 그림(first-takes)
const take = (id: string) => `first-takes/${id}.webp`;
export const SCENE_FOCUS: Readonly<Record<string, number>> = {
  [take('T01')]: .50, [take('T02')]: .42, [take('T03')]: .47, [take('T20')]: .50,
  [bond('B01')]: .50, [bond('B02')]: .42, [bond('B04')]: .56, [bond('B05')]: .50, [bond('B06')]: .52, [bond('B07')]: .42, [bond('B08')]: .52,
  [bond('B09')]: .55, [bond('B12')]: .50, [bond('B13')]: .55, [bond('B17-T01')]: .46, [bond('B17-T02')]: .40, [bond('B17-T03')]: .43, [bond('B18-T02')]: .52, [bond('B18-T03')]: .50,
  [story('bday-T01')]: .50, [story('bday-T03')]: .49, [story('bday-T20')]: .50,
  [story('settle-T01')]: .50, [story('settle-T02')]: .36, [story('settle-T03')]: .48,
  [story('paid-T02')]: .48, [story('paid-T03')]: .47,
  [story('T01-0')]: .48, [story('T20-0')]: .47, [story('w17')]: .45,
  [story('dorm/H04-1')]: .52, [story('dorm/H07-2')]: .54, [story('dorm/H13-0')]: .50, [story('dorm/H19-2')]: .55,
  [story('week2/song-1')]: .48, [story('week2/song-2')]: .46, [story('week2/rest-2')]: .50, [story('week2/video-1')]: .50,
  [bond('B03')]: .42, [bond('B10')]: .49, [bond('B11')]: .50, [bond('B14')]: .48, [bond('B15')]: .50, [bond('B16-drinks')]: .47, [bond('B16-water')]: .60,
  [bond('B18-T01')]: .48, [bond('B18-T20')]: .49,
  [story('bday-T02')]: .50, [story('paid-T01')]: .50, [story('paid-T20')]: .50, [story('settle-T20')]: .54,
  [story('T02-0')]: .46, [story('T02-1')]: .49, [story('T03-0')]: .50, [story('T03-1')]: .51, [story('T20-1')]: .50, [story('w34')]: .52,
  [story('dorm/H13-1')]: .43, [story('dorm/W16-2')]: .50, [story('week2/rest-1')]: .52, [story('week2/field-2')]: .45,
  [story('dorm/H13-2')]: .54, [story('week2/field-1')]: .56, [story('exit-stay-T02')]: .50, [story('exit-T01')]: .48, [story('exit-T02')]: .48, [story('exit-T03')]: .47, [story('w88')]: .44,
  [story('debut')]: .42, [story('monthly-retry')]: .55, [story('week2/video-2')]: .47, [story('w03-cover')]: .48, [story('w08-stage')]: .52,
  // 진행 화면 · 1화 · 직접 본 장면(DEC-374)
  [story('delay')]: .53, [story('seen/T01-again-0')]: .47, [story('seen/T02-0')]: .55, [story('seen/T02-again-1')]: .47, [story('seen/T02-start')]: .52, [story('seen/T03-start')]: .42, [story('seen/T20-0')]: .48, [story('seen/T20-again-1')]: .50, [story('w1-02-junhee-chair')]: .45, [story('w1-03-taegon-mark')]: .45, [story('w1-04-doha-center')]: .48, [story('w1-06a-taegon-question')]: .52,
  [practice('T01-charm05-mid')]: .50, [practice('T01-dance-bad')]: .40, [practice('T01-dance-good')]: .50, [practice('T01-dance-mid')]: .54, [practice('T01-dance03-good')]: .58,
  [practice('T01-dance03-mid')]: .47, [practice('T01-dance11-mid')]: .52, [practice('T01-leave-bad')]: .66, [practice('T01-leave-mid')]: .55,
  [practice('T01-live-mid')]: .42, [practice('T01-rap-bad')]: .50, [practice('T01-rap-mid')]: .47, [practice('T01-rap05-mid')]: .46, [practice('T01-rap06-mid')]: .47, [practice('T01-vocal-good')]: .50,
  [practice('T01-vocal-mid')]: .47, [practice('T02-charm02-mid')]: .48, [practice('T02-clinic-mid')]: .47, [practice('T03-clinic-mid')]: .47, [practice('T20-dance06-mid')]: .41, [practice('T20-dance08-mid')]: .55, [practice('T02-dance-bad')]: .42, [practice('T02-dance-mid')]: .64,
  [practice('T02-dance05-bad')]: .36, [practice('T02-dance05-mid')]: .55, [practice('T02-dance10-mid')]: .46, [practice('T02-rap03-mid')]: .54, [practice('T02-team-mid')]: .42,
  [practice('T02-vocal-bad')]: .50, [practice('T02-vocal-mid')]: .58, [practice('T02-vocal09-mid')]: .50, [practice('T03-charm06-mid')]: .48, [practice('T03-dance02-mid')]: .52,
  [practice('T03-dance07-mid')]: .62, [practice('T03-dance09-mid')]: .50, [practice('T03-leave-mid')]: .53, [practice('T03-rap04-mid')]: .42, [practice('T03-rap07-mid')]: .54, [practice('T03-rehearsal-bad')]: .42,
  [practice('T03-rehearsal-good')]: .50, [practice('T03-rehearsal-mid')]: .48, [practice('T03-vocal-bad')]: .48, [practice('T03-vocal-mid')]: .42, [practice('T03-vocal02-mid')]: .50,
  [practice('T03-vocal11-mid')]: .50, [practice('T20-dance-bad')]: .55, [practice('T20-dance-good')]: .53, [practice('T20-dance-mid')]: .51, [practice('T20-dance04-mid')]: .56,
  [practice('T20-mock-mid')]: .46, [practice('T20-vocal-bad')]: .45, [practice('T20-vocal-good')]: .48, [practice('T20-vocal-mid')]: .48, [practice('T20-vocal04-mid')]: .53,
  // 새로 고른 그림(DEC-375)
  [story('w05-junhee-late')]: .50, [story('w06-doha-ask')]: .58, [story('w07-junhee-door')]: .40, [story('w08-junhee-peek')]: .52, [story('extend')]: .42, [story('w10')]: .56,
  [practice('T01-charm05-bad')]: .42, [practice('T01-rap06-bad')]: .42, [practice('T02-charm02-bad')]: .48, [practice('T02-rap03-good')]: .49, [practice('T02-team-bad')]: .60,
  [practice('T03-charm06-bad')]: .42, [practice('T03-dance09-good')]: .48, [practice('T03-vocal-good')]: .38,
  [practice('T20-vocal06-mid')]: .45, [practice('T20-vocal07-bad')]: .45, [practice('T20-vocal07-good')]: .55, [practice('T20-vocal07-mid')]: .48,
  // 새로 고른 그림 36장(DEC-385)
  [practice('T01-charm-bad')]: .45, [practice('T01-charm-mid')]: .50, [practice('T01-vocal-bad')]: .47, [practice('T20-charm-bad')]: .47, [practice('T20-charm-mid')]: .42,
  [practice('T20-rap-bad')]: .58, [practice('T20-rap-mid')]: .52, [practice('T03-rap-mid')]: .45, [practice('T02-charm-mid')]: .42, [practice('T02-vocal-good')]: .42,
  [practice('T02-dance01-mid')]: .50, [practice('T03-dance02-good')]: .47, [practice('T02-dance10-bad')]: .32, [practice('T01-clinic-mid')]: .48, [practice('T02-clinic-bad')]: .38, [practice('T01-leave-good')]: .42,
  [practice('T20-leave-mid')]: .58, [practice('T20-charm07-mid')]: .42, [practice('T02-rap03-bad')]: .38, [practice('T20-vocal06-bad')]: .50, [story('seen/T01-start')]: .56, [story('seen/T02-1')]: .42,
  [story('seen/T02-again-0')]: .62, [story('seen/T20-start')]: .33, [story('w104')]: .35,
  // 1~8화 고르기(DEC-386)
  [story('w1-06b-seungjae-glance')]: .42, [story('w04-doha-phone')]: .52,
  // 새 배경으로 다시 그린 다섯 장(DEC-387). w1-02-junhee-chair는 위에 있음
  [story('w1-00-junhee')]: .48, [story('w1-09')]: .50, // DEC-392
  [story('w1-00-taegon')]: .42, [story('w1-00-seungjae')]: .50, [story('w1-00-doha')]: .52, // 첫 대면(DEC-389)
  ['scene/ceo/ceo-03-cafe.webp']: .58, [story('w02-seungjae-monitor')]: .42, [story('ceo-report')]: .55, // DEC-388
  ['scene/ceo/ceo-01-phone.webp']: .42, ['scene/ceo/ceo-04-tape.webp']: .35, [story('w05-ceo-photo')]: .52, [story('w08-seungjae-record')]: .47,
  // 새로 고른 그림 16장(DEC-410)
  [practice('T01-rap-good')]: .55, [practice('T02-dance-good')]: .52, [practice('T03-dance02-bad')]: .38,
  [practice('T01-rap06-good')]: .48, [practice('T01-rap05-bad')]: .38, [practice('T20-vocal04-bad')]: .47, [practice('T20-vocal06-good')]: .52,
  [practice('T02-vocal09-good')]: .54, [practice('T20-mock-bad')]: .46, [practice('T20-rap08-mid')]: .50, [practice('T03-dance-mid')]: .45,
  // 새로 고른 그림 7장(DEC-415)
  [practice('T02-dance05-good')]: .48, [practice('T03-leave-good')]: .46, [practice('T03-dance07-good')]: .45, [practice('T02-charm02-good')]: .40,
  [practice('T01-charm05-good')]: .40, [practice('T01-live-good')]: .45, [story('dorm/H19-0')]: .42,
  // 월~금 카드(DEC-419)
  [day('lesson-T03')]: .50, [day('lesson-T02')]: .46, [day('specialty-T02')]: .40, [day('mock-T03')]: .40,
  [day('duovideo-T02-T03')]: .55, [day('letter-T03')]: .55, [day('camera-T03')]: .62,
  // 새로 고른 그림 25장(DEC-422)
  [day('dorm-T03')]: .42, [day('dorm-T20')]: .56, [day('letter-T02')]: .55, [day('fanlive-T01')]: .42,
  [day('fanlive-T03')]: .55, [day('fanlive-T20')]: .52, [day('mock-T01')]: .45, [day('mock-T20')]: .45,
  [day('photo-T01')]: .42, [day('escort-T02')]: .45, [day('escort-T03')]: .58, [day('escort-T20')]: .56,
  [day('practice-T01')]: .42, [day('live-T02-T03')]: .35, [day('lesson-T01')]: .58,
  [practice('T20-dance04-bad')]: .45, [practice('T20-dance04-good')]: .42, [practice('T01-dance11-good')]: .50,
  [practice('T01-dance11-bad')]: .50, [practice('T03-leave-bad')]: .42,
  [story('w08-nhf')]: .52, // 8주 NHF 데뷔 무대(DEC-423)
  // 새로 고른 그림 19장(DEC-424)
  [day('free-T01')]: .53, [day('camera-T01')]: .49, [day('photo-T02')]: .54, [day('photo-T20')]: .48,
  [day('dorm-T01')]: .51, [day('camera-T02')]: .57, [day('adshoot-T01')]: .51, [day('adshoot-T02')]: .54,
  [day('free-T02')]: .54, [day('photo-T03')]: .48, [practice('T03-dance07-bad')]: .54, [practice('T20-charm04-mid')]: .49,
  [practice('T03-charm06-good')]: .42, [practice('T20-mock-good')]: .53, [practice('T02-rap-mid')]: .50,
  [practice('T03-rap-bad')]: .45, [practice('T03-dance-good')]: .42,
  // 새로 고른 그림 5장(DEC-426)
  [day('letter-T20')]: .51, [practice('T03-vocal11-good')]: .62,
  [practice('T01-rap05-good')]: .50,
  // 새로 고른 그림 51장(DEC-427)
  [day('mock-T02')]: .42, [day('letter-T01')]: .53, [day('dorm-T02')]: .46, [day('free-T03')]: .49,
  [day('studio-T20')]: .48, [day('duo-T01-T03')]: .45, [day('duo-T01-T20')]: .59, [day('duo-T02-T20')]: .51,
  [day('duovideo-T01-T03')]: .55, [day('live-T01-T03')]: .51, [day('photo-T01-T03')]: .64, [day('camera-T01-T02')]: .48,
  [day('free-T01-T03')]: .48, [day('dorm-T01-T03')]: .52, [day('trip-T02-T20')]: .60, [day('mediate-T02-T03')]: .51,
  [practice('T02-vocal02-mid')]: .48, [practice('T20-vocal02-mid')]: .53, [practice('T03-vocal03-mid')]: .53, [practice('T20-vocal03-mid')]: .39,
  [practice('T01-vocal04-mid')]: .53, [practice('T02-vocal04-mid')]: .37, [practice('T03-vocal08-mid')]: .58, [practice('T20-vocal08-mid')]: .46,
  [practice('T01-vocal09-mid')]: .41, [practice('T03-vocal09-mid')]: .35, [practice('T01-vocal10-mid')]: .48, [practice('T02-vocal10-mid')]: .56,
  [practice('T03-vocal10-mid')]: .44, [practice('T20-vocal10-mid')]: .36, [practice('T01-vocal11-mid')]: .44, [practice('T01-dance01-mid')]: .59,
  [practice('T03-dance01-mid')]: .53, [practice('T20-dance01-mid')]: .49, [practice('T20-dance02-mid')]: .62, [practice('T01-dance05-mid')]: .51,
  [practice('T03-dance05-mid')]: .46, [practice('T20-dance05-mid')]: .52, [practice('T20-vocal01-mid')]: .55, [practice('T01-vocal03-mid')]: .64,
  [practice('T02-vocal03-mid')]: .66, [practice('T01-vocal05-mid')]: .53, [practice('T02-vocal05-mid')]: .47, [practice('T03-vocal05-mid')]: .51,
  [practice('T20-vocal05-mid')]: .51, [practice('T20-vocal09-mid')]: .47, [practice('T02-vocal11-mid')]: .50, [practice('T20-vocal11-mid')]: .52,
  [practice('T01-dance04-mid')]: .50, [practice('T02-dance04-mid')]: .43, [practice('T01-vocal01-mid')]: .55,
  // 새로 고른 그림 16장(DEC-428)
  [day('adshoot-T20')]: .40, [day('adshoot-T03')]: .53, [day('free-T20')]: .46, [day('duo-T02-T03')]: .49,
  [day('dorm-T01-T02')]: .48, [day('free-T01-T02')]: .51, [day('adshoot-T01-T03')]: .49, [day('photo-T01-T20')]: .55,
  [day('mock-T02-T03')]: .47, [day('lesson-T01-T03')]: .46, [day('studio-T03-T20')]: .50, [day('escort-T01-T03')]: .51,
  [practice('T20-dance11-mid')]: .43, [practice('T03-vocal04-mid')]: .40, [practice('T01-vocal08-mid')]: .41, [practice('T03-dance03-mid')]: .43,
  // 새로 고른 그림 19장(DEC-429)
  [day('live-T01-T20')]: .48, [day('free-T02-T20')]: .46, [day('dorm-T02-T20')]: .52, [day('studio-T02-T20')]: .50,
  [day('duo-T01-T02')]: .61, [practice('T01-rap01-mid')]: .36, [practice('T01-rap04-mid')]: .45, [practice('T02-rap04-mid')]: .43,
  [practice('T20-rap04-mid')]: .41, [practice('T02-rap06-mid')]: .54, [practice('T03-rap06-mid')]: .56, [practice('T20-rap06-mid')]: .46,
  [practice('T01-charm02-mid')]: .41, [practice('T03-charm02-mid')]: .56, [practice('T20-charm02-mid')]: .43, [practice('T20-live-mid')]: .60,
  [practice('T01-dance01-good')]: .42, [practice('T20-dance01-good')]: .39,
  // 새로 고른 그림 42장(DEC-430)
  [day('free-T01-T20')]: .56, [day('live-T03-T20')]: .44, [day('live-T01-T02')]: .47, [day('camera-T20')]: .47,
  [practice('T03-vocal09-good')]: .53, [practice('T03-vocal04-good')]: .66, [practice('T02-vocal02-good')]: .50, [practice('T02-dance09-good')]: .53,
  [practice('T03-dance05-good')]: .44, [practice('T20-dance10-good')]: .48, [practice('T01-dance05-good')]: .52, [practice('T02-dance08-good')]: .51,
  [practice('T03-dance03-good')]: .48, [practice('T20-dance09-good')]: .51, [practice('T02-dance10-good')]: .49, [practice('T02-dance08-mid')]: .53,
  [practice('T20-dance10-mid')]: .46, [practice('T20-rap04-good')]: .48, [practice('T03-rap01-good')]: .50, [practice('T02-rap07-mid')]: .50,
  [practice('T02-rap08-mid')]: .58, [practice('T02-rap09-mid')]: .50, [practice('T03-rap06-good')]: .46, [practice('T02-rap06-good')]: .50,
  [practice('T02-rap05-mid')]: .50, [practice('T20-rap02-good')]: .50, [practice('T02-rap01-mid')]: .58, [practice('T20-rap01-good')]: .53,
  [practice('T02-rap07-good')]: .54, [practice('T02-rap04-good')]: .51, [practice('T01-rap08-good')]: .48, [practice('T03-rap09-mid')]: .51,
  [practice('T03-charm01-good')]: .50, [practice('T01-charm04-mid')]: .42, [practice('T03-charm02-good')]: .40, [practice('T03-vocal01-mid')]: .48,
  [practice('T02-vocal06-mid')]: .53, [practice('T02-vocal08-mid')]: .53, [practice('T03-dance06-mid')]: .54, [practice('T02-dance03-mid')]: .50,
  [practice('T20-dance03-mid')]: .53, [practice('T02-live-mid')]: .51,
  // 새로 고른 그림 41장(DEC-432)
  [day('fanlive-T02')]: .46, [day('lesson-T20')]: .43, [day('practice-T02')]: .51, [day('practice-T20')]: .49,
  [day('escort-T03-T20')]: .55, [day('studio-T01')]: .54, [day('live-T02-T20')]: .49, [day('trip-T01-T03')]: .50,
  [day('free-T02-T03')]: .52, [day('mock-T01-T03')]: .50, [day('specialty-T01')]: .52, [practice('T03-vocal06-mid')]: .50,
  [practice('T01-vocal09-good')]: .48, [practice('T01-vocal02-mid')]: .48, [practice('T03-vocal07-mid')]: .46, [practice('T01-vocal11-good')]: .46,
  [practice('T02-vocal07-mid')]: .51, [practice('T01-vocal01-good')]: .44, [practice('T01-vocal07-mid')]: .54, [practice('T01-dance06-mid')]: .48,
  [practice('T20-dance09-mid')]: .51, [practice('T20-dance02-good')]: .52, [practice('T03-dance11-good')]: .56, [practice('T01-dance09-good')]: .53,
  [practice('T02-dance09-mid')]: .52, [practice('T20-dance08-good')]: .54, [practice('T20-rap09-mid')]: .64, [practice('T20-rap03-good')]: .51,
  [practice('T01-rap04-good')]: .50, [practice('T03-charm07-mid')]: .46, [practice('T02-charm03-good')]: .53, [practice('T03-charm01-mid')]: .46,
  [practice('T20-charm06-good')]: .42, [practice('T03-charm05-good')]: .53, [practice('T20-charm04-good')]: .60, [practice('T02-charm07-good')]: .55,
  [practice('T20-rehearsal-mid')]: .50, [practice('T01-rehearsal-mid')]: .49, [practice('T01-mock-mid')]: .46, [practice('T01-mock-good')]: .49,
  [practice('T20-live-good')]: .51,
  // 새로 고른 실패 그림 19장(DEC-434)
  [practice('T03-vocal02-bad')]: .45, [practice('T03-vocal09-bad')]: .50, [practice('T02-vocal08-bad')]: .54, [practice('T02-vocal07-bad')]: .51,
  [practice('T20-vocal02-bad')]: .47, [practice('T20-vocal10-bad')]: .44, [practice('T01-vocal01-bad')]: .49, [practice('T02-vocal10-bad')]: .42,
  [practice('T20-vocal09-bad')]: .46, [practice('T01-vocal04-bad')]: .44, [practice('T02-vocal02-bad')]: .51, [practice('T03-vocal11-bad')]: .38,
  [practice('T02-vocal01-bad')]: .41, [practice('T20-vocal11-bad')]: .39, [practice('T03-vocal10-bad')]: .51, [practice('T20-dance05-bad')]: .52,
  [practice('T01-dance04-bad')]: .49, [practice('T02-dance08-bad')]: .52, [practice('T02-vocal03-bad')]: .46,
  // 새로 고른 그림 23장(DEC-436)
  [day('studio-T02')]: .50, [day('specialty-T03')]: .50, [day('studio-T03')]: .48, [day('practice-T01-T03')]: .52,
  [day('leave-T02-T20')]: .50, [day('choreo-T01-T02')]: .46, [day('dorm-T02-T03')]: .52, [day('leave-T01-T02')]: .45,
  [day('meal-T02-T20')]: .50, [day('leave-T02')]: .55, [day('leave-T03')]: .58, [practice('T01-vocal06-mid')]: .50,
  [practice('T02-vocal04-good')]: .52, [practice('T02-vocal05-good')]: .48, [practice('T02-vocal11-good')]: .50, [practice('T03-vocal06-good')]: .48,
  [practice('T03-vocal10-good')]: .47, [practice('T20-vocal02-good')]: .47, [practice('T20-vocal04-good')]: .42, [practice('T20-vocal10-good')]: .48,
  [practice('T02-vocal06-good')]: .48, [practice('T20-vocal09-good')]: .50, [practice('T02-vocal01-mid')]: .53,
  // 새로 고른 그림 77장(DEC-437)
  [practice('T01-dance02-good')]: .50, [practice('T01-dance04-good')]: .46, [practice('T01-dance07-good')]: .46, [practice('T01-dance08-mid')]: .45,
  [practice('T01-dance09-mid')]: .53, [practice('T03-dance04-mid')]: .53, [practice('T20-dance05-good')]: .52, [practice('T01-rap03-mid')]: .50,
  [practice('T02-rap09-good')]: .50, [practice('T03-rap02-mid')]: .43, [practice('T20-rap07-good')]: .54, [practice('T02-charm01-mid')]: .48,
  [practice('T02-charm03-mid')]: .49, [practice('T02-charm04-good')]: .47, [practice('T02-charm05-good')]: .45, [practice('T03-charm04-good')]: .56,
  [practice('T03-charm07-good')]: .53, [practice('T20-charm01-mid')]: .52, [practice('T20-charm01-good')]: .47, [practice('T20-charm03-mid')]: .50,
  [practice('T20-charm06-mid')]: .50, [practice('T20-charm07-good')]: .50, [practice('T01-charm01-good')]: .56, [practice('T01-clinic-good')]: .50,
  [practice('T01-rehearsal-good')]: .45, [practice('T02-clinic-good')]: .63, [practice('T02-leave-mid')]: .50, [practice('T02-rehearsal-good')]: .48,
  [practice('T02-rehearsal-mid')]: .48, [practice('T03-clinic-good')]: .47, [practice('T03-mock-mid')]: .50, [practice('T20-clinic-mid')]: .48,
  [practice('T01-rap07-mid')]: .48, [practice('T20-rap02-mid')]: .44, [practice('T01-charm03-mid')]: .45, [practice('T02-charm04-mid')]: .48,
  [practice('T03-charm03-mid')]: .49, [practice('T03-charm04-mid')]: .52, [practice('T20-rap01-mid')]: .50, [practice('T01-charm06-good')]: .50,
  [practice('T02-charm06-good')]: .47, [practice('T02-charm07-mid')]: .53, [practice('T01-vocal02-bad')]: .43, [practice('T01-vocal03-bad')]: .50,
  [practice('T01-vocal05-bad')]: .47, [practice('T01-vocal06-bad')]: .48, [practice('T01-vocal07-bad')]: .44, [practice('T01-vocal11-bad')]: .40,
  [practice('T02-vocal06-bad')]: .50, [practice('T02-vocal11-bad')]: .48, [practice('T03-vocal07-bad')]: .50, [practice('T03-vocal08-bad')]: .38,
  [practice('T01-dance05-bad')]: .50, [practice('T02-dance01-bad')]: .47, [practice('T02-dance11-bad')]: .50, [practice('T03-dance03-bad')]: .44,
  [practice('T03-dance06-bad')]: .55, [practice('T03-dance10-bad')]: .53, [practice('T20-dance06-bad')]: .50, [practice('T01-rap01-bad')]: .50,
  [practice('T01-rap03-bad')]: .55, [practice('T01-rap04-bad')]: .48, [practice('T01-rap07-bad')]: .50, [practice('T01-rap08-bad')]: .44,
  [practice('T01-rap09-bad')]: .50, [practice('T03-rap04-bad')]: .50, [practice('T03-rap05-bad')]: .48, [practice('T03-rap09-bad')]: .53,
  [practice('T20-rap05-bad')]: .44, [practice('T20-rap07-bad')]: .50, [practice('T20-rap09-bad')]: .53, [practice('T02-rap06-bad')]: .48,
  [practice('T01-charm02-bad')]: .40, [practice('T01-charm07-bad')]: .48, [practice('T03-charm01-bad')]: .53, [practice('T03-charm07-bad')]: .53,
  [practice('T20-charm06-bad')]: .48,
  // 새로 고른 그림 6장(DEC-438)
  [practice('T01-vocal05-good')]: .52, [practice('T01-vocal07-good')]: .50,
  [practice('T01-vocal10-good')]: .50, [practice('T02-vocal01-good')]: .50, [practice('T02-vocal03-good')]: .50, [practice('T03-vocal08-good')]: .52,
  // 새로 고른 그림 25장(DEC-439)
  [practice('T01-dance07-mid')]: .50, [practice('T03-dance01-good')]: .55, [practice('T03-dance06-good')]: .47, [practice('T03-dance10-mid')]: .45,
  [practice('T03-dance11-mid')]: .50, [practice('T01-rap09-mid')]: .55, [practice('T03-rap08-good')]: .55, [practice('T01-rap02-mid')]: .52,
  [practice('T01-charm04-good')]: .50, [practice('T20-charm05-mid')]: .50, [practice('T02-mock-mid')]: .48, [practice('T03-live-mid')]: .50,
  [practice('T20-clinic-good')]: .55, [practice('T20-rehearsal-good')]: .53, [practice('T01-dance10-good')]: .50, [practice('T02-dance01-good')]: .47,
  [practice('T02-dance11-good')]: .50, [practice('T02-rap01-good')]: .52, [practice('T03-rap05-good')]: .45, [practice('T03-rap09-good')]: .60,
  [practice('T20-rap06-good')]: .47, [practice('T20-rap08-good')]: .45, [practice('T01-charm03-good')]: .52, [practice('T03-charm03-good')]: .52,
  [practice('T20-charm02-good')]: .52,
  // 새로 고른 그림 9장(DEC-442)
  [day('leave-T20')]: .36, [day('escort-T01')]: .62, [day('practice-T03')]: .45, [day('specialty-T20')]: .55,
  [practice('T01-vocal03-good')]: .50, [practice('T01-vocal04-good')]: .50, [practice('T02-vocal08-good')]: .52, [practice('T03-vocal01-good')]: .62,
  [practice('T02-leave-good')]: .55,
  // 새로 고른 그림 5장(DEC-443)
  [day('escort-T02-T20')]: .42, [day('photo-T01-T02')]: .48, [day('duovideo-T01-T20')]: .50, [day('dinner-T03-T20')]: .48,
  [practice('T03-vocal02-good')]: .50,
  // 새로 고른 그림 49장(DEC-445)
  [practice('T01-charm02-good')]: .42, [practice('T01-charm07-good')]: .50, [practice('T01-lead-good')]: .50, [practice('T01-live-bad')]: .55,
  [practice('T01-rap01-good')]: .50, [practice('T01-vocal08-good')]: .55, [practice('T01-dance07-bad')]: .45, [practice('T01-vocal09-bad')]: .50,
  [practice('T02-charm-bad')]: .50, [practice('T02-charm06-mid')]: .50, [practice('T02-dance03-good')]: .48, [practice('T02-live-bad')]: .52,
  [practice('T02-dance04-bad')]: .50, [practice('T02-dance09-bad')]: .48, [practice('T02-rap04-bad')]: .55, [practice('T03-charm-bad')]: .52,
  [practice('T03-charm-good')]: .50, [practice('T03-dance04-good')]: .55, [practice('T03-dance08-mid')]: .48, [practice('T03-lead-mid')]: .60,
  [practice('T03-mock-good')]: .50, [practice('T03-rap-good')]: .45, [practice('T03-rap02-good')]: .50, [practice('T03-rap03-good')]: .48,
  [practice('T03-rap04-good')]: .50, [practice('T03-rap08-mid')]: .52, [practice('T03-charm05-bad')]: .50, [practice('T03-dance11-bad')]: .50,
  [practice('T03-mock-bad')]: .50, [practice('T03-rap03-bad')]: .45, [practice('T03-rap08-bad')]: .50, [practice('T03-vocal03-bad')]: .50,
  [practice('T20-charm02-bad')]: .52, [practice('T20-dance03-good')]: .50, [practice('T20-rap03-mid')]: .50, [practice('T20-rap05-mid')]: .50,
  [practice('T20-rap09-good')]: .50, [practice('T20-charm05-bad')]: .45, [practice('T20-dance09-bad')]: .52, [practice('T20-dance11-bad')]: .50,
  [practice('T20-leave-bad')]: .48, [practice('T20-rap02-bad')]: .50, [practice('T20-rap04-bad')]: .50, [practice('T20-vocal01-bad')]: .50,
  [practice('T20-vocal08-bad')]: .50, [practice('T02-charm01-good')]: .50, [practice('T02-lead-good')]: .48, [practice('T02-live-good')]: .50,
  [practice('T03-dance08-bad')]: .50,
  // 새로 고른 그림 17장(DEC-447)
  [day('joint-T02-T03')]: .50, [day('leave-T01-T03')]: .50, [day('lesson-T02-T03')]: .50, [day('photo-T02-T03')]: .52,
  [day('rehearsal-T01-T03')]: .50, [day('studio-T02-T03')]: .45, [practice('T03-live-bad')]: .55, [practice('T01-charm-good')]: .50,
  [practice('T01-charm03-bad')]: .62, [practice('T01-dance02-mid')]: .49, [practice('T01-rap02-good')]: .48, [practice('T01-rap08-mid')]: .50,
  [practice('T01-rap09-good')]: .50, [practice('T01-vocal02-good')]: .42, [practice('T01-vocal06-good')]: .50, [practice('T01-vocal08-bad')]: .45,
  [practice('T02-dance02-good')]: .50,
  // 새로 고른 그림 26장(DEC-448)
  [day('camera-T02-T03')]: .50, [practice('T02-charm05-bad')]: .45, [practice('T02-leave-bad')]: .47, [practice('T02-rap-good')]: .51,
  [practice('T02-rap02-good')]: .49, [practice('T02-rap02-mid')]: .55, [practice('T02-rap05-good')]: .42, [practice('T02-rap08-bad')]: .44,
  [practice('T02-rap08-good')]: .50, [practice('T02-team-good')]: .50, [practice('T02-vocal09-bad')]: .58, [practice('T03-charm03-bad')]: .38,
  [practice('T03-rap03-mid')]: .53, [practice('T03-rap05-mid')]: .42, [practice('T03-vocal06-bad')]: .50, [practice('T20-charm03-bad')]: .53,
  [practice('T20-charm05-good')]: .45, [practice('T20-clinic-bad')]: .50, [practice('T20-dance07-good')]: .42, [practice('T20-dance07-mid')]: .52,
  [practice('T20-dance08-bad')]: .50, [practice('T20-lead-mid')]: .40, [practice('T20-leave-good')]: .50, [practice('T20-rap-good')]: .52,
  [practice('T20-rap05-good')]: .53, [practice('T20-vocal03-good')]: .50,
  // 새로 고른 그림 17장(DEC-449)
  [day('photo-T02-T20')]: .50, [day('free-T03-T20')]: .47, [day('leave-T02-T03')]: .50, [day('mock-T02-T20')]: .50,
  [practice('T01-charm01-bad')]: .50, [practice('T01-charm06-mid')]: .60, [practice('T01-dance08-bad')]: .50, [practice('T01-dance10-mid')]: .57,
  [practice('T02-charm03-bad')]: .53, [practice('T02-dance07-good')]: .50, [practice('T02-vocal05-bad')]: .50, [practice('T03-rap07-good')]: .45,
  [practice('T03-vocal01-bad')]: .47, [practice('T20-charm03-good')]: .52, [practice('T20-dance07-bad')]: .45, [practice('T20-lead-good')]: .50,
  [practice('T20-live-bad')]: .47,
  // 새로 고른 그림 27장(DEC-450)
  [day('mock-T03-T20')]: .52, [day('rehearsal-T01-T20')]: .49, [day('trip-T02-T03')]: .52, [day('dinner-T02-T03')]: .49,
  [day('duovideo-T02-T20')]: .44, [day('escort-T02-T03')]: .50, [day('joint-T01-T20')]: .52, [day('meal-T02-T03')]: .51,
  [day('specialty-T01-T20')]: .52, [day('letter-T02-T03')]: .52, [practice('T01-dance03-bad')]: .46, [practice('T01-vocal10-bad')]: .50,
  [practice('T02-charm-good')]: .49, [practice('T02-charm05-mid')]: .53, [practice('T03-charm02-bad')]: .49, [practice('T03-dance04-bad')]: .42,
  [practice('T20-dance01-bad')]: .50, [practice('T20-dance03-bad')]: .57, [practice('T20-rap06-bad')]: .48, [practice('T20-rap07-mid')]: .47,
  [practice('T01-dance06-good')]: .51, [practice('T01-lead-bad')]: .50, [practice('T02-charm01-bad')]: .50, [practice('T02-mock-good')]: .52,
  [practice('T02-rehearsal-bad')]: .50, [practice('T03-clinic-bad')]: .50, [practice('T03-dance08-good')]: .50,
  // 새로 고른 그림 8장(DEC-452)
  [day('camera-T01-T20')]: .43, [day('choreo-T02-T03')]: .56, [day('mock-T01-T20')]: .52, [day('studio-T01-T03')]: .51,
  [day('choreo-T01-T20')]: .50, [practice('T01-rap07-good')]: .51, [practice('T03-dance10-good')]: .49, [practice('T20-dance06-good')]: .54,
  // 새로 고른 그림 35장(DEC-453)
  [day('adshoot-T01-T02')]: .42, [day('dorm-T01-T20')]: .50, [day('duo-T03-T20')]: .50, [day('fanlive-T02-T03')]: .49,
  [day('leave-T03-T20')]: .50, [day('meal-T01-T02')]: .49, [day('mediate-T01-T20')]: .46, [practice('T01-charm04-bad')]: .50,
  [practice('T01-charm06-bad')]: .62, [practice('T01-dance06-bad')]: .45, [practice('T01-mock-bad')]: .43, [practice('T01-rehearsal-bad')]: .51,
  [practice('T01-team-good')]: .52, [practice('T02-charm04-bad')]: .52, [practice('T02-dance07-mid')]: .55, [practice('T02-lead-bad')]: .49,
  [practice('T02-rap09-bad')]: .54, [practice('T02-vocal04-bad')]: .57, [practice('T03-charm05-mid')]: .47, [practice('T03-dance01-bad')]: .42,
  [practice('T03-dance05-bad')]: .53, [practice('T03-live-good')]: .53, [practice('T03-rap01-mid')]: .42, [practice('T03-rap02-bad')]: .51,
  [practice('T03-team-bad')]: .50, [practice('T03-vocal07-good')]: .47, [practice('T20-charm-good')]: .48, [practice('T20-charm01-bad')]: .50,
  [practice('T20-charm04-bad')]: .52, [practice('T20-rap01-bad')]: .42, [practice('T20-rap08-bad')]: .53, [practice('T20-team-bad')]: .56,
  [practice('T20-vocal03-bad')]: .48, [practice('T20-vocal05-bad')]: .49, [practice('T01-rap02-bad')]: .50,
  // 새로 고른 그림 19장(DEC-454)
  [day('escort-T01-T02')]: .50, [day('photo-T03-T20')]: .49, [practice('T01-charm07-mid')]: .54, [practice('T01-clinic-bad')]: .50,
  [practice('T01-dance02-bad')]: .49, [practice('T01-dance08-good')]: .51, [practice('T01-team-mid')]: .47, [practice('T02-dance06-good')]: .55,
  [practice('T02-vocal10-good')]: .47, [practice('T03-charm-mid')]: .54, [practice('T03-lead-good')]: .52, [practice('T03-rap07-bad')]: .46,
  [practice('T03-vocal03-good')]: .50, [practice('T20-dance10-bad')]: .56, [practice('T20-lead-bad')]: .53, [practice('T20-team-mid')]: .53,
  [practice('T20-vocal01-good')]: .50, [practice('T20-vocal05-good')]: .53, [practice('T20-vocal11-good')]: .50,
  // 새로 고른 그림 19장(DEC-456)
  [day('adshoot-T01-T20')]: .48, [day('fanlive-T01-T03')]: .52, [day('mediate-T01-T02')]: .50, [day('practice-T01-T02')]: .52,
  [day('practice-T02-T20')]: .50, [day('rehearsal-T01-T02')]: .50, [day('trip-T01-T02')]: .53, [day('adshoot-T02-T03')]: .50,
  [day('adshoot-T02-T20')]: .49, [day('joint-T01-T02')]: .47, [day('studio-T01-T02')]: .52, [practice('T01-charm01-mid')]: .50,
  [practice('T01-lead-mid')]: .44, [practice('T01-rap03-good')]: .52, [practice('T02-dance03-bad')]: .40, [practice('T02-dance06-mid')]: .50,
  [practice('T02-mock-bad')]: .50, [practice('T20-dance02-bad')]: .50, [practice('T20-team-good')]: .45,
  // 새로 고른 그림 21장(DEC-457)
  [day('camera-T02-T20')]: .50, [day('choreo-T03-T20')]: .50, [day('joint-T03-T20')]: .46, [day('letter-T03-T20')]: .50,
  [day('letter-T01-T02')]: .50, [day('practice-T02-T03')]: .50, [day('rehearsal-T03-T20')]: .45, [day('specialty-T01-T03')]: .50,
  [day('specialty-T02-T03')]: .50, [day('trip-T03-T20')]: .48, [practice('T02-charm06-bad')]: .50, [practice('T02-dance06-bad')]: .42,
  [practice('T02-dance11-mid')]: .52, [practice('T02-lead-mid')]: .50, [practice('T03-dance09-bad')]: .50, [practice('T03-vocal05-good')]: .42,
  [practice('T02-dance02-bad')]: .48, [practice('T02-dance02-mid')]: .55, [practice('T02-rap-bad')]: .50, [practice('T03-dance-bad')]: .50,
  [practice('T03-rap06-bad')]: .42,
  // 새로 고른 그림 6장(DEC-460)
  [practice('T01-dance09-bad')]: .50, [practice('T01-dance10-bad')]: .32, [practice('T02-dance04-good')]: .42, [practice('T03-team-mid')]: .42,
  [practice('T03-vocal05-bad')]: .35, [practice('T20-rap03-bad')]: .40,
  // 새로 고른 그림 1장(DEC-462)
  [practice('T02-dance07-bad')]: .55,
  // 새로 고른 그림 3장(DEC-463)
  [day('camera-T03-T20')]: .49, [practice('T02-rap07-bad')]: .50, [practice('T03-rap01-bad')]: .47,
  // 새로 고른 그림 5장(DEC-464)
  [day('dinner-T01-T03')]: .50, [day('mediate-T01-T03')]: .52, [day('mediate-T02-T20')]: .50, [day('specialty-T03-T20')]: .54,
  [practice('T20-dance11-good')]: .50,
  // 새로 고른 그림 6장(DEC-465)
  [day('choreo-T01-T03')]: .45, [day('joint-T02-T20')]: .55, [day('letter-T01-T03')]: .45, [practice('T02-vocal07-good')]: .60,
  [practice('T20-vocal08-good')]: .42, [practice('T01-team-bad')]: .55,
  // 새로 고른 그림 8장(DEC-467)
  [day('dinner-T01-T02')]: .50, [day('practice-T03-T20')]: .52, [day('camera-T01-T03')]: .45, [day('rehearsal-T02-T03')]: .50,
  [day('rehearsal-T02-T20')]: .55, [practice('T02-rap05-bad')]: .50, [practice('T03-vocal04-bad')]: .45, [practice('T20-charm07-bad')]: .50,
  // 이벤트에 붙인 그림 27장(DEC-479)
  [story('six-photo-a')]: .50, [story('six-photo-b')]: .50, [story('six-guide-a')]: .50, [story('six-guide-c')]: .50,
  [story('six-pay-0')]: .50, [story('six-pay-1')]: .50, [story('six-pay-3')]: .50, [story('six-pay-5')]: .50,
  [story('six-practice')]: .50, [story('six-guide')]: .50, [story('six-guide-b')]: .50, [story('tae-live')]: .50,
  [series('A10')]: .50, [series('A17')]: .50, [series('A19')]: .50, [series('A26')]: .50,
  [series('A30')]: .50, [series('L03')]: .50, [series('L15')]: .50, [series('L17')]: .50,
  [series('F16')]: .50, [series('A04')]: .50, [series('A27')]: .50, [series('L14')]: .50,
  [series('L16')]: .50, [series('L18')]: .50, [day('choreo-T02-T20')]: .48,
  // 43차에서 고른 이벤트 그림 25장과 식사 카드 1장(DEC-490)
  [story('six-photo')]: .50, [story('six-photo-c')]: .50, [story('six-song-b')]: .50, [story('six-song-c')]: .50,
  [story('six-fan')]: .50, [story('six-pay-2')]: .50, [series('A03')]: .50, [series('A07')]: .50,
  [series('A11')]: .50, [series('A21')]: .50, [series('A25')]: .50, [series('L08')]: .50,
  [series('L13')]: .50, [series('L21')]: .50, [series('L24')]: .50, [series('H04')]: .50,
  [series('H12')]: .50, [series('F03')]: .50, [series('F07')]: .50, [series('F10')]: .50,
  [series('E03')]: .50, [series('E04')]: .50, [series('G04')]: .50, [series('Z03')]: .50,
  [series('Z06')]: .50, [day('meal-T03-T20')]: .48,
  // 44차에서 고른 이벤트 그림 15장(DEC-491)
  [story('six-practice-b')]: .42, [series('A06')]: .50, [series('A28')]: .50, [series('A29')]: .52,
  [series('A32')]: .52, [series('L10')]: .45, [series('L23')]: .52, [series('H10')]: .45,
  [series('H16')]: .52, [series('F04')]: .48, [series('G10')]: .52, [series('G13')]: .50,
  [story('dorm/T01-0')]: .52, [story('dorm/D01-0')]: .50, [story('dorm/J01-0')]: .50,
};

export const isScene = (path: string | null | undefined): boolean => !!path && Object.prototype.hasOwnProperty.call(SCENE_FOCUS, path);

/**
 * object-position · background-position 값. frame = 그림을 담는 칸의 가로 / 세로(cover로 채울 때).
 * 새 장면 그림이 아니면 fallback을 그대로 돌려줌.
 */
export function scenePos(path: string | null | undefined, frame: number, fallback = '50% 50%'): string {
  if (!isScene(path)) return fallback;
  const seen = frame / (SCENE_W / SCENE_H); // 보이는 너비의 비율
  if (seen >= 1) return '50% 0%';
  const at = Math.min(1, Math.max(0, (SCENE_FOCUS[path!]! - seen / 2) / (1 - seen)));
  return `${Math.round(at * 100)}% 0%`;
}

/** 이야기 한 편에 붙인 그림. 없으면 글만 보인다 */
export const seriesArt = (id: string): string | undefined => (isScene(series(id)) ? series(id) : undefined);

/** 그날 카드에 나오는 멤버와 똑같은 사람들이 그려진 그림. 없으면 undefined(지금처럼 방과 멤버를 겹쳐 그림) */
export function dayArt(act: string, who: readonly string[]): string | undefined {
  const path = day([act, ...[...who].sort()].join('-'));
  return isScene(path) ? path : undefined;
}

/** 여럿이 하는 날: 딱 맞는 그림이 없으면 그 가운데 몇 사람을 그린 그림(DEC-422). 둘을 그린 그림이 여러 장이면 turn에 따라 돌아가며(DEC-427) */
export function dayPart(act: string, team: readonly string[], turn = 0): string | undefined {
  const head = day(act + '-').slice(0, -'.webp'.length);
  const who = (p: string) => p.slice(head.length, -'.webp'.length).split('-');
  const fit = Object.keys(SCENE_FOCUS).filter(p => p.startsWith(head) && who(p).every(id => team.includes(id)));
  const two = fit.filter(p => who(p).length > 1);
  const list = two.length ? two : fit;
  return list[turn % (list.length || 1)];
}

/** 누가 나와도 되는 날에 가끔 보여 줄, 둘을 그린 그림(DEC-427) */
export const dayPair = (act: string, team: readonly string[], turn: number): string | undefined => {
  const path = turn % 2 ? dayPart(act, team, turn >> 1) : undefined;
  return path && /-T\d\d-T\d\d\.webp$/.test(path) ? path : undefined;
};

/** 그림이 아직 없는 활동이 빌려 쓰는 비슷한 활동. 앞에 있을수록 더 비슷함(DEC-444) */
const DAY_KIN: Readonly<Record<string, readonly string[]>> = {
  lesson: ['studio', 'practice', 'duo'], studio: ['lesson', 'practice'], duo: ['practice', 'choreo', 'mock', 'studio'], joint: ['choreo', 'duo', 'mock'], choreo: ['duo', 'mock'],
  rehearsal: ['live'], open: ['live', 'mock'], duovideo: ['camera', 'photo'], photo: ['adshoot'], adshoot: ['photo'],
  escort: ['free', 'leave'], leave: ['free', 'trip'], trip: ['free', 'leave'], dinner: ['meal'], meal: ['dinner', 'dorm'], mediate: ['duo'],
};
/** 딱 맞는 그림이 없는 날: 비슷한 활동을 그린 그림. 한둘이 나오는 날은 같은 사람들이 그려진 것만, 여럿이면 팀 가운데 몇 사람을 그린 것 */
export function dayKin(act: string, cast: readonly string[], team: readonly string[], turn = 0): string | undefined {
  for (const kin of Object.prototype.hasOwnProperty.call(DAY_KIN, act) ? DAY_KIN[act]! : []) {
    const path = cast.length === 1 || cast.length === 2 ? dayArt(kin, cast) : dayPart(kin, team, turn);
    if (path) return path;
  }
  return undefined;
}

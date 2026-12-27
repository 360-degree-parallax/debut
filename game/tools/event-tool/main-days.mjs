// 1~8주 이야기 장면(event-days.json의 표)과 옛 저장에서만 나오는 첫 주 장면
import { data, core } from './load.mjs';
import { NAME, IDS, given, at, T, all, any } from './names.mjs';
import { LANE, dayAt, seat, DAYS, seen, ans, OLD, TIME, FRONT, FACT, tutCond, beatsOf, script, put } from './main-lib.mjs';

const { tutScene } = core.tutscene, POST = 'STORY/first-post', POSTED = () => any(ans(POST, 'posted'), ans(POST, 'evening'));

/** 앞에서 한 일에 따라 글이 달라지는 장면: 판마다 { 조건, 그 판을 만드는 법 } */
const ticket = (c) => (s) => { (s.chat ??= { threads: [] }).threads.push({ id: 'intro:d7.ticket', tpl: '', room: 'T20', kind: 'member', members: ['T20'], at: 0, lines: [{ from: 'T20', kind: 'photo', text: core.day7.sunday.photo, at: 0 }], turn: -1, status: 'done', chosen: [c], vars: {}, read: true }); };
const twoAnswers = ['yes', 'no'].map((a) => ({ cond: ans('TUT/d1.first-practice', a), set: (s) => { s.firstWeek08.practiceAnswer = a; } }));
const VERSIONS = {
  'w2.brow': twoAnswers, 'w02.lesson': twoAnswers, 'w02.monitor': twoAnswers,
  'd1.greet': [{ cond: seen('TUT/w1.wrong') }, { cond: seen('TUT/w1.wrong', true), set: (s) => { delete s.opening.t4.flags['s:w1.wrong']; } }],
  'd4.first-T01': [{ cond: seen('TUT/d3.files'), flags: { 's:d3.files': '1' } }, { cond: seen('TUT/d3.files', true) }],
  w08: [...['seat', 'check'].map((a) => ({ cond: ans('FIRST/day7', a), set: ticket(a) })), { cond: all(ans('FIRST/day7', 'seat', true), ans('FIRST/day7', 'check', true)) }],
};
/** 엔진이 대본의 when 대신 쓰거나 더 보는 조건(weeklyScenes · sceneOpen · tutPick) */
const other = (t, beat) => T(`5주 금에 첫 인사 대신 올린 공식 글${t}`, at('PULSE/official', null, beat));
const CONDS = {
  'd1.night': undefined, 'd7.exit': undefined, 'w8.again': undefined,
  'd3.time-a': TIME(), 'd3.front': FRONT(), 'd2.doha': seen('TUT/d4.morning'),
  'w03.side-cover': any(seen('TUT/w3.files'), seen('TUT/d3.files')),
  // 첫 주 공식 글: 예약했을 때만 · 팬 글은 공개 연습에서 · 걱정과 응원은 첫 인사 대신 그날 올린 다른 공식 글에서
  'd5.posted': ans(POST, 'evening'), 'd5.fan': all(POSTED(), seen('FANPOST/open-class')), 'd5.internal': all(seen('FANPOST/open-class', true), seen('TUT/d5.office')),
  'd5.react-good': any(POSTED(), other('의 반응이 좋음', 'good')), 'd5.react-tired': other('에 지쳐 보인다는 걱정 댓글이 달림', 'tired'), 'd5.react-honest': other('에 응원 댓글이 달림', 'honest'),
  'w02.link': seen('TUT/w02.office'), 'w08.link': all(seen('TUT/w08'), seen('TUT/w8.again')),
  'd6.meet-known': all(T(FACT['met:done'][0], FACT['met:done'][2]), T(FACT.plannerKnows[0]), any(seen('TUT/d4.first-T03'), ans('TUT/d6.doha', 'ask'))),
};
/** 표의 제목이 비었거나 같은 이름이 여럿인 장면에 붙이는 이름 */
const TITLE = {
  'd1.pro-a': '일신기획 · 계단', 'd1.pro-b': '일신기획 · 사무실', 'd1.door': '상가 2층 · 문 앞', 'd1.call': '연습실 · 첫 전화', 'd1.call-b': '연습실 · 이름을 말함',
  'd1.dm': '첫날 밤 · 준희의 첫 톡', 'd1.group': '첫날 밤 · 연습실 단톡 초대', 'd3.time-a': '매니저님 뒤요', 'd3.time-b': '매니저님 뒤요 · 방이 찬 날', 'd3.none': '2주 화 아침 · 준희와 약속 없음',
  'd4.junhee': '준희의 톡 · 시간 확인 · 혼자 연습함', 'd4.junhee-a': '준희의 톡 · 시간 확인 · 혼자 연습 안 함', 'd4.junhee-a2': '준희의 톡 · 방은 났지만 못 들어감', 'd4.junhee-b': '준희의 톡 · 방이 찬 날', 'd4.junhee-c': '준희의 톡 · 다 같이 앞부분', 'd4.junhee-d': '준희의 톡 · 약속이 남음', 'd4.junhee-e': '준희의 톡 · 답을 안 함',
  'd5.office': '첫 공식 글 올리는 날', 'd5.posted': '첫 인사 올린 저녁', 'd5.held': '첫 인사를 미룬 저녁', 'd5.react-tired': '댓글 · 지쳐 보인다는 걱정', 'd5.react-honest': '댓글 · 응원', 'd5.react-good': '댓글 · 좋은 반응', 'd5.fan': 'PULSE에 올라온 팬 글', 'd5.internal': '내부 자료로 남긴 저녁',
  'd6.fatigue': '토요일 출근 · 지친 멤버', 'd6.visit': '선배 매니저가 온 사무실', 'd6.doha': '도하 이력을 물어볼까', 'd6.pick': '행사 담당자에게 뭘 보낼까', 'd6.chair': '정리해서 다시 연락하기로 한 오후', 'd6.ask': '도하 작품을 같이 보낸 저녁',
  'd6.meet-known': '섭외 미팅 · 도하를 아는 담당자', 'd6.meet-known-b': '섭외 미팅 · 도하를 알아본 담당자', 'd6.meet-unknown': '섭외 미팅 · 도하를 모르는 담당자',
  'd7.report': '주간 보고 메일', 'd7.rental': '대관 답변 · 약속을 지킨 뒤', 'd7.rental-pre': '대관 답변 · 약속이 없을 때', 'd7.exit': '일요일 현관', 'w02.link': '2주차 단톡', 'w08.link': '8주차 승재 톡',
};
const KIND = { 'd1.dm': 'LINK', 'd1.group': '단톡', 'w02.link': '단톡', 'd5.posted': 'LINK', 'd5.held': '단톡', 'd5.react-good': '단톡', 'd5.fan': 'LINK', 'd5.internal': 'LINK', 'd7.report': '메일', 'w08.link': 'LINK' };
const OUTSIDE = new Set(data('rival-week8').map((x) => x.id)), CLOCK = { morning: '아침', night: '밤' };
const fileOf = (id) => 'game/' + (OUTSIDE.has(id) ? 'data/rival-week8.json' : id.startsWith('w1.') ? 'data/week1-review.json' : id === 'd1.first-practice' ? 'src/core/first-rehearsal.ts' : /^(w08|w8\.)/.test(id) ? 'data/weekly-scripts.json' : /^w02\./.test(id) ? 'data/week02-additions.json' : /^(d4\.|w04\.|w4\.|d2\.doha)/.test(id) ? 'data/first-team-final.json' : 'data/tutorial-scenes.json');

/** 게임을 시작하는 여섯 장면은 표에 없다(언제나 이 차례) */
const OPENING = ['d1.pro-a', 'd1.pro-b', 'd1.door', 'd1.call', 'd1.call-b', 'd1.meet'].map((id, i) => ({ id, day: 0, time: i < 2 ? '프롤로그' : '첫 출근' }));
for (const [i, { id, day, until = day, spot, time, title }] of [...OPENING, ...DAYS].entries()) {
  if (/^w(09|10)/.test(id)) continue; // main-first가 만든다
  const old = OLD.has('TUT/' + id), sc = tutScene(id), cond = id in CONDS ? CONDS[id] : tutCond(sc.when, old);
  if (cond === null) throw Error('나올 수 없는 장면 ' + id);
  const beats = beatsOf('TUT/' + id, (old ? [{}] : VERSIONS[id] ?? [{}]).map((v) => ({ cond: v.cond, sc: script(id, day, v) })), old), [b] = beats;
  if (id === 'd5.react-good') for (const l of beats.flatMap((x) => x.lines)) { // 줄마다 사진 조건이 겹쳐 붙어 있어 한 마디로 줄인다
    const t = l[2] && (l[2].all ?? [l[2]]).at(-1), who = t && IDS.find((m) => t.t.endsWith(NAME[m]));
    if (t) l[2] = t.not ? '단체 사진이나 승재 사진을 올렸을 때' : who ? `${given(who)}${who === 'T02' ? '이' : ''} 사진을 올렸을 때` : '';
  }
  if (id === 'd5.held') beats.push({ id: '태건', kind: 'LINK', lines: b.lines.splice(6) }); // 뒤쪽은 태건이 방으로 따로 온다
  put({ id: 'TUT/' + id, ...seat(day), order: 1 + i, title: TITLE[id] ?? title ?? sc.chapter.replace(/^(DAY \d+|외부) · /, ''), kind: KIND[id], when: until > day ? `${dayAt(day)}~${dayAt(until).slice(-1)} ${time}` : dayAt(day, time || CLOCK[spot]), day: [day, until], cond, beats, src: fileOf(id), old });
}

const EXTRA = { 'd1.rehearsal': [0, '첫날 합동 연습'], 'd2.practice': [1, '둘째 날 합동 연습'], 'd3.shoot': [2, '사흘째 촬영'], 'd3.reshoot': [2, '사흘째 촬영 다시'], 'd7.call': [6, '일요일 준희 전화'], 'd7.link': [6, '일요일 준희 톡'], 'd7.face': [7, '월요일 출근 · 전화를 받은 뒤'], 'd7.miss': [7, '월요일 출근 · 전화를 놓친 뒤'] };
for (const [id, [d, title]] of Object.entries(EXTRA)) {
  const sc = tutScene(id);
  put({ id: 'TUT/' + id, lane: LANE.old, sub: '첫 주 장면', title: title + ' · 옛 판', when: ('옛 저장 ' + dayAt(d, sc.time)), day: [d, d], cond: tutCond(sc.when, true), beats: beatsOf('TUT/' + id, [{ sc }], true), src: 'game/data/tutorial-scenes.json', old: true });
}

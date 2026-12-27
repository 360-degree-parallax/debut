// 마지막 장(첫 달 밤 · 11~12주) · 한 컷 이야기 · 연습 진행
import { data, core } from './load.mjs';
import { at, T, N, all, any } from './names.mjs';
import { R, LANE, seen, ans, PASS, FAIL, DEBUT, FOUR, SAT, NOSAT, negate, board, line, said, note, rows, chat, put } from './main-lib.mjs';
import { sent } from './main-first.mjs';

const { FinalChapter, WeeklyStill, day1_practice, weekend } = core, SRC = 'game/src/ui/FinalChapter.ts';
const chapter = (day, phase, ...set) => FinalChapter.finalChapter(board(day, { phase, set: (s) => { s.reports = [{ month: (day + 1) / 28, closed: true }]; set.forEach((f) => f?.(s)); } }));
const lines = (...a) => chapter(...a).lines.map(said), flags = (o) => (s) => Object.assign(s.opening.t4.flags, o), titleOf = (c) => c.title.replace(/^(WEEK \d+|다음 이야기) · /, '');
const evalOf = (pass) => (s) => { (s.opening.evals ??= []).push({ debut: true, day: 83, seen: true, pass, step: 2, avg: 0 }); };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b), head = (a, b) => { let i = 0; while (i < Math.min(a.length, b.length) && eq(a[i], b[i])) i++; return i; }, tail = (a, b) => head(a.toReversed(), b.toReversed());
/** 답마다 다른 줄(ask)과 어느 답 뒤에도 같이 이어지는 줄(after) */
function reply(key, day, phase, ...set) {
  const [a, b] = ['0', '1'].map((i) => lines(day, phase, ...set, flags({ ['answer:' + key]: i }))), n = tail(a, b);
  return { ask: [a, b].map((l, i) => ({ id: String(i), label: l[0][1], lines: l.slice(1, l.length - n) })), after: a.slice(a.length - n) };
}
const once = (day) => ({ day: [day, day] });

// ── 첫 달을 마친 밤과 8주 뒤 예고
const month = { area: '결산', lane: '월말', ...once(27) };
put({ id: 'FINAL/month', ...month, order: 20, title: '첫 출근 날부터 한 달', when: '4주 일 · 월말 정산을 닫은 뒤', cond: T('첫 월말 정산서를 다 닫음', at('EVAL/month1')), lines: lines(27, 'night'), src: SRC });
const done = board(27, { phase: 'night', set: (s) => { s.reports = [{ month: 1, closed: true }]; } }), n = done.chat?.threads.length ?? 0, k = done.inbox.length;
FinalChapter.finishChapter(done, 'month');
const [subject, ...body] = done.inbox[k].text.split('\n');
put({ id: 'STORY/friend', ...month, order: 21, title: subject, kind: '메일', when: '4주 일 밤', cond: seen('FINAL/month'), lines: rows(body), src: SRC });
put({ id: 'STORY/month-photos', ...month, order: 22, title: '한 달 치 사진', kind: '단톡', when: '4주 일 밤', cond: seen('FINAL/month'), lines: chat(done.chat.threads[n]), src: SRC });
const free = R.release.freeThroughDay;
put({ id: 'FINAL/preview', ...month, ...once(free), order: 40, title: titleOf(chapter(free, 'night')) + ' · 예고', when: '8주 일 · 둘째 월말 정산을 닫은 뒤', cond: T('둘째 월말 정산서를 다 닫음', at('EVAL/month2')), lines: lines(free, 'night'), src: SRC });

// ── 11주: 떨어지면 뭐 해요?
const late = (e) => put({ lane: LANE.late, src: SRC, ...e }), W11 = { sub: '11주', when: '11주 금 밤 · 토 아침', day: [74, 75] };
late({ id: 'FINAL/train', ...W11, title: titleOf(chapter(75, 'morning')), cond: FOUR(), lines: lines(75, 'morning'), ...reply('train', 75, 'morning') });
late({ id: 'STORY/station', ...W11, title: '형, 저 붙으면요?', kind: '단톡', cond: seen('FINAL/train'), lines: chat(sent(75, 'morning', flags({ 'main:w11': '1' })).station) });

// ── 12주: 데뷔 평가 뒤. 앞에서 본 것과 고른 답에 따라 갈리는 대목은 여러 판을 견주어 나눈다
const MAIN = { 'main:w11': '1' }, seat = (f) => lines(84, 'morning', evalOf(true), flags(f)), W10 = (a) => ans('TUT/w10', a), FIRST = () => seen('FINAL/time', true);
{
  const [a, b, none, back, cold] = [{ ...MAIN, 'c:w10.reply': 'A' }, { ...MAIN, 'c:w10.reply': 'B' }, MAIN, { 'resume:seen': '1' }, {}].map(seat);
  const h = Math.min(head(a, none), head(b, none)), t = Math.min(tail(a, none), tail(b, none)), memory = none.length - cold.length, list = none.findIndex((l) => eq(l, back[0])), mid = (l) => l.slice(h, l.length - t);
  late({ id: 'FINAL/seat', sub: '12주', order: 2, title: titleOf(chapter(84, 'morning', evalOf(true))), when: '12주 일 · 데뷔 평가 결과를 본 뒤', day: [83, null], cond: all(FOUR(), PASS()), beats: [
    { id: 'main', cond: all(FIRST(), seen('FINAL/train')), lines: none.slice(0, memory) }, { id: '2', cond: FIRST(), lines: none.slice(memory, list) }, { id: '3', lines: none.slice(list, h) },
    { id: '4', cond: W10('A'), lines: mid(a) }, { id: '5', cond: W10('B'), lines: mid(b) }, { id: '6', cond: negate(any(W10('A'), W10('B'))), lines: mid(none) },
    { id: '7', lines: none.slice(none.length - t), ...reply('seat', 84, 'morning', evalOf(true)) }] });
}
{
  const meet = (s) => { s.studio = { ...s.studio, week: 12, personal: { '5-am': weekend.people[0].name } }; }, time = (f) => lines(84, 'morning', evalOf(false), flags(f)), answer = (...f) => reply('time', 84, 'morning', evalOf(false), ...f);
  const plain = time({}), kept = time({ 'c:w08.reply': 'B' }), d = plain.findIndex((l, i) => !eq(l, kept[i])), again = time(MAIN), B8 = all(ans('TUT/w08', 'B'), NOSAT());
  const nine = answer(flags({ 's:w09': '1' })).after, { after } = answer(), withMeet = answer(meet), m = after.findIndex((l, i) => !eq(l, withMeet.after[i]));
  late({ id: 'FINAL/time', sub: '12주', order: 3, title: titleOf(chapter(84, 'morning', evalOf(false))), when: '12주 일 · 데뷔 평가 결과를 본 뒤', day: [83, 84], cond: all(FOUR(), FAIL()), beats: [
    { id: 'main', cond: seen('FINAL/train'), lines: again.slice(0, again.length - plain.length) }, { id: '2', lines: plain.slice(0, d) }, { id: '3', cond: B8, lines: [kept[d]] }, { id: '4', cond: negate(B8), lines: [plain[d]] },
    { id: '5', lines: plain.slice(d + 1), ask: withMeet.ask }, { id: '6', cond: seen('TUT/w09'), lines: nine.slice(0, nine.length - after.length) },
    { id: '7', lines: after.flatMap((l, i) => (i === m ? [line(...l, NOSAT().t), line(...withMeet.after[i], SAT().t)] : [l])) }] });
  const sat = (f) => lines(89, 'morning', evalOf(false), flags({ 'resume:seen': '1', 'shoot:day': '89' }), f);
  late({ id: 'FINAL/shoot', sub: '12주', order: 4, title: '안무 두 개', when: '대관 전화 뒤 첫 토요일', cond: all(seen('FINAL/time'), FAIL()), beats: [{ id: 'main', cond: NOSAT(), lines: sat() }, { id: '2', cond: SAT(), kind: 'LINK', lines: sat(meet) }] });
}

// ── 한 컷 이야기
const cut = (s, key) => { const c = WeeklyStill.weeklyStill(s); if (c?.key !== key) throw Error(`한 컷 ${key} ${c?.key}`); return { title: c.title.replace(/^WEEK \d+ · /, ''), lines: c.lines.map((l) => note(l.text)) }; };
const still = (key, when, s, more) => put({ id: 'STILL/' + key, lane: LANE.still, when, src: 'game/src/ui/WeeklyStill.ts', ...cut(s, key), ...more });
const morning = (day, set) => board(day, { phase: 'morning', set }), old = { cond: T('본편 대본이 없던 옛 저장'), old: true }, bare = (s) => { delete s.opening.t4.script; delete s.firstWeek08.edition; };
still('w08', '8주 월 아침', morning(49, bare), old);
still('w10', '10주 월 아침', morning(63, bare), old);
still('w12', '12주 일 · 데뷔 평가 뒤', morning(84, evalOf(true)), { cond: all(T('데뷔 평가를 봄', at('EVAL/debut')), seen('FINAL/seat', true), seen('FINAL/time', true)) });
const after = (n, more) => morning(100 + n, (s) => { s.company.debutDay = 100; more?.(s); });
for (const [n, key] of [[1, 'w13'], [5, 'w17'], [22, 'w34'], [42, 'w54'], [56, 'w68'], [76, 'w88'], [84, 'w96'], [92, 'w104']]) {
  const d = (n - 1) * 7 + (n === 1), more = { cond: all(FOUR(), DEBUT()) };
  if (key === 'w17') { // 돌발 「팬레터」를 처리했는지에 따라 뒤가 다르다
    const [yes, no] = [['fan_letter'], []].map((l) => cut(after(d, (s) => { s.incidents = l.map((id) => ({ id, status: 'done' })); }), key).lines), LETTER = at('INC/fan_letter');
    more.beats = [{ id: 'main', lines: [yes[0]] }, { id: '2', cond: T('돌발 「팬레터」를 처리함', LETTER), lines: yes.slice(1) }, { id: '3', cond: N('돌발 「팬레터」를 처리 안 함', LETTER), lines: no.slice(1) }];
  }
  still(key, `데뷔 ${n}주차 아침`, after(d), more);
}
still('w108', '졸업 공연 날', after(700, (s) => { s.groupLevel = { ...s.groupLevel, graduation: { day: 800 } }; }), { cond: all(FOUR(), T('졸업 공연을 함', at('END/show'))) });

// ── 연습 진행(기록에서 다시 보는 연습 대화)
const YES = ans('TUT/d1.first-practice', 'yes'), NO = ans('TUT/d1.first-practice', 'no'), did = (t) => T('둘째 날 오후에 ' + t);
const PRACTICE = {
  day1: { opening: ['첫날 오전'], film: ['영상을 찍어 준 뒤', YES], watch: ['왼발을 짚어 준 뒤', NO], morning: ['첫날 늦은 오전'], noon: ['첫날 점심'], filmReturn: ['점심 뒤 · 영상을 찍어 줌', YES], watchReturn: ['점심 뒤 · 왼발을 짚어 줌', NO], afternoon: ['첫날 오후'] },
  day2: { start: ['둘째 날 아침'], film: ['둘째 날 · 어제 영상을 본 준희', YES], watch: ['둘째 날 · 어제 짚어 준 왼발', NO], break: ['둘째 날 쉬는 시간'], solo: ['둘째 날 오후 · 준희 개인 연습', did('준희가 개인 연습을 함')], rest: ['둘째 날 오후 · 휴식', did('숙소에서 쉼')], talk: ['둘째 날 오후 · 승재 면담', did('승재와 면담함')], office: ['둘째 날 오후 · 회사 일', did('회사 일을 함')] },
};
for (const [i, [key, list]] of Object.entries(PRACTICE).entries()) for (const [k, [title, cond]] of Object.entries(list)) {
  const file = key + '-practice';
  put({ id: `PRACTICE/${file}/${k}`, lane: i ? LANE.old : '1주', sub: i ? '둘째 날 연습' : '첫날 연습', title, when: `1주 ${i ? '화' : '월'} 연습 기록`, ...once(i), cond: cond && structuredClone(cond), lines: day1_practice.timedLines(0, '나', data(file)[k], 999).map((l) => line(l.who ?? '', l.text)), src: `game/data/${file}.json`, old: !!i });
}

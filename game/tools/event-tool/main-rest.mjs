// 주말과 퇴근길과 생일: 주말 약속 · 나가 본 곳 · 만난 사람 · 금요일 퇴근 인사 · 아직 안 간 사람 · 생일
import { vn } from './val.mjs';
import { data, core } from './load.mjs';
import { NAME, IDS, SKILL, given, at, T, N, all, any, effects } from './names.mjs';
import { R, LANE, dayAt, ans, BEFORE, base, line, note, put } from './main-lib.mjs';

const { weekend: W, friday_bye, birthday, bonds } = core, rest = (sub, more) => (e) => put({ lane: LANE.rest, sub, ...more, ...e });

// ── 금요일의 약속 제안
const I = data('invite-talk'), INVITE = 'WEEKEND/invite', ALONE = () => N('금요일에 잡은 약속이 없음', at(INVITE, 'yes'));
rest('주말 약속')({ id: INVITE, title: '토요일에 시간 괜찮으세요?', kind: 'LINK', when: '데뷔할 때까지 매주 금 아침', day: [4, null], who: W.people.map((p) => p.name), cond: all(BEFORE(), T('토요일에 정한 약속이 없음')), src: 'game/src/core/weekend.ts',
  beats: W.people.map((p, i) => ({ id: p.id, cond: T(`${p.name} ${p.role} 차례(${[i, i + 4, i + 8].map((k) => ((k + 1) % 12) + 1).sort((a, b) => a - b).map((n) => n + '주').join(' · ')})`), lines: [line(p.name, I.askFirst, '1주'), line(p.name, I.ask, '2주부터'), note(p.hint), line('', I.conflict.replace('{일정}', '음반점'), '토요일에 음반점을 정해 뒀을 때')],
    ask: [{ id: 'yes', label: I.yes, fx: ['토요일 약속 잡힘'], lines: [line(p.name, p.line)] }, { id: 'later', label: I.later }] })) });

// ── 장소와 만남
/** '**이름**　글' */
const say = (list) => list.map((r) => { const m = /^\*\*(.+?)\*\*　([\s\S]+)$/.exec(r); return m ? line(m[1], m[2]) : note(r); });
const HERE = { 'meet-0': '도하와 준희가 팀에 있음', 'meet-1': '승재와 도하가 팀에 있음', 'meet-2': '준희가 팀에 있음', 'meet-3': '승재와 준희가 팀에 있음' }, { meeting, outing } = R.weekendRoom.xp;
const trip = (a, meet) => {
  const { title, item, intro, paths } = W.STORIES[a.id], id = 'WEEKEND/' + a.id;
  rest(meet ? '만난 사람' : '나가 본 곳')({ id, title, when: '2주부터 토 · 일정이 없는 주말', day: [12, null], who: meet ? [a.name] : [], cond: all(meet ? ans(INVITE, 'yes', false, a.id) : [ALONE(), T(`토요일 소식이 ${a.name}`)], /-0$/.test(a.id) && BEFORE(), meet && T(HERE[a.id])), src: 'game/data/weekend-scenes.json',
    beats: [{ id: 'intro', lines: [note(a.hint), ...say(intro)], ask: paths.map((p, k) => ({ id: String(k), label: p.answer, fx: [vn(`나 ${SKILL[a.skill]} 경험치 +${meet ? meeting : outing}`, '', a.skill, meet ? meeting : outing), `방에 남는 물건 「${item}」`], lines: say(p.response) })) },
      ...paths.map((p, k) => ({ id: 'again-' + k, cond: ans(id, k, false, 'intro'), wait: meet ? '다음에 또 만난 날' : '다음에 또 간 날', lines: say(p.again) }))] });
};
W.places.forEach((a) => trip(a));
W.people.forEach((a) => trip(a, true));
const spot = (a) => note(`${a.name} · ${a.hint}`), study = W.weekendOptions(base), STUDY = ['공연장 답사', '건강 관리 세미나', '보컬 수업 참관', '계약 실무 스터디'];
rest('나가 본 곳')({ id: 'WEEKEND/action', title: '이번 주말에 온 소식', when: '매주 토', day: [5, null], src: 'game/src/core/weekend-room.ts', beats: [
  { id: 'first', cond: T('첫 주말'), lines: W.places.slice(3).map(spot), after: [note('첫 주말에는 이야기 없이 다녀오기만 한다.')] },
  { id: 'place', cond: ALONE(), lines: W.places.map(spot) },
  { id: 'study', cond: T('차례가 공부인 주말'), lines: STUDY.map((t) => note(`${t} · ${study?.find((a) => a.name === t)?.hint ?? ''}`)) },
  { id: 'drill', cond: T('월말 평가에서 떨어져 특별 훈련 중'), lines: [line('', '오전에 한 번 맞췄다', '「보충 연습」을 골랐을 때')] },
  { id: 'none', cond: T('차례가 비어 있거나 일정이 있던 주말'), lines: [note('주말 동안 푹 쉬었다.')] }] });

// ── 금요일 퇴근 인사
const B = friday_bye.BYE_DATA, most = (t) => `이번 주에 ${t} 가장 많이 늚`, WHEN = { vocal: most('노래가'), dance: most('춤이'), rap: most('랩이'), stage: most('장악이'), variety: most('예능이'), allure: most('매혹이'), comm: most('소통이'), work: '이번 주에 밖에서 일함', tired: '체력이 낮음', rest: '이번 주에 하루 쉼', any: '맞는 일이 없을 때' };
const bye = rest('금요일 퇴근 인사', { src: 'game/data/friday-bye.json', day: [4, null] }), told = (id) => (t) => line(NAME[id], t);
for (const id of IDS) bye({ id: 'BYE/' + id, title: `${given(id)} 퇴근 인사`, when: '매주 금 저녁 일곱 시', who: [id], beats: B.bye[id].map((l, i) => ({ id: i ? String(i + 1) : 'main', cond: T(WHEN[l.when]), lines: l.text.map(told(id)) })) });
bye({ id: 'BYE/lights', title: '사무실 불 끄기', when: '매주 금 저녁', src: 'game/src/core/friday-bye.ts', beats: [
  { id: 'album', cond: T('2~4주 가운데 그 주에 직접 본 장면이 둘 이상'), lines: [note('이번 주에 남길 사진')], after: [note('고른 사진 한 장이 월말 평가에 담긴다.')] },
  { id: 'lights', lines: [note('이번 주도 잘 끝났다.'), note('밀어서 불 끄기')], after: [note('이번 주에 오른 실력과 인기를 보여 준다.')] },
  { id: 'memo', lines: [note('나가는 길에 붙어 있던 메모'), line('', '아직 정해진 일정 없음', '다음 주 일정이 없을 때')], after: [note('다음 주에 정해진 일정을 보여 준다.')] }] });
const turn = base.members.map((m) => m.id).filter((x) => B.stay[x]), { stayEvery, rel } = R.fridayBye;
for (const [i, id] of turn.entries()) for (const s of B.stay[id]) {
  const w = 4 + i * stayEvery, d = w * 7 - 3;
  rest('아직 안 간 사람')({ id: 'BYE/stay-' + id, title: s.title, when: `${w}주 금 저녁부터 ${turn.length * stayEvery}주마다`, day: [d, d], who: [id], cond: T('세 주 동안 남아 있던 사람이 없음'), src: 'game/data/friday-bye.json',
    lines: s.text.map(told(id)), ask: s.options.map((x, k) => ({ id: String(k), label: x.label, fx: [vn(`${NAME[id]} ${{ chemi: '호감도', rapport: '신뢰도' }[x.rel]} +${rel}`, id, x.rel, rel)], lines: x.reply.map(told(id)) })) });
}

// ── 생일
const D = data('birthday'), U = D.ui, BORN = Object.fromEntries(data('roster-profile').members.map((m) => [m.id, m.birthday])), two = (n) => String(n).padStart(2, '0');
const DAY = Object.fromEntries(Array.from({ length: 364 }, (_, d) => { const x = bonds.dateOf(d, R); return [`${two(x.month)}-${two(x.date)}`, d]; }).reverse()), day = (id) => DAY[BORN[id]];
const lines = (who, t, only) => t.split('\n').map((x) => line(who, x, only)), born = rest('생일', { src: 'game/data/birthday.json' }), cake = effects(birthday.cakeEffects());
for (const id of IDS.toSorted((a, b) => day(a) - day(b))) {
  const m = D.members[id], who = NAME[id], d = day(id), date = BORN[id].split('-').map(Number).join('월 ') + '일', ev = `BDAY/${id}.`, eve = ev + 'eve', mine = (e) => e.map((t) => t.replace('그 멤버', who)), when = (x, t) => [x < 84 && dayAt(x), `${date} ${t}`].filter(Boolean).join(' ');
  const sent = ['early', 'exact', 'late'], fx = [vn(`${who} 신뢰도 +0.5`, id, 'rapport', 0.5), vn(`${who} 멘탈 +1`, id, 'mental', 1), `${who} 기억 「생일 챙김」`], LABEL = { early: '열두 시 전에 누름', exact: '열두 시에 맞춰 누름', late: '열두 시 넘어서 누름' };
  const reply = (k) => lines(who, m.reply[k].replaceAll('{n}', '3'), m.reply[k].includes('{n}') ? '3초 차이 난 예' : undefined);
  born({ id: eve, title: `${given(id)} 생일 열두 시`, kind: 'LINK', when: when(d - 1, '전날 밤'), day: [d - 1, d - 1], who: [id], beats: [
    { id: 'wait', lines: Object.entries(m.pills).map(([x, t]) => line(NAME[x], t)), after: [note(`「${m.draft}」 보내기를 누른 때에 따라 답이 달라진다.`)], ask: [...sent.map((k) => ({ id: k, label: LABEL[k], fx, lines: reply(k) })), { id: 'sleep', label: U.sleep }] },
    { id: 'sends', cond: ans(eve, 'sleep', true), lines: Object.entries(m.sends).map(([x, r]) => line(NAME[x], r.text)) }] });
  const noon = (k, cond, sign) => { const p = m.noon[k]; return { id: k, cond, lines: [note(p.sub), ...sign(p), ...lines(who, p.say), line(NAME[p.pill.from], p.pill.text)], ask: p.choices.map((c, i) => ({ id: k + i, label: c.label, fx: [`사진첩 「${c.photo}」`], lines: lines(who, c.reply) })) }; };
  const wished = any(sent.map((k) => ans(eve, k)));
  born({ id: ev + 'noon', title: `${given(id)} 생일 낮 두 시`, when: when(d, '낮 두 시'), day: [d, d], who: [id], cond: all(wished, T('공연이나 방송, 평가가 없는 날')), beats: [noon('before', BEFORE(), (p) => [line('벽에 붙은 종이', p.board)]), noon('after', T('데뷔함', at('EVAL/debut', null, 'pass')), () => [line('간판', U.boardFan[id]), note(U.boardFanSub)])] });
  born({ id: ev + 'evening', title: `${given(id)} 생일 케이크`, when: when(d, '저녁 여덟 시'), day: [d, d], who: [id], cond: wished, lines: [...lines(who, m.evening.first, '처음 맞는 생일'), ...lines(who, m.evening.later, '다음 해부터'), line('', U.noCake, '케이크를 살 돈이 없을 때')], after: [note(`케이크를 자르면 ${mine(cake).join(', ')}.`)] });
}

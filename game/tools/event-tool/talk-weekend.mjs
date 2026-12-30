// 네 사람이 따로 보내는 주말(DEC-465 · DEC-467). 토 · 일에 보이는 까닭 · 혼자 보낸 결과 · 일요일에 매니저와 마주친 장면 · 다음 주로 이어지는 말. 원고는 weekend-own
import { vn } from './val.mjs';
import { data } from './load.mjs';
import { NAME, IDS, given, T, num } from './names.mjs';
import { put, R, txt } from './talk-lib.mjs';

const own = data('weekend-own'), W = R.worldWeekend, E = W.effects;
const STAT = { stamina: '체력', mental: '멘탈', motivation: '의욕', chemi: '호감도', rapport: '신뢰도', guard: '경계심' };
const fx = (m, g) => Object.entries(g).map(([k, n]) => vn(`${NAME[m]} ${STAT[k]} ${num(n)}`, m, k, n));
const base = (order, who) => ({ area: '본편', kind: '장면', lane: '주말과 퇴근길과 생일', sub: '네 사람의 주말', order, day: [12, null], who, src: 'game/data/weekend-own.json' });
const free = '2주부터 일요일 저녁 · 일정이 없는 주말';
const beat = (m, id, cond, x, gain, w) => ({ id, cond: T(cond), lines: [['', txt(`${x.time} ${x.place}`)], ['', txt(x.why)]],
  ask: [{ id: 'alone', label: '마주치지 않은 주말', lines: [['', txt(x.out)]], fx: fx(m, gain) }, { id: 'join', label: `매니저와 마주침(약속한 주말 · ${W.when.every}주에 한 번)`, lines: [['', txt(w)]], fx: [...fx(m, gain), ...fx(m, W.join)] }] });
IDS.forEach((m, i) => {
  const p = own.members[m], n = given(m), work = own.practice;
  put({ id: 'WEEKEND/own-' + m, ...base(i, [m]), title: `${n} · 혼자 보내는 주말`, when: free, beats: [
    beat(m, 'rest', `체력 ${W.when.stamina} 미만`, p.rest, E.rest, p.rest.with),
    beat(m, 'walk', `멘탈 ${W.when.mental} 미만이거나 마음에 걸린 일이 있음`, p.walk, E.walk, p.walk.with),
    ...['vocal', 'dance', 'rap'].map((k) => beat(m, 'practice-' + k, '지난주에 하고 싶다던 연습을 못 함', { ...work, why: work[k], out: p.practice.out }, E.practice, p.practice.with)),
    ...p.taste.map((x) => beat(m, x.id, '그 밖의 주말에 차례대로', x, E.taste, x.with)),
    { id: 'wish', cond: T('마주친 주말이나 돌아오는 차례'), lines: Object.values(p.wish).map((x) => ['', txt(x)]) }] });
});
Object.entries(own.pairs).forEach(([key, list], i) => {
  const who = key.split('-');
  put({ id: 'WEEKEND/duo-' + key, ...base(10 + i, who), title: `${given(who[0])} · ${given(who[1])} · 둘이 보내는 주말`, when: free,
    beats: list.map((x) => ({ id: x.id, cond: T(`둘 사이의 금이 ${W.when.crack} 미만이고 둘 다 잡힌 일정이 없는 차례`), lines: [['', txt(`${x.time} ${x.place}`)], ['', txt(x.why)], ...x.out.map((t) => ['', txt(t)])] })) });
});

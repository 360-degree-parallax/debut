// LINK: 멤버가 먼저 청하는 만남 · 매니저가 찾아간 곳에서 생기는 일(3단계). 원고는 world-invite · world-place
import { vn } from './val.mjs';
import { data } from './load.mjs';
import { NAME, IDS, given, jo, num, at, T, N, all } from './names.mjs';
import { put, R, who, txt, cut, say } from './talk-lib.mjs';

const meet = data('world-invite'), spot = data('world-place'), I = R.worldInvite, P = R.worldPlace;
const AX = { chemi: '호감도', rapport: '신뢰도', guard: '경계심' }, SUB = '만남과 장소';
const fx = (m, g) => Object.entries(g ?? {}).map(([k, n]) => vn(`${NAME[m]} ${AX[k]} ${num(n)}`, m, k, n));
const base = (m, order, src) => ({ area: 'LINK', lane: NAME[m], sub: SUB, order, kind: 'LINK', who: [m], src: `game/data/${src}.json` });
const scene = (lines) => lines.map((x) => { const f = /^(\S+): (.*)$/s.exec(x); return f ? [who(f[1]), txt(f[2])] : ['', txt(x)]; });
const CTX = { tired: ['지친 날', (n) => T(`${n} 체력 ${I.when.stamina} 미만`)], goal: ['하고 싶은 일이 있는 날', (n, m) => T(`${n}의 개인 목표를 들음`, at('DREAM/' + m, 'hear', 'hear'))], away: ['오래 못 본 날', (n) => T(`${jo(n, '과/와')} 따로 만난 지 ${I.when.away}일 넘음`)], usual: ['평소', (n) => T(`${jo(n, '과/와')} 따로 만난 지 ${I.when.away}일 안 됨`)] };
const PLACE = { 편의점: 'store', 연습실: 'studio', 카페: 'cafe', 옥상: 'roof', 숙소: 'dorm' }, TOPIC = { promise: '잡아 둔 약속이 있음', worry: '개인 목표가 진행 중', work: '그날 연습이나 일을 함', usual: '그 밖의 날' };
for (const m of IDS) {
  const n = given(m), row = meet.members[m];
  Object.entries(CTX).forEach(([k, [title, cond]], i) => {
    const x = row[k], no = { id: 'no', label: txt(meet.choices.decline), lines: say(NAME[m], row.decline) };
    const yes = { id: 'yes', label: txt(x.accept), lines: [...say(NAME[m], x.reply), ['', txt(x.note)]], fx: fx(m, I.effects[x.place]) };
    put({ id: `MEET/${k}-${m}`, ...base(m, i, 'world-invite'), title: `${n} · ${x.place}에서 만나자는 톡 · ${title}`, when: `${Math.floor(I.when.fromDay / 7) + 1}주차 평일 밤부터 · 팀에서 한 주 ${I.when.perWeek}번 · 같은 멤버 ${I.when.gap}일 간격`, day: [I.when.fromDay, null], cond: all([cond(n, m), N(`${jo(n, '과/와')} 잡아 둔 약속이 있음`)]),
      beats: [{ id: 'main', lines: say(NAME[m], x.lines), ask: [yes, { id: 'later', label: txt(meet.choices.delay), lines: say(NAME[m], row.delay) }, no] },
        { id: 'again', wait: '다음 날 밤', cond: T('「내일 보자」를 고름', at(`MEET/${k}-${m}`, 'later', 'main')), lines: say(NAME[m], x.again), ask: [yes, no] }] });
  });
  Object.entries(PLACE).forEach(([place, key], i) => put({ id: `SPOT/${key}-${m}`, ...base(m, 4 + i, 'world-place'), title: `${n} · ${place}에서 만난 밤`, when: `평일 저녁에 저절로(누구와도 만난 지 ${P.drop.gap}일 뒤 · 한 주 ${P.drop.perWeek}번까지) 또는 LINK에서 「${place}에서 만나기」 · 같은 장면은 ${P.again}일 뒤`, day: [I.when.fromDay, null], cond: place === '숙소' ? T(`${n} 체력 35 미만`) : undefined,
    beats: spot.places[place].map((e) => ({ id: e.id, lines: [['나', txt(spot.go[place])], ...scene(e.members[m].scene), ['결과', fx(m, P.effects[place]).join(' · ')]],
      ask: [{ id: 'ask', label: txt(e.members[m].label), lines: scene(e.members[m].reply), fx: fx(m, P.ask) }, { id: 'talk', label: '요즘 일을 묻는 말', lines: [], fx: fx(m, P.talk) }] })) }));
  put({ id: 'SPOT/talk-' + m, ...base(m, 9, 'world-place'), title: `${n} · 요즘 일을 물은 다음 날`, when: `물은 다음 날부터 ${P.wait}일 안`, cond: T('만난 자리에서 요즘 일을 물음'),
    beats: Object.entries(TOPIC).map(([k, t]) => { const x = spot.talk[k][m]; return { id: k, cond: T(t), lines: [['나', txt(x.label)], ...scene(x.reply), ...say(NAME[m], x.link)] }; }) });
}

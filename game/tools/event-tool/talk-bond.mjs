// 관계: 관계 장면 · 이어지는 약속(B17 · B18) · 둘의 장면 · 저녁 장면 · 개인 연습 부탁 · 연습실에서
import { data, core } from './load.mjs';
import { NAME, IDS, jo, given, at, T, N, all, any } from './names.mjs';
import { have, put, R, who, txt, cut, task, waitKo, reward, eff, linkCond } from './talk-lib.mjs';
import { linkEvs } from './talk-link.mjs';

const tasksJ = data('tasks').tasks, appr = (t, a) => tasksJ.find((x) => x.id === t)?.approaches?.find((x) => x.id === a)?.label;
const prose = (s) => txt(s).split('\n').filter((x) => x.trim()).map((x) => ['', x.trim()]);
// ── 관계 장면 B01~B16
const B = core.bond_scenes.BOND, B_SRC = 'game/data/bond-scenes.json', GAP = T(`그림이 나온 관계 장면을 본 지 ${core.bond_scenes.BOND.rules.cgGap}일 지남`);
const GROUP = { practice: '연습', shoot: '촬영', outside: '외부 일정', record: '녹음', broadcast: '방송', meeting: '미팅' };
const grp = (l) => l.map((t) => t[0] === '@' ? GROUP[t.slice(1)] ?? t.slice(1) : task(t)).join(' · ');
const blk = (ls, m) => ls.map((l) => [l[0] === 'N' ? '' : who(l[0]), txt(l[0] === 'N' && core.bond_scenes ? core.narration_name.narrationName(l[1]) : l[1])]);
const titleOf = (id) => [...B.scenes, B.order, B.drink].find((s) => s.id === id)?.title;
const when = (s) => all([
  s.when.tasks && T(`그날 ${NAME[s.member]}${s.when.with ? ' · ' + s.when.with.map((x) => NAME[x]).join(' · ') : ''} ${grp(s.when.tasks)}`),
  s.when.stage && T(`${jo(NAME[s.member], '과/와')} 관계 ${s.when.stage}단계 이상`),
  ...(s.when.after ?? []).map((a) => T(`「${titleOf(a)}」 봄`, at('BOND/' + a))),
  s.when.debut && T('데뷔함'),
  s.cut && GAP,
]);
// 원화가 나오는 관계 장면끼리는 cgGap일을 띄움(bond-scenes.ts cgReady)
const NIGHT = '조건이 맞은 다음 날 아침';
const bond = (s, extra = {}) => put({ id: 'BOND/' + s.id, area: '관계', lane: '관계 장면', sub: NAME[s.member], order: +/\d+/.exec(s.id)[0] + (s.id === 'B16' ? 0.5 : 0), title: s.title, kind: '장면', when: NIGHT, day: [B.rules.firstDay + 1, null],
  who: [...new Set([s.member, ...(s.when.with ?? []), ...s.lines.map((l) => l[0]).filter((x) => NAME[x])])].sort(), cond: when(s),
  beats: [{ id: 'main', lines: blk(s.lines), ask: s.choices?.map((c) => ({ id: c.id, label: c.label, lines: blk(c.lines ?? []) })) }], src: B_SRC, ...extra });
for (const s of B.scenes) bond(s);
bond(B.order).beats[0].after = blk(B.order.end);
const D = B.drink;
bond(D, { cond: all([T(`「${B.order.title}」에서 마실 것을 고른 지 ${D.when.minDays}일 지남`, at('BOND/B16-P')), T(`그날 안준희 ${grp(D.when.tasks)}`), GAP]),
  beats: [{ id: 'main', lines: blk(D.lines) }, ...Object.entries(D.branches).map(([k, b]) => { const o = B.order.choices.find((c) => c.id === k); return { id: k, cond: T(`“${cut(o.label)}” 고름`, at('BOND/B16-P', k, 'main')), lines: blk(b.lines) }; })] });
// ── 약속이 꼬이는 줄기
for (const m of IDS) {
  const c = B.chains[m]; if (!c) continue;
  const id = 'BOND/B17-' + m, self = { out: id, title: c.topic, beats: [] };
  let lo; const g = []; for (const x of c.gate) { const d = /^day:(\d+)$/.exec(x); if (d) lo = +d[1]; else g.push(linkCond(x, self, linkEvs)); }
  const opt = (o, i) => ({ id: o.id ?? i, label: o.label, lines: blk(o.lines ?? []) });
  put({ id, area: '관계', lane: '약속이 꼬인 뒤', sub: NAME[m], order: 1, title: c.topic, kind: '장면', when: NIGHT, day: [(lo ?? B.rules.firstDay) + 1, null], who: [m],
    cond: all([...g, T(`그날 ${NAME[m]} ${grp(c.tasks)}`), N('다른 멤버의 꼬인 약속이 진행 중이 아님')]),
    beats: [
      { id: 'start', lines: blk(c.start.lines), ask: c.start.choices.map((o) => opt(o)) },
      { id: 'recheck', wait: waitKo(B.rules.stepGap), cond: all([any(c.risky.map((i) => T(`“${cut(c.start.choices[i].label)}” 고름`, at(id, c.start.choices[i].id, 'start')))), T(`그날 ${NAME[m]} ${grp(c.tasks)}`)]), lines: blk(c.recheck.lines), ask: [opt(c.recheck.fix, 'fix'), opt(c.recheck.slip, 'slip')].map((o, i) => ({ ...o, id: i ? 'slip' : 'fix' })) },
      { id: 'distance', wait: waitKo(B.rules.stepGap), cond: all([T(`“${cut(c.recheck.slip.label)}” 고름`, at(id, 'slip', 'recheck')), T(`그날 ${NAME[m]} ${grp(c.tasks)}`), GAP]), lines: blk(c.distance.lines), ask: [{ ...opt(c.distance.act), id: 'act' }, { ...opt(c.distance.leave), id: 'leave', fx: [`${B.rules.retryDays}일 뒤 이 장면을 다시 물음`] }] },
    ], src: B_SRC });
  put({ id: 'BOND/B18-' + m, area: '관계', lane: '약속이 꼬인 뒤', sub: NAME[m], order: 2, title: c.topic + ' · 먼저 다가옴', kind: '장면', when: `그림이 나온 관계 장면 ${B.rules.cgGap}일 뒤부터, ${NIGHT}`, day: [(lo ?? B.rules.firstDay) + 1, null], who: [m],
    cond: all([T(`“${cut(c.distance.act.label)}” 고름`, at(id, 'act', 'distance')), T(`그날 ${NAME[m]} ${grp(c.tasks)}`)]), beats: [{ id: 'main', lines: blk(c.repair.lines) }], src: B_SRC });
}
// ── 둘의 장면
const duo = data('duo'), DD = core.career_scenes.duoDays, S = Object.fromEntries(duo.map((d) => [d.id, d]));
const CTX = { practice: '그날 팀 연습을 함', lounge: '그날 팀 연습을 함', photo: '그날 그룹 촬영을 함', drive: '그날 촬영 · 팬미팅 · 공연으로 밖에 다녀옴', field: '그날 촬영 · 팬미팅 · 공연 현장에 있음', outing: '그날 연습이나 바깥 일정이 있음', edit: '그날 팀 연습이나 그룹 촬영을 함' };
const pairKo = (p) => IDS.filter((x) => p.includes(x)).map((x) => given(x)).join(' · ');
const sk = core.labels.SKILL_LABEL;
for (const d of duo) put({ id: d.id, area: '관계', lane: '둘의 장면', sub: pairKo(d.pair), order: (DD[d.id] ?? 0) * 100 + duo.indexOf(d), title: d.title, kind: '장면', when: DD[d.id] === undefined ? `데뷔 전, DAY ${R.duo.startDay + 1}부터 평일 저녁` : `데뷔 ${DD[d.id]}일 뒤부터 평일 저녁`, day: DD[d.id] === undefined ? [R.duo.startDay, null] : undefined, who: [...new Set([...d.pair, ...d.lines.map((l) => ({ 승: 'T01', 태: 'T02', 도: 'T03', 준: 'T20' })[l[0]]).filter(Boolean)])].sort(),
  cond: all([T(CTX[d.context] ?? d.context), d.after && T(`「${S[d.after].title}」 봄`, at(d.after)), d.id === '준01' ? undefined : undefined, d.rewards.length && T(`둘의 체력 ${R.duo.minStamina} 이상`)]),
  beats: [{ id: 'main', lines: [['', d.place], ...d.lines.map((l) => [who(l[0]), txt(l[1])])], after: undefined }], src: 'game/data/duo.json',
  _fx: d.rewards });
for (const e of [...have.values()].filter((e) => e._fx)) { const b = e.beats[0]; if (e._fx.length) b.lines.push(...e._fx.map((r) => ['결과', `${NAME[r.member]} ${sk[r.skill]} ${r.amount === 'apply' ? '실력이 조금 더 늚' : '실력이 조금 늚'}`])); delete e._fx; }
// ── 저녁 장면
const st = data('studio-events'), ND = core.career_scenes.nightDays, lim = core.config.RULES.studioEvents ?? { firstWeek: 3, followDays: 21 };
const FW = lim.firstWeek ?? 3, FD = lim.followDays ?? 21;
for (const e of st) {
  const tt = e.tasks.map(task).join(' · '), a = e.approach && appr(e.tasks[0], e.approach);
  const cast = e.cast ?? (e.lead ? [e.lead] : []);
  put({ id: e.id, area: '관계', lane: '저녁 장면', sub: e.approach === 'dorm' ? (cast.length === 4 ? '숙소 · 넷' : cast.length === 1 ? '숙소 · 한 명' : '숙소 · 둘') : ND[e.id] === undefined ? '일한 날 저녁 · 데뷔 전' : '일한 날 저녁 · 데뷔 뒤', order: (ND[e.id] ?? 0) * 100 + st.indexOf(e), title: e.title, kind: '장면',
    when: ND[e.id] === undefined ? `데뷔 전 ${FW}주차부터 저녁` : `데뷔 ${ND[e.id]}일 뒤부터 저녁`, day: ND[e.id] === undefined ? [(FW - 1) * 7, null] : undefined, who: cast.length ? cast : ['함께한 멤버'],
    cond: all([T(`그날 ${tt}${a ? ` 「${a}」` : e.approach === 'dorm' ? ' 「숙소」' : ''} 하고 잘 끝남`), cast.length && T(`${cast.map((m) => NAME[m]).join(' · ')} 함께함`), e.trust && T(`${NAME[e.lead]} 신뢰도 높음`), e.public && T('공식 글을 올린 적 있음'), e.clip && T('넷이 끝까지 나온 영상이 있음')]),
    beats: [{ id: 'main', lines: prose(e.body), ask: e.options.map((o, i) => ({ id: String(i), label: o.label, lines: prose(o.result) })) },
      ...e.options.map((o, i) => ({ id: 'after' + i, wait: o.delay ? `${waitKo(o.delay)}부터 ${FD}일 안` : `${FD}일 안에 같은 일을 또 한 저녁`, cond: T(`“${cut(o.label)}” 고름`, at(e.id, String(i), 'main')), lines: prose(o.later) }))], src: 'game/data/studio-events.json' });
}
// ── 연습실에서(둘이 같은 연습을 한 날)
const ST = data('studio'), MODE = { vocal: '보컬 연습', dance: '댄스 연습', rest: '휴식', rap: '랩 연습' };
ST.pairs.forEach((p, i) => put({ id: 'PAIR/' + i, area: '관계', lane: '저녁 장면', sub: '연습실에서', order: i, title: `연습실에서 · ${pairKo([p.a, p.b])}`, kind: '장면', when: '2주차부터 저녁', day: [7, null], who: [p.a, p.b].sort(), cond: T(`${NAME[p.a]} · ${NAME[p.b]} 그날 ${MODE[p.mode] ?? p.mode} ${R.studio.pairMinutes}분 넘게 같이 함`),
  beats: [{ id: 'main', lines: prose(p.text) }, { id: 'after', wait: `${FD}일 안에 둘이 또 같이 한 날`, cond: T('앞 장면을 봄', at('PAIR/' + i, null, 'main')), lines: prose(p.again.replace('어제 보낸', '전에 보낸')) }], src: 'game/data/studio.json' }));
// ── 개인 연습 부탁(LINK 부탁 → 그날 한 일로 갈림 → 넷이 다시 맞춘 날)
const SS = data('studio-scenes'), LAB = { lesson: (m) => `${MODE[m]}을 따로 봐 준다`, talk: () => '면담을 한다', later: () => '둘 다 안 하고 하루를 끝낸다' };
SS.forEach((s, i) => put({ id: 'STUDIO/' + s.id, area: '관계', lane: '부탁', sub: '개인 연습 부탁', order: i, title: `${NAME[s.id]}의 연습 부탁`, kind: 'LINK', when: `${R.studio.requestWeeks[0]}주차부터 차례로(${R.studio.requestWeeks.join(' · ')}주차)`, day: [R.studio.sceneStartDay, null], who: [s.id], cond: T(`${NAME[s.id]} 그날 혼자 ${MODE[s.mode]}함`),
  beats: [{ id: 'ask', lines: [[NAME[s.id], txt(s.ask)]], ask: ['lesson', 'talk', 'later'].map((k) => ({ id: k, label: LAB[k](s.mode), lines: [[NAME[s.id], txt(s[k])]] })) },
    ...['lesson', 'talk', 'later'].map((k) => ({ id: 'return-' + k, kind: '장면', wait: '하루 뒤부터 넷이 팀 연습을 한 날', cond: T({ lesson: '연습을 따로 봐 줌', talk: '면담을 함', later: '둘 다 안 함' }[k], at('STUDIO/' + s.id, k, 'ask')), lines: prose(s.returnScene[k]) }))], src: 'game/data/studio-scenes.json' }));
// ── 표승재 촬영 · 센터
const sj = data('seungjae-events'), sr = R.seungjae, KO = { shoot: `하루 뒤부터, 다음 ${task('field_shoot')}을 한 날`, review: '하루 뒤부터, 데뷔곡 녹음에서 승재 테이크를 또 남긴 날', consider_cast: '하루 뒤부터, 데뷔곡 녹음에서 승재 테이크를 남긴 뒤', one_more: '하루 뒤' };
const slot = { seungjae_shoot_role: { when: `DAY ${sr.shoot.minDay + 1}부터`, cond: T(`${task('field_shoot')}을 함`), day: [sr.shoot.minDay, null] }, seungjae_center_take: { when: '데뷔곡을 녹음한 날', cond: T('데뷔곡 녹음에서 승재 테이크를 남김') } };
sj.events.forEach((e, i) => { const id = 'SJ/' + e.id; put({ id, area: 'LINK', lane: '단톡', sub: '촬영 상의', order: i, title: e.title, kind: '단톡', ...slot[e.id], who: ['T01', ...e.lines.map((l) => Object.keys(NAME).find((m) => NAME[m] === l.who)).filter((m) => m && m !== 'T01')].filter((v, j, a) => a.indexOf(v) === j).sort(),
  beats: [{ id: 'main', lines: e.lines.map((l) => [l.who === '서술' ? '' : l.who, l.text]), ask: e.options.map((o) => { const r = sr.options[o.id]; return { id: o.id, label: o.label, fx: [...reward({ key: `sj:${e.id}:0:${o.id}`, label: o.label, kind: 'member', trig: 'slot', topic: 'seungjae', tone: 'warm', eff: r.eff }, ['T01']), ...eff(r.eff, ['T01'])], lines: [['표승재', o.immediate]], cond: o.id === 'one_more' ? T('다시 찍을 기회가 남아 있음') : undefined }; }) },
    ...e.options.filter((o) => o.followup).map((o) => ({ id: 'after-' + o.id, kind: 'LINK', wait: KO[o.id], cond: T(`“${cut(o.label)}” 고름`, at(id, o.id, 'main')), lines: [['표승재', o.followup]] }))], src: 'game/data/seungjae-events.json' }); });

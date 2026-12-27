// LINK: 멤버 상태 사연 · 옛 톡 틀 · 바깥 사람 · 단톡 · 사연 · 밤 전화 · 잡연락 · 보컬 연습 부탁 · 5주 화요일 톡
import { also } from './val.mjs';
import { src, data, core } from './load.mjs';
import { NAME, IDS, jo, given, num, at, T, N, all, any } from './names.mjs';
import { put, R, who, txt, cut, waitKo, pay, reward, eff } from './talk-lib.mjs';
import { redial } from './talk-link.mjs';

const C = data('chat'), SRC = 'game/data/chat.json';
const TONE = { f: '격식 말투', d: '직설 말투', e: '표현 말투', p: '유희 말투' };
/** 말투마다 다른 글 → 줄. live = 지금 게임(네 명은 격식체를 안 씀) */
export const voice = (w, v, vars, live) => {
  const one = (s, only) => txt(s, vars).split('|').map((x) => x.trim()).filter(Boolean).map((x) => only ? [w, x, only] : [w, x]);
  if (v === undefined || v === null) return [];
  if (typeof v === 'string') return one(v);
  const ks = ['d', 'e', 'p', 'f'].filter((k) => v[k] && !(live && k === 'f' && (v.d || v.e || v.p)));
  return ks.flatMap((k) => one(v[k], ks.length > 1 ? TONE[k] : undefined));
};
const firstText = (v) => txt(typeof v === 'string' ? v : v.d ?? v.e ?? v.p ?? v.f).split('|')[0].trim();
const BAND = { low: '낮음', mid: '보통', high: '높음' }, STAT = { stamina: '체력', mental: '멘탈', motivation: '의욕', rapport: '신뢰도', chemi: '호감도', guard: '경계심', talk: '말수', swing: '기복' };
const PICK = { any: undefined, tired: '지친 멤버가 있음', highCore: '실력이 높은 멤버가 있음', lowCore: '실력이 낮은 멤버가 있음' };
const when = (w) => all(Object.entries(w ?? {}).map(([k, v]) => {
  if (STAT[k]) return T(`그 멤버 ${STAT[k]} ${BAND[v]}`);
  if (k === 'minDay') return undefined;
  if (k === 'period') return v === 'post' ? T('데뷔함') : N('데뷔 전');
  if (k === 'slot') return T(v === 'great' ? '오늘 한 일이 아주 잘됨' : '오늘 한 일이 잘 안됨');
  if (k === 'mem') return T(`기억 「${v.replace(/_/g, ' ')}」이 남아 있음`);
  if (k === 'pair') return T(v === 'combi' ? '둘 사이 콤비 높음' : '둘 사이 크랙 높음');
  if (k === 'stage') return T(`그 멤버와 관계 ${v}단계 이상`);
  if (k === 'ceo') return T(`대표 성향이 ${v.join(' · ')}`);
  if (k === 'other') return T('다른 회사에서 데뷔하는 친구가 있음');
  if (k === 'pick') return PICK[v] && T(PICK[v]);
  throw Error('톡 조건 ' + k);
}));
const rid = (r, j) => r.id ?? 'r' + j;
const turnsOf = (t, w, tt, mk, live, pre = '') => (t.turns ?? []).map((n, i) => ({ id: pre + 't' + i, ask: n.replies.map((r, j) => ({ id: rid(r, j), label: txt(r.label), fx: [...reward(mk(r, i, rid(r, j)), tt), ...eff(r.eff, tt), ...(r.arc ? [`사연 점수 ${num(r.arc)}`] : []), ...(r.tone === 'hurt' ? ['서운함이 쌓임'] : [])], lines: voice(w, r.say, undefined, live) })) }));
/** 첫 말 + 답 차례들 → 쪽 */
const beatsOf = (t, w, tt, mk, live) => { const ts = turnsOf(t, w, tt, mk, live), open = voice(w, t.open, undefined, live); if (!ts.length) return [{ id: 'main', lines: open }]; return ts.map((x, i) => ({ id: 'main' + (i || ''), lines: i ? [['', '이어서 답함']] : open, ask: x.ask })); };
const TIME = { night: '밤', day: '낮' };
// ── 옛 톡 틀 76 · 바깥 사람 18 · 단톡 30 (첫 팀 게임에서는 안 뽑힘)
const TRIG = { state: '몸과 마음', slot: '일한 뒤', memory: '지난 일', pair: '둘 사이', life: '평소' };
const OLD = '옛 저장의 톡';
C.templates.forEach((t, i) => put({ id: 'CHAT/templates/' + t.id, area: 'LINK', lane: OLD, sub: TRIG[t.trig] + ' 톡', order: i, title: cut(firstText(t.open), 26), kind: 'LINK', when: `조건이 맞는 ${TIME[t.time] ?? '날'}`, who: ['멤버 누구나'], cond: when(t.when), old: true, src: SRC,
  beats: beatsOf(t, '그 멤버', [], (r, k, id) => ({ key: `${t.id}:${k}:${id}`, label: r.label, kind: 'member', trig: t.trig, topic: t.topic, tone: r.tone, eff: r.eff, line: r.tone === 'line', inline: r.skill || r.rel || r.try ? { skill: r.skill, rel: r.rel, try: r.try } : undefined })) }));
C.outsiders.forEach((t, i) => put({ id: 'CHAT/outsiders/' + t.id, area: 'LINK', lane: OLD, sub: '바깥 사람', order: i, title: `${who(t.role).replace('{이름} ', '멤버의 ')} · ${cut(firstText(t.open), 22)}`, kind: 'LINK', when: `조건이 맞는 ${TIME[t.time] ?? '날'}`, who: [who(t.role).replace('{이름} ', '멤버의 ')], cond: when(t.when), old: true, src: SRC,
  beats: beatsOf(t, who(t.role).replace('{이름} ', '멤버의 '), [], (r, k, id) => ({ key: `${t.id}:${k}:${id}`, label: r.label, kind: 'outsider', trig: t.trig, topic: t.topic, role: t.role, tone: r.tone, eff: r.eff, line: r.tone === 'line' })) }));
const CAST = { A: '첫째 멤버', B: '둘째 멤버', C: '셋째 멤버', D: '넷째 멤버' };
C.group.forEach((g, i) => put({ id: 'CHAT/group/' + g.id, area: 'LINK', lane: OLD, sub: g.phase ? '단톡 · 처음 모인 때' : '단톡', order: i, title: cut(g.lines[0][1], 26), kind: '단톡', when: `조건이 맞는 ${TIME[g.time] ?? '날'}`, who: ['멤버 ' + (g.cast ?? new Set(g.lines.map((l) => l[0])).size) + '명'], cond: when(g.when), old: true, src: SRC,
  beats: [{ id: 'main', lines: g.lines.map((l) => [CAST[l[0]], txt(l[1])]), ask: [
    { id: 'join', label: txt(g.join.label), fx: [...reward(core.chat.groupCtx(g), ['답한 멤버']), ...eff(g.join.good.eff, ['모두']).map((x) => also(x, ' (분위기가 좋을 때)', 'ok')), ...eff(g.join.bad.eff, ['모두']).map((x) => also(x, ' (분위기가 나쁠 때)', 'bad'))], lines: [...g.join.good.lines.map((l) => [CAST[l[0]], txt(l[1]), '호감도가 높을 때']), ...g.join.bad.lines.map((l) => [CAST[l[0]], txt(l[1]), '호감도가 낮을 때'])] },
    { id: 'watch', label: C.notes.watch }] }] }));
// ── 이어지는 사연 5
const ARC = { arc_body: ['발목', '훈련이나 단체 연습을 한 날'], arc_quit: ['그만둔 사람들', '맡은 일이 잘 안된 날'], arc_friend: ['친구의 데뷔', ''], arc_money: ['정산', '섭외 미팅을 한 날'], arc_misread: ['파트 이야기의 오해', '합동 연습이나 단체 연습을 한 날'] };
const A = R.chat.arc;
C.arcs.forEach((a, i) => {
  const [title, src] = ARC[a.id], beats = [], id = 'CHAT/arcs/' + a.id, tt = ['그 멤버'];
  a.parts.forEach((p, k) => beatsOf(p, '그 멤버', tt, (r, n, x) => ({ key: `arc:${a.id}.${k}:${n}:${x}`, label: r.label, kind: 'arc', trig: p.trig, topic: p.topic, arcId: a.id, tone: r.tone, eff: r.eff, line: r.tone === 'line' }), true).forEach((b) => beats.push({ ...b, id: p.id + (b.id === 'main' ? '' : b.id.slice(4)), wait: k ? waitKo(A.gap) : undefined, lines: p.status && b.id === 'main' ? [...b.lines, ['상태 메시지', p.status]] : b.lines })));
  for (const [k, t] of [['good', '답 점수를 더해 0점 이상'], ['bad', '답 점수를 더해 0점 아래']]) beats.push({ id: 'end-' + k, cond: { t }, lines: [...voice('그 멤버', a.end[k].say, undefined, true), ['결과', eff(a.end[k].eff, tt, true).join(' · ')]] });
  const no = a.id === 'arc_friend';
  put({ id, area: 'LINK', lane: '공용', sub: '이어지는 사연', order: i, title, kind: 'LINK', when: `DAY ${Math.max(A.firstDay, a.start.minDay) + 1}부터 아침, ${Math.round(A.startP * 100)}% 확률`, day: [Math.max(A.firstDay, a.start.minDay), null], who: ['멤버 누구나'], cond: all([when(a.start), src && T('그 멤버가 ' + src)]), beats, ...(no ? { old: true } : {}), src: SRC });
});
// ── 멤버 상태 사연 4
const TUT = { 'd1.greet': (v) => T('첫 인사에서 「이리 줘. 이제 내가 찍어 줄게.」 고름', at('TUT/d1.greet', v)), 'c:d2.doha.doha': (v) => T({ honest: '도하에게 “솔직히 말하면 나도 기범이야.” 고름', pool: '도하에게 수영장 장면 이야기를 고름' }[v], at('TUT/d2.doha', v)), 'd4.first': (v) => T(`4주차에 ${given(v)}에게 먼저 연락함`, at('TUT/w04.open', v)),
  'junhee.ans': (v) => T({ time: '준희에게 “그럼. 내가 전화해 볼게.” 고름', front: '준희에게 “다음에 넷이 할 때 거기부터 하자.” 고름' }[v], at('TUT/d2.junhee', v)), 'junhee.how': () => T('방이 차서 준희가 못 들어온 날을 봄', at('TUT/d3.time-b')), 'junhee.done': () => undefined, 'd4.consent': () => consent };
const tutJ = data('tutorial-scenes'), setBy = [];
for (const s of tutJ.scenes) { if (s.set?.['d4.consent']) setBy.push(T(`「${s.title ?? s.id}」 봄`, at('TUT/' + s.id))); for (const o of s.choice?.options ?? []) if (o.set?.['d4.consent']) setBy.push(T(`“${cut(o.label)}” 고름`, at('TUT/' + s.id, o.id))); }
const consent = any(setBy.map((a) => ({ ...a, t: '도하에게 출연작을 써도 된다는 답을 받음 · ' + a.t.replace('「d4.first-T03」 봄', '4주차에 도하에게 먼저 연락함') })));
const LS = R.linkStory.arc, slots = (s) => (Array.isArray(s) ? s : [s]).filter((x) => x?.text);
for (const a of C.memberArcs.list) {
  const id = 'STATUS/' + a.id, M = NAME[a.member], keyC = {};
  for (const k of a.keys) keyC[k.key] = all(Object.entries(k.when).map(([f, v]) => TUT[f](v)));
  const own = a.pair ? a : C.memberArcs.list.find((x) => x.pair?.with === a.member), pickC = (p) => { const r = own.pair.resolve.replies.find((x) => x.id === p); const c = T(`“${r.label.text}” 고름`, at('STATUS/' + own.id, p, 'resolve')); return p === 'self' ? any([c, T(`${LS.choiceWaitDays}일 동안 답하지 않음`, at('STATUS/' + own.id, null, 'resolve')), T(`한쪽 이야기가 셋째 단계까지 온 지 ${LS.pairWaitDays}일 안에 다른 쪽이 못 따라옴`)]) : c; };
  // 갈리는 열쇠 가운데 앞 이야기에서 오는 것(pick이 아닌 것)은 DAY 5에 사연이 깔릴 때 한 번만 읽음(link-status.ts maTick). 새 게임에서는 그 답이 모두 DAY 5보다 뒤에 나와 이 갈래로는 안 감: 선을 잇지 않고 글로만 알림
  const late = (key) => key.split('+').some((k) => !k.startsWith('pick:')), LATE = T(`DAY ${LS.startDay}보다 먼저 한 답만 읽어서 새 게임에서는 안 나옴`);
  const bare = (c) => !c ? c : c.all ? { all: c.all.map(bare) } : c.any ? { any: c.any.map(bare) } : { t: c.t, ...(c.not ? { not: true } : {}) };
  const condOf = (key) => { const c = key.split('+').map((k) => k.startsWith('pick:') ? pickC(k.slice(5)) : bare(keyC[k])); return all(late(key) ? [LATE, ...c] : c); };
  const neg = (c) => !c ? undefined : c.all ? { any: c.all.map(neg) } : c.any ? { all: c.any.map(neg) } : { ...c, not: true, t: c.t.replace(/고름$/, '안 고름').replace(/ 봄$/, ' 안 봄').replace(/연락함$/, '연락하지 않음') };
  const beats = [];
  a.stages.forEach((s, i) => {
    const n = i + 1, by = Object.entries(s.by ?? {});
    const show = (v) => { const g = (k) => v[k] ?? s[k]; return [...slots(g('status')).map((x, j, l) => ['상태 메시지', x.text, l.length > 1 ? `${j + 1}일째` : undefined].filter((y, z) => z < 2 || y)), ...slots(g('statusNight')).map((x) => ['상태 메시지', x.text, '밤에만']), ...(s.statusAfter && !v.status ? [['상태 메시지', s.statusAfter.text || '(비어 있음)', `${s.afterDays}일 뒤`]] : []), ...(slots(g('status')).length ? [] : [['상태 메시지', '(비어 있음)']]), ...g('push').text.split('|').map((t) => [M, txt(t)])]; };
    const wait = n === 1 ? undefined : `${waitKo(LS.gap)}${n === 2 ? `, DAY ${LS.stage2FromDay}부터` : ''}`;
    const gate = n === 4 && own ? undefined : undefined; void gate;
    beats.push({ id: 's' + n, wait, cond: own && by.some(([k]) => k.startsWith('pick:')) ? (any(own.pair.resolve.replies.filter((r) => !by.some(([k]) => k === 'pick:' + r.id)).map((r) => pickC(r.id))) ?? T('사진을 누가 찍었는지 늘 둘 중 하나로 정해져서 안 나옴')) : all(by.filter(([k]) => !late(k)).map(([k]) => neg(condOf(k)))), lines: show({}) });
    for (const [k, v] of by) beats.push({ id: `s${n}-${k}`, wait, cond: condOf(k), lines: show(v) });
    beats.push({ id: `s${n}-ask`, cond: T('상태 메시지를 보고 물어봄'), lines: [['나', C.first.kinds.find((x) => x.id === 'status_ask').text], ...s.ask.flatMap((x) => x.text.split('|').map((t) => [M, txt(t)]))] });
    for (const [k, v] of by) if (v.ask) beats.push({ id: `s${n}-ask-${k}`, cond: all([T('상태 메시지를 보고 물어봄'), condOf(k)]), lines: [['나', C.first.kinds.find((x) => x.id === 'status_ask').text], ...v.ask.flatMap((x) => x.text.split('|').map((t) => [M, txt(t)]))] });
    if (a.cross.stage === n) beats.push({ id: 'cross', wait: '하루 뒤부터', lines: a.cross.text.text.split('|').map((t) => [NAME[a.cross.from], txt(t)]) });
    const ask = (c, kind, bid, wait, cond) => beats.push({ id: bid, wait, cond, lines: c.open.text.split('|').map((t) => [M, txt(t)]), ask: c.replies.map((r) => ({ id: r.id, label: r.label.text, fx: [...reward({ key: `ma:${kind}:${a.member}:0:${r.id}`, label: r.label.text, kind: 'member', trig: 'life', topic: 'ma', eff: r.eff }, [a.member])], lines: r.say.text.split('|').map((t) => [M, txt(t)]) })) });
    if (n === 3 && a.pair) ask(a.pair.resolve, 'resolve', 'resolve', '준희 이야기도 여기까지 온 날', T('준희 상태 메시지 이야기도 셋째 단계까지 옴', at('STATUS/ma:' + a.pair.with, null, 's3')));
    if (n === 4 && a.choice) ask(a.choice, 'choice', 'choice', undefined, undefined);
  });
  put({ id, area: 'LINK', lane: M, sub: '상태 메시지 이야기', order: a.order, title: a.title, kind: 'LINK', when: `DAY ${LS.startDay}부터`, day: [LS.startDay - 1, null], who: [a.member], beats, src: SRC });
}
// ── 밤 전화 9
const CC = data('call-cards'), KC = R.callCards;
const K = R.chat.call, CT = { studio_frame: '단체 사진에서 저만 끝에 서죠?', call_night_talk: '숙소 앞에서 건 전화', call_cant_sleep: '잠이 안 와서 건 전화', call_good_news: '칭찬받은 날의 전화', call_homesick: '집에 전화하고 나서', call_after_fight: '다툰 날의 전화', call_fan_worry: '숙소 앞에 모르는 사람', call_urgent: '숨이 안 쉬어져요', mgr_call: '내가 먼저 건 전화' };
const GAP = src('core/phone-script.ts').match(/\(t\.room===member\?(\d+):(\d+)\)/);
const NIGHT = `${8 + 1}주차부터 밤 ${K.nightFrom / 60}시 뒤, ${Math.round(K.p * 100)}% 확률, 같은 전화는 ${GAP[2]}일(같은 멤버는 ${GAP[1]}일) 지나야 또 옴`;
const READY = { call_good_news: T('그날 연습이 잘됨'), call_cant_sleep: T('다음 날 그 멤버의 일정이 있음') };
C.calls.forEach((c, i) => {
  const beats = [], id = 'CHAT/calls/' + c.id;
  const mk = (r, j) => ({ key: `call:${c.id}:${rid(r, j)}`, label: r.label, kind: 'call', topic: c.id, tone: r.tone, eff: r.eff, inline: r.skill || r.rel || r.try ? { skill: r.skill, rel: r.rel, try: r.try } : undefined });
  const V = { 상대: '상대 멤버' };
  const add = (m, d, bid, cond) => {
    const w = m ? NAME[m] : '그 멤버', tt = m ? [m] : ['그 멤버'];
    beats.push({ id: bid, kind: '전화', cond, lines: d.lines.flatMap((v) => voice(w, v, V, true)), ask: d.choices.map((r, j) => ({ id: rid(r, j), label: txt(r.label, V), fx: [...reward(mk(r, j), tt), ...eff(r.eff, tt)], lines: voice(w, r.say, V, true) })) });
    if (c.id !== 'mgr_call') beats.push({ id: bid + '-missed', kind: 'LINK', cond: T('전화를 못 받음', at(id, null, bid)), lines: voice(w, d.missed, V, true), after: [['', ['call_urgent', 'call_fan_worry'].includes(c.id) ? '언제든 그 방에서 다시 걸면 같은 통화를 할 수 있음' : redial]] });
    for (const j of [0, 1]) { const n = m && core.phone_script.callNext({ script: c.id, member: m, other: 'T00' }, j); if (n) beats.push({ id: `${bid}-next${j}`, kind: 'LINK', wait: '하루 뒤', cond: T(`“${txt(d.choices[j].label)}” 고름`, at(id, rid(d.choices[j], j), bid)), lines: [...(n[0] ? [['나', n[0]]] : []), [w, txt(n[1], V)]] }); }
  };
  if (c.id === 'mgr_call') add(null, c, 'main'); else if (c.id === 'studio_frame') add('T20', c, 'main');
  else for (const m of IDS) add(m, core.phone_script.phoneScript({ script: c.id, member: m, other: 'T00' }, c), m, T(`${NAME[m]}의 전화`));
  // 능력이 되면 손에 더 드는 답(call-cards.json)
  const sk = KC.skillByScript[c.id], ab = sk && CC.ability[sk];
  if (ab) for (const m of IDS) { const l = ab.byScript?.[c.id]?.[m] ?? ab.reply[m], b = beats.find((x) => x.id === m); if (l && !l.includes('자리글')) b.ask.push({ id: 'skill:' + sk, label: ab.label, cond: T(`내 ${core.talk.skillName(sk)} 능력 ${KC.need}단계 이상`), fx: [...pay({ skill: sk, rel: KC.ability.rel }, [m]), ...eff(KC.ability.eff, [m])], lines: voice(NAME[m], l, V, true) }); }
  const w = { studio_frame: '단체 사진을 올린 날 밤', call_urgent: '멘탈이 바닥난 날', call_fan_worry: `데뷔 뒤 밤 ${K.nightFrom / 60}시 뒤`, mgr_call: 'LINK에서 전화를 걸 때' }[c.id] ?? NIGHT;
  put({ id, area: 'LINK', lane: '전화', sub: '밤 전화', order: i, title: CT[c.id], kind: '전화', when: w, day: w === NIGHT ? [56, null] : undefined, who: c.id === 'studio_frame' ? ['T20'] : IDS, cond: c.id === 'call_urgent' ? T(`그 멤버 멘탈 ${K.urgentMental} 이하`) : c.id === 'studio_frame' ? T('연습실에서 찍은 단체 사진을 공식 계정에 올림') : all([c.id === 'call_fan_worry' ? T('그 멤버 멘탈 보통') : when(c.when), READY[c.id]]), beats, src: ['studio_frame', 'mgr_call'].includes(c.id) ? SRC : 'game/src/core/phone-script.ts' });
});
// ── 전화에서 오늘 한 일 묻기(call-cards.json activity)
{ const D = { solo: '그날 혼자 연습함', pair: '그날 둘이 연습함', team: '그날 셋이나 넷이 연습함', content: '그날 카메라 앞에서 연습하거나 콘텐츠를 찍음', outside: '그날 회사 밖 일정을 함', rest: '그날 쉼' }, calls = Object.keys(KC.skillByScript);
  put({ id: 'CALL/cards', area: 'LINK', lane: '전화', sub: '밤 전화', order: 20, title: '전화로 오늘 한 일 묻기', kind: '전화', when: `밤 전화를 받는 동안, 같은 멤버에게 같은 이야기는 ${KC.repeatDays}일에 한 번`, day: [56, null], who: IDS.slice(), cond: any(calls.map((k) => T(`「${CT[k]}」 통화 중`, at('CHAT/calls/' + k)))), src: 'game/data/call-cards.json',
    beats: Object.entries(CC.activity).map(([k, a]) => ({ id: k, kind: '전화', cond: T(D[k]), lines: [], ask: [{ id: 'act:' + k, label: a.label, fx: [...pay({ rel: KC.activity.rel }, ['그 멤버']), ...eff(KC.activity.eff, ['그 멤버'])], lines: IDS.map((m) => [NAME[m], a.reply[m], `${jo(given(m), '과/와')} 통화 중`]) }] })) }); }
// ── 잡연락 10
C.junk.forEach((j, i) => put({ id: 'JUNK/' + j.id, area: 'LINK', lane: '공용', sub: '모르는 번호', order: i, title: `${j.from} · ${cut(j.text.replace('[광고] ', ''), 20)}`, kind: 'LINK', when: j.id === 'j_trainee_group' ? 'LINK가 열린 뒤 첫 밤' : '아무 아침(8주차까지는 한 주에 한 번)', who: [j.from], beats: [{ id: 'main', lines: [[j.from, txt(j.text)]], ask: j.id === 'j_trainee_group' ? [{ id: 'join', label: '참여하기' }, { id: 'decline', label: '참여하지 않기' }] : undefined, after: j.heard ? [['수첩', txt(j.heard)]] : undefined }], src: SRC }));
// ── 보컬 연습 부탁
const wl = data('weekly-link'), closeVocal = [...src('core/weekly-link.ts').matchAll(/from:'T01',text:'([^']+)'/g)].map((m) => ['표승재', m[1]]);
if (!closeVocal.length) throw Error('보컬 부탁 닫힘 글을 못 찾음');
put({ id: 'LINK/vocal-request', area: 'LINK', lane: '표승재', sub: '이어지는 사건', order: 7, title: '금요일 보컬 연습 부탁', kind: 'LINK', when: '2주차부터 월~목 아침, 한 번', day: [7, null], who: ['T01'], cond: T('금요일 오전에 보컬 연습을 넣을 수 있음'),
  beats: [{ id: 'ask', lines: [['표승재', wl.request]], ask: [{ id: 'vocal', label: '금요일 오전에 보컬 연습을 넣는다', fx: ['금요일 오전 일정이 표승재 보컬 연습으로 바뀜'], lines: [['나', wl.reply]] }] },
    { id: 'closed', wait: '금요일이 지난 뒤', cond: N('보컬 연습을 안 넣음', at('LINK/vocal-request', null, 'ask')), lines: closeVocal }], src: 'game/data/weekly-link.json' });

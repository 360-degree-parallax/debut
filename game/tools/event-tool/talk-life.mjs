// LINK: 생활 이야기 34 · 첫 달 연락 · 챙김 · 연습 영상과 녹음(이어지는 기억) · 급한 부탁 · 일 결과 뒤 톡 · 떠난 멤버 · 다시 켰을 때 · 하루 끝
import { vn } from './val.mjs';
import { src, data, core } from './load.mjs';
import { NAME, IDS, jo, given, num, at, T, N, all, any } from './names.mjs';
import { put, R, who, txt, cut, task, say, waitKo, reward, eff } from './talk-lib.mjs';
import { voice } from './talk-chat.mjs';

// ── 생활 이야기 · 첫 달 연락
const joined = T('옛 연습생 단톡에 참여함', at('JUNK/j_trainee_group', 'join', 'main')), KNOWN = { crew: 1, senior: 1, trainer: 1 };
const life = data('link-life').stories, free = core.free_contacts.freeScenes;
const laneOf = (room) => NAME[room] ?? '공용';
const story = (s, i, fr) => {
  const M = s.room === 'oldgroup' ? '옛 연습생 단톡' : who(s.room), ev = (fr ? 'FREETALK/' : 'LINKLIFE/') + s.id, mine = !s.lines.length;
  const src = fr ? s.post && T('같은 날 올라온 팬 글을 봄', at('FREE/' + s.post)) : { photo: T(`첫 합동 연습 사진을 ${M}에게 보냄`), post: T(`PULSE 글을 ${M}에게 보냄`), news: T(`소식을 ${M}에게 보냄`), mail: T(`메일을 쓰다가 ${M}에게 말을 검`), j_gym: T('헬스장 광고를 받음', at('JUNK/j_gym')), j_luck: T('행운의 문자를 받음', at('JUNK/j_luck')), j_trainee_group: joined }[s.source];
  const need = s.room === 'oldgroup' && s.source !== 'j_trainee_group' ? joined : KNOWN[s.room] ? T(`${M}에게서 연락을 받은 적이 있음`) : undefined;
  const when = fr ? `DAY ${s.day + 1}~${s.end + 1}${s.post ? ' 그 팬 글을 보낼 때' : ''}` : s.source === 'j_trainee_group' ? '참여하자마자' : { photo: '사진을 보낼 때', post: '글을 보낼 때', news: '소식을 보낼 때', mail: '메일을 쓸 때' }[s.source] ?? (mine ? '아무 때나 내가 먼저' : NAME[s.room] ? '13주차부터 그 멤버의 일이 끝난 뒤' : '13주차부터 아침');
  put({ id: ev, area: 'LINK', lane: laneOf(s.room), sub: NAME[s.room] ? (fr ? '첫 달 연락' : '생활 이야기') : '생활 이야기', order: i, title: s.title, kind: 'LINK', when, day: fr ? [s.day, s.end] : !mine && s.source === 'daily' ? [84, null] : undefined, who: [NAME[s.room] ? s.room : M], cond: all([src, need]), src: fr ? 'game/src/core/free-contacts.ts' : 'game/data/link-life.json',
    beats: [{ id: 'main', lines: mine ? [['', '내가 먼저 말을 건다']] : say(M, s.lines), ask: [...s.choices.map((c, j) => ({ id: 'r' + j, label: txt(c.text), lines: say(M, c.reply) })), { id: 'close', label: '여기까지' }] },
      ...s.choices.flatMap((c, j) => c.follow ? [{ id: 'follow' + j, cond: T(`“${cut(c.text)}” 고름`, at(ev, 'r' + j, 'main')), lines: [], ask: [{ id: 'follow', label: txt(c.follow.text), lines: say(M, c.follow.reply) }, { id: 'close', label: '여기까지' }] }] : [])] });
};
life.forEach((s, i) => story(s, i)); free.forEach((s, i) => story(s, i, true));
// ── 챙김
const care = data('link-care'), CR = R.linkCare, AX = { chemi: '호감도', rapport: '신뢰도', guard: '경계심', stamina: '체력', motivation: '의욕' };
const cfx = (key, m) => Object.entries(CR.effects[key] ?? {}).map(([k, n]) => k === 'combi' ? vn(`${jo(NAME[m], '과/와')} 나머지 셋 콤비 ${num(n)}`, 'two', 'combi', n) : vn(`${NAME[m]} ${AX[k]} ${num(n)}`, m, k, n));
const run = (id, title, m, steps, when, day, cond) => {
  const ev = 'CARE/' + id;
  put({ id: ev, area: 'LINK', lane: NAME[m], sub: '챙겨 줄 일', order: 0, title, kind: 'LINK', when, day, who: [m], cond, src: 'game/data/link-care.json', beats: steps.map(([k, wait], i) => ({ id: k, wait, cond: i ? T('앞 톡에 답함', at(ev, null, steps[i - 1][0])) : undefined, lines: say(NAME[m], care.story[k].lines), ask: care.story[k].options.map((o) => ({ id: o.id, label: txt(o.label), fx: cfx(`${k}.${o.id}`, m), lines: say(NAME[m], o.reply) })) })) });
};
const S = CR.seungjae;
run('sj', '후렴 들어가는 데', 'T01', [['sj1'], ['sj2', waitKo(S.follow)], ['sj3', waitKo(S.close)]], `DAY ${S.fromDay + 1}부터 데뷔 전 밤`, [S.fromDay, null], all([T(`승재와 관계 ${S.stage}단계 이상`), T(`승재 체력 ${S.stamina} 이하`), T('데뷔 전')]));
run('jh', '형들 소개해 보고 싶어요', 'T20', [['jh1'], ['jh2', waitKo(CR.junhee.follow)]], '승재 고민이 온 뒤 데뷔 전 밤', undefined, all([T('승재 고민 톡을 받음', at('CARE/sj', null, 'sj1')), T(`최근 ${CR.junhee.days}일 승재 톡에 ${CR.junhee.answers}번 이상 답함`), N(`최근 ${CR.junhee.days}일 준희 톡에 답함`)]));
for (const m of IDS) {
  const a = care.absent[m], ev = 'CARE/absent-' + m, w = CR.absent;
  put({ id: ev, area: 'LINK', lane: NAME[m], sub: '챙겨 줄 일', order: 5, title: cut(a.lines[0].replace('매니저님 ', ''), 28), kind: 'LINK', when: `연습 불참에 답한 지 ${w.after}~${w.until}일`, who: [m], cond: all([T('「연습 불참」에 답함', at('INC/skip_practice')), any([T(`${given(m)} 체력 ${w.stamina} 이하`), T(`${given(m)} 의욕 ${w.motivation} 이하`)]), T('데뷔 전')]), src: 'game/data/link-care.json',
    beats: [{ id: 'main', lines: say(NAME[m], a.lines), ask: ['rest', 'coach'].map((k) => ({ id: k, label: care.absent.choices[k], fx: cfx('absent.' + k, m), lines: say(NAME[m], a[k]) })) }, { id: 'silent', wait: waitKo(CR.expire.absent), cond: T('답하지 않음', at(ev, null, 'main')), lines: [['결과', cfx('absent.silent', m).join(' · ')]] }] });
}
// ── 급한 부탁 25
const U = data('urgent-link'), H = data('hand').urgent, inc = Object.fromEntries(data('incidents').incidents.map((x) => [x.id, x])), what = data('home-a').urgent.what, M0 = R.hand.urgentMargin;
const NEED = { stamina: '체력', mental: '멘탈', motivation: '의욕', guard: '경계심' }, UT = { stamina: '몸이 무거운 날', mental: '얘기하고 싶은 날', motivation: '연습이 안 되는 날', guard: '일정을 묻는 날', crack: '둘 사이가 틀어진 날', opinion: '바깥 반응이 나쁜 날', settle: '정산이 걸리는 날' };
for (const h of H) for (const [m, x] of Object.entries(U[h.id] ?? {})) {
  const ev = `URGENT/${h.id}:${m}`, M = who(m), hard = inc[h.incident]?.t?.hard, lim = hard === undefined ? 0 : h.dir === 'low' ? hard + M0[h.id] : hard - M0[h.id], hi = h.dir === 'low' ? '이하' : '이상', vars = { 상대: '상대 멤버', 이름: M };
  const cond = h.id === 'settle' ? { all: [T('데뷔함'), T(`${M.slice(1)} 정산이 마이너스`)] } : h.id === 'opinion' ? T(`팀 여론 ${lim} ${hi}`) : h.id === 'crack' ? T(`${jo(M.slice(1), '과/와')} 다른 멤버의 크랙 ${lim} ${hi}`) : T(`${M.slice(1)} ${NEED[h.id]} ${lim} ${hi}`);
  const ls = (l) => l.map((t) => [M, txt(t, vars)]), done = [`다음 일정 전 30분 · ${what[h.task]}`];
  put({ id: ev, area: 'LINK', lane: laneOf(m), sub: '급한 부탁', order: H.indexOf(h), title: cut(txt(x.ask[0], vars).replace('매니저님 ', ''), 28), kind: 'LINK', when: `${UT[h.id]}, 답은 ${h.days === 1 ? '하루' : h.days + '일'} 안에`, who: [NAME[m] ? m : M], cond, src: 'game/data/urgent-link.json',
    beats: [{ id: 'main', lines: [...(NAME[m] && x.ask.length > 1 ? [[M, '저번처럼 오늘도 잠깐 시간 되세요?', '같은 부탁을 저번에 들어줬을 때'], [M, '오늘은 좀 어떠세요?', '같은 부탁을 저번에 미뤘을 때']] : []), ...ls(x.ask)], ask: [{ id: 'yes', label: txt(x.yes.say, vars), fx: done, lines: ls(x.yes.reply) }, { id: 'no', label: txt(x.no.say, vars), fx: ['기한 안에는 다시 들어줄 수 있음'], lines: ls(x.no.reply) }] },
      { id: 'late', wait: '기한 안', cond: T(`“${cut(txt(x.no.say, vars))}” 고름`, at(ev, 'no', 'main')), lines: [], ask: [{ id: 'yes', label: txt(x.yes.say, vars), fx: done, lines: ls(x.yes.reply) }] },
      { id: 'lost', wait: '기한이 지난 아침', cond: N('기한 안에 들어줌', at(ev)), lines: [['', '일을 미뤘다. 일이 커질 수 있다.'], ...(inc[h.incident] ? [['결과', `아직 나아지지 않았으면 「${inc[h.incident].title}」 일이 바로 벌어짐`]] : [])] }] });
}
// ── 이어지는 기억: 태건 연습 영상 · 승재 녹음
const D = core.link_copy.dialogue, LM = core.link_memory;
const parse = (s, w) => s.split('|').filter(Boolean).map((x) => x[0] === '>' ? ['나', txt(x.slice(1))] : x[0] === '~' ? [w, `음성 메모 ${x.slice(1, 6)} · ${txt(x.slice(7))}`] : [w, txt(x)]);
const VM = '음성메모 00:21|음성메모 00:23|둘 중에 뭐가 더 나아요?';
const graph = (ev, w, start, open, extra = {}) => {
  const beats = [], done = new Set(), from = {}, goto = (p) => p === 'files' || p === 'later' ? 'table' : p === 'speaker' || p === 'again' ? 'listen' : p === 'plan' ? undefined : p;
  const queue = [start], order = [];
  while (queue.length) { const p = queue.shift(); if (done.has(p)) continue; done.add(p); order.push(p); for (const r of D[p]) { const n = goto(r[3]); if (n) { (from[n] ??= []).push(T(`“${cut(r[1])}” 고름`, at(ev, r[0], p))); queue.push(n); } } }
  for (const p of order) beats.push({ id: p, cond: p === start ? undefined : any(from[p]), lines: p === start ? open : parse({ table: LM.$table, listen: VM, rate: LM.$audio }[p] ?? '', w), ask: D[p].map(([id, label, reply, next]) => ({ id, label: txt(label), lines: [...parse(reply, w), ...(next === 'later' ? parse('매니저님 그냥 미리 보내놓을게요|저 나중에 보내려고 하면 자꾸 이상한 데 보여서 지우거든요', w) : []), ...(next === 'files' || next === 'later' ? parse(D.tg[0][2], w) : []), ...(next === 'plan' ? parse('근데 매니저님|저희 다음에 뭐 해요?', w) : [])], ...(extra[p + '.' + id] ?? {}) })) });
  return beats;
};
const one = (ev, p, w, copy, cond, wait) => { const seen = new Set(), out = []; const go = (q, c, l) => { if (seen.has(q)) return; seen.add(q); out.push({ id: q, wait: q === p ? wait : undefined, cond: c, lines: l, ask: D[q].map(([id, label, r]) => ({ id, label: txt(label), lines: parse(r, w) })) }); for (const r of D[q]) if (r[3] && D[r[3]]) go(r[3], T(`“${cut(r[1])}” 고름`, at(ev, r[0], q)), []); }; go(p, cond, copy ? parse(copy, w) : []); return out; };
const copyOf = {}, lmSrc = src('core/link-memory.ts');
for (const m of lmSrc.matchAll(/send\('T\d\d','(\w+)','([^']+)'\)/g)) copyOf[m[1]] = m[2];
{ const r = lmSrc.match(/r==='attended'\?'([^']+)':r==='missed'\?'([^']+)':'([^']+)'/); copyOf.attended = r[1]; copyOf.missed = r[2]; copyOf.alone = r[3]; }
const E8 = '8주차까지';
{ const ev = 'MEMORY/tg', tt = NAME.T02, fx = { fx: ['다음 일정 전 30분을 태건과 같이 봄'] };
  const seen20 = '그날 준희 연습을 보러 갔을 때';
  const open = lmSrc.match(/used\.seen20!==undefined\?'([^']+)':'([^']+)'/);
  const no = any([T('“일단 지금 하던 것부터 마저 해 보자” 고름', at(ev, 'no', 'table')), T('“여기부터 해. 앞에 건 일단 놔두고” 고름', at(ev, 'no', 'feet'))]);
  const beats = [...graph(ev, tt, 'tg', [...parse(open[1], tt).map((l) => [...l, seen20]), ...parse(open[2], tt).map((l) => [...l, '준희 연습을 보러 간 적이 없을 때'])], { 'table.yes': fx, 'feet.yes': fx }),
    ...one(ev, 'late', tt, '', no, '기한 안').map((b) => ({ ...b, ask: b.ask.map((o) => ({ ...o, ...fx })) })),
    ...one(ev, 'feetDone', tt, copyOf.feetDone, T('그 30분을 같이 봄'), '같이 본 날 밤'),
    ...one(ev, 'front', tt, copyOf.front, all([T('“여기부터 해. 앞에 건 일단 놔두고” 고름', at(ev, 'no', 'feet')), T('그날 태건이 연습함')]), '2~4일 뒤 밤'),
    ...one(ev, 'retry', tt, copyOf.retry, all([T('“일단 지금 하던 것부터 마저 해 보자” 고름', at(ev, 'no', 'table')), T('그날 태건이 연습함')]), '2~4일 뒤 밤')];
  put({ id: ev, area: 'LINK', lane: tt, sub: '이어지는 기억', order: 0, title: '저 연습한 거 영상으로 보내도 돼요?', kind: 'LINK', when: `2주차부터 ${E8}, 한 번`, day: [7, 55], who: ['T02'], cond: T('태건의 급한 부탁이 처음 옴 · 연습이 안 되는 날', at('URGENT/motivation:T02')), beats, src: 'game/src/core/link-copy.ts' }); }
{ const ev = 'MEMORY/sj', tt = NAME.T01, B = NAME.T02, C = data('week-themes').eve.choice.duo;
  const mock = (act, ch) => { const t = { lines: [], chosen: ch, vars: {}, at: 0 }; LM.afterPlan(t, act, 0); return t.lines.map((l) => [l.from === 'manager' ? '나' : tt, txt(l.text)]); };
  const again = new Set(['again']);
  const beats = graph(ev, tt, 'sj', parse('매니저님 이어폰 있으세요?', tt));
  beats[0].ask = beats[0].ask.map((o) => again.has(o.id) ? { ...o, cond: T('승재에게서 음성 메모를 받은 적이 있음') } : o);
  const planFrom = beats.flatMap((b) => b.ask.filter((o) => D[b.id].find((r) => r[0] === o.id)[3] === 'plan').map((o) => T(`“${cut(o.label)}” 고름`, at(ev, o.id, b.id))));
  beats.push({ id: 'plan', cond: any(planFrom), lines: [], ask: C.map((o) => ({ id: o.act, label: o.label, fx: [`이번 주 빈 날에 ${o.act === 'duo' ? '둘이 연습' : '합동 연습'} 넣음`], lines: o.act === 'duo' ? mock('duo', []) : [...mock('joint', ['second']).map((l) => [...l, '두 번째를 골랐을 때']), ...mock('joint', ['first']).map((l) => [...l, '첫 번째를 골랐을 때']), ...mock('joint', []).map((l) => [...l, '하나를 안 골랐을 때'])] })) });
  beats.push(...one(ev, 'visit', tt, '', T('“둘이 한 번 더 해 보자” 고름', at(ev, 'duo', 'plan'))));
  const again2 = T('그 주에 승재와 태건이 둘씩 연습을 다시 함'), went = T('그날 승재 연습을 보러 감');
  beats.push(...one(ev, 'attended', tt, copyOf.attended, all([T('“둘이 한 번 더 해 보자” 고름', at(ev, 'duo', 'plan')), again2, went]), '그날 밤'),
    ...one(ev, 'missed', tt, copyOf.missed, all([T('“응 나도 가서 들을게” 고름', at(ev, 'promise', 'visit')), again2, { ...went, not: true, t: '그날 승재 연습을 보러 가지 않음' }]), '그날 밤'),
    ...one(ev, 'alone', tt, copyOf.alone, all([any([T('“시간 되면 갈게” 고름', at(ev, 'maybe', 'visit')), T('“너희끼리 한번 해 봐” 고름', at(ev, 'alone', 'visit'))]), again2, { ...went, not: true, t: '그날 승재 연습을 보러 가지 않음' }]), '그날 밤'),
    ...one(ev, 'clip', B, copyOf.clip, any([T('“보내도 돼” 고름', at(ev, 'allow', 'share')), T('“내 이름은 좀 가려 줘” 고름', at(ev, 'hide', 'share')), T('“응 보내” 고름', at(ev, 'allow', 'permission'))]), '그날 밤부터'),
    ...one(ev, 'mimic', B, copyOf.mimic, T('“궁금한데 좀 받아 봐” 고름', at(ev, 'get', 'laugh')), '그날 밤부터'),
    ...one(ev, 'take', tt, copyOf.take, all([T('“두번째” 고름', at(ev, 'second', 'rate')), T('그날 승재가 녹음함')]), '2주 뒤부터'));
  put({ id: ev, area: 'LINK', lane: tt, sub: '이어지는 기억', order: 0, title: '매니저님 이어폰 있으세요?', kind: 'LINK', when: `2주차부터 ${E8}, 둘씩 연습한 밤 한 번`, day: [7, 55], who: ['T01', 'T02'], cond: T('그날 승재와 태건이 둘이 랩을 맞춤'), beats, src: 'game/src/core/link-copy.ts' }); }
put({ id: 'MEMORY/doha', area: 'LINK', lane: NAME.T03, sub: '이어지는 기억', order: 0, title: '순서는 누가 정해요?', kind: 'LINK', when: `프로필 사진을 올린 뒤 밤, ${E8}`, day: [32, 55], who: ['T03'], cond: T('첫 인사로 “프로필 4장”을 골라 올림', at('STORY/first-post', 'profile', '자료')), beats: one('MEMORY/doha', 'doha', NAME.T03, copyOf.doha), src: 'game/src/core/link-memory.ts' });
put({ id: 'MEMORY/friend', area: 'LINK', lane: NAME.T20, sub: '이어지는 기억', order: 0, title: '친구한테 회사 번호 알려줘도 돼요?', kind: 'LINK', when: `축제 영상 글이 올라온 뒤 밤, ${E8}`, day: [15, 55], who: ['T20'], cond: T('「천안 학교 축제 영상」 글이 올라옴', at('FREE/school')), beats: one('MEMORY/friend', 'friend', NAME.T20, copyOf.friend), src: 'game/src/core/link-memory.ts' });
// ── 일 결과 뒤 톡 7
const F = data('followups'), FR = R.followup, LS = core.link_scenes, FT = { public_botch: '크게 틀어진 공개 활동 뒤', public_fail: '잘 안된 공개 활동 뒤', practice_fail: '막힌 연습 뒤', joint_friction: '안 맞은 둘의 연습 뒤', public_good: '반응이 좋은 날', practice_good: '연습이 잘된 날', joint_good: '둘이 잘 맞은 날' }, GR = { great: '대성공', success: '성공', fail: '실패', botch: '대실패' };
const tk = (id) => ({ act_showcase: '쇼케이스', act_prerec: '사전 녹화', act_live: '생방송', act_fansign: '팬사인회', act_variety: '예능' })[id] ?? task(id);
const ORDER = ['T01', 'T02', 'T03', 'T20'];
FR.kinds.forEach((k, i) => {
  const tt = F.dm[k.id], ev = 'FOLLOW/' + k.id, beats = [], W = { 업무: '그 업무', 이름: '그 멤버', 상대: '상대 멤버', 일정: '일정' };
  if (F.report[k.id]) beats.push({ id: 'report', kind: '메일', cond: T('PULSE가 열리기 전'), lines: [[F.labels.reportFrom, txt(F.report[k.id].text, W)]] });
  const fx = (rid, m) => [...reward({ key: `fu:${k.id}:0:${rid}`, label: tt.replies[rid].label, kind: 'member', trig: 'slot', topic: 'followup', tone: rid === 'line' ? 'line' : 'warm', line: rid === 'line', eff: FR.replies[k.id][rid] }, [m]), ...eff(FR.replies[k.id][rid], [m]), ...((h) => h.length ? [`결과 까닭에 안 맞는 답이면 ${h.join(' · ')} 변화는 절반`] : [])(Object.entries(FR.replies[k.id][rid]).filter(([e, v]) => typeof v === 'number' && !['r', 'c'].includes(e)).map(([e]) => ({ me: '멘탈', mo: '의욕', st: '체력', g: '경계심', combi: '콤비' })[e] ?? e))];
  for (const m of ORDER) {
    const own = LS.resultWords(m, k.id), t = { vars: { ownVoice: '1' }, room: m }, M = NAME[m];
    beats.push({ id: m, cond: T(`${M.slice(1)}의 톡`), lines: [...(own ? say(M, own.split('|')) : voice(M, tt.open, W, true)), ...(core.followup.$repeatPractice[m]?.[k.id] ? say(M, core.followup.$repeatPractice[m][k.id].split('|')).map((l) => [...l, `${given(m)}에게서 같은 톡을 두 번째 · 네 번째 받을 때(예능 연습 빼고)`]) : []), ...(k.id === 'practice_good' ? LS.$variety[ORDER.indexOf(m)].split('|').map((x) => [M, x, '예능 연습이었을 때']) : [])], ask: Object.entries(tt.replies).map(([rid, x]) => { const a = LS.answerWords(t, k.id, rid); return { id: rid, label: x.label, fx: fx(rid, m), lines: a ? say(M, a.split('|')) : voice(M, x.say, W, true) }; }) });
  }
  const recovery=['public_botch','public_fail','practice_fail','joint_friction'].includes(k.id);
  if(recovery)beats.push({id:'recovery',cond:T('실패 직후 멤버 반응 · 직설은 면담, 표현은 안정, 유희는 재도전 선호'),lines:voice('그 멤버',tt.open,W,true)});
  for (const [task, v] of Object.entries(tt.byTask ?? {})) beats.push({ id: 'task-' + task, cond: all([T(`${tk(task)}에서 있었던 일`), k.tier !== 'must' && task.startsWith('act_') && T('새 게임에서는 첫 주에 이 일이 없어 안 나옴')]), lines: voice('그 멤버', v.open, W, true), ask: Object.entries(tt.replies).map(([rid, x]) => ({ id: rid, label: x.label, fx: fx(rid, '그 멤버'), lines: voice('그 멤버', x.say, W, true) })) });
  for (const [rid, c] of Object.entries(F.cards[k.id] ?? {})) beats.push({ id: 'card-' + rid, kind: '업무', wait: '다음 날 아침', cond: rid === 'none' ? T('톡에 답하지 않음', at(ev)) : T(`“${tt.replies[rid].label}” 고름`, at(ev, rid)), lines: [['', txt(c.reason, W)]] });
  put({ id: ev, area: 'LINK', lane: '공용', sub: '일 결과 뒤 톡', order: i, title: FT[k.id], kind: 'LINK', when: recovery || k.tier === 'must' ? '그 일이 끝난 뒤 이틀 안' : `DAY ${1}~${FR.dm.priorityDays}, 그 일이 끝난 뒤 이틀 안`, day: recovery || k.tier === 'must' ? undefined : [0, FR.dm.priorityDays - 1], who: IDS.slice(), cond: T(`${[...new Set(k.tasks.map(tk))].join(' · ')} 결과가 ${k.grades.map((g) => GR[g]).join(' · ')}`), beats, src: 'game/data/followups.json' });
});
// ── 다시 켰을 때 온 톡 48(첫 팀 게임에서는 link-scenes 글로 바뀜)
const RL = data('return-loop'), PH = { any: '언제든', p1: '1주차', p2: '2~3주차', p3: '4주차부터' };
for (const m of IDS) RL.dm.pools[m].forEach((x, i) => put({ id: 'RETURN/' + x.id, area: 'LINK', lane: '옛 저장의 톡', sub: '게임을 다시 켰을 때', order: ORDER.indexOf(m) * 100 + i, title: cut(x.open.text.split('|')[0], 28), kind: 'LINK', when: `게임을 쉬었다 돌아왔을 때 · ${PH[x.phase]}`, who: [m], old: true, src: 'game/data/return-loop.json', beats: [{ id: 'main', lines: say(NAME[m], x.open.text.split('|')), ask: x.replies.map((r) => ({ id: r.id, label: r.label.text, fx: [vn(`실제 ${R.returnLoop.fastReplyHours}시간 안에 답하면 ${NAME[m]} 호감도 +${R.returnLoop.fastBonusChemi}`, m, 'chemi', R.returnLoop.fastBonusChemi, 'if')], lines: r.say ? say(NAME[m], r.say.text.split('|')) : [] })) }] }));
// ── 도하에게 돌려보낸 글(팬 글 → 「한번 찾아볼게」 → 그 글을 도하 방에 보냄)
{ const ll = src('core/link-life.ts'), blk = ll.slice(ll.indexOf("text:'도하야"), ll.indexOf('door.shared=true')), tt = NAME.T03, rowsD = [];
  if (!blk) throw Error('도하 글 자리를 못 찾음');
  for (const m of blk.matchAll(/\[(room|'manager'),'([^']+)'\]|kind:'note',text:'([^']+)'|text:'([^']+)'/g)) rowsD.push(m[4] ? ['나', txt(m[4])] : m[3] ? ['', txt(m[3])] : [m[1] === 'room' ? tt : '나', txt(m[2])]);
  put({ id: 'LINKLIFE/door-found', area: 'LINK', lane: tt, sub: '생활 이야기', order: 90, title: rowsD[0][1], kind: 'LINK', when: '답한 뒤 이틀 안, 그 글을 도하에게 보낼 때', who: ['T03'], cond: all([T('“한번 찾아볼게” 고름', at('DOOR/message', 'look', 'answer')), T('그 글을 도하 방에 보냄')]), src: 'game/src/core/link-life.ts', beats: [{ id: 'main', lines: rowsD }] }); }
// ── 하루 끝 한마디
const E = data('week-themes').eve, actName = (a) => core.week_blocks.actOf(a)?.name ?? a, EV = { 상대: '상대 멤버', 종목: '그날 맞춘 종목' };
Object.entries(E.lines).forEach(([act, by], i) => {
  // 숙소 · 연습실 앞의 말도 게임에서는 그 멤버의 LINK로 온다(evening.ts evePlace)
  const place = core.evening.evePlace(act), ch = E.choice[act], ev = 'EVE/' + act;
  const again = act === 'duo' ? lmSrc.match(/append\(t,\[([^\]]+)\]\[count%3\]/)[1].match(/'[^']+'/g).map((x) => x.slice(1, -1)) : [], nth = ['네 번째', '두 번째', '세 번째'];
  put({ id: ev, area: place === 'link' ? 'LINK' : '관계', lane: place === 'link' ? '공용' : '저녁 장면', sub: place === 'link' ? '하루 끝의 톡' : `하루 끝 한마디 · ${E.place[place]}`, order: i, title: `${actName(act)}, 끝나고`, kind: place === 'link' ? 'LINK' : '장면', when: '월~금 밤', who: Object.keys(by), cond: T(`그날 한 일이 ${actName(act)}`), src: 'game/data/week-themes.json',
    beats: Object.entries(by).map(([m, x]) => ({ id: m, cond: T(`${jo(given(m), '이/가')} 말을 검`.replace(/건가|승재가|도하가|준희가/, (z) => z === '건가' ? '건이' : z)), lines: [...say(NAME[m], x.ask.map((t) => txt(t, EV))), ...again.map((_, i) => (i + 1) % 3).flatMap((i) => say(NAME[m], again[i].split('|')).map((l) => [...l, `8주차까지, 같은 짝이 같은 연습을 한 밤이 ${nth[i]}일 때`]))], ask: ch?.map((o, j) => ({ id: o.act || 'none', label: o.label, fx: o.act ? [`이번 주 빈 날에 ${actName(o.act)} 넣음`] : undefined, lines: x[o.act] ? say(NAME[m], [txt(x[o.act], EV)]) : [] })) })) });
});

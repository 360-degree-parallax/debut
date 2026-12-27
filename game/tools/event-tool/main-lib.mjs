// 본편 · 결산 갈래가 함께 쓰는 도구: 새 게임 판, 장면 조건 → 글과 선, 대본 → 대목
import { vn, whoId } from './val.mjs';
import after from './after.mjs';
import post from './post.mjs';
import talk from './talk.mjs';
import { data, core } from './load.mjs';
import { NAME, IDS, ID, TASK, WEEK, quote, bag, at, T, N, all, any, leaves } from './names.mjs';

const { game, tutscene, tutorial_b, weekly_prologue: WP, weekly_scripts, event_edits: E, config } = core, { act } = game;
export const R = config.RULES, { have, put: add } = bag();
/** 다른 갈래가 만든 이벤트(답 이름과 제목을 빌려 온다) */
export const OTHER = new Map([...after, ...talk, ...post].map((e) => [e.id, e]));
const eventOf = (id) => have.get(id) ?? OTHER.get(id) ?? (() => { throw Error('없는 이벤트 ' + id); })();
export const LANE = { late: '9~12주', still: '한 컷 이야기', rest: '주말과 퇴근길과 생일', spot: '현장에서 본 장면', old: '옛 저장' };

// ── 날
export const week = (d) => Math.floor(d / 7) + 1, dayAt = (d, time) => [`${week(d)}주 ${WEEK[d % 7]}`, time].filter(Boolean).join(' ');
/** 며칠째 → 맵의 가지 */
export const seat = (d) => (d < 56 ? { lane: `${week(d)}주`, sub: d % 7 > 4 ? '주말' : WEEK[d % 7] } : { lane: LANE.late, sub: `${week(d)}주` });
const SPOT = ['morning', 'start', 'noon', 'end', 'night', 'side'];
/** 이야기 장면이 나오는 날(event-days.json). 차례 = 날 · 시간대 · order(없으면 파일에서 몇 번째인지 × 10) */
export const DAYS = Object.entries(data('event-days').scenes).map(([id, r], i) => ({ id, order: i * 10, ...r })).filter((r) => !r.id.startsWith('e.'))
  .sort((a, b) => a.day - b.day || SPOT.indexOf(a.spot) - SPOT.indexOf(b.spot) || a.order - b.order);

// ── 조건. 글이 없으면 맨 끝에 그 이벤트의 제목과 답으로 채운다
export const seen = (ev, not) => ({ ...(not ? { not } : {}), from: { ev } });
export const ans = (ev, a, not, beat) => ({ ...(not ? { not } : {}), from: at(ev, a, beat) });
export const task = (id, t, a) => T(t, at('TASK/' + id, a));
/** 서로 반대인 말: 조건을 뒤집을 때 글도 바뀐다 */
const OPP = new Map(), opp = (a, b) => { OPP.set(a, b); OPP.set(b, a); };
const PASSED = at('EVAL/debut', null, 'pass'), PAIR = at('WEEKEND/invite', 'yes');
export const PASS = () => T('데뷔 평가 통과', PASSED), FAIL = () => T('데뷔 평가 미달', at('EVAL/debut', null, 'fail'));
export const DEBUT = () => T('데뷔함', PASSED), BEFORE = () => N('데뷔 전', PASSED), FOUR = () => T('첫 팀 네 명이 다 있음');
export const SAT = () => T('이번 토요일 오전에 개인 약속이 있음', PAIR), NOSAT = () => N('이번 토요일 오전에 개인 약속이 없음', PAIR);
opp(SAT().t, NOSAT().t); opp(PASS().t, FAIL().t);
export const negate = (c) => {
  if (c.all || c.any) return (c.all ? any : all)((c.all ?? c.any).map(negate));
  if (c.t && !OPP.has(c.t)) throw Error('반대말 없음 ' + c.t);
  const { not, t, ...rest } = c;
  return { ...(t ? { t: OPP.get(t) } : {}), ...rest, ...(not ? {} : { not: true }) };
};
function atomText(c) {
  if (c.t) return c.t;
  const { ev, ans: a, beat } = c.from, e = eventOf(ev), name = `「${e.title}」`;
  if (a == null) return `${name} ${c.not ? '안 봄' : '봄'}`;
  const o = e.beats.filter((b) => !beat || b.id === beat).flatMap((b) => b.ask ?? []).find((x) => x.id === a), who = /^T\d\d/.test(beat) ? `(${beat.split('|').map((x) => NAME[x]).join(' · ')})` : '';
  if (!o) throw Error(`없는 답 ${ev} ${a}`);
  return `${name}${who}에서 ${quote(o.label)} ${c.not ? '안 고름' : '고름'}`;
}
/** 조건을 글 한 줄로(줄에만 붙는 조건) */
const say = (c) => c.all?.map(say).join(' 그리고 ') ?? c.any?.map(say).join(' 또는 ') ?? atomText(c);

// ── 새 게임 판 하나(1주 월요일)
const ME = '나마루', TEAM = '별무리들';
function monday() {
  const s = game.newStoryGame(12345);
  act.tut.nameManager(s, ME); act.tut.gender(s, 'm'); act.tut.choose(s, 'd1.pro-b', 'nerve'); act.tut.finishPrologue(s);
  tutorial_b.beginTutorialB(s, config.TEST_FIXTURE); act.t4.next(s);
  for (const id of ['d1.door', 'd1.call', 'd1.call-b', 'd1.meet']) act.tut.done(s, id);
  act.t4.nameGroup(s, TEAM);
  for (const id of ['d1.name', 'd1.named']) act.tut.done(s, id);
  return game.enterMain(s);
}
export const base = monday();
export function board(day, more = {}) {
  const s = structuredClone(base);
  Object.assign(s.opening.t4.flags, { [WP.WEEK1_FLAG]: '1', [WP.WEEK4_FLAG]: '1', [WP.WEEK8_FLAG]: '1', 's:w1.wrong': '1' }, more.flags);
  s.day = day; s.phase = more.phase ?? 'night';
  s.firstWeek08.practiceAnswer = 'yes';
  more.set?.(s);
  return s;
}

// ── 장면 조건(tutscene.ts atom)
const scenes = [...tutscene.TS.scenes, ...data('rival-week8'), weekly_scripts.scriptScene('w04.open')], setters = {}; // 스위치 → 그 스위치를 켜는 답 · 장면
const setBy = (set, c) => Object.entries(set ?? {}).forEach(([k, v]) => (setters[k] ??= []).push({ v, c }));
for (const s of scenes) {
  setBy(s.set, seen('TUT/' + s.id));
  for (const o of s.choice?.options ?? []) setBy({ ...o.set, [`c:${s.id}.${s.choice.id}`]: o.id }, ans('TUT/' + s.id, o.id));
}
/** 새 게임에서는 나올 수 없는 장면(옛 저장 전용) */
export const OLD = new Set(['d1.rehearsal', 'd2.practice', 'd3.shoot', 'd3.reshoot', 'd7.call', 'd7.link', 'd7.face', 'd7.miss', 'd3.time-b', 'd4.junhee-a2', 'd4.junhee-b', 'd4.junhee-e'].map((x) => 'TUT/' + x));
export const TIME = (not) => ans('TUT/d2.junhee', 'time', not), FRONT = (not) => ans('TUT/d2.junhee', 'front', not);
const KEPT = (not) => [all(TIME(), seen('TUT/d3.time-a', not)), all(FRONT(), seen('TUT/d3.front', not))];
const MEET = at('TASK/ext_meeting'), PLAN = R.opening.fixed4Script.plannerKnowsPercent;
export const FACT = { // 다른 이벤트에서 오지 않는 사실: [참, 거짓, 선]
  j0ok: ['첫날 연습 결과 좋음', '첫날 연습 결과 나쁨'], j1ok: ['둘째 날 연습 결과 좋음', '둘째 날 연습 결과 나쁨'], j0: ['첫날 연습을 함', '첫날 연습을 안 함'], j1: ['둘째 날 연습을 함', '둘째 날 연습을 안 함'], jd: ['오늘 연습 결과가 나옴', '오늘 연습 결과가 없음'],
  'official:any': ['전날까지 공식 글을 올림', '전날까지 공식 글을 안 올림'], 'official:due': ['공식 글 올릴 시각이 됨', '공식 글 올릴 시각 전'],
  'react:tired': ['공식 글에 멤버가 지쳐 보인다는 걱정 댓글이 달림'], 'react:honest': ['공식 글에 응원 댓글이 달림'], 'react:good': ['공식 글 반응이 좋음'],
  'fan:team': ['팀 이야기를 쓴 팬 글이 있음', '팀 이야기를 쓴 팬 글이 없음'], 'met:done': ['지역 행사 담당자와 섭외 미팅을 함', '섭외 미팅을 안 함', MEET],
  plannerKnows: [`담당자가 도하의 옛 작품을 앎(판마다 ${PLAN}%)`, `담당자가 도하의 옛 작품을 모름(판마다 ${100 - PLAN}%)`],
  shootok: ['끝 동작까지 찍힘', '끝 동작이 잘림'], roomok: ['연습실을 쓸 수 있음', '연습실을 쓸 수 없음'], canask: ['오늘 그 멤버에게 먼저 연락할 수 있음', '오늘 그 멤버에게 먼저 연락할 수 없음'],
  callfree: ['지금 전화할 수 있음', '지금 전화할 수 없음'], 'miss:t20': ['준희 전화를 놓침', '준희 전화를 놓치지 않음'], 'miss:open': ['놓친 준희 전화에 아직 답 안 함'], 'closed:t20': ['준희 방이 닫힘', '준희 방이 열려 있음'],
  'cmp:up': ['첫 연습보다 최근 연습 결과가 좋아짐'], 'cmp:same': ['첫 연습과 최근 연습 결과가 같음'], 'cmp:down': ['첫 연습보다 최근 연습 결과가 나빠짐'], 'cmp:one': ['연습 기록이 한 번뿐임'], 'cmp:none': ['연습 기록이 없음'],
  'clue:junhee.worry': ['준희 단서를 수첩에 다 모음'], extra: ['연습실 추가 시간을 얻음', '연습실 추가 시간을 못 얻음'],
};
for (const [a, b] of Object.values(FACT)) if (b) opp(a, b);
const SIDE = (w) => any(['lesson_ext', 'train_team4', 'train_joint'].map((id) => task(id, `${w}주 월~목에 준희가 「${TASK[id]}」에 나감`)));
/** 'yes' = 새 게임에서 늘 참, 'no' = 늘 거짓 */
function tutAtom(a, old) {
  const not = a[0] === '!', k = not ? a.slice(1) : a, flip = (c) => (not ? negate(c) : c), is = not ? N : T;
  if (k.startsWith('seen:')) return flip(seen('TUT/' + k.slice(5)));
  if (k.startsWith('tired:')) return is(`${NAME[k.slice(6)]} ${not ? '안 지침' : '지침'}`);
  if (k.startsWith('f:')) {
    const [name, v] = k.slice(2).split('=');
    if (name === 'side.train') return SIDE(5);
    if (name === 'side.bill') return SIDE(6);
    if (name === 'd5.sched') return flip(ans('STORY/first-post', 'evening'));
    if (name === 'd5.photo') return is(`공식 글 사진이 ${NAME[v]}${not ? (v === 'T02' ? '이 아님' : '가 아님') : ''}`);
    if (name === 'd5.tired.who') return T(`걱정 댓글이 달린 멤버가 ${NAME[v]}`);
    const list = (setters[name] ?? []).filter((x) => (v === undefined || x.v === v) && (old || !OLD.has(x.c.from.ev)));
    if (list.length) return flip(any(list.map((x) => x.c)));
    if (old) throw Error('켜는 곳을 모르는 스위치 ' + a);
    return not ? 'yes' : 'no';
  }
  if (k === 'roomok' && !old) return not ? 'no' : 'yes';
  if (k === 'ans:read' && !old) return not ? 'yes' : 'no';
  switch (k) {
    case 'ans:read': return is('준희 톡을 읽고 답 안 함(옛 저장)');
    case 'tk:train_solo:T20@2': return is(`2주 화에 준희가 개인 연습을 ${not ? '안 함' : '함'}`, at('TASK/train_solo'));
    case 'shoot4': if (!not) return any(task('train_team4', '네 명이 합동 연습을 함'), task('field_shoot', '그룹 촬영을 함')); break;
    case 'ans:time': return flip(TIME());
    case 'ans:front': return flip(FRONT());
    case 'done': return flip(any(seen('TUT/d3.time-a'), seen('TUT/d3.front')));
    case 'ansA': return flip(KEPT()[0]);
    case 'ansB': return flip(KEPT()[1]);
    case 'pend': case 'ansC': return flip(any(KEPT(true)));
    case 'ansD': return flip(all(TIME(true), FRONT(true)));
    case 'official:posted': return flip(any(ans('STORY/first-post', 'posted'), ans('STORY/first-post', 'evening')));
    case 'dohaask': return flip(seen('TUT/d4.first-T03', true));
  }
  const f = FACT[k];
  if (!f || (not && !f[1])) throw Error('모르는 조건 ' + a);
  return is(f[+not], f[2]);
}
/** '&'로 묶은 조건 → 조건 나무. 새 게임에서 늘 참이면 undefined, 늘 거짓이면 null */
export function tutCond(expr, old = false) {
  const list = expr?.split('&').map((a) => tutAtom(a, old)) ?? [];
  return list.includes('no') ? null : all(list.filter((x) => x !== 'yes'));
}

// ── 글
const PEOPLE = { ...tutscene.TS.roles, ...NAME, manager: '나', ceo: '대표', 'ceo-text': '대표', group: '단톡', '': '' };
export const line = (who, text, only, where) => [who, text, ...(only || where !== undefined ? [only ?? ''] : []), ...(where === undefined ? [] : [where])];
export const who = (v) => PEOPLE[v ?? ''] ?? v;
/** 게임 안의 줄 { who, name, text } */
export const said = (l) => line(l.who === 'manager' ? '나' : l.name ?? who(l.who), l.text), note = (t) => line('', t);
/** '이름:글' · '이름　글' */
export const rows = (list) => list.filter(Boolean).map((r) => { const m = /^(나|대표|표승재|진태건|남도하|안준희|친구|직원|사진가|실장)[:　]([\s\S]*)$/.exec(r); return m ? line(m[1], m[2]) : note(r); });
/** 스레드의 말풍선 */
export const chat = (t) => t.lines.map((l) => line(l.from === 'system' ? '' : who(l.from), l.kind === 'photo' ? `[사진] ${l.text}` : l.text));

// ── 대본(sceneScript) → 대목
const lineKey = (l) => JSON.stringify([l.who, l.name, l.text, l.when, l.rec]);
/** 판이 다르면 글이 달라지는 장면: 판마다 뽑은 줄을 하나로 합치고 어느 판의 줄인지 적는다(가장 긴 공통 줄) */
function merge(lists) {
  let out = lists[0].map((l) => ({ l, by: new Set([0]) }));
  for (let v = 1; v < lists.length; v++) {
    const a = out, b = lists[v], n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Int32Array(m + 1)), same = (i, j) => lineKey(a[i].l) === lineKey(b[j]);
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = same(i, j) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    out = [];
    for (let i = 0, j = 0; i < n || j < m;) {
      if (i < n && j < m && same(i, j)) { a[i].by.add(v); out.push(a[i]); i++; j++; }
      else if (i < n && (j >= m || L[i + 1][j] >= L[i][j + 1])) out.push(a[i++]);
      else out.push({ l: b[j++], by: new Set([v]) });
    }
  }
  return out;
}
const REC = data('tutorial').record, record = (l) => (l.rec === 'day0' ? [['', REC.day0.ok, 'j0ok'], ['', REC.day0.bad, '!j0ok']] : [['', REC.day1.order, 'j1ok'], ['안준희', REC.day1.bad, '!j1ok']]);
/** 줄 → { 줄, 조건 } */
const rowsOf = (merged, conds, old) => merged.flatMap(({ l, by }) => {
  const own = tutCond(l.when, old);
  if (own === null) return [];
  if (l.rec) return record(l).map(([w, t, c]) => ({ l: line(w, t), c: tutAtom(c, old) }));
  return l.text ? [{ l: line(said(l)[0], l.text, undefined, E.lineText(l)), c: all(by.size === conds.length ? undefined : any([...by].map((v) => conds[v])), own) }] : [];
});
const only = ([w, t, , where], c) => line(w, t, c, where), key = (c) => JSON.stringify(c ?? '');
/** 장면 답의 보상 칸(게임의 choiceRow와 같은 규칙 · 같은 글) */
const AXIS = [['c', 'chemi', '호감도'], ['r', 'rapport', '신뢰도'], ['g', 'guard', '경계심']], signed = (n) => (n < 0 ? '−' + -n : '+' + n);
function fxOf(sc, o) {
  if (!sc.choice?.to || (!o.rel && !o.skill && !o.noExp)) return [];
  const meta = core.talk.rewardOf({ key: `tut:${sc.id}:${o.id}`, label: o.label, kind: 'member', topic: 'tutorial', inline: { skill: o.skill, rel: o.rel, free: o.free, noExp: o.noExp } }, R);
  const to = who(sc.choice.to), xp = R.talk.expPerTalk;
  return [...AXIS.flatMap(([k, stat, name]) => (meta.rel[k] ? [vn(`${to} ${name} ${signed(meta.rel[k])}`, whoId(to), stat, meta.rel[k])] : [])),
    ...(meta.noExp ? [] : [vn(`나 ${core.talk.skillName(meta.skill)} 경험 ${signed(xp)}`, '', meta.skill, xp, undefined, { once: true })])];
}
/** 장면 대본 여러 판 → 대목. 다른 이벤트에 걸린 조건은 대목으로 나누고, 그 밖의 조건은 줄에 적는다 */
export function beatsOf(self, versions, old = false) {
  // 물음이 없는 판의 끝부분이 물음 뒤의 줄과 같으면 한자리에 놓는다(같은 줄이 두 번 나오면 고칠 때 차례가 어긋난다)
  const end = versions.find((v) => v.sc.choice)?.sc.after ?? [];
  versions = versions.map((v) => {
    let n = 0; const { lines, choice, after } = v.sc;
    if (!choice && !after?.length) while (n < end.length && n < lines.length && lineKey(lines.at(-1 - n)) === lineKey(end.at(-1 - n))) n++;
    return n ? { ...v, sc: { ...v.sc, lines: lines.slice(0, -n), after: lines.slice(-n) } } : v;
  });
  const conds = versions.map((v) => v.cond), of = (pick) => rowsOf(merge(versions.map((v) => pick(v.sc) ?? [])), conds, old), beats = [];
  const next = (c) => { const b = { id: beats.length ? String(beats.length + 1) : 'main', ...(c ? { cond: c } : {}), lines: [] }; beats.push(b); return b; };
  let cur = null, tail = false;
  const push = ({ l, c }) => {
    let out = false; leaves(c, (a) => { if (a.from && a.from.ev !== self) out = true; });
    if (!cur || key(cur.cond) !== key(out ? c : undefined)) { cur = next(out ? c : undefined); tail = false; }
    (tail ? (cur.after ??= []) : cur.lines).push(!out && c ? only(l, c) : l);
  };
  of((s) => s.lines).forEach(push);
  const has = versions.filter((v) => v.sc.choice);
  if (has.length) {
    const mine = has.map((v) => v.cond), c = has.length < versions.length ? any(mine) : undefined;
    cur = c ? beats.findLast((b) => key(b.cond) === key(c)) ?? next(c) : cur && !cur.cond ? cur : next();
    cur.ask = has[0].sc.choice.options.flatMap((o) => {
      const own = tutCond(o.when, old); if (own === null) return [];
      const opts = has.map((v) => v.sc.choice.options.find((x) => x.id === o.id)); if (opts.some((x) => x.label !== o.label)) throw Error('판마다 답 이름이 다름 ' + self);
      const fx = fxOf(has[0].sc, o), lines = rowsOf(merge(opts.map((x) => x.lines ?? [])), mine, old).map(({ l, c }) => (c ? only(l, c) : l));
      return [{ id: o.id, label: o.label, at: E.optionText(o), fx, lines, cond: own }];
    });
    tail = true;
  }
  of((s) => s.after).forEach(push);
  if (!beats.length) next();
  return beats;
}
export const script = (id, day, more) => tutscene.sceneScript(board(day, more), tutscene.tutScene(id));
/** LINK로 나가는 본편 장면: 말풍선에 대본의 줄을 붙인다(고칠 자리) */
export function scripted(sc, lines) {
  const have = new Set([...sc.lines, ...(sc.choice?.options ?? []).flatMap((o) => o.lines ?? [])].map(E.lineText));
  return lines.map(([w, t, only]) => { const row = (w && w + '　') + t; return line(w, t, only, have.has(row) ? row : undefined); });
}

// ── 모으기
/** 사람이 아닌 화자(영상 · 간판 · 팬 별명 · 보고서 항목) */
const THING = new Set('나|알림|네 사람|단톡|모두|영상|팬|모과|먀|유자|산들바람|ㅇㅇ|진미|공식 계정|벽에 붙은 종이|간판|기사|소식|그 멤버|???|세 사람|영상 속 준희|영상 속 승재|승인|반려|알 수 없는 번호|돈|연습|멤버|사건|활동|목표|성장'.split('|'));
const linesOf = (b) => [...b.lines, ...(b.after ?? []), ...(b.ask ?? []).flatMap((o) => o.lines ?? [])];
/** 나오는 사람은 글에서 찾아 더한다. beats 대신 lines(와 ask · after)만 주면 한 대목 */
export function put({ lines, ask, after: tail, ...e }) {
  e.beats ??= [{ id: 'main', lines, ask, after: tail }];
  const got = new Set(e.beats.flatMap(linesOf).map(([w]) => w).filter((w) => w && !THING.has(w)).map((w) => ID[w] ?? w));
  return add({ area: '본편', ...e, kind: e.kind ?? '장면', who: [...new Set([...(e.who ?? []), ...IDS.filter((x) => got.has(x)), ...got])] });
}
/** 다 모은 뒤: 빈 조건 글을 채우고, 줄에 붙은 조건을 글로, 시험용 이름을 자리표시로 */
export function finish() {
  const list = [...have.values()], fillIn = (x) => leaves(x.cond, (c) => { c.t = atomText(c); }), mark = (t) => t.replaceAll(TEAM, '{그룹}').replaceAll(ME, '{이름}');
  for (const e of list) for (const x of [e, ...e.beats, ...e.beats.flatMap((b) => b.ask ?? [])]) fillIn(x);
  for (const e of list) for (const b of e.beats) for (const l of linesOf(b)) l.forEach((x, i) => { if (x && typeof x !== 'number') l[i] = mark(typeof x === 'string' ? x : say(x)); });
  return list;
}

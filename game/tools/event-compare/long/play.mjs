// 사람이 누르듯 게임을 진행한다. 화면(ui/*.tsx)이 부르는 함수만 부르고, 한 번에 일 하나씩 처리한다.
// 고르는 쪽의 상태(d)는 저장과 함께 떼어 둘 수 있게 JSON으로만 들고 있다.
import { createHash } from 'node:crypto';

export const STYLES = ['first', 'last', 'rand', 'lazy'];

const stable = (v) => Array.isArray(v) ? '[' + v.map(stable).join(',') + ']'
  : v && typeof v === 'object' ? '{' + Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}'
  : JSON.stringify(v) ?? 'null';
export const hash = (v) => createHash('sha1').update(stable(v)).digest('hex').slice(0, 10);

/** 저장을 칸마다(객체는 한 칸 더 들어가서) 해시 */
export function cells(M, s) {
  const o = JSON.parse(M.SAVE.serialize(s)), out = {};
  for (const [k, v] of Object.entries(o)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && k !== 'story' && Object.keys(v).length)
      for (const [k2, v2] of Object.entries(v)) out[`${k}.${k2}`] = hash(v2);
    else out[k] = hash(v);
  }
  return out;
}

export function newGame(M, seed, style) {
  const { act, F, enterMain, newStoryGame } = M.G;
  const d = { seed, style, rng: (seed * 2654435761 ^ STYLES.indexOf(style) * 40503) >>> 0, tried: {}, n: {} };
  const s = newStoryGame(seed);
  act.tut.nameManager(s, '한결');
  act.tut.gender(s, pick(d, ['m', 'f']));
  act.tut.choose(s, 'd1.pro-b', pick(d, ['nerve', 'head']));
  act.tut.finishPrologue(s);
  M.B.beginTutorialB(s, F);
  act.t4.next(s);
  for (const id of ['d1.door', 'd1.call', 'd1.call-b', 'd1.meet']) act.tut.done(s, id);
  act.t4.nameGroup(s, '여름');
  act.tut.done(s, 'd1.name');
  act.tut.done(s, 'd1.named');
  return { s: enterMain(s), d };
}

function next(d) {
  let t = (d.rng = (d.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
/** 고르는 방식: first 늘 첫째 · last 늘 마지막 · rand/lazy 고정 난수 */
function pick(d, list) {
  if (!list.length) return undefined;
  if (d.style === 'first') return list[0];
  if (d.style === 'last') return list[list.length - 1];
  return list[Math.floor(next(d) * list.length)];
}
const chance = (d, p) => next(d) < p;
/** 한 번만 해 보는 일(실패하면 되풀이하지 않게) */
const once = (d, key) => (d.tried[key] ? false : (d.tried[key] = 1, true));
const count = (d, k) => { d.n[k] = (d.n[k] ?? 0) + 1; };

/** 화면에 보이는 글. 새 칸(gauges 등)은 빼고 사람이 읽는 것만 */
const seenText = (v) => hash([v.id, v.chapter, v.time, v.art,
  [...(v.lines ?? []), ...(v.after ?? [])].map((l) => [l.who, l.name, l.text]),
  v.choice?.options.map((o) => [o.id, o.label, (o.lines ?? []).map((l) => [l.who, l.text])])]);

function readScene(M, s, d, v, log, get) {
  const { act, R } = M.G;
  // 이벤트맵 장면은 화면처럼 먼저 열고 같은 슬롯에서 선택지와 결과를 다시 읽는다.
  const event = v.id.startsWith('e.');
  const current = () => {
    const view = get();
    if (!view || view.id !== v.id || view.fresh) throw Error('장면을 다시 읽지 못함: ' + v.id);
    return view;
  };
  if (v.fresh) {
    act.tut.start(s, v.id);
    v = current();
  }
  let opt = '';
  if (v.choice && !v.choice.picked) {
    // 고를 수 없는 답이 있어 되는 것이 나올 때까지 돌아가며 누른다
    const opts = v.choice.options, at = opts.indexOf(pick(d, opts));
    for (let i = 0; i < opts.length; i++) {
      const o = opts[(at + i) % opts.length];
      if (act.tut.choose(s, v.id, o.id)) { opt = o.id; break; }
    }
  }
  // 이어지는 답도 끝까지 고른다
  const more = () => { const c = event && current().choice; return c && !c.picked ? c.options : []; };
  for (let i = 0, l; i < 9 && (l = more()).length; i++) { const at = l.indexOf(pick(d, l)); if (![...l.slice(at), ...l.slice(0, at)].some((o) => act.tut.choose(s, v.id, o.id))) break; }
  const now = event ? current() : M.T.tutView(s, R, M.T.tutScene(v.id));
  const ok = act.tut.done(s, v.id);
  count(d, 'scene');
  log(`scene ${v.id} ${opt} ${ok} ${seenText(v)} ${opt ? seenText(now) : ''}`);
}

function scene(M, s, d, log) {
  const { R } = M.G;
  const views = [];
  if (s.phase === 'night') for (const spot of ['start', 'noon', 'end']) views.push(() => M.T.beatView(s, R, spot));
  if (M.OPEN.openWeekReport(s)) views.push(() => M.T.tutPick(s, R, 'report'));
  views.push(() => M.T.tutPick(s, R, s.phase === 'night' ? 'night' : 'morning'));
  if (s.day === 0 && s.studio?.jobs?.[0]?.task === 'train_team4') views.push(() => M.T.tutGet(s, R, 'd1.rehearsal'));
  if (s.day === 1) views.push(() => M.T.tutGet(s, R, 'b.mirror'));
  if (s.day === 2) views.push(() => M.T.tutGet(s, R, 'b.ticket'));
  if (M.ROOM.roomDay(s, R)) { const w = s.firstWeek08?.weekend; views.push(() => M.T.tutPick(s, R, w?.day === s.day && w.pm ? 'night' : 'morning')); }
  for (const get of views) {
    const v = get();
    if (v && once(d, `scene:${s.day}:${s.phase}:${v.id}`)) { readScene(M, s, d, v, log, get); return true; }
  }
  return false;
}

function call(M, s, d, log) {
  const { act, R } = M.G, c = s.chat?.call;
  if (!c) return false;
  if (M.CHAT.ringing(s) && once(d, `ring:${c.id}:${s.day}:${s.minute}`)) {
    const how = d.style === 'lazy' ? pick(d, ['decline', 'later', 'answer']) : d.style === 'last' ? 'answer' : pick(d, ['answer', 'answer', 'answer', 'decline']);
    const r = how === 'later' ? act.chat.later(s) : act.chat[how](s);
    count(d, 'call'); log(`call ${c.script} ${how} ${!!r}`);
    return true;
  }
  if (M.CHAT.liveCall(s)) {
    const opts = M.CHAT.callOptions(s, R), o = pick(d, opts);
    if (o && once(d, `live:${c.id}:${s.day}:${s.minute}:${c.turn ?? ''}:${hash(c)}`)) {
      const r = act.chat.callChoose(s, o.id);
      log(`callChoose ${c.script} ${o.id} ${!!r}`);
      return true;
    }
    if (once(d, `end:${c.id}:${s.day}:${s.minute}`)) { const r = act.chat.decline(s); log(`callEnd ${!!r}`); return true; }
  }
  return false;
}

function incident(M, s, d, log) {
  const { act, R } = M.G;
  const i = s.incidents.find((x) => x.status === 'open' && !d.tried[`inc:${x.uid}`]
    && (x.blocking || s.phase === 'running' || d.style !== 'lazy' || chance(d, 0.3)));
  if (!i) return false;
  d.tried[`inc:${i.uid}`] = 1;
  const opts = (M.INC.incidentDef(i.id)?.options ?? []).filter((o) => M.INC.optionOpen(s, o, R));
  const at = opts.indexOf(pick(d, opts));
  for (let k = 0; k < opts.length; k++) {
    const o = opts[(at + k) % opts.length];
    if (act.choose(s, i.uid, o.id)) { count(d, 'incident'); log(`incident ${i.id} ${o.id}`); return true; }
  }
  log(`incident ${i.id} 못 고름`);
  return true;
}

function reply(M, s, d, log) {
  const { act } = M.G;
  for (const t of s.chat?.threads ?? []) {
    if (t.status !== 'wait' || !M.CHAT.arrived(s, t)) continue;
    // 이야기 LINK는 평일 밤에 답해야 하루를 마친다
    const must = s.phase === 'night' && s.day % 7 < 5 && t.tpl.startsWith('lk:') && t.kind !== 'call';
    const key = `reply:${t.id}:${t.turn ?? 0}:${t.lines.length}${must ? ':must' : ''}`;
    if (!once(d, key)) continue;
    const opts = M.CHAT.threadOptions(s, t);
    if (!opts.length || d.style === 'lazy' && !must && chance(d, 0.6)) continue;
    act.chat.read(s, t.room);
    const o = pick(d, opts), r = act.chat.reply(s, t.id, o.id);
    count(d, 'reply'); log(`reply ${t.tpl} ${o.id} ${!!r} ${hash(t.lines.map((l) => [l.from, l.text]))}`);
    return true;
  }
  if (M.CH.taegunOptions(s, M.G.R).length && once(d, 'taegun')) {
    const o = pick(d, M.CH.taegunOptions(s, M.G.R));
    log(`taegun ${o.id} ${M.CH.answerTaegun(s, M.G.R, o.id)}`);
    return true;
  }
  return false;
}

function pulse(M, s, d, log) {
  const { act, R } = M.G;
  for (const t of s.feed?.tasks ?? []) {
    if (t.status !== 'open' || !once(d, `feed:${t.uid}`)) continue;
    if (d.style === 'lazy' && chance(d, 0.6)) continue;
    const c = t.kind === 'draft' ? pick(d, ['ok', 'fix', 'block']) : pick(d, ['ignore', 'notice', 'legal']);
    const err = t.kind === 'draft' ? act.feed.review(s, t.uid, c) : act.feed.troll(s, t.uid, c, chance(d, 0.5));
    count(d, 'pulse'); log(`pulse ${t.kind} ${c} ${err}`);
    return true;
  }
  if (s.phase !== 'running' && once(d, `post:${s.day}`) && d.style !== 'lazy' && M.FEED.officialLeft(s, R) && (s.day === 32 || chance(d, 0.3))) {
    const m = s.day === 32 ? 'intro08' : pick(d, M.FEED.moments(s, R)).key;
    const err = act.feed.post(s, m, pick(d, ['bright', 'plain', 'update']), pick(d, ['morning', 'evening', 'night']));
    act.feed.seen(s); count(d, 'post'); log(`post ${m} ${err}`);
    return true;
  }
  return false;
}

/** 저녁에 할 수 있는 운영 단추 · LINK 먼저 보내기 */
function evening(M, s, d, log) {
  const { act, R } = M.G;
  if (s.phase !== 'night' || !once(d, `eve:${s.day}`) || d.style === 'lazy' || !s.members.length) return false;
  // 녹음 · 안무에서 채택한 버전. 난수 차례를 바꾸지 않게 날짜로 고른다
  const take = M.TAKE?.takeView(s, R);
  if (take && !take.picked) { const c = take.choices[s.day % take.choices.length]; M.TAKE.pickTake(s, R, c.id); M.TAKE.endTake(s); count(d, 'take'); log(`take ${take.kind} ${take.key} ${c.id}`); }
  // 저절로 생기는 저녁 만남
  if (M.DROP?.startDrop(s, R)) { const v = M.DROP.dropScene(s); if (v.choices?.length) M.DROP.answerDrop(s, R, pick(d, v.choices).id); M.DROP.endDrop(s); count(d, 'drop'); log(`drop ${v.id} ${v.place}`); }
  const m = pick(d, s.members);
  if (s.day > 7 && chance(d, 0.3) && M.CHAT.linkOpen(s, R)) {
    const kind = pick(d, ['hi', 'praise', 'worry', 'work']);
    const t = act.chat.first(s, m.id, kind);
    log(`first ${m.id} ${kind} ${!!t}`);
  }
  if (s.day > 7 && chance(d, 0.4)) {
    const a = pick(d, M.BOOK.views(s, m.id, R).flatMap((v) => v.actions));
    if (a) { M.BOOK.chooseLife(s, m.id, a.id, R); count(d, 'life'); log(`life ${m.id} ${a.id}`); }
  }
  return false;
}

function roleDraft(M, s, d) {
  const ids = s.members.map((m) => m.id), leader = pick(d, ids), center = pick(d, ids);
  const main = pick(d, ids);
  const parts = Object.fromEntries(['vocal', 'dance', 'rap'].map((ax, i) => [ax, Object.fromEntries(ids.map((id, j) => [id, id === ids[(ids.indexOf(main) + i) % ids.length] ? '메인' : '서브']))]));
  return { leader, center, parts };
}

/** 아침 · 밤에 뜨는 창들 */
function modal(M, s, d, log) {
  const { act, R } = M.G;
  const hit = (name, key, f) => { if (!once(d, `${name}:${key}`)) return false; const r = f(); count(d, name); log(`${name} ${key} ${typeof r === 'object' ? '' : r ?? ''}`); return true; };
  if (M.OPEN.openReport?.(s)) return false;
  const report = M.NOTE.openReport(s);
  if (report) return hit('ledger', `${report.month}:${s.day}`, () => act.closeNotebook(s));
  const ev = M.OPEN.openEval(s);
  if (ev) return hit('eval', `${ev.day}:${ev.step ?? ''}`, () => { if (ev.month) { act.evalStart(s); act.evalSkip(s); } act.closeEval(s); });
  if (M.SIGN.mockOpen(s, R)) return hit('mock', s.day, () => act.closeMock(s));
  const week = M.OPEN.openWeekReport(s);
  if (week) return hit('weekReport', week.day, () => act.closeWeekReport(s));
  if (s.ops?.offer) return hit('offer', `${s.day}:${s.ops.offer.kind}`, () => {
    const o = s.ops.offer, yes = pick(d, [true, false]);
    if (o.kind === 'tier') return M.CO.answerTier(s, R, yes);
    if (o.kind === 'restructure') return M.CO.chooseCut(s, R, pick(d, M.CO.cutOptions(R)).id);
    const f = M.CO.financeOptions(s, R);
    return yes && f.length ? M.CO.takeFinance(s, R, pick(d, f).id) : M.CO.declineOffer(s, R);
  });
  if (M.TEAM.roleMeetingOpen(s)) return hit('roles', s.day, () => act.team.roles(s, roleDraft(M, s, d)));
  if (M.SONG.songMeetingOpen(s)) {
    const v = M.SONG.songView(s, R);
    return hit('song', `${s.day}:${v.stage}`, () => v.stage === 'demo' ? act.song.demo(s, pick(d, v.cands).id)
      : v.stage === 'arrange' ? act.song.arrange(s, pick(d, v.locked ? ['original'] : ['original', 'revised']))
      : v.stage === 'parts' ? act.song.parts(s, v.recommend)
      : v.stage === 'take' ? act.song.take(s, pick(d, v.take?.canRetake ? ['keep', 'retake'] : ['keep']))
      : v.stage === 'summary' ? act.song.summary(s)
      : v.stage === 'review' ? act.song.keep(s, pick(d, v.review.keep).id) : `모름 ${v.stage}`);
  }
  const mt = M.CONCEPT.conceptMeetingOpen(s);
  if (mt) return hit('concept', `${s.day}:${mt.step}`, () => {
    const v = M.CONCEPT.conceptMeetingView(s);
    if (v.step === 'center') return act.team.center(s, pick(d, v.members).id, null);
    if (v.step === 'budget') return act.team.budget(s, pick(d, ['lean', 'basic', 'big']));
    if (v.step === 'concept') {
      const how = pick(d, ['ceo', 'members', 'push']);
      const e = act.team.concept(s, how, how === 'push' ? pick(d, v.cards).id : null);
      return e ? act.team.concept(s, 'ceo', null) : e;
    }
    if (v.step === 'title') return act.team.title(s, pick(d, v.titles).id);
    return act.team.close(s);
  });
  const life = M.LIFE.pendingLife(s);
  if (life) return hit('lifeScene', `${s.day}:${hash(life)}:${s.life?.exit?.step ?? ''}:${s.seen?.night?.pick ?? ''}:${s.bondScenes?.pending?.pick ?? ''}`, () => {
    if (life.kind === 'exit') {
      const x = s.life.exit;
      if (x.step === 'talk') return act.life.talk(s, pick(d, ['rest', 'promise', 'role', 'endure', 'dream']));
      if (x.step === 'money') { const how = pick(d, ['share', 'let', 'rest', 'solo']); return act.life.money(s, how) && act.life.money(s, 'let'); }
      return act.life.closeExit(s);
    }
    if (life.kind === 'seen') { act.life.seenPick(s, pick(d, [0, 1])); return act.life.seenClose(s); }
    if (life.kind === 'bond') {
      const c = pick(d, M.BOND.bondView(s)?.choices ?? []);
      if (c) act.life.bondPick(s, c.id);
      return act.life.bondClose(s);
    }
    if (life.kind === 'sportsInvite') return act.life.sports(s, life.e.key, chance(d, 0.7) ? s.members.slice(0, 2).map((m) => m.id) : []);
    if (life.kind === 'maskedOffer') return act.life.masked(s, life.s.id, chance(d, 0.7) ? [pick(d, s.members).id] : []);
    if (life.kind === 'maskedLeak') return act.life.leak(s, life.s.id, pick(d, ['hush', 'ignore', 'tease']));
    return act.life.seen(s, life);
  });
  const a = M.ACT.pendingActivity(s);
  if (a) return hit('activity', `${s.day}:${a.kind}:${hash(a)}`, () => {
    if (a.kind === 'show') return; // 음악방송 화면은 그날 일정이 돌며 넘어간다
    M.ACT.markSeen(s, a.kind);
  });
  const rel = M.ACTS.releaseScene(s);
  if (rel) return hit('release', rel.key, () => M.ACTS.seeRelease(s, rel.key));
  const fan = M.ACTS.fansignScene(s);
  if (fan) return hit('fansign', s.day, () => {
    if (chance(d, 0.5)) M.ACTS.setFansignApproach(s, pick(d, ['face', 'video']));
    for (let i = 0; i < 3; i++) M.ACTS.giveNote(s, pick(d, s.members).id);
    M.ACTS.closeFansign(s);
  });
  const field = M.PERS.currentField(s);
  if (field) return hit('field', field.job.day, () => {
    const all = M.PROJ.fieldChoices, at = all.indexOf(pick(d, all));
    for (let i = 0; i < all.length; i++) if (M.PERS.chooseField(s, field.job.day, all[(at + i) % all.length])) break;
    act.fieldDone(s, field.job.day);
  });
  const resp = M.RESP.currentResponse(s);
  if (resp) return hit('response', resp.key, () => { M.RESP.respond(s, resp.key, pick(d, ['notice', 'team', 'protect', 'wait'])); act.responseDone(s, resp.key); });
  const prom = M.PROM.currentPromise(s);
  if (prom) return hit('promise', `${prom.key}:${s.day}`, () => { M.PROM.decidePromise(s, prom.key, pick(d, ['keep', 'move', 'cancel'])); act.promiseDone(s, prom.key); });
  const rep = M.REPAIR.currentRepair(s);
  if (rep) return hit('repair', `${rep.key}:${s.day}`, () => { M.REPAIR.chooseRepair(s, rep.key, pick(d, ['apologize', 'skip'])); M.REPAIR.chooseRepair(s, rep.key, pick(d, ['act', 'stop'])); act.repairDone(s, rep.key); });
  if (M.HIST.annualDue(s)) return hit('year', s.day, () => act.finishYear(s));
  if (M.WKD.weekendInvite(s, R)) return hit('invite', s.day, () => M.WKD.answerWeekend(s, R, s.day, pick(d, [true, false])));
  if (M.STU.pendingCheckIn(s)) return hit('checkIn', `${s.day}:${s.minute}`, () => M.STU.answerCheckIn(s, R, pick(d, [true, false])));
  return false;
}

function confirmWeek(M, s, d, log) {
  const { R, F } = M.G;
  let w = M.STU.draft(s, R);
  if (M.MIS.needsSlate(s, w)) {
    M.MIS.prepareMissions(s, R);
    const m = s.studio?.mission;
    if (m && !m.selected) {
      const ids = m.slate.ids.filter((x) => !m.blocked?.includes(x));
      const id = d.style === 'first' ? M.MIS.recommendMission(s, s.studio, R) : pick(d, ids);
      if (id) M.MIS.chooseMission(s, id, R);
    }
  }
  if (s.studio?.mission?.intro) { log(`intro ${s.studio.mission.intro}`); M.MIS.finishIntro(s.studio); }
  M.LIT.syncLights(s, R);
  M.LIT.seedFirstDuo(s, R);
  w = M.STU.draft(s, R);
  if (d.style !== 'first') for (let i = 0; i < 4; i++) {
    const b = Math.floor(next(d) * 5);
    const o = pick(d, M.BLK.blockOptions(s, w, R, b));
    if (!o) continue;
    const r = M.BLK.assignBlock(s, w, R, b, o.id ?? o.act?.id);
    if (!r.error) w = r.next;
  }
  const filled = M.REC.recommendWeek(s, w, R, F);
  s.studio = filled.next;
  const ok = M.PLAN.confirmWeek(s, M.STU.draft(s, R), R, { daily: true });
  log(`week ${Math.floor(s.day / 7)} ${s.studio?.mission?.selected ?? ''} ${ok} ${filled.error}`);
  return ok;
}

/** 손패 하루(주간표를 못 쓰는 날) */
function handDay(M, s, d, log) {
  const { act, R } = M.G;
  if (s.phase === 'morning' || s.phase === 'queue') {
    act.hand.ensure(s);
    for (const slot of ['am', 'pm']) {
      if (s.hand?.slots?.[slot]) continue;
      const c = pick(d, s.hand?.cards ?? []);
      if (!c || !act.hand.place(s, slot, c.uid)) act.hand.fixed(s, slot, { type: 'practice' });
    }
    const e = act.hand.start(s);
    log(`hand ${s.day} ${typeof e === 'string' ? e : ''}`);
  }
  if (s.phase === 'running') act.finishAll(s);
}

/** 막힌 것이 없을 때 시간을 앞으로 */
function advance(M, s, d, log) {
  const { act, R } = M.G;
  if (M.ROOM.roomDay(s, R) && s.phase !== 'running') {
    if (s.phase === 'night' && s.weekendRoom?.now?.week !== Math.floor(s.day / 7) && !M.ROOM.busyWeekend(s, R)) { act.endDay(s); return 'end'; }
    act.weekendRoom.open(s);
    const now = s.weekendRoom?.now;
    // 네 칸 주말: 토 · 일에 매니저가 갈 곳을 고르고, 일요일에 넷의 결과를 본다
    if (now?.four && s.day % 7 === 6 && M.ROOM.sundayTrip) {
      if (!now.four.done) M.ROOM.sundayTrip(s, R, pick(d, ['free', ...M.WKD.places.map((x) => x.id)]), '', 'comm', { members: {} });
      if (now.four.scene) act.weekendRoom.met(s);
    }
    if (now?.drill && !now.practice && chance(d, 0.5)) act.weekendRoom.drill(s);
    else act.weekendRoom.go(s);
    const v = M.ROOM.roomView(s);
    if (v?.now.stage === 'scene') act.weekendRoom.answer(s, v.answers.length ? v.answers.indexOf(pick(d, v.answers)) : -1);
    act.weekendRoom.night(s);
    act.weekendRoom.settle(s);
    if (now?.four && s.day % 7 === 5) M.ROOM.requestSunday?.(s, R);
    const from = s.day, r = act.weekendRoom.leave(s);
    log(`room ${from} ${v?.now.pick ?? ''} ${r}`);
    if (s.day !== from || r === 'choice' || r === 'sunday') return 'room';
    s.phase = 'night'; act.endDay(s); return 'room-end';
  }
  if (M.PLAN.personalDay(s) && s.phase !== 'running') {
    const w = M.STU.draft(s, R), day = s.day % 7;
    w.personal = { ...w.personal, [day + '-am']: pick(d, M.PLAN.studies).label, [day + '-pm']: pick(d, M.PLAN.studies).label };
    s.studio = w;
    if (M.PLAN.finishPersonalDay(s, R, s.day)) s.phase = 'night';
    act.endDay(s);
    return 'personal';
  }
  if (s.phase === 'night') {
    if (M.BYE.byeDue?.(s) && once(d, `bye:${s.day}`)) {
      M.BYE.startBye(s, R);
      for (let i = 0; i < 20 && s.fridayBye; i++) {
        const b = s.fridayBye, rows = M.BYE.byeScenes(b);
        if (b.at >= rows.length - 1) break;
        if (rows[b.at].kind === 'stay') M.BYE.answerStay(s, R, pick(d, [0, 1]));
        M.BYE.advanceBye(s, b.at);
      }
      M.BYE.finishBye(s);
      log(`bye ${s.day}`);
      return 'bye';
    }
    const from = s.day;
    if (s.studio?.plan?.daily && s.studio.week === Math.floor(s.day / 7) && s.day % 7 < 4) {
      const r = act.week.next(s, s.day);
      if (s.day !== from) return `next ${r?.stop}`;
    }
    act.endDay(s);
    return 'end';
  }
  if (s.phase === 'running') {
    act.finishAll(s);
    return 'finish';
  }
  if (M.STU.available(s, R) && s.day % 7 < 5) {
    if (!(s.studio?.week === Math.floor(s.day / 7) && s.studio.plan)) {
      if (once(d, `confirm:${Math.floor(s.day / 7)}`)) { confirmWeek(M, s, d, log); return 'confirm'; }
    }
    const r = act.week.run(s);
    const before = s.phase;
    if (r.stop === 'mission') {
      const w = M.STU.draft(s, R), m = w.mission;
      M.MIS.prepareMissions(s, R);
      const sm = s.studio?.mission ?? m;
      if (sm) M.MIS.chooseMission(s, pick(d, sm.slate.ids.filter((x) => !sm.blocked?.includes(x))), R);
    } else if (r.stop === 'choice') {
      const w = M.STU.draft(s, R);
      if (M.STU.cameraSlot(s, w, R) && once(d, `camera:${s.day}`)) M.T.cameraAnswer(s, R, pick(d, [true, false]));
      else if (M.STU.dilemma(s, w, R) && M.STU.route(w) < 0) { M.STU.chooseRoute(s, w, Math.floor(next(d) * 3), R); s.studio = w; }
    }
    if (before !== 'morning' && before !== 'queue') return `run ${r.stop}`;
    if (r.days === 0 && ['blocked', 'empty', 'unconfirmed', 'gate'].includes(r.stop)) handDay(M, s, d, log);
    return `run ${r.stop}`;
  }
  handDay(M, s, d, log);
  return 'hand';
}

/**
 * until 날까지 진행. 날을 넘기기 직전마다 rows에 저장 칸 해시와 그날 한 일을 적는다.
 * snapAt: 그 날 처음 왔을 때의 저장과 고르는 쪽 상태를 떼어 둔다.
 */
export function play(M, run, until, { snapAt = [], dump, observe } = {}) {
  const { s, d } = run;
  const rows = [], weeks = [], snaps = {}, problems = [];
  let acts = [], still = 0, last = '';
  const log = (x) => acts.push(x.trim());
  const snapDays = new Set(snapAt);
  const row = () => {
    if (rows.at(-1)?.day === s.day) rows.pop().acts.reverse().forEach((a) => acts.unshift(a));
    rows.push({ day: s.day, phase: s.phase, cells: cells(M, s), acts });
    acts = [];
    if (dump?.day === s.day) dump.save = M.SAVE.serialize(s);
  };
  const week = () => weeks.push({ week: Math.floor(s.day / 7), day: s.day, balance: s.company.balance, trust: s.company.trust,
    pop: s.group.popularity, fandom: s.group.fandom, opinion: s.group.opinion,
    skill: Math.round(s.members.reduce((a, m) => a + Object.values(m.skills).reduce((x, y) => x + y, 0), 0) * 100) / 100,
    rapport: Math.round(Object.values(s.rel.mgr).reduce((a, r) => a + r.rapport, 0) * 10) / 10,
    members: s.members.length, debut: s.company.debutDay ?? null, ...d.n });
  const handlers = [call, incident, modal, scene, reply, pulse, evening];
  let weekDone = Math.floor(s.day / 7);
  for (let i = 0; i < until * 80 && s.day < until; i++) {
    observe?.(s);
    if (snapDays.has(s.day)) { snapDays.delete(s.day); snaps[s.day] = { save: M.SAVE.serialize(s), d: JSON.parse(JSON.stringify(d)), acts: [] }; }
    try {
      if (handlers.some((h) => h(M, s, d, log))) continue;
      if (s.phase === 'night') row();
      const day = s.day;
      const how = advance(M, s, d, log);
      if (s.day !== day) log(`-> ${s.day} ${how}`);
    } catch (e) {
      problems.push(`day ${s.day} ${s.phase}: ${e.stack?.split('\n').slice(0, 4).join(' | ')}`);
      log(`오류 ${e.message}`);
      if (problems.length > 3) break;
    }
    if (Math.floor(s.day / 7) !== weekDone) { weekDone = Math.floor(s.day / 7); week(); }
    const sig = `${s.day}:${s.phase}:${s.minute}`;
    still = sig === last ? still + 1 : 0; last = sig;
    if (still > 40) {
      // 화면에 없는 길로 억지로 넘기면 비교가 흐려지므로 적고 멈춘다
      const v = M.T.tutPick(s, M.G.R, s.phase === 'night' ? 'night' : 'morning');
      problems.push(`meet r=${M.TEAM.roleMeetingOpen(s)} s=${M.SONG.songMeetingOpen(s) && M.SONG.songView(s, M.G.R).stage} c=${M.CONCEPT.conceptMeetingOpen(s)?.step} m=${s.members.length} kinds ${M.MORN.morningKinds(s, true)} stop ${s.studio?.runLog?.stop} call ${s.chat?.call?.status} scene ${v?.id} picked ${v?.choice?.picked} life ${JSON.stringify(M.LIFE.pendingLife(s))?.slice(0, 200)} act ${M.ACT.pendingActivity(s)?.kind} inc ${s.incidents.filter((x) => x.status === 'open').map((x) => x.id)} flags ${[M.PERS.currentField(s), M.RESP.currentResponse(s), M.PROM.currentPromise(s), M.REPAIR.currentRepair(s)].map((x) => !!x)}`);
      problems.push(`멈춤 day ${s.day} ${s.phase} mode ${s.mode} need ${M.AUTO.needsChoice(s, M.G.R)} acts ${acts.slice(-6).join(' / ')}`);
      break;
    }
  }
  row();
  return { rows, weeks, snaps, problems, end: s.day, n: d.n };
}

/** 저장 글을 불러 이어 하기(App이 켜질 때 하는 그대로) */
export function load(M, snap) {
  return { s: M.G.enterMain(M.SAVE.deserialize(snap.save)), d: structuredClone(snap.d) };
}

// 한 판을 끝까지 돌리며 플레이어에게 닿은 것을 한 번씩만 적는다.
import { ANY as WAYS, SEEDS, TIRED } from './ways.mjs';
import { ears } from './ears.mjs';

export const DAYS = 756;
/** 접점 갈래. 순서가 곧 표의 열이다 */
export const CH = ['단체 LINK', '개인 LINK', '활동 · 후속 LINK', 'POST', '멤버 PULSE', '팬 PULSE', '전화', '관계 · 개인 장면', '돌발', '주말'];
const [GROUP, SOLO, WORK, POST, MEMBER, FAN, CALL, SCENE, URGENT, WEEKEND] = CH.keys();
const TEAM = new Set(['T01', 'T02', 'T03', 'T20']);

export function hash(text) { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return h >>> 0; }
const roll = (d, key) => hash(d.seed + ':' + key) / 4294967296;

/** 자동 플레이가 고를 때 묻는 곳. 답할지 · 무엇을 고를지는 시드와 글로만 정해 다른 고르기의 난수를 밀지 않는다 */
const guide = {
  of: (d) => WAYS[d.way],
  reply: (d, key) => roll(d, key + '?') < WAYS[d.way].reply,
  at: (d, key, n) => Math.floor(roll(d, key + '=') * n),
  goal(M, s, d, ids) {
    const want = WAYS[d.way].goals;
    if (s.members.some((m) => m.state.stamina < TIRED) && ids.includes('rest')) return 'rest';
    return want?.find((id) => ids.includes(id)) ?? M.MIS.recommendMission(s, s.studio, M.G.R);
  },
  week(M, s, d, w) {
    const { acts, swap } = WAYS[d.way], { R } = M.G, week = Math.floor(s.day / 7), tired = s.members.some((m) => m.state.stamina < TIRED);
    let left = swap;
    const put = (b, list, from) => { for (let i = 0; i < list.length; i++) { const r = M.BLK.assignBlock(s, w, R, b, list[(from + i) % list.length]); if (!r.error) { w = r.next; return true; } } return false; };
    for (let b = 0; b < 5 && left > 0; b++) if (put(b, tired && b % 2 ? ['dorm', 'free'] : acts, week + b)) left--;
    return w;
  },
  casual(M, s, d, log) {
    if (!s.chat) return false;
    const rooms = new Set(s.chat.threads.filter((t) => t.vars.casual && !t.chosen.length && Math.floor(t.at / 1440) === s.day).map((t) => t.room));
    for (const room of rooms) {
      const o = M.CASUAL.casualOptions(s, room); if (!o?.length) continue;
      const key = 'casual:' + o[0].thread; if (d.tried[key]) continue; d.tried[key] = 1;
      if (!guide.reply(d, key)) continue;
      M.CASUAL.answerCasual(s, o[0].thread, guide.at(d, key, o.length)); log('casual ' + key); return true;
    }
    return false;
  },
  /** 화면이 열어 주는 것들: 아침 포토카드(DEC-338), 저녁 반응과 저녁 장면, 방송 뒤 한마디, 먼저 건네는 생활 대화, 제안 메일. 코드에서는 화면만 부르므로 여기서 대신 누른다 */
  morning(M, s, d, log) {
    const { R } = M.G; if (!M.MDET.morningOpen(s, R) || M.AUTO.needsChoice(s, R) || d.tried['morning:' + s.day]) return false;
    d.tried['morning:' + s.day] = 1;
    const go = () => { const w = M.STU.draft(s, R); return M.MDET.confirmMorning(s, R, M.MDET.picksNow(s, w, R, M.MCARD.dayCards(s, w, R))); };
    let e = go();
    // 잔고가 모자라 시작할 수 없으면 사람처럼 「바꾸기」에서 돈이 안 드는 일로 바꾼다. 하루 통째로, 안 되면 오전 · 오후 따로
    const swaps = ['joint', 'practice', 'free', 'dorm'].flatMap((id) => [[id, {}], [id, { half: 'pm' }], [id, { half: 'am' }]]);
    for (const [id, opt] of swaps) { if (!e) break; if (!M.SWAP.swapToday(s, R, id, undefined, undefined, opt)) e = go(); }
    log('morning ' + e); if (e) d.tried['bare:' + s.day] = 1;
    return !e;
  },
  night(M, s, d, log) {
    if (s.phase !== 'night' || d.tried['night:' + s.day]) return false;
    d.tried['night:' + s.day] = 1;
    const { R, F } = M.G, way = WAYS[d.way], key = 'night:' + s.day;
    if (M.POST.needsSync(s)) M.POST.syncPost(s);
    for (const c of M.RHY.actionableOffers(s)) if (roll(d, 'offer:' + c.uid) < way.offer) log('offer ' + M.POST.sendReply(s, R, c.uid, { kind: 'accept' }).ok);
    const v = M.EVN.eveView(s, R, F), asks = !!v?.options.length && !M.STUEV.tonight(s);
    if (asks && v.pick === undefined && guide.reply(d, key)) log('eve ' + M.EVN.answerEve(s, R, F, v.options[guide.at(d, key, v.options.length)].act ?? ''));
    const x = M.RHY.nightExtra(s, R, false, asks);
    if (x.story) { if (!M.STUEV.tonight(s)) M.STUEV.openEvening(s, R); const e = M.STUEV.tonight(s); if (e?.options?.length && e.answer === undefined) M.STUEV.answerStory(s, e.id, e.source, guide.at(d, key + 'story', e.options.length)); log('evening ' + e?.id); }
    else if (x.after) { M.AFT.readAfter(s); log('after'); }
    if (s.day > 7 && roll(d, key + 'life') < way.life) { const rooms = M.LLF.linkLifeShareRooms(s, R).filter((r) => M.LLF.canStartLinkLife(s, R, r)); if (rooms.length) log('life ' + M.LLF.startLinkLife(s, R, rooms[guide.at(d, key + 'room', rooms.length)])); }
    if (M.SPOT && roll(d, key + 'visit') < way.first) { const who = s.members.filter((m) => M.SPOT.visitOption(s, m.id, R)?.rate); if (who.length) { const t = M.SPOT.startVisit(s, R, who[guide.at(d, key + 'who', who.length)].id); log('visit ' + t?.life); } }
    return false;
  },
  /** 열린 이야기는 밤에 두 편까지 읽는다 */
  series(M, s, d, log) {
    if (s.phase !== 'night' || d.tried['series:' + s.day]) return false;
    d.tried['series:' + s.day] = 1;
    for (const e of M.SER.libraryFor(s).filter((x) => !s.series?.[x.id]?.done).slice(0, 2)) { M.SER.readSeries(s, e.id, e.options.length ? guide.at(d, 'series:' + e.id, e.options.length) : undefined); log('series ' + e.id); }
    return false;
  },
};

const WORKY = /^(fu|urgent|eve|studio|sj|weekly-vocal|mw|ma|concept|care|album)\b/;
const NAMES = /표승재|진태건|남도하|안준희|승재|태건|도하|준희/g;
const size = (lines) => lines.reduce((n, l) => n + (l.text?.length ?? 0), 0);

/**
 * catalog: 이벤트 id → { area, kind }(이벤트 맵이 나눈 갈래). 메인 시나리오는 적되 main으로 따로 둔다.
 * 돌려주는 rows 한 줄 = [날, 분, 갈래, 글 열쇠, 멤버들, 줄 수, 글자 수, 답(0 없음 · 1 안 답함 · 2 답함), 끝(0·1), 반복(0·1), 메인(0·1), 방, 엶(0·1 · null 자동 플레이가 그 화면을 열지 않아 모름)]
 * hits = 게임이 남긴 이벤트 흔적 { id: [나온 날 수, 처음 날, 마지막 날] }
 */
export function run(M, P, catalog, way, seed, until = DAYS, { record = true, marks = null } = {}) {
  M = { ...M, WAY: guide };
  const game = P.newGame(M, seed, 'rand'); game.d.way = way; game.d.seed = seed;
  const found = new Map(), used = new Set(), start = Date.now(), days = [], cash = []; const hits = {}; let noted = [], last = '', heardAt = '', debut = null, left = [];
  const put = (id, make) => { let x = found.get(id); if (!x) { x = make(); if (!x) return null; x.again = used.has(x.key) ? 1 : 0; used.add(x.key); found.set(id, x); } return x; };
  const heard = record && marks ? ears(marks) : null; // 게임이 본 기록을 안 남기는 원고는 저장에 남은 글로 찾는다
  const say = (text) => '#' + hash(text.replace(NAMES, '○')).toString(36); // 이름만 바뀐 글은 같은 글로 본다
  const see = (s) => {
    const now = s.day * 1440 + s.minute, sig = s.day + s.phase + s.minute;
    if (sig !== last) { last = sig; M.SER.retainSeries(s); M.RUN.deliverEvents(s, M.G.R); M.QUEUE.syncContacts(s); }
    if (!record) return;
    if (heard && sig !== heardAt) { heardAt = sig; heard.listen(s, now); }
    for (const t of s.chat?.threads ?? []) {
      if (t.room === 'junk' || t.heldForReply || t.kind === 'call' || t.at > now || t.tpl.startsWith('first-')) continue;
      const ask = t.status === 'wait' || t.chosen.length > 0 || !!t.vars.casual && Math.floor(t.at / 1440) === s.day && !!M.CASUAL.casualOptions(s, t.room)?.some((o) => o.thread === t.id);
      const x = put('t:' + t.id, () => {
        const k = M.MARK.threadKey(t)?.[0], area = catalog[k]?.area, head = t.life ?? t.tpl;
        const room = t.room === 'group' ? GROUP : !TEAM.has(t.room) || WORKY.test(head) || /^(FOLLOW|URGENT|EVE|WORK|STUDIO|CARE|STATUS)\//.test(k ?? '') || /-end$|-again$/.test(k ?? '') || /:(activity|aside|evening)/.test(t.id) ? WORK : SOLO;
        return { day: Math.floor(t.at / 1440), min: t.at % 1440, ch: room, key: k ?? say(t.tpl + (t.lines[0]?.text ?? '')), who: t.room === 'group' ? [...new Set(t.members)] : TEAM.has(t.room) ? [t.room] : t.members.filter((m) => TEAM.has(m)), main: area === '본편' ? 1 : 0, room: t.room };
      });
      if (x) { x.n = t.lines.length; x.c = size(t.lines); x.ask = t.chosen.length ? 2 : ask || x.ask ? 1 : 0; x.done = t.status === 'wait' ? 0 : 1; x.open = t.read || t.chosen.length ? 1 : 0; }
    }
    const c = s.chat?.call;
    if (c && !c.waitingForLink && c.at <= now) { const x = put('c:' + c.id, () => ({ day: Math.floor(c.at / 1440), min: c.at % 1440, ch: CALL, key: 'CALL/' + c.script, who: [c.member], n: 0, c: 0, ask: 1, main: 0, room: c.member })); x.done = c.status === 'done' ? 1 : 0; x.open = c.status === 'done' || c.status === 'live' ? 1 : x.open ?? 0; if (x.open) x.ask = 2; }
    for (const p of s.feed?.posts ?? []) {
      if (p.kind === 'official' || p.at > now) continue;
      put('p:' + p.id, () => ({ day: Math.floor(p.at / 1440), min: p.at % 1440, ch: p.kind === 'member' ? MEMBER : FAN, key: p.personalId ? 'PP/' + p.personalId : say(p.text), who: TEAM.has(p.author) ? [p.author] : [], n: 1 + p.lines.length, c: p.text.length + p.lines.join('').length, ask: 0, done: 1, main: 0, room: p.author }));
    }
    for (const b of s.feed?.buzz ?? []) if (b.at <= now) put('b:' + b.id, () => ({ day: Math.floor(b.at / 1440), min: b.at % 1440, ch: FAN, key: say(b.template ?? b.title), who: [], n: 1, c: b.title.length + (b.excerpt?.join('').length ?? 0), ask: 0, done: 1, main: 0, room: 'buzz' }));
    for (const i of s.incidents) { const x = put('i:' + i.uid, () => { const k = M.MARK.incKey(i)[0]; return { day: i.day, min: i.minute ?? 0, ch: URGENT, key: k, who: i.members.filter((m) => TEAM.has(m)), n: 0, c: 0, ask: 1, main: catalog[k]?.area === '본편' ? 1 : 0, room: '' }; }); x.ask = i.chosen ? 2 : 1; x.done = i.status === 'open' ? 0 : 1; x.open = i.chosen ? 1 : 0; }
    for (const [id, r] of Object.entries(s.series ?? {})) { const x = put('s:' + id, () => ({ day: r.unlocked ?? r.day, min: s.minute, ch: SCENE, key: 'SERIES/' + id, who: catalog['SERIES/' + id]?.who ?? [], n: 0, c: 0, ask: 0, main: 0, room: '' })); x.done = x.open = r.done ? 1 : 0; if (r.choice !== undefined) x.ask = 2; }
    for (const [ev, ans, day, min] of noted) {
      const e = catalog[ev], ch = !e ? -1 : e.kind === '주말 이벤트' ? WEEKEND : /^(개인|관계) 이벤트$/.test(e.kind) && !/^(EVE|SERIES|LINK|CALL|CONTACT|MEMORY|DAILY|CASUAL|PP|DRAFT)\//.test(ev) && e.show !== 'LINK' && e.show !== 'PULSE' && e.show !== 'POST' ? SCENE : -1;
      if (ch < 0) continue;
      const x = put(`n:${ev}:${day}`, () => ({ day, min, ch, key: ev, who: e.who, n: 0, c: 0, ask: 0, done: 1, open: 1, main: 0, room: '' })); if (ans !== undefined) x.ask = 2;
    }
    noted = [];
    if (days.length <= s.day) {
      while (days.length <= s.day) days.push(null);
      const age = s.company.debutDay == null ? null : s.day - s.company.debutDay; debut ??= s.company.debutDay ?? null;
      left = s.members.map((m) => m.id); cash[s.day] = s.company.balance; days[s.day] = [s.activity?.phase ?? (age === null ? 'pre' : 'gap'), (s.chat?.threads ?? []).filter((t) => t.status === 'wait' && t.at <= now).length, left.length];
    }
    if (s.phase === 'night' || s.phase === 'morning') for (const r of M.POST.rawPostRows(s, M.G.R)) {
      if (r.kind === 'incident' || r.senderKind === 'system') continue;
      const x = put('o:' + r.id, () => ({ day: Math.floor(r.at / 1440), min: r.at % 1440, ch: POST, key: /^rv:/.test(r.id) ? say('rv' + r.title + r.summary) : say(r.kind + r.title), who: r.face && TEAM.has(r.face) ? [r.face] : [], n: 1, c: r.title.length + r.summary.length, ask: r.bucket === 'need' ? 1 : 0, main: 0, room: /^rv:/.test(r.id) ? 'review' : r.kind }));
      x.done = r.bucket === 'done' ? 1 : 0; if (r.state === 'booked' || r.state === 'declined' || r.state === 'done') x.ask = x.ask ? 2 : 0;
    }
  };
  globalThis.__noted = (s, ev, ans) => { noted.push([ev, ans, s.day, s.minute]); const h = hits[ev]; if (h) { if (h[2] !== s.day) { h[0]++; h[2] = s.day; } } else hits[ev] = [1, s.day, s.day]; };
  const out = P.play(M, game, until, { observe: see }); see(game.s);
  globalThis.__noted = undefined;
  const rows = [...found.values()].map((x) => [x.day, x.min, x.ch, x.key, x.who.join(' '), x.n, x.c, x.ask, x.done, x.again, x.main, x.room, x.open ?? null]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const { s } = game, over = out.problems.length ? '멈춤' : s.day >= until ? '끝까지' : '일찍 끝남';
  return { way, seed, end: s.day, state: over, why: out.problems.slice(-2), debut, members: left, ms: Date.now() - start, tally: out.n, hits, taps: heard?.found ?? {}, cash: { days: cash, months: s.cashMonths ?? [], labels: s.cashLabels ?? [] }, path: s.path ?? null, fin: { chart: s.activity ? { ...s.activity.stats, ranks: s.activity.ranks.map((r) => r.rank) } : null, balance: s.company.balance, fandom: s.group?.fandom ?? 0, rel: Object.fromEntries(s.members.map((m) => [m.id, s.rel.mgr[m.id]])), mental: Object.fromEntries(s.members.map((m) => [m.id, Math.round(m.state.mental)])), skills: s.members.reduce((n, m) => n + Object.values(m.skills).reduce((a, b) => a + b, 0), 0) }, evals: (s.opening?.evals ?? []).map((e) => ({ ...e, seen: undefined })), days, rows, save: hash(M.SAVE.serialize(Object.assign(s, { lastReal: 0 }))) };
}
export { SEEDS };

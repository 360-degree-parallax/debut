import { grades, metrics, validLimits } from './grades.mjs';
// 이벤트 툴의 자료 검사. 툴 · 저장소에 넣기(event-apply.mjs) · 시험이 같이 쓴다. import는 화면이 없는 순수 파일(app/time.mjs)만 쓴다.
//   db = event-db.json, days = event-days.json의 scenes, ids = 게임에 있던 이벤트 { id: [답 id, …] }(없으면 있던 이벤트를 가리키는 것은 보지 않는다)
//   → [{ where, text, soft? }]  where = 툴에서 찾아갈 id(이벤트 · 지표 · 맵 · 멤버), soft = 알리기만 하고 저장은 된다
import { blockers, blockText, timing } from './app/time.mjs';

const TEAM = ['T01', 'T02', 'T03', 'T20'];
const TEAM_NAME = { T01: '표승재', T02: '진태건', T03: '남도하', T20: '안준희' };
/** 게임에 있던 지표(누구 값인가 → 이름). 게임과 같은지는 event-db.test.ts가 본다 */
const STATS = {
  member: { chemi: '호감도', rapport: '신뢰도', guard: '경계심', stamina: '체력', mental: '멘탈', motivation: '의욕', vocal: '보컬', dance: '댄스', rap: '래핑', stage: '장악', variety: '예능', allure: '매혹', comm: '소통' },
  team: { popularity: '인기', fandom: '팬덤', opinion: '여론' },
  manager: { route: '동선', coord: '조율', speed: '손빠름', health: '건강', mind: '마음', mediate: '중재', coach: '지도', plan: '기획', scout: '발굴', negotiate: '협상', press: '언론', network: '인맥', observe: '관찰', sense: '감지', office: '사내', head: '머리', talk: '말발', feel: '감성', nerve: '배짱' },
  company: { balance: '돈' },
};
/** 조건에서만 읽는 지표와 넣을 수 있는 정수. 바꾸기 · 시작값 · 글 · 지표끼리 견주기에는 못 쓴다 */
export const LEVELS = { memberLevel: { name: '멤버 레벨', who: 'member', min: 1, max: 100 }, memberXp: { name: '현재 경험치', who: 'member', min: 0, max: 99 }, teamLevel: { name: '팀 기준 레벨', who: 'team', min: 1, max: 100 } };
const isLevel = (id) => Object.hasOwn(LEVELS, id);
/** 레벨 조건에 적은 값이 맞는가. 아니면 까닭 */
export const levelWhy = (id, ...values) => { const d = LEVELS[id]; return d && values.some((n) => !Number.isInteger(n) || n < d.min || n > d.max) ? `「${d.name}」 값은 ${d.min}~${d.max} 사이의 정수로 적어 주세요.` : ''; };
const AREAS = ['본편', 'LINK', '관계', '돌발', 'PULSE', '활동', '데뷔 뒤', '업무', '결산'];
const KINDS = ['장면', 'LINK', 'PULSE', '메일'];
const SPOTS = ['morning', 'start', 'noon', 'end', 'night', 'side'];

// ── 게임이 따로 적지 않는 것 ──
// 여기에 맞으면 「다 보면」 · 답 지표를 넣을 수 없고 조건으로도 고를 수 없다. 「다 보면」은 `id#main`, 답은 `id#대목=답`과 견준다.
// 게임 코드에 note를 더해 이었으면 그 줄을 뺀다.
export const DEAF = [
  // 종류 전체
  '^(EARLY|STILL|PRACTICE|LATER|GOAL|CEO|CLOSER|VISIT|TAKE|DUET|COMBO|LIVE|RIVAL|PRESS|DEBT|BORED|MILE|FAME|FREE|HISTORY|RECALL|EXIT|OFFICIAL|FANPOST|WATCH|FANLIFE|FANACC|TREND|BUZZ|SCOOP|NEWS|ASK)/',
  // 일부만 적는 종류
  '^STORY/(?!first-post#)', '^FIRST/(offer|day5)#', '^END/(year|show)#', '^BYE/(T\\d\\d|lights)#', '^MONTH/(found|grade)#', '^SETTLE/(?!sheet#)',
  '^SEEN/(promise|photo-talk)#', '^JOB/[^/]+/(release|fan)#', '^CAST/reply#', '^PHOTO/record:', '^LIFE/press#', '^SONG/(rehearsal|release)#', '^STAGE/(rank|next)#',
  '^SHOW/(teaser-post|parts-talk|result|offer|wrap)#', '^SHOOT/done#', '^WEEKEND/action#', '^WORK/([^/]+/(release|meeting)|entrust)#', '^ALUMNI/(?![^/]+/link#)', '^PULSE/(A|L14|L12|E|B)#',
  // 아직 올라오지 않는 글(personal-pulse.ts의 waiting)
  '^PP/(S19|S23|S34|S52|T16|T25|T30|T36|D18|D19|D20|J17|J29)#',
  // 검수 메일(T44, D36)은 보류 목록에 있으나 승인과 반려를 모두 기록한다.
];
/** 게임이 안 적는가. ans가 없으면 「다 보면」 */
const deaf = (ev, ans, beat = 'main') => DEAF.some((r) => new RegExp(r).test(ev + (ans ? `#${beat}=${ans}` : '#main')));

// ── 게임 코드가 묶어 둔 자리 ──
// 본편 장면이 원래 놓인 자리. 'day[-until] spot': 장면들 (! = LINK · 메일로 감). 게임에 장면을 더하거나 자리를 옮겨 정하면 여기도 고친다.
const HOME = {
  '0 start': 'w1.first', '0 noon': 'd1.first-practice d1.name d1.named', '0 end': 'd1.night', '0 night': 'd1.leave d1.dm d1.group',
  '1 morning': 'd2.morning d2.office', '1 noon': 'b.ticket', '1 end': 'w1.fall', '2 morning': 'b.handover', '2 end': 'b.mirror', '3 end': 'w1.wrong',
  '7 start': 'w2.brow', '7 night': 'd2.junhee', '8 morning': 'd3.time-a d3.time-b d3.none', '8 noon': 'd3.front', '8 end': 'w02.lesson', '8 side': 'w02.side-lost',
  '9 noon': 'w02.lyrics', '10 noon': 'w02.monitor', '10 night': 'w02.office w02.link', '14 end': 'd1.greet', '15 noon': 'w3.files', '15 side': 'w03.side-cover',
  '16 end': 'd3.files', '17 end': 'w3.retake', '17 night': 'd3.night', '21 end': 'd4.morning', '22 side': 'w04.side-radio', '23 morning': 'w4.intro',
  '23 night': 'w04.open d4.junhee d4.junhee-a d4.junhee-a2 d4.junhee-b d4.junhee-c d4.junhee-d d4.junhee-e d4.first-T01 d4.first-T03 d4.first-T02 d4.first-T20 d4.group',
  '24 end': 'd2.doha', '24 side': 'w04.side-teaser', '28-31 side': 'w05.side-train', '32 morning': 'd5.office',
  '32 night': 'd5.posted! d5.held! d5.react-tired d5.react-honest d5.react-good! d5.fan! d5.internal!', '35-38 side': 'w06.side-bill',
  '40 morning': 'd6.fatigue d6.visit d6.doha d6.pick', '40 night': 'd6.chair d6.ask d6.meet-known d6.meet-known-b d6.meet-unknown',
  '43 end': 'w07.side-route', '48 morning': 'd7.report! d7.rental d7.rental-pre d7.exit', '49 morning': 'w8.pay', '49 noon': 'w08 w8.again', '49 night': 'w08.link!',
  '50 end': 'w08.side-stage', '51 noon': 'w08.side-wedding', '52 side': 'w08.side-receipt', '53 side': 'w08.side-bell',
  '56 morning': 'w09!', '56 night': 'w09.link!', '63 morning': 'w10', '63 night': 'w10.link!',
};
const SEAT = new Map(Object.entries(HOME).flatMap(([at, ids]) => {
  const [range, spot] = at.split(' '), [day, until] = range.split('-').map(Number);
  return ids.split(' ').map((x) => [x.replace('!', ''), { day, until, spot, send: x.includes('!') }]);
}));
export const SCENES = [...SEAT.keys()];
/** 옮길 수도 조건을 걸 수도 없는 장면 → 까닭. 앞에서부터 처음 맞는 줄 */
const WHY = [
  [/^d1\.(pro|door|call|meet)/, '게임을 시작하는 장면이에요.'],
  [/^final\./, '월말 정산 화면이에요.'],
  [/^(d1\.(dm|group)|d5\.(posted|held|react-good|fan|internal)|d7\.report|w(08|09|10)\.link)$/, 'LINK와 메일은 앞 장면을 따라 보내져요.'],
  [/^w0[56]\.side/, '조건이 맞는 날에 나와요.'],
  [/^(w1\.first|d1\.(first-practice|name|named|night|leave))$/, '팀 이름 짓기와 첫 연습에 이어져 있어요.'],
  [/^d5\./, '첫 공식 글 화면이 이 날에 맞춰 있어요.'],
  [/^d6\./, '토요일 점심 약속 화면이 이 날에 맞춰 있어요.'],
  [/^d7\./, '일요일 대관 답변 화면이 이 날에 맞춰 있어요.'],
  [/^d3\.(time|none|front)/, '준희와 약속한 다음 날이에요.'],
  [/^(w02\.(office|link)|d3\.night|d4\.group)$/, '같은 날 LINK 대화가 이어져요.'],
  [/^(w04\.open|d4\.(junhee|first))/, '먼저 연락할 멤버를 고르는 밤이에요.'],
  [/^d2\.junhee$/, '다음 날 아침 약속에 이어져 있어요.'],
  [/^(w8\.|w08$)/, '한 장면을 셋으로 나눈 날이에요.'],
];
export const LOCK = Object.fromEntries(['d1.pro-a', 'd1.pro-b', 'd1.door', 'd1.call', 'd1.call-b', 'd1.meet', 'final.month', 'final.preview', ...SEAT.keys()]
  .flatMap((id) => { const why = WHY.find(([re]) => re.test(id)); return why ? [[id, why[1]]] : []; }));
/** 뒤에 나와야 하는 장면: 먼저 나와야 하는 장면들. 둘 다 표에 있을 때 본다 */
export const AFTER = {
  'w02.lesson': ['w2.brow'], 'd3.files': ['w3.files'], 'w3.retake': ['d3.files'], 'd3.time-a': ['d2.junhee'], 'w03.side-cover': ['w3.files'], 'w4.intro': ['d4.morning'],
  'd2.office': ['d2.morning'], 'w02.office': ['w02.monitor'], 'w02.side-lost': ['d3.time-a'], 'd3.night': ['d3.files'], 'd4.group': ['d4.morning'],
  'd5.held': ['d5.office'], 'd5.internal': ['d5.office'], 'd7.exit': ['d1.leave'], 'w07.side-route': ['w05.side-train'], 'w08.side-receipt': ['w08.side-wedding'],
};
/** 시간대마다 적을 수 있는 시각. 저녁 = 밤 · 외부 이야기 */
const HOURS = { morning: ['아침', '06:00', '11:59'], start: ['연습 전', '08:00', '10:59'], noon: ['점심', '11:00', '14:59'], end: ['연습 끝', '15:00', '18:00'], night: ['밤', '18:00', '23:59'], side: ['외부 이야기', '18:00', '23:59'] };
/** 답에 더하는 지표의 양. 관계 · 상태 · 그룹은 한 번에 20까지, 매니저 기술은 +1~+5 */
export const BY20 = ['chemi', 'rapport', 'guard', 'stamina', 'mental', 'motivation', 'popularity', 'fandom', 'opinion'];
export const BY5 = ['route', 'coord', 'speed', 'health', 'mind', 'mediate', 'coach', 'plan', 'scout', 'negotiate', 'press', 'network', 'observe', 'sense', 'office'];
/** 나눠 읽는 장면. 제목이 없으면 게임이 나누지 않는다(weekly-prologue.ts beatCopy) */
const SPLIT = ['w2.brow', 'w02.lesson', 'w3.files', 'd3.files', 'w3.retake', 'w4.intro', 'd4.morning', 'w8.pay', 'w08', 'w8.again'];
/** 첫 주 · 2~8주 · 그 뒤 */
const band = (day) => (day < 7 ? 0 : day < 56 ? 1 : 2);

/**
 * 같은 차례를 쓰는 것을 한 기간에 여럿 옮겼을 때. 차례는 range.mjs의 lanes: { k 이름, g 간격(일), late 2주년 뒤 간격, every 그 날수의 배수에만,
 * week 주에 하나, soft 알리기만, why }. 어느 차례로도 다 못 넣으면 막고(soft 아님), 앞의 상황에 따라 다르면 알린다(soft). 까지가 없는 것은 안 센다.
 */
export function crowded(marks, range) {
  const lanes = new Map(), out = [];
  for (const [key, m] of Object.entries(marks ?? {})) {
    const at = m?.at;
    if (at?.until === undefined) continue;
    for (const l of range?.[key.slice(0, key.lastIndexOf('#'))]?.lanes ?? []) (lanes.get(l.k) ?? lanes.set(l.k, { ...l, items: [] }).get(l.k)).items.push({ key, day: at.day, until: at.until });
  }
  for (const { g = 1, late, every, week, soft, why, items } of lanes.values()) {
    if (items.length < 2) continue;
    const gap = (b) => (late && b >= 699 ? late : g);
    const free = (d, last, b) => (!every || d % every === 0) && (week ? Math.floor(d / 7) !== Math.floor(last / 7) : d - last >= gap(b));
    let sure = false;
    for (const a of new Set(items.map((x) => x.day))) for (const b of new Set(items.map((x) => x.until))) {
      const inside = items.filter((x) => x.day >= a && x.until <= b);
      let cap = 0;
      for (let d = a, last = -99; d <= b; d++) if (free(d, last, b)) { cap++; last = d; }
      if (inside.length <= cap) continue;
      sure = true;
      for (const x of inside) out.push({ key: x.key, soft, text: `${soft ? '이 기간에 다 못 나올 수 있어요.' : `이 기간에 다 나올 수 없어요. 같은 차례를 쓰는 것이 ${inside.length}개인데 ${cap}개까지만 나와요.`} ${why}` });
    }
    if (sure) continue;
    // 게임처럼 끝이 가까운 것부터. 바로 앞날에 차례를 쓴 가장 나쁜 때도 본다
    const first = Math.min(...items.map((x) => x.day)), end = Math.max(...items.map((x) => x.until)), left = new Set(items);
    for (let d = first, last = first - 1; d <= end; d++) {
      const next = [...left].filter((x) => x.day <= d && x.until >= d).sort((a, b) => a.until - b.until)[0];
      if (next && free(d, last, next.until)) { left.delete(next); last = d; }
    }
    for (const x of left) out.push({ key: x.key, soft: true, text: `이 기간에 다 못 나올 수 있어요. ${why}` });
  }
  return out;
}

/** 톡 답의 관계 점수가 넘지 않는지 → ''이면 괜찮음. max = 그 답의 총점(기본 2) */
export function relWhy(rel, max = 2) {
  const list = Object.values(rel ?? {});
  if (!rel || !list.every((n) => Number.isFinite(n) && Math.abs(n) <= 20)) return '점수는 -20부터 20까지의 숫자예요.';
  return (rel.c > 0 ? rel.c : 0) + (rel.r > 0 ? rel.r : 0) > max ? `톡 답 하나의 호감 · 신뢰는 합쳐 ${max}점까지예요(DEC-138).` : '';
}
/** 날(부터 · 까지)이 범위(move/range.mjs) 안인가. app/time.mjs의 rangeWhy와 같다 */
const fits = ({ from, to, days, need, every }, day, until) => day >= from && day <= to && !(until > to) && (!days || days.includes(day % 7))
  && (!need && !every || Array.from({ length: Math.min((until ?? to) - day, every?.[0] ?? 6) + 1 }, (_, i) => day + i).some((d) => (!need || need.includes(d % 7)) && (!every || d % every[0] >= every[1])));
export function check(db, days, ids, move = ids?.move, range = ids?.range) { // move = 날을 옮길 수 있는 있던 이벤트(move/index.mjs)
  const { stats = {}, maps = {}, events = {}, start = {}, marks = {}, lines = {}, patch = {} } = db, out = [], seen = new Set();
  let guest; // 관계 이벤트의 주인공. 첫 팀이 아니어도 그 이벤트 안에서는 말하고 값이 바뀔 수 있다(그 인물이 팀에 있을 때만 나온다)
  const onTeam = (x) => TEAM.includes(x) || (x !== undefined && x === guest);
  const bad = (where, text, soft) => { if (!seen.has(where + '\n' + text)) { seen.add(where + '\n' + text); out.push({ where, text, ...(soft ? { soft: true } : {}) }); } };
  /** 손으로 고친 파일은 모양이 틀릴 수 있다. 멈추지 않고 그 자리만 알린다 */
  const broken = new Set(), each = (box, fn, name = (id) => id) => { for (const [id, v] of Object.entries(box)) try { fn(id, v); } catch { broken.add(id); bad(name(id), '자료의 모양이 맞지 않아요. 툴에서 다시 저장해 주세요.'); } };
  const num = Number.isFinite, blank = (t) => typeof t !== 'string' || !t.trim();
  const STAT = new Map([...Object.entries(STATS).flatMap(([who, l]) => Object.entries(l).map(([k, name]) => [k, { name, who }])), ...Object.entries(LEVELS), ...Object.entries(stats)]);
  // 고친 수치. 톡 점수의 총점(2점 · 짧은 답 1점)은 DEC-138
  for (const [id, row] of Object.entries(patch)) {
    const why = !row || !('v' in row) || !('was' in row) ? '자료의 모양이 맞지 않아요. 툴에서 다시 저장해 주세요.'
      : id.startsWith('talk-rewards.json#') ? relWhy(row.v) : !num(row.v) || !row.v || Math.abs(row.v) > 20 ? '수치는 한 번에 1부터 20까지예요.' : '';
    if (why) bad('고친 수치 ' + id, why);
  }
  const EV = new Map(Object.entries(events)), old = ids && new Map(Array.isArray(ids) ? ids.map((x) => [x, null]) : Object.entries(ids));
  const asks = (e) => e.cmds.filter((c) => c.c === 'ask').flatMap((c) => c.opts), gos = (e) => [...asks(e), ...e.cmds.flatMap((c) => (c.c === 'if' ? c.arms : []))].flatMap((x) => (x.go === undefined ? [] : [x.go]));

  // ── 지표 · 조건 · 가리키는 곳
  const pick = (where, { stat, who }) => {
    const d = STAT.get(stat);
    if (!d) bad(where, '지운 지표를 쓰고 있어요. 다른 지표를 골라 주세요.');
    else if (d.who === 'member' ? !onTeam(who) : who !== d.who) bad(where, `「${d.name}」 지표는 누구 값인지 다시 골라 주세요.`);
    return d;
  };
  /** 레벨을 조건 말고 다른 데 썼으면 알린다 */
  const onlyCond = (where, id) => isLevel(id) && bad(where, `「${LEVELS[id].name}」 지표는 조건에서만 쓸 수 있어요. 다른 지표를 골라 주세요.`);
  const set = (where, x) => {
    onlyCond(where, x.stat); onlyCond(where, x.a?.stat);
    const actor = x.who === 'actor', all = x.who === 'all' || actor;
    if (actor && !where.startsWith('TASK/')) bad(where, '「일정 참여 멤버」는 업무 이벤트의 지표 변경에만 쓸 수 있어요.');
    if (all && STAT.has(x.stat) && STAT.get(x.stat).who !== 'member') bad(where, `「${STAT.get(x.stat).name}」 지표는 멤버마다 있는 값이 아니라 「${actor ? '일정 참여 멤버' : '모든 멤버'}」로 바꿀 수 없어요.`);
    const d = pick(where, all && STAT.get(x.stat)?.who === 'member' ? { ...x, who: TEAM[0] } : x), { a } = x, from = a.stat !== undefined && pick(where, a);
    if (![...'=+-*/%'].includes(x.op) || !(num(a) || from !== false || (a.rand.length === 2 && a.rand.every(num)))) throw 0;
    if (d?.type === 'flag' && (x.op !== '=' || (from !== false ? from?.type !== 'flag' : (a.rand ?? [a]).some((n) => n !== 0 && n !== 1)))) bad(where, `「${d.name}」 지표는 켜거나 끄기만 할 수 있어요. 숫자로 셈하지 않게 고쳐 주세요.`);
  };
  const answer = (where, list) => {
    const done = new Set();
    for (const x of list) {
      set(where, x);
      if (!['+', '-'].includes(x.op) || !num(x.a)) continue;
      const by = x.op === '-' ? -x.a : x.a, keys = (x.who === 'all' || x.who === 'actor' ? TEAM : [x.who]).map((m) => m + ' ' + x.stat);
      if (BY20.includes(x.stat) && !(by && Math.abs(by) <= 20)) bad(where, '답에 더하는 지표는 한 번에 1부터 20까지예요.');
      if (BY5.includes(x.stat) && !(by >= 1 && by <= 5)) bad(where, '매니저 기술 경험은 +1부터 +5까지예요.');
      if (keys.some((k) => done.has(k))) bad(where, `한 답에서 「${STAT.get(x.stat)?.name}」 지표를 두 번 바꿔요. 하나로 합쳐 주세요.`);
      keys.forEach((k) => done.add(k));
    }
  };
  /** 이벤트가 있는지, 답까지 적었으면 그 답도 있는지 */
  const ref = (where, { ev: at, ans }) => {
    const [ev, m] = at.split('@'), own = EV.get(ev), l = own ? asks(own).map((o) => o.id) : old?.get(ev);
    if (!own && (ev.startsWith('e.') || (old && !old.has(ev)))) bad(where, '지운 이벤트를 가리키고 있어요. 조건을 빼거나 다른 이벤트를 골라 주세요.');
    else if (m !== undefined && !own?.for?.includes(m)) bad(where, '그 멤버 것이 없는 이벤트를 가리키고 있어요. 조건을 다시 골라 주세요.');
    else if (ans !== undefined && l && !l.includes(ans)) bad(where, '지운 답을 가리키고 있어요. 다른 답을 골라 주세요.');
  };
  /** 지표끼리. 두 쪽 모두 숫자 지표여야 한다 */
  const compare = (where, c, d) => {
    if (!['>', '>=', '=', '!=', '<=', '<'].includes(c.cmp) || c.min !== undefined || c.max !== undefined || c.not) throw 0;
    const to = pick(where, c.to), lv = [c.stat, c.to.stat].find(isLevel);
    if (lv) return void bad(where, `「${LEVELS[lv].name}」 지표는 정한 숫자하고만 견줄 수 있어요. 숫자를 적어 주세요.`);
    if (d?.type === 'flag' || to?.type === 'flag') bad(where, '켜짐 · 꺼짐 지표는 서로 견줄 수 없어요. 숫자 지표를 골라 주세요.');
    const width = (id, x) => (id === 'balance' ? Infinity : x?.max !== undefined ? x.max - x.min : 100);
    if (d && to && width(c.stat, d) !== width(c.to.stat, to)) bad(where, `「${d.name}」 지표와 「${to.name}」 지표는 숫자 폭이 달라요. 견주려는 것이 맞는지 확인해 주세요.`, true);
    if (!where.startsWith('e.') && c.stat === c.to.stat && c.who === c.to.who) bad(where, SELF);
  };
  const SELF = '같은 지표끼리는 견줄 수 없어요. 다른 지표를 골라 주세요.';
  // 다른 조건은 모두 충족한다고 가정해도 가능한 날이 없는 경우만 잡는다.
  const hasPeriod = (c) => !!c?.during || (c?.all ?? c?.any ?? []).some(hasPeriod);
  const possible = (c, d) => c.all ? c.all.every((x) => possible(x, d))
    : c.any ? c.any.some((x) => possible(x, d))
    : !c.during || (c.during.day <= d && d <= c.during.until);
  function checkPeriod(where, c, at) {
    if (!hasPeriod(c)) return;
    for (let d = Math.max(0, at?.day ?? 0); d <= Math.min(755, at?.until ?? 755); d++)
      if (possible(c, d)) return;
    bad(where, '일정과 기간 조건을 함께 만족하는 날이 없어요. 시작과 끝을 확인해 주세요.');
  }
  const cond = (where, c) => {
    if (!c) return;
    if (Object.hasOwn(c, 'grade') || Object.hasOwn(c, 'fallback')) {
      if (Object.keys(c).length !== 4 || !grades.includes(c.grade) || !metrics.includes(c.stat) ||
          !(onTeam(c.who) || c.who === 'me') || !Number.isInteger(c.fallback) || c.fallback < 0 || c.fallback > 100)
        bad(where, '멤버 지표와 난이도, 기준이 없을 때 쓸 값(0~100)을 확인해 주세요.');
      else pick(where, c);
      return;
    }
    if (Object.hasOwn(c, 'during')) {
      const { day, until } = c.during ?? {};
      if (Object.keys(c).length !== 1 || !Number.isInteger(day) || !Number.isInteger(until) || day < 0 || until < day || until > 755)
        bad(where, '기간 조건은 1~108주 안에서 시작일부터 끝날까지 정해 주세요.');
      return;
    }
    const list = c.all ?? c.any, empty = () => bad(where, '빈 조건이 있어요. 조건을 넣거나 빼 주세요.');
    if (list) return list.length ? list.forEach((x) => cond(where, x)) : empty();
    if (c.in !== undefined) return void (onTeam(c.in) || bad(where, '없는 멤버를 가리키고 있어요. 다른 멤버를 골라 주세요.'));
    if (c.ev !== undefined) {
      if (deaf(c.ev.split('@')[0], c.ans, c.beat)) bad(where, c.ans === undefined ? '게임이 이 이벤트를 본 것을 따로 적지 않아서 조건으로 쓸 수 없어요. 다른 이벤트를 골라 주세요.' : '게임이 이 답을 따로 적지 않아서 조건으로 쓸 수 없어요. 다른 답을 골라 주세요.');
      return ref(where, c);
    }
    if (c.stat === undefined) return empty();
    const d = pick(where, c);
    if (c.cmp !== undefined) return compare(where, c, d);
    const why = isLevel(c.stat) && (c.min === undefined && c.max === undefined ? levelWhy(c.stat, NaN) : levelWhy(c.stat, ...[c.min, c.max].filter((n) => n !== undefined)));
    if (why) bad(where, why);
    if (c.min > c.max) bad(where, '조건의 가장 작은 값이 가장 큰 값보다 커요.');
  };

  each(stats, (id, d) => {
    if (!id.startsWith('v.') || !['team', 'member'].includes(d.who) || !['num', 'flag'].includes(d.type) || ![d.init, d.min, d.max].every(num) || ![d.desc, d.group].every((x) => x === undefined || typeof x === 'string') || (d.type === 'flag' && (d.min !== 0 || d.max !== 1))) throw 0;
    if (blank(d.name)) bad(id, '지표 이름을 적어 주세요.');
    else if ([...STAT].some(([k, x]) => k !== id && (x.name === d.name || (k === 'balance' && d.name === '가진 돈')))) bad(id, `「${d.name}」 이름을 쓰는 지표가 또 있어요. 이름을 바꿔 주세요.`);
    if (d.min > d.max) bad(id, '가장 작은 값이 가장 큰 값보다 커요.');
    else if (d.init < d.min || d.init > d.max) bad(id, '처음 값이 가장 작은 값과 가장 큰 값 사이에 있어야 해요.');
  });
  each(maps, (id, m) => {
    if (!id.startsWith('m.') || !m.lanes.every((l) => !blank(l))) throw 0;
    if (blank(m.name)) bad(id, '맵 이름을 적어 주세요.');
    if (!m.lanes.length) bad(id, '맵에 가지를 하나는 만들어 주세요.');
  });

  // ── 새 이벤트
  /** 「멤버마다 하나씩」(for)은 멤버별로 펼친 꼴을 하나씩 본다. 'me' = 그 멤버 */
  const as = (e, m) => {
    const c = JSON.parse(JSON.stringify(e, (k, v) => (v === 'me' && ['who', 'in', 'room'].includes(k) ? m : v)));
    if (c.who) c.who = c.who.map((x) => (x === 'me' ? m : x));
    return c;
  };
  const usesMe = (e) => e.who?.includes('me') || /"(who|in|room)":"me"|\{@me[}:]|\{@[^{}]*:me[}:]/.test(JSON.stringify(e));
  /** 글 속 { } 칸: {이름} · {그룹} · {@T01} · {@me} · {@지표:누구}, 뒤에 조사 「:은/는」 */
  const braces = (id, e, text) => {
    const me = () => e.for || bad(id, '「이 멤버」는 「멤버마다 하나씩」 이벤트에서만 쓸 수 있어요. 다른 멤버를 골라 주세요.'), inTeam = (c, m) => !!c && (c.all ? c.all.some((x) => inTeam(x, m)) : c.in === m && !c.not);
    const rest = text.replace(/\{([^{}]*)\}/g, (_, inner) => {
      const key = inner.replace(/:[^:]*\/[^:]*$/, '');
      if (key === '이름' || key === '그룹') return '';
      if (!key.startsWith('@')) { bad(id, '글에 넣을 수 없는 { } 칸이 있어요. 「값 · 이름 넣기」로 다시 넣어 주세요.'); return ''; }
      const [a, who] = key.slice(1).split(':');
      if (who === undefined) { if (a === 'me') me(); else if (!onTeam(a)) bad(id, '없는 멤버를 가리키고 있어요. 다른 멤버를 골라 주세요.'); return ''; }
      const d = STAT.get(a);
      if (who === 'me') me();
      pick(id, { stat: a, who: who === 'me' && d?.who === 'member' ? TEAM[0] : who });
      onlyCond(id, a);
      if (d?.type === 'flag') bad(id, `「${d.name}」 지표는 켜짐 · 꺼짐이라 글에 넣을 수 없어요. 글에서 빼 주세요.`);
      if (onTeam(who) && !inTeam(e.cond, who)) bad(id, '멤버의 값을 글에 넣었어요. 팀을 떠나면 어색하니 「팀에 있는지」 조건을 넣어 주세요.', true);
      return '';
    });
    if (/[{}]/.test(rest)) bad(id, '글에 닫히지 않은 { } 칸이 있어요. 괄호를 맞춰 주세요.');
  };
  const one = (id, e) => {
    if (!id.startsWith('e.') || !KINDS.includes(e.kind) || !e.cmds.every((c) => ['say', 'ask', 'set', 'if'].includes(c.c))) throw 0;
    const all = asks(e), top = e.cmds.filter((c) => c.c === 'say'), says = [...top, ...all.flatMap((o) => o.list ?? [])], room = e.room ?? e.who?.[0];
    // 지표와 조건 분기만 있는 장면은 화면 없이 지나가는 이벤트라 글이 없어도 된다
    if (!says.length ? all.length || e.kind !== '장면' || !e.cmds.length : says.every((c) => blank(c.text))) bad(id, '글이 하나도 없어요. 글을 적어 주세요.');
    else if (says.some((c) => blank(c.text))) bad(id, '빈 글이 있어요. 글을 적거나 지워 주세요.');
    if (blank(e.title)) bad(id, '제목을 적어 주세요.');
    if (says.some((c) => c.who === 'all') || e.who?.includes('all')) bad(id, '「모든 멤버」는 지표 바꾸기에서만 쓸 수 있어요. 다른 사람을 골라 주세요.');
    if (all.length && (e.kind === 'PULSE' || e.kind === '메일')) bad(id, `${e.kind}에는 답 고르기를 넣을 수 없어요. 답 고르기를 빼 주세요.`);
    if (e.kind === 'PULSE' && top.length && !onTeam(top[0].who)) bad(id, 'PULSE의 첫 글은 멤버가 올려야 해요. 말하는 사람을 멤버로 바꿔 주세요.');
    if (e.kind === 'LINK' && room !== 'group' && !onTeam(room)) bad(id, '어느 LINK 방으로 보낼지 골라 주세요.');
    if (all.some((o) => blank(o.label))) bad(id, '이름이 빈 답이 있어요. 답을 적어 주세요.');
    if (new Set(all.map((o) => o.id)).size < all.length) bad(id, '서로 구별되지 않는 답이 있어요. 하나를 지우고 다시 만들어 주세요.');
    if (gos(e).some((x) => !EV.has(x))) bad(id, '지운 이벤트로 이어져요. 이어지는 이벤트를 다시 골라 주세요.');
    for (const to of gos(e)) { const need = EV.get(to)?.for; if (need && !(EV.get(id).for?.every((m) => need.includes(m)))) bad(id, `「${EV.get(to).title}」에는 이 이벤트의 멤버 것이 없어요. 만들 멤버를 맞추거나 다른 이벤트를 골라 주세요.`); }
    cond(id, e.cond);
    checkPeriod(id, e.cond);
    const r = days[id];
    if (e.cond && r?.day !== undefined && !(r.until > r.day)) bad(id, '조건이 안 맞으면 이 이벤트는 안 나와요.', true);
    for (const c of says) cond(id, c.only);
    for (const o of all) { cond(id, o.if); if (o.fx) answer(id, o.fx); }
    for (const c of e.cmds) {
      if (c.c === 'set') set(id, c);
      if (c.c === 'ask' && c.opts.length < 2) bad(id, '답이 하나뿐이에요. 답을 두 개 이상 만들어 주세요.');
      else if (c.c === 'ask' && c.opts.length > 4) bad(id, '답은 네 개까지예요. 답을 줄여 주세요.');
      else if (c.c === 'ask' && c.opts.every((o) => o.if)) bad(id, '모든 답에 조건이 있어요. 언제나 고를 수 있는 답을 하나는 남겨 주세요.');
      if (c.c !== 'if') continue;
      // 조건 갈래만 있으면 지표가 없어도 된다
      if (c.stat !== undefined || c.arms.some((a) => !a.if && a.min !== undefined)) pick(id, c);
      const why = levelWhy(c.stat, ...c.arms.filter((a) => !a.if && a.min !== undefined).map((a) => a.min));
      if (why) bad(id, why);
      for (const a of c.arms) if (a.if) cond(id, a.if);
      // 위에서부터 첫 갈래로 가므로 값 갈래는 큰 값이 먼저, 「그 밖」은 맨 끝이어야 한다
      const plain = c.arms.filter((a) => !a.if);
      if (plain.some((a, i) => i && !((a.min ?? -Infinity) < (plain[i - 1].min ?? -Infinity)))) bad(id, '조건 분기에 갈 수 없는 갈래가 있어요. 큰 값부터 차례로 놓아 주세요.');
      if (c.arms.slice(0, -1).some((a) => !a.if && a.min === undefined)) bad(id, '「그 밖」 갈래는 맨 끝에 놓아 주세요.');
    }
  };
  each(events, (id, e) => {
    guest = e.bond?.who;
    if (e.bond && (!/^T(0[1-9]|1\d|2[0-4])$/.test(guest) || ![0, 1, 2, 3, 4].includes(e.bond.stage) || e.for || !e.who?.includes(guest))) bad(id, '관계 이벤트의 멤버와 단계(0~4)를 다시 골라 주세요.');
    if (id.includes('@')) bad(id, '이벤트 번호에는 @를 쓸 수 없어요. 새 이벤트로 다시 만들어 주세요.');
    const says = e.cmds.flatMap((c) => (c.c === 'say' ? [c] : (c.opts ?? []).flatMap((o) => [o, ...(o.list ?? [])])));
    for (const t of says.flatMap((c) => [c.text, c.label, ...Object.values(c.by ?? {})])) if (typeof t === 'string') braces(id, e, t);
    // 펼치기 전 꼴로 본다(「이 멤버」와 그 멤버를 견주는 것은 된다)
    JSON.stringify(e, (k, v) => { if (v?.cmp && v.stat === v.to?.stat && v.who === v.to?.who) bad(id, SELF); return v; });
    if (e.for === undefined) {
      if (usesMe(e)) bad(id, '「이 멤버」는 「멤버마다 하나씩」 이벤트에서만 쓸 수 있어요. 다른 멤버를 골라 주세요.');
      if (says.some((c) => c.by)) bad(id, '멤버별 글은 「멤버마다 하나씩」 이벤트에서만 쓸 수 있어요. 멤버별 글을 빼 주세요.');
      return one(id, e);
    }
    if (!e.for.length) return bad(id, '만들 멤버를 한 명 이상 골라 주세요.');
    if (new Set(e.for).size < e.for.length) bad(id, '만들 멤버에 같은 멤버가 두 번 들어 있어요. 하나를 빼 주세요.');
    if (e.for.some((m) => !onTeam(m))) return bad(id, '없는 멤버를 가리키고 있어요. 다른 멤버를 골라 주세요.');
    if (says.some((c) => Object.entries(c.by ?? {}).some(([m, t]) => !e.for.includes(m) || blank(t)))) bad(id, '만들 멤버가 아닌 멤버의 글이 있거나 빈 멤버별 글이 있어요. 멤버별 글을 다시 적어 주세요.');
    if (e.for.length > 1 && e.cmds.flatMap((c) => (c.c === 'say' ? [c] : (c.opts ?? []).flatMap((o) => o.list ?? []))).some((c) => c.who === 'me' && !c.by)) bad(id, '멤버별 말투를 확인해 주세요.', true);
    for (const m of e.for) one(id, as(e, m));
  });
  // 어느 갈래로 가도 저나 서로에게 돌아오기만 하는 이벤트. 끝까지 갈 수 있는 것부터 거꾸로 채운다
  const kind = (id) => EV.get(id)?.kind, ends = new Set();
  const leaves = (id, go) => ends.has(go) || kind(go) !== kind(id); // 종류가 다르면 이번 것은 끝나고 따로 나온다
  const walk = (id) => {
    for (const c of EV.get(id).cmds) {
      const ways = c.c === 'ask' ? c.opts : c.c === 'if' ? c.arms : [];
      if (ways.some((w) => w.go && leaves(id, w.go))) return true;
      if (ways.length && ways.every((w) => w.go) && (c.c === 'ask' || (ways.at(-1).min === undefined && !ways.at(-1).if))) return false;
    }
    return true;
  };
  const sound = Object.keys(events).filter((id) => !broken.has(id)), next = new Set(sound.flatMap((id) => gos(events[id])));
  for (let n = -1; n < ends.size;) { n = ends.size; for (const id of sound) if (!ends.has(id) && walk(id)) ends.add(id); }
  for (const id of sound) {
    if (!ends.has(id)) bad(id, '어느 갈래로 가도 되돌아와서 끝나지 않아요. 끝나는 갈래를 하나 만들어 주세요.');
    // 다른 이벤트에서 넘어온 것은 앞의 글이 있다
    if (!next.has(id) && events[id].cmds.find((c) => c.c === 'say' || c.c === 'ask')?.c === 'ask') bad(id, '답보다 먼저 나오는 글이 한 줄은 있어야 해요.');
    if (!Object.hasOwn(days, id) && !next.has(id)) bad(id, '아직 어디에도 놓지 않아서 게임에 나오지 않아요.', true);
  }

  // ── 자리 · 시작값 · 있던 이벤트에 더한 것
  const tool = (id) => (id.startsWith('e.') ? id : 'TUT/' + id);
  each(days, (id, r) => {
    const own = id.startsWith('e.'), { day, until = day, time = '00:00', order = 0 } = r;
    if (!SPOTS.includes(r.spot) || !(day === undefined ? own : Number.isInteger(day) && day >= 0 && until >= day) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || !num(order)) throw 0;
    if (own ? !EV.has(id) : old && !old.has(tool(id))) bad(tool(id), '지운 이벤트가 맵에 남아 있어요. 맵에서 빼 주세요.');
    if (r.map !== undefined && !AREAS.includes(r.map) && !Object.hasOwn(maps, r.map)) bad(tool(id), '지운 맵에 놓여 있어요. 다른 맵을 골라 주세요.');
    const home = SEAT.get(id), at = tool(id);
    if (home) {
      if (!!r.send !== home.send) bad(at, '화면으로 볼지 LINK · 메일로 보낼지는 바꿀 수 없어요.');
      if (LOCK[id]) { if (day !== home.day || r.until !== home.until || r.spot !== home.spot) bad(at, '옮길 수 없는 장면이에요. ' + LOCK[id]); }
      else {
        if (band(day) !== band(home.day)) bad(at, '설정된 기간 안에서만 옮길 수 있어요. ' + ['첫 주 장면은 첫 주 안에서만 옮길 수 있어요.', '2~8주 장면은 2주부터 8주 사이에서만 옮길 수 있어요.', '9주 뒤 장면은 9주 뒤에만 놓을 수 있어요.'][band(home.day)]);
        else if (band(day) === 0 && day > 3) bad(at, '설정된 기간 안에서만 옮길 수 있어요. 첫 주 장면은 월~목에만 놓을 수 있어요.');
        if ((r.spot === 'side') !== (home.spot === 'side')) bad(at, home.spot === 'side' ? '외부 이야기 장면은 「밤의 외부 이야기」에만 놓을 수 있어요.' : '이 장면은 「밤의 외부 이야기」에 놓을 수 없어요.');
      }
      if ((SPLIT.includes(id) && blank(r.title)) || (!blank(r.title) && r.time === undefined)) bad(at, '이 장면은 제목과 시각이 있어야 해요.');
    }
    if (LOCK[id]) return;
    if (day % 7 > 4 && ['start', 'noon', 'end'].includes(r.spot)) bad(at, '주말에는 연습이 없어서 아침이나 밤에만 놓을 수 있어요.');
    const [name, from, to] = HOURS[r.spot];
    if (r.time !== undefined && (r.time < from || r.time > to)) bad(at, `${name} 시각은 ${from}~${to} 사이로 적어 주세요.`);
  }, tool);

  // ── 앞뒤 순서. 한 날 안에서는 시간대, order(없으면 표에서 몇 번째인지 × 10) 순이다
  const rows = Object.entries(days).flatMap(([id, r], i) => (Number.isInteger(r?.day) ? [{ id, r, at: [r.day, SPOTS.indexOf(r.spot), r.order ?? (i + 1) * 10, i] }] : []))
    .sort((a, b) => a.at[0] - b.at[0] || a.at[1] - b.at[1] || a.at[2] - b.at[2] || a.at[3] - b.at[3]);
  const nth = new Map(rows.map((x, i) => [x.id, i])), titleOf = (id) => days[id].title ?? events[id]?.title ?? id;
  for (const [id, before] of Object.entries(AFTER)) for (const b of before) if (nth.get(b) > nth.get(id)) bad(tool(id), `「${titleOf(b)}」 다음에 나와야 해요.`);
  const last = new Map(); // 같은 날 같은 시간대에서 앞에 나온 가장 늦은 시각
  for (const { id, r } of rows) {
    if (r.send || typeof r.time !== 'string') continue;
    const key = r.day + r.spot, was = last.get(key);
    if (was && r.time < was.time) bad(tool(id), `앞에 나오는 「${titleOf(was.id)}」(${was.time})보다 이른 시각이에요. 시각이나 순서를 바꿔 주세요.`);
    else last.set(key, { id, time: r.time });
  }
  each(start, (who, row) => {
    for (const [stat, v] of Object.entries(row)) {
      const d = pick(who, { stat, who });
      onlyCond(who, stat);
      if (!num(v)) throw 0;
      if (d && (v < (d.min ?? 0) || v > (d.max ?? Infinity))) bad(who, `「${d.name}」 처음 값이 넣을 수 있는 범위를 벗어났어요.`);
    }
  });
  for (const p of crowded(marks, range)) bad(p.key, p.text, p.soft);
  each(marks, (key, m) => {
    const ev = key.slice(0, key.lastIndexOf('#'));
    if (!ev) throw 0;
    ref(key, { ev });
    if (m.at !== undefined) {
      const { day, until = day } = m.at, whole = (n) => Number.isInteger(n) && n >= 0 && n <= 755; // 108주
      if (move && !move.includes(ev) || key !== ev + '#main') bad(key, '아직 옮길 수 없는 이벤트예요. 옮긴 것을 빼 주세요.');
      if (!whole(day) || !whole(until) || until < day) bad(key, '옮긴 날이 맞지 않아요. 1~108주차 안에서, 끝은 시작 뒤로 골라 주세요.');
      else if (range?.[ev] && !fits(range[ev], day, m.at.until)) bad(key, '설정된 기간 안에서만 옮길 수 있어요. ' + range[ev].why);
      else if (m.at.until - day + 1 < range?.[ev]?.min) bad(key, range[ev].minWhy);
    }
    if (m.limits !== undefined && !validLimits(key,m.limits)) bad(key, "원래 지표 조건과 주차별 등급을 확인해 주세요.");
    cond(key, m.if);
    checkPeriod(key, m.if, m.at);
    if (m.if && LOCK[ev.slice(4)] && ev.startsWith('TUT/')) bad(key, '조건을 걸 수 없는 장면이에요. ' + LOCK[ev.slice(4)]);
    for (const [ans, l] of Object.entries(m.fx ?? {})) {
      if (l.length && deaf(ev, ans, key.slice(ev.length + 1))) bad(key, ans ? '게임이 이 답을 따로 적지 않아서 지표를 더할 수 없어요. 그 지표를 빼 주세요.' : '게임이 이 이벤트를 다 본 것을 따로 적지 않아서 「다 보면」 지표를 더할 수 없어요. 그 지표를 빼 주세요.');
      ref(key, { ev, ...(ans ? { ans } : {}) }); answer(key, l);
    }
  });
  each(lines, (id, l) => {
    ref(tool(id), { ev: tool(id) });
    if (!l.every((x) => !blank(x.at) && x.add.every((t) => typeof t === 'string'))) throw 0;
    const only = (t) => /^〔.+?〕/.exec(t)?.[0] ?? '', reply = (t) => t.slice(only(t).length).startsWith('▸ ');
    for (const { at, add } of l) {
      if (at.slice(only(at).length) === '(오늘 기록)') bad(tool(id), '그날 기록이 들어가는 줄은 고칠 수 없어요.');
      if (reply(at) ? !(add.length === 1 && reply(add[0])) : add.some(reply)) bad(tool(id), '답은 빼거나 새로 만들 수 없고, 다른 답으로만 바꿀 수 있어요.');
      if (reply(at) && add.some((t) => /[{}]/.test(t))) bad(tool(id), '답 이름에는 { }를 넣을 수 없어요. 지표는 답 아래에서 더해 주세요.');
      if (add.some((t) => only(t) && only(t) !== only(at))) bad(tool(id), '줄이 나오는 조건은 바꿀 수 없어요.');
    }
  }, tool);
  // ── 타임라인의 막힘(툴 화면과 같은 함수). 새 이벤트가 낀 것만 본다: 있던 장면끼리의 겹침은 게임에 원래 있던 것이다
  try {
    const items = Object.entries(days).flatMap(([key, row]) => {
      const e = events[key], id = e || key.includes('/') || key.startsWith('e.') ? key : 'TUT/' + key;
      if (!Number.isInteger(row?.day) || (!e && key.startsWith('e.'))) return [];
      const v = e ? { ...e, id, own: true } : { id, title: row.title ?? id, who: [] };
      return [{ v, t: timing(v, row) }];
    });
    for (const b of blockers(items, (m) => TEAM_NAME[m] ?? m)) if (b.ids.some((id) => Object.hasOwn(events, id))) bad(b.ids[1], blockText(b));
  } catch { /* 모양이 틀린 자료는 위에서 알렸다 */ }
  return out;
}

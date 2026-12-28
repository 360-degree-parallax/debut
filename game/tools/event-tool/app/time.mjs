// 이벤트가 언제 나오는지 읽고 옮기는 셈. 화면 · 저장을 건드리지 않는 순수 함수만 둔다.
// 행 = data/event-days.json의 한 줄, v = 툴의 이벤트, t = timing()의 결과, items = [{ v, t }].

export const LAST_DAY = 755; // 108주
export const CHANNELS = ['본편', '활동', 'PULSE', 'LINK', 'POST', '돌발', '서브'];
/** 화면에 적는 종류 이름. 저장 값 · 거르기 값 · 클래스는 CHANNELS 그대로다 */
export const chName = (ch) => (ch === '본편' ? 'STORY' : ch === '활동' ? 'WORK' : ch);
export const SPOTS = { morning: '아침', start: '연습 전', noon: '점심', end: '연습 끝', night: '밤', side: '외부 이야기' };
/** 분을 안 적은 연락이 그 칸에서 가는 시각(분). src/core/event-run.ts의 AT와 같다 */
export const AT = { morning: 480, start: 600, noon: 720, end: 1080, night: 1140, side: 1140 };
/** 툴이 시각 칸에 처음 적어 주는 값. AT과 같은 시각이다 */
export const CLOCK = { morning: '08:00', start: '10:00', noon: '12:00', end: '18:00', night: '19:00', side: '19:00' };
/** 칸마다 적을 수 있는 시각. check-db.mjs의 HOURS와 같다 */
export const HOURS = { morning: ['06:00', '11:59'], start: ['08:00', '10:59'], noon: ['11:00', '14:59'], end: ['15:00', '18:00'], night: ['18:00', '23:59'], side: ['18:00', '23:59'] };
/** 예상 읽는 시간의 가정: 1분에 500자 */
export const CHARS_PER_MINUTE = 500;
/** 하루에 답할 것이 이보다 많으면 알린다 */
export const BUSY_ANSWERS = 5;

const WEEK = '월화수목금토일';
const dayText = (d) => `${Math.floor(d / 7) + 1}주 ${WEEK[d % 7]}`;
const weekend = (d) => d % 7 > 4;
export const toMinute = (time) => { const m = /^(\d{1,2}):(\d{2})$/.exec(time ?? ''); return m ? +m[1] * 60 + +m[2] : null; };
export const toTime = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
const inHours = (spot, time) => !!HOURS[spot] && time >= HOURS[spot][0] && time <= HOURS[spot][1];

// ── 채널 ──
const LINKS = ['LINK', '단톡', '전화'];
export function channelOf(v) {
  if (!v.own && v.area === '돌발') return '돌발';
  if (v.kind === 'PULSE') return 'PULSE';
  if (LINKS.includes(v.kind)) return 'LINK';
  if (v.kind === '메일' || v.id.startsWith('POST/')) return 'POST';
  if (v.kind === '업무' || v.kind === '결과' || v.area === '활동' || v.area === '업무') return '활동';
  if (v.area === '본편') return '본편';
  if (v.kind === '알림') return v.area === 'PULSE' ? 'PULSE' : '활동';
  return '서브';
}

// ── 언제 ──
const FIXED_WHY = '게임이 정한 때에 나와서 자리를 못 옮겨요.';
const CHAIN = /^(다음 날|답한 |앞 |두 글|소식이 나온|바로 이어)/;
/** lock = 못 옮기는 까닭(app.js의 lockText). 되면 '' */
export function timing(v, row, lock, at, range) {
  const send = row ? !!row.send || !!v.own && v.kind !== '장면' : v.kind !== '장면' && ['LINK', 'PULSE', 'POST'].includes(channelOf(v));
  // at = marks의 at(날만 옮기는 있던 이벤트): undefined = 그런 것이 아님, null = 옮길 수 있는데 아직 안 옮김
  const edit = !lock && (!!v.own || !!row || at !== undefined);
  const why = edit ? undefined : lock || FIXED_WHY;
  const out = (how, day, until, spot, minute, from) => ({ how, day, until, spot, minute, from, send, edit, ...(why ? { why } : {}), ...(range ? { range } : {}) });
  if (row) {
    const day = row.day ?? null, until = day === null ? null : row.until ?? day, minute = toMinute(row.time);
    return out(day === null ? 'cond' : until > day ? 'period' : 'main', day, until, row.spot ?? null, minute, minute !== null ? 'time' : row.spot ? 'spot' : null);
  }
  if (at) return { ...out(at.until > at.day ? 'period' : 'cond', at.day, at.until ?? at.day, null, null, null), moved: at.until === undefined ? 'from' : 'span' };
  // 자리 표에 없는 것: 새 이벤트는 아직 안 놓았거나 이어지는 것, 있던 것은 뽑아 온 설명만 안다
  const text = /(?<!\d)([01]?\d|2[0-3]):([0-5]\d)/.exec(v.own ? '' : v.when ?? '');
  const minute = text ? +text[1] * 60 + +text[2] : null, from = text ? 'text' : null;
  const [a, b] = v.day ?? [], day = a ?? null, until = day === null ? null : b === undefined ? day : b;
  if (v.own) return out(v.when === '바로 이어서 나와요' ? 'chain' : 'none', null, null, null, null, null);
  if (v.old) return out('none', day, until, null, minute, from);
  const how = CHAIN.test(v.when ?? '') ? 'chain' : day !== null && until !== null && until > day ? 'period' : day !== null && until === day && !v.cond ? 'main' : 'cond';
  return { ...out(how, day, until, null, minute, from), ...(at === null ? { guess: true } : {}) }; // guess = 날이 설명에서 뽑은 것
}

// ── 옮기기 ──
/** 분에 맞는 칸. 지금 칸에 들어가면 그대로 */
function spotFor(minute, now, day) {
  const time = toTime(minute), off = day !== undefined && weekend(day);
  if (inHours(now, time) && !(off && ['start', 'noon', 'end'].includes(now))) return now;
  if (minute >= 1080) return 'night';
  if (off || minute < 600) return 'morning';
  return minute < 660 ? 'start' : minute < 900 ? 'noon' : 'end';
}
/**
 * to = { day?, spot?, minute?, until? }. 없는 칸은 그대로, null은 지운다(day null = 조건). 새 행을 돌려주고 order · map 등은 건드리지 않는다.
 * 분이 0~1439를 벗어나면 날이 넘어간다. 108주를 넘는지는 check가 본다.
 */
export function move(row, to) {
  const out = { spot: 'night', ...row };
  let { day, minute } = to;
  if (typeof minute === 'number' && (minute < 0 || minute > 1439)) {
    const base = day ?? out.day;
    if (base !== undefined && base !== null) day = base + Math.floor(minute / 1440);
    minute = ((minute % 1440) + 1440) % 1440;
  }
  if (day === null) { delete out.day; delete out.until; }
  else if (day !== undefined) {
    // 기간은 길이를 지킨다
    if (to.until === undefined && out.day !== undefined && out.until !== undefined) out.until = day + out.until - out.day;
    out.day = day;
  }
  if (to.until === null || to.until !== undefined && to.until === out.day) delete out.until;
  else if (to.until !== undefined && out.day !== undefined) out.until = to.until;
  if (minute === null) delete out.time;
  else if (minute !== undefined) {
    out.time = toTime(minute);
    if (to.spot === undefined) out.spot = spotFor(minute, out.spot, out.day);
  }
  if (to.spot !== undefined) out.spot = to.spot;
  return out;
}
/** 적은 분이 칸과 안 맞으면 까닭. 이대로는 저장 검사(check-db.mjs)를 지나지 못한다 */
export function offHours(row) {
  if (!row?.time || inHours(row.spot, row.time)) return '';
  const [from, to] = HOURS[row.spot] ?? ['06:00', '23:59'];
  return `${SPOTS[row.spot] ?? '이 칸'} 시각은 ${from}~${to} 사이여야 저장할 수 있어요.`;
}
/**
 * 그 날(부터 · 까지)이 범위(move/range.mjs · 본편의 {from, to}) 밖이면 까닭. 기한이 없으면 범위 끝까지 본다.
 * 까닭 없는 범위(본편)는 시작 날만 본다. check-db.mjs의 fits와 같다
 */
export function rangeWhy(range, day, until) {
  if (!range) return '';
  const { from, to, days, need, every, why, min, minWhy } = range, end = Math.min(until ?? to, to);
  const ok = day >= from && day <= to && !(why && until > to) && (!days || days.includes(day % 7))
    && (!need && !every || Array.from({ length: Math.min(end - day, every?.[0] ?? 6) + 1 }, (_, i) => day + i).some((d) => (!need || need.includes(d % 7)) && (!every || d % every[0] >= every[1])));
  if (!ok) return `설정된 기간 안에서만 옮길 수 있어요.${why ? ' ' + why : ''}`;
  return until - day + 1 < min ? minWhy : ''; // 기한이 없으면 통과
}
/**
 * 옮길 수 없으면 까닭, 되면 ''. place = place.mjs의 placeOf(v, all): 고정형 · 종속형 · 아직 못 옮기는 것과 옮길 수 있는 범위를 막는다.
 * 시간대만 바꿔 분과 어긋나는 것은 막지 않고 offHours로 알린다
 */
export function check(row, to, place) {
  if (place && (place.type !== 'free' || place.why)) return place.why ?? place.tip;
  const next = move(row, to), { day, until = day } = next;
  const outside = day !== undefined ? rangeWhy(place?.range, day, next.until) : '';
  if (outside) return outside;
  if (day !== undefined) {
    if (!Number.isInteger(day) || day < 0 || day > LAST_DAY) return '1주 월요일부터 108주 일요일까지만 놓을 수 있어요.';
    if (!Number.isInteger(until) || until < day) return '끝나는 날이 시작보다 빨라요.';
    if (until > LAST_DAY) return '끝나는 날이 108주를 넘어요. 더 앞으로 놓아 주세요.';
    // 기간은 평일에도 나올 수 있지만 저장 검사는 시작 날을 본다
    if (weekend(day) && ['start', 'noon', 'end'].includes(next.spot)) return '주말에는 연습이 없어서 아침이나 밤에만 놓을 수 있어요.';
  } else if (to.until !== undefined && to.until !== null) return '시작하는 날을 먼저 정해 주세요.';
  if (to.spot !== undefined && !HOURS[to.spot]) return '없는 시간대예요.';
  if (to.minute !== undefined && next.time !== undefined && !inHours(next.spot, next.time)) {
    return day !== undefined && weekend(day) ? '주말에는 06:00~11:59나 18:00~23:59만 적을 수 있어요.' : offHours(next) || '06:00~23:59 사이로 적어 주세요.';
  }
  return '';
}

// ── 주간표 · 하루 ──
function between(items, start, end) {
  const cards = [], bands = [], open = [];
  for (const item of items) {
    const { how, day, until } = item.t;
    if (how === 'none' || how === 'chain' && day === null) continue;
    if (day === null) { open.push(item); continue; }
    if (day > end || until !== null && until < start) continue;
    if (until === day) cards.push(item);
    else if (until !== null && until - day <= 6) bands.push(item);
    else open.push(item);
  }
  const at = ({ t }) => t.day * 1440 + (t.minute ?? AT[t.spot] ?? 1440);
  cards.sort((a, b) => at(a) - at(b));
  bands.sort((a, b) => at(a) - at(b));
  return { cards, bands, open };
}
export const onDay = (items, day) => between(items, day, day);
/** week = 1~108 */
export const inWeek = (items, week) => between(items, week * 7 - 7, week * 7 - 1);

// ── 글과 답 ──
const asks = (v) => (v.pages ? v.pages.some((p) => p.list?.some((c) => c.c === 'ask')) : !!v.beats?.some((b) => b.ask?.length));
function letters(v) {
  const size = (l) => (l ?? []).reduce((n, x) => n + (Array.isArray(x) ? x[1]?.length ?? 0 : x.c === 'ask' ? choice(x.opts) : x.text?.length ?? 0), 0);
  // 답은 고르기 글 모두와, 가장 긴 이어지는 말 하나를 읽는다
  const choice = (opts) => (opts ?? []).reduce((n, o) => n + (o.label?.length ?? 0), 0) + Math.max(0, ...(opts ?? []).map((o) => size(o.list ?? o.lines)));
  return v.pages ? v.pages.reduce((n, p) => n + size(p.list), 0) : (v.beats ?? []).reduce((n, b) => n + size(b.lines) + size(b.after) + (b.ask ? choice(b.ask) : 0), 0);
}
/** must = 날을 정한 것(메인) 수 */
export function load(items) {
  let must = 0, answers = 0, chars = 0;
  for (const { v, t } of items) {
    if (t.how === 'main') must++;
    if (asks(v)) answers++;
    chars += letters(v);
  }
  return { count: items.length, must, answers, minutes: Math.ceil(chars / CHARS_PER_MINUTE) };
}

// ── 타임라인 ──
/** 시간대의 시작. spotFor가 분을 가르는 자리와 같다(아침은 일과가 시작하는 07:00) */
export const BAND_START = { morning: 420, start: 600, noon: 660, end: 900, night: 1080, side: 1080 };
/** 예상 차례. at = [{ e: { t }, m }]. 장면은 시간대에 들어갈 때(같으면 참고 시각 차례), 연락 · 게시글은 그 시각이 지난 뒤 */
export function expected(at) {
  const key = ({ e, m }) => (e.t.send ? m : BAND_START[e.t.spot] ?? m);
  return [...at].sort((a, b) => key(a) - key(b) || a.e.t.send - b.e.t.send || a.m - b.m).map((it) => ({ ...it, when: key(it) }));
}
/** 같은 줄에서 겹치면 아래 칸으로. list = [{ m, e: { v } }]에 x · lane을 적고 칸 수를 돌려준다. x(분) → 자리, w = 카드 폭 */
export function stack(list, x, w, gap = 4) {
  const ends = [];
  for (const it of list.sort((a, b) => a.m - b.m || a.e.v.title.localeCompare(b.e.v.title, 'ko'))) {
    it.x = Math.min(x(it.m), x(1440) - w);
    let lane = ends.findIndex((end) => end <= it.x + 1);
    if (lane < 0) lane = ends.length;
    ends[lane] = it.x + w + gap; it.lane = lane;
  }
  return Math.max(1, ends.length);
}
/** stack 뒤에 max칸을 넘는 것은 마지막 칸에 개수로 묶는다. { shown, groups: [{ x, list }] } */
export function bundle(list, w, max) {
  const shown = [], groups = [];
  for (const it of list) {
    if (it.lane < max - 1) { shown.push(it); continue; }
    const g = groups.find((x) => it.x < x.x + w && it.x >= x.x);
    if (g) g.list.push(it); else groups.push({ x: it.x, list: [it] });
  }
  return { shown, groups };
}

// ── 타임라인 표: 막힘 · 바뀌는 수치 · 상황 ──
/** 시각 뒤의 「로 · 으로」 */
export const ro = (word) => (/[036]$/.test(word) ? '으로' : /[124578 9]$/.test(word) ? '로' : josa(word, '으로', '로'));
const RANKS = Object.keys(SPOTS);
const minuteOf = (t) => t.minute ?? AT[t.spot] ?? null;
/**
 * 저장을 막는 부딪침. items = [{ v, t }] 가운데 날이 하루로 정해진 것만 본다(종속형은 빼고 부른다). memberName(id) = 화면 이름.
 * kind 'member' = 같은 때 같은 멤버 장면, 'room' = 같은 방 같은 시각 LINK, 'order' = 앞 이벤트보다 먼저. 갈림(either)은 뺀다.
 * key는 「원래 있던 것」과 견주는 열쇠: 같은 짝이라도 날 · 때가 달라지면 새것이다
 */
export function blockers(items, memberName = (id) => id) {
  const out = [], days = new Map(), byId = new Map(items.map((x) => [x.v.id, x]));
  for (const x of items) if (x.t.how === 'main' && !x.v.old) (days.get(x.t.day) ?? days.set(x.t.day, []).get(x.t.day)).push(x);
  const add = (kind, a, b, day, at, text, more = {}) => out.push({ kind, ids: [a.v.id, b.v.id], day, key: [kind, ...[a.v.id, b.v.id].sort(), day, at].join('|'), text, ...more });
  for (const [day, list] of days) {
    const cells = new Map();
    const put = (k, x) => (cells.get(k) ?? cells.set(k, []).get(k)).push(x);
    for (const x of list) {
      if (!x.t.send) { if (x.t.spot) for (const who of cast(x.v)) put('member|' + x.t.spot + '|' + who, x); }
      else if (channelOf(x.v) === 'LINK' && roomOf(x.v) && minuteOf(x.t) !== null) put('room|' + minuteOf(x.t) + '|' + roomOf(x.v), x);
    }
    const seen = new Set();
    for (const [k, l] of cells) {
      const [kind, at, who] = k.split('|');
      for (let i = 0; i < l.length; i++) {
        for (let j = i + 1; j < l.length; j++) {
          const a = l[i], b = l[j], pair = kind + a.v.id + b.v.id;
          if (seen.has(pair) || either(a, b)) continue;
          seen.add(pair);
          const person = who === 'group' ? '단체' : memberName(who);
          add(kind, a, b, day, at, kind === 'member'
            ? `${SPOTS[at]}에 ${person}${josa(person, '이', '가')} 두 장면에 나와요`
            : `${person} 방 ${toTime(+at)}에 LINK가 둘이에요`);
        }
      }
    }
  }
  for (const item of items) {
    const { v, t } = item;
    if (t.how !== 'main' || v.old) continue;
    for (const link of links(v)) {
      const first = link.not ? undefined : byId.get(link.ev);
      if (!first || first === item || first.v.old || first.t.how !== 'main') continue;
      const a = first.t, early = t.day < a.day || t.day === a.day && (t.send && a.send ? minuteOf(t) !== null && minuteOf(a) !== null && minuteOf(t) < minuteOf(a)
        : !!t.spot && !!a.spot && RANKS.indexOf(t.spot) < RANKS.indexOf(a.spot));
      if (early) add('order', first, item, t.day, `${t.spot}.${t.minute}`, `${name(item)}${josa(item.v.title, '이', '가')} 앞 이벤트 ${name(first)}보다 먼저 놓였어요`);
    }
  }
  return out;
}

const FX = /^(?:(성공하면|실패하면|잘되면|실제 \d+시간 안에 답하면) )?([^·]{1,24}? [+−-]\d+(?:\.\d+)?(?:만원)?)(?:\s*\(.*\))?$/;
/** 지표 한 줄 글 → { body, note, tone: 'good'|'bad'|'mgr' }. 수치 글이 아니면 null. 경계심 · 크랙은 내려가야 좋다 */
export function readFx(text) {
  if (/^나 \S+ 경험$/.test(text)) return { body: text, note: '', tone: 'mgr' };
  const m = FX.exec(text);
  if (!m || /^(\d|지난|다른|결과)/.test(m[2])) return null;
  const body = m[2], note = m[1] ?? '';
  if (/^(나|매니저) /.test(body)) return { body, note, tone: 'mgr' };
  const down = /[−-]\d/.test(body), flip = /경계심|크랙/.test(body);
  return { body, note, tone: down === flip ? 'good' : 'bad' };
}
/**
 * 이벤트 하나에서 바뀌는 수치. pages = 툴의 쪽, words(o) = 답의 글들, say(c) = 덧셈 명령의 글.
 * sure = 어느 답이든 바뀜(채움), 아니면 답에 따라(점선). 여러 답의 값은 더하지 않고 같은 글은 한 번만. k · n = 답 n개 중 k개
 */
export function fxSummary(pages, words, say) {
  const out = new Map();
  const put = (f, sure, k, n) => {
    const key = f.note + f.body, was = out.get(key);
    if (!was) out.set(key, { ...f, sure, k, n });
    else if (sure) was.sure = true;
  };
  for (const p of pages ?? []) {
    for (const c of [...(p.list ?? []), ...(p.end ?? []).map((x) => ({ ...x, c: 'set' }))]) {
      if (c.c === 'set') { const f = readFx(say(c)); if (f) put(f, !p.cond); continue; }
      if (c.c !== 'ask' || !c.opts?.length) continue;
      const count = new Map();
      for (const o of c.opts) for (const f of new Map(words(o).map(readFx).filter(Boolean).map((f) => [f.note + f.body, f])).values()) {
        const hit = count.get(f.note + f.body) ?? count.set(f.note + f.body, { f, k: 0 }).get(f.note + f.body);
        hit.k++;
      }
      for (const { f, k } of count.values()) put(f, !p.cond && !f.note && k === c.opts.length, k, c.opts.length);
    }
  }
  return [...out.values()];
}

/**
 * 「상황 넣어 보기」: 조건이 맞는가. sit = { ans: { 이벤트id: 답id | '' (안 봄) }, stat: { '누구.지표': 수 } }.
 * → { ok: true | false | null(모름), why: [안 맞거나 모르는 마디] }. 글로만 적힌 조건은 모름
 */
export function possible(cond, sit) {
  if (!cond) return { ok: true, why: [] };
  if (cond.all || cond.any) {
    const list = (cond.all ?? cond.any).map((c) => possible(c, sit)), want = !cond.all;
    const hit = list.filter((x) => x.ok === want);
    const ok = hit.length ? want : list.some((x) => x.ok === null) ? null : !want;
    return { ok, why: ok === true ? [] : list.filter((x) => x.ok !== true).flatMap((x) => x.why) };
  }
  let ok = null;
  const from = cond.from ?? (cond.ev ? cond : null);
  if (from) {
    const got = sit.ans?.[from.ev.split('@')[0]];
    if (got !== undefined) ok = from.ans === undefined ? got !== '' : got === from.ans;
  } else if (cond.grade) {
    const got = sit.stat?.[`${cond.who}.${cond.stat}`];
    if (got !== undefined && sit.gradeMin) ok = got >= sit.gradeMin(cond);
  } else if (cond.stat && !cond.cmp) {
    const got = sit.stat?.[`${cond.who}.${cond.stat}`];
    if (got !== undefined) ok = (cond.min === undefined || got >= cond.min) && (cond.max === undefined || got <= cond.max);
  }
  if (ok !== null && cond.not) ok = !ok;
  return { ok, why: ok === true ? [] : [cond] };
}

/** 대사로 세는 것이 없는 이벤트의 글 수: 적은 글과 답 */
export function written(pages) {
  const deep = (list) => (list ?? []).reduce((n, c) => n + (c.gone ? 0 : (c.c === 'say' && c.text ? 1 : 0) + (c.opts ?? []).reduce((m, o) => m + (o.label ? 1 : 0) + deep(o.list), 0) + (c.arms ?? []).reduce((m, a) => m + deep(a.list), 0)), 0);
  return (pages ?? []).reduce((n, p) => n + deep(p.list), 0);
}
/** 표의 앞 이벤트 글: 앞 이벤트와 답을 나눠 읽히게. by = place.mjs가 적은 까닭 */
export function fromText(title, by) {
  const answer = /^「(.*)」[을를] 고르면$/.exec(by)?.[1];
  if (answer !== undefined) return `「${title}」에서 ‘${answer}’${josa(answer, '을', '를')} 고르면`;
  const tail = { '답을 고르면': '에서 답을 고르면', '앞 장면을 보면': ' 장면을 보면', '그 일이 있으면': ' 일이 있으면', '조건 갈래': '의 조건 갈래에서' }[by];
  return `「${title}」${tail ?? ' ' + by}`;
}
/** 저장 검사에 적는 막힘 한 줄. 툴과 check-db.mjs가 같은 글을 쓴다 */
export const blockText = (b) => `${Math.floor(b.day / 7) + 1}주 ${'월화수목금토일'[b.day % 7]}: ${b.text}. 타임라인에서 옮겨 주세요.`;
/** 지금의 부딪침에 원래 있던 것인지 표시 */
export const markOld = (now, base) => { const was = new Set(base.map((b) => b.key)); return now.map((b) => ({ ...b, old: was.has(b.key) })); };

// ── 시간 충돌 ──
/** 반드시 맞아야 하는 조건 마디(any 안은 뺀다) */
const needs = (c) => (!c ? [] : c.all ? c.all.flatMap(needs) : c.any ? [] : [c]);
const conds = (v) => [...needs(v.cond), ...needs(v.add)];
const links = (v) => conds(v).flatMap((c) => { const f = c.from ?? (c.ev ? c : null); return f ? [{ ev: f.ev.split('@')[0], beat: f.beat, ans: f.ans, not: !!c.not }] : []; });
/** 한쪽의 조건 때문에 함께 나올 수 없는가 */
function never(a, b) {
  const x = links(a), y = links(b);
  return x.some((p) => y.some((q) => p.ev === q.ev && p.beat === q.beat && (p.ans === q.ans ? p.not !== q.not : p.ans !== undefined && q.ans !== undefined && !p.not && !q.not)));
}
/** 하나가 「다른 하나를 안 봤을 때」만 나오는가 */
const without = (a, b) => links(a).some((p) => p.not && p.ev === b.id && p.ans === undefined && p.beat === undefined);
/** 같은 때를 두고 둘 가운데 하나만 나오는가(서로 다른 답 · 안 봤을 때의 대신) */
const either = (a, b) => never(a.v, b.v) || !!a.t.spot && a.t.spot === b.t.spot && (without(a.v, b.v) || without(b.v, a.v));
/** 앞서 봐야 하는(안 봄 조건은 뺀) 이벤트 id */
export const before = (v) => links(v).filter((p) => !p.not).map((p) => p.ev);
/** 반드시 맞아야 하는 조건이 있는가 */
export const conditional = (v) => conds(v).length > 0;
/** 받침에 맞는 조사. j(말, '이', '가') */
export function josa(word, a, b) {
  const c = [...String(word)].reverse().find((x) => /[가-힣0-9A-Za-z]/.test(x)) ?? '';
  const code = c.charCodeAt(0) - 0xac00;
  return code >= 0 && code <= 11171 ? (code % 28 ? a : b) : /[013678LMNRlmnr]/.test(c) ? a : b;
}
/**
 * 같은 날 같은 시간대에 놓인 둘의 갈림. kind 'fork' = 둘 중 하나만 나온다, 'check' = 이름이 같은데 갈리는지 알 수 없다(확인 필요).
 * 충돌이 아니라 화면 표시용이라 clashes와 따로 둔다
 */
export function forks(items) {
  const out = [], days = new Map();
  for (const item of items) {
    const { t, v } = item;
    if (t.how !== 'main' || v.old || !t.spot) continue;
    const k = t.day + '|' + t.spot + '|' + channelOf(v);
    (days.get(k) ?? days.set(k, []).get(k)).push(item);
  }
  for (const list of days.values()) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j], day = a.t.day, ids = [a.v.id, b.v.id];
        const pair = `「${a.v.title}」${josa(a.v.title, '과', '와')} 「${b.v.title}」`;
        if (either(a, b)) out.push({ level: 'fork', kind: 'fork', ids, day, text: `${pair}: 갈림이에요. 한 판에서는 하나만 나와요.` });
        else if (a.v.title === b.v.title) out.push({ level: 'check', kind: 'check', ids, day, text: `${pair}: 확인 필요해요. 둘 다 나오는지 여기서는 알 수 없어요.` });
      }
    }
  }
  return out;
}
const sure = (...list) => list.every(({ v }) => !conds(v).length);
const roomOf = (v) => {
  const who = (v.who ?? []).filter((x) => /^T\d+$/.test(x));
  return v.room ?? (v.kind === '단톡' ? 'group' : v.own || who.length === 1 ? (v.who ?? [])[0] : undefined);
};
const cast = (v) => (v.who ?? []).filter((x) => /^T\d+$/.test(x));
const name = ({ v }) => `「${v.title}」`;
const spotRank = (s) => Object.keys(SPOTS).indexOf(s);

/** 사람이 자리를 정할 수 있는 날(설명에서 뽑은 날은 아니다) */
const set = (t) => t.edit && !t.guess;
export function clashes(items) {
  const out = [], days = new Map(), byId = new Map(items.map((x) => [x.v.id, x]));
  const add = (level, kind, list, day, text) => out.push({ level, kind, ids: list.map((x) => x.v.id), day, text });
  for (const item of items) {
    const { t, v } = item;
    // 날 하나가 정해진 것만 겹침을 센다. 기간 · 조건은 어느 날에 나올지 모른다
    if (t.how === 'main' && !v.old) (days.get(t.day) ?? days.set(t.day, []).get(t.day)).push(item);
  }
  for (const [day, list] of days) {
    const when = dayText(day);
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j];
        // 둘 다 있던 것이고 못 옮기면 손쓸 것이 없다
        if (!set(a.t) && !set(b.t) || either(a, b)) continue;
        const [level, head] = sure(a, b) ? ['warn', ''] : ['info', '함께 나오면 '];
        if (a.t.send && b.t.send) {
          const room = roomOf(a.v);
          if (room && room === roomOf(b.v) && channelOf(a.v) === 'LINK' && channelOf(b.v) === 'LINK' && asks(a.v) && asks(b.v)) {
            add(level, 'room', [a, b], day, `${when}: ${head}같은 방에 답할 LINK가 둘이에요. ${name(a)}에 답해야 ${name(b)}${josa(b.v.title, '이', '가')} 이어질 수 있어요.`);
          }
        } else if (!a.t.send && !b.t.send && (a.v.own || b.v.own) && a.t.spot && a.t.spot === b.t.spot && cast(a.v).some((x) => cast(b.v).includes(x))) {
          add('info', 'member', [a, b], day, `${when} ${SPOTS[a.t.spot]}: ${head}같은 멤버의 장면 ${name(a)}, ${name(b)}${josa(b.v.title, '이', '가')} 있어요. 차례로 모두 나와요.`);
        }
      }
    }
    const open = list.filter((x) => asks(x.v) && sure(x));
    if (open.length > BUSY_ANSWERS) add('info', 'busy', open, day, `${when}: 답할 것이 ${open.length}개예요. 하루에 몰려 있어요.`);
  }
  for (const item of items) {
    const { v, t } = item;
    if (t.how === 'none' || v.old || t.day === null) continue;
    if (t.send && t.edit && t.how === 'main' && t.from === 'time') {
      if (weekend(t.day) && t.minute > AT.morning) add('info', 'early', [item], t.day, `${dayText(t.day)}: ${name(item)}${josa(item.v.title, '은', '는')} 주말이라 ${toTime(t.minute)}보다 일찍 갈 수 있어요.`);
      else if (t.minute >= 1080) add('info', 'early', [item], t.day, `${dayText(t.day)}: ${name(item)}${josa(item.v.title, '은', '는')} 일과가 일찍 끝나면 ${toTime(t.minute)}보다 먼저 갈 수 있어요.`);
    }
    for (const link of links(v)) {
      const before = link.not ? undefined : byId.get(link.ev);
      if (!before || before === item || before.t.day === null || before.t.how === 'none' || before.v.old || !set(t) && !set(before.t)) continue;
      const a = before.t, same = t.how === 'main' && a.how === 'main' && t.day === a.day;
      const early = t.until !== null && t.until < a.day || same && !t.send && !a.send && spotRank(t.spot) < spotRank(a.spot);
      if (early) add('warn', 'order', [before, item], t.day, `${name(item)}(${dayText(t.day)})${josa(item.v.title, '이', '가')} 앞서 봐야 하는 ${name(before)}(${dayText(a.day)})보다 먼저 놓였어요.`);
      else if (same && t.minute !== null && a.minute !== null && t.minute < a.minute) add('info', 'order', [before, item], t.day, `${dayText(t.day)}: ${name(item)}의 시각이 앞 이벤트 ${name(before)}보다 일러요.`);
    }
  }
  return out.sort((a, b) => a.day - b.day || (a.level === 'warn' ? -1 : 1) - (b.level === 'warn' ? -1 : 1));
}

// ── 발생 사유(예상) ──
const conditionText = (v) => conds(v).map((c) => c.t).filter(Boolean).join(' · ');
export function explain(v, t, near = []) {
  const out = [], add = (k, text) => out.push({ k, text });
  if (t.how === 'none') { add('기준', v.old ? '옛 저장에서만 나와요.' : '아직 어디에도 놓지 않았어요.'); return out; }
  const link = channelOf(v) === 'LINK', clock = t.minute === null ? null : toTime(t.minute);
  const when = t.day === null ? '' : t.until === null ? `${dayText(t.day)}부터` : t.until > t.day ? `${dayText(t.day)}~${dayText(t.until)}` : dayText(t.day);
  if (t.how === 'chain') add('예정', t.from === 'text' ? `앞 이벤트에 이어서 · 글에 적힌 시각 ${clock}` : '앞 이벤트에서 이어져 나와요.');
  else if (t.moved) add('예정', t.moved === 'from' ? `${dayText(t.day)}부터` : when);
  else if (t.from === 'text') add('예정', `${when} · 글에 적힌 시각 ${clock}`.replace(/^ · /, ''));
  else if (!t.spot) add('예정', when || '정한 날이 없어요.');
  else if (!t.send) add('예정', `${when || '조건이 맞는 날'} ${SPOTS[t.spot]} · 단계 진입${clock ? ` · 표시 ${clock}` : ''}`);
  else add('예정', `${when || '조건이 맞는 날'} ${clock ?? toTime(AT[t.spot])}이 지나면 도착해요.`);
  add('기준', t.moved ? `${t.moved === 'from' ? '이 날부터' : '이 기간에'} 조건이 맞으면 나올 수 있어요.` : !set(t) && !t.spot ? `자료에 적힌 설명이에요: ${v.when}` : t.how === 'main' ? '정한 날에 나와요.' : t.how === 'period' ? '기간 안에 조건이 맞는 첫날에 나와요.' : t.how === 'chain' ? '앞 이벤트가 넘겨줘요.' : '조건이 맞는 첫날에 나와요.');
  if (conds(v).length) add('조건', conditionText(v) || '조건이 맞아야 나와요.');
  if (t.spot && !t.send && ['start', 'noon', 'end'].includes(t.spot)) add('기다림', '연습 화면이 있는 날은 그 사이에, 없는 날은 밤에 차례로 읽어요.');
  if (t.send && link) {
    const room = roomOf(v), same = near.find((x) => x.v.id !== v.id && x.t.send && channelOf(x.v) === 'LINK' && asks(x.v) && room && roomOf(x.v) === room);
    add('기다림', same ? `같은 방의 ${name(same)}에 답하지 않았으면 답한 뒤에 가요.` : '같은 방에 답할 것이 있으면 답한 뒤에 가요.');
  } else if (!t.send && t.edit && t.how !== 'main' && v.own) add('기다림', '같은 멤버의 장면이 겹치면 다음에 맞는 칸으로 미뤄요.');
  if (set(t) && t.how !== 'chain') {
    if (t.how === 'period') add('마감', `${dayText(t.until)}이 지나면 안 나와요.${t.send && link ? ' 답을 기다리다 넘긴 것은 답한 뒤에 가요.' : ''}`);
    else if (t.how === 'main') add('마감', t.send ? '그날 못 가면 다음 날까지 보내요.' : '그날이 지나면 안 나와요.');
    else add('마감', '기한이 없어요.');
  }
  if (t.from === 'text') add('주의', '글에 적힌 시각이라 여기서 옮길 수 없어요.');
  if (t.send && t.edit && t.spot) {
    const at = t.minute ?? AT[t.spot];
    if (t.how === 'main' && weekend(t.day) && at > AT.morning) add('주의', '주말은 시계가 멈춰 있어 아침에 갈 수 있어요.');
    else if (at > AT.morning) add('주의', '밤 단계와 주말에는 이 시각 전에도 갈 수 있어요.');
  }
  if (t.spot && clock && !inHours(t.spot, clock) && t.edit) add('주의', offHours({ spot: t.spot, time: clock }));
  if (!t.edit) add('주의', t.why);
  return out;
}

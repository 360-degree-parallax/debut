// 1~8주 이벤트 배치 문법. 관리자 페이지(event-admin.html)와 명령(event-layout.mjs)이 같은 규칙을 쓴다.
//
//   {2주 금}                                  날. 다음 날이 나올 때까지 아래 줄이 모두 이 날이다
//   밤 18:30::어디까지 부탁드려도 돼요?         시간대 시각::장면 제목
//   밤 18:30::새 제목 @d2.junhee              @ID를 붙이면 제목도 고친다
//   # 메모                                    읽지 않는 줄
//
// 장면 줄 아래에 글을 적는다. 말은 「이름::말」, 지문은 이름 없이.
//   - 안준희::지금 있는 줄                     뺄 줄. 바로 아래에 + 를 적으면 그 줄로 바뀐다
//   + 안준희::새 줄
//   = 안준희::지금 있는 줄                     이 줄은 두고 뒤에 + 를 넣는다
//   > 안준희::형, 커피 드실래요?               새 장면의 글. 없는 제목 아래에 적으면 새 장면이 된다
//   > * 고르는 답                             답. 그 아래 > 는 고른 뒤 이어지는 글, > --- 부터는 다시 함께 나오는 글
//   > * 고르는 답 {표승재::호감도+2, 신뢰도+1}   고르면 바로 오르내리는 지표. 적은 만큼 그대로 한 번. {모두::체력+5}처럼 묶어도 된다
//                                             멤버는 호감도 · 신뢰도 · 경계심 · 체력 · 멘탈 · 의욕, 그룹은 인기 · 팬덤 · 여론, 나는 매니저 기술 이름
//   > {장소::사무실}                          배경. 연습실 · 사무실 · 계단
//   빼기::제목                                새로 넣었던 장면을 뺀다
//
// 적은 장면만 바뀐다. 안 적은 장면은 그대로다. 같은 시간대의 순서는 시각이 정한다.
export const WEEKDAYS = '월화수목금토일';
export const SLOTS = ['프롤로그', '첫 출근', '아침', '연습 전', '낮', '연습 끝', '밤', '조건', '월말'];
const LABEL = { 조건부: '조건', '월말 정산 후': '월말' };
export const HOURS = { 아침: ['06:00', '11:59'], '연습 전': ['08:00', '10:59'], 낮: ['11:00', '14:59'], '연습 끝': ['15:00', '17:59'], 밤: ['18:00', '23:59'], 조건: ['18:00', '23:59'] };
export const slotOf = (c) => LABEL[c.slot] ?? c.slot;
export const dayName = (d) => `${Math.floor(d / 7) + 1}주 ${WEEKDAYS[d % 7]}`;

export const PLACES = { 연습실: 'tut/practice', 사무실: 'tut/office', 계단: 'tut/stairs' };
const ROLE = { trainer: '트레이너', senior: '선배 매니저', rental: '대관 담당자', planner: '담당자', system: '알림', all: '네 사람' };
const ROLE_ID = Object.fromEntries(Object.entries(ROLE).map(([k, v]) => [v, k]));
const MEMBERS = ['표승재', '진태건', '남도하', '안준희'];
export const FX = { 멤버: ['호감도', '신뢰도', '경계심', '체력', '멘탈', '의욕'], 그룹: ['인기', '팬덤', '여론'], 나: ['동선', '조율', '손빠름', '건강', '마음', '중재', '지도', '기획', '발굴', '협상', '언론', '인맥', '관찰', '감지', '사내'] };
export const FX_WHO = [...MEMBERS, '모두', '그룹', '나'];
/** 답 뒤의 {누구::지표+n}을 읽어 같은 모양으로 고쳐 쓴다. bad = 잘못 적은 것 */
export function readFx(text) {
  const m = /^(.*?)\s*((?:\{[^{}]*\}\s*)*)$/s.exec(text), by = new Map();
  let bad = /[{}]/.test(m[1]) ? '{ }는 답 뒤에 짝을 맞춰 적어 주세요' : '';
  for (const [, body] of m[2].matchAll(/\{([^{}]*)\}/g)) {
    const [who, rows] = body.split('::').map((x) => x.trim());
    if (!rows || !FX_WHO.includes(who)) { bad ||= `지표는 {표승재::호감도+2}처럼 적어 주세요. 앞에는 ${FX_WHO.join(' · ')} 가운데 하나`; continue; }
    const keys = FX[who] ?? FX.멤버;
    for (const one of rows.split(',')) {
      const v = /^\s*(\S+?)\s*([+-])\s*(\d+)\s*$/.exec(one);
      if (!v || !keys.includes(v[1])) { bad ||= `「${one.trim()}」은 넣을 수 없어요. ${who}에는 ${keys.join(' · ')}을 +2나 -1처럼 적어 주세요`; continue; }
      const n = Number(v[2] + v[3]), max = who === '나' ? 5 : 20;
      if (!n || Math.abs(n) > max || (who === '나' && n < 0)) bad ||= who === '나' ? '기술 경험은 +1부터 +5까지예요' : `지표는 한 번에 ${max}까지예요`;
      for (const w of who === '모두' ? MEMBERS : [who]) { const list = by.get(w) ?? new Map(); if (list.has(v[1])) bad ||= `${w}의 ${v[1]}을 두 번 적었어요`; list.set(v[1], n); by.set(w, list); }
    }
  }
  const text2 = [...by].map(([w, list]) => `{${w}::${[...list].map(([k, n]) => k + (n > 0 ? '+' : '') + n).join(', ')}}`).join('');
  return { label: m[1], fx: text2, list: [...by].flatMap(([who, l]) => [...l].map(([key, n]) => ({ who, key, by: n }))), bad };
}
/** 게임 글 한 줄(이름　글) ↔ 문법 한 줄(이름::글) */
export const toLine = (row) => { const m = /^(〔.+?〕)?(?:([^　]{1,24})　)?([\s\S]*)$/.exec(row); return row.startsWith('▸ ') ? '* ' + row.slice(2) : (m[1] ?? '') + (m[2] ? (ROLE[m[2]] ?? m[2]) + '::' : '') + m[3]; };
export const fromLine = (t) => { t = t.trim(); if (/^[*▸]\s/.test(t)) { const o = readFx(t.slice(1).trim()); return '▸ ' + (o.bad ? t.slice(1).trim() : o.label + (o.fx ? ' ' + o.fx : '')); } const m = /^(〔.+?〕)?(?:([^:「」“”]{1,24}?)\s*::\s*)?([\s\S]*)$/.exec(t); return (m[1] ?? '') + (m[2] ? (ROLE_ID[m[2].trim()] ?? m[2].trim()) + '　' : '') + m[3].trim(); };
/** 고친 줄을 적용한 글 */
export function edited(rows, ops = []) {
  let out = [...rows];
  for (const e of ops) { let left = e.n ?? 0; const i = out.findIndex((t) => t === e.at && left-- === 0); if (i >= 0) out.splice(i, 1, ...(e.keep ? [e.at] : []), ...e.add); }
  return out;
}
/** 새 장면의 글 → 게임 장면 */
export function bodyScene(id, body, read) {
  let art = 'tut/practice', at = 0;
  const lines = [], options = [], after = [];
  for (const t of body) {
    const bg = /^\{장소::(.+)\}$/.exec(t);
    if (bg) art = PLACES[bg[1].trim()];
    else if (t === '---') at = 2;
    else if (t.startsWith('▸ ')) { at = 1; options.push({ id: 'abcd'[options.length], label: t.slice(2), noExp: true, lines: [] }); }
    else (at === 2 ? after : at === 1 ? options.at(-1).lines : lines).push(read(t));
  }
  return { id, slot: 'morning', art, lines, ...(options.length ? { choice: { id: 'reply', options } } : {}), ...(after.length ? { after } : {}) };
}
/** 새 장면에서 화면에 나오는 줄만 */
export const bodyRows = (body) => body.filter((t) => t !== '---' && !/^\{장소::/.test(t));

/** 편성표 → 한 줄에 하나인 배치. 갈래는 이름 하나로 묶는다 */
export function entries(calendar) {
  const out = [], groups = new Map();
  for (const [id, c] of Object.entries(calendar)) {
    const key = c.branch ? `${c.branch}:${c.day[0]}` : id;
    if (groups.has(key)) { groups.get(key).ids.push(id); continue; }
    const e = { id, ids: [id], title: c.branch || c.title, group: !!c.branch, day: c.day[0], until: c.day[1], slot: slotOf(c), time: c.time, lock: c.lock ?? '', timed: !!c.timed, named: !!c.named && !c.branch, night: !!c.night, channel: c.channel, after: c.after ?? [], week1: c.day[0] < 7, was: [c.branch || c.title, c.time], added: !!c.added };
    groups.set(key, e); out.push(e);
  }
  return sort(out);
}
/** 날 → 시간대 → 시각. 시각이 없는 장면은 앞 장면 바로 뒤 */
export function sort(list) {
  const rows = list.map((e, i) => ({ e, i, s: SLOTS.indexOf(e.slot) }));
  const cell = (r) => r.e.day * 100 + r.s;
  const last = new Map();
  for (const r of rows) { const k = cell(r); r.t = r.e.time || last.get(k) || ''; last.set(k, r.t); }
  return rows.sort((a, b) => cell(a) - cell(b) || (a.t < b.t ? -1 : a.t > b.t ? 1 : a.i - b.i)).map((r) => r.e);
}
export function render(list, week) {
  let day = -1;
  const out = [];
  for (const e of sort(list)) {
    if (week && Math.floor(e.day / 7) + 1 !== week) continue;
    if (e.day !== day) { if (out.length) out.push(''); out.push(`{${dayName(e.day)}}`); day = e.day; }
    const note = e.lock ? `  # 고정${e.until !== e.day ? ` · ${dayName(e.until)}까지` : ''}` : '';
    out.push(`${e.slot}${e.time ? ' ' + e.time : ''}::${e.group ? `{갈래::${e.title}}` : e.title}${e.fresh ? '' : ' @' + e.id}${note}`.trimEnd());
    for (const t of e.body ?? []) out.push('> ' + toLine(t));
    for (const [id, ops] of Object.entries(e.edits ?? {})) {
      if (id !== e.id) out.push(`${e.slot}${e.time ? ' ' + e.time : ''}::${e.title} @${id}`);
      for (const o of ops) { out.push(`${o.keep ? '=' : '-'}${o.no ?? ''} ${toLine(o.at)}`); for (const t of o.add) out.push('+ ' + toLine(t)); }
    }
  }
  return out.join('\n') + '\n';
}

const LINE = new RegExp(`^(${SLOTS.join('|')})(?:\\s+(\\d{1,2}:\\d{2}))?\\s*::\\s*(.+?)$`);
/** 글 → 옮긴 뒤의 배치와 문제 목록. problems[].line은 1부터 */
export function parse(text, base, scenes = {}) {
  const list = base.map((e) => ({ ...e })), byId = new Map(list.map((e) => [e.id, e])), problems = [], used = new Map();
  const bad = (line, text, soft) => problems.push({ line, text, soft: !!soft });
  let day = null, cur = null, ops = null, fresh = 0;
  const gone = new Set();
  // 장면 아래에 적은 글
  const body = (no, mark, num, t) => {
    if (!cur) return bad(no, '이 줄 위에 장면을 먼저 적어 주세요');
    const e = cur.e;
    if (mark === '>') {
      if (!e.fresh && !e.added) return bad(no, `「${e.title}」은 이미 있는 장면이에요. 고칠 줄은 -와 +로 적어 주세요`);
      if (!cur.body) { cur.body = true; e.body = []; }
      const bg = /^\{장소::\s*(.+?)\s*\}$/.exec(t), row = bg || t === '---' ? t : fromLine(t);
      if (bg && !PLACES[bg[1]]) return bad(no, `장소는 ${Object.keys(PLACES).join(' · ')} 가운데 하나로 적어 주세요`);
      if (row.startsWith('▸ ') && readFx(row.slice(2)).bad) return bad(no, readFx(row.slice(2)).bad);
      if (row.startsWith('▸ ') && (e.body.filter((x) => x.startsWith('▸ ')).length === 4 || e.body.includes('---'))) return bad(no, '답은 네 개까지, --- 앞에 적어 주세요');
      if (!bg && t !== '---' && !row.replace(/^〔.+?〕|^[^　]+　/g, '')) return bad(no, '글을 적어 주세요');
      if (row.startsWith('〔')) return bad(no, '새 장면의 글에는 조건을 넣을 수 없어요');
      return e.body.push(bg ? `{장소::${bg[1]}}` : row);
    }
    if (e.fresh) return bad(no, '새 장면의 글은 >로 적어 주세요');
    if (mark === '+') {
      if (!ops?.length) return bad(no, '+ 위에 바꿀 줄(-)이나 앞줄(=)을 먼저 적어 주세요');
      const row = fromLine(t), full = ops.at(-1).add.length;
      const op = ops.find((o) => !o.add.length && !o.keep) ?? ops.at(-1);
      if (row.startsWith('▸ ') !== op.at.startsWith('▸ ') || (full && op.at.startsWith('▸ '))) return bad(no, '답은 답 하나로만 바꿀 수 있어요');
      if (!row) return bad(no, '글을 적어 주세요');
      if (row.startsWith('▸ ') && readFx(row.slice(2)).bad) return bad(no, readFx(row.slice(2)).bad);
      if (row.startsWith('▸ ') && !readFx(row.slice(2)).label) return bad(no, '답을 적어 주세요');
      const cond = /^〔.+?〕/.exec(op.at)?.[0] ?? '', had = /^〔.+?〕/.exec(row)?.[0];
      if (had && had !== cond) return bad(no, '줄이 나오는 조건은 여기서 바꿀 수 없어요');
      ops.open = false;
      return op.add.push(had ? row : cond + row);
    }
    const want = fromLine(t), rows = cur.rows, live = rows.filter((r) => !r.cut);
    const hits = live.filter((r) => r.t === want || r.t.replace(/^〔.+?〕/, '') === want);
    const hit = num ? hits.find((r) => r.no === num) : hits[0];
    if (!hit) return bad(no, `「${e.title}」에 이 줄이 없어요. 글이 그사이 바뀌었는지 확인해 주세요`);
    if (!num && hits.length > 1) return bad(no, `같은 줄이 ${hits.length}개예요. ${hits.map((r) => mark + r.no).join(' 또는 ')}처럼 줄 번호를 붙여 주세요`);
    if (/^(〔.+?〕)?\(오늘 기록\)$/.test(hit.t)) return bad(no, '그날 기록이 들어가는 줄이라 고칠 수 없어요');
    if (!ops || !ops.open || mark === '=' || ops.at(-1)?.keep) { ops = []; ops.open = true; }
    const op = { at: hit.t, no: hit.no, line: no, ...(mark === '=' ? { keep: true } : {}), add: [] };
    if (mark === '-') hit.cut = true;
    ops.push(op); ((e.edits ??= {})[cur.id] ??= []).push(op);
  };
  const lines = text.split(/\r?\n/);
  lines.forEach((raw, n) => {
    const no = n + 1, b = /^\s*(?:([-=])(\d+)?|([>+]))(?:\s+(.*))?$/.exec(raw);
    if (b) return body(no, b[1] ?? b[3], Number(b[2]) || 0, (b[4] ?? '').trim());
    const row = raw.replace(/(^|\s)#.*$/, '').trim();
    if (!row) return;
    ops = null; cur = null;
    const drop = /^빼기::\s*(.+?)(?:\s+@([\w.-]+))?$/.exec(row);
    if (drop) {
      const e = drop[2] ? byId.get(drop[2]) : list.find((x) => x.title === drop[1]);
      if (!e) return bad(no, `「${drop[1]}」 장면이 없어요`);
      if (!e.added) return bad(no, `「${e.title}」은 원고에 있던 장면이라 뺄 수 없어요. 새로 넣은 장면만 뺄 수 있어요`);
      gone.add(e.id); return;
    }
    const head = /^\{\s*(\d+)주\s*([월화수목금토일])(?:요일)?\s*\}$/.exec(row);
    if (head) {
      day = (Number(head[1]) - 1) * 7 + WEEKDAYS.indexOf(head[2]);
      if (Number(head[1]) < 1 || Number(head[1]) > 8) { bad(no, '1주부터 8주까지만 배치할 수 있어요'); day = null; }
      return;
    }
    if (row.startsWith('{')) return bad(no, '날은 {2주 금}처럼 적어 주세요');
    const m = LINE.exec(row);
    if (!m) return bad(no, `「밤 18:30::장면 제목」처럼 적어 주세요. 시간대는 ${SLOTS.slice(2, 8).join(' · ')}`);
    if (day === null) return bad(no, '이 줄 위에 {2주 금}처럼 날을 먼저 적어 주세요');
    const [, slot, clock, rest] = m;
    const time = clock ? clock.padStart(5, '0') : '';
    if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return bad(no, `${clock}은 없는 시각이에요`);
    const at = /(?:^|\s)@([\w.-]+)$/.exec(rest);
    const name = (at ? rest.slice(0, at.index) : rest).trim(), group = /^\{갈래::(.+)\}$/.exec(name), title = group ? group[1].trim() : name;
    let e;
    if (at) { e = byId.get(at[1]) ?? list.find((x) => x.ids.includes(at[1])); if (!e) return bad(no, `@${at[1]} 장면이 없어요`); }
    else {
      const same = list.filter((x) => x.title === title && x.group === !!group);
      if (!same.length && lines.slice(n + 1).find((t) => t.trim() && !t.trim().startsWith('#'))?.trim().startsWith('>')) {
        e = { id: `new.${++fresh}`, ids: [`new.${fresh}`], title, group: false, day, until: day, slot, time, lock: '', timed: true, named: true, night: false, channel: '장면', after: [], week1: day < 7, was: ['', ''], fresh: true, body: [], line: no };
        if (!time) bad(no, '새 장면은 시각도 적어 주세요');
        list.push(e); byId.set(e.id, e); cur = { e, id: e.id }; return;
      }
      if (!same.length) return bad(no, `「${title}」 장면이 없어요. 새 장면이면 아래에 > 로 글을, 제목을 바꾸려면 뒤에 @ID를 적어 주세요`);
      if (same.length > 1) return bad(no, `「${title}」이 ${same.length}개예요. 뒤에 ${same.map((x) => '@' + x.id).join(' 또는 ')}를 붙여 주세요`);
      e = same[0];
    }
    const target = at && e.ids.includes(at[1]) ? at[1] : e.id;
    cur = { e, id: target, rows: (scenes[target] ?? []).map((t, i) => ({ t, no: i + 1 })) };
    if (used.has(target)) return bad(no, `${used.get(target)}번째 줄에 이미 적은 장면이에요`);
    used.set(target, no); e.line = no;
    if (title && title !== e.title) { if (e.named) e.title = title; else bad(no, `「${e.title}」은 제목이 원고에 있어서 여기서 바꿀 수 없어요`); }
    if (time !== e.time) { if (e.timed && time) e.time = time; else bad(no, e.timed ? '시각을 적어 주세요' : `「${e.title}」은 시각이 없는 장면이에요`); }
    const orig = base.find((x) => x.id === e.id);
    if (day !== orig.day || slot !== orig.slot) {
      if (e.lock) return bad(no, `「${orig.title}」은 옮길 수 없어요. ${e.lock}`);
      e.day = day; e.slot = slot;
    }
  });
  for (const e of list) for (const [id, all] of Object.entries(e.edits ?? {})) {
    // 게임은 같은 글이 몇 번째인지로 줄을 찾는다. 앞에서 고친 줄까지 센다
    let rows = (scenes[id] ?? []).map((t, i) => ({ t, no: i + 1 }));
    for (const o of all) {
      const i = rows.findIndex((r) => r.no === o.no), n = rows.slice(0, i).filter((r) => r.t === o.at).length;
      if (n) o.n = n;
      if (o.keep && !o.add.length) bad(o.line, '이 줄 뒤에 넣을 글을 +로 적어 주세요');
      if (o.at.startsWith('▸ ') && !o.add.length) bad(o.line, '답은 뺄 수 없어요. 바꿀 답을 +로 적어 주세요');
      rows.splice(i, 1, ...(o.keep ? [rows[i]] : []), ...o.add.map((t) => ({ t })));
    }
    if (rows.length === 0) bad(all[0].line, '장면의 글을 모두 뺄 수는 없어요');
  }
  for (const e of list) if (e.body) {
    if (!bodyRows(e.body).length || e.body.find((t) => !/^\{장소::/.test(t))?.startsWith('▸ ')) bad(e.line, '새 장면은 답보다 먼저 나오는 글이 한 줄은 있어야 해요');
    if (e.body.filter((t) => t.startsWith('▸ ')).length === 1) bad(e.line, '답은 두 개부터 적어 주세요');
  }
  list.splice(0, list.length, ...list.filter((e) => !gone.has(e.id)));
  const moved = changes(base, list);
  for (const p of check(list, new Set(moved.filter((m) => m.spot).map((m) => m.id)))) problems.push(p);
  return { list: sort(list), problems, moved };
}

/** 배치가 게임에서 실제로 나올 수 있는지 */
export function check(list, moved) {
  const out = [], where = new Map(), order = new Map(sort(list).map((e, i) => [e.id, i]));
  for (const e of list) for (const id of e.ids) where.set(id, e);
  const bad = (e, text) => out.push({ line: e.line, id: e.id, text, soft: false });
  for (const e of list) {
    if (moved.has(e.id)) {
      const first = e.day < 7, wasFirst = e.week1;
      if (['프롤로그', '첫 출근', '월말'].includes(e.slot)) bad(e, `${e.slot}에는 장면을 더 놓을 수 없어요`);
      if (e.slot === '조건' !== e.night) bad(e, e.night ? `「${e.title}」은 조건이 맞을 때만 나와서 「조건」에만 놓을 수 있어요` : `「${e.title}」은 「조건」에 놓을 수 없어요`);
      if (first !== wasFirst) bad(e, wasFirst ? `「${e.title}」은 1주차 원고라 1주 안에서만 옮길 수 있어요` : `「${e.title}」은 1주차로 옮길 수 없어요`);
      if (first && e.day > 3) bad(e, '1주차 장면은 월~목에만 놓을 수 있어요');
      if (e.day % 7 > 4 && ['연습 전', '낮', '연습 끝'].includes(e.slot)) bad(e, '주말에는 연습이 없어서 아침이나 밤에만 놓을 수 있어요');
      const h = HOURS[e.slot];
      if (h && e.time && (e.time < h[0] || e.time > h[1])) bad(e, `${e.slot}은 ${h[0]}~${h[1]} 사이로 적어 주세요`);
    }
    for (const id of e.after) {
      const b = where.get(id);
      if (b && b !== e && (moved.has(e.id) || moved.has(b.id)) && order.get(b.id) > order.get(e.id)) bad(moved.has(e.id) ? e : b, `「${b.title}」 → 「${e.title}」 순서로 나와야 해요`);
    }
  }
  return out;
}
export const spotText = (e) => `${dayName(e.day)} ${e.slot}${e.time ? ' ' + e.time : ''}`;
export function changes(base, list) {
  const was = new Map(base.map((e) => [e.id, e]));
  const left = new Set(list.map((e) => e.id));
  const cut = base.filter((e) => !left.has(e.id)).map((e) => ({ id: e.id, title: e.title, old: e.title, from: spotText(e), to: '뺌', gone: true }));
  return cut.concat(list.flatMap((e) => { const a = was.get(e.id); if (!a) return [{ id: e.id, title: e.title, old: e.title, from: '새 장면', to: spotText(e), fresh: true, spot: true }]; const text = Object.values(e.edits ?? {}).flat().length || (e.body ? e.body.length : 0); return text || spotText(a) !== spotText(e) || a.title !== e.title ? [{ id: e.id, title: e.title, old: a.title, from: spotText(a), to: spotText(e), week: a.day - (a.day % 7) !== e.day - (e.day % 7), day: a.day !== e.day, spot: spotText(a) !== spotText(e), text }] : []; }));
}
/** 바뀐 줄만 문법으로 */
export function patch(base, list) {
  const ids = new Set(changes(base, list).map((c) => c.id));
  const cut = changes(base, list).filter((c) => c.gone);
  return cut.map((c) => `빼기::${c.title} @${c.id}\n`).join('') + render(list.filter((e) => ids.has(e.id))).replace(/^\n$/, '');
}
/** 날이 바뀌면 어색해질 수 있는 말이 든 줄 */
export const dated = (lines) => lines.filter((t) => /어제|그저께|그제|엊그제|내일|모레|오늘|지난주|이번 주|다음 주|[월화수목금토일]요일|주말/.test(t));

/** 배치를 게임 자료에 적는다. data = {week1, later, weekly, guests, edits}. read = 글 한 줄을 게임 줄로. 바뀐 자료 이름을 돌려준다 */
export function place(list, data, read) {
  const before = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, JSON.stringify(v)]));
  const KEY = { 아침: 'morning', '연습 전': 'start', 낮: 'noon', '연습 끝': 'end', 밤: 'night' };
  const known = new Set(list.flatMap((e) => e.ids));
  for (const sc of data.edits.scenes.filter((x) => !known.has(x.id))) {
    for (const t of [data.week1, data.later]) delete t.titles[sc.id];
    delete data.edits.lines[sc.id];
    for (const k of ['morning', 'night']) for (const d in data.weekly[k]) data.weekly[k][d] = data.weekly[k][d].filter((x) => x !== sc.id);
  }
  data.edits.scenes = data.edits.scenes.filter((x) => known.has(x.id));
  for (const e of list) {
    if (e.fresh) { e.id = 'e.' + String(data.edits.next++).padStart(3, '0'); e.ids = [e.id]; (e.day < 7 ? data.week1 : data.later).titles[e.id] = [e.title, e.time]; }
    if (e.body) { const sc = bodyScene(e.id, e.body, read), i = data.edits.scenes.findIndex((x) => x.id === e.id); if (i < 0) data.edits.scenes.push(sc); else data.edits.scenes[i] = sc; delete data.edits.lines[e.id]; }
    for (const [id, ops] of Object.entries(e.edits ?? {})) (data.edits.lines[id] ??= []).push(...ops.map(({ at, n, keep, add }) => ({ at, ...(n ? { n } : {}), ...(keep ? { keep } : {}), add })));
  }
  const mine = new Set(list.filter((e) => e.day >= 7).flatMap((e) => e.ids));
  const build = (old, keep, rows) => {
    const out = {};
    for (const [d, ids] of Object.entries(old)) { const rest = ids.filter(keep); if (rest.length) out[d] = rest; }
    for (const e of rows) (out[e.day] ??= []).push(...e.ids);
    return out;
  };
  const rows = sort(list), at = (k, first) => rows.filter((e) => KEY[e.slot] === k && e.day < 7 === first);
  for (const k of Object.values(KEY)) data.week1[k] = build(data.week1[k], () => false, at(k, true));
  for (const k of ['morning', 'night']) data.weekly[k] = build(data.weekly[k], (id) => !mine.has(id), at(k, false));
  for (const k of ['start', 'noon', 'end']) data.later[k] = build(data.later[k], () => false, at(k, false));
  const guests = new Map(data.guests.map((g) => [g.id, g]));
  for (const e of list) for (const id of e.ids) {
    const titles = (e.day < 7 ? data.week1 : data.later).titles, night = id.replace(/^(d4\.(?:junhee|first)).*/, '$1');
    const clock = e.time !== e.was[1];
    if (titles[id]) titles[id] = [e.title !== e.was[0] ? e.title : titles[id][0], clock ? e.time : titles[id][1]];
    else if (clock && data.later.nights[night]) data.later.nights[night] = e.time;
    const g = guests.get(id);
    if (g && g.day !== undefined) g.day = e.day;
  }
  return Object.keys(data).filter((k) => JSON.stringify(data[k]) !== before[k]);
}

// 옮기기 공통: 끌기(dragMove) · 미리보기 · 작은 달력(pickDay) · 복제 · 누름 메뉴. 캘린더와 타임라인이 같이 쓴다.
// 옮길 수 있는지는 배치 유형과 seat.mjs의 whyNot이 정하고, 옮기는 것은 언제나 moveEvents 한 번이다(되돌리기 한 번).
import { clone, h, icon, iconBtn, svg, toast, uid } from './dom.mjs';
import { WEEK } from './data.mjs';
import { DB, edit, mine, ui, undo } from './state.mjs';
import { EV } from './model.mjs';
import { entries, followersOf, passes } from './entries.mjs';
import { DATA } from './data.mjs';
import { go } from './map.mjs';
import { play, playReal } from './changes.mjs';
import { openEvent } from './select.mjs';
import { asks, moveEvents, notesOf, orderIn, putRow, rowOf, seatOf, whyNot, whyStuck } from './seat.mjs';
import { outlookEl } from './outlook.mjs';
import { CLOCK, HOURS, LAST_DAY, SPOTS, check, clashes, move, toMinute, toTime } from './time.mjs';

const dayText = (d) => `${Math.floor(d / 7) + 1}주 ${WEEK[d % 7]}`;
/** 「~(으)로」 */
const toward = (d) => dayText(d) + (['목', '금'].includes(WEEK[d % 7]) ? '으로' : '로');
const SPOT_LIST = ['morning', 'start', 'noon', 'end', 'night'];
const title = (id) => EV.get(id)?.title ?? id;
const LINES = { left: 'm15 5-7 7 7 7', right: 'm9 5 7 7-7 7', down: 'm6 9 6 6 6-6', up: 'm6 15 6-6 6 6', back: 'm12 6-6 6 6 6M19 6l-6 6 6 6', skip: 'm12 6 6 6-6 6M5 6l6 6-6 6' };
/** 선으로 그린 화살표: 주 옮기기 · 펼침 표시 */
function chevron(n) { const s = svg('svg', { viewBox: '0 0 24 24', class: 'i wk-chev', 'aria-hidden': 'true' }); s.append(svg('path', { d: LINES[n] })); return s; }

/** 앞 이벤트를 옮기면 함께 따라오는 것(모든 단계). 옮기는 것 자신은 뺀다 */
function followers(ids) {
  const own = new Set(ids);
  return [...new Set([...ids].flatMap((id) => followersOf(id)))].filter((id) => !own.has(id));
}

/** 옮길 수 없는 것(고정형 · 종속형 · 아직 옮길 수 없음)의 까닭. 되면 '' */
const stuck = (id) => { const v = EV.get(id); return v ? whyStuck(v) : '없는 이벤트예요.'; };
/** id를 to로 옮길 수 없으면 까닭. to가 글이면 그대로 까닭 */
const reason = (id, to) => stuck(id) || (typeof to === 'string' ? to : whyNot(id, to));
const toFor = (to, id) => (typeof to === 'function' ? to(EV.get(id), rowOf(EV.get(id))) : to);
/** 되는 것과 안 되는 것 */
function split(ids, to) {
  const ok = [], no = [];
  for (const id of ids) {
    const why = reason(id, toFor(to, id));
    why ? no.push({ id, why }) : ok.push(id);
  }
  return { ok, no };
}

// ── 창 ──
let open = null;
function close() { open?.(); }
/** 가운데 뜨는 작은 창. fill(box)가 내용을 그린다. 돌려주는 것은 다시 그리기 */
function dialog(label, fill) {
  close();
  const back = document.activeElement, box = h('div.mv-pop', { role: 'dialog', 'aria-modal': 'true', 'aria-label': label }), dim = h('div.mv-dim', {}, box);
  const key = (ev) => {
    if (ev.key === 'Escape') { ev.stopPropagation(); ev.preventDefault(); close(); return; }
    if (ev.key !== 'Tab') return;
    const l = [...box.querySelectorAll('button:not([disabled]),input')], a = l[0], b = l.at(-1);
    if (ev.shiftKey && document.activeElement === a) { ev.preventDefault(); b.focus(); } else if (!ev.shiftKey && document.activeElement === b) { ev.preventDefault(); a.focus(); }
  };
  const draw = () => {
    const at = box.contains(document.activeElement) ? document.activeElement.dataset.k : null;
    box.replaceChildren(); fill(box, draw);
    (at && box.querySelector(`[data-k="${at}"]`))?.focus();
  };
  open = () => { open = null; dim.remove(); removeEventListener('keydown', key, true); back?.isConnected && back.focus(); };
  dim.addEventListener('pointerdown', (ev) => ev.target === dim && close());
  addEventListener('keydown', key, true);
  document.body.append(dim); draw(); (box.querySelector('.on') ?? box.querySelector('button'))?.focus();
}
const head = (text, sub) => [h('div.mv-h', {}, h('b', {}, text), iconBtn('x', '닫기', close, 'ib')), sub && h('p.mv-sub', {}, sub)];
const whyList = (no) => h('ul.mv-why', {}, no.slice(0, 3).map((x) => h('li', {}, h('b', {}, title(x.id)), ` · ${x.why}`)), no.length > 3 && h('li', {}, `${no.length - 3}개 더 있어요.`));

// ── 미리보기: 두 날의 개수 · 함께 이동 · 새 충돌 · 바뀌는 규칙
/** 그날 요일 칸에 보이는 것의 id. 캘린더가 바꿔 끼운다 */
const counter = { day: (d) => entries().filter((e) => !e.v.old && e.t.how !== 'none' && e.t.day === d && e.t.until === d && passes(e, ui.f, '')).map((e) => e.v.id) };
const NOTICE = new Set(['room', 'member', 'busy']);
const clashKey = (c) => c.kind + ':' + [...c.ids].sort().join();
let before = { list: null };
function known(list) {
  if (before.list !== list) before = { list, keys: new Set(clashes(list).map(clashKey)) };
  return before.keys;
}
/** 처음 날을 주는 것은 나오는 규칙이 바뀐다 */
function ruleChange(id, to) {
  const v = EV.get(id), r = rowOf(v), next = toFor(to, id);
  if (next?.day === undefined || next.day === null || r?.day !== undefined) return '';
  if (DATA.move?.includes(id)) return `「${v.title}」은(는) 지금 조건이 맞으면 언제든 나와요. 놓으면 ${dayText(next.day)}부터 나올 수 있어요.`;
  return r ? `「${v.title}」은(는) 지금 조건이 맞는 첫날에 나와요. 놓으면 ${dayText(next.day)}에만 나와요.` : '';
}
/** ids = 옮길 수 있는 것 */
function preview(ids, to) {
  const list = entries(), byId = new Map(list.map((e) => [e.v.id, e])), moved = new Map();
  let delta = 0;
  for (const id of ids) {
    const e = byId.get(id), next = toFor(to, id), r = rowOf(EV.get(id));
    if (!e) continue;
    const day = next?.day === null ? null : next?.day ?? r?.day ?? e.t.day;
    const old = r?.day ?? e.t.day;
    if (day !== null && old !== null && day !== old) delta = day - old;
    const until = day === null ? null : e.t.until > e.t.day ? e.t.until + day - e.t.day : day;
    moved.set(id, { ...e, t: { ...e.t, day, until, how: day === null ? 'cond' : until > day ? 'period' : 'main', minute: next?.minute ?? e.t.minute, spot: next?.spot ?? e.t.spot, edit: true, guess: false } });
  }
  const tail = delta ? followers(ids) : [];
  for (const id of tail) { const e = byId.get(id); if (e && e.t.day !== null) moved.set(id, { ...e, t: { ...e.t, day: e.t.day + delta, until: e.t.day + delta } }); }
  const touched = new Set();
  for (const [id, m] of moved) { const e = byId.get(id); for (const t of [e.t, m.t]) if (t.day !== null && t.until === t.day) touched.add(t.day); }
  const days = [...touched].sort((a, b) => a - b).map((d) => {
    const now = counter.day(d), after = now.filter((id) => !moved.has(id)).length + [...moved.values()].filter((m) => m.place.type !== 'chain' && m.t.day === d && m.t.until === d).length;
    return { day: d, before: now.length, after };
  }).filter((x) => x.before !== x.after);
  const next = list.map((e) => moved.get(e.v.id) ?? e), had = known(list);
  const fresh = clashes(next).filter((c) => (c.level === 'warn' || NOTICE.has(c.kind)) && !had.has(clashKey(c)) && c.ids.some((id) => moved.has(id)));
  const first = byId.get(ids[0]), next0 = moved.get(ids[0]);
  const path = first && next0 && first.t.day !== next0.t.day ? { id: ids[0], from: first.t.day, to: next0.t.day } : null;
  const follow = tail.filter((id) => moved.has(id)).map((id) => ({ id, from: byId.get(id).t.day, to: moved.get(id).t.day }));
  const one = ids.length === 1 && DATA.move.includes(ids[0]) && next0?.t.day != null ? { id: ids[0], at: { day: next0.t.day, ...(next0.t.until === next0.t.day ? {} : { until: next0.t.until }) } } : null;
  return { path, one, follow, notes: notesOf(ids), days, tail: tail.length, fresh: fresh.map((c) => c.text), rules: ids.map((id) => ruleChange(id, to)).filter(Boolean) };
}
/** 미리보기 글. 달력과 확인창이 같이 쓴다 */
const hop = (x) => `${x.from === null ? '날 없음' : dayText(x.from)} → ${x.to === null ? '날 없음' : dayText(x.to)}`;
/** 옮겨도 값은 그대로. 주가 바뀌면 어느 주로 가는지도 */
function fxMove(x) {
  const n = values(EV.get(x.id));
  if (!n) return null;
  const a = x.from === null ? null : Math.floor(x.from / 7) + 1, b = x.to === null ? null : Math.floor(x.to / 7) + 1;
  return h('p.mv-note.mv-fx', {}, `수치 ${n}은 그대로예요.`, a && b && a !== b ? ` ${a}주차에서 ${b}주차로 함께 가요.` : '');
}
/** 캘린더가 채운다: 이벤트에서 바뀌는 값을 짧게 */
let values = () => '';
const setValues = (f) => { values = f; };
const previewEl = (p) => h('div.mv-pre', {},
  p.path && h('p.mv-path', {}, h('b', {}, hop(p.path))),
  p.path && fxMove(p.path),
  p.one && outlookEl(EV.get(p.one.id), p.one.at),
  p.follow?.slice(0, 4).map((x) => h('p.mv-note.mv-follow', {}, `함께 · ${title(x.id)} ${hop(x)}`)), p.follow?.length > 4 && h('p.mv-note', {}, `함께 가는 것 ${p.follow.length - 4}개 더`),
  p.days.slice(0, 6).map((x) => h('p.mv-count', {}, `${dayText(x.day)} ${x.before}개 → ${x.after}개`)),
  p.tail > 0 && h('p.mv-note', {}, `함께 이동 ${p.tail}개(종속형)`),
  p.notes.map((t) => h('p.mv-note', {}, t)),
  p.rules.slice(0, 3).map((t) => h('p.mv-warn', {}, t)),
  p.fresh.slice(0, 2).map((t) => h('p.mv-warn', {}, '새 충돌 · ' + t)), p.fresh.length > 2 && h('p.mv-warn', {}, `새 충돌이 ${p.fresh.length - 2}개 더 있어요.`));

/** 실제로 옮기고 알린다 */
function commit(ids, to) {
  const bare = ids.filter((id) => EV.get(id).own && !rowOf(EV.get(id)));
  if (bare.length) return placeNew(bare, to);
  const tail = followers(ids).length, { done, skipped } = moveEvents(ids, to);
  const text = `${done.length}개를 옮겼어요.${tail ? ` 따라오는 ${tail}개도 함께 바뀌어요.` : ''}${skipped.length ? ` ${skipped.length}개는 그대로예요: ${skipped[0].why}` : ''}`;
  toast(done.length ? [text, ...notesOf(done)].join(' ') : skipped[0]?.why ?? '옮길 것이 없어요.', done.length ? '되돌리기' : null, undo);
  return done;
}
/** 아직 안 놓은 새 이벤트는 본편 맵의 그날에 놓는다 */
function placeNew(ids, to) {
  edit(() => {
    for (const id of ids) {
      const day = toFor(to, id).day, s = seatOf(day);
      putRow(id, { day, spot: 'night', map: '본편', lane: s.lane, sub: s.sub, order: orderIn(id, day, 'night') });
      DB.days[id] = mine.days[id];
    }
  });
  toast(`${ids.length}개를 놓았어요.`, '되돌리기', undo);
  return ids;
}
/** 하나만 바뀌고 새 충돌도 밀리는 것도 없으면 바로, 아니면 무엇이 달라지는지 보이고 묻는다 */
function applyMove(ids, to) {
  const { ok, no } = split(ids, to);
  if (!ok.length) return toast(no[0]?.why ?? '옮길 것이 없어요.');
  const p = preview(ok, to);
  if (!no.length && ok.length === 1 && !p.tail && !p.fresh.length && !p.rules.length && !asks(ok)) return commit(ok, to);
  dialog('옮기기 확인', (box) => box.append(...[...head(no.length ? `${no.length}개는 못 옮겨요` : ok.length === 1 ? title(ok[0]) : `${ok.length}개 옮기기`, no.length ? `나머지 ${ok.length}개만 옮길까요?` : '이렇게 달라져요.'),
    no.length > 0 && whyList(no), previewEl(p),
    h('div.mv-foot', {}, h('button.btn.line', { onclick: close }, '그만하기'), h('button.btn.main.on', { onclick: () => { close(); commit(ok, to); } }, no.length ? `${ok.length}개만 옮기기` : '이동'))].flat().filter(Boolean)));
}

// ── 작은 달력 ──
/** 달력 틀: 4주씩, 1~108주. on = 고른 날, now = 지금 날 */
function calendar(st, draw) {
  const first = st.page * 4;
  const nav = (step, label, mark) => h('button.ib', { 'aria-label': label, 'data-k': 'p' + step, disabled: st.page + step < 0 || st.page + step > 26, onclick: () => { st.page += step; draw(); } }, chevron(mark));
  const cells = [h('span'), ...[...WEEK].map((d) => h('span', {}, d))];
  for (let w = first; w < first + 4; w++) {
    cells.push(h('span.wl', {}, `${w + 1}주`));
    for (let i = 0; i < 7; i++) {
      const d = w * 7 + i, why = d > LAST_DAY ? '' : st.why?.(d) ?? '';
      cells.push(h('button' + (d === st.day ? '.on' : '') + (d === st.now ? '.now' : '') + (why ? '.mv-no' : ''), { title: why, 'data-k': 'd' + d, 'aria-label': dayText(d), 'aria-pressed': String(d === st.day), disabled: d > LAST_DAY, onclick: () => { st.day = d; draw(); },
        onkeydown: (ev) => {
          const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[ev.key];
          if (!step) return;
          ev.preventDefault();
          const to = Math.min(LAST_DAY, Math.max(0, d + step));
          st.day = to; st.page = Math.floor(to / 28); draw(); ev.target.closest('.mv-pop')?.querySelector(`[data-k="d${to}"]`)?.focus();
        } }, String(d + 1)));
    }
  }
  return h('div.mv-cal', {}, h('div.mv-calh', {}, nav(-1, '4주 앞으로', 'left'), h('b', {}, `${first + 1}~${first + 4}주`), nav(1, '4주 뒤로', 'right')), h('div.mv-grid', {}, cells));
}
/** 작은 달력. 고른 것을 다른 날 · 시간대 · 시각으로. 여러 개는 첫 이벤트를 기준으로 간격을 지킨다 */
function pickDay(ids) {
  const list = [...ids].filter((id) => EV.has(id));
  const movable = list.filter((id) => !stuck(id));
  if (!movable.length) return toast(list.length ? stuck(list[0]) : '고른 것이 없어요.');
  const dated = movable.map((id) => ({ id, r: rowOf(EV.get(id)) })).filter((x) => x.r?.day !== undefined).sort((a, b) => a.r.day - b.r.day || (toMinute(a.r.time) ?? 1440) - (toMinute(b.r.time) ?? 1440));
  const one = list.length === 1, first = dated[0]?.r, base = first?.day ?? null, was = { spot: one ? first?.spot ?? rowOf(EV.get(list[0]))?.spot ?? '' : '', time: one ? first?.time ?? '' : '' };
  const st = { day: base ?? 0, now: base, page: Math.floor((base ?? 0) / 28), spot: was.spot, time: was.time };
  const value = (day = st.day) => {
    const minute = toMinute(st.time), more = { ...(st.spot && st.spot !== was.spot ? { spot: st.spot } : {}), ...(st.time !== was.time && minute !== null ? { minute } : {}) };
    return (v, r) => ({ ...(base === null || r?.day === undefined ? { day } : day === base ? {} : { day: r.day + day - base }), ...more });
  };
  // 그날로는 하나도 못 옮기면 달력에서 흐리게 하고 까닭을 적는다
  st.why = (day) => { if (day === base) return ''; const { ok, no } = split(list, value(day)); return ok.length ? '' : no[0]?.why ?? ''; };
  dialog('날 옮기기', (box, draw) => {
    const bad = st.time && toMinute(st.time) === null, to = value(), { ok, no } = split(list, to), tail = followers(ok).length;
    const same = st.day === base && st.spot === was.spot && st.time === was.time;
    const spot = h('div.mv-spots', { role: 'group', 'aria-label': '시간대' }, (one ? SPOT_LIST : ['', ...SPOT_LIST]).map((k) => h('button' + (st.spot === k || k === 'night' && st.spot === 'side' ? '.on' : ''), { 'data-k': 's' + k, 'aria-pressed': String(st.spot === k), onclick: () => {
      st.spot = k;
      if (k && st.time && !(st.time >= HOURS[k][0] && st.time <= HOURS[k][1])) st.time = CLOCK[k];
      draw();
    } }, k ? SPOTS[k] : '그대로')));
    const time = h('input', { type: 'text', inputMode: 'numeric', value: st.time, placeholder: one ? 'HH:mm' : '시각 그대로', 'aria-label': '시각', 'data-k': 't', maxLength: 5,
      onchange: () => { st.time = time.value.trim(); draw(); }, onkeydown: (ev) => { if (ev.key === 'Enter') { st.time = time.value.trim(); draw(); } } });
    const label = `${toward(st.day)} 옮기기`;
    box.classList.add('cal');
    box.append(...[...head(one ? title(list[0]) : `${list.length}개 옮기기`, one
      ? base === null ? '아직 정한 날이 없어요.' : `지금 ${dayText(base)} · ${SPOTS[was.spot] ?? ''}${was.time ? ' · ' + was.time : ''}`
      : base === null ? '첫 이벤트가 고른 날로 가요.' : `첫 이벤트(${dayText(base)}) 기준이에요. 서로의 날 간격과 시각은 그대로예요.`),
      calendar(st, draw),
      h('div.mv-side', {}, spot, time, bad && h('p.mv-warn', { role: 'alert' }, '시각은 09:05처럼 적어 주세요.'),
        tail > 0 && h('p.mv-note', {}, `따라오는 ${tail}개도 함께 옮겨져요.`),
        !same && !bad && ok.length > 0 && previewEl({ ...preview(ok, to), tail: 0 }),
        no.length > 0 && h('div.mv-warn', { role: 'alert' }, h('p', {}, `${no.length}개는 못 옮겨요.`), whyList(no)),
        h('button.btn.main.mv-go', { 'data-k': 'go', disabled: !ok.length || bad || same, onclick: () => { close(); commit(ok, to); } }, no.length && ok.length ? `${ok.length}개만 ${label}` : label))].flat().filter(Boolean));
  });
}

// ── 복제 ──
/** 툴에서 만든 이벤트만 복제한다. days만큼 뒤로. 되돌리기 한 번 */
function duplicate(ids, days = 0) {
  const own = [...ids].filter((id) => EV.get(id)?.own && DB.events[id]), others = [...ids].length - own.length;
  const made = [];
  let out = 0;
  edit(() => {
    for (const id of own) {
      const r = rowOf(EV.get(id)), to = r?.day !== undefined && days ? { day: r.day + days } : {};
      if (r && check(r, to)) { out++; continue; }
      const next = 'e.' + uid() + made.length;
      mine.events[next] = clone(DB.events[id]);
      if (r) {
        const row = move(r, to);
        if (row.map === '본편' && row.day !== undefined) { const s = seatOf(row.day); Object.assign(row, { lane: s.lane, sub: s.sub }); }
        if (row.day !== undefined) row.order = orderIn(next, row.day, row.spot);
        putRow(next, row); DB.days[next] = mine.days[next];
      }
      made.push(next);
    }
  });
  const why = [others && `원래 있던 ${others}개는 복제할 수 없어요.`, out && `${out}개는 놓을 수 없는 날이라 뺐어요.`].filter(Boolean).join(' ');
  toast(made.length ? `${made.length}개를 복제했어요. ${why}`.trim() : why || '복제할 것이 없어요.', made.length ? '되돌리기' : null, undo);
  return made;
}
/** 이 주에 날이 있는 것 가운데 툴에서 만든 것을 다른 주의 같은 요일에 */
function copyWeek(week, ids) {
  const own = ids.filter((id) => EV.get(id)?.own), others = ids.length - own.length;
  const st = { day: Math.min(LAST_DAY - 6, week * 7), now: (week - 1) * 7, page: Math.floor(Math.min(755, week * 7) / 28) };
  dialog('주차 복제', (box, draw) => {
    const w = Math.floor(st.day / 7) + 1;
    box.classList.add('cal');
    box.append(...[...head(`${week}주차 복제`, '붙일 주의 아무 날이나 눌러 주세요. 요일은 그대로예요.'), calendar(st, draw),
      h('div.mv-side', {}, h('p.mv-note', {}, `툴에서 만든 ${own.length}개를 복제해요.`), others > 0 && h('p.mv-warn', {}, `원래 있던 ${others}개는 복제할 수 없어요.`),
        h('button.btn.main.mv-go', { 'data-k': 'go', disabled: !own.length || w === week, onclick: () => { close(); duplicate(ids, (w - week) * 7); } }, `${w}주차에 복제하기`))].flat().filter(Boolean));
  });
}

// ── 끌기 ──
/** 터치로 길게 누르는 시간. day.mjs와 같다 */
const HOLD = 350;
/** 캘린더의 시간대 줄에 놓을 때 바뀌는 것. 같은 줄이면 없음. 적힌 시각이 그 줄에 안 맞으면 줄의 기본 시각으로. 기간은 시간대를 지킨다 */
function intoSlot(slot, r) {
  if (!slot || r?.until > r?.day || slot === (r?.spot === 'side' ? 'night' : r?.spot)) return {};
  const off = r?.time && !(r.time >= HOURS[slot][0] && r.time <= HOURS[slot][1]);
  return { spot: slot, ...(off ? { minute: toMinute(CLOCK[slot]) } : {}) };
}
/** 놓을 곳: data-drop-day(+ data-drop-spot · data-drop-minute)가 있는 요소, 왼쪽 주차 목록은 data-drop-week */
function dropAt(x, y) {
  const el = document.elementFromPoint(x, y)?.closest?.('[data-drop-day],[data-drop-week]');
  if (!el) return null;
  const { dropDay, dropSpot, dropMinute, dropWeek, dropSlot } = el.dataset;
  if (dropWeek !== undefined) return { el, week: +dropWeek };
  return { el, day: +dropDay, spot: dropSpot, minute: dropMinute === undefined ? undefined : +dropMinute, slot: dropSlot };
}
/**
 * el을 끌 수 있게 한다. o = { id, ids?() 함께 옮길 것, day?() 잡은 자리의 날(기간 띠), at?(x, y) → { el, day, spot?, minute? } }.
 * 마우스는 6px 움직이면, 터치는 길게 누르면 시작한다. Esc로 그만둔다.
 */
function dragMove(el, o) {
  el.addEventListener('pointerdown', (down) => {
    if (down.button !== 0) return;
    const touch = down.pointerType === 'touch';
    let drag = null, timer = 0, roll = 0;
    // 끄는 것이 표의 가장자리에 머물면 표를 민다. 안 보이는 시간대 줄 · 요일에도 놓을 수 있게(붙어 있는 요일 머리 · 시간대 칸은 뺀 자리)
    const scroller = el.closest('.wk-scroll'), edge = (at, lo, hi) => (at >= lo && at <= lo + 28 ? -14 : at <= hi && at >= hi - 28 ? 14 : 0);
    const pan = (ev) => {
      clearTimeout(roll);
      if (!scroller) return;
      const r = scroller.getBoundingClientRect(), inside = ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
      const x = inside ? edge(ev.clientX, r.left + 52, r.right) : 0, y = inside ? edge(ev.clientY, r.top + 56, r.bottom) : 0;
      if (!x && !y) return;
      const step = () => { const was = [scroller.scrollLeft, scroller.scrollTop]; scroller.scrollBy(x, y); if (scroller.scrollLeft !== was[0] || scroller.scrollTop !== was[1]) { over(ev); roll = setTimeout(step, 40); } };
      roll = setTimeout(step, 300);
    };
    let over = () => {};
    const grab = () => o.day?.(down) ?? rowOf(EV.get(o.id))?.day;
    const start = () => {
      const why = stuck(o.id);
      if (why) { stop(); swallow(); toast(why); return; }
      const ids = [...(o.ids?.() ?? [o.id])];
      drag = { ids: ids.includes(o.id) ? ids : [o.id], from: grab(), target: null, ghost: h('div.mv-ghost', { 'aria-hidden': 'true' }) };
      drag.tail = followers(drag.ids).length;
      document.body.append(drag.ghost); document.body.classList.add('mv-dragging');
      // 못 놓는 날은 흐리게
      drag.dim = [...document.querySelectorAll('[data-drop-day],[data-drop-week]')].filter((x) => {
        if (x.querySelector('[data-drop-slot]')) return false; // 줄로 나뉜 요일 칸은 줄마다 흐리게 한다
        const t = whereOf({ day: +x.dataset.dropDay, week: x.dataset.dropWeek === undefined ? undefined : +x.dataset.dropWeek, slot: x.dataset.dropSlot }, drag.from);
        return !split(drag.ids, toOf(t, drag.from)).ok.length;
      });
      for (const x of drag.dim) x.classList.add('mv-no');
    };
    /** 주차에 놓으면 같은 요일 */
    const whereOf = (t, from) => (t?.week === undefined ? t : { ...t, day: (t.week - 1) * 7 + ((from ?? rowOf(EV.get(o.id))?.day ?? 0) % 7) });
    const toOf = (t, from) => (v, r) => {
      const delta = t.day - (from ?? r?.day ?? t.day);
      return { ...(r?.day === undefined ? { day: t.day } : delta ? { day: r.day + delta } : {}), ...intoSlot(t.slot, r), ...(t.spot ? { spot: t.spot } : {}), ...(t.minute === undefined ? {} : { minute: t.minute }) };
    };
    over = (ev) => {
      const t = whereOf((o.at ?? dropAt)(ev.clientX, ev.clientY) ?? (o.at ? dropAt(ev.clientX, ev.clientY) : null), drag.from), g = drag.ghost, r = rowOf(EV.get(o.id));
      drag.target?.el.classList.remove('mv-drop');
      drag.target = t;
      let top = title(o.id), why = '';
      if (t) {
        const delta = t.day - (drag.from ?? r?.day ?? t.day), at = (r?.day ?? t.day) + delta;
        const into = intoSlot(t.slot, r);
        const time = t.minute !== undefined ? toTime(t.minute) : into.spot ? `${SPOTS[into.spot]}${into.minute === undefined ? '' : ' ' + toTime(into.minute)}` : r?.time ?? SPOTS[t.spot ?? r?.spot] ?? '';
        const { ok, no } = split(drag.ids, toOf(t, drag.from));
        why = ok.length ? no.length ? `${no.length}개는 못 옮겨요` : '' : no[0].why;
        top = `${dayText(at)}${time ? ' · ' + time : ''}`;
        if (ok.length) t.el.classList.add('mv-drop');
        const key = ok.join() + ':' + t.day + ':' + (t.spot ?? t.slot) + ':' + t.minute;
        if (ok.length && drag.pre?.key !== key) drag.pre = { key, ...preview(ok, toOf(t, drag.from)) };
      }
      const pre = t && !why ? drag.pre : null;
      g.replaceChildren(...[h('b', {}, top), pre?.path && h('small.mv-path', {}, hop(pre.path)), h('span', {}, drag.ids.length > 1 ? `${title(o.id)} 외 ${drag.ids.length - 1}개` : t ? title(o.id) : '놓을 요일 위로 옮겨 주세요'),
        drag.tail > 0 && h('small', {}, `따라오는 ${drag.tail}개`), pre?.days.slice(0, 2).map((x) => h('small', {}, `${WEEK[x.day % 7]} ${x.before}개 → ${x.after}개`)), pre?.fresh.length > 0 && h('small.no', {}, `새 충돌 ${pre.fresh.length}개`), pre?.rules.length > 0 && h('small.no', {}, '나오는 규칙이 바뀌어요'), why && h('small.no', {}, why), drag.ids.length > 1 && h('i', {}, String(drag.ids.length))].flat().filter(Boolean));
      g.style.left = Math.max(4, Math.min(innerWidth - g.offsetWidth - 16, ev.clientX + 12)) + 'px';
      g.style.top = Math.max(4, Math.min(innerHeight - g.offsetHeight - 4, ev.clientY + 12)) + 'px';
    };
    const onMove = (ev) => {
      if (ev.pointerId !== down.pointerId) return;
      const far = Math.hypot(ev.clientX - down.clientX, ev.clientY - down.clientY);
      // 누르자마자 밀었으면 화면을 미는 것. 바쁠 때는 타이머와 움직임의 처리 차례가 뒤바뀌므로 누른 시간은 사건의 시각으로 잰다
      if (touch && far > 10 && ev.timeStamp - down.timeStamp < HOLD) return stop();
      if (!drag) {
        if (touch ? far <= 10 : far < 6) return;
        clearTimeout(timer);
        start(); if (!drag) return;
      }
      over(ev); pan(ev);
    };
    const onUp = (ev) => {
      if (ev.pointerId !== down.pointerId) return;
      // 타이머보다 뗀 것이 먼저 처리돼도 길게 누른 것은 길게 누른 것이다
      if (!drag && touch && ev.type === 'pointerup' && ev.timeStamp - down.timeStamp >= HOLD) { clearTimeout(timer); start(); }
      const d = drag, t = d?.target, to = t && toOf(t, d.from);
      stop();
      if (!d) return;
      swallow(true);
      // 터치로 길게 눌렀다가 그 자리에서 떼면 메뉴
      if (ev.type === 'pointerup' && touch && o.menu && Math.hypot(ev.clientX - down.clientX, ev.clientY - down.clientY) <= 10) return o.menu(ev);
      // 제 칸(같은 날, 같은 시간대 줄)에 다시 놓으면 그대로
      if (ev.type === 'pointerup' && t && !(d.from === t.day && t.spot === undefined && t.minute === undefined && (!t.slot || t.el.contains(el)))) applyMove(d.ids, to);
    };
    const onKey = (ev) => { if (ev.key === 'Escape' && drag) { ev.stopPropagation(); ev.preventDefault(); stop(); swallow(); } };
    const hold = (ev) => drag && ev.preventDefault();
    /** 끌고 난 뒤의 누름은 고르기가 아니다 */
    const swallow = (lifted) => {
      const eat = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
      addEventListener('click', eat, { capture: true, once: true });
      // 뗀 곳에 따라 click이 안 올 수 있다. 남겨 두면 다음 누름을 먹으므로 바로 뺀다
      const off = () => setTimeout(() => removeEventListener('click', eat, true), 0);
      if (lifted) off(); else addEventListener('pointerup', off, { capture: true, once: true });
    };
    const stop = () => {
      clearTimeout(timer); clearTimeout(roll);
      removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp); removeEventListener('pointercancel', onUp);
      removeEventListener('keydown', onKey, true); removeEventListener('touchmove', hold);
      if (drag) { drag.target?.el.classList.remove('mv-drop'); for (const x of drag.dim) x.classList.remove('mv-no'); drag.ghost.remove(); document.body.classList.remove('mv-dragging'); drag = null; }
    };
    addEventListener('pointermove', onMove); addEventListener('pointerup', onUp); addEventListener('pointercancel', onUp);
    addEventListener('keydown', onKey, true);
    if (touch) { addEventListener('touchmove', hold, { passive: false }); timer = setTimeout(() => { start(); if (drag) over(down); }, HOLD); }
  });
  el.addEventListener('dragstart', (ev) => ev.preventDefault());
}

// ── 누름 메뉴(오른쪽 누름 · 메뉴 글쇠 · 터치로 길게) ──
let menuOff = null;
/** ev = 연 사건. ids가 여럿이면 옮기기 · 복제는 모두에 */
function openMenu(ev, id, ids = [id]) {
  ev.preventDefault?.();
  if (document.body.classList.contains('mv-dragging')) return;
  menuOff?.();
  const v = EV.get(id), back = ev.target?.closest?.('button'), own = ids.some((x) => EV.get(x)?.own), flow = window.FLOW?.showLinks;
  const item = (label, on, why) => h('button', { role: 'menuitem', disabled: !!why, title: why || undefined, onclick: () => { menuOff(); on(); } }, label, why && h('small', {}, why));
  const many = ids.length > 1 ? ` ${ids.length}개` : '';
  const box = h('div.mv-menu', { role: 'menu', 'aria-label': v.title }, h('b', {}, many ? `고른 것${many}` : v.title),
    item('열기', () => openEvent(id)),
    item('옮기기' + many, () => pickDay(ids), ids.every(stuck) && stuck(id)),
    item('복제' + many, () => duplicate(ids), !own && '원래 있던 것은 복제할 수 없어요.'),
    item('플로우에서 보기', () => (flow ? flow(id) : go(id))),
    item('테스트 플레이', () => { if (v.own) playReal(id); else { openEvent(id); play(); } }));
  const r = back?.getBoundingClientRect(), x = ev.clientX || r?.left || 8, y = ev.clientY || r?.bottom || 8;
  document.body.append(box);
  box.style.left = Math.max(4, Math.min(innerWidth - box.offsetWidth - 4, x)) + 'px';
  box.style.top = Math.max(4, Math.min(innerHeight - box.offsetHeight - 4, y)) + 'px';
  const list = () => [...box.querySelectorAll('button:not([disabled])')];
  const key = (e) => {
    if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); menuOff(); back?.focus(); return; }
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault(); e.stopPropagation();
    const l = list(); l[(l.indexOf(document.activeElement) + step + l.length) % l.length].focus();
  };
  const out = (e) => !box.contains(e.target) && menuOff();
  menuOff = () => { menuOff = null; box.remove(); removeEventListener('keydown', key, true); removeEventListener('pointerdown', out, true); };
  addEventListener('keydown', key, true); addEventListener('pointerdown', out, true);
  list()[0].focus();
}

export { applyMove, chevron, copyWeek, counter, dayText, dragMove, duplicate, followers, openMenu, pickDay, preview, setValues, stuck };

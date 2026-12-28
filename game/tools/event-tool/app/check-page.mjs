import { nativeConditions } from './original.mjs';
import { gradeChanges, weeklyChanges } from './reach.mjs';
import { statText } from './text.mjs';
// 검수: 저장을 막는 것(오류)과 알아 둘 것(알림 · 시간 충돌). 누르면 그 이벤트 자리로 간다.
import { h, icon } from './dom.mjs';
import { DB, ui } from './state.mjs';
import { EV, REV, statRefs } from './model.mjs';
import { rowOf } from './seat.mjs';
import { clashes, offHours } from './time.mjs';
import { entries, entry, reviewList } from './entries.mjs';
import { problems, whereId } from './changes.mjs';
import { go } from './map.mjs';
import { paint } from './frame.mjs';
import { openWriter } from './writer.mjs';

const GROUPS = { error: '오류', note: '알림', clash: '시간 충돌', link: '연결', review: '검토 목록' };
const SAY = { error: '고치지 않으면 저장할 수 없어요.', note: '저장은 되지만 확인해 주세요. 난이도는 이 브라우저에서 직전에 본 기준과 비교해요.', clash: '같은 때에 몰리거나 서로 기다리는 것이에요.', link: '끊어진 연결과 서로 되도는 고리예요. 확인해 주세요.', review: '배치 유형을 자료만으로 정하지 못해 지금 동작 그대로 둔 것이에요.' };
let cache = { rev: -1 };
function findings() {
  if (cache.rev !== REV) {
    const all = problems(), list = all.map((p) => { const id = whereId(p.where); return { group: p.soft ? 'note' : 'error', ids: id ? [id] : [], text: p.text }; });
    for (const { id, ref } of statRefs()) {
      if (!ref.grade) continue;
      const e = entry(id);
      for (const who of ref.who === 'me' ? e?.v.for ?? [] : [ref.who]) {
        const c = { ...ref, who };
        for (const message of gradeChanges(c,e?.t))
          list.push({group:'note',ids:[id],text:`${statText(c)} ${c.grade}등급 · ${message}`});
      }
    }
    for (const [key,mark] of Object.entries(DB.marks)) {
      if (!mark.limits) continue;
      const id=key.split('#')[0], e=entry(id);
      if (!e) continue;
      for (const c of nativeConditions(e.v)) {
        const r=mark.limits[c.stat];
        if (!r) continue;
        if (r.weeks) {
          const changes=weeklyChanges(c,r);
          if (changes) list.push({group:'note',ids:[id],text:statText(c)+' · '+changes});
        } else for (const message of gradeChanges({...c,grade:r.grade,fallback:r.min},e.t))
          list.push({group:'note',ids:[id],text:`${statText(c)} ${r.grade}등급 · ${message}`});
      }
    }
    const known = new Set(list.filter((x) => x.group === 'error').flatMap((x) => x.ids));
    for (const { v, t } of entries()) { const why = t.edit && offHours(rowOf(v)); if (why && !known.has(v.id)) list.push({ group: 'note', ids: [v.id], text: why }); }
    for (const c of clashes(entries())) list.push({ group: 'clash', ids: c.ids.slice(0, 6), text: c.text, kind: c.kind, level: c.level });
    const { broken, loops } = window.FLOW.refs();
    for (const b of broken) list.push({ group: 'link', ids: EV.has(b.id) ? [b.id] : [], text: b.text });
    for (const [kind, text] of [['run', '끝없이 이어지는 고리예요.'], ['wait', '서로를 기다려서 나오지 못할 수 있어요.']]) for (const g of loops[kind]) list.push({ group: 'link', ids: g.slice(0, 6), text });
    for (const r of reviewList()) list.push({ group: 'review', ids: [r.id], text: `${r.id} · ${r.text}` });
    cache = { rev: REV, list };
  }
  return cache.list;
}
/** 급한 차례. 처음에는 개수가 있는 것 중 앞의 것을 연다 */
const URGENT = ['error', 'clash', 'link', 'note', 'review'];
/** 지금 판정이 아는 시간 충돌의 이름(clashes의 kind) */
const CLASH = { room: '같은 방', member: '같은 멤버', busy: '답 기다림', early: '일찍 감', order: '앞뒤 순서' };
/** 등급 알림의 긴 문장 → { head, cells: [[주, 무엇]], rest }. 문장은 reach.mjs가 만든다 */
function gradeParts(text) {
  const cells = [], put = (w, v) => cells.push([w, v]);
  let head = text, rest = '';
  const at = text.search(/\d+주(?:부터)?[ ,]/);
  if (at < 0 || !/(→|대체값)/.test(text)) return null;
  head = text.slice(0, at).replace(/(이전 기준과 달라요\.)?\s*·?\s*$/, '').trim();
  const body = text.slice(at), tail = /^(.*?)\s*대체값 (\S+) 이상을 써요\.$/.exec(body);
  if (tail) {
    for (const w of tail[1].match(/\d+주(부터)?/g) ?? []) put(w, `대체값 ${tail[2]}`);
  } else {
    for (const part of body.split(/ · |, /)) {
      const m = /^(\d+주) (.+?) → (.+)$/.exec(part) ?? /^(\d+주) (대체값 .+)$/.exec(part);
      if (m) put(m[1], m[3] === undefined ? m[2] : `${m[2]}→${m[3]}`); else rest += (rest && ', ') + part;
    }
  }
  if (!cells.length) return null;
  // 같은 값이 이어지는 주는 「1~4주」로
  const out = [];
  for (const [w, v] of cells) {
    const n = +/\d+/.exec(w)[0], last = out.at(-1);
    if (last && last.v === v && last.to === n - 1 && !w.endsWith('부터') && !last.open) last.to = n; else out.push({ from: n, to: n, v, open: w.endsWith('부터') });
  }
  return { head, rest, cells: out.map((c) => [c.open ? `${c.from}주부터` : c.from === c.to ? `${c.from}주` : `${c.from}~${c.to}주`, c.v]) };
}
const opened = new Set();
const title = (id) => EV.get(id)?.title ?? id;
/** 글에서 고칠 오류면 집필 화면의 그 칸(제목 · 대본 줄 번호). 조건이나 날짜 문제면 undefined */
function spotOf(id, text) {
  const cmds = DB.events[id]?.cmds;
  if (!cmds) return undefined;
  if (text.startsWith('제목을')) return 'title';
  const blank = (t) => !String(t ?? '').trim(), ask = (ok) => cmds.findIndex((c) => c.c === 'ask' && ok(c)), hit = (i) => (i < 0 ? undefined : String(i));
  if (text.startsWith('글이 하나도')) { const i = cmds.findIndex((c) => c.c === 'say' || c.c === 'ask'); return String(i < 0 ? cmds.length : i); }
  if (text.startsWith('빈 글이')) return hit(cmds.findIndex((c) => c.c === 'say' && blank(c.text)));
  if (text.startsWith('이름이 빈 답')) {
    const i = ask((c) => c.opts.some((o) => blank(o.label))), k = i < 0 ? 0 : cmds[i].opts.findIndex((o) => blank(o.label));
    return i < 0 ? undefined : k ? `${i}.${k}` : String(i);
  }
  if (text.startsWith('답이 하나뿐')) return hit(ask((c) => c.opts.length < 2));
  if (text.startsWith('답은 네 개까지')) return hit(ask((c) => c.opts.length > 4));
  return undefined;
}
const goRow = (id, text = '') => h('button.go', { onclick: () => { const at = spotOf(id, text); at === undefined ? go(id) : openWriter({ id, at }); } }, h('span', {}, h('b', {}, title(id))), icon('next'));
function what(x) {
  const g = x.group === 'note' && gradeParts(x.text);
  if (g) return h('div.fwhat', {}, g.head && h('span', {}, g.head), h('span.gcells', { title: x.text }, g.cells.map(([w, v]) => h('span.gcell', {}, h('small', {}, w), v.replace(/^([SABCD])→\1 /, '$1 기준 ')))), g.rest && h('span', {}, g.rest));
  return h('div.fwhat', {}, x.group === 'review' ? x.text.slice(x.text.indexOf(' · ') + 3) : x.text);
}
const level = (x) => (x.group === 'clash' ? CLASH[x.kind] ?? '시간 충돌' : GROUPS[x.group]);
const row = (x) => h('div.finding.f-' + x.group + (x.level ? '.l-' + x.level : ''), {}, h('span.flv', {}, level(x)), h('div.fgo', {}, x.ids.map((id) => goRow(id, x.text))), what(x));
/** 같은 이벤트의 것은 한 줄로 묶고 펼친다 */
function grouped(list) {
  const by = new Map();
  list.forEach((x, i) => { const key = x.group !== 'clash' && x.ids.length === 1 ? x.group + x.ids[0] : i; (by.get(key) ?? by.set(key, []).get(key)).push(x); });
  return [...by.values()];
}
/** 묶은 줄의 한 마디: 등급 알림은 지표 이름, 나머지는 첫 문장 */
const brief = (xs) => [...new Set(xs.map((x) => (x.group === 'note' && gradeParts(x.text)?.head) || x.text))].join(' · ');
function block(xs) {
  if (xs.length === 1) return row(xs[0]);
  const x = xs[0], key = x.group + x.ids[0], open = opened.has(key);
  return h('div.fgroup', {}, h('div.finding.f-' + x.group, {}, h('span.flv', {}, level(x)), h('div.fgo', {}, goRow(x.ids[0], xs.find((y) => spotOf(y.ids[0], y.text) !== undefined)?.text)),
    h('div.fwhat.one', {}, h('span.fsum', { title: xs.map((y) => y.text).join('\n') }, brief(xs)), h('button.fmore', { 'aria-expanded': String(open), onclick: () => { open ? opened.delete(key) : opened.add(key); paint(); } }, `${xs.length}건 ${open ? '접기' : '펼치기'}`))),
    open && xs.map((y) => h('div.finding.sub', {}, h('span'), h('span'), what(y))));
}
function checkPage(box) {
  const all = findings(), count = (k) => all.filter((x) => x.group === k).length;
  const g = GROUPS[ui.check] ? ui.check : URGENT.find(count) ?? 'error', list = all.filter((x) => x.group === g), rows = grouped(list);
  const tabs = h('div.ftabs', { role: 'group', 'aria-label': '검수 갈래' }, Object.entries(GROUPS).map(([k, name]) => h('button' + (k === g ? '.on' : '') + (count(k) ? '.has.f-' + k : ''), { 'aria-pressed': String(k === g), onclick: () => { ui.check = k; ui.scroll.check = 0; paint(); } }, `${name} ${count(k)}`)));
  const page = h('div.checks.g-' + g, { onscroll: () => { ui.scroll.check = page.scrollTop; } },
    all.length ? [h('p.fsay', {}, SAY[g]), rows.slice(0, 100).map(block), rows.length > 100 && h('p.fnone', {}, `${rows.length - 100}줄 더 있어요. 위의 것부터 고쳐 주세요.`), !list.length && h('p.fnone', {}, '없어요.')] : h('p.fnone.ok', {}, '저장할 수 있어요'));
  box.replaceChildren(h('div.fchk', {}, h('nav.fnav', {}, h('h2', {}, '검수'), tabs), page));
  // 눌러서 갔다 돌아와도 보던 자리
  page.scrollTop = ui.scroll.check ?? 0;
}

export { checkPage, findings };

// 게임이 「봤다」고 적지 않는 원고(DATA.deaf)가 나왔는지를, 저장에 실제로 남은 글과 원고를 짝지어 찾는다. 읽기만 한다.
// 글이 저장에 남지 않는 원고(화면이 그때 만드는 글)는 여기서 찾을 수 없다. 그런 것은 끝까지 「미측정」이다.

const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), HOLE = /\{[^}]*\}|○○/;
const pattern = (text, title) => { const parts = text.trim().split(title ? /\{[^}]*\}|○○|우리 팀/ : HOLE), lit = parts.join('').trim(), key = [...parts].sort((a, b) => b.length - a.length)[0].trim(); return { lit, key, src: parts.map(esc).join('[^\\n]{0,24}?') }; };
/** 이벤트 맵 → 찾을 글. 다른 이벤트에도 있는 글과 너무 짧은 글은 쓰지 않는다 */
export function marksOfData(DATA) {
  const deaf = DATA.deaf.map((d) => new RegExp(d)), off = (v) => deaf.some((d) => d.test(v.id + '#main')), uses = new Map(), out = [];
  const kin = (id) => id.split('/').slice(0, 2).join('/'), add = (lit, id) => (uses.get(lit) ?? uses.set(lit, new Set()).get(lit)).add(kin(id)), texts = (v) => [...(v.id.startsWith('BUZZ/') ? [[v.title, true]] : []), ...(v.beats ?? []).flatMap((b) => (b.lines ?? []).filter((l) => l[0] !== '나').map((l) => [String(l[1] ?? ''), false]))];
  for (const v of DATA.events) for (const [t, title] of texts(v)) add(pattern(t, title).lit, v.id);
  for (const v of DATA.events) if (off(v)) for (const [t, title] of texts(v)) { const p = pattern(t, title); if (p.lit.replace(/\s/g, '').length < 6 || p.key.length < 4 || uses.get(p.lit).size > 1) continue; out.push({ id: v.id, key: p.key, re: p.lit.length < 12 || title ? `^${p.src}$` : p.src }); }
  return out;
}
export const ready = async () => marksOfData((await import('../build.mjs')).DATA);

/** 한 판에 하나. found = { 이벤트: [나온 날 수, 처음 날, 마지막 날] } */
export function ears(marks) {
  const list = marks.map((m) => ({ ...m, re: new RegExp(m.re) })), known = new Map(), at = new Set(), found = {};
  const put = (id, day) => { const x = found[id]; if (!x) found[id] = [1, day, day]; else if (x[2] !== day) { x[0]++; x[2] = day; } };
  const hear = (where, text, day) => { if (!text || at.has(where)) return; at.add(where); let ids = known.get(text); if (!ids) known.set(text, ids = [...new Set(list.filter((m) => text.includes(m.key) && m.re.test(text)).map((m) => m.id))]); for (const id of ids) put(id, day); };
  const day = (t) => Math.floor(t / 1440);
  return { found, listen(s, now) {
    for (const p of s.feed?.posts ?? []) if (p.at <= now) { hear('p' + p.id, p.text, day(p.at)); (p.lines ?? []).forEach((l, i) => hear('p' + p.id + '.' + i, l, day(p.at))); }
    for (const b of s.feed?.buzz ?? []) if (b.at <= now) { hear('b' + b.id, b.title, day(b.at)); (b.excerpt ?? []).forEach((l, i) => hear('b' + b.id + '.' + i, l, day(b.at))); }
    for (const x of s.feed?.signals ?? []) { const k = 'g' + x.id; if (!at.has(k)) { at.add(k); put('TREND/' + x.kind, x.day); } }
    for (const t of s.chat?.threads ?? []) if (t.at <= now && !t.heldForReply) (t.lines ?? []).forEach((l, i) => hear('t' + t.id + '.' + i, l.text, day(t.at)));
    for (const m of s.inbox ?? []) { const k = 'm' + (m.id ?? '') + m.text; hear(k, m.text, m.day ?? s.day); hear(k + '!', m.title, m.day ?? s.day); }
    for (const t of s.life?.brief ?? []) if (typeof t === 'string') hear('l' + s.day + t, t, s.day);
  } };
}

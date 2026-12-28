// 인물 변경 묶음(character-edits/v1)의 검사와 계산. 파일을 읽고 쓰지 않는다(그건 character-apply.mjs).
import { ART, ENTITY, NEW, PEOPLE, fieldOf, pairRule, same, show } from './fields.mjs';
import { bytesOf, imageRule, sha } from './image.mjs';
import { add, cut, put, rowOf } from './json-edit.mjs';

export const FORMAT = 'character-edits/v1', MAX = 2000;
const isBox = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const only = (x, keys) => { const got = Object.keys(x); return got.length === keys.length && keys.every((k) => Object.hasOwn(x, k)); };

/** 묶음의 모양. 문제가 있으면 [{ text }] */
export function shape(b) {
  if (!isBox(b) || !only(b, ['format', 'base', 'changes', ...('files' in b ? ['files'] : [])]) || b.format !== FORMAT) return [{ text: `인물 편집기에서 만든 파일이 아니에요(${FORMAT}).` }];
  if (typeof b.base !== 'string' || !/^[0-9a-f]{40}$/.test(b.base)) return [{ text: '기준 버전이 없어요. 인물 편집기에서 다시 만들어 주세요.' }];
  if (!Array.isArray(b.changes) || !b.changes.length || b.changes.length > MAX) return [{ text: '변경이 없거나 너무 많아요.' }];
  const out = [], seen = new Set();
  b.changes.forEach((c, i) => {
    const bad = (text) => out.push({ i, text: `${i + 1}번째 변경: ${text}` });
    if (!isBox(c) || !only(c, ['entity', 'id', 'field', 'before', 'after'])) return bad('모양이 맞지 않아요.');
    if (typeof c.entity !== 'string' || !Object.hasOwn(ENTITY, c.entity)) return bad('고칠 수 없는 대상이에요.');
    if (typeof c.id !== 'string' || !ENTITY[c.entity].id.test(c.id)) return bad('ID가 맞지 않아요.');
    if (typeof c.field !== 'string' || !fieldOf(c.entity, c.field)) return bad(`고칠 수 없는 칸이에요: ${String(c.field).slice(0, 40)}`);
    const key = `${c.entity}|${c.id}|${c.field}`;
    if (seen.has(key)) return bad(`같은 칸이 두 번 있어요: ${c.id} ${c.field}`);
    seen.add(key);
  });
  if ('files' in b) {
    if (!Array.isArray(b.files) || b.files.length > 40) return [...out, { text: '그림 목록이 맞지 않아요.' }];
    const names = new Set();
    for (const f of b.files) {
      const m = isBox(f) && only(f, ['path', 'data']) && typeof f.path === 'string' && typeof f.data === 'string' ? ART.exec(f.path) : null, bytes = m && bytesOf(f.data);
      const why = !m ? '그림을 둘 수 없는 자리예요.' : names.has(f.path) ? '같은 그림이 두 번 있어요.' : !bytes ? '그림을 읽지 못했어요.' : sha(bytes).slice(0, 12) !== m[2] ? '그림 내용이 파일 이름과 달라요.' : imageRule(bytes, m[3]);
      if (why) out.push({ text: `그림 ${m ? f.path : ''}: ${why}` }); else names.add(f.path);
    }
  }
  return out;
}

/** 원본에 넣어 본다. read(파일 이름) = 지금 글 → { files: Map(이름 → 고친 글), done, kept, bad }
 *  has(그림 자리) = 이미 있는 그림인가. art = 새로 둘 그림(write)과 이제 아무도 안 쓰는 이 묶음의 그림(drop)
 *  locks(id) = 다른 원본과 함께 바꿔야 해서 막은 칸(locks.mjs)
 *  전 건을 다 본 뒤 bad가 하나라도 있으면 files는 빈다. */
export function plan(bundle, read, { locks = () => ({}), has = () => false } = {}) {
  const bad = shape(bundle), done = [], kept = [], files = new Map(), touched = new Map(), art = { write: [], drop: [] };
  if (bad.length) return { files, art, done, kept, bad };
  const now = (f) => files.get(f) ?? read(f);
  for (const c of bundle.changes) {
    const f = fieldOf(c.entity, c.field), raw = now(f.file), box = ENTITY[c.entity].box, row = rowOf(raw, c.id, box), at = row?.keys.get(c.field), name = `${c.id} ${f.label}`;
    if (c.field === NEW) {
      const value = row ? JSON.parse(raw.slice(row.start, row.end)) : null, why = f.rule(c.after, null, c.id);
      if (why) bad.push({ change: c, text: `${c.id}: ${why}` });
      else if (same(value, c.after)) kept.push(c);
      else if (!same(value, c.before) || (c.before && c.after)) bad.push({ change: c, now: value, conflict: true, text: value && !c.before ? `${c.id}는 그사이 다른 인물(${value.name})이 쓰고 있어요. 새 번호로 다시 등록해 주세요.` : `${c.id}: 등록한 뒤 내용이 바뀌어서 되돌릴 수 없어요.` });
      else { files.set(f.file, c.after ? add(raw, box, c.after) : cut(raw, box, c.id)); done.push(c); }
      continue;
    }
    if (!row) { bad.push({ change: c, text: `${c.id}: 원본에 없는 ID예요.` }); continue; }
    if (!at) { bad.push({ change: c, text: `${name}: 원본에 이 칸이 없어요.` }); continue; }
    const src = JSON.parse(raw), value = JSON.parse(raw.slice(at.start, at.end)), why = f.rule(c.after, src);
    if (why) { bad.push({ change: c, text: `${name}: ${why}` }); continue; }
    if (same(value, c.after)) { kept.push(c); continue; }
    if (!same(value, c.before)) { bad.push({ change: c, now: value, conflict: true, text: `${name}: 그사이 원본이 바뀌었어요. 원래 값 「${show(c.before)}」 · 지금 값 「${show(value)}」 · 내 값 「${show(c.after)}」` }); continue; }
    const lock = locks(c.id)[c.field]; if (lock && !('only' in lock && same(lock.only, c.after))) { bad.push({ change: c, text: `${name}: ${lock.text}` }); continue; }
    files.set(f.file, put(raw, row, c.field, c.after));
    done.push(c);
    touched.set(`${c.entity}|${f.file}|${c.id}`, c);
  }
  for (const [key, c] of touched) {
    const [entity, file, id] = key.split('|'), rows = JSON.parse(now(file))[ENTITY[entity].box];
    for (const p of pairRule(entity, rows.find((m) => m.id === id), rows)) bad.push({ change: c, text: `${id}: ${p.text}` });
  }
  // 초상화는 파일과 자리를 함께 넣는다: 자리만 있고 그림이 없으면 막고, 되돌린 뒤 아무도 안 쓰는 그림은 뺀다
  if (done.some((c) => c.entity === 'person')) {
    const used = new Set(JSON.parse(now(PEOPLE)).people.map((p) => p.portrait).filter(Boolean)), sent = new Map((bundle.files ?? []).map((f) => [f.path, f]));
    for (const c of done) { const p = c.field === NEW ? c.after?.portrait : c.field === 'portrait' ? c.after : null; if (p && !sent.has(p) && !has(p)) bad.push({ change: c, text: `${c.id}: 초상화 파일이 묶음에 없어요.` }); }
    for (const [p, f] of sent) if (used.has(p) && !has(p)) art.write.push(f); else if (!used.has(p) && has(p)) art.drop.push(f);
  }
  return bad.length ? { files: new Map(), art: { write: [], drop: [] }, done: [], kept: [], bad } : { files, art, done, kept, bad };
}
/** 전후를 뒤집은 묶음(반영한 것을 되돌릴 때) */
export const flip = (b) => ({ ...b, changes: b.changes.map((c) => ({ ...c, before: c.after, after: c.before })).reverse() });

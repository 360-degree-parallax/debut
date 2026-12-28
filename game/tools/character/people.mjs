// 인물 명부: 게임 원본(roster-seeds · roster-profile)을 ID로 합친 목록. 이벤트 툴이 심어 간다(build.mjs).
// 첫 팀 네 명만 있는 바이블 항목(member-data.mjs)과는 따로 읽는다. 안 적힌 칸은 비워 두고 빌드를 멈추지 않는다.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { data, GAME, read } from '../event-tool/load.mjs';
import { table } from '../event-tool/member-data.mjs';
import { MEMBER, PEOPLE, PERSON, SEEDS, same, show } from './fields.mjs';
import { lockReader } from './locks.mjs';

const BIBLE = '00-bible/02-character.md';

const version = () => { try { return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: GAME, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return /^[0-9a-f]{40}$/.test(process.env.GITHUB_SHA ?? '') ? process.env.GITHUB_SHA : '0'.repeat(40); } };

/** 바이블 「취미와 사복」의 두 표에 적힌 첫 팀의 값 { 이름: { 칸: 값 } }. 표가 없으면 빈 것 */
export function bibleFacts(text) {
  const out = {};
  try {
    for (const r of table(text, '멤버', '생일 · 고향', '프로필 특기')) {
      const [when, ...town] = r['생일 · 고향'].split(' · '), m = /(\d+)월 (\d+)일/.exec(when);
      out[r.멤버] = { birthday: m && `${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`, hometown: town.join(' · '), specialty: r['프로필 특기'] };
    }
    const at = text.lastIndexOf('\n| 표승재 |', text.indexOf('| 멤버 | 생일 · 고향 |')), row = table(text.slice(at), ...Object.keys(out))[0];
    for (const n in out) out[n].hobbies = row[n].split(' · ');
  } catch { /* 표가 옮겨졌으면 견주지 않는다. 원본은 게임 프로필이다 */ }
  return out;
}

export function people(sources = {}) {
  const src = (n) => sources[n] ?? data(n), profile = src('roster-profile'), seeds = src('roster-seeds').members, more = src('people'), extra = new Map(more.members.map((m) => [m.id, m])), first = new Set(src('first-cast').assignment.members), bible = bibleFacts(sources.bible ?? read('../' + BIBLE));
  const locks = lockReader(join(GAME, '..')), problems = [], notes = [], byId = new Map(profile.members.map((p) => [p.id, p]));
  const rows = seeds.map((s) => {
    const p = byId.get(s.id) ?? {}, values = {}, missing = [], clash = {};
    for (const k of Object.keys(MEMBER)) { const from = MEMBER[k].file === SEEDS ? s : MEMBER[k].file === PEOPLE ? extra.get(s.id) ?? {} : p; if (k in from) values[k] = from[k]; else missing.push(k); }
    if (missing.length) notes.push(`원본　${s.id} ${s.name}: 안 적힌 칸 ${missing.map((k) => MEMBER[k].label).join(', ')}`);
    for (const [k, v] of Object.entries(bible[s.name] ?? {})) if (v && k in values && !same(v, values[k])) { clash[k] = v; notes.push(`${BIBLE}　${s.name} ${MEMBER[k].label}: 바이블 「${show(v)}」 · 게임 「${show(values[k])}」`); }
    const art = p.portrait && existsSync(join(GAME, 'public', p.portrait)) ? p.portrait : null;
    return { id: s.id, kind: 'member', first: first.has(s.id), name: s.name, art, values, missing, ...(Object.keys(clash).length ? { bible: clash } : {}), locks: locks(s.id) };
  });
  for (const p of profile.members) if (!seeds.some((s) => s.id === p.id)) problems.push(`data/roster-profile.json　${p.id}: 이름 명부(roster-seeds.json)에 없는 ID`);
  for (const p of more.people) {
    const art = p.portrait && existsSync(join(GAME, 'public', p.portrait)) ? p.portrait : null, values = Object.fromEntries(Object.keys(PERSON).filter((k) => k in p).map((k) => [k, p[k]]));
    if (p.portrait && !art) problems.push(`data/people.json　${p.id} ${p.name}: 초상화 파일이 없음 ${p.portrait}`);
    rows.push({ id: p.id, kind: 'person', first: false, name: p.name, art, values, missing: Object.keys(PERSON).filter((k) => !(k in p)), locks: {} });
  }
  for (const m of more.members) if (!seeds.some((s) => s.id === m.id)) problems.push(`data/people.json　${m.id}: 이름 명부에 없는 멤버 ID`);
  for (const s of seeds) if (!byId.has(s.id)) problems.push(`data/roster-seeds.json　${s.id}: 프로필 명부(roster-profile.json)에 없는 ID`);
  for (const x of [seeds, more.people, more.members, profile.members]) if (new Set(x.map((m) => m.id)).size < x.length) problems.push('인물 명부　겹친 ID');
  return { rev: version(), rows, words: profile.giftTags, problems, notes };
}

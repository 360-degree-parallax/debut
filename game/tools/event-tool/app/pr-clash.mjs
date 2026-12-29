// 열린 PR끼리 같은 이벤트의 같은 것을 고치는지 견준다. PR의 바뀐 줄(patch)에서 이벤트와 바뀐 종류를 읽는다.
// 같은 원고 · 같은 효과면 「겹침」, 같은 이벤트라도 다른 종류거나 같은 파일일 뿐이면 「참고」. 못 읽은 것은 못 읽었다고 적고 없는 것으로 치지 않는다.
// 로그인 없는 조회는 한 시간에 60번이라, 누를 때만 읽고 한 번에 STEP개까지 읽는다. 같은 커밋은 다시 읽지 않는다.
import { getLocal, putLocal } from './kept.mjs';
import { get } from './github.mjs';
import { entries } from './entries.mjs';

const STEP = 20;
/** 이벤트 원고 · 게임 값이 든 파일만 본다 */
const isData = (f) => (/^game\/(data|config)\/.*\.json$/.test(f) || /^04-scenario\/.*\.json$/.test(f)) && !/(reach|event-map)\.json$/.test(f); // 뒤의 둘은 도구가 만드는 결과
const FIELD = [[/"(art|img|image|pic|picture|mood|cut|bgm|sfx|bg|pose|focus)"/, 'art'], [/"(fx|delta|deltas|gain|rapport|chemi|guard|stamina|mental|motivation|popularity|cost|reward|op|stat)"/, 'fx'], [/"(cond|day|until|when|spot|need|needs|from|min|max|week|weeks|if|after|chance)"/, 'cond'], [/"(next|go|then|follow|link)"/, 'link']];
export const NAMES = { text: '원고', opts: '선택지 문구', cond: '발생 조건', fx: '지표 효과', link: '사건 연결', art: '이미지 · 연출', etc: '종류를 모름', value: '게임 값' };

/** 글 → 이벤트. 여러 이벤트가 쓰는 글(공통 원본)이면 모두 */
export function textIndex(list) {
  const at = new Map(), put = (t, id, k) => { t = String(t ?? '').trim(); if (t.length < 4) return; const l = at.get(t) ?? at.set(t, []).get(t); if (!l.some((x) => x.id === id)) l.push({ id, k }); };
  const walk = (cmds, id) => { for (const c of cmds ?? []) { if (c.c === 'say') put(c.text, id, 'text'); for (const o of c.opts ?? []) { put(o.label, id, 'opts'); walk(o.list, id); } for (const a of c.arms ?? []) walk(a.list, id); } };
  for (const { v } of list) { put(v.title, v.id, 'text'); for (const p of v.pages ?? []) walk(p.list, v.id); }
  return at;
}
const quotedText = (l) => /"[^"]*[가-힣][^"]*"/.test(l);
/** 바뀐 줄 → [{ ev, k, sign, text }]. 글이 아닌 줄은 바로 앞뒤 글의 이벤트로 본다 */
export function unitsIn(file, patch, index) {
  const out = [], config = file.startsWith('game/config/');
  for (const hunk of patch.split(/^@@.*$/m).slice(1)) {
    const lines = hunk.split('\n').filter((l) => /^[ +-]/.test(l)).map((l) => {
      const quoted = [...l.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => { try { return JSON.parse(`"${m[1]}"`).trim(); } catch { return m[1]; } });
      // 「표승재　글」처럼 한 칸에 이름과 글을 같이 적는 자료도 있다
      // 더한 줄의 글이 다른 이벤트에도 있는 흔한 말이면 그 이벤트를 고친 것이 아니다. 있던 줄로만 이벤트를 찾는다
      const hits = l[0] === '+' ? [] : quoted.flatMap((q) => index.get(q) ?? index.get(q.split('　').at(-1)) ?? []);
      return { l, hits, key: /"([\w.#-]+)"\s*:/.exec(l)?.[1] };
    });
    let near = lines.find((x) => x.hits.length)?.hits.map((x) => x.id) ?? [];
    const path = []; // 게임 값: 들여쓰기로 읽은 자리. 바깥 이름을 모르는 value · status 같은 이름만으로는 견주지 않는다
    for (const x of lines) {
      if (x.hits.length) near = x.hits.map((y) => y.id);
      if (config && x.key) { const deep = /^\s*/.exec(x.l.slice(1))[0].length; while (path.length && path.at(-1)[0] >= deep) path.pop(); path.push([deep, x.key]); }
      if (x.l[0] === ' ' || !x.l.slice(1).trim().replace(/[[\]{},]/g, '')) continue;
      const text = x.l.slice(1).trim().slice(0, 400), sign = x.l[0];
      if (config) { const own = path.map(([, k]) => k).filter((k) => !/^(value|status|source|_\w+)$/.test(k)); out.push({ ev: x.key && own.length ? `${file.split('/').at(-1)} · ${own.join('.')}` : null, k: 'value', sign, text }); continue; }
      const k = FIELD.find(([re]) => re.test(x.l) && !x.hits.length)?.[1] ?? (x.hits[0]?.k || (quotedText(x.l) ? 'text' : 'etc'));
      // 새로 쓴 글은 그 자리의 이벤트로 본다. 어느 이벤트인지 모르면 비워 둔다
      for (const ev of new Set(x.hits.length ? x.hits.map((y) => y.id) : near)) out.push({ ev, k, sign, text });
      if (!x.hits.length && !near.length) out.push({ ev: null, k, sign, text });
    }
  }
  return out;
}
/** prs: [{ no, title, files: [{ f, units }] }], mine = 내 변경이 닿은 이벤트 → { hit: 같은 것, note: 다른 종류 · 같은 파일 } */
export function clashOf(prs, mine = []) {
  const by = new Map(), files = new Map(), hit = [], note = [];
  for (const p of prs) for (const { f, units } of p.files) {
    (files.get(f) ?? files.set(f, new Set()).get(f)).add(p.no);
    for (const u of units ?? []) if (u.ev) { const e = by.get(u.ev) ?? by.set(u.ev, new Map()).get(u.ev), l = e.get(p.no) ?? e.set(p.no, []).get(p.no); l.push({ ...u, f }); }
  }
  const told = new Set();
  for (const [ev, who] of by) {
    const nos = [...who.keys()], kinds = [...new Set([...who.values()].flat().map((u) => u.k))];
    if (mine.includes(ev)) hit.push({ ev, k: null, mine: true, sides: nos.map((no) => ({ no, units: who.get(no) })) });
    if (nos.length < 2) continue;
    for (const f of new Set([...who.values()].flat().map((u) => u.f))) told.add(f);
    const same = kinds.filter((k) => k !== 'etc' && nos.filter((no) => who.get(no).some((u) => u.k === k)).length > 1);
    // 두 PR이 똑같이 고친 줄은 부딪치지 않는다
    for (const k of same) {
      const sides = nos.filter((no) => who.get(no).some((u) => u.k === k)).map((no) => ({ no, units: who.get(no).filter((u) => u.k === k) })), sig = new Set(sides.map((s) => s.units.map((u) => u.sign + u.text).sort().join('\n')));
      if (sig.size > 1) hit.push({ ev, k, sides }); else note.push({ ev, k, why: '똑같이 고쳤어요', nos });
    }
    if (!same.length) note.push({ ev, why: `서로 다른 것을 고쳐요 · ${kinds.map((k) => NAMES[k]).join(', ')}`, nos });
  }
  for (const [f, nos] of files) if (nos.size > 1 && !told.has(f)) note.push({ file: f, why: '같은 파일의 다른 자리를 고쳐요', nos: [...nos] });
  return { hit, note };
}

let kept = getLocal('clash') ?? { at: 0, prs: [] }, busy = false, failed = false;
export const clash = () => ({ ...kept, busy, failed, left: kept.prs.filter((p) => !p.files).length });
/** 열린 PR을 읽는다. 바뀐 것이 없는 PR은 다시 읽지 않는다 */
export async function readClash(done) {
  if (busy) return;
  busy = true; failed = false; done();
  try {
    const open = (await get('/pulls?state=open&sort=updated&direction=desc&per_page=100')) ?? [], was = new Map(kept.prs.map((p) => [p.no + p.sha, p])), index = textIndex(entries());
    const prs = open.map((p) => ({ no: p.number, title: p.title, ref: p.head.ref, sha: p.head.sha, at: p.updated_at, url: p.html_url, ...(was.get(p.number + p.head.sha)?.files && { files: was.get(p.number + p.head.sha).files, blind: was.get(p.number + p.head.sha).blind }) }));
    kept = { at: Date.now(), prs };
    await Promise.all(prs.filter((p) => !p.files).slice(0, STEP).map(async (p) => {
      const l = await get(`/pulls/${p.no}/files?per_page=100`).catch(() => { failed = true; return null; });
      if (!l) return;
      const data = l.filter((f) => isData(f.filename));
      p.files = data.map((f) => ({ f: f.filename, units: f.patch ? unitsIn(f.filename, f.patch, index).slice(0, 400) : null }));
      p.blind = [...data.filter((f) => !f.patch).map((f) => f.filename), ...(l.length === 100 ? ['101번째 파일부터'] : [])];
    }));
    putLocal('clash', kept);
  } catch { failed = true; }
  busy = false; done();
}

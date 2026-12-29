// 지표마다 「조건」과 「값 변경」을 한 곳씩 센다. DOM · 화면 상태 없는 순수 함수(시험에서 그대로 부른다).
//   - 툴로 넣은 것(새 이벤트 · 더한 것)은 model.mjs statRefs()를 그대로 받는다. 여기서 다시 훑지 않는다.
//   - 게임에 있던 이벤트의 글(조건 · 답의 효과)만 여기서 읽는다.
//   - 이름이 없는 것(「그 멤버」, 두 사람 합 …)은 어느 멤버에도 넣지 않고 day(그날의 멤버)로 둔다.
import { statHow } from './refs.mjs';

export const GROUPS = ['관계', '컨디션', '퍼포먼스', '활동 능력', '경영', '팀 · 팬덤', '매니저'];
/** 조건에서만 읽는 묶음. 직접 만드는 지표의 분류로는 못 고른다 */
export const LEVEL = '레벨';
/** 「직접 만든 것」의 묶음 이름 */
export const MADE = '직접 만든 것';
const PERFORM = ['vocal', 'dance', 'rap', 'stage'];
const OLDGROUP = { 관계: '관계', 컨디션: '컨디션', 그룹: '팀 · 팬덤', 회사: '경영', '매니저 기술': '매니저', '매니저 자질': '매니저' };
export const groupOf = (s) => (s.own ? MADE : s.cond ? LEVEL : s.group === '실력' ? (PERFORM.includes(s.id) ? '퍼포먼스' : '활동 능력') : OLDGROUP[s.group] ?? '매니저');
/** 올라가면 나쁜 지표 */
const LOWER = new Set(['guard']);
/** 좋아지면 1, 나빠지면 -1, 모르면 0 */
export const tone = (stat, dir) => (dir === 'set' ? 0 : (dir === 'up') !== LOWER.has(stat) ? 1 : -1);

const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const unquote = (t) => t.replace(/「[^」]*」|“[^”]*”/g, '');
const atoms = (c) => (!c ? [] : c.all ? c.all.flatMap(atoms) : c.any ? c.any.flatMap(atoms) : [c]);

/** 글을 읽는 틀. members = [{ id, name }], stats = [{ id, name }] */
export function reader(stats, members, vals = {}) {
  const byName = new Map(stats.map((s) => [s.name, s.id]));
  if (byName.has('가진 돈')) byName.set('돈', byName.get('가진 돈'));
  const names = [...byName.keys()].sort((a, b) => b.length - a.length).map(esc).join('|');
  const short = members.map((m) => [m.id, new RegExp(`${esc(m.name)}|${esc(m.name.slice(1))}`)]), all = members.map((m) => m.id);
  const whoIn = (t) => short.filter(([, re]) => re.test(t)).map(([id]) => id);
  /** 「승재 신뢰도 52 이상」 「경계심이 높음」 「멘탈이나 체력이 낮음」 */
  const need = new RegExp(`(?<=^|[\\s·(])(${names})(?:(?:·|이나 )(?:${names}))*(?:이|가)?\\s*(?:합\\s*)?(?:점수\\s*)?(?:(\\d[\\d,]*(?:\\.\\d+)?)\\s*점?\\s*(이상|이하|미만|초과)|(높|낮|보통))`, 'g');
  return {
    conds(text) {
      const t = unquote(text), out = [];
      for (const m of t.matchAll(need)) {
        const sum = /합\s*\d/.test(m[0]), who = whoIn(t), list = m[0].match(new RegExp(names, 'g'));
        for (const name of new Set(list)) out.push({ stat: byName.get(name), sum, who: sum || !who.length || /그 멤버|둘의|누군가/.test(t) ? null : who,
          need: m[2] ? { n: Number(m[2].replaceAll(',', '')), op: m[3] } : { n: null, op: m[4] } });
      }
      return out;
    },
    /** 답의 글에 딸린 수치(build의 vals). 글은 읽지 않는다 */
    items: (text) => vals[text] ?? [],
    effects: (text) => (vals[text] ?? []).map((x) => ({ stat: x.stat, who: x.who === 'all' ? all : /^T\d+$/.test(x.who) ? [x.who] : null, delta: x.n, dir: (x.n ?? 1) < 0 ? 'down' : 'up' })),
  };
}

/**
 * views = 게임에 있던 이벤트(own 아닌 것), refs = statRefs(), stats = 지금 지표 목록, forOf(id) = 「멤버마다 하나씩」의 멤버,
 * where(ref) = 툴로 넣은 것의 자리. → Map(stat → { see: [줄], up: [줄], read: [줄] })
 *   see = 조건, up = 값 변경, read = 조건은 아니지만 값을 읽는 곳(글에 넣기 · 다른 지표 계산)
 *   줄 = { id, who: [멤버] | null, day, sum, need: { n, op } | null, delta, dir, text, place: { kind, … } }
 */
export function scan({ views = [], refs = [], stats, members, forOf = () => undefined, where = () => undefined, vals }) {
  const byId = new Map(stats.map((s) => [s.id, s])), out = new Map(stats.map((s) => [s.id, { see: [], up: [], read: [] }])), seen = new Set();
  const read = reader(stats.filter((s) => !s.own), members, vals), all = members.map((m) => m.id);
  const put = (stat, how, row, key) => {
    const s = byId.get(stat), box = out.get(stat);
    if (!box) return;
    const k = `${stat}|${how}|${row.id}|${key}`; if (seen.has(k)) return;
    seen.add(k);
    const mine = s.who === 'member';
    box[how].push({ ...row, who: mine ? row.who ?? null : null, day: mine && !row.who?.length });
  };
  for (const v of views) {
    const cond = (c, place, at) => {
      for (const a of atoms(c)) {
        if (!a.t || a.from || a.ev) continue;
        for (const x of read.conds(a.t)) put(x.stat, 'see', { id: v.id, who: x.who, sum: x.sum, need: x.need, text: a.t, place: { ...place, text: a.t } }, `${at}|${a.t}`);
      }
    };
    const line = (c, beat) => { if (typeof c.only === 'string') cond({ t: c.only }, { kind: 'line', beat }, `line|${beat}`); };
    cond(v.cond, { kind: 'cond' }, 'cond');
    for (const p of v.pages ?? []) {
      cond(p.cond, { kind: 'beat', beat: p.id }, `beat|${p.id}`);
      for (const c of p.list) {
        line(c, p.id);
        for (const o of c.opts ?? []) {
          const place = { kind: 'answer', beat: p.id, ans: o.id, label: o.label };
          cond(o.cond, place, `answer|${p.id}|${o.id}`);
          for (const x of o.list ?? []) line(x, p.id);
          for (const f of o.fx ?? []) if (typeof f === 'string') for (const [i, x] of read.effects(f).entries())
            put(x.stat, 'up', { id: v.id, who: x.who, delta: x.delta, dir: x.dir, need: null, text: f, place }, `${p.id}|${o.id}|${f}|${i}`);
        }
      }
    }
  }
  const every = (id, who) => (who === 'all' ? all : who === 'me' ? forOf(id) ?? null : all.includes(who) ? [who] : null);
  refs.forEach((r, i) => {
    const c = r.ref, s = byId.get(c.stat); if (!s) return;
    const place = where(c) ?? { kind: 'cond' }, base = { id: r.id, who: every(r.id, c.who), sum: false, need: null, text: r.text, place };
    const key = `${place.kind}|${place.at ?? place.beat ?? ''}|${place.ans ?? ''}|${r.text}|${c.who ?? ''}`;
    if (r.how === 'up') {
      const n = typeof c.a === 'number' && (c.op === '+' || c.op === '-') ? (c.op === '-' ? -c.a : c.a) : null;
      put(c.stat, 'up', { ...base, delta: n, dir: statHow(c.op, c.a, s.type === 'flag') }, `${key}|${i}`);
    } else if (c.arms) put(c.stat, 'see', base, key);
    else if (c.grade || c.cmp || c.min !== undefined || c.max !== undefined) {
      const need = c.grade || c.cmp || c.not ? null : s.type === 'flag' ? { n: (c.min ?? 0) >= 1 ? 1 : 0, op: (c.min ?? 0) >= 1 ? '켜짐' : '꺼짐' } : c.min !== undefined ? { n: c.min, op: '이상' } : { n: c.max, op: '이하' };
      put(c.stat, 'see', { ...base, need }, key);
    } else put(c.stat, 'read', base, key); // 글에 넣은 값 · 다른 지표의 계산에 쓰는 값
  });
  return out;
}

const uniq = (l) => new Set(l).size;
/** 목록과 상세에 적는 수 */
export const totals = (box) => ({ up: box.up.length, upEvents: uniq(box.up.map((x) => x.id)), see: box.see.length, seeEvents: uniq(box.see.map((x) => x.id)) });

/** 처음 값 start에서 조건을 채우려면 얼마나 더(덜). 0 = 이미 맞음, null = 셈할 수 없음 */
export function gap(need, start) {
  if (!need || need.n === null || need.n === undefined) return null;
  const { n, op } = need;
  return op === '이상' ? Math.max(0, n - start) : op === '초과' ? Math.max(0, n + 1 - start) : op === '이하' ? Math.min(0, n - start) : op === '미만' ? Math.min(0, n - 1 - start) : null;
}

/** 새 지표 칸의 잘못. f의 숫자는 적은 글 그대로. taken = 이미 있는 이름. → { 칸: 까닭 } */
export function formErrors(f, taken) {
  const out = {}, name = f.name.trim();
  if (!name) out.name = '이름을 적어 주세요.';
  else if (taken.includes(name)) out.name = `「${name}」 지표는 이미 있어요. 다른 이름을 적어 주세요.`;
  if (f.type === 'flag') return out;
  const num = (t) => (String(t).trim() === '' || !Number.isFinite(Number(t)) ? null : Number(t));
  const min = num(f.min), max = num(f.max), bad = '숫자를 적어 주세요.';
  if (min === null) out.min = bad;
  if (max === null) out.max = bad;
  if (min !== null && max !== null && min > max) { out.min = '가장 큰 값보다 커요'; out.max = ''; }
  const inside = (k, t) => {
    const v = num(t);
    if (v === null) out[k] = bad;
    else if (min !== null && max !== null && min <= max && (v < min || v > max)) out[k] = `${min}~${max} 안으로`;
  };
  inside('init', f.init);
  if (f.who === 'member') for (const [m, t] of Object.entries(f.starts ?? {})) if (t !== undefined) inside(m, t);
  return out;
}

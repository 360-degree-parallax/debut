// 수치를 글에 달아 다닌다. 글은 보여 주기만 하고, 셈 · 지표 목록 · 고치기는 이 자료만 읽는다(app/stats.mjs · app/db-count.mjs).
// 칸 하나 { who: 'T01' | 'all' | 'each'(그 멤버) | 'two'(둘) | ''(멤버 지표 아님), stat, n: 양(오르면 +, 정해지지 않으면 null),
//   when?: 'ok'(잘되면) | 'bad'(안되면) | 'if'(다른 조건) | 'chance'(확률), p?: %, later?: 나중에, cap?: 그 값까지 되돌림,
//   once?: 대화 한 번에 한 번(하루 한도), times?: 꼭지마다 n이고 이 수까지 }
// 표시는 꼬리표(\u0001번호\u0002)라 글을 잇고 바꿔도 따라가고, peelAll이 마지막에 걷는다
const META = [], MARK = /\u0001(\d+)\u0002/g;
const ID = { 표승재: 'T01', 진태건: 'T02', 남도하: 'T03', 안준희: 'T20' };
/** 글에서 부르는 이름 → who */
export const whoId = (label) => (/^T\d+$/.test(label) ? label : ID[label] ?? (label === '모두' ? 'all' : /둘/.test(label) ? 'two' : 'each'));
export const it = (who, stat, n, more) => ({ who, stat, n, ...more });
export const v = (text, ...items) => (items.length ? `${text}\u0001${META.push(items.flat()) - 1}\u0002` : text);
export const peel = (s) => ({ text: s.replace(MARK, ''), items: [...s.matchAll(MARK)].flatMap((m) => META[+m[1]]) });
/** 글 하나에 칸 하나 */
export const vn = (text, who, stat, n, w, more) => v(text, it(who, stat, n, { ...(w ? { when: w } : {}), ...more }));
/** 앞말(성공하면 …)을 붙이고 때를 적는다 */
export const when = (prefix, w, s, more) => { const { text, items } = peel(s); return v(prefix + text, ...items.map((x) => ({ ...x, when: w, ...more }))); };
export const also = (s, suffix, w) => { const { text, items } = peel(s); return v(text + suffix, ...items.map((x) => ({ ...x, when: w }))); };

/** 다 만든 이벤트에서 꼬리표를 걷고 「글 → 칸들」 표를 만든다. 같은 글은 같은 칸이어야 한다 */
export function peelAll(events, known) {
  const vals = {}, src = {};
  const clean = (s, isFx, seat) => {
    if (!s.includes('\u0001')) return s;
    const { text, items } = peel(s);
    if (isFx) {
      const got = items.filter((x) => known.has(x.stat)), mine = got.map(({ src: _, ...x }) => x), had = vals[text];
      if (seat && got.some((x) => x.src)) src[seat] = got.map((x) => x.src ?? null);
      if (had && JSON.stringify(had) !== JSON.stringify(mine)) throw Error(`같은 글에 다른 수치: ${text} ${JSON.stringify(had)} ${JSON.stringify(mine)}`);
      if (mine.length) vals[text] = mine;
    }
    return text;
  };
  const walk = (o) => {
    for (const k in o) {
      const x = o[k];
      if (typeof x === 'string') o[k] = clean(x, k === 'fx');
      else if (Array.isArray(x) && k === 'fx') x.forEach((s, i) => { if (typeof s === 'string') x[i] = clean(s, true); else walk(s); });
      else if (x && typeof x === 'object') walk(x);
    }
  };
  // 답의 수치는 어느 이벤트 · 대목 · 답 · 차례인지도 적는다
  for (const e of events) for (const b of e.beats ?? []) for (const o of b.ask ?? []) o.fx?.forEach((s, i) => { if (typeof s === 'string') o.fx[i] = clean(s, true, `${e.id}|${b.id}|${o.id}|${i}`); });
  walk(events);
  return { vals, src };
}

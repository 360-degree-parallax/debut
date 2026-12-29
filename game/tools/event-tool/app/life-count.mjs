// 108주 자동 플레이 기록(dash-108.json)의 셈. DOM · 화면 상태가 없는 순수 함수. 못 잰 것은 null이고 0으로 바꾸지 않는다.
export const CUTS = { '8-9': ['8주', '9주'], '78-910': ['7~8주', '9~10주'], '12-912': ['1~2주', '9~12주'], '24-25': ['24주', '25주'] };
export const GOALS = { b85: '1~2주의 85%', b100: '1~2주와 같게', plan: '기획 권장(주 28.5회)', least: '기획 최소(주 16회)' };
/** 지시서 8.1의 주간 목표. 측정값이 아니라 기획 가정이다 */
export const PLAN = { plan: [5, 5, 3, 2, 3, 5, .5, 2, 2, 1], least: [3, 3, 2, 1, 2, 3, 0, 1, 1, 0] };
export const ALL = 'all';
export const CAUSES = {
  '선행 사건이 안 나옴': '플로우에서 앞 이벤트와 기록 연결을 확인해요.', '요구 수치를 못 채움': '얻는 곳과 요구 수치를 견줘 보세요.', '기간이 짧거나 끝남': '나올 수 있는 날짜와 활동 단계를 늘릴 수 있는지 봐요.',
  '다른 원고와 경쟁': '보내는 차례와 시간대를 봐요.', '그 활동이나 답을 안 고름': '다른 활동으로도 나오게 할지 정해요.', '조건이 안 맞음': '조건을 하나씩 확인해요.', '멤버가 남아 있어 안 나옴': '멤버가 나간 판에서만 나와요. 일부러 잠근 것인지 확인해요.',
  '그림 대기': '맞는 사진을 정하면 나올 수 있어요.', '미측정': '화면에서만 만들고 저장에 남지 않아요. 나왔는지 아닌지 알 수 없어요.', '옛 저장 전용': '새로 시작한 게임에는 이어지지 않아요. 옛 저장을 위해 남겨 둔 글이에요.',
};
const r2 = (x) => Math.round(x * 100) / 100, sum = (l) => l.reduce((a, b) => a + (b ?? 0), 0), mean = (l) => (l.length ? sum(l) / l.length : null);
export const mid = (l) => { const s = l.filter((x) => x !== null).sort((a, b) => a - b), n = s.length; return n ? (s[(n - 1) >> 1] + s[n >> 1]) / 2 : null; };
export const names = (L) => [[ALL, '여섯 방식 평균'], ...Object.entries(L.ways).map(([k, w]) => [k, w.name])];
const pickWays = (L, way) => (way === ALL ? Object.keys(L.ways) : [way]);

const MEMO = new WeakMap();
/** 고른 방식의 주마다. 평균은 여섯 방식을 같은 무게로 센다. { n 그 주를 다 지낸 판, f 처음 본 것, a 다시 나온 것까지, d 끝까지 본 것, m 합계, p [P10, 중앙값, P90](한 방식일 때), … } */
export function weeks(L, way) {
  if (!MEMO.has(L)) MEMO.set(L, {});
  return (MEMO.get(L)[way] ??= way !== ALL ? L.ways[way].weeks : L.ways[Object.keys(L.ways)[0]].weeks.map((_, i) => {
    const on = Object.values(L.ways).map((w) => w.weeks[i]).filter((x) => x.n), one = (k) => (on.length ? r2(mean(on.map((x) => x[k]))) : null), row = (k) => L.ch.map((_, c) => (on.length ? r2(mean(on.map((x) => x[k][c]))) : null));
    return { n: sum(on.map((x) => x.n)), f: row('f'), a: row('a'), d: row('d'), m: one('m'), p: null, ...Object.fromEntries(['board', 'chars', 'read', 'reply', 'decide', 'said', 'done', 'main', 'wait', 'busy', 'zero', 'open'].map((k) => [k, one(k)])) };
  }));
}
export const base = (L, way) => { const w = weeks(L, way); return L.ch.map((_, c) => r2((w[0].f[c] + w[1].f[c]) / 2)); };
/** 구간(주 [a, b])의 주당 평균 */
export function part(L, way, [a, b]) {
  const l = weeks(L, way).slice(a - 1, b).filter((x) => x.n); if (!l.length) return null;
  const one = (k) => r2(mean(l.map((x) => x[k]))), B = sum(base(L, way)), m = one('m');
  return { n: Math.min(...l.map((x) => x.n)), f: L.ch.map((_, c) => r2(mean(l.map((x) => x.f[c])))), a: L.ch.map((_, c) => r2(mean(l.map((x) => x.a[c])))), m, rate: B ? Math.round((m / B) * 100) : null, low: l[0].p ? r2(mean(l.map((x) => x.p[0]))) : null, zero: one('zero'), chars: one('chars'), read: one('read'), reply: one('reply'), decide: one('decide'), said: one('said'), busy: Math.max(...l.map((x) => x.busy)), wait: one('wait') };
}
/** 상대 밀도 판정(기획용 첫 기준) */
export const grade = (r) => (r === null ? ['', '기준 없음'] : r > 120 ? ['P2', '과밀 검토'] : r >= 85 ? ['ok', '적정'] : r >= 70 ? ['P2', '보완 후보'] : r >= 50 ? ['P1', '부족'] : ['P0', '우선 보완']);
/** 두 구간 견주기. 두 주를 모두 지낸 같은 판끼리 */
export const cut = (L, way, k) => (way === ALL ? L.all : L.ways[way]).cut[k];

/** 부족한 접점: 주 · 채널마다 목표에서 실측을 뺀다. 다른 주의 넘침으로 메우지 않는다.
 *  [구간][채널] = { goal, now, lack 부족, back 기존 원고로 회복(실험 안 한 구간은 null), net 남는 부족 } */
export function lack(L, way, goal) {
  const w = weeks(L, way), B = base(L, way), want = L.ch.map((_, c) => (goal === 'b85' ? B[c] * .85 : goal === 'b100' ? B[c] : PLAN[goal][c])), t = L.tries.at(-1);
  const adds = t && pickWays(L, way).map((k) => t.by[k]?.add).filter(Boolean), add = (i, c) => { const l = (adds ?? []).map((a) => a[i]?.[c]).filter((x) => x !== undefined && x !== null); return l.length ? mean(l) : null; };
  return L.spans.slice(1).map(([a, b]) => L.ch.map((_, c) => {
    const o = { goal: 0, now: 0, lack: 0, net: 0 }; let tried = true;
    for (let i = a - 1; i < b; i++) { const now = w[i].f[c]; if (now === null) continue; const x = add(i, c); if (x === null) tried = false; const short = Math.max(0, want[c] - now); o.goal += want[c]; o.now += now; o.lack += short; o.net += Math.max(0, want[c] - now - (x ?? 0)); }
    for (const k of Object.keys(o)) o[k] = r2(o[k]);
    return { ...o, back: tried ? r2(o.lack - o.net) : null };
  }));
}
/** 새 원고 편수 어림: 남는 부족 ÷ 한 편이 한 판에서 나올 비율. 방식마다 비율이 달라 폭이 생긴다. 근거가 없으면 null */
export function pieces(L, c, net) { const u = L.use[c]?.filter((x) => x > 0); return !u?.length ? null : net <= 0 ? [0, 0] : [Math.ceil(net / Math.max(...u)), Math.ceil(net / Math.min(...u))]; }
/** 전체 집필 어림. 방식마다의 부족을 더하지 않는다: 구간 · 채널마다 여섯 방식의 가운데(권장) 값 하나만 쓴다 */
export function total(L, goal, pick = mid) {
  const by = Object.keys(L.ways).map((k) => lack(L, k, goal)); let n = 0, net = 0, hold = 0; const spans = [], ch = L.ch.map(() => 0);
  L.spans.slice(1).forEach((_, s) => { let here = 0; L.ch.forEach((_, c) => { const x = pick(by.map((l) => l[s][c].net)), u = mid(L.use[c] ?? []); net += x; if (!u) { hold += x; return; } const k = x / u; here += k; ch[c] += k; }); spans.push(Math.ceil(here)); n += here; });
  return { n: Math.ceil(n), net: Math.round(net), hold: Math.round(hold), spans, ch: ch.map(Math.ceil) };
}
/** 안 나온 원고를 까닭마다 */
export function missed(L) { const o = {}; for (const [id, x] of Object.entries(L.items)) if (typeof x === 'string') (o[x] ??= []).push(id); return o; }
/** 기간이 끝나서 못 쓰는 원고: 묶음마다 [이름, 한 판에서 못 쓰고 남는 수] */
export const idle = (L) => L.pools.filter((p) => p.state === '공급 기간 종료').map((p) => [p.name, Math.round(p.stock - mean(Object.values(p.by).map((x) => x.used)))]);
/** 구간마다 읽기 · 선택 답변 · 결정의 몫(%) */
export const mix = (p) => { const t = p.read + p.reply + p.decide; return t ? [p.read, p.reply, p.decide].map((x) => Math.round((x / t) * 100)) : null; };

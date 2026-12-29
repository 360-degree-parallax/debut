// 자동 플레이 기록(run.mjs가 남긴 판들) → 대시보드 요약(dash-108.json)과 CSV.
//   node tools/event-tool/play108/sum.mjs --in <폴더> [--json 파일] [--csv 폴더] [--try 이름=폴더 …]
// --try = 재고 회복 실험을 돌린 폴더. 같은 플레이 방식 · 같은 시드끼리만 견준다.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { stamp } from '../dash-data.mjs';
import { DATA } from '../build.mjs';
import { catalog } from './catalog.mjs';
import { CH, DAYS, hash } from './play.mjs';
import { ANY, TRIALS, WAYS } from './ways.mjs';

export const WEEKS = DAYS / 7, SPANS = [[1, 2], [3, 4], [5, 8], [9, 12], [13, 24], [25, 52], [53, 84], [85, 108]];
const TEAM = ['T01', 'T02', 'T03', 'T20'], NAMES = /표승재|진태건|남도하|안준희|승재|태건|도하|준희/g, N = CH.length;
const r2 = (x) => Math.round(x * 100) / 100, mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
/** 백분위(가까운 두 값 사이를 이음). 빈 목록은 null = 미측정 */
export const at = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), i = (s.length - 1) * p, k = Math.floor(i); return s[k] + ((s[k + 1] ?? s[k]) - s[k]) * (i - k); };

/** 화면이 그때 만들고 저장에 글을 남기지 않는 원고. 나왔는지 알 길이 없어 끝까지 미측정(null)이다 */
export const BLIND = [[/^VISIT\//, '연습을 보러 간 화면이 그 자리에서 만들어요. 저장에 남지 않아요.'], [/^CAST\/reply$/, '정산 화면이 그 자리에서 만들어요. 저장에 남지 않아요.'], [/^SHOOT\/done$/, '촬영한 날만 저장에 남고, 사진 도착 글을 연 것은 남지 않아요.'], [/^EXIT\/pass$/, '면담 화면의 첫 장면이라 저장에 남지 않아요.']];
const blind = (id) => BLIND.find(([re]) => re.test(id))?.[1] ?? null;
const C = catalog(), V = new Map(DATA.events.map((v) => [v.id, v]));
const lines = (v) => (v.beats ?? []).slice(0, 1).flatMap((b) => [...(b.lines ?? []), ...(b.ask?.[0]?.lines ?? [])]);
const CHARS = Object.fromEntries(DATA.events.map((v) => [v.id, lines(v).reduce((n, l) => n + String(l[1] ?? '').length, 0)]));
/** 답에 따라 값이나 다음 이야기가 달라지는 이벤트 */
const DECIDE = new Set(DATA.events.filter((v) => (v.beats ?? []).some((b) => (b.ask ?? []).some((o) => o.fx?.length))).map((v) => v.id));
/** 글만 남는 게시물을 원고로 되돌려 찾기: 첫 글이 같은 이벤트 */
const say = (x) => '#' + hash(String(x ?? '').replace(NAMES, '○')).toString(36);
const BYTEXT = new Map(DATA.events.filter((v) => v.area === 'PULSE').flatMap((v) => [v.title, v.title.replaceAll('○○', '{이름}'), ...(v.beats ?? []).slice(0, 1).flatMap((b) => [b.lines?.[0]?.[1], b.lines?.[1]?.[1]])].filter(Boolean).map((x) => [say(x), v.id])));
const idOf = (key) => (C[key] ? key : BYTEXT.get(key) ?? key);

const FIXED = new Set(['메인 시나리오', '엔딩']);
/** 9주차부터 밤 아홉 시 반이면 게임이 자동으로 채우는 팬 글과 게시판 글(하룻밤 네 개부터). 준비된 원고가 찾아오는 것이 아니라 따로 센다 */
function boards(rows) {
  const night = new Map(), late = (x) => /^(buzz|fan_)/.test(x[11]) && x[1] >= 1290;
  for (const x of rows) if (late(x)) night.set(x[0], (night.get(x[0]) ?? 0) + 1);
  return (x) => late(x) && night.get(x[0]) >= 4;
}
/** 한 판 → 주마다의 수. fresh = 그 판에서 처음 보는 생활 접점, all = 다시 나온 것까지 */
export function tally(run) {
  const weeks = Array.from({ length: WEEKS }, () => ({ f: Array(N).fill(0), a: Array(N).fill(0), d: Array(N).fill(0), who: {}, board: 0, fresh: 0, open: 0, chars: 0, read: 0, reply: 0, decide: 0, done: 0, know: 0, saw: 0, main: 0, hold: 0, none: 0, wait: 0, zero: 0 })), day = new Uint8Array(DAYS), seen = new Map(), gaps = new Map(), busy = new Uint16Array(DAYS), fixed = new Uint8Array(DAYS), board = boards(run.rows);
  for (const x of run.rows) {
    const [d, m, ch, key, who, , c, ask, done, again, main, , opened = null] = x;
    if (d < 0 || d >= DAYS) continue;
    const w = weeks[Math.floor(d / 7)], id = idOf(key);
    if (main) { w.main++; fixed[d] = 1; continue; }
    if (board(x)) { w.board++; if (!again) w.fresh++; continue; }
    w.a[ch]++; const s = seen.get(id); if (s && done) s.ok = 1; if (s && opened !== null) s.open = s.open || opened;
    if (s) { s.n++; gaps.set(id, [...(gaps.get(id) ?? []), d - s.last]); s.last = d; } else seen.set(id, { n: 1, first: d, last: d, ch, ok: done, open: opened });
    if (again) continue;
    w.f[ch]++; day[d] = 1; w.chars += c || CHARS[id] || 0; if (done) { w.done++; w.d[ch]++; } if (opened !== null) { w.know++; w.saw += opened; }
    if (d === 0 && m <= 480) w.open++; // 첫날 아침에 한꺼번에 깔려 있던 것
    for (const t of who ? who.split(' ') : []) w.who[t] = (w.who[t] ?? 0) + 1;
    if (!ask) w.read++; else if (DECIDE.has(id)) { w.decide++; busy[d]++; } else w.reply++;
    if (ask === 2) w.said = (w.said ?? 0) + 1;
  }
  for (const [id, [n, first, last]] of Object.entries(run.hits ?? {})) { if (!seen.has(id)) seen.set(id, { n, first, last, ch: -1, ok: 1, open: 1 }); if (FIXED.has(C[id]?.kind) && first >= 0 && first < DAYS) fixed[first] = 1; }
  for (const [id, [n, first, last]] of Object.entries(run.taps ?? {})) if (!seen.has(id) && C[id]) seen.set(id, { n, first, last, ch: -1, ok: null, open: null }); // 저장에 남은 글로 찾은 것: 나온 것만 안다
  let gap = 0, longest = 0;
  for (let d = 0; d < run.end; d++) { const w = weeks[Math.floor(d / 7)]; if (!fixed[d]) { w.hold++; if (!day[d]) w.none++; } if (day[d]) gap = 0; else { w.zero++; longest = Math.max(longest, ++gap); } w.wait = Math.max(w.wait, run.days[d]?.[1] ?? 0); w.busy = Math.max(w.busy ?? 0, busy[d]); }
  return { weeks, seen, gaps, longest, full: Math.floor(run.end / 7) };
}

export function load(dir) {
  const about = JSON.parse(readFileSync(join(dir, 'about.json'))), runs = readdirSync(dir).filter((f) => f.endsWith('.json.gz')).sort();
  return { about, each: function* () { for (const f of runs) yield JSON.parse(gunzipSync(readFileSync(join(dir, f)))); }, n: runs.length };
}

/** 한 폴더의 판을 모두 모음 */
export function gather(dir) {
  const { about, each } = load(dir), ways = {}, items = new Map(), phase = {};
  for (const run of each()) {
    const W = (ways[run.way] ??= { runs: [], items: 0 }), t = tally(run), wi = Math.max(0, Object.keys(WAYS).indexOf(run.way));
    W.runs.push({ seed: run.seed, end: run.end, state: run.state, why: run.why, debut: run.debut, members: run.members.length, save: run.save, evals: run.evals ?? null, ...t });
    for (const [id, s] of t.seen) { let x = items.get(id); if (!x) items.set(id, x = { ch: s.ch, runs: Array(6).fill(0), n: 0, ok: 0, open: 0, dark: 0, first: [], gap: [] }); if (x.ch < 0) x.ch = s.ch; x.runs[wi]++; x.n += s.n; x.ok += s.ok ? 1 : 0; if (s.open === null || s.open === undefined) x.dark++; else x.open += s.open; x.first.push(s.first); x.gap.push(...(t.gaps.get(id) ?? [])); }
    const per = run.days.map((d) => d?.[0]), board = boards(run.rows); for (const x of run.rows) { const [d, , ch, , , , , , , again, main] = x; if (d < 0 || d >= DAYS || main || again || !per[d] || board(x)) continue; const p = (phase[per[d]] ??= { days: 0, f: Array(N).fill(0) }); p.f[ch]++; }
    for (const p of per) if (p) (phase[p] ??= { days: 0, f: Array(N).fill(0) }).days++;
  }
  return { about, ways, items, phase };
}

/** 주마다: 그 주를 온전히 지낸 판만 분모로 쓴다 */
export function weekly(runs) {
  return Array.from({ length: WEEKS }, (_, w) => {
    const on = runs.filter((r) => r.full > w).map((r) => r.weeks[w]), tot = on.map((x) => x.f.reduce((a, b) => a + b, 0)), avg = (k) => (on.length ? r2(mean(on.map((x) => x[k] ?? 0))) : null);
    return { n: on.length, part: runs.filter((r) => r.full === w && r.end % 7).length, f: CH.map((_, c) => (on.length ? r2(mean(on.map((x) => x.f[c]))) : null)), a: CH.map((_, c) => (on.length ? r2(mean(on.map((x) => x.a[c]))) : null)),
      d: CH.map((_, c) => (on.length ? r2(mean(on.map((x) => x.d[c]))) : null)), m: on.length ? r2(mean(tot)) : null, p: [0.1, 0.5, 0.9].map((q) => (on.length ? r2(at(tot, q)) : null)), who: TEAM.map((t) => (on.length ? r2(mean(on.map((x) => x.who[t] ?? 0))) : null)),
      know: avg('know'), saw: avg('saw'), hold: avg('hold'), none: avg('none'), board: avg('board'), fresh: avg('fresh'), open: avg('open'), chars: avg('chars'), read: avg('read'), reply: avg('reply'), decide: avg('decide'), said: avg('said'), done: avg('done'), main: avg('main'), wait: avg('wait'), busy: avg('busy'), zero: avg('zero') };
  });
}
const pct = (runs, w, c) => runs.filter((r) => r.full > w).map((r) => (c < 0 ? r.weeks[w].f.reduce((a, b) => a + b, 0) : r.weeks[w].f[c]));

/** 두 구간을 모두 지낸 같은 판끼리: [앞 평균, 뒤 평균, 줄어든 판의 비율] (한 주에 몇 개) */
export function paired(runs, [a, b], [c, d]) {
  const on = runs.filter((r) => r.full >= d), rate = (r, x, y, f) => { let n = 0; for (let w = x; w <= y; w++) n += f(r.weeks[w - 1]); return n / (y - x + 1); };
  const row = (f) => { const p = on.map((r) => rate(r, a, b, f)), q = on.map((r) => rate(r, c, d, f)); return on.length ? [r2(mean(p)), r2(mean(q)), r2(mean(p.map((x, i) => +(q[i] < x))))] : null; };
  return { n: on.length, all: row((w) => w.f.reduce((x, y) => x + y, 0)), ch: CH.map((_, i) => row((w) => w.f[i])), zero: row((w) => w.zero), hold: row((w) => w.hold), chars: row((w) => w.chars), ask: row((w) => w.reply + w.decide), board: row((w) => w.board) };
}

// ── 소진 예상: 같은 자리에서 꺼내 쓰는 원고 묶음
const POOLS = [['단체 일상 톡', (v) => v.id.startsWith('CASUAL/') && v.lane === '단톡'], ...TEAM.map((t, i) => [`${['승재', '태건', '도하', '준희'][i]} 일상 톡`, (v) => v.id.startsWith('CASUAL/') && v.lane === ['표승재', '진태건', '남도하', '안준희'][i]]),
  ['멤버 글', (v) => v.area === 'PULSE' && C[v.id].show === 'PULSE' && ['표승재', '진태건', '남도하', '안준희'].includes(v.lane)], ['팬 이야기 글', (v) => v.lane === '팬 이야기'], ['첫 두 달 팬 글', (v) => v.lane === '첫 두 달 팬 글'],
  ['전화', (v) => v.lane === '전화' && v.id.startsWith('CALL/')], ['관계 장면', (v) => ['관계 장면', '둘의 장면', '약속이 꼬인 뒤'].includes(v.lane)], ['저녁 장면', (v) => v.lane === '저녁 장면'],
  ['둘 · 회사 · 공백기 이야기', (v) => ['둘의 이야기', '회사', '공백기', '2년 차', '앨범 이야기'].includes(v.lane) && v.id.startsWith('SERIES/')], ['개인 대화 이야기', (v) => v.lane === '개인 대화'], ['돌발', (v) => v.id.startsWith('INC/')]];
export function pools(ways, last = WEEKS) {
  return POOLS.map(([name, on]) => {
    const list = DATA.events.filter(on), ids = new Set(list.map((v) => v.id));
    const by = Object.fromEntries(Object.entries(ways).map(([way, { runs }]) => {
      const used = [], ends = [], gapAt = []; let out = 0;
      for (const r of runs) {
        const firsts = [...r.seen].filter(([id]) => ids.has(id)).map(([, s]) => Math.floor(s.first / 7) + 1).sort((a, b) => a - b); used.push(firsts.length);
        if (firsts.length) ends.push(firsts.at(-1)); if (firsts.length >= ids.size) out++;
        const has = new Set(firsts); let g = null; for (let w = (firsts[0] ?? 1); w <= r.full - 1; w++) if (!has.has(w) && !has.has(w + 1)) { g = w; break; } if (g) gapAt.push(g);
      }
      return [way, { used: r2(mean(used) ?? 0), last: at(ends, 0.5), gap: at(gapAt, 0.5), out: r2(out / Math.max(1, runs.length)) }];
    }));
    // 못 나온 까닭: 모든 판에서 안 나온 원고만 본다
    const never = list.filter((v) => !Object.values(ways).some(({ runs }) => runs.some((r) => r.seen.has(v.id)))), closed = list.filter((v) => v.day?.[1] != null && v.day[1] < last * 7 - 1).length;
    const use = mean(Object.values(by).map((x) => x.used)) / Math.max(1, ids.size), state = use >= 0.95 ? '원고 소진' : closed / Math.max(1, ids.size) > 0.5 ? '공급 기간 종료' : never.length / Math.max(1, ids.size) > 0.3 ? '조건 잠김' : '108주 안에 안 떨어짐';
    return { name, stock: ids.size, closed, never: never.length, ids: never.map((v) => v.id), state, by };
  });
}

// ── 한 번도 안 나온 원고의 까닭. 자료에 적힌 기간과 조건으로만 나눈다. 못 나온다는 판정이 아니다. 게임이 본 기록을 남기지 않는 것은 미측정
const flat = (c) => (!c ? [] : c.all ? c.all.flatMap(flat) : c.any ? [c.any.flatMap(flat)[0]].filter(Boolean) : [c]);
export function whyNot(v, live) {
  const cs = flat(v.cond), text = cs.map((c) => c.t ?? '').join(' ');
  if (v.lane.startsWith('옛 저장') || /옛 저장/.test(text)) return '옛 저장 전용';
  if (blind(v.id)) return '미측정';
  if (/사진을 정할 때까지 올리지 않음/.test(text)) return '그림 대기';
  if (cs.some((c) => c.from && !c.not && c.from.ev && !live.seen.has(c.from.ev))) return '선행 사건이 안 나옴';
  if (/팀에 없|나간 뒤|떠난|나감/.test(text) || v.id.startsWith('ALUMNI/')) return '멤버가 남아 있어 안 나옴';
  if (/\d+ (이상|이하|미만|초과)/.test(text)) return '요구 수치를 못 채움';
  if (cs.some((c) => c.from && !c.not)) return '그 활동이나 답을 안 고름';
  if (v.day?.[1] != null) return '기간이 짧거나 끝남';
  return cs.length ? '조건이 안 맞음' : '다른 원고와 경쟁';
}

/** 안 나온 원고가 어느 자리에 들지. 나온 것은 나온 자리를 그대로 쓴다 */
const seat = (v) => { const c = C[v.id], team = TEAM.map((t, i) => ['표승재', '진태건', '남도하', '안준희'][i]); if (c.kind === '돌발 이벤트') return 8; if (c.kind === '주말 이벤트') return 9; if (v.lane === '전화') return 6; if (c.show === 'POST' || c.kind === 'POST') return 3; if (c.show === 'PULSE' || c.kind === 'PULSE') return team.includes(v.lane) || v.id.startsWith('PP/') ? 4 : 5; if (c.show === 'LINK' || c.kind === 'LINK') return v.lane === '단톡' ? 0 : team.includes(v.lane) ? 1 : 2; return 7; };
/** 등록 → 연결 → 기간 후보 → 조건 충족 → 발생 → 열람 → 끝까지. 열람은 자동 플레이가 실제로 연 채널만 알고, 나머지(dark)는 0이 아니라 모름이다. 조건 충족은 엔진이 남기지 않아 「적어도」로만 센다 */
function funnel(life, items, g) {
  const rows = CH.map((name) => ({ name, made: 0, linked: 0, inTime: 0, met: 0, out: 0, open: 0, dark: 0, done: 0, blind: 0, week: Array(WEEKS).fill(0), loose: 0 }));
  for (const v of life) {
    const why = items[v.id], x = g.items.get(v.id), c = rows[x?.ch >= 0 ? x.ch : seat(v)], off = why === '옛 저장 전용' || why === '그림 대기'; c.made++; if (off) continue; c.linked++;
    const [a, b] = v.day ?? []; if (a == null) c.loose++; else for (let w = Math.floor(a / 7); w <= Math.min(WEEKS - 1, Math.floor((b ?? a) / 7)); w++) c.week[w]++;
    if (a == null || a < DAYS) c.inTime++; if (why === '미측정') { c.blind++; continue; }
    if (x || why === '다른 원고와 경쟁' || why === '기간이 짧거나 끝남') c.met++; if (x) { c.out++; if (x.open) c.open++; else if (x.dark) c.dark++; if (x.ok) c.done++; }
  }
  return rows;
}
/** 닿을 수 있는 원고 한 편이 한 판에서 실제로 나올 비율(방식마다). 새 원고 편수를 어림할 때 나누는 수 */
const yields = (g, order) => CH.map((_, c) => { const l = [...g.items].filter(([id, x]) => x.ch === c && C[id]).map(([, x]) => x); return l.length < 5 ? null : order.map((w) => r2(l.reduce((n, x) => n + x.runs[Math.max(0, Object.keys(WAYS).indexOf(w))], 0) / l.length / g.ways[w].runs.length)); });

// ── 부족분: 주마다 목표에서 실측을 빼고, 다른 주의 넘침으로 메우지 않는다
export function short(weeks, base, rate) { return SPANS.slice(1).map(([a, b]) => CH.map((_, c) => { let n = 0; for (let w = a; w <= b; w++) { const x = weeks[w - 1]; if (x.f[c] !== null) n += Math.max(0, base[c] * rate - x.f[c]); } return r2(n); })); }
export const baseOf = (weeks) => CH.map((_, c) => r2(((weeks[0].f[c] ?? 0) + (weeks[1].f[c] ?? 0)) / 2));

export function build(dir, tries = {}) {
  const g = gather(dir), order = Object.keys(g.ways).every((w) => TRIALS[w]) ? Object.keys(g.ways) : Object.keys(WAYS).filter((w) => g.ways[w]), all = order.flatMap((w) => g.ways[w].runs), out = {};
  const ways = Object.fromEntries(order.map((w) => { const runs = g.ways[w].runs, weeks = weekly(runs); return [w, { name: ANY[w].name, how: ANY[w].how, runs: runs.length, end: count(runs.map((r) => r.state)), left: count(runs.map((r) => r.members)), debut: at(runs.map((r) => r.debut).filter((x) => x != null), 0.5), none: runs.filter((r) => r.debut == null).length, longest: at(runs.map((r) => r.longest), 0.5), base: baseOf(weeks), weeks, evals: evals(runs), cut: cuts(runs) }]; }));
  const seen = new Set(g.items.keys()), live = { seen };
  const life = DATA.events.filter((v) => !['메인 시나리오', '엔딩', '활동 · 업무 · 결산'].includes(C[v.id].kind) || v.id.startsWith('SERIES/'));
  const items = {}; for (const v of life) { const x = g.items.get(v.id); items[v.id] = x ? [x.runs, Math.round(at(x.first, 0.5)), r2(x.n / x.runs.reduce((a, b) => a + b, 0)), x.gap.length ? Math.round(at(x.gap, 0.5)) : null] : whyNot(v, live); }
  const use = yields(g, order), pass = funnel(life, items, g);
  const again = [...g.items].filter(([, x]) => x.gap.length).map(([id, x]) => ({ id, n: r2(x.n / x.runs.reduce((a, b) => a + b, 0)), runs: x.runs.reduce((a, b) => a + b, 0), gap: Math.round(at(x.gap, 0.5)), min: Math.min(...x.gap), ch: x.ch })).filter((x) => x.ch >= 0 && x.runs >= all.length / 20).sort((a, b) => b.n * b.runs - a.n * a.runs).slice(0, 60);
  const samples = Object.fromEntries(again.filter((x) => !C[x.id]).map((x) => [x.id, 1]));
  Object.assign(out, { v: { ...g.about, data: stamp(), runs: all.length, plan: g.about.total }, ch: CH, spans: SPANS, ways, all: { cut: cuts(all) }, phase: Object.fromEntries(Object.entries(g.phase).map(([k, p]) => [k, { days: p.days, f: p.f.map((n) => r2(n / Math.max(1, p.days) * 7)) }])), pools: pools(g.ways), funnel: pass, seat: Object.fromEntries(life.filter((v) => typeof items[v.id] === 'string').map((v) => [v.id, seat(v)])), use, items, again, blind: Object.fromEntries(life.filter((v) => items[v.id] === '미측정').map((v) => [v.id, blind(v.id)])), linked: { text: [...seen].filter((k) => k[0] === '#').length } });
  out.short = Object.fromEntries([85, 100].map((r) => [r, Object.fromEntries(order.map((w) => [w, short(ways[w].weeks, ways[w].base, r / 100)]))]));
  out.tries = Object.entries(tries).map(([name, d]) => attempt(name, d, g, order));
  return { out, g, samples };
}
/** 월말 · 데뷔 평가: 처음 본 자리에서 넘긴 판, 다시 본 횟수, 데뷔까지 간 판. 기록이 없는 옛 판은 null */
export function evals(runs) {
  if (!runs.length || runs.some((r) => !r.evals)) return null;
  const at0 = (c) => runs.map((r) => r.evals.filter((e) => e.step === c)).filter((l) => l.length), row = (c) => { const l = at0(c); return l.length ? { n: l.length, first: l.filter((e) => e[0].pass).length, avg: r2(at(l.map((e) => e[0].avg), 0.5)), goal: r2(at(l.map((e) => e[0].target), 0.5)), tries: r2(mean(l.map((e) => e.length))) } : null; };
  return { month1: row(0), month2: row(1), debut: row(2), reach: runs.filter((r) => r.debut != null).length, day: at(runs.map((r) => r.debut).filter((x) => x != null), 0.5) };
}
const count = (list) => list.reduce((o, x) => ((o[x] = (o[x] ?? 0) + 1), o), {});
const cuts = (runs) => ({ '8-9': paired(runs, [8, 8], [9, 9]), '78-910': paired(runs, [7, 8], [9, 10]), '12-912': paired(runs, [1, 2], [9, 12]), '24-25': paired(runs, [24, 24], [25, 25]) });
/** 실험: 같은 방식 · 같은 시드 판끼리 구간마다 접점이 얼마나 늘고 줄었는지 */
function attempt(name, dir, g, order) {
  const t = gather(dir), note = existsSync(join(dir, 'try.json')) ? JSON.parse(readFileSync(join(dir, 'try.json'))) : {}, by = {};
  for (const way of order) {
    const a = [], b = []; for (const r of t.ways[way]?.runs ?? []) { const o = g.ways[way].runs.find((x) => x.seed === r.seed); if (o) { a.push(o); b.push(r); } }
    if (a.length) by[way] = { n: a.length, spans: SPANS.map(([x, y]) => CH.map((_, c) => { const on = a.map((r, i) => [r, b[i]]).filter(([p, q]) => p.full >= y && q.full >= y); if (!on.length) return null; let n = 0; for (const [p, q] of on) for (let w = x; w <= y; w++) n += q.weeks[w - 1].f[c] - p.weeks[w - 1].f[c]; return r2(n / on.length / (y - x + 1)); })), add: Array.from({ length: WEEKS }, (_, w) => { const on = a.map((r, i) => [r, b[i]]).filter(([p, q]) => p.full > w && q.full > w); return on.length ? CH.map((_, c) => r2(mean(on.map(([p, q]) => q.weeks[w].f[c] - p.weeks[w].f[c])))) : null; }) };
  }
  return { name, ...note, until: Math.floor(t.about.days / 7), key: t.about.key, runs: Object.values(t.ways).reduce((n, w) => n + w.runs.length, 0), by };
}

const cell = (x) => (x == null ? '' : /[",\n]/.test(x) ? `"${String(x).replaceAll('"', '""')}"` : x);
export function csv(dir, { out, g }) {
  mkdirSync(dir, { recursive: true });
  const save = (name, head, rows) => writeFileSync(join(dir, name), '\ufeff' + [head, ...rows].map((r) => r.map(cell).join(',')).join('\n') + '\n');
  const W = Object.keys(out.ways);
  save('주차별.csv', ['방식', '주차', '채널', '지낸 판', '처음 보는 접점 평균', 'P10', '중앙값', 'P90', '다시 나온 것까지 평균', '1~2주 평균', '1~2주 대비 %'], W.flatMap((w) => out.ways[w].weeks.flatMap((x, i) => [-1, ...CH.keys()].map((c) => { const list = pct(g.ways[w].runs, i, c), B = c < 0 ? r2(out.ways[w].base.reduce((a, b) => a + b, 0)) : out.ways[w].base[c], m = c < 0 ? x.m : x.f[c]; return [ANY[w].name, i + 1, c < 0 ? '합계' : CH[c], x.n, m, ...[0.1, 0.5, 0.9].map((p) => { const v = at(list, p); return v === null ? null : r2(v); }), c < 0 ? (x.n ? r2(x.a.reduce((a, b) => a + b, 0)) : null) : x.a[c], B, m === null ? '미측정' : B ? Math.round((m / B) * 100) : '기준 없음']; }))));
  save('판.csv', ['방식', '시드', '끝난 날', '상태', '데뷔한 날', '마지막 인원', '가장 길게 빈 날', '저장 지문', '까닭'], W.flatMap((w) => g.ways[w].runs.map((r) => [ANY[w].name, r.seed, r.end, r.state, r.debut, r.members, r.longest, r.save, (r.why ?? []).join(' / ').slice(0, 300)])));
  save('멤버별.csv', ['방식', '주차', '승재', '태건', '도하', '준희'], W.flatMap((w) => out.ways[w].weeks.map((x, i) => [ANY[w].name, i + 1, ...x.who])));
  save('부담.csv', ['방식', '주차', '지낸 판', '읽기', '선택 답변', '결정', '답함', '끝까지 감', '글자', '가장 많이 쌓인 미답', '하루 최대 결정', '빈 날', '메인'], W.flatMap((w) => out.ways[w].weeks.map((x, i) => [ANY[w].name, i + 1, x.n, x.read, x.reply, x.decide, x.said, x.done, x.chars, x.wait, x.busy, x.zero, x.main])));
  save('원고.csv', ['번호', '제목', '갈래', '자리', '나온 판', ...W.map((w) => ANY[w].name), '처음 나온 날(중앙값)', '한 판에 나온 날 수', '다시 나온 간격', '안 나온 까닭'], Object.entries(out.items).map(([id, x]) => [id, C[id].title, C[id].kind, C[id].lane, ...(typeof x === 'string' ? [0, ...W.map(() => 0), '', '', '', x] : [x[0].reduce((a, b) => a + b, 0), ...x[0].slice(0, W.length), x[1] + 1, x[2], x[3], ''])]));
  // 고정 사건의 빈틈과 새 접점의 빈틈을 섞지 않는다. 다시 나온 비율 = 그 주에 온 것 가운데 이 판에서 이미 본 것
  save('빈틈.csv', ['방식', '주차', '그 주를 다 지낸 판', '고정 사건이 있는 날', '고정 사건이 없는 날', '처음 보는 접점', '처음 보는 접점이 없는 날', '둘 다 없는 날', '다시 나온 비율 %', '자동 게시판 글(따로)', '연 것 / 열람을 아는 것'], W.flatMap((w) => out.ways[w].weeks.map((x, i) => { const a = x.n ? x.a.reduce((p, q) => p + q, 0) : null; return [ANY[w].name, i + 1, x.n, x.n ? r2(7 - x.hold) : null, x.hold, x.m, x.zero, x.none, a ? Math.round((1 - x.m / a) * 100) : null, x.board, x.n ? `${x.saw} / ${x.know}` : null]; })));
  save('평가.csv', ['방식', '평가', '본 판', '첫 시도에 넘긴 판', '첫 시도 평균(중앙값)', '첫 시도 기준(중앙값)', '본 횟수(평균)', '데뷔한 판', '데뷔한 날(중앙값)'], W.flatMap((w) => { const e = out.ways[w].evals; return e ? [['month1', '첫 월말'], ['month2', '둘째 월말'], ['debut', '데뷔 평가']].map(([k, n]) => [ANY[w].name, n, e[k]?.n ?? 0, e[k]?.first, e[k]?.avg, e[k]?.goal, e[k]?.tries, e.reach, e.day]) : []; }));
  save('미측정.csv', ['번호', '제목', '결과', '까닭 또는 나온 판'], DATA.events.filter((v) => (DATA.deaf ?? []).some((d) => new RegExp(d).test(v.id + '#main')) && out.items[v.id] !== undefined).map((v) => { const x = out.items[v.id]; return [v.id, v.title, x === '미측정' ? 'null(못 잼)' : typeof x === 'string' ? '0(잴 수 있는데 안 나옴)' : '나옴', x === '미측정' ? out.blind[v.id] : typeof x === 'string' ? x : x[0].reduce((a, b) => a + b, 0)]; }));
  save('부족.csv', ['목표', '방식', '구간', '채널', '부족 접점(구간 합)'], [85, 100].flatMap((r) => W.flatMap((w) => out.short[r][w].flatMap((row, i) => row.map((n, c) => [r + '%', ANY[w].name, SPANS[i + 1].join('~') + '주', CH[c], n])))));
}

if (import.meta.filename === process.argv[1]) {
  const args = process.argv.slice(2), arg = (k) => { const i = args.indexOf('--' + k); return i < 0 ? null : args[i + 1]; };
  const tries = Object.fromEntries(args.flatMap((a, i) => (a === '--try' ? [args[i + 1].split('=')] : []))), r = build(arg('in'), tries);
  if (arg('json')) writeFileSync(arg('json'), JSON.stringify(r.out) + '\n'); if (arg('csv')) csv(arg('csv'), r);
  const b = r.out.all.cut['8-9']; console.log(`${r.out.v.runs}판 · 8주 ${b.all?.[0]} → 9주 ${b.all?.[1]}`);
}

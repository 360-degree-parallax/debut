// 툴이 보여 주는 수치(DATA.vals)를 게임이 실제로 바꾸는 값과 대조한다. 셈은 글이 아니라 이 자료를 읽는다.
import { expect, it } from 'vitest';
import activity from '../data/activity.json';
import chat from '../data/chat.json';
import incidents from '../data/incidents.json';
import { REWARDS, rewardOf } from '../src/core/talk';
import { applyChatEffects, choiceEffects } from '../src/core/chat';
import { approachOf, resolveTask, taskDef } from '../src/core/tasks';
import { RULES } from '../src/core/config';
import { checkSpinFound, submitReport } from '../src/core/month-report';
import { payTalk } from '../src/core/talk';
import { chooseIncident, forceIncident } from '../src/core/incidents';
import { Rng } from '../src/core/rng';
import { read as valueOf, write } from '../src/core/stat';
import { monday } from './week1';
// @ts-ignore 툴의 셈
import { effects, parseFx } from '../tools/event-tool/app/stats.mjs';
// @ts-ignore 툴의 글 읽기
import { reader } from '../tools/event-tool/app/db-count.mjs';

type Any = any;
const load = (name: string): Promise<Any> => import(/* @vite-ignore */ name); // tsconfig에 node 형식이 없어 이름을 변수로
const { execFileSync } = await load('node:child_process');
const DATA: Any = JSON.parse(execFileSync('node', ['--input-type=module', '-e', "const { DATA } = await import('./tools/event-tool/build.mjs'); process.stdout.write(JSON.stringify({ events: DATA.events, vals: DATA.vals, stats: DATA.stats, src: DATA.src }))"], { encoding: 'utf8', maxBuffer: 1e8 }));
const answers = (id: string): Any[] => DATA.events.find((e: Any) => e.id === id)?.beats.find((b: Any) => b.id === 'main')?.ask ?? [];
const always = (o: Any) => (o.fx ?? []).flatMap((f: string) => DATA.vals[f] ?? []).filter((x: Any) => !x.when && !x.cap);

it('돌발: 판정 없는 답의 컨디션 · 그룹 지표와 방향이 게임이 바꾸는 것과 같다', () => {
  const CARE = ['stamina', 'mental', 'motivation'], GROUP = ['popularity', 'fandom', 'opinion'];
  let checked = 0;
  for (const def of (incidents as Any).incidents) for (const opt of def.options) {
    if (opt.check || opt.extend) continue;
    const st: Any = monday(), ids = st.members.map((m: Any) => m.id);
    for (const id of ids) for (const k of CARE) write(st, RULES, id, k, 50);
    for (const k of GROUP) write(st, RULES, 'team', k, 50);
    const inc = forceIncident(st, def.id, ids.slice(0, def.pick === 'pair' || def.slots === 2 ? 2 : 1));
    if (!inc) continue;
    const who = inc.members[0]!, now = () => [...CARE.map((k) => valueOf(st, who, k)!), ...GROUP.map((k) => valueOf(st, 'team', k)!)], before = now();
    if (!chooseIncident(st, inc.uid, opt.id, new Rng(1), RULES)) continue;
    const after = now();
    const items = always(answers('INC/' + def.id).find((o) => o.id === opt.id) ?? {});
    // 한 답이 같은 지표를 두 갈래(그 멤버 · 나머지 멤버)로 바꾸면 한 사람의 값으로는 가릴 수 없다
    for (const x of items.filter((a: Any) => items.filter((b: Any) => a.stat === b.stat).length === 1)) {
      const at = x.who === 'each' ? CARE.indexOf(x.stat) : x.who === '' && GROUP.includes(x.stat) ? CARE.length + GROUP.indexOf(x.stat) : -1;
      if (at < 0) continue;
      // 게임은 성격 · 밴드에 따라 양을 늘리거나 줄인다(숨은 값). 같은 지표가 같은 방향으로 바뀌어야 한다
      expect([def.id, opt.id, x.stat, Math.sign(after[at]! - before[at]!)]).toEqual([def.id, opt.id, x.stat, Math.sign(x.n)]);
      checked++;
    }
  }
  expect(checked).toBeGreaterThan(50);
});

it('있던 답의 수치 글마다 셈이 읽을 칸이 있고, 조건부와 나중의 확률을 따로 적는다', () => {
  const read = reader(DATA.stats, [], DATA.vals), kindOf = (id: string) => DATA.stats.find((s: Any) => s.id === id)?.who ?? 'team';
  const fx = DATA.events.flatMap((e: Any) => e.beats.flatMap((b: Any) => (b.ask ?? []).flatMap((o: Any) => o.fx ?? [])));
  // 지표 목록에 있는 지표에 숫자가 붙은 글은 모두 자료가 있다(로열 · 배틀은 툴의 지표가 아니다)
  const names = [...DATA.stats.map((s: Any) => s.name), '대표 신임', '콤비', '크랙'], missing = fx.filter((f: string) => !DATA.vals[f] && !f.startsWith('판정 ') && new RegExp(`(${names.join('|')}) [+−]\\d`).test(f));
  expect(missing).toEqual([]);
  expect(fx.some((f: string) => f.includes('대표 신뢰'))).toBe(false);
  const later = fx.find((f: string) => f.startsWith('다음 달에 들킬 수 있음'));
  expect(parseFx(later, read, kindOf)).toEqual([{ who: '', stat: 'boss', delta: -2, when: 'chance', later: 40, times: 3 }]);
  expect(parseFx('성공하면 표승재 신뢰도 +99', read, kindOf)).toEqual([]); // 자료에 없는 글은 읽지 않는다
});

const rowsOf = (id: string) => {
  const kindOf = (s: string) => DATA.stats.find((x: Any) => x.id === s)?.who ?? 'team';
  return effects(DATA.events.find((e: Any) => e.id === id), reader(DATA.stats, [], DATA.vals), kindOf).rows;
};

it('대화 경험은 한 대화에 한 번이다(LINK/slate 「중재」)', () => {
  const st: Any = monday(), xp = () => st.manager.xp.mediate ?? 0, was = xp();
  for (const key of ['a', 'b']) payTalk(st, RULES, { key: 'slate:' + key, talkId: 'slate', label: key, meta: { skill: 'mediate', rel: {} }, targets: [st.members[0].id] } as Any);
  expect(xp() - was).toBe(RULES.talk.expPerTalk);
  expect(rowsOf('LINK/slate').find((x: Any) => x.stat === 'mediate').max).toBe(RULES.talk.expPerTalk);
});

// 덜 됨(시험 준비가 모자람)
it.skip('좋게 포장은 바로 바뀌는 값과 나중의 확률을 따로 낸다(MONTH/report)', () => {
  const { nowTrust, foundTrust, foundPct } = RULES.notebook.reportSpin, { count } = RULES.notebook.reportPick;
  // 게임: 올릴 때 꼭지마다 nowTrust, 다음 달에 들통난 꼭지마다 foundTrust
  const st: Any = monday(), kinds = ['growth', 'goal', 'incident'];
  st.company.trust = 50;
  st.reports = [{ month: 1, day: st.day, closed: false, ceo: { question: '이달은 어땠어?' }, book: { in: {}, out: {}, end: 0, days: 30 }, topics: kinds.map((kind) => ({ kind, tone: 'bad', spinnable: true, fact: null })) }];
  expect(submitReport(st, RULES, kinds.map((kind) => ({ kind, way: 'spin' })) as Any).ok).toBe(true);
  expect(st.company.trust - 50).toBe(nowTrust * count);
  const was = st.company.trust, found = checkSpinFound(st, RULES, 2);
  expect(st.company.trust - was).toBe(foundTrust * found.length);
  const boss = rowsOf('MONTH/report').filter((x: Any) => x.stat === 'boss');
  expect(boss).toEqual([{ who: '', stat: 'boss', min: 0, max: nowTrust * count }, { who: '', stat: 'boss', min: foundTrust * count, max: 0, later: foundPct }]);
});

const { applyPatch, parts, default: dataPatch } = await load('../tools/data-patch.mjs');
const { readFileSync } = await load('node:fs');
const FILES: Record<string, Any> = { 'activity.json': activity, 'chat.json': chat, 'incidents.json': incidents, 'talk-rewards.json': REWARDS };
const seats: Any[] = Object.values(DATA.src).flat().filter(Boolean);
/** 자료 칸 하나를 덮고 fn을 부른 뒤 되돌린다 */
function patched<T>(seat: string, v: unknown, was: unknown, fn: () => T): T {
  const { file, path } = parts(seat), obj = FILES[file];
  const make = file === 'talk-rewards.json';
  expect(applyPatch(file, obj, { [seat]: { v, was } })).toBe(1);
  try { return fn(); } finally {
    let at = obj;
    for (const k of path.slice(0, -1)) at = at[k];
    if (make) delete (obj.overrides as Any)[path[1]!]; else at[path.at(-1)!] = was;
  }
}

it('고친 것이 없으면 자료가 그대로이고, 모든 자리는 원본에 원래 값이 있다', () => {
  const plugin = dataPatch(() => undefined);
  const raw: Record<string, Any> = {};
  for (const file of Object.keys(FILES)) {
    const code = readFileSync('data/' + file, 'utf8');
    expect(plugin.transform(code, '/game/data/' + file)).toBeNull();
    raw[file] = JSON.parse(code);
    expect(applyPatch(file, raw[file], {})).toBe(0);
    expect(raw[file]).toEqual(JSON.parse(code));
  }
  expect(seats.length).toBeGreaterThan(1000);
  for (const s of seats) {
    const { file } = parts(s.id);
    expect([s.id, applyPatch(file, structuredClone(raw[file]), { [s.id]: { v: s.was, was: s.was } })]).toEqual([s.id, 1]);
    // 톡의 호감 · 신뢰 · 경계심은 eff가 아니라 톡 점수가 정한다
    if (file === 'chat.json') expect(s.id).not.toMatch(/eff\|m\.(rapport|chemi|guard)$/);
  }
});

it('톡 점수를 고치면 게임의 신뢰 변화가 그 값이다', () => {
  const s = seats.find((x) => x.id.startsWith('talk-rewards.json') && x.axis === 'r' && x.max === 2 && !x.was.c);
  const key = parts(s.id).path[1]!;
  const gain = () => {
    const st: Any = monday(), id = st.members[0].id;
    write(st, RULES, id, 'rapport', 30);
    const meta = rewardOf({ key, label: '답', kind: 'daily' } as Any, RULES), was = valueOf(st, id, 'rapport')!;
    payTalk(st, RULES, { key, talkId: 'x', label: '답', meta, targets: [id] } as Any);
    return valueOf(st, id, 'rapport')! - was;
  };
  expect(patched(s.id, { r: 2 }, s.was, gain)).toBeCloseTo(2 * patched(s.id, { r: 1 }, s.was, gain));
  expect(patched(s.id, { r: 1 }, s.was, gain)).toBeGreaterThan(0);
});

/** 자료의 값을 v로 바꿨을 때 게임의 변화를 그대로와 견준다 */
const moved = (s: Any, run: () => number) => ({ was: run(), now: patched(s.id, s.was > 0 ? s.was + 2 : s.was - 2, s.was, run) - 0, to: s.was > 0 ? s.was + 2 : s.was - 2 });

// 덜 됨(시험 준비가 모자람)
it.skip('일상 톡의 효과를 고치면 게임의 지표 변화가 그만큼 바뀐다(chat.json)', () => {
  const s = seats.find((x) => x.id.startsWith('chat.json|') === false && x.id.startsWith('chat.json#templates|') && x.id.endsWith('|m.motivation'));
  const path = parts(s.id).path, scale = (RULES as Any).chat.effectScale;
  const run = () => {
    const st: Any = monday(), id = st.members[0].id;
    write(st, RULES, id, 'motivation', 50);
    let at: Any = chat;
    for (const k of path.slice(0, -1)) at = at[k];
    applyChatEffects(st, 'x', [id], choiceEffects(at, scale), RULES);
    return valueOf(st, id, 'motivation')! - 50;
  };
  const r = moved(s, run);
  expect(r.was).not.toBe(0);
  expect(r.now / r.was).toBeCloseTo(r.to / s.was);
});

it('돌발 답의 값을 고치면 게임의 지표 변화가 그만큼 바뀐다(incidents.json)', () => {
  let checked = 0;
  for (const s of seats.filter((x) => /^incidents\.json#.*\|effects\|m\.(stamina|mental|motivation)$/.test(x.id))) {
    const path = parts(s.id).path, def: Any = (incidents as Any).incidents[Number(path[1])], opt = def.options[Number(path[3])], k = path[5]!.slice(2);
    if (opt.check || opt.extend) continue;
    const run = () => {
      const st: Any = monday(), ids = st.members.map((m: Any) => m.id);
      for (const id of ids) write(st, RULES, id, k, 50);
      const inc = forceIncident(st, def.id, ids.slice(0, def.pick === 'pair' || def.slots === 2 ? 2 : 1));
      if (!inc) return NaN;
      const was = valueOf(st, inc.members[0]!, k)!;
      return chooseIncident(st, inc.uid, opt.id, new Rng(1), RULES) ? valueOf(st, inc.members[0]!, k)! - was : NaN;
    };
    const r = moved(s, run);
    // 게임이 성격에 따라 늘리거나 줄이지 않는 경우만 값이 그대로 나온다
    if (r.was !== s.was) continue;
    expect([s.id, r.now]).toEqual([s.id, r.to]);
    if (++checked === 5) break;
  }
  expect(checked).toBeGreaterThan(0);
});

// 덜 됨(시험 준비가 모자람)
it.skip('활동 일정의 값을 고치면 게임의 지표 변화가 그만큼 바뀐다(activity.json)', () => {
  let checked = 0;
  for (const s of seats.filter((x) => /^activity\.json#tasks\|\d+\|approaches\|\d+\|always\|m\.(stamina|mental|motivation)$/.test(x.id))) {
    const path = parts(s.id).path, def: Any = (activity as Any).tasks[Number(path[1])], appr = def.approaches[Number(path[3])], k = path[5]!.slice(2);
    expect(approachOf(taskDef(def.id)!, appr.id)!.always).toBe(appr.always);
    const run = () => {
      const st: Any = monday(), id = st.members[0].id;
      write(st, RULES, id, k, 60);
      resolveTask(st, { uid: 'x', task: def.id, approach: appr.id, members: [id] } as Any, 600, new Rng(1), RULES, 'success' as Any);
      return valueOf(st, id, k)! - 60;
    };
    const r = moved(s, run);
    expect(r.was).not.toBeNaN();
    expect([s.id, r.now - r.was]).toEqual([s.id, r.to - s.was]);
    if (++checked === 3) break;
  }
  expect(checked).toBeGreaterThan(0);
});

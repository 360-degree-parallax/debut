// 테스트 플레이의 「답마다 비교」: 같은 직전 상태를 답마다 새로 복제해, 게임의 실제 규칙으로 한 번씩 답해 본다.
// 저장 글(serialize)에서 매번 다시 읽으므로 한 갈래의 결과가 다른 갈래에 섞이지 않는다. 난수도 저장 안에 있어 같은 상태면 같은 결과다.
import { act, R } from '../game';
import { bondView } from '../core/bond-scenes';
import { callOptions, threadOptions } from '../core/chat';
import { titleOf } from '../core/event-why';
import { incidentDef } from '../core/incidents';
import { SKILL_LABEL } from '../core/labels';
import type { GameState } from '../core/model';
import { deserialize, serialize } from '../core/save';
import { DB, read } from '../core/stat';
import { tutPick, type TutLineView } from '../core/tutscene';
import { slotNow } from '../core/weekly-prologue';
import type { TestPlay } from './mine';
import { prepare, type Start, type ToolEvent } from './test-start';

/** 지금 답을 기다리는 곳. 못 찾으면 null */
interface Ask {
  options: { id: string; label: string }[];
  /** 고른다. 그 답에 딸린 글을 돌려준다 */
  pick: (s: GameState, id: string) => string[];
  art?: string;
}
export interface Change { who: string; name: string; from: number; to: number }
export interface Branch {
  id: string; label: string; lines: string[]; changes: Change[];
  /** 이 답으로 새로 온 것 · 이어서 나올 것 */
  next: string[]; art?: string; error?: string;
  /** 원고에 적어 둔 수치(읽기 화면은 계산하지 않는다) */
  told?: string[];
  /** 고른 뒤의 저장. 「이 답으로 이어서」가 쓴다 */
  save?: string;
}
export interface Compared { before: string; when: { day: number; minute: number }; rows: Branch[] }

const who = (s: GameState, id: string) => (id === 'manager' ? '나' : s.members.find((m) => m.id === id)?.name ?? id);
const say = (s: GameState, l: { who?: string; from?: string; name?: string; text: string }) => { const n = l.name || who(s, l.who ?? l.from ?? ''); return n ? `${n}: ${l.text}` : l.text; };

/** 장면의 고르기가 나올 때까지 연다. 새 이벤트는 화면이 부르는 start를 대신 부른다 */
function scene(s: GameState): Ask | null {
  let v = tutPick(s, R, slotNow(s));
  if (v?.fresh) { act.tut.start(s, v.id); v = tutPick(s, R, slotNow(s)); }
  if (!v?.choice || v.choice.picked) return null;
  const id = v.id, had = v.lines.length;
  return {
    options: v.choice.options.map(({ id, label }) => ({ id, label })), art: v.art,
    pick(x, opt) {
      act.tut.choose(x, id, opt);
      const got = tutPick(x, R, slotNow(x)), now = got?.id === id ? got : null, more: TutLineView[] = now ? [...now.lines.slice(had), ...(now.choice?.options.find((o) => o.id === opt)?.lines ?? []), ...now.after] : [];
      return more.filter((l) => l.text).map((l) => say(x, l));
    },
  };
}
function call(s: GameState): Ask | null {
  if (!s.chat?.call) return null;
  if (s.chat.call.status === 'ring') act.chat.answer(s);
  const options = callOptions(s, R).map(({ id, label }) => ({ id, label }));
  const lines = (x: GameState) => (x.chat?.call as { lines?: { from: string; text: string }[] } | null)?.lines ?? [], had = lines(s).length;
  return options.length ? { options, pick: (x, opt) => { act.chat.callChoose(x, opt); return lines(x).slice(had).map((l) => say(x, l)); } } : null;
}
function link(s: GameState, room?: string): Ask | null {
  const t = s.chat?.threads.filter((x) => (!room || x.room === room) && threadOptions(s, x).length).at(-1);
  if (!t) return null;
  const had = t.lines.length, of = (x: GameState) => x.chat!.threads.find((y) => y.id === t.id);
  return { options: threadOptions(s, t).map(({ id, label }) => ({ id, label })), pick: (x, opt) => { act.chat.reply(x, t.id, opt); return (of(x)?.lines.slice(had) ?? []).filter((l) => l.text).map((l) => say(x, l)); } };
}
function incident(s: GameState): Ask | null {
  const inc = s.incidents.find((x) => x.status === 'open'), def = inc && incidentDef(inc.id);
  if (!inc || !def) return null;
  return {
    options: def.options.map((o) => ({ id: o.id, label: o.label })),
    pick(x, opt) { const had = x.results.length; act.choose(x, inc.uid, opt); return x.results.slice(had).flatMap((r) => (r.text ? [r.text] : [])); },
  };
}
/** 관계 장면 B01~B18. 고른 뒤 확인까지 눌러 본 기록이 남은 저장으로 잇는다 */
function bond(s: GameState): Ask | null {
  const v = bondView(s);
  if (!v?.choices.length) return null;
  const name = (x: GameState, k: string) => (k === 'N' ? '' : who(x, k === 'M' ? 'manager' : k));
  return {
    options: v.choices.map(({ id, label }) => ({ id, label })),
    pick(x, opt) {
      act.life.bondPick(x, opt);
      const more = (bondView(x)?.lines ?? []).slice(v.lines.length).map(({ line }) => say(x, { name: name(x, line[0]), text: line[1] }));
      act.life.bondClose(x);
      return more;
    },
  };
}
/** 고른 종류의 고르기를 먼저 본다. 상태를 그 고르기 앞까지 민다 */
export const askNow = (s: GameState, room?: string): Ask | null => (s.chat?.call ? call(s) : null) ?? incident(s) ?? (room ? null : bond(s)) ?? (room ? link(s, room) : scene(s) ?? link(s));

const REL = { rapport: '신뢰도', chemi: '호감도', guard: '경계심' }, STATE = { stamina: '체력', mental: '멘탈', motivation: '의욕' };
/** 견줄 지표 전부: 멤버의 실력 · 상태 · 관계, 회사 돈, 툴에서 만든 지표 */
function numbers(s: GameState): Map<string, [who: string, name: string, value: number]> {
  const out = new Map<string, [string, string, number]>(), put = (id: string, k: string, name: string) => { const v = read(s, id, k); if (typeof v === 'number' && Number.isFinite(v)) out.set(`${id}.${k}`, [id === 'team' ? '팀' : who(s, id), name, v]); };
  for (const m of s.members) for (const [k, name] of Object.entries({ ...SKILL_LABEL, ...STATE, ...REL })) put(m.id, k, name);
  for (const [k, d] of Object.entries(DB.stats)) for (const id of d.who === 'team' ? ['team'] : s.members.map((m) => m.id)) put(id, k, d.name);
  out.set('balance', ['회사', '돈', s.company.balance]);
  out.set('popularity', ['팀', '인기', s.group.popularity]);
  return out;
}
const tidy = (n: number) => Math.round(n * 100) / 100;
/** 새로 온 톡 · 메일 · 사건 · 글과 이어서 나올 이벤트 */
function arrived(a: GameState, b: GameState): string[] {
  const fresh = <T,>(x: T[] | undefined, y: T[] | undefined, id: (t: T) => string) => { const had = new Set((x ?? []).map(id)); return (y ?? []).filter((t) => !had.has(id(t))); };
  return [
    ...fresh(a.story?.due, b.story?.due, String).map((id) => `이어서 「${titleOf(id)}」`),
    ...fresh(a.chat?.threads, b.chat?.threads, (t) => t.id).map((t) => `LINK · ${t.room === 'group' ? '단톡' : who(b, t.room)}`),
    ...fresh(a.inbox, b.inbox, (m) => m.id).map((m) => `메일 · ${m.text.split('\n')[0]!.slice(0, 40)}`),
    ...fresh(a.incidents, b.incidents, (i) => i.uid).map((i) => `사건 · ${incidentDef(i.id)?.title ?? i.id}`),
    ...fresh(a.feed?.posts, b.feed?.posts, (p) => p.id).map((p) => `PULSE · ${p.text.slice(0, 40)}`),
  ];
}

/** 고르기가 없으면 까닭을 글로 돌려준다 */
export function compare(from: GameState, room?: string): Compared | string {
  const s = deserialize(serialize(from));
  const first = askNow(s, room);
  if (!first) return '이 상태에는 답을 고르는 곳이 없어요.';
  const before = serialize(s), base = deserialize(before), was = numbers(base);
  const rows = first.options.map((o): Branch => {
    const row: Branch = { ...o, lines: [], changes: [], next: [], ...(first.art ? { art: first.art } : {}) };
    try {
      const x = deserialize(before);
      row.lines = first.pick(x, o.id);
      if (serialize(x) === before) return { ...row, error: '골라도 아무것도 바뀌지 않았어요.' };
      for (const [k, [name, stat, to]] of numbers(x)) { const old = was.get(k)?.[2] ?? 0; if (tidy(old) !== tidy(to)) row.changes.push({ who: name, name: stat, from: tidy(old), to: tidy(to) }); }
      row.next = arrived(base, x);
      const art = tutPick(x, R, slotNow(x))?.art;
      if (row.art && art) row.art = art;
      row.save = serialize(x);
      deserialize(row.save);
    } catch (e) { row.error = e instanceof Error ? e.message : String(e); }
    return row;
  });
  for (const row of rows) row.lines = row.lines.filter((l) => l !== `「${row.label}」`); // 고른 말을 되풀이할 뿐인 결과 글
  return { before, when: { day: s.day, minute: s.minute }, rows };
}

const flat = (t: string) => t.replace(/\{[^}]*\}/g, '').replace(/[^\p{L}\p{N}]/gu, '');
/** 찾은 고르기가 이 이벤트의 것인가. 먼저 뜬 다른 화면의 답을 이 이벤트의 것으로 적지 않는다 */
export const sameAsk = (got: Compared, ev?: ToolEvent): boolean => {
  const own = (ev?.beats ?? []).flatMap((b) => (b.ask ?? []).map((o) => flat(o.label)));
  return !own.length || got.rows.some((r) => { const l = flat(r.label); return !!l && own.some((o) => o.includes(l) || l.includes(o)); });
};

/** 비교할 상태를 만들고 견준다. 게임으로 못 여는 이벤트는 원고를 읽기 화면으로 펴서 견준다 */
export function compareEvent(t: TestPlay, ev?: ToolEvent): { got: Compared | string; read: boolean } {
  const from: TestPlay = { id: t.id, answers: t.answers, ...(t.save ? { mode: 'kept' as const, save: t.save, room: t.room } : {}) };
  let start: Start | null = null;
  try { start = prepare(from); } catch { /* 아래 읽기 화면으로 */ }
  if (start?.s && !start.over) { const got = compare(start.s, start.room); if (typeof got !== 'string' && sameAsk(got, ev)) return { got, read: false }; }
  if (!ev?.beats.some((b) => b.ask?.length)) return { got: '이 이벤트에는 답을 고르는 곳이 없어요.', read: false };
  const got = compare(prepare({ id: 'READ/' + t.id, answers: t.answers }, { ...ev, id: 'READ/' + t.id })!.s!);
  if (typeof got !== 'string') { // 읽기 화면은 글만 진짜다
    const asked = ev.beats.flatMap((b) => b.ask ?? []);
    for (const row of got.rows) Object.assign(row, { told: asked.find((o) => o.id === row.id && o.label === row.label)?.fx ?? asked.find((o) => o.id === row.id)?.fx ?? [], art: undefined, next: [], changes: [] });
  }
  return { got, read: true };
}

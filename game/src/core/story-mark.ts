import { recordEvent } from './path';
import { reach } from './reach';
// 「봤다 · 골랐다」 기록과 조건. 이벤트 id는 이벤트 툴의 것과 같다(TUT/d1.greet · INC/sick · e.k3x9a).
import rules from '../../config/rules.json';
import returns from '../../data/return-loop.json';
import { CHAT } from './chat';
import type { ChatThread } from './chat-model';
import type { Rules } from './config';
import { SKILL_LABEL } from './labels';
import type { GameState, Incident } from './model';
import { applySets, DB, exact, read, storyOf, type Cond, type FxGauge } from './stat';

/** 일상 톡은 툴이 이어지는 대화를 한 이벤트로 묶는다. 대목 이름이 종류 안에서 겹치지 않아 게임은 종류와 대목만 본다: DAILY/D0#video → DAILY#video */
const LOOSE = /^(DAILY|CASUAL|MEMORY)\/(.+)$/;
function keyOf(ev: string, beat?: string): string {
  const m = LOOSE.exec(ev);
  return m ? `${m[1]}#${beat && beat !== 'main' ? beat : m[2]}` : beat ? `${ev}#${beat}` : ev;
}
// 원고가 커져도 일상 톡 조회 때마다 전체 설정을 다시 훑지 않는다.
const looseKeys = new Map<string, string>();
for (const k of Object.keys(DB.marks)) {
  const [id, part] = k.split('#');
  if (LOOSE.test(id!)) looseKeys.set(keyOf(id!, part), k);
}
/** 툴에서 있던 이벤트에 더한 조건과 지표 */
function markOf(ev: string, beat: string) {
  const exact = DB.marks[`${ev}#${beat}`];
  if (exact != null) return exact;
  const group = LOOSE.exec(ev);
  if (!group) return undefined;
  // 같은 종류만 대목을 풀어 비교한다. 원래 순서와 종류#대목 형식도 유지한다.
  const target = keyOf(ev, beat), prefix = group[1] + '/', plain = group[1] + '#';
  const cached = looseKeys.get(target);
  if (cached && DB.marks[cached]) return DB.marks[cached];
  for (const k of Object.keys(DB.marks)) {
    if (!k.startsWith(prefix) && !k.startsWith(plain)) continue;
    const [name, part] = k.split('#');
    if (keyOf(name!, part) === target) return DB.marks[k];
  }
}

/** 개별 원고에서 효과를 정하면 공통 질문은 기록만 한다. */
export function hasChoiceFx(ev: string, ans: string, beat = 'main'): boolean {
  return !!markOf(ev, beat)?.fx?.[ans]?.length;
}

/** 본 것 · 고른 답을 적고, 툴에서 그 답에 더한 지표를 준다. ans가 없으면 fx['']. 되풀이되는 이벤트는 부를 때마다 준다 */
export function note(s: GameState, R: Rules, ev: string, ans?: string, beat = 'main', recordOnly = false, actors?: string[]): FxGauge[] {
  const { seen } = storyOf(s);
  for (const k of [keyOf(ev), keyOf(ev, beat)]) for (const x of ans === undefined ? [k] : [k, `${k}=${ans}`]) seen[x] = s.day;
  const variant = ev.startsWith('INC/') && beat !== 'main';
  if (variant) {
    seen[ev + '#main'] = s.day;
    if (ans !== undefined) seen[ev + '#main=' + ans] = s.day;
  }
  recordEvent(s, ev, ans);
  if (recordOnly) return [];
  const key = ans ?? '';
  const local = markOf(ev, beat)?.fx?.[key];
  const effects = (variant && !local?.length ? markOf(ev, 'main')?.fx?.[key] : local) ?? [];
  // 참여하지 않은 팀원과 이미 떠난 멤버는 제외한다. 한 주문에 같은 이름이 두 번 있어도 한 번만 적용한다.
  const sets = effects.some(x => x.who === 'actor') ? effects.flatMap(x => {
    if (x.who !== 'actor') return [x];
    if (!ev.startsWith('TASK/') || !actors) return [];
    return s.members.filter(m => actors.includes(m.id)).map(m => ({ ...x, who: m.id }));
  }) : effects;
  const changed = applySets(s, R, sets, '');
  // 관계·상태가 모두 상한/하한에 걸릴 때만 대체한다. 자금·플래그 등 게이지가 없는 효과는 제외.
  if (ans && !changed.length && sets.length && sets.every(x =>
    ['chemi', 'guard', 'rapport', 'stamina', 'mental', 'motivation'].includes(x.stat)
    && typeof x.a === 'number' && x.a !== 0 && read(s, x.who, x.stat) !== undefined))
    return applySets(s, R, [{ who: 'manager', stat: 'observe', op: '+', a: 1 }], '');
  return changed;
}

export function has(s: GameState, { ev, beat, ans }: { ev: string; beat?: string; ans?: string }): boolean {
  const key = keyOf(ev, beat) + (ans === undefined ? '' : '=' + ans), seen = s.story?.seen ?? {};
  if (seen[key] !== undefined) return true;
  // 멤버마다 하나씩인 이벤트를 멤버 없이 물으면 한 명이라도
  if (ev.startsWith('e.') && !ev.includes('@') && Object.keys(seen).some((k) => k.startsWith(ev + '@') && k.replace(/@[^#=]*/, '') === key)) return true;
  // 기록 칸이 생기기 전에 읽은 본편 장면
  const flags = ev.startsWith('TUT/') ? s.opening?.t4?.flags : undefined, id = ev.slice(4);
  return !!flags && (ans === undefined ? !!flags['s:' + id]
    : Object.entries(flags).some(([k, v]) => v === ans && k.startsWith(`c:${id}.`) && !k.slice(id.length + 3).includes('.')));
}

/** 조건이 맞는가. 없으면 참. 저장을 바꾸지 않는다 */
export function check(s: GameState, c: Cond | undefined): boolean {
  if (!c) return true;
  if ('all' in c) return c.all.every((x) => check(s, x));
  if ('any' in c) return !c.any.length || c.any.some((x) => check(s, x));
  if ('during' in c) return s.day >= c.during.day && s.day <= c.during.until;
  if ('ev' in c) return has(s, c) !== !!c.not;
  if ('in' in c) return s.members.some((m) => m.id === c.in) !== !!c.not;
  const v = read(s, c.who, c.stat);
  if (v === undefined) return false; // 떠난 멤버처럼 값이 없으면 not · '!='이어도 거짓
  if ('grade' in c) return v >= reach(s.day, c);
  if ('cmp' in c) {
    const w = read(s, c.to.who, c.to.stat);
    if (w === undefined) return false;
    // 실력은 화면이 만 점 눈금이라, 둘 다 실력이면 그 점수로 견준다
    const k = c.stat in SKILL_LABEL && c.to.stat in SKILL_LABEL ? rules.studio.value.pointScale : 1, d = Math.round(v * k) - Math.round(w * k);
    return { '>': d > 0, '>=': d >= 0, '=': d === 0, '!=': d !== 0, '<=': d <= 0, '<': d < 0 }[c.cmp];
  }
  const n = exact(c.stat, v);
  return (n >= (c.min ?? -Infinity) && n <= (c.max ?? Infinity)) !== !!c.not;
}
/** 툴에서 옮긴 때. 옮기지 않았으면 undefined */
export const movedAt = (ev: string, beat = 'main') => markOf(ev, beat)?.at;
/** 툴에서 옮긴 때(at.day부터, until이 있으면 그날까지). 옮기지 않았으면 orig(게임이 원래 보던 것) 그대로 */
export function when(s: GameState, ev: string, orig = true, beat = 'main'): boolean {
  return onDay(s, movedAt(ev, beat), orig);
}
const onDay = (s: GameState, at: ReturnType<typeof movedAt>, orig: boolean): boolean =>
  at ? s.day >= at.day && (at.until === undefined || s.day <= at.until) : orig;
/** 있던 이벤트에 툴에서 더한 조건과 옮긴 때. 없으면 참 */
export function open(s: GameState, ev: string, beat = 'main', orig = true): boolean {
  const mark = markOf(ev, beat);
  return onDay(s, mark?.at, orig) && check(s, mark?.if);
}

// ── 게임 id → 툴 id ──
/** 단톡 뒤에 개인 톡이 둘 온다. 툴의 aside0에 있는 멤버(link-scenes.ts secondWeek의 차례) */
const FIRST_ASIDE: Record<string, string> = { g_p1_nickname: 'T20', g_p1_practice_video: 'T02', g_playlist: 'T03', g_chores: 'T02', g_who_ate: 'T03', g_p1_laundry: 'T01' };
const pools = returns.dm.pools as Record<string, { id: string }[]>;
/** 곡 얘기를 대신 꺼내 주는 멤버의 방 → 곡의 주인 */
const owner = (room: string) => Object.entries(rules.memberWork.seed.value.tipper).find(([, by]) => by === room)?.[0] ?? room;
const listed = (list: { id: string }[], id: string) => list.some((x) => x.id === id);

/** 개인 목표 일곱 장(stories.ts CHAPTERS 차례) */
const STORY = ['hear', 'choose', 'finish', 'clash', 'help', 'result', 'recall'];
/** LINK 대화 → 툴 id. 답이 차례와 대목을 바꾸므로 답하기 전에 읽는다. 고른 답의 id는 bare()로 바꾼다 */
export function threadKey(t: ChatThread): [ev: string, beat?: string] | null {
  const { vars: v, room, turn, tpl, life } = t, page = v.page || v.story;
  if (page) return ['MEMORY/' + page, page];
  if (v.daily) return ['DAILY/' + v.daily, v.daily + (v.again ? '-again' : '')];
  if (v.casual) {
    const id = v.casual.replace(/^end:(.+)$/, '$1-end');
    return ['CASUAL/' + id, id];
  }
  const cut = life?.indexOf(':') ?? -1, id = life?.slice(cut + 1);
  switch (life?.slice(0, Math.max(cut, 0))) {
    case undefined: break;
    case 'side': return ['CONTACT/' + id, turn < 0 ? undefined : 'p' + turn];
    case 'care': return id === 'absent' ? ['CARE/absent-' + room] : ['CARE/' + id!.replace(/\d+$/, ''), id];
    case 'story': return ['DREAM/' + room, STORY[+id!]! + (+id! > 1 ? '-' + (v.path ?? 1) : '') + (+id! === 5 ? '-' + (v.help ?? 1) : '')];
    case 'memo': return [`MEMO/${id}-${room}`, v.kind];
    case 'meet': return [`MEET/${id}-${room}`, v.again ? 'again' : 'main'];
    case 'spot': return v.spot ? [`SPOT/${id}-${room}`, v.spot] : null;
    case 'place': return ['SPOT/talk-' + room, id];
    case 'ask': return [`VOW/${id}-${v.member ?? room}`];
    case 'seen': return ['SEEN/' + (id!.startsWith('end.') ? '' : 'link-') + id!.replaceAll('.', '-')];
    case 'poster': return ['PHOTO/poster', room];
    default: return life === 'mend' ? ['MEMO/mend-' + room] : [(life!.startsWith('free-') ? 'FREETALK/' : 'LINKLIFE/') + life, turn === 1 ? 'follow' + t.chosen[0]?.slice(1) : 'main'];
  }
  const [head, a = '', b = '', late] = tpl.split(':') as [string, ...string[]];
  const intro = v.source?.startsWith('intro:') ? v.source.slice(6) : '';
  switch (head) {
    case 'lk': return [(a.startsWith('phone') ? 'CALL/' : 'LINK/') + a,
      a === 'phone01' && b === 'talk' && t.kind === 'call' && !t.chosen.length ? 'open' : late === 'late' ? b + '-missed' : b];
    case 'scene': return a === 'next' || a === 'note' ? null : ['TALK/' + a, b === 'result' ? b + v.choice?.slice(1) : b || 'main'];
    case 'rt': return intro ? ['WEEK2/' + intro, 'aside' + (FIRST_ASIDE[intro] === room ? 0 : 1)] : pools[a]?.[+b] ? ['RETURN/' + pools[a]![+b]!.id] : null;
    case 'urgent': return [`URGENT/${a}:${room}`, turn === 1 ? 'late' : 'main'];
    case 'fu': return ['FOLLOW/' + a, v._task ? 'task-' + v._task : room];
    case 'eve': return ['EVE/' + a, room];
    case 'sj': return a === 'fu' ? null : ['SJ/' + a];
    case 'ma': return a === 'push' ? [`STATUS/ma:${room}`, 's' + b] : ['resolve', 'choice', 'cross'].includes(a) ? ['STATUS/ma:' + b, a] : null;
    case 'mw': return [`WORK/${v._tip ? owner(room) : room}/${a === 'block' ? a : ['seed', 'form', 'budget'][turn] ?? 'seed'}`];
    case 'alumni': return [`ALUMNI/${a}/link`, b];
    case 'studio': return ['STUDIO/' + a, 'ask'];
    case 'weekly-vocal': return ['LINK/vocal-request', 'ask'];
    case 'tut': return a === 'link2' ? ['LINK/d2-first'] : null;
    // 본편에서 LINK로 온 글은 장면이 끝날 때 적는다
    case 'intro': return a === 'd6.lunch' ? ['FIRST/day6'] : a === 'd7.ticket' ? ['FIRST/day7'] : null;
  }
  if (intro) return ['WEEK2/' + intro];
  if (tpl.startsWith('first-')) return ['FIRST-TALK/' + tpl.slice(6)];
  if (tpl.startsWith('j_')) return ['JUNK/' + tpl];
  // 아래는 옛 저장에만 있다
  if (t.arc) return ['CHAT/arcs/' + t.arc.id, CHAT.arcs.find((x) => x.id === t.arc!.id)?.parts[t.arc.part]?.id];
  if (listed(CHAT.calls, tpl)) return ['CHAT/calls/' + tpl, tpl === 'studio_frame' || tpl === 'mgr_call' ? 'main' : room];
  const from = listed(CHAT.group, tpl) ? 'group' : listed(CHAT.outsiders, tpl) ? 'outsiders' : listed(CHAT.templates, tpl) ? 'templates' : '';
  return from ? [`CHAT/${from}/${tpl}`, turn === 1 ? 'main1' : 'main'] : null;
}
/** 고른 답의 id → 툴의 답 id: care-rest → rest · side-0-1 → a1 · poster0 → 0 */
export const bare = (optId: string): string => optId.replace(/^(?:care|ask|memo|story|meet|spot)-|^poster(?=\d)/, '').replace(/^side-\d+-/, 'a');

/** 문 앞 촬영은 고른 답이 어느 장면의 답인지로 나뉜다 */
const SHOOT: Record<string, string> = { lock: 'lock', again: 'lock', bag: 'first' };
/** 돌발 → 툴 id. 멤버마다 글이 다른 돌발도 답은 같아 대목은 main 하나다 */
export function incKey(i: Incident, s?: GameState): [ev: string, beat?: string] {
  const p = i.page8;
  if (i.id.startsWith('set8_')) return ['FIELD/' + i.id.slice(5)];
  if (i.id === 'door_shoot') return ['DOOR/shoot', SHOOT[i.chosen ?? ''] ?? 'play'];
  if (i.id.startsWith('door_')) return ['DOOR/' + i.id.slice(5), i.id === 'door_message' ? 'answer' : 'main'];
  if (p?.take) return [`CLIP/${p.code}`, 'news'];
  if (p?.code === 'care') return ['CARE/' + i.members[0], p.short ? 'short' : p.again ? 'again' : 'first'];
  if (i.id === 'duo_request' && i.story?.door) return ['DOOR/offer', 'answer'];
  const ev = 'INC/' + i.id, pair = i.story?.pair;
  if (i.id === 'duo_request' && pair) {
    const again = s?.incidents.some(x => x.uid !== i.uid && x.story?.pair === pair && x.status === 'done');
    return [ev, pair + (again ? '-again' : '')];
  }
  if (i.id === 'opinion_drop' && i.story?.report) return [ev, String(i.story.report.truth)];
  if (i.story && ['skip_practice', 'settle_q', 'family_call', 'birthday'].includes(i.id)) return [ev, i.members[0]];
  return [ev];
}

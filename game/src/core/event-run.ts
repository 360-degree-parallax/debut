// 이벤트 툴에서 만든 이벤트(e.…)를 돌린다. 화면은 본편 장면 · LINK · PULSE · 메일을 그대로 쓴다.
import { fourReady, fourChoice, fourText } from './four-stories';
import { candidates, contract, sceneText } from './six-stories';
import days from '../../data/event-days.json';
import bondScenes from '../../data/bond-scenes.json';
import { josa, render } from '../text/josa';
import { NAMES } from './event-edits';
import { baseId, copies } from './event-expand';
import { absNow, ensureChat, isClosed, linkOpen, pendingInvite, roomTail, stageDef, stageOfMember } from './chat';
import type { ChatLine, ChatThread } from './chat-model';
import { RULES, type Rules } from './config';
import { feedOpen, postEvent } from './feed';
import { savedName } from './link-status';
import { hasLink, isOutsider, mark, outsideName, outsideStage, paceOk } from './outside';
import type { GameState } from './model';
import { applySets, DB, eventOf, exact, lastBond, read, storyOf, type EventDef, type FxGauge, type Opt, type Say } from './stat';
import { mail } from './story-inbox';
import { check, has, note } from './story-mark';
import { given } from './talk';
import { TS, tutPick, type TutLineView, type TutView } from './tutscene';
import { SKILL_LABEL } from './labels';
import { won } from './ledger';
import { points } from './points';
import { heldAt, slotNow, week1Day, weekLabel, weekly } from './weekly-prologue';
import { queued } from './contact-queue';
import { atClock, ranDay } from './live-clock';
import { linkLifeSection } from './link-life';
import { pending as personalPending } from './personal-pulse';
import { taegunOptions } from './story-channels';
import { urgentHeld } from './urgent-link';

export type Spot = 'morning' | 'start' | 'noon' | 'end' | 'night' | 'side';
/** data/event-days.json의 한 줄 */
export interface Place { day?: number; until?: number; spot: Spot; time?: string; title?: string; send?: true; order?: number; map?: string; lane?: string; sub?: string }
/** 열쇠는 처음 시작한 이벤트 id. go로 넘어가면 ev · at만 바뀐다. next = 끝난 뒤 따로 나올 다른 종류의 이벤트 */
export interface Run { ev: string; at: number; log: TutLineView[]; end?: true; next?: string; /** 기다리는 고르기의 답 id. 읽던 사이 툴에서 줄이 바뀌면 이것으로 다시 찾는다 */ ask?: string[] }

export const isEvent = (id: string): boolean => id.startsWith('e.');
const table = days.scenes as Record<string, Place>;
const kindOf = (s: GameState, id: string) => eventOf(s.story?.runs[id]?.ev ?? id)?.kind;
/** 배치 표의 한 줄. 멤버마다 하나씩인 이벤트는 같은 줄을 같이 쓴다 */
export const placeOf = (id: string): Place | undefined => table[baseId(id)];
const member = (s: GameState, id: string) => s.members.find((m) => m.id === id);
export const roomOf = (d: EventDef) => d.room ?? d.who?.[0] ?? '';

/** 칸의 시각(분) */
export const AT: Record<Spot, number> = { morning: 480, start: 600, noon: 720, end: 1080, night: 1140, side: 1140 };

export const isPeriod = (p: Place): boolean => p.day !== undefined && (p.until ?? p.day) > p.day;
/** 겹칠 때 먼저인 차례: 다른 이벤트가 넘긴 것 → 메인 → 기간(끝이 가까운 것) → 조건. 같으면 order */
function rank(id: string): [number, number, number] {
  const p = placeOf(id);
  if (!p) return [-1, 0, 0];
  // 실제 출연일·마감에 묶인 장면은 기한 없는 후보보다 먼저. 편집기의 지정 순서는 유지한다.
  const order = p.order ?? (id.startsWith('e.cFour') ? 0 : (Object.keys(table).indexOf(baseId(id)) + 1) * 10);
  return p.day === undefined ? [2, 0, order] : isPeriod(p) ? [1, p.until!, order] : [0, 0, order];
}
export const byRank = (a: string, b: string): number => {
  const x = rank(a), y = rank(b);
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};

/** 매니저와의 관계 이벤트가 열리는 단계인가 */
export const close = (s: GameState, d: EventDef): boolean => !d.bond
  || (member(s, d.bond.who) ? stageOfMember(s, d.bond.who, RULES) >= d.bond.stage : isOutsider(s, d.bond.who) && outsideStage(s, d.bond.who) >= d.bond.stage);
/** 팀 밖의 사람이 주인공인 이벤트. 팀원과의 관계 장면이 쓰는 날짜 간격을 같이 쓰지 않는다 */
const guest = (s: GameState, d: EventDef, id = d.bond?.who): boolean => id !== undefined && id === d.bond?.who && isOutsider(s, id);
/** 관계 이벤트가 나와도 되는 날: 관계 장면(bond-scenes.ts)과 같은 첫날부터, 관계 장면이든 관계 이벤트든 하나 나오면 그만큼 쉰다 */
export const bondDay = (s: GameState): number => Math.max(bondScenes.rules.firstDay, Math.max(s.bondScenes?.lastCg ?? -99, lastBond(s)) + bondScenes.rules.cgGap);
const free = (s: GameState, d: EventDef): boolean => !d.bond || (guest(s, d) ? paceOk(s, d.bond.who) : s.day >= bondDay(s) && !s.bondScenes?.pending);
/** 아직 안 봤고, 나오는 멤버가 모두 있고, 조건이 맞는가(겹쳐서 미룬 것은 맞았던 것으로. 팀 밖의 사람 일은 그사이 사정이 달라질 수 있어 다시 본다). 읽던 것 · 이어서 나올 것(due)은 언제나 참 */
export function ready(s: GameState, id: string): boolean {
  const d = eventOf(id);
  if (s.story?.runs[id]) return true;
  if (id.startsWith('e.cFour') && !fourReady(s,RULES,id)) return false;
  if (id.startsWith('e.six') && !candidates(s).includes(id)) return false;
  return !!d && (d.who ?? []).every((x) => !/^T\d/.test(x) || !!member(s, x) || guest(s, d, x))
    && (!!s.story?.due.includes(id) || !has(s, { ev: id }) && free(s, d) && (!guest(s, d) && !!s.story?.held?.includes(id) || close(s, d) && check(s, d.cond)));
}
/** 날 · 조건과 상관없이 바로 다음 차례에 나올 장면: 읽다 만 것 → 다른 이벤트가 넘긴 것 */
export const dueScenes = (s: GameState): string[] => [...Object.keys(s.story?.runs ?? {}), ...(s.story?.due ?? [])].filter((id) => kindOf(s, id) === '장면' && ready(s, id));

// ── 명령 돌리기 ──
/** {@T01} = 그 멤버 이름(떠난 멤버도 남는다), {@지표:누구} = 지금 값을 화면에 보이는 정수로. 뒤에 「:은/는」 조사 */
function token(s: GameState, key: string): string {
  const [a, who] = key.split(':') as [string, string?];
  if (who === undefined) return member(s, a)?.name ?? NAMES[a] ?? outsideName(a) ?? '';
  const v = read(s, who, a);
  if (v === undefined) return '-'; // 떠난 멤버: 빈 글이나 0으로 보이지 않게
  return a === 'balance' ? won(v) : (a in SKILL_LABEL ? points(v, RULES) : Math.round(v)).toLocaleString('ko-KR');
}
export const fillText = (s: GameState, text: string): string => fill(s, text);
function fill(s: GameState, text: string): string {
  const put = text.replace(/\{@([^{}]*?)(:[^:{}]*\/[^:{}]*)?\}/g, (_, key: string, pair?: string) => {
    const v = token(s, key);
    return pair ? v + josa(v, pair.slice(1)) : v;
  });
  return render(put, { 이름: s.manager.name, 그룹: s.group.name }) ?? put.replace(/\{[^}]*\}/g, '');
}
/** 말하는 사람 칸에 적는 이름 */
export const speaker = (s: GameState, who = ''): string => who && (member(s, who)?.name ?? outsideName(who) ?? TS.roles[who] ?? who);
const row = (s: GameState, c: Say): TutLineView => ({
  who: c.who, name: speaker(s, c.who), text: fill(s, sceneText(s, fourText(s, c.text))), ...(c.mood ? { mood: c.mood } : {}),
});
const nameOf = (s: GameState, who: string) => (who === 'manager' ? '나' : who === 'team' ? s.group.name : given(member(s, who)?.name ?? outsideName(who) ?? ''));
/** 관계 값 하나의 움직임. 대본 기록의 결과 줄(DEC-150)과 두 불빛 연출(DEC-195)이 읽는다 */
export interface RelMove { id: string; name: string; c?: number; r?: number; g?: number; from: number; to: number; was: string; now: string }
const AXIS: Record<string, string> = { chemi: 'c', rapport: 'r', guard: 'g' };
/** 지표를 바꾸기 전에 불러 단계를 적어 두고, 바꾼 뒤 돌려받은 함수에 게이지를 넣는다 */
export function watchRel(s: GameState, R: Rules): (got: FxGauge[]) => RelMove[] {
  const stages = () => new Map(s.members.map((m) => { const n = stageOfMember(s, m.id, R); return [m.id, { n, name: savedName(s, m.id, stageDef(n).saved, R) }]; }));
  const before = stages();
  return (got) => {
    const rel = got.filter((x) => AXIS[x.key] && before.has(x.who)), after = stages();
    return [...new Set(rel.map((x) => x.who))].map((id) => {
      const a = before.get(id)!, b = after.get(id)!;
      return { id, name: nameOf(s, id), ...Object.fromEntries(rel.filter((x) => x.who === id).map((x) => [AXIS[x.key], x.by])), from: a.n, to: b.n, was: a.name, now: b.name };
    });
  };
}
/** 기다리는 고르기의 자리. 툴에서 앞의 줄이 늘거나 줄었으면 답 id로 다시 찾는다. 없으면 -1 */
function askAt(s: GameState, run: Run): number {
  const cmds = eventOf(run.ev)?.cmds ?? [];
  const fits = (i: number) => { const c = cmds[i]; return c?.c === 'ask' && (!run.ask || c.opts.some((o) => run.ask!.includes(o.id))); };
  if (fits(run.at)) return run.at;
  const after = cmds.findIndex((_, i) => i > run.at && fits(i));
  if (after >= 0) return after;
  // 앞쪽은 이미 답한 고르기로 되돌아가지 않게
  for (let i = Math.min(run.at, cmds.length) - 1; i >= 0; i--) {
    const c = cmds[i]!;
    if (c.c === 'ask' && fits(i) && !c.opts.some((o) => has(s, { ev: run.ev, ans: o.id }))) return i;
  }
  return cmds[run.at]?.c === 'ask' ? run.at : -1;
}
/** 지금 고를 답. 끝났거나 고르기가 아니면 빈 목록 */
function options(s: GameState, run: Run | undefined): Opt[] {
  const c = run && !run.end ? eventOf(run.ev)?.cmds[askAt(s, run)] : undefined;
  if (c?.c !== 'ask') return [];
  const seen = c.opts.filter((o) => check(s, o.if) && (run?.ev !== 'e.cFourMeal' || s.four?.meal?.choices.includes(o.id)));
  return seen.length ? seen : c.opts; // 기다리는 동안 모두 가려지면 멈춰 버리므로 다 보인다
}
/** 화면이 이어지면(장면 → 장면, 같은 방의 LINK) 같은 기록에 잇고, 아니면 이번 것을 끝낸 뒤 따로 낸다 */
function jump(s: GameState, R: Rules, run: Run, go: string): void {
  const a = eventOf(run.ev), b = eventOf(go);
  if (b && b.kind === a?.kind && (b.kind === '장면' || b.kind === 'LINK' && roomOf(b) === roomOf(a))) {
    note(s, R, run.ev);
    Object.assign(run, { ev: go, at: 0 });
  } else Object.assign(run, { end: true }, b ? { next: go } : {});
}
/** 다음 고르기나 끝까지 민다. 조건 분기가 서로를 가리켜도 1,000번이면 끝낸다 */
function push(s: GameState, R: Rules, run: Run): void {
  for (let n = 0; n < 1000 && !run.end; n++) {
    const c = eventOf(run.ev)?.cmds[run.at];
    if (!c) break;
    if (c.c === 'ask' && c.opts.some((o) => check(s, o.if))) {
      run.ask = c.opts.map((o) => o.id);
      return;
    }
    if (c.c === 'say' && check(s, c.only)) run.log.push(row(s, c));
    if (c.c === 'set') applySets(s, R, [c], '');
    const v = c.c === 'if' && c.stat ? exact(c.stat, read(s, c.who!, c.stat) ?? NaN) : NaN;
    const go = c.c === 'if' ? c.arms.find((a) => a.if ? check(s, a.if) : a.min === undefined || v >= a.min)?.go : undefined;
    if (go) jump(s, R, run, go);
    else run.at++;
  }
  run.end = true;
}
function finish(s: GameState, R: Rules, id: string): void {
  const g = storyOf(s), run = g.runs[id]!;
  delete g.runs[id];
  if (g.held?.includes(id)) g.held = g.held.filter((x) => x !== id);
  const ad=s.four?.ad;
  if(run.ev==='e.cFourAda1' && ad?.status==='solo' && ad.signed==null && s.day<ad.shoot){
    ad.signed=s.day;
    s.log.push({day:s.day,minute:s.minute,eventId:run.ev,text:'과거 영상 유지와 답변 범위 서면 확인 · 안준희 동의로 단독 광고 계약 체결'});
  }
  note(s, R, run.ev);
  if (run.next && !g.due.includes(run.next)) g.due.push(run.next);
}

export function eventStart(s: GameState, R: Rules, id: string): void {
  const g = storyOf(s);
  if (g.runs[id] || !eventOf(id)) return;
  g.due = g.due.filter((x) => x !== id);
  const run: Run = g.runs[id] = { ev: id, at: 0, log: [] }, d = eventOf(id)!;
  if (guest(s, d)) mark(s, d.bond!.who);
  push(s, R, run);
  if (run.end && !run.log.length) finish(s, R, id); // 지표 · 조건 분기만 있는 이벤트는 화면 없이 지나간다
}

export function eventView(s: GameState, R: Rules, id: string): TutView | null {
  const run = s.story?.runs[id], d = eventOf(run?.ev ?? id), p = placeOf(id);
  if (!d && !run) return null;
  const opts = options(s, run), title = fill(s, p?.title ?? eventOf(id)?.title ?? '');
  // 시각을 안 적었으면 지금 시각. 밤에 읽는 낮의 이야기와, 시계가 아침에 멈춰 있는 주말 밤에는 그 칸의 시각
  const time = p?.time ?? (p && p.spot !== 'morning' && Math.min(AT[p.spot], s.minute) < AT.night ? AT[p.spot] / 60 + ':00' : undefined);
  return {
    id, art: d?.art ?? eventOf(id)?.art ?? 'tut/office',
    slot: time ? (time >= '18:00' ? 'night' : 'morning') : p ? (p.spot === 'morning' ? 'morning' : 'night') : slotNow(s),
    chapter: `${p?.map === '본편' && p.day !== undefined ? weekLabel(Math.floor(p.day / 7) + 1) : 'DAY ' + (s.day + 1)} · ${title}`,
    ...(time ? { time } : {}), ...(run ? {} : { fresh: true }),
    lines: [...run?.log ?? []], after: [], end: null, rec: false,
    choice: opts.length ? { id: `${run!.ev}.${run!.at}`, picked: null, options: opts.map((o) => ({ id: o.id, label: fill(s, o.label), lines: [] })) } : null,
  };
}

export function eventChoose(s: GameState, R: Rules, id: string, optId: string): boolean {
  const run = s.story?.runs[id], o = options(s, run).find((x) => x.id === optId);
  if (!run || !o) return false;
  run.at = askAt(s, run);
  const label = fill(s, o.label);
  run.log.push({ who: 'manager', name: '', text: label });
  const moved = watchRel(s, R), gauges = applySets(s, R, o.fx ?? [], label).map((g) => ({ ...g, name: nameOf(s, g.who) }));
  if (gauges.length) run.log.push({ who: '', name: '', text: '', kind: 'result', gauges, rel: moved(gauges) });
  for (const l of o.list ?? []) if (check(s, l.only)) run.log.push(row(s, l));
  fourChoice(s, R, run.ev, o.id);
  contract(s, R, run.ev, o.id);
  note(s, R, run.ev, o.id);
  const d = eventOf(run.ev)!;
  if (guest(s, d)) mark(s, d.bond!.who, o.id);
  if (run.ev === 'e.cFourDance') run.next = run.ev + o.id + '1';
  if (o.go) jump(s, R, run, o.go);
  else run.at++;
  push(s, R, run);
  return true;
}

export function eventDone(s: GameState, R: Rules, id: string): boolean {
  const run = s.story?.runs[id];
  if (!run || options(s, run).length) return false;
  if (!run.end) push(s, R, run); // 읽던 사이 글을 고쳐 고르기 자리가 달라진 판: 남은 곳을 마저 간다
  if (!run.end) return false;
  finish(s, R, id);
  return true;
}

// ── LINK · PULSE · 메일로 보내기 ──
/** LINK · PULSE · 메일이 갈 수 있는 마지막 날. 기간이 아니면 다음 날까지 */
export const lastSend = (p: Place): number | undefined => (p.day === undefined ? undefined : (p.until ?? p.day) + (isPeriod(p) ? 0 : 1));
/** 때가 됐는가. 정한 날에 못 간 것은 다음 날 바로 간다(기간은 지나면 안 간다). 주말은 시계가 흐르지 않아 아침에 간다 */
export function timeTo(s: GameState, p: Place): boolean {
  const last = p.until ?? p.day;
  if (p.day !== undefined && (s.day < p.day || s.day > lastSend(p)!)) return false;
  const [h, m] = (p.time ?? '').split(':').map(Number);
  return p.day !== undefined && s.day > last! || s.phase === 'night' || s.day % 7 > 4 || s.minute >= (p.time ? h! * 60 + (m ?? 0) : AT[p.spot]);
}
/**
 * 대화에 찍을 도착 시각(at)과 첫 줄 시각(line). 하루를 한 번에 끝낸 날은 LINK를 밤에 보내게 되므로, 오늘 시각이 정해진 것은 그 시각으로 찍는다
 * (연습 라이브가 그때 알린다). 연습 중에 답해 이어지는 것은 답한 시각보다 앞서지 않는다. 그 밖에는 지금
 */
function arrivalAt(s: GameState, R: Rules, id: string, room: string): { at: number; line: number; set?: true } {
  const p = placeOf(id);
  if (!p || !ranDay(s) || p.day !== undefined && (s.day < p.day || s.day > (p.until ?? p.day))) return { at: absNow(s), line: Math.max(absNow(s), roomTail(s, room)) };
  const [h, m] = (p.time ?? '').split(':').map(Number);
  const floor = s.chat?.live?.day === s.day ? s.chat.live.floor ?? 0 : 0;
  const at = Math.max(s.day * 1440 + (p.time ? h! * 60 + (m ?? 0) : AT[p.spot]), floor, s.phase === 'night' ? 0 : absNow(s));
  return { at, line: Math.max(at, atClock(s, at % 1440, () => roomTail(s, room))), set: true };
}
const bubbles = (rows: TutLineView[], at: number): ChatLine[] => rows.filter((r) => r.kind !== 'result')
  .map((r, i) => ({ at: at + i, from: r.who || 'system', text: r.text, ...(r.who ? {} : { kind: 'note' as const }) }));

/** 이 방에 아직 답하지 않은 말이 있는가. 시각이 아직 안 된 것도 센다(나중에 오면 새 답을 가린다). 대기열에 숨은 것은 contact-queue.ts가 새 답 뒤에 둔다 */
function asking(s: GameState, R: Rules, room: string): boolean {
  const eve = s.studio?.eve, mine = (s.chat?.threads ?? []).filter((t) => t.room === room);
  return mine.some((t) => t.status === 'wait' && t.kind !== 'call' && !queued(s, 'link:' + t.id) && !urgentHeld(t) && linkLifeSection(t) !== 'archived'
      || t.id.startsWith('personal:') && personalPending(s, t.id.slice(9)))
    // 아래는 기다리는 톡이 없을 때만 답 칩이 보이는 물음이다(Chat.tsx)
    || s.incidents.some((i) => i.status === 'open' && s.inbox.some((m) => m.incident === i.uid && (room === 'group' ? m.channel === 'group' : m.channel === 'dm' && m.from === room)))
    || s.phase === 'night' && eve?.day === s.day && eve.who === room && eve.pick === undefined && !!eve.chat
    || room === 'T02' && taegunOptions(s, R).length > 0;
}

/** 때가 돼도 지금 못 보내는 까닭. 없으면 ''. send와 event-why.ts가 같이 쓴다 */
export type SendBlock = '' | 'link' | 'invite' | 'member' | 'closed' | 'asking' | 'feed';
export function sendBlock(s: GameState, R: Rules, id: string, d: EventDef): SendBlock {
  const room = roomOf(d);
  if (d.kind === 'PULSE') return feedOpen(s, R) ? '' : 'feed';
  if (d.kind !== 'LINK') return '';
  if (!linkOpen(s, R)) return 'link';
  if (pendingInvite(s)) return 'invite';
  if (room !== 'group') {
    if (!member(s, room) && !hasLink(s, room)) return 'member';
    if (isClosed(s, room)) return 'closed';
  }
  // 시각이 정해진 것은 그 시각에서 본다: 그날 밤에야 생기는 물음(저녁 반응)은 낮의 LINK를 막지 않는다
  const due = arrivalAt(s, R, id, room);
  return (due.set ? atClock(s, due.at % 1440, () => asking(s, R, room)) : asking(s, R, room)) ? 'asking' : '';
}
function send(s: GameState, R: Rules, id: string, d: EventDef): void {
  const room = roomOf(d), g = storyOf(s), block = sendBlock(s, R, id, d);
  // 같은 방에 답할 것이 있으면 답한 뒤에 보낸다(기간이 지나도 잃지 않는다)
  if (block === 'asking' && !g.due.includes(id)) g.due.push(id);
  if (block) return;
  eventStart(s, R, id);
  const run = g.runs[id];
  if (!run) return;
  if (d.kind === 'LINK') {
    // 방금 답한 줄이 몇 분 뒤로 적혀 있어도 대화는 지금 온 것이다(멈춘 시계에서 숨지 않게)
    const ch = ensureChat(s), { at, line } = arrivalAt(s, R, id, room), wait = !run.end;
    ch.threads.push({
      id: `ev:${id}:${ch.seq++}`, tpl: 'ev:' + id, room, kind: room === 'group' && !wait ? 'group' : room !== 'group' && !member(s, room) ? 'outsider' : 'member', members: room === 'group' ? s.members.map((m) => m.id) : [room],
      at, lines: bubbles(run.log.splice(0), line), turn: wait ? 0 : -1, status: wait ? 'wait' : 'done', read: false, chosen: [], vars: {},
    });
    if (wait) return;
  } else {
    const [first, ...rest] = run.log;
    if (d.kind === 'PULSE') postEvent(s, R, run.log);
    else if (first) mail(s, id, first.text, rest.map((r) => (r.name ? r.name + '　' : '') + r.text));
  }
  finish(s, R, id);
}
/** 글도 답도 없는 장면은 제 차례에 화면 없이 지나간다 */
export function passQuiet(s: GameState, R: Rules): void {
  for (let v; (v = tutPick(s, R, slotNow(s)))?.fresh && !eventOf(v.id)!.cmds.some((c) => c.c === 'say' || c.c === 'ask');) eventStart(s, R, v.id);
}
/** 첫 만남을 마치기 전에는 아무것도 오지 않는다 */
export const delivering = (s: GameState): boolean => weekly(s) && (!!s.day || week1Day(s));
/** LINK · PULSE · 메일을 때가 되면 보낸다 */
export function deliverEvents(s: GameState, R: Rules): void {
  if (!delivering(s)) return;
  passQuiet(s, R);
  // 겹쳐서 미루는 장면은 적어 둔다. 다음 날 조건이 틀려져도 나온다
  for (const spot of Object.keys(AT) as Spot[]) for (const id of heldAt(s, spot)) if (!s.story?.held?.includes(id)) (storyOf(s).held ??= []).push(id);
  for (const t of s.chat?.threads ?? []) if (t.tpl.startsWith('ev:')) mend(s, R, t);
  const waits = (id: string) => s.chat?.threads.some((t) => t.tpl === 'ev:' + id && t.status === 'wait');
  for (const id of Object.keys(s.story?.runs ?? {})) if (kindOf(s, id) === 'LINK' && !waits(id)) finish(s, R, id); // 오래돼 정리된 대화
  const g = s.story, placed = Object.entries(table).filter(([id, p]) => isEvent(id) && timeTo(s, p)).flatMap(([id]) => copies(DB.events, id)).filter((id) => !g?.due.includes(id));
  for (const id of [...g?.due ?? [], ...placed].sort(byRank)) {
    const d = eventOf(id);
    if (!d || d.kind === '장면' || g?.runs[id] || !ready(s, id)) continue;
    if (g?.due.includes(id) && g.seen[id] === s.day) continue; // 서로를 부르는 이벤트가 한 번에 끝없이 가지 않게 하루에 한 번
    send(s, R, id, d);
  }
}

/** LINK 스레드(tpl 'ev:<처음 이벤트>')의 답 */
export const eventReplies = (s: GameState, t: ChatThread): { id: string; label: string; line: false }[] =>
  options(s, s.story?.runs[t.tpl.slice(3)]).map((o) => ({ id: o.id, label: fill(s, o.label), line: false }));
export function replyEvent(s: GameState, t: ChatThread, optId: string, R: Rules): boolean {
  const id = t.tpl.slice(3), run = s.story?.runs[id];
  if (!run || !eventChoose(s, R, id, optId)) return false;
  t.lines.push(...bubbles(run.log.splice(0), Math.max(absNow(s), t.lines.at(-1)?.at ?? 0, roomTail(s, t.room)) + 1));
  t.chosen.push(optId);
  t.read = true;
  t.turn = run.end ? -1 : t.turn + 1;
  if (run.end) {
    t.status = 'done';
    eventDone(s, R, id);
  }
  return true;
}
/** 답을 기다리는데 고를 답이 없는 대화(툴에서 고치거나 지운 이벤트): 남은 줄을 붙이고, 다시 물을 것이 없으면 닫아 방을 푼다 */
function mend(s: GameState, R: Rules, t: ChatThread): void {
  const id = t.tpl.slice(3), run = s.story?.runs[id];
  if (t.status !== 'wait' || options(s, run).length) return;
  if (run && eventOf(run.ev)) {
    push(s, R, run);
    const more = bubbles(run.log.splice(0), Math.max(absNow(s), t.lines.at(-1)?.at ?? 0));
    if (more.length) { t.lines.push(...more); t.read = false; }
    if (!run.end) return;
    finish(s, R, id);
  } else if (run) delete s.story!.runs[id]; // 지운 이벤트는 본 것으로 적지 않는다
  t.status = 'done';
  t.turn = -1;
}
/** 답하지 않고 넘긴 대화를 닫는다. 본 것으로 적어 다시 오지 않는다 */
export function closeEvent(s: GameState, R: Rules, t: ChatThread): void {
  mend(s, R, t);
  if (s.story?.runs[t.tpl.slice(3)]) finish(s, R, t.tpl.slice(3));
  t.status = 'done';
  t.turn = -1;
}

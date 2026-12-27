// 「하루 시작」 뒤의 「연습실 라이브」(DEC-374): 끝난 하루의 실제 결과를, 아침에 고른 카드의 한두 사람만 시작 → 진행 → 성공 · 실패 그림으로 짧게 보여 준다.
// 하루는 이미 엔진이 끝냈으므로 여기서는 읽기만 한다(값 · 난수 · 저장은 그대로). 화면 · DOM 없음.
import { jobName } from '../core/week-grid';
import type { GameState, ResultCard } from '../core/model';
import { RULES } from '../core/config';
import { GRADE_NAME } from '../core/judge';
import { REL_LABEL, SKILL_LABEL } from '../core/labels';
import { displayChange, points } from '../core/points';
import { CARD_TEXT, methodNo, togetherLook } from '../core/morning-card';
import { visitsOn, type Visit } from '../core/morning-detail';
import { FOCUS_SKILL, actFor, actOf, type Focus } from '../core/week-blocks';
import type { Job, StudioState } from '../core/studio';
import { syncOf } from '../core/duo-practice';
import { pairKey } from '../core/model';
import { hasArt } from '../art';
import { workKinds } from '../core/work-receipt';
import NOTES from '../../data/practice-lines.json';

export type Stage = 'start' | 'mid' | 'good' | 'bad';
/** 그림 한 장이 나올 자리. src가 없으면 그 사람의 새 그림이 아직 없어 반신으로 세움 */
export interface Shot { who: string; stage: Stage; src?: string }
export interface LiveGain { id: string; label: string; from: number; by: number }
/** meter: 호흡만. 이 부분이 끝났을 때의 칸(to)과 가득 찼을 때의 칸 */
export interface LiveRel { who: string[]; label: string; by: number; meter?: { to: number; max: number } }
export interface LivePart {
  half: 'am' | 'pm' | 'day'; start: number; end: number; title: string; task: string; approach?: string;
  people: string[]; before: Shot[]; after: Shot[];
  /** 끝난 결과의 이름(대성공 · 성공 · 실패 · 대실패). 판정이 없는 일정은 「완료」 */
  result: { id: string; good: boolean; text: string }[];
  /** 매니저 지문은 빈 id, 직접 말할 때만 발화자 id */
  notes: { id: string; text: string }[];
  gains: LiveGain[]; rel?: LiveRel;
  /** 실력 연습이 아닌 일(휴식 · 면담)에서 나아진 상태(0~100). 끝난 뒤 값은 from + by */
  states?: LiveGain[];
  /** 방송 · 촬영에서 팀이 얻은 것(인기 · 팬덤 · 수입) */
  team?: { label: string; value: string }[];
}
type Has = (p: string) => boolean;
type Receipt = StudioState['receipts'][number];

export const practicePath = (set: string, stage: Stage): string => `art/practice/${set}-${stage}.webp`;
/** 그 일정만의 그림이 따로 있는 활동 */
const OWN = new Set(['mock', 'live', 'rehearsal', 'clinic', 'leave']);
/** 넷이 함께하는 연습은 그 종목의 한 사람 그림으로 */
const TEAM_FOCUS: Record<string, Focus> = { train_team4: 'dance', train_joint: 'dance', train_drill: 'dance', train_open: 'dance', practice_group: 'dance', song_rehearsal: 'vocal' };
const MIRROR = '거울 없이 진행';
export interface Cue { act: string; focus?: Focus; method?: string }
/** 한 사람의 그림 묶음 이름: 그 일정 → 고른 연습 → 그 종목 → 같은 종목의 다른 연습. 다른 사람 그림은 쓰지 않는다 */
export function cutSet(id: string, c: Cue, has: Has = hasArt): string | undefined {
  const ok = (set: string) => has(practicePath(set, 'mid')) ? set : undefined;
  const own = OWN.has(c.act) ? ok(`${id}-${c.act}`) : undefined;
  if (own || !c.focus) return own;
  const f = c.focus, no = (n: number) => `${id}-${f}${String(n).padStart(2, '0')}`, n = methodNo(f, c.method);
  return (c.method === MIRROR ? ok(`${id}-team`) : undefined) ?? (n ? ok(no(n)) : undefined) ?? ok(`${id}-${f}`)
    ?? Array.from({ length: 12 }, (_, i) => no(i + 1)).find((x) => ok(x));
}
/** 곁에서 보는 한두 사람. 셋 이상이면 그 일정의 그림이 있는 사람 → 그 종목 그림이 있는 사람 */
export function watched(people: string[], cue: (id: string) => Cue, has: Has = hasArt): string[] {
  if (people.length <= 2) return people;
  const own = people.filter((id) => OWN.has(cue(id).act) && has(practicePath(`${id}-${cue(id).act}`, 'mid')));
  const drawn = own.length ? own : people.filter((id) => cutSet(id, cue(id), has));
  return (drawn.length ? drawn : people).slice(0, 2);
}
/** 그림의 차례. 성공 · 실패는 둘의 연습이 끝난 뒤에 */
export function shotsOf(people: string[], cue: (id: string) => Cue, good: (id: string) => boolean | undefined, has: Has = hasArt): { before: Shot[]; after: Shot[] } {
  const before: Shot[] = [], after: Shot[] = [];
  for (const id of people) {
    const set = cutSet(id, cue(id), has);
    if (!set) { before.push({ who: id, stage: 'mid' }); continue; }
    for (const stage of ['start', 'mid'] as const) if (has(practicePath(set, stage))) before.push({ who: id, stage, src: practicePath(set, stage) });
    const g = good(id), stage = g ? 'good' : 'bad';
    if (g !== undefined && has(practicePath(set, stage))) after.push({ who: id, stage, src: practicePath(set, stage) });
  }
  return { before, after };
}

const focusOf = (r: Receipt): Focus | undefined =>
  r.task === 'train_solo' || r.task === 'lesson_ext' ? (r.approach === 'allure' ? 'charm' : (['vocal', 'dance', 'rap', 'charm'] as Focus[]).find((f) => f === r.approach)) : TEAM_FOCUS[r.task];
/** 한 사람에게서 오른 실력 가운데 하나: 연습한 종목이 먼저, 없으면 가장 많이 오른 것 */
function gainOf(s: GameState, cards: ResultCard[], id: string, f?: Focus): LiveGain | undefined {
  const m = s.members.find((x) => x.id === id);
  if (!m) return undefined;
  const rows = cards.flatMap((c) => c.changes).flatMap((c) => {
    const label = Object.values(SKILL_LABEL).find((l) => c.label === `${m.name} ${l}`);
    return label && c.from !== undefined ? [{ id, label: label as string, from: points(c.from, RULES), by: displayChange(c, RULES) }] : [];
  }).sort((a, b) => b.by - a.by);
  if (!f) return rows[0];
  const k = FOCUS_SKILL[f];
  // 하나도 오르지 않았으면 지금 값 그대로(by 0)
  return rows.find((r) => r.label === SKILL_LABEL[k]) ?? rows[0] ?? { id, label: SKILL_LABEL[k], from: points(m.skills[k], RULES), by: 0 };
}
const STATES = [['stamina', '체력'], ['mental', '멘탈'], ['motivation', '의욕']] as const;
/** 나아진 상태. 쉬는 날은 네 사람의 체력, 한 사람과 한 일은 그 사람의 오른 상태 모두. 끝날 때의 값은 결과에 저장된 것 */
export function statesOf(cards: ResultCard[], ids: string[]): LiveGain[] {
  const rows = ids.flatMap((id) => STATES.flatMap(([k, label]) => cards.flatMap((c) => {
    const a = c.work?.before.people.find((x) => x.id === id), b = c.work?.after.people.find((x) => x.id === id);
    const from = Math.round(a?.[k] ?? 0), by = Math.round(b?.[k] ?? 0) - from;
    return a && b && by > 0 ? [{ id, label: label as string, from, by }] : [];
  })));
  return firstEach(rows);
}
/** 여럿이면 한 사람에 한 줄(앞의 것), 혼자면 모두 */
const firstEach = (rows: LiveGain[]): LiveGain[] => (new Set(rows.map((r) => r.id)).size > 1 ? rows.filter((r, i) => rows.findIndex((x) => x.id === r.id) === i) : rows).slice(0, 4);
/** 온종일 이어진 일: 오전의 처음 값에서 오후의 끝 값까지. 오전에 다 찬 것(체력 100)도 그대로 남긴다 */
const joinStates = (a: LiveGain[] = [], b: LiveGain[] = []): LiveGain[] => firstEach([
  ...a.map((g) => { const z = b.find((x) => x.id === g.id && x.label === g.label); return z ? { ...g, by: z.from + z.by - g.from } : g; }),
  ...b.filter((g) => !a.some((x) => x.id === g.id && x.label === g.label))]);
const TEAM = ['인기', '팬덤', '잔고'];
/** 방송 · 촬영 · 미팅에서 팀이 얻은 것. 연습에서는 말하지 않는다 */
export function teamOf(cards: ResultCard[]): { label: string; value: string }[] {
  return TEAM.flatMap((name) => {
    const n = Math.round(cards.filter((c) => c.work && Object.hasOwn(workKinds, c.work.task)).flatMap((c) => c.changes).filter((x) => x.label === name).reduce((v, x) => v + displayChange(x, RULES), 0));
    return n > 0 ? [{ label: name === '잔고' ? '수입' : name, value: '+' + n.toLocaleString('ko-KR') + (name === '잔고' ? '원' : '') }] : [];
  });
}
// 판정은 원래 결과 줄에서만 보여 준다. 같은 날의 다른 방이나 아직 겪지 않은 일을 끌어오지 않는다.
const book:Record<string,string[][]> = NOTES;
export function liveLines(s:GameState, people:string[], room:string[], method:string, task:string,
  skill:string, half:string, previous:string[]=[]):LivePart['notes'] {
  const key=[...people].sort().join('+');
  const lead=people[0]!;
  const dayStart=s.day*1440;
  const late=task==='lesson_ext'&&s.chat?.threads.some(t=>t.room==='T02'&&t.kind!=='call'&&
    t.lines.some(l=>l.from==='T02'&&l.at>=dayStart+150&&l.at<dayStart+210));
  const group=room.includes('T02')&&room.includes('T03')&&room.length>=3;
  const attended=(s.visits??[]).filter(v=>v.done&&v.day<s.day&&v.name===method&&
    (v.who??v.ids).slice().sort().join('+')===key).length;
  const specific=task==='rest_dorm'?'dorm':task==='lesson_ext'?
    lead==='T02'&&skill==='보컬'?(late?'T02:lesson':'T02:lesson-usual'):'lesson':
    group&&method==='대형 맞추기'?'team:'+method:key+':'+method;
  const choices=[specific,method,skill,'기본'];
  for(const k of choices){
    const sets=Object.hasOwn(book,k)?book[k]:undefined;
    if(!sets)continue;
    const offset=k===specific&&k!=='dorm'?attended:s.day+(half==='pm'?1:0);
    for(let n=0;n<sets.length;n++){
      const lines=sets[(offset+n)%sets.length]!.map(raw=>{
        const m=/^(T[0-9]+):(.+)$/.exec(raw);
        return m?{id:m[1]!,text:'“'+m[2]+'”'}:{id:'',text:raw};
      });
      if(lines.some(l=>previous.includes(l.text)||(l.id&&!room.includes(l.id))))continue;
      return lines;
    }
  }
  return [];
}
const sumTeam = (a: LivePart['team'] = [], b: LivePart['team'] = []): LivePart['team'] => [...new Set([...a, ...b].map((x) => x.label))].map((label) => {
  const n = [...a, ...b].filter((x) => x.label === label).reduce((v, x) => v + Number(x.value.replace(/[^0-9]/g, '')), 0);
  return { label, value: '+' + n.toLocaleString('ko-KR') + (label === '수입' ? '원' : '') };
});
/** 온종일 같은 사람과 같은 그림이면(둘이 연습) 한 칸으로 이어 보여 준다. 결과는 끝난 뒤의 것, 오른 값은 하루치 */
function joinDay(parts: LivePart[]): LivePart[] {
  const [a, b] = parts, key = (p: LivePart) => p.title + p.before.map((x) => x.who + (x.src ?? '')).join();
  if (!a || !b || key(a) !== key(b)) return parts;
  return [{ ...b, half: 'day', start: a.start, notes: a.notes, rel: b.rel ?? a.rel, gains: b.gains.map((g) => { const was = a.gains.find((x) => x.id === g.id && x.label === g.label); return was ? { ...g, from: was.from, by: was.by + g.by } : g; }),
    states: joinStates(a.states, b.states), team: sumTeam(a.team, b.team) }];
}
/** 오늘 끝난 일정에서 라이브로 보여 줄 칸(오전 · 오후). seen = 이미 보여 준 결과. 숙소 휴식에는 별도 판정을 붙이지 않는다 */
export function liveParts(s: GameState, seen: ReadonlySet<string> = new Set(), has: Has = hasArt): LivePart[] {
  const w = s.studio;
  if (!w || w.started !== s.day) return [];
  return partsFrom(s, w.receipts.filter((r) => r.day === s.day && !r.urgentHalf && !seen.has(r.id))
    .flatMap((r) => { const c = s.results.find((x) => x.id === r.id); return c ? [{ r, c, start: c.minute - r.minutes }] : []; }), has);
}
/** 돌발 이야기나 연락으로 하루가 멈춘 자리(DEC-427). 끝난 일정이 있으면 그 마지막 장면, 없으면 막 시작한 일정의 첫 장면 */
export function stopPart(s: GameState, has: Has = hasArt): { part: LivePart; done: boolean } | null {
  const last = liveParts(s, new Set(), has).at(-1), r = s.running;
  if (last) return { part: last, done: true };
  if (!r || s.studio?.started !== s.day) return null;
  const jobs = [r.order, ...(r.order.alongside ?? [])];
  const part = partsFrom(s, jobs.map((j, i) => ({
    r: { id: 'now' + i, day: s.day, task: j.task, approach: j.approach, members: j.members, minutes: r.endsAt - r.startedAt, title: jobName(j as never) } as unknown as Receipt,
    c: { id: 'now' + i, day: s.day, minute: r.endsAt, changes: [] } as unknown as ResultCard, start: r.startedAt,
  })), has)[0];
  return part ? { part, done: false } : null;
}
function partsFrom(s: GameState, rows: { r: Receipt; c: ResultCard; start: number }[], has: Has): LivePart[] {
  const noon = RULES.dayStartMinute + RULES.hand.slotMinutes.am, out: LivePart[] = [];
  for (const half of ['am', 'pm'] as const) {
    const mine = rows.filter((x) => (x.start < noon ? 'am' : 'pm') === half);
    if (!mine.length) continue;
    const [first, ...rest] = mine, job = { ...first!.r, alongside: rest.map((x) => x.r) } as unknown as Job;
    const visit: Visit | undefined = visitsOn(s, s.day).find((v) => (v.half === half || v.half === 'day') && v.place !== 'office' && mine.some((x) => x.r.task === v.task));
    const of = (id: string) => mine.find((x) => x.r.members.includes(id)) ?? mine.find((x) => !x.r.members.length);
    const all = visit ? visit.who ?? visit.ids : s.members.map((m) => m.id).filter((id) => of(id));
    const act = actFor(s, RULES, job);
    if(first!.r.task==='rest_dorm'&&mine.length===1){
      const who=s.members.find(m=>m.id==='T02')?.id??s.members[0]?.id;
      if(who)out.push({half,start:first!.start,end:first!.c.minute,title:'숙소 휴식',task:'rest_dorm',people:[who],
        before:[{who,stage:'mid'}],after:[],result:[],gains:[],states:statesOf([first!.c],s.members.map(m=>m.id)),notes:liveLines(s,[who],[who],'','rest_dorm','',half)});
      continue;
    }
    // 넷이 함께하는 날: 그림은 고른 일에 맞는 종류로, 오른 값은 실제로 오른 것으로(DEC-407)
    const look = togetherLook(visit?.name);
    const cue = (id: string): Cue => look ? { act: act === 'trip' ? 'leave' : act, focus: look } : ({ act, focus: visit?.focus ?? (of(id) && focusOf(of(id)!.r)), method: visit?.name });
    const people = watched(all.filter((id) => of(id) && s.members.some((m) => m.id === id)), cue, has);
    const good = (id: string) => { const g = of(id)?.r.grade; return g && (g === 'great' || g === 'success'); };
    const shots = shotsOf(people, cue, (id) => good(id) || (good(id) === undefined ? undefined : false), has);
    // 새 그림이 하나도 없으면 연습일 때만 반신으로 보여 준다
    if (!people.length || !shots.before.some((x) => x.src) && !people.some((id) => cue(id).focus)) continue;
    const cards = [...new Set(people.map((id) => of(id)!.c))], gains = people.flatMap((id) => gainOf(s, cards, id, look ? undefined : cue(id).focus) ?? []);
    const lead=of(people[0]!)!.r;
    const skill=look?undefined:cue(people[0]!).focus;
    const label=look?`함께:${act}:${half}`:skill?SKILL_LABEL[FOCUS_SKILL[skill]]:gains[0]?.label??'';
    const room=(visit?.ids??(lead.members.length?lead.members:all)).filter(id=>s.members.some(m=>m.id===id)&&of(id));
    const notes=liveLines(s,people,room,visit?.name??act,lead.task,label,half,
      out.flatMap(p=>p.notes.map(n=>n.text)));
    out.push({
      half, start: Math.min(...mine.map((x) => x.start)), end: Math.max(...mine.map((x) => x.c.minute)),
      title: visit?.name ?? actOf(act)?.name ?? first!.r.title, task: first!.r.task, approach: first!.r.approach, people, ...shots,
      result: people.map((id) => ({ id, good: !!good(id), text: of(id)!.c.roll ? GRADE_NAME[of(id)!.r.grade] : '완료' })),
      notes,
      gains,
      ...(gains.length ? {} : { states: statesOf(cards, all) }),
      team: teamOf([...new Set(mine.map((x) => x.c))]),
      ...(visit?.gain && visit.rel ? { rel: { who: visit.who ?? visit.ids, label: visit.rel === 'sync' ? CARD_TEXT.sync : REL_LABEL[visit.rel], by: visit.rel === 'sync' ? RULES.morningCard.sync : RULES.morningCard.by } } : {}),
    });
  }
  // 호흡은 지금까지 쌓인 칸도(DEC-412). 저장에는 하루가 끝난 값만 있어, 같은 짝이 오후에 더 올랐으면 그만큼 뺀다
  const later: Record<string, number> = {};
  for (const p of [...out].reverse()) if (p.rel?.label === CARD_TEXT.sync) {
    const [a, b] = p.rel.who as [string, string], k = pairKey(a, b), max = RULES.duoPractice.max, to = syncOf(s, RULES, a, b) - (later[k] ?? 0);
    later[k] = (later[k] ?? 0) + p.rel.by;
    p.rel.meter = { to: Math.max(p.rel.by, Math.min(max, to)), max };
  }
  return joinDay(out);
}

/** 「직접 본 장면」이 열리는 칸(DEC-372): 그 사람을 곁에서 본 마지막 칸이 끝날 때. 라이브에 안 나온 사람이면 -1(지금처럼 밤에) */
export const sceneSpot = (parts: readonly LivePart[], n: { member: string; with: string }): number => {
  const last = (ok: (p: LivePart) => boolean) => parts.reduce((x, p, i) => (ok(p) ? i : x), -1);
  const both = last((p) => p.people.includes(n.member) && p.people.includes(n.with));
  return both >= 0 ? both : last((p) => p.people.includes(n.member));
};
/** 글 한 줄이 머무는 시간(ms) */
export const lineMs = (text: string): number => Math.max(1800, text.length * 70);

/** 그림 한 장이 머무는 시간(ms). 한 칸은 짧아도 minPart만큼 */
export const PACE = { shot: 1900, result: 2300, minPart: 5200 };
export interface Beat { part: number; shot: Shot; at: number; ms: number; done: boolean }
/** 하루 전체의 차례표. done = 결과가 나온 뒤 */
export function beats(parts: LivePart[]): Beat[] {
  let at = 0;
  return parts.flatMap((p, part) => {
    // 결과 그림이 없으면 마지막 그림에서 결과를 알려 줌
    const list = [...p.before.map((shot) => ({ shot, ms: PACE.shot, done: false })), ...(p.after.length ? p.after : [p.before.at(-1)!]).map((shot) => ({ shot, ms: PACE.result, done: true }))];
    // 각 줄을 읽은 뒤 판정이 나오도록 결과 전 그림에만 시간을 더한다.
    const reading=p.notes.reduce((ms,n)=>ms+lineMs(n.text),300);
    const extra=Math.max(0,reading-p.before.length*PACE.shot)/p.before.length;
    for(const b of list)if(!b.done)b.ms+=extra;
    const sum = list.reduce((n, x) => n + x.ms, 0), more = Math.max(0, PACE.minPart - sum) / list.length;
    return list.map((x) => { const b = { part, shot: x.shot, at, ms: x.ms + more, done: x.done }; at += b.ms; return b; });
  });
}
/** 오전을 다 보고 화면을 한 번 눌러야 오후로 넘어가는 때(ms). 오전 · 오후 칸이 따로 없으면 Infinity */
export function pmGate(parts: LivePart[]): number {
  return parts.some((p) => p.half === 'am') ? beats(parts).find((b) => parts[b.part]!.half === 'pm')?.at ?? Infinity : Infinity;
}
/** 점심 이야기가 끼어드는 때(ms): 오후 칸이 시작하는 자리. 온종일 한 칸이면 그 가운데에서 그림이 바뀌는 때. 오후만 있으면 0 */
export function noonHold(parts: LivePart[]): number {
  const list = beats(parts), pm = list.find((b) => parts[b.part]!.half === 'pm');
  if (pm) return pm.at;
  if (parts[0]?.half !== 'day') return Infinity;
  const half = (list.at(-1)!.at + list.at(-1)!.ms) / 2;
  return list.slice(1).reduce((a, b) => (Math.abs(b.at - half) < Math.abs(a - half) ? b.at : a), list[1]?.at ?? Infinity);
}

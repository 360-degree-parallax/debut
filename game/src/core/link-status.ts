// LINK 멤버 상태 사연 엔진(기획 07-ideation/link-status-story-2026-12-13.md §2 · §7, DEC-149 ②). 화면 · 브라우저 API를 쓰지 않는다.
// ① 멤버별 상태 문구 풀 ② 멤버 사연 4개(승재 · 태건 · 도하 · 준희, 단계 4개 · 갈래 · 풀림) ③ 「상태 보고 묻기」(매니저 먼저 보내기 새 종류)
// ④ 연락 습관(시간대 · 형식) ⑤ 관계 단계 오름 선톡 · 준희 하트 이름 ⑥ 교차 언급.
// 난수는 쓰지 않는다 — 고르기는 모두 이름 + 날짜 해시(같은 판 = 같은 결과, 저장해도 같음). 값은 config/rules.json linkStory(가안), 글은 data/chat.json(모두 자리글 → Codex).
// 숨김 값(관계 숫자 · 기질 · 화법)은 글에도 화면에도 안 낸다. 경계심은 「막는 말」 조건에만 쓴다(묻기가 막힌다는 사실이 신호).
import {notBefore} from './chat-model';
import chatJson from '../../data/chat.json';
import type { HabitRule, Rules } from './config';
import type { ChatLine, ChatState, ChatThread, MemberArcState } from './chat-model';
import type { GameState, Member } from './model';
import { absNow, ensureChat, guardBand, roomName, stageOfMember, voice } from './chat';
import type { Tpl } from './chat';
import { hashStr } from './rng';
import { movedAt, when } from './story-mark';
import { mustSend, settle } from './moved-due';
import { tutFlags } from './tutscene';

// ── 데이터 타입 ─────────────────────────────────────
export interface Slot { text: string; _todo?: string; _hint?: string }
interface StageBy { status?: Slot | Slot[]; statusNight?: Slot; photo?: string; push?: Slot; ask?: Slot[] }
export interface StageDef extends StageBy { afterDays?: number; statusAfter?: Slot; by?: Record<string, StageBy> }
export interface ChoiceReply { id: string; label: Slot; say?: Slot; eff?: Record<string, number | string> }
export interface ChoiceDef { open: Slot; replies: ChoiceReply[] }
export interface KeyRule { when: Record<string, string | null>; key: string }
export interface MemberArcDef {
  id: string; member: string; title: string; order: number; keys: KeyRule[]; stages: StageDef[];
  cross: { stage: number; from: string; text: Slot };
  choice?: ChoiceDef; // 풀림(4단계) 뒤 열리는 선택 자리 — 태건 「비용을 나눈다」 · 도하 「동선 · 안무를 조정한다」(지금은 고른 값만 기록, 아래 maChoice)
  pair?: { with: string; resolve: ChoiceDef }; // 승재 ↔ 준희: 3단계에서 서로 기다렸다가 같이 풀림. 선택 자리는 승재 쪽 방
}
interface Data {
  profiles: {
    memberPools?: Record<string, Record<string, { lines: string[] }>>;
    stagePush?: Record<string, Record<string, Slot>>;
    heartName?: Record<string, { core: string }>;
    habitText?: { photoMeta?: Record<string, Slot> };
  };
  memberAsk?: { normal?: Record<string, Slot[]>; blocked?: Record<string, Slot>; blockedFollow?: Record<string, { stage: number; text: Slot }> };
  memberArcs?: { list: MemberArcDef[] };
}
const D = chatJson as unknown as Data;
export const MA_DEFS: MemberArcDef[] = [...(D.memberArcs?.list ?? [])].sort((a, b) => a.order - b.order);
export const maDef = (id: string): MemberArcDef | undefined => MA_DEFS.find((d) => d.id === id);
const defOfMember = (member: string) => MA_DEFS.find((d) => d.member === member);

const dayOf = (at: number) => Math.floor(at / 1440);
const memberOf = (st: GameState, id: string): Member | undefined => st.members.find((m) => m.id === id);
const nameOf = (st: GameState, id: string) => memberOf(st, id)?.name ?? '';
const arcId = (member: string) => `ma:${member}`;

// ── ① 멤버별 상태 문구 풀 ───────────────────────────
/** 멤버 · 띠(plain · tired · down · fired · mem)의 상태 문구. 비어 있으면 [](공유 풀로 돌아감) */
export function memberPool(member: string, band: string): string[] {
  const xs = D.profiles.memberPools?.[member]?.[band]?.lines;
  return xs && xs.length ? xs : [];
}

// ── ④ 연락 습관 ─────────────────────────────────────
const NEUTRAL: HabitRule = { rate: 1, draw: { morning: 1, slot: 1, night: 1 }, fmt: {} };
const habitOf = (id: string, R: Rules): HabitRule => R.linkStory.habit[id] ?? NEUTRAL;
/** 먼저 거는 횟수 곱(멤버 몫 총량에 곱함) */
export const habitRate = (id: string, R: Rules): number => habitOf(id, R).rate;
/** 아침 · 칸 끝 · 밤 뽑기마다 곱(밤형은 밤 뽑기에서, 아침형은 아침 뽑기에서 자주 걸림) */
export const habitDraw = (id: string, when: 'morning' | 'slot' | 'night', R: Rules): number => habitOf(id, R).draw[when];
/** 도착 시각: 멤버 창(분) 안에서 고름. 창이 이미 지났으면 원래 시각 그대로. 난수 없이 seed 해시 */
export function habitAt(st: GameState, member: string, base: number, seed: string, R: Rules): number {
  const w = habitOf(member, R).window;
  if (!w) return base;
  const lo = Math.max(st.day * 1440 + w[0], absNow(st) + 1);
  const hi = st.day * 1440 + w[1];
  if (lo > hi) return base;
  return lo + (hashStr(`${seed}:at`) % (hi - lo + 1));
}
export type Fmt = 'text' | 'photo' | 'voice' | 'burst' | 'long';
/** 형식 무게로 글 하나의 모양을 고름(글 하나 = 무게 1). 사진은 한 줄 묘사 자리가 있는 멤버만 */
export function habitFormat(member: string, seed: string, R: Rules): Fmt {
  const f = habitOf(member, R).fmt;
  const w: [Fmt, number][] = [['text', 1], ['photo', D.profiles.habitText?.photoMeta?.[member] ? f.photo ?? 0 : 0], ['voice', f.voice ?? 0], ['burst', f.burst ?? 0], ['long', f.long ?? 0]];
  const sum = w.reduce((a, [, x]) => a + x, 0);
  let r = ((hashStr(`${seed}:fmt`) % 10000) / 10000) * sum;
  for (const [k, x] of w) { r -= x; if (r < 0) return k; }
  return 'text';
}
const SPLIT = /(?<=[.!?…~])\s+/;
/** 말풍선들: 멤버의 연락 습관 형식으로 바꿈. burst = 짧게 여러 개 · long = 한 말풍선으로 길게 · photo = 사진 + 한 줄 · voice = 음성메모. 글이 없으면 [] */
export function habitLines(st: GameState, who: string, texts: string[], at: number, seed: string, R: Rules): ChatLine[] {
  const parts = texts.filter(Boolean);
  if (!parts.length) return [];
  const mk = (x: string[]): ChatLine[] => x.map((text, i) => ({ at: at + i, from: who, text }));
  switch (habitFormat(who, seed, R)) {
    case 'photo': return [{ at, from: who, text: parts[0]!, kind: 'photo', meta: D.profiles.habitText?.photoMeta?.[who]?.text }, ...mk(parts.slice(1)).map((l, i) => ({ ...l, at: at + 1 + i }))];
    case 'voice': return [{ at, from: who, text: parts.join(' '), kind: 'voice', meta: `0:${String(8 + (hashStr(`${seed}:len`) % 50)).padStart(2, '0')}` }];
    case 'burst': return mk(parts.flatMap((x) => x.split(SPLIT).filter(Boolean)));
    case 'long': return mk([parts.join(' ')]);
    default: return mk(parts);
  }
}

// ── 상태 · 선톡 만들기 ──────────────────────────────
/** 단계 칸 하나: 갈래(by) 중 열쇠가 모두 맞는 것(열쇠가 많을수록 먼저)이 있으면 그것, 없으면 기본 */
function pickBy<K extends keyof StageBy>(sd: StageDef, keys: string[], field: K): StageBy[K] {
  const hits = Object.entries(sd.by ?? {})
    .filter(([k, o]) => o[field] !== undefined && k.split('+').every((p) => keys.includes(p)))
    .sort((a, b) => b[0].split('+').length - a[0].split('+').length);
  return hits.length ? hits[0]![1][field] : sd[field];
}
const asList = (x: Slot | Slot[] | undefined): Slot[] => (x === undefined ? [] : Array.isArray(x) ? x : [x]);

/** 멤버 선톡 한 통(읽기만 하는 연락). 연락 습관의 시각 · 형식을 따름. 방이 닫혔으면 안 보냄 */
function pushMsg(st: GameState, ch: ChatState, member: string, tpl: string, text: string, R: Rules): ChatThread | null {
  const m = memberOf(st, member);
  if (!m || !text || ch.closed[member] !== undefined) return null;
  const id = `c${st.day}.${ch.seq++}:${tpl}:${member}`;
  let at = habitAt(st, member, absNow(st), id, R);
  if (member === 'T03' && tpl === 'ma:push:1') at = notBefore(st.day, at, 18 * 60 + 40); // 「저녁은 드셨어요?」
  const lines = habitLines(st, member, voice(st, member, text, { 이름: m.name }, id, R), at, id, R);
  if (!lines.length) return null;
  if(member==='T01' && (tpl==='ma:push:1'||tpl==='ma:push:2')){
    lines[0]!.kind='photo';
    lines[0]!.meta=tpl==='ma:push:1'?'표승재가 찍은 단체 사진':'표승재의 흰 운동화';
  }
  const t: ChatThread = { id, kind: 'member', room: member, tpl, members: [member], at, lines, turn: -1, status: 'read', read: false, chosen: [], vars: {} };
  ch.threads.push(t);
  return t;
}

// ── ② 멤버 사연 ─────────────────────────────────────
/** 이 사연의 갈래 열쇠: DAY 1~4 대본에서 고른 답(tutFlags)을 읽음. 새 저장(대본)이 아니면 빈 목록 = 기본 갈래 */
export function maKeys(st: GameState, def: MemberArcDef): string[] {
  const f = tutFlags(st);
  const out: string[] = [];
  for (const r of def.keys) {
    let ok = true, v = '';
    for (const [k, want] of Object.entries(r.when)) {
      const have = f[k];
      if (want === null ? !have : have !== want) { ok = false; break; }
      if (!v) v = have ?? '';
    }
    if (ok) out.push(r.key.replace('{v}', v));
  }
  return out;
}
const marcs = (ch: ChatState): Record<string, MemberArcState> => (ch.marcs ??= {});
export const maState = (st: GameState, member: string): MemberArcState | undefined => st.chat?.marcs?.[arcId(member)];
/** 멤버 사연이 진행 중인가(깔렸고 안 끝남). 진행 중이면 공통 사연(arcs)은 이 멤버에게 안 걸림 — 도하 몸 이상 · 태건 집안 돈과 겹침 방지 */
export const maActive = (st: GameState, member: string): boolean => {
  const a = maState(st, member);
  return !!a && !a.done && a.stage >= 1;
};
const pairDefOf = (def: MemberArcDef): MemberArcDef | undefined => {
  const w = def.pair?.with ?? MA_DEFS.find((d) => d.pair?.with === def.member)?.member;
  return w ? defOfMember(w) : undefined;
};
const ownerOf = (def: MemberArcDef): MemberArcDef | undefined => (def.pair ? def : MA_DEFS.find((d) => d.pair?.with === def.member));
const midCount = (ch: ChatState) => Object.values(marcs(ch)).filter((a) => !a.done && a.stage >= 2 && a.stage <= 3).length;

/** 지금 단계의 상태 문구. 빈 글 = 빈칸(신호) */
function statusText(st: GameState, def: MemberArcDef, a: MemberArcState): string {
  const sd = def.stages[a.stage - 1]!;
  const daysIn = st.day - a.enteredDay;
  if (sd.afterDays !== undefined && daysIn >= sd.afterDays && sd.statusAfter) return sd.statusAfter.text;
  const night = pickBy(sd, a.keys, 'statusNight');
  if (night && st.phase === 'night') return night.text;
  const list = asList(pickBy(sd, a.keys, 'status'));
  return list.length ? list[Math.max(0, Math.min(daysIn, list.length - 1))]!.text : '';
}
/** 프로필이 읽는 사연의 상태 · 사진. 진행 중이 아니면 null */
export function maProfile(st: GameState, m: Member): { status: string; photo: string } | null {
  const a = maState(st, m.id);
  const def = a && maDef(a.id);
  if (!a || !def || a.done || a.stage < 1) return null;
  return { status: statusText(st, def, a), photo: pickBy(def.stages[a.stage - 1]!, a.keys, 'photo') ?? '' };
}

/** 단계에 들어감: 날짜 · 다음 날 정함 + (조용히가 아니면) 멤버 선톡 한 통 */
function enter(st: GameState, ch: ChatState, def: MemberArcDef, a: MemberArcState, to: number, R: Rules, quiet: boolean): void {
  const A = R.linkStory.arc;
  a.stage = to; a.enteredDay = st.day; a.asked = false; a.ready = false;
  const [lo, hi] = A.gap;
  a.next = to === 4 ? st.day + A.holdDays : st.day + lo + (hashStr(`${a.id}:${to}`) % (hi - lo + 1));
  if (!quiet) {
    const push = pickBy(def.stages[to - 1]!, a.keys, 'push');
    if (push) pushMsg(st, ch, def.member, `ma:push:${to}`, push.text, R);
  }
  if (to === 4 && def.choice && !def.pair) openChoice(st, ch, def, a, 'choice', R);
}

/** 선택 대화(풀림 선택 자리): 멤버 방에 답을 기다리는 대화 하나. 글은 maTpl이 데이터에서 만듦 */
function openChoice(st: GameState, ch: ChatState, def: MemberArcDef, a: MemberArcState, kind: 'choice' | 'resolve', R: Rules): void {
  const c = kind === 'resolve' ? def.pair!.resolve : def.choice!;
  const m = memberOf(st, def.member);
  if (!m || ch.closed[m.id] !== undefined) return;
  const id = `c${st.day}.${ch.seq++}:ma:${kind}:${def.member}`;
  const at = habitAt(st, def.member, absNow(st), id, R);
  const lines: ChatLine[] = voice(st, def.member, c.open.text, { 이름: m.name }, id, R).map((text, i) => ({ at: at + i, from: def.member, text }));
  ch.threads.push({ id, kind: 'member', room: def.member, tpl: `ma:${kind}:${def.member}`, members: [def.member], at, lines, turn: 0, status: 'wait', read: false, chosen: [], vars: { 이름: m.name } });
  a.choiceTh = id;
}

/** 교차 언급: 다른 멤버가 이 사연을 비추는 선톡 한 통 + 수첩 「들은 것」에 한 줄(§E) */
function crossMsg(st: GameState, ch: ChatState, def: MemberArcDef, a: MemberArcState, R: Rules): void {
  a.crossed = true;
  const from = def.cross.from;
  const t = pushMsg(st, ch, from, `ma:cross:${def.member}`, def.cross.text.text, R);
  if (!t) return;
  const text = voice(st, from, def.cross.text.text, { 이름: nameOf(st, def.member) }, t.id, R).join(' ');
  if (!ch.heard.some((h) => h.day === st.day && h.from === roomName(st, from) && h.about === nameOf(st, def.member))) ch.heard.push({ day: st.day, from: roomName(st, from), about: nameOf(st, def.member), text });
}

/** 다음 단계로: 단계 사이 규칙(2단계는 DAY 8부터 · 2~3단계 동시 2개까지 · 승재 ↔ 준희는 3단계에서 서로 기다림). 올랐으면 true. why = auto(날이 차서) · ask(묻기로, 선톡 없음) */
function tryAdvance(st: GameState, ch: ChatState, def: MemberArcDef, a: MemberArcState, why: 'auto' | 'ask', R: Rules): boolean {
  const A = R.linkStory.arc;
  const to = a.stage + 1;
  if (to > 4) return false;
  if (to >= 2 && st.day + 1 < A.stage2FromDay) { a.next = Math.max(a.next, A.stage2FromDay - 1); return false; }
  if (to === 2 && midCount(ch) >= A.maxMid) return false;
  if (to === 4 && ownerOf(def)) {
    const own = marcs(ch)[ownerOf(def)!.id];
    if (!own || own.pick === '') { // 짝이 풀리기 전: 서로 기다림
      if (!a.ready) { a.ready = true; a.readyDay = st.day; }
      return false;
    }
  }
  enter(st, ch, def, a, to, R, why === 'ask');
  if (why === 'ask' && to < 4) a.next = st.day + A.askNextGap;
  return true;
}

/** 승재 ↔ 준희 풀림: 선택(self = 매니저가 찍음 · junhee = 준희에게 맡김)을 두 사연에 적고 3단계에서 기다리던 쪽을 4단계로 */
function resolvePair(st: GameState, ch: ChatState, owner: MemberArcDef, pick: string, R: Rules): void {
  const a = marcs(ch)[owner.id];
  if (!a) return;
  a.pick = pick; a.choiceTh = '';
  const other = pairDefOf(owner);
  const b = other ? marcs(ch)[other.id] : undefined;
  for (const [d, x] of [[owner, a], [other, b]] as const) {
    if (!d || !x) continue;
    x.pick = pick;
    if (!x.keys.includes(`pick:${pick}`)) x.keys.unshift(`pick:${pick}`);
    if (!x.done && x.stage === 3 && x.ready) enter(st, ch, d, x, 4, R, false);
  }
}

/** 하루 한 번(아침 뽑기): 사연 깔기 → 날이 찬 사연 한 단계 → 교차 언급 → 짝 풀림 · 선택 기다림 한도 */
export function maTick(st: GameState, R: Rules): void {
  const ch = ensureChat(st);
  if (ch.maDay === st.day) return;
  ch.maDay = st.day;
  const A = R.linkStory.arc;
  if (st.day + 1 < A.startDay && !MA_DEFS.some((d) => movedAt('STATUS/ma:' + d.member))) return;
  const all = marcs(ch);
  for (const def of MA_DEFS) { // 깔기: 멤버가 있고, LINK가 안 닫혔고, 공통 사연이 그 멤버에게 열려 있지 않을 때
    if (all[def.id] || !memberOf(st, def.member) || ch.closed[def.member] !== undefined || !(when(st, 'STATUS/ma:' + def.member, st.day + 1 >= A.startDay) || mustSend(st, 'STATUS/ma:' + def.member))) continue;
    if (ch.arc && (ch.arc.member === def.member || ch.arc.other === def.member)) {
      if (mustSend(st, 'STATUS/ma:' + def.member)) settle(st, 'STATUS/ma:' + def.member, 'wait'); // 사연이 끝난 뒤에
      continue;
    }
    const a: MemberArcState = { id: def.id, member: def.member, stage: 0, enteredDay: st.day, next: st.day, asked: false, ready: false, readyDay: -1, done: false, keys: maKeys(st, def), pick: '', crossed: false, choiceTh: '' };
    all[def.id] = a;
    enter(st, ch, def, a, 1, R, false);
  }
  for (const def of MA_DEFS) { // 움직이기(order 순 — 같이 풀리는 짝이 먼저 자리를 잡음)
    const a = all[def.id];
    if (!a || a.done || a.stage < 1 || ch.closed[def.member] !== undefined) continue;
    if (!a.crossed && a.stage >= def.cross.stage && st.day > a.enteredDay) crossMsg(st, ch, def, a, R);
    if (a.stage === 4) { if (st.day >= a.next) a.done = true; continue; }
    if (a.ready) { // 3단계에서 짝을 기다리는 중
      const own = ownerOf(def)!;
      const oa = all[own.id];
      const pa = pairDefOf(def) && all[pairDefOf(def)!.id];
      const gone = !pa || pa.done || ch.closed[pairDefOf(def)!.member] !== undefined;
      if (oa && oa.pick !== '') { enter(st, ch, def, a, 4, R, false); continue; } // 짝이 이미 풀린 뒤에 도착한 쪽
      if (def === own && oa) {
        if (!oa.choiceTh && (pa?.ready || gone || st.day - a.readyDay >= A.pairWaitDays)) {
          if (gone || !pa) resolvePair(st, ch, def, 'self', R); // 짝이 없으면 혼자 풀림(매니저가 찍음)
          else if (pa.ready) openChoice(st, ch, def, a, 'resolve', R);
          else resolvePair(st, ch, def, 'self', R); // 짝이 너무 늦음: 한도가 차서 이쪽만 먼저
        }
      }
      continue;
    }
    if (st.day >= a.next) tryAdvance(st, ch, def, a, 'auto', R);
  }
  // 풀림 선택을 안 고르고 오래 두면 기본(self · 선택 없음)으로 닫음 — 사연이 멈추지 않게
  for (const def of MA_DEFS) {
    const a = all[def.id];
    const th = a?.choiceTh ? ch.threads.find((t) => t.id === a.choiceTh) : undefined;
    if (!a || !th || th.status !== 'wait' || st.day - dayOf(th.at) < A.choiceWaitDays) continue;
    th.status = 'ignored'; th.turn = -1;
    if (th.tpl.startsWith('ma:resolve:')) resolvePair(st, ch, def, 'self', R);
    else { a.pick = 'none'; a.choiceTh = ''; }
  }
}

// ── 풀림 선택 대화(chat.ts가 tplOf · 답 뒤에서 부름) ──
/** 선택 대화의 틀: 데이터의 선택지를 그대로 Tpl로 */
export function maTpl(t: ChatThread): Tpl | undefined {
  const [, kind, member] = t.tpl.split(':');
  const def = member ? defOfMember(member) : undefined;
  const c = kind === 'resolve' ? def?.pair?.resolve : def?.choice;
  if (!c) return undefined;
  return { id: t.tpl, trig: 'life', topic: 'ma', open: '', turns: [{ replies: c.replies.map((r) => ({ id: r.id, label: r.label.text, say: r.say?.text, eff: r.eff })) }] };
}
/** 고른 답을 사연에 적음. resolve → 승재 ↔ 준희가 같이 4단계 · choice → 고른 값을 a.pick에 남김(효과는 아직 조각: 태건 split = 비용 나눔 · 도하 adjust = 동선 · 안무 조정 — 나중에 예산 · 안무 칸이 읽음) */
export function maAfterReply(st: GameState, t: ChatThread, optId: string, R: Rules): void {
  if (!t.tpl.startsWith('ma:')) return;
  const ch = ensureChat(st);
  const [, kind, member] = t.tpl.split(':');
  const def = member ? defOfMember(member) : undefined;
  const a = def && marcs(ch)[def.id];
  if (!def || !a) return;
  if (kind === 'resolve') resolvePair(st, ch, def, optId, R);
  else { a.pick = optId; a.choiceTh = ''; }
}
/** 이 멤버 사연에서 고른 풀림 선택(없으면 ''). 비용 나눔 · 동선 조정 같은 뒷일이 읽는 자리 */
export const maChoice = (st: GameState, member: string): string => maState(st, member)?.pick ?? '';

// ── ③ 상태 보고 묻기 ────────────────────────────────
/** 프로필 카드를 열었음(오늘 한정). 상태가 바뀌면 지워짐 — 바뀐 걸 보고 물어야 함 */
export function noteCardOpen(st: GameState, id: string): void {
  const ch = st.chat;
  if (!ch || !memberOf(st, id)) return;
  (ch.viewed ??= {})[id] = st.day;
}
/** 묻기가 열렸나: DAY 5부터 · 그 멤버 상태(또는 사연 단계)가 오늘 바뀌었고 · 오늘 프로필 카드를 열어 봄 */
export function statusAskReady(st: GameState, id: string, R: Rules): boolean {
  if (st.day + 1 < R.linkStory.ask.fromDay) return false;
  const ch = st.chat;
  const p = ch?.profiles[id];
  if (!ch || !p || ch.viewed?.[id] !== st.day) return false;
  const a = maState(st, id);
  const stepped = !!a && !a.done && a.enteredDay === st.day; // 사연 단계가 오늘 올랐음(글이 같아 프로필이 그대로여도 바뀐 것으로 침)
  return stepped || (p.day === st.day && (p.history?.length ?? 0) >= 2);
}
export interface AskResult { outcome: 'arc' | 'normal' | 'blocked'; lines: string[]; changed: boolean }
/** 묻기 결과: 경계심 높음 → 막힘(그날 밤 따로 오는 말이 있으면 예약) · 사연 단계 → 일부 털어놓고 한 단계 · 평소 → 짧은 잡담. 데이터 글이 없으면 lines = [](chat.ts가 안부 답으로 대신) */
export function statusAskReply(st: GameState, ch: ChatState, m: Member, seed: string, R: Rules): AskResult {
  const rel = st.rel.mgr[m.id]!;
  const texts = (slots: Slot[]) => slots.flatMap((s, i) => voice(st, m.id, s.text, { 이름: m.name }, `${seed}:${i}`, R));
  if (guardBand(rel.guard, R) === 'high') {
    const f = D.memberAsk?.blockedFollow?.[m.id];
    const a = maState(st, m.id);
    if (f && a && !a.done && a.stage === f.stage) { // 그날 밤 화제를 돌리는 톡
      const id = `c${st.day}.${ch.seq++}:ma:block:${m.id}`;
      const at = st.day * 1440 + 22 * 60 + (hashStr(id) % 90);
      const lines = habitLines(st, m.id, voice(st, m.id, f.text.text, { 이름: m.name }, id, R), at, id, R);
      if (lines.length) ch.threads.push({ id, kind: 'member', room: m.id, tpl: `ma:block:${m.id}`, members: [m.id], at, lines, turn: -1, status: 'read', read: false, chosen: [], vars: {} });
    }
    const b = D.memberAsk?.blocked?.[m.id];
    return { outcome: 'blocked', lines: b ? texts([b]) : [], changed: false };
  }
  const a = maState(st, m.id);
  const def = a && maDef(a.id);
  if (a && def && !a.done && a.stage >= 1 && !a.asked) {
    const stageBefore = a.stage;
    const ask = asList(pickBy(def.stages[a.stage - 1]!, a.keys, 'ask'));
    a.asked = true;
    if (a.stage < 4) tryAdvance(st, ch, def, a, 'ask', R);
    return { outcome: 'arc', lines: texts(ask), changed: a.stage !== stageBefore };
  }
  const pool = D.memberAsk?.normal?.[m.id] ?? [];
  const pick = pool.length ? pool[hashStr(`${seed}:${st.day}`) % pool.length]! : null;
  return { outcome: 'normal', lines: pick ? texts([pick]) : [], changed: false };
}

// ── ⑤ 관계 단계 오름 선톡 · 준희 하트 이름 ────────────
/** 관계 단계 확인(프로필을 고칠 때마다): 처음 본 단계가 기준, 그보다 오르면 그 멤버가 선톡 한 번. 첫 주 대본 중에는 조용히 미루고 나중에 지금 단계 몫으로 한 번. 내려갈 때는 알림 없음 */
export function noteStage(st: GameState, ch: ChatState, id: string, stage: number, R: Rules): void {
  const sp = (ch.stagePush ??= {});
  if (sp[id] === undefined) { sp[id] = stage; return; }
  if (stage <= sp[id]!) return;
  if (st.day + 1 < R.linkStory.stagePush.fromDay) return;
  sp[id] = stage;
  const slot = D.profiles.stagePush?.[id]?.[String(Math.min(4, stage))];
  if (slot) pushMsg(st, ch, id, `ma:stage:${stage}`, slot.text, R);
}
/** 그 단계에서 저장되던 내 이름. 하트가 붙는 멤버만 단계마다 하트 수가 다름(경계심이 깎는 몫은 지금 값). */
export function savedNameAt(st: GameState, id: string, stage: number, def: string, R: Rules): string {
  const h = D.profiles.heartName?.[id];
  if (!h) return def;
  const H = R.linkStory.heart;
  const rel = st.rel.mgr[id];
  const drop = rel ? H.dropByGuard[guardBand(rel.guard, R)] : 0;
  const n = Math.max(0, (H.byStage[Math.min(stage, H.byStage.length - 1)] ?? 0) - drop);
  return `${'♡'.repeat(n)}${h.core}${'♡'.repeat(n)}`;
}
/** 프로필 카드의 「나를 ○○로 저장해 둠」: 보통은 관계 단계 이름(relStages), 준희는 하트가 단계 · 경계심으로 늘고 줆 */
export function savedName(st: GameState, id: string, def: string, R: Rules): string {
  return savedNameAt(st, id, stageOfMember(st, id, R), def, R);
}

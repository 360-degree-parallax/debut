import {campaign,introFor,introGroup,returnAsides,personalFor,offerPersonal} from './link-scenes';
// 실시간 선톡(DEC-152 ①): 내가 자리를 비운 실제 시간에 멤버 한 명이 LINK를 보냄. 화면 · 브라우저 API를 쓰지 않는다.
// 시각(ms)과 로컬 날짜(YYYY-MM-DD)는 화면이 넘김. 기록은 게임 저장과 따로 localStorage `debut-rt`(ui/rt-store.ts).
// 난수는 쓰지 않는다 — 도착 시각 · 멤버 · 글 고르기는 모두 「나간 시각」 해시(같은 기록 = 같은 결과).
// 하루 1통 · 튜토리얼 첫 7일은 안 옴 · 빨리 답하면(선톡이 온 시각부터 2시간 안, 실제 시간) 그 멤버 호감도 +1, 늦어도 손해 없음.
// 값은 config/rules.json의 returnLoop. 글은 data/return-loop.json(모두 자리글 → Codex).
// 글마다 시기 꼬리표(phase: p1 · p2 · p3 · any)가 있어 지금 이야기 단계에 맞는 글만 고름(story-phase.ts).
import rlJson from '../../data/return-loop.json';
import { RULES, type Rules } from './config';
import type { ChatLine, ChatThread } from './chat-model';
import { absNow, ensureChat, linkOpen, voice } from './chat';
import type { Tpl } from './chat';
import { applyEvent } from './events';
import { REL_LABEL } from './labels';
import type { GameState } from './model';
import { hashStr } from './rng';
import { phaseFits } from './story-phase';
import { returnLine } from './return-line';

export interface ReturnLoopRules {
  dmPerDay: number;
  dmMinHours: number;
  dmMaxHours: number;
  fastReplyHours: number;
  fastBonusChemi: number;
  tutorialDays: number;
  /** 마지막으로 나간 뒤 이 날 수(실제 시간) 이상이면 그날 한 통이 상황 문자(return-line.ts) */
  longAwayDays: number;
}

export interface Slot { text: string; _todo?: string }
interface PoolItem { id: string; phase?: string; open: Slot; replies: { id: string; label: Slot; say?: Slot }[] }
const D = rlJson as unknown as { dm: { pools: Record<string, PoolItem[]> } };

const HOUR = 3600000;
const MIN = 60000;
const DAY = 24 * HOUR;

/** 기기에 남기는 기록. plan = 마지막으로 나간 시각과 선톡이 올 시각(없으면 대기 없음). lastDate = 마지막으로 선톡을 건넨 날(로컬 YYYY-MM-DD). */
export interface RtRecord {
  version: 1;
  plan: { leftAt: number; dueAt: number } | null;
  lastDate: string | null;
}

export const RT_VERSION = 1 as const;
export const newRt = (): RtRecord => ({ version: RT_VERSION, plan: null, lastDate: null });

/** 저장 글에서 읽기. 깨졌으면 빈 기록. */
export function parseRt(raw: string | null): RtRecord {
  if (!raw) return newRt();
  try {
    const j = JSON.parse(raw) as Partial<RtRecord>;
    if (j.version !== RT_VERSION) return newRt();
    const p = j.plan;
    const plan = p && Number.isFinite(p.leftAt) && Number.isFinite(p.dueAt) ? { leftAt: p.leftAt, dueAt: p.dueAt } : null;
    return { version: RT_VERSION, plan, lastDate: typeof j.lastDate === 'string' ? j.lastDate : null };
  } catch { return newRt(); }
}

/** 나간 시각 → 도착 시각. 최소 ~ 최대 시간 사이(분 단위) 한 시각을 해시로 고름(가안 1~6시간). */
export function dueAtOf(leftAt: number, R: ReturnLoopRules): number {
  const lo = Math.round(R.dmMinHours * 60), hi = Math.max(lo, Math.round(R.dmMaxHours * 60));
  return leftAt + (lo + (hashStr(`rt:due:${leftAt}`) % (hi - lo + 1))) * MIN;
}

/** 자리를 비움(페이지가 숨겨지거나 닫힘): 도착 시각을 정해 적음. 새로 나갈 때마다 다시 정함. */
export function planLeave(rec: RtRecord, leftAt: number, R: ReturnLoopRules): void {
  rec.plan = { leftAt, dueAt: dueAtOf(leftAt, R) };
}

export type BackResult = 'deliver' | 'wait' | 'drop' | 'none';
/**
 * 돌아옴(앱을 열거나 페이지가 다시 보임): 지금 건넬지 판단(기록은 안 바꿈).
 * deliver = 건넴 · wait = 오늘 이미 건넸거나 튜토리얼 중이라 건너뜀(기록은 둠) · drop = 도착 시각 전에 돌아옴(기다린 게 아님) · none = 대기 없음.
 * day = 게임 내부 날 번호(0 = DAY 1).
 */
export function backCheck(rec: RtRecord, nowMs: number, localDate: string, day: number, R: Rules): BackResult {
  const p = rec.plan;
  if (!p) return 'none';
  if (nowMs < p.dueAt) return 'drop';
  if (day < R.returnLoop.tutorialDays) return 'drop';
  if (rec.lastDate === localDate) return 'wait';
  return 'deliver';
}

/** 오늘 몫을 건넸다고 적음 · 대기 비움. */
export function markDelivered(rec: RtRecord, localDate: string): void {
  rec.lastDate = localDate;
  rec.plan = null;
}

// ── LINK로 건네기 ────────────────────────────────────
/** 그 멤버 풀에서 지금 시기에 맞는 글의 순번(풀 원래 순번 그대로 — 답 틀 rtTpl이 순번으로 찾음). */
export function dmChoices(st: GameState, who: string, R: Rules): number[] {
  return (D.dm.pools[who] ?? []).flatMap((x, i) => (phaseFits(x.phase, st, R) ? [i] : []));
}

/** 이 기록으로 오는 멤버(내 멤버 중, 지금 시기에 맞는 글이 있는 사람). 나간 시각 해시로 돌려 고름. */
export function dmMember(st: GameState, leftAt: number, R: Rules = RULES): string | null {
  if(campaign(st)){
    const prior=st.chat?.threads.find(t=>t.rt&&t.vars.returnAt===String(leftAt));
    if(prior)return prior.room;
    const options=returnAsides(st);
    return options[hashStr('rt:who:'+leftAt)%options.length]?.who??(st.chat?personalFor(st,st.chat)?.who:null)??null;
  }
  const ids = st.members.map((m) => m.id).filter((id) => dmChoices(st, id, R).length > 0);
  return ids.length ? ids[hashStr(`rt:who:${leftAt}`) % ids.length]! : null;
}

const rtOf = (t: ChatThread): { arrivedMs: number; bonus: boolean } | undefined => t.rt;

/**
 * 선톡 한 통을 LINK에 넣음(읽지 않음 · 답 기다림). 방이 닫혔거나 LINK가 아직 안 열렸으면 null.
 * 게임 시계는 따로 가므로 도착 시각(at)은 「지금 게임 시각」, 실제 도착 시각은 thread.rt.arrivedMs에 둠.
 * nowMs = 지금(실제 시간). 나간 지 longAwayDays 이상이면 상황 문자를 먼저 시도하고, 안 맞으면 일상 문자.
 */
export function deliverDm(st: GameState, plan: { leftAt: number; dueAt: number }, R: Rules, nowMs: number = plan.dueAt): ChatThread | null {
  if (!linkOpen(st, R)) return null;
  if (nowMs - plan.leftAt >= R.returnLoop.longAwayDays * DAY) {
    if (st.chat?.threads.some((t) => t.vars.returnAt === String(plan.leftAt))) return null;
    const line = returnLine(st, R, String(plan.leftAt));
    if (line) return awayDm(st, plan, line);
  }
  const who = dmMember(st, plan.leftAt, R);
  const m = who ? st.members.find((x) => x.id === who) : undefined;
  if (!who || !m) return null;
  const ch = ensureChat(st);
  if (ch.closed[who] !== undefined) return null;
  if(campaign(st)){
    if(ch.threads.some(t=>t.vars.returnAt===String(plan.leftAt)||(t.room===who&&t.status==='wait')))return null;
    const at=absNow(st);
    const option=returnAsides(st).find(o=>o.who===who);
    if(!option){
      const t=offerPersonal(st,ch,at);
      if(!t)return null;
      t.vars.returnAt=String(plan.leftAt);
      t.rt={arrivedMs:plan.dueAt,bonus:false};
      return t;
    }
    const key='return:'+option.source;
    if(ch.used[key]!==undefined||!introFor(st))return null;
    introGroup(st,ch,at);
    if(!ch.threads.some(t=>t.room==='group'&&t.vars.source===option.source))return null;
    ch.used[key]=st.day;
    const tpl='rt:'+who+':'+option.index;
    const t:ChatThread={id:'c'+st.day+'.'+(ch.seq++)+':'+tpl,kind:'member',room:who,tpl,members:[who],at,
      lines:option.text.split('|').map(text=>({at,from:who,text})),turn:0,status:'wait',read:false,chosen:[],
      vars:{source:option.source,returnAt:String(plan.leftAt),answers:JSON.stringify(option.replies)},rt:{arrivedMs:plan.dueAt,bonus:false}};
    ch.threads.push(t);
    return t;
  }
  const pool = D.dm.pools[who]!;
  const choices = dmChoices(st, who, R);
  const idx = choices[hashStr(`rt:pick:${plan.leftAt}`) % choices.length]!;
  const id = `c${st.day}.${ch.seq++}:rt:${who}:${idx}`;
  const at = absNow(st);
  const lines: ChatLine[] = voice(st, who, pool[idx]!.open.text, { 이름: m.name }, id, R).map((text, i) => ({ at: at + i, from: who, text }));
  if (!lines.length) return null;
  const t: ChatThread = { id, kind: 'member', room: who, tpl: `rt:${who}:${idx}`, members: [who], at, lines, turn: 0, status: 'wait', read: false, chosen: [], vars: { 이름: m.name }, rt: { arrivedMs: plan.dueAt, bonus: false } };
  ch.threads.push(t);
  return t;
}

/** 상황 문자를 넣음. HOME 머리 위에 세 번째 말풍선이 바로 뜨도록 세 통의 게임 시각이 같고, 말수에 따라 줄이지 않음. */
function awayDm(st: GameState, plan: { leftAt: number; dueAt: number }, line: { who: string; lines: string[]; reply: string; say: string }): ChatThread {
  const ch = ensureChat(st), at = absNow(st), who = line.who;
  const tpl = `rt:${who}:away`;
  const t: ChatThread = { id: `c${st.day}.${ch.seq++}:${tpl}`, kind: 'member', room: who, tpl, members: [who], at,
    lines: line.lines.map((text) => ({ at, from: who, text })), turn: 0, status: 'wait', read: false, chosen: [],
    vars: { returnAt: String(plan.leftAt), answers: JSON.stringify([{ id: 'a', label: line.reply, say: line.say }]) }, rt: { arrivedMs: plan.dueAt, bonus: false } };
  ch.threads.push(t);
  return t;
}

/** 선톡의 답 틀(chat.ts tplOf가 부름): 데이터 풀의 답을 그대로. */
export function rtTpl(t: ChatThread): Tpl | undefined {
  if(t.vars.answers)return {id:t.tpl,trig:'life',topic:'rt',open:'',turns:[{replies:JSON.parse(t.vars.answers)}]};
  const [, who, idx] = t.tpl.split(':');
  const item = who ? D.dm.pools[who]?.[Number(idx)] : undefined;
  if (!item) return undefined;
  return { id: t.tpl, trig: 'life', topic: 'rt', open: '', turns: [{ replies: item.replies.map((r) => ({ id: r.id, label: r.label.text, say: r.say?.text })) }] };
}

/**
 * 답한 뒤(replyChat 다음에 부름): 선톡이 온 시각부터 fastReplyHours 안(실제 시간)이면 그 멤버 호감도 +fastBonusChemi.
 * 늦으면 아무 일 없음(벌도 덤도 없음). 한 통에 한 번만. 이름은 「호감도」만 보임. 덤을 줬으면 true.
 */
export function rtAfterReply(st: GameState, threadId: string, nowMs: number, R: Rules): boolean {
  const t = st.chat?.threads.find((x) => x.id === threadId);
  const rt = t && rtOf(t);
  if (!t || !rt || rt.bonus || t.chosen.length === 0) return false;
  rt.bonus = true; // 빠르든 늦든 한 번만 따짐
  const since = nowMs - rt.arrivedMs;
  if (since < 0 || since > R.returnLoop.fastReplyHours * HOUR) return false;
  const who = t.members[0];
  if (!who || !st.rel.mgr[who]) return false;
  const by = R.returnLoop.fastBonusChemi;
  const r = applyEvent(st, { id: `rt:fast:${t.id}`, day: st.day, minute: st.minute, kind: 'chat', deltas: [{ kind: 'mgr', member: who, axis: 'chemi', by }], contacts: [{ kind: 'mgr', member: who, axis: 'chemi' }], memories: [] }, R);
  if (!r.applied) return false;
  t.lines.push({ at: (t.lines.at(-1)?.at ?? absNow(st)) + 1, from: 'system', text: `${REL_LABEL.chemi} +${by}`, kind: 'result' });
  return true;
}

import {notBefore} from './chat-model';
import {queued} from './contact-queue';
import {answerWords,campaign,resultWords} from './link-scenes';
// 결과를 후속 사건으로(DEC-100 P0-3, codex-first-week-experience §5). 화면 · 브라우저 API를 쓰지 않는다.
// 업무 판정이 끝나면(day.ts advance — 결과가 정해진 뒤, 화면 해금과 상관없이) 결과 기록 하나를 남긴다.
//   기록 id = 그 업무 사건 id(GameEvent.id = ResultCard.id). 보이는 변화는 ResultCard에서, 공개 쪽 반응은 FeedSignal에서 읽고 따로 두지 않는다.
// 무게(tier, rules followup.kinds): must 필수 대응 · option 선택 대응 · obs 관찰 · log 단순 기록. 모든 업무가 이어지지 않는다.
//   - 사내 기록(메일): 소식 PULSE · BUZZ가 열리기 전(feedOpen 전)의 must · option만. 열린 뒤엔 기존 feedOnTask 신호가 맡음 — 열기 전 일을 팬 글로 소급하지 않는다.
//   - LINK 톡: 정식 LINK(chatOpen, DAY 4)부터 채팅 뽑기(chat.ts drawChat) 안에서만 — 몫 · 답할 것 · 한 사람 상한을 그대로 지킴.
//     첫 7일은 하루 하나 결과 기반 답할 연락을 먼저(실패 → 선택 대응, 없으면 성공 · 관찰). must는 따로 먼저.
//   - 다음 아침 대응 카드: 손패 뽑기 몫 안(hand.ts ensureHand). must는 답이 없어도, option은 그 답일 때만.
// 같은 기록은 채널마다 한 번(report · dm · card 칸이 차면 다시 안 함) — 저장 · 불러오기 · 빨리 감기 · 탭 이동에도 중복 없음.
// 글은 data/followups.json(자리글, Codex가 씀), 값은 config/rules.json followup(가안).
import followJson from '../../data/followups.json';
import type { Rules } from './config';
import type { ChatState, ChatThread } from './chat-model';
import { chatOpen, drawChat, voice, withRng, type Tpl, type Variants } from './chat';
import { applyEvent } from './events';
import type { Rng } from './rng';
import { feedOpen } from './feed';
import { CORE_SKILLS, type GameState, type Grade, type HandCard, type Member } from './model';
import { movedAt, open } from './story-mark';
import { condOk, type Sent } from './moved-due';
import { resolveTask, taskDef, type TaskResult } from './tasks';
import { render } from '../text/josa';
import { domain, incidentOrder, reaction, stageMember, type Style } from './recovery';

// ── 타입 ─────────────────────────────────────────────
export type FollowTier = 'must' | 'option' | 'obs' | 'log';
export type FollowChannel = 'internal' | 'link' | 'public';
/** 결과 기록 하나(codex-first-week §5 공통 참조). */
export interface FollowUp {
  reaction?:Style;
  sourceEventId: string; // = GameEvent.id = ResultCard.id
  day: number;
  minute: number;
  task: string;
  approach: string;
  members: string[]; // 업무 대상
  target: string | null; // 톡 · 카드를 받을 멤버(대상이 없으면 그때 멘탈이 가장 낮은 멤버 — 보이는 값)
  actualGrade: Grade;
  publicOutcomeTag: string | null; // rules followup.kinds id(단순 기록이면 null)
  tier: FollowTier;
  causes: string[]; // 공개 원인 태그(보이는 값으로만)
  eligibleChannel: FollowChannel; // 기록 때 닿을 수 있던 곳: 사내만 · LINK · 공개(SNS)
  report: string | null; // 사내 기록 메일 id
  dm: string | null; // LINK 대화 id
  reply: string | null; // 고른 답(다음 아침에 굳힘)
  card: string | null; // 대응 카드 uid('-' = 카드 없음으로 정해짐)
  resolved: boolean; // 대응 카드 업무를 했음
  expiry: number; // 이 날 뒤로는 톡 · 카드가 안 옴
}
export interface FollowState { list: FollowUp[]; optionDay: number; mustDay: number }

export interface FollowKind { id: string; track: 'A' | 'B' | 'C'; tier: Exclude<FollowTier, 'log'>; grades: Grade[]; tasks: string[] }
interface CardSpec { task: string; approach: string; who: 'none' | 'target' | 'pair' }
export interface FollowRules {
  kinds: FollowKind[];
  dm: { priorityDays: number; optionPerDay: number; waitDays: number; arrive: [number, number]; mustAfterPriority: boolean };
  replies: Record<string, Record<string, Record<string, number | string>>>;
  fit: Record<string, Record<string, string>>;
  fitScale: { fit: number; miss: number };
  cards: Record<string, Record<string, CardSpec>>;
  card: { mustDays: number; optionDays: number; perDay: number };
  keep: number;
}

interface DmText { open: Variants; byTask?: Record<string, { open: Variants }>; replies: Record<string, { label: string; say: Variants }> }
interface FollowText {
  report: Record<string, { text: string }>;
  dm: Record<string, DmText>;
  cards: Record<string, Record<string, { reason: string }>>;
  labels: Record<string, string>;
}
export const FOLLOW_TEXT = followJson as unknown as FollowText;

const FR = (R: Rules): FollowRules => R.followup;
const nameOf = (st: GameState, id: string | null) => (id ? st.members.find((m) => m.id === id)?.name ?? '' : '');
const fill = (st: GameState, t: string, v: Record<string, string>) =>
  render(t, { 회사: st.company.name || '회사', ...v }) ?? t.replace(/\{[^}]*\}/g, '').trim();

export function ensureFollow(st: GameState): FollowState {
  if (!st.followups) st.followups = { list: [], optionDay: -1, mustDay: -1 };
  return st.followups;
}
export const followOf = (st: GameState, id: string): FollowUp | undefined => st.followups?.list.find((f) => f.sourceEventId === id);

// ── 기록 ─────────────────────────────────────────────
export function kindOf(task: string, grade: Grade, R: Rules): FollowKind | null {
  return FR(R).kinds.find((k) => k.tasks.includes(task) && k.grades.includes(grade)) ?? null;
}

const coreAvg = (m: Member) => CORE_SKILLS.reduce((a, k) => a + m.skills[k], 0) / CORE_SKILLS.length;

/** 공개 원인 태그: 화면에 보이는 것(상태 막대 · 본업 막대 · 고른 방식 · 업무 기록)만으로. 숨김 값(관계 · 기질 · 포텐)은 쓰지 않음. */
export function publicCauses(st: GameState, r: TaskResult, target: string | null, R: Rules): string[] {
  const out: string[] = [];
  const m = target ? st.members.find((x) => x.id === target) : undefined;
  if (m && m.state.stamina < R.bandEdges.mid) out.push('tired');
  if (m && m.state.mental < R.bandEdges.mid) out.push('shaken');
  if (m && st.members.length > 1 && st.members.reduce((a, b) => (coreAvg(b) < coreAvg(a) ? b : a), m).id === m.id) out.push('behind');
  const mark = `:${r.def.id}.`;
  if (m && !st.processed.some((p) => p !== r.event.id && p.includes(mark) && p.includes(m.id))) out.push('first');
  if (r.approach.mod < 0) out.push('approach');
  if (!out.length) out.push('luck');
  return out;
}

/**
 * 업무 판정 뒤(결과가 정해지고 반영된 뒤) 한 번. 성공은 관찰 트랙만, 실패 · 대실패는 늘 기록(단순 기록 포함).
 * 같은 사건 id는 한 번만. 후속 카드로 한 업무는 대응을 마친 것으로 표시하고 새 연쇄를 만들지 않음.
 */
export function recordTask(st: GameState, r: TaskResult, R: Rules): FollowUp | null {
  if (!R.followup || r.def.nocheck || !st.members.length) return null;
  const fs = ensureFollow(st);
  const id = r.event.id;
  if (fs.list.some((f) => f.sourceEventId === id)) return null;
  const g = r.roll.grade;
  const fromCard = r.order.card ? fs.list.find((f) => f.card === r.order.card) : undefined;
  if (fromCard) fromCard.resolved = true;
  const incident=incidentOrder(r);
  let kind = kindOf(incident.task, g, R);
  const area=domain(incident.task);
  if(!kind && (g==='fail'||g==='botch') && (area==='stage'||area==='practice'))
    kind=kindOf(area==='stage'?'act_live':'train_solo',g,R);
  if (fromCard) kind = null; // 대응 카드 업무는 연쇄하지 않음
  const bad = g === 'fail' || g === 'botch';
  if (!kind && !bad) return null;
  const tier: FollowTier = kind?.tier ?? 'log';
  const target = area==='stage'&&bad ? stageMember(st)?.id??null : r.order.members[0] ?? (tier === 'must' ? st.members.reduce((a, b) => (b.state.mental < a.state.mental ? b : a)).id : null);
  const pub = feedOpen(st, R);
  const D = FR(R).dm;
  const f: FollowUp = {
    sourceEventId: id, day: st.day, minute: st.minute, task: incident.task, approach: r.approach.id, members: [...incident.members], target,
    actualGrade: g, publicOutcomeTag: kind?.id ?? null, tier, causes: publicCauses(st, r, target, R),
    eligibleChannel: pub ? 'public' : chatOpen(st, R) ? 'link' : 'internal',
    report: null, dm: null, reply: null, card: tier === 'must' || tier === 'option' ? null : '-', resolved: false, expiry: st.day + D.waitDays,
  };
  if(area&&bad&&target&&kind){
    const participants=area==='stage'?[target]:f.members;
    for(const id of participants){
      const m=st.members.find(x=>x.id===id);
      if(!m)continue;
      const style=reaction(m);
      if(id===target)f.reaction=style;
      const T=FOLLOW_TEXT.dm[kind.id];
      if(!T)continue;
      const v=T.byTask?.[f.task]?.open??T.open;
      const text=typeof v==='string'?v:v[style==='quiet'?'e':style==='practice'?'p':'d']??v.d;
      if(text){
        const quote=voice(st,id,text,vars(st,{...f,target:id}),f.sourceEventId,R);
        (r.roll.review??=[]).push(m.name+' · “'+quote.join(' ')+'”');
      }
    }
  }
  fs.list.push(f);
  if (fs.list.length > FR(R).keep) fs.list.splice(0, fs.list.length - FR(R).keep);
  // 사내 기록: SNS가 열리기 전의 필수 · 선택 대응만(열린 뒤엔 feedOnTask 신호가 공개 쪽을 맡음)
  if (!pub && (tier === 'must' || tier === 'option') && kind) {
    const t = FOLLOW_TEXT.report[kind.id]?.text;
    if (t) {
      const mid = `fu:${id}:report`;
      if (!st.inbox.some((x) => x.id === mid)) {
        st.inbox.push({ id: mid, day: st.day, minute: st.minute + 10, channel: 'mail', from: 'system', to: 'manager', text: fill(st, t, vars(st, f)), read: false });
      }
      f.report = mid;
    }
  }
  return f;
}

function vars(st: GameState, f: FollowUp): Record<string, string> {
  const other = f.members.find((x) => x !== f.target) ?? null;
  return { 이름: nameOf(st, f.target), 업무: taskDef(f.task)?.name ?? f.task, 상대: nameOf(st, other) };
}

// ── LINK 톡(채팅 뽑기 안) ───────────────────────────────
const isPriority = (st: GameState, R: Rules) => st.day < FR(R).dm.priorityDays;

/** 지금 톡을 보낼 수 있는 기록(가장 무거운 것 → 오래된 것). */
function dmCands(st: GameState, ch: ChatState, R: Rules, tiers: FollowTier[]): FollowUp[] {
  const fs = st.followups;
  if (!fs) return [];
  const order: Record<FollowTier, number> = { must: 0, option: 1, obs: 2, log: 3 };
  return fs.list
    .filter((f) => tiers.includes(f.tier) && !f.dm && !f.resolved && ch.used['source:'+f.sourceEventId]===undefined && f.target && f.publicOutcomeTag && f.day <= st.day && st.day <= f.expiry
      && st.members.some((m) => m.id === f.target) && ch.closed[f.target] === undefined && FOLLOW_TEXT.dm[f.publicOutcomeTag] && open(st, 'FOLLOW/' + f.publicOutcomeTag))
    .sort((a, b) => order[a.tier] - order[b.tier] || a.day - b.day || a.minute - b.minute);
}

/**
 * drawChat 안에서(이미 그날 몫을 정한 뒤) 부름. 몫 · 답할 것 · 한 사람 상한이 남아 있을 때만 톡 하나를 만들고 센다.
 * 첫 7일: 필수 대응(하루 1) + 선택 대응 · 관찰 중 하루 1. 그 뒤: 필수 대응만.
 */
export function followDraw(st: GameState, ch: ChatState, R: Rules, perPerson: number, when: 'morning' | 'slot' | 'night', roll: () => number): ChatThread[] {
  const fs = st.followups;
  if (!fs || !R.followup) return [];
  const D = FR(R).dm;
  const out: ChatThread[] = [];
  const room = () => ch.count < ch.quota && ch.replyable < ch.maxReply;
  const send = (f: FollowUp) => {
    if (!room() || (ch.per[f.target!] ?? 0) >= perPerson) return false;
    out.push(makeDm(st, ch, f, when, roll, R));
    ch.count++; ch.replyable++;
    ch.per[f.target!] = (ch.per[f.target!] ?? 0) + 1;
    return true;
  };
  const prio = isPriority(st, R);
  if (fs.mustDay !== st.day && (prio || D.mustAfterPriority)) {
    for (const f of dmCands(st, ch, R, ['must'])) if (send(f)) { fs.mustDay = st.day; break; }
  }
  if (fs.optionDay !== st.day && D.optionPerDay > 0) {
    // 실패가 있으면 선택 대응, 없으면 성공 · 관찰(아침 뽑기엔 관찰을 쓰지 않음 — 그날 결과를 기다림)
    const tiers: FollowTier[] = when === 'morning' ? ['option'] : ['option', 'obs'];
    // 첫 주 이후에도 미해결 사건은 기존 일일 한도 안에서 전달한다.
    for (const f of dmCands(st,ch,R,tiers)){
      const moved=movedAt('FOLLOW/'+f.publicOutcomeTag);
      if(!prio&&!moved&&!f.reaction)continue;
      const last=ch.used['fu:'+f.publicOutcomeTag];
      if(!moved && last!==undefined && st.day-last<R.chat.templateRest)continue;
      if(send(f)){ fs.optionDay=st.day; break; }
    }
  }
  return out;
}

/** 옮긴 결과 톡을 오늘 꼭 보낸다(하루 하나 · 몫 · 한 사람 상한 · 우선순위는 건너뜀) */
export function followForce(st: GameState, R: Rules, ev: string): Sent {
  const ch = st.chat, tag = ev.slice(7), at = movedAt(ev)!;
  if (!ch || !R.followup) return false;
  if (ch.threads.some((t) => t.tpl.startsWith('fu:' + tag) && t.at >= at.day * 1440)) return 'sent';
  const f = st.followups?.list.find((f) => f.publicOutcomeTag === tag && !f.dm && !f.resolved && ch.used['source:' + f.sourceEventId] === undefined
    && !!f.target && f.day <= st.day && st.day <= f.expiry && st.members.some((m) => m.id === f.target) && ch.closed[f.target] === undefined);
  if (!f || !FOLLOW_TEXT.dm[f.publicOutcomeTag!] || !condOk(st, ev)) return false;
  if (ch.threads.some((t) => t.room === f.target && t.status === 'wait')) return 'wait';
  withRng(st, (rng) => makeDm(st, ch, f, st.phase === 'night' ? 'night' : 'slot', () => rng.next(), R));
  ch.count++; ch.replyable++;
  ch.per[f.target!] = (ch.per[f.target!] ?? 0) + 1;
  return 'sent';
}

function makeDm(st: GameState, ch: ChatState, f: FollowUp, when: string, roll: () => number, R: Rules): ChatThread {
  const D = FR(R).dm;
  const kind = f.publicOutcomeTag!;
  const T = FOLLOW_TEXT.dm[kind]!;
  const now = st.day * 1440 + st.minute;
  const at = when === 'night' ? Math.max(now, st.day * 1440 + 22 * 60) + Math.floor(roll() * 60) : now + D.arrive[0] + Math.floor(roll() * (D.arrive[1] - D.arrive[0] + 1));
  const id = `fu:${f.sourceEventId}:dm`;
  const fit = FR(R).fit[kind]?.[f.causes[0] ?? 'luck'] ?? '';
  const v = { ...vars(st, f), ...(f.reaction?{_policyTask:f.task}:{}), _fu: f.sourceEventId, _eff: JSON.stringify(replyEffects(kind, fit, R)) };
  const open = T.byTask?.[f.task]?.open ?? T.open;
  let own=campaign(st)&&!T.byTask?.[f.task]?resultWords(f.target!,kind,f.task):undefined;
  if(own&&st.firstWeek08?.free&&st.day<56&&f.task!=='train_variety'){
    const key='practice:'+f.target+kind;
    const n=ch.used[key]??0;
    const alt=repeatPractice[f.target!]?.[kind];
    if(alt){if(n%2)own=alt;ch.used[key]=n+1;}
  }
  const texts = own?own.split('|'):voice(st, f.target, open, v, id, R);
  // 연습 실패 톡(「오늘 연습 때」·「애들은 다 갔어요」)은 아침에 뽑혀도 연습이 끝난 저녁에
  const sentAt = kind === 'practice_fail' ? notBefore(st.day, at, 20 * 60 + 10) : at;
  const lines = texts.map((text, i) => ({ at: sentAt + i, from: f.target!, text }));
  const other = f.members.find((x) => x !== f.target);
  const t: ChatThread = {
    id, kind: 'member', room: f.target!, tpl: `fu:${kind}`, members: [f.target!], at: sentAt, lines, turn: 0, status: 'wait', read: false, chosen: [],
    vars: { ...v, ...(other ? { _other: other } : {}), ...(T.byTask?.[f.task] ? { _task: f.task } : {}) },
  };
  ch.threads.push(t);
  ch.used[t.tpl] = st.day;
  if(own)t.vars.ownVoice='1';
  t.vars.source=f.sourceEventId;
  f.dm = id;
  return t;
}

/** 답 효과(rules followup.replies × 원인에 맞으면 fit, 아니면 miss). 톡을 만들 때 계산해 대화 vars._eff에 넣어 둠(alumni 톡과 같은 모양). */
function replyEffects(kind: string, fit: string, R: Rules): Record<string, Record<string, number | string>> {
  const S = FR(R).fitScale;
  const out: Record<string, Record<string, number | string>> = {};
  for (const [rid, effs] of Object.entries(FR(R).replies[kind] ?? {})) {
    const scale = rid === fit ? S.fit : S.miss;
    out[rid] = Object.fromEntries(Object.entries(effs).map(([k, val]) => [k, typeof val === 'number' ? Math.round(val * scale * 100) / 100 : val]));
  }
  return out;
}

/** chat.ts tplOf: tpl이 'fu:'로 시작하는 대화의 틀(글은 data/followups.json, 효과는 vars._eff). */
export function followTpl(t: ChatThread): Tpl | undefined {
  const kind = t.tpl.slice(3);
  const T = FOLLOW_TEXT.dm[kind];
  if (!T) return undefined;
  let eff: Record<string, Record<string, number | string>> = {};
  try { eff = JSON.parse(t.vars['_eff'] ?? '{}'); } catch { /* 효과 없음 */ }
  return {
    id: t.tpl, trig: 'slot', topic: 'followup', open: T.open,
    turns: [{
      replies: Object.entries(T.replies).map(([rid, x]) => ({ id: rid, label: x.label, say: answerWords(t,kind,rid)??x.say, eff: eff[rid] ?? {}, tone: rid === 'line' ? 'line' as const : 'warm' as const })),
    }],
  };
}

// ── 다음 아침 대응 카드(hand.ts ensureHand가 부름) ───────────
export interface FollowCardSpec { follow: string; kind: HandCard['kind']; task: string; approach: string; members: string[]; reason: string; days: number }

/** 고른 답(톡이 없거나 답하지 않았으면 'none'). */
function replyOf(st: GameState, f: FollowUp): string {
  if (f.reply) return f.reply;
  const t = f.dm ? st.chat?.threads.find((x) => x.id === f.dm) : undefined;
  return t?.chosen[0] ?? 'none';
}

/**
 * 오늘 아침 들어올 대응 카드(하루 card.perDay장까지). 어제까지의 must · option 기록 중 카드가 아직 정해지지 않은 것.
 * 답을 굳히고(f.reply), 카드가 없으면 '-'. hand.ts가 카드를 만들고 markCard로 uid를 적음.
 */
export function followCards(st: GameState, R: Rules, hand: HandCard[]): FollowCardSpec[] {
  const fs = st.followups;
  if (!fs || !R.followup) return [];
  const C = FR(R);
  const out: FollowCardSpec[] = [];
  for (const f of fs.list) {
    if (f.card !== null || f.day >= st.day) continue;
    const kind = f.publicOutcomeTag ?? '';
    // 톡이 아직 기다리는 중이면(정식 LINK 전 등) 기다림 — 다만 필수 대응은 다음 아침 바로, 시한이 지나면 답 없음으로
    const t = f.dm ? st.chat?.threads.find((x) => x.id === f.dm) : undefined;
    const waiting = f.tier === 'option' && (!f.dm || t?.status === 'wait') && st.day <= f.expiry;
    if (waiting) continue;
    f.reply = replyOf(st, f);
    const spec = C.cards[kind]?.[f.reply];
    if (!spec || out.length >= C.card.perDay || (f.tier === 'option' && st.day > f.expiry + 1)) { f.card = '-'; continue; }
    const task = spec.task === 'same' ? f.task : spec.task;
    const approach = spec.approach === 'same' ? f.approach : spec.approach;
    const def = taskDef(task);
    const members = spec.who === 'none' ? [] : spec.who === 'pair' ? f.members.slice(0, 2) : f.target ? [f.target] : [];
    if (!def || def.arity !== members.length || members.some((id) => !st.members.some((m) => m.id === id))) { f.card = '-'; continue; }
    // 합동 연습 마찰: 그 쌍 갈등이 이미 풀렸거나 같은 쌍 중재 카드가 손패에 있으면 중복으로 안 줌
    if (spec.who === 'pair') {
      const [a, b] = members as [string, string];
      const open = st.memories.some((m) => m.status === 'unresolved' && m.tag === '숙소_마찰' && [a, b].includes(m.owner) && m.targets.some((x) => [a, b].includes(x)));
      const dup = hand.some((c) => c.task === task && c.members.length === 2 && c.members.includes(a) && c.members.includes(b));
      if (!open || dup) { f.card = '-'; continue; }
    }
    const reason = fill(st, FOLLOW_TEXT.cards[kind]?.[f.reply]?.reason ?? '', vars(st, f));
    out.push({ follow: f.sourceEventId, kind: f.tier === 'must' ? 'urgent' : 'grow', task, approach, members, reason, days: f.tier === 'must' ? C.card.mustDays : C.card.optionDays });
  }
  return out;
}

export function markCard(st: GameState, follow: string, uid: string): void {
  const f = followOf(st, follow);
  if (f && f.card === null) f.card = uid;
}

// ── 화면이 읽는 것 ────────────────────────────────────
export interface FollowPending { id: string; tier: FollowTier; what: 'dm' | 'card'; label: string; room: string | null }

/** 하루를 마치기 전에 보여 줄 미처리(강제 아님): 답 안 한 후속 톡 · 오늘 안 쓴 대응 카드. 필수 대응 먼저. */
export function followPending(st: GameState): FollowPending[] {
  const fs = st.followups;
  if (!fs) return [];
  const L = FOLLOW_TEXT.labels;
  const out: FollowPending[] = [];
  for (const f of fs.list) {
    if (f.tier !== 'must' && f.tier !== 'option') continue;
    const t = f.dm ? st.chat?.threads.find((x) => x.id === f.dm) : undefined;
    if (t && !queued(st,'link:'+t.id)&&t.status === 'wait' && t.at <= st.day * 1440 + st.minute + (st.phase === 'night' ? 1440 : 0)) {
      out.push({ id: f.sourceEventId, tier: f.tier, what: 'dm', room: t.room, label: `${f.tier === 'must' ? L.must : L.option} · ${fill(st, L.pendingDm!, vars(st, f))}` });
    }
    const c = f.card && f.card !== '-' ? st.hand?.cards.find((x) => x.uid === f.card) : undefined;
    if (c && c.expires <= st.day) out.push({ id: f.sourceEventId, tier: f.tier, what: 'card', room: null, label: `${f.tier === 'must' ? L.must : L.option} · ${fill(st, L.pendingCard!, { 업무: taskDef(c.task)?.name ?? c.task })}` });
  }
  return out.sort((a, b) => (a.tier === 'must' ? 0 : 1) - (b.tier === 'must' ? 0 : 1));
}

/** 기록에 붙은 보이는 변화(ResultCard)와 공개 신호(FeedSignal)를 찾아 읽음 — 따로 저장하지 않음. */
export function followView(st: GameState, id: string) {
  const f = followOf(st, id);
  if (!f) return null;
  const card = st.results.find((c) => c.id === id) ?? null;
  const ms = f.members.join('+');
  const signals = (st.feed?.signals ?? []).filter((s) => s.day === f.day && s.members.join('+') === ms && s.minute >= f.minute - 1 && s.minute <= f.minute + 1);
  return { follow: f, changes: card?.changes ?? [], signals };
}


// ── 개발자 도구 ──────────────────────────────────────
/** 첫 멤버의 팬 소통 방송을 대실패로 판정해 기록하고 후속 톡을 바로 보냄(개발용 · 화면 검사용). 정식 LINK가 닫혀 있으면 기록 · 사내 기록만. */
export function devFollow(st: GameState, R: Rules): FollowUp | null {
  const m = st.members[0];
  if (!m) return null;
  const fs = ensureFollow(st);
  const uid = `dev${fs.list.length}`;
  const rigged = { next: () => 0.999, int: (_a: number, b: number) => b, state: st.rng } as unknown as Rng;
  const r = resolveTask(st, { uid, task: 'pr_fan', approach: 'live', members: [m.id] }, st.minute, rigged, R);
  applyEvent(st, r.event, R);
  const f = recordTask(st, r, R);
  if (f && chatOpen(st, R)) {
    fs.mustDay = -1;
    drawChat(st, 'morning', R); // 그날 몫부터 정함
    const ch = st.chat!; // 개발용: 몫이 차 있어도 한 통은 들어오게
    ch.quota = Math.max(ch.quota, ch.count + 1);
    ch.maxReply = Math.max(ch.maxReply, ch.replyable + 1);
    ch.per[m.id] = 0;
    drawChat(st, 'slot', R, {}, `dev:${uid}`);
    const t = ch.threads.find((x) => x.id === f.dm);
    if (t) { const now = st.day * 1440 + st.minute; t.lines.forEach((l, i) => { l.at = now + i; }); t.at = now; } // 개발용: 바로 도착
  }
  return f;
}

const repeatPractice:Record<string,Record<string,string>>={
  T01:{practice_good:'매니저님 아까 마지막에 한 거요|그 전에 거랑 둘 다 남겨 주시면 안 돼요?',practice_fail:'혹시 오늘 찍은 거 있으세요?|제가 생각하는 데서 틀린 게 맞나 좀 보려고요'},
  T02:{practice_good:'저 아까 거울 안 보고 했어요|끝나고 나서야 알았어요 저도',practice_fail:'저 잠깐만 더 있다 갈게요|아뇨 애들은 다 갔어요'},
  T03:{practice_good:'저 오늘 잘했죠|아까 여쭤보려다 사람 많아 가지고',practice_fail:'저 오늘 이제 그만해야 될 거 같아요|이 말 한 게 벌써 세 번째긴 한데'},
  T20:{practice_good:'저 오늘 한 거 엄마한테 보여 줘도 돼요??|제 부분만 잘라서요',practice_fail:'매니저님 저 아까 웃은 거요|형들한테는 얘기했는데|저 그거 웃겨서 그런 거 아니에요'},
};

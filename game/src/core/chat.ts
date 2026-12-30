import {sleeping} from './schedule';
import {policyFor,policyName} from './recovery';
import { archiveContact } from './link-bond';
import {pulseCasual} from './link-casual';
import { dailyChoices, dailyKey, dailyText, dailyReplies, settleDaily, beginDaily, finishDaily } from './link-daily';
import {queued,syncContacts} from './contact-queue';
import {advance,branches,freeLink,memoryTick} from './link-memory';
import { isUrgentLink, replyUrgent, syncUrgentLink, urgentHeld, urgentOptions } from './urgent-link';
import {contactNames} from './contact-flow';
import {taskDef} from './tasks';
import {arcSource,campaign,contact,firstWordsFor,introNote,introGroup,resumeScenes,offerPersonal,offerScene,sceneTpl,settleScene} from './link-scenes';
import {lunchDay} from './weekly-prologue';
import {startLunch} from './day6';
import {contactScene,firstContact} from './tutorial-b';
import {closeEvent,eventReplies,replyEvent} from './event-run';
import {RULES} from './config';
import {bare,has,movedAt,note,open,threadKey,when as due} from './story-mark';
import { condOk, type Sent } from './moved-due';
import { movedToday, sendMoved } from './moved-send';
// LINK 채팅 — 선연락 엔진(DEC-084 · 086 · 088, 08-spec/systems/con-05-chat.md). 화면 · 브라우저 API를 쓰지 않는다.
// 아침 · 칸 끝 · 밤 세 번 '연락 뽑기': 후보를 모아(상태 띠 · 칸 결과 · 기억 태그 · 멤버 사이 · 생활 조각 · 단톡 잡담 · 바깥 인물)
// 멤버 선연락 성향 × 계기 무게 × 시간대로 점수를 매기고 그날 몫(4~6)만 시각 도장을 찍어 넣는다. 사건 · 잡연락 · 매니저 먼저 톡은 몫과 따로.
// 답은 줄기마다 2~3개 + 늘 '선 긋기' 하나. 효과는 작게(라포 · 가드 · 의욕 · 멘탈 + 기억 태그), 숫자는 글에 안 나옴.
// 읽씹은 멤버마다 기대 답 속도로 갈리고(벌 없음) · 반복되면 답_없음 · 무시 · 상처가 쌓이면 미리 신호(짧은 답 → 상태 메시지 비움) 뒤 사적 LINK를 닫음.
// 값은 config/rules.json chat(가안), 글은 data/chat.json(가안).
import chatJson from '../../data/chat.json';
import type { ChatRules, Rules } from './config';
import type { ChatArc, ChatCall, ChatLine, ChatProfile, ChatState, ChatThread, ThreadKind } from './chat-model';
import { profileVars } from './bonds';
import { buildEvent, type Effects } from './effects';
import { applyEvent } from './events';
import { hasBlocking } from './incidents';
import { CORE_SKILLS, type GameState, type Member, type SpeechId } from './model';
import { featureOpen } from './opening';
import { band3, relScore, stage } from './relations';
import { Rng, hashStr } from './rng';
import {phoneScript,callPartner,callNext,phoneReady} from './phone-script';
import {callCards,cardReply} from './call-cards';
import { render } from '../text/josa';
import { alumniTpl } from './alumni-chat';
import { followDraw, followTpl } from './followup';
import { afterLinkReply, tutTpl, LEGACY_LINK, TUT } from './fixed4';
import { redialOptions, redialPick, isTutCall, isTutLink, tutCallAnswer, tutCallClose, tutCallDef, tutCallEnd, tutFirst } from './tutscene';
import { sjTpl } from './seungjae';
import { rtTpl } from './realtime-dm';
import { mwAfterReply, mwTpl } from './member-work';
import { habitAt, habitDraw, habitLines, habitRate, maActive, maAfterReply, maProfile, maTick, maTpl, memberPool, noteStage, statusAskReady, statusAskReply } from './link-status';
import { drawFirstCall, lkAnswer, lkCallDef, lkReward, lkCallOptions, lkChoose, lkDraw, lkMissed, lkNoteFirst, lkReply, lkSync, lkTpl } from './link-events';
import { isFirstTeam, groupBanmalOk, groupAgreement, normalizeManagerAddress } from '../text/link-voice';
import { voiceCard } from '../text/voice';
import { payTalk, rewardOf, type ChoiceCtx, type RewardMeta, type TalkOverride, type TalkResult } from './talk';
import { phaseFits } from './story-phase';
import { eveNight } from './evening';
import { practiceNight } from './member-practice';
import { pairNight } from './pair-practice';
import { isOutsider, outsideName } from './outside';

// ── 데이터 타입 ─────────────────────────────────────
export type Style = 'f' | 'd' | 'e' | 'p'; // 격식 · 직설 · 표현 · 유희 변형(화법 축, 이름은 화면에 안 나옴)
export type Variants = string | Partial<Record<Style, string>>;
export type Band = 'low' | 'mid' | 'high';
export interface Cond {
  stamina?: Band; mental?: Band; motivation?: Band; talk?: Band; swing?: Band; guard?: Band;
  rapport?: 'high' | 'low'; chemi?: 'high' | 'low';
  stage?: number; // 관계 단계 이상
  mem?: string; // 이 기억 태그(매니저 대상, 활성 · 미해결)가 있을 때
  pair?: 'combi' | 'crack'; // 이 멤버와 높은 쌍이 있을 때(상대 = {상대})
  slot?: 'great' | 'bad'; // 오늘 이 멤버 칸 결과
  period?: 'pre' | 'post';
  other?: boolean; // 다른 회사로 간 연습생이 있을 때({친구})
  minDay?: number;
  ceo?: string[]; // 숨은 대표 성향(글에 이름 안 나옴)
  pick?: 'any' | 'lowCore' | 'highCore' | 'tired'; // 바깥 인물: 누구 얘기를 할지
  money?: boolean; // 돈 걱정(정산 손해 또는 잔고 바닥)
}
export interface Reply { id?: string; label: string; say?: Variants; eff?: Record<string, number | string>; tone?: 'line' | 'hurt' | 'warm'; arc?: number; skill?: string; rel?: { c?: number; r?: number; g?: number }; try?: string; free?: boolean; noExp?: boolean }
export interface Turn { replies: Reply[] }
export interface Tpl {
  id: string; trig: 'state' | 'slot' | 'memory' | 'pair' | 'life' | 'outsider'; topic: string;
  role?: string; when?: Cond; time?: 'day' | 'night' | 'any'; w?: number;
  fmt?: 'text' | 'photo' | 'voice' | 'deleted'; meta?: string; open: Variants; turns?: Turn[];
  heard?: { about: 'self' | 'other' | 'friend' | 'pick'; text: string };
  status?: string; // 사연 화: 프로필 한 줄
}
export interface GroupTpl {
  id: string; cast: number; when?: Cond; time?: 'day' | 'night' | 'any'; w?: number;
  /** 시기 꼬리표(p1 · p2 · p3 · any, story-phase.ts). 없으면 언제나 */
  phase?: string;
  // 배역, 반말, 존대, 청자 배역(*는 참여 멤버 전체)
  lines: [string, string, string, string][];
  join: { label: string; good: { lines: [string, string][]; eff?: Record<string, number> }; bad: { lines: [string, string][]; eff?: Record<string, number> } };
  heard?: { text: string };
}
export function groupSpeech(st:GameState, row:GroupTpl['lines'][number], cast:string[], R:Rules) {
  const [role, casual, polite, to] = row;
  const member = (key:string) => cast['ABCD'.indexOf(key)] ?? cast[0]!;
  const from = member(role);
  const recipients = to === '*' ? cast : [member(to)];
  const seen = groupAgreement(st);
  return recipients.some(id => id !== from && !groupBanmalOk(from,id,st.day,'morning',R,seen))
    ? polite : casual;
}
export interface ArcDef {
  id: string; pair?: boolean; start: Cond; parts: Tpl[];
  end: { good: { say: Variants; eff?: Record<string, number | string> }; bad: { say: Variants; eff?: Record<string, number | string> } };
}
export interface CallDef { id: string; when?: Cond; urgent?: boolean; face: string; lines: Variants[]; choices: Reply[]; missed: Variants }
export interface JunkDef { id: string; kind: string; from: string; text: string; heard?: string }
export interface FirstKind { id: string; label: string; text: string; eff: Record<string, number> }
interface ChatData {
  status: string;
  rooms: Record<string, string>;
  lineDefault: Reply[];
  sulk: Variants;
  templates: Tpl[];
  outsiders: Tpl[];
  group: GroupTpl[];
  arcs: ArcDef[];
  calls: CallDef[];
  junk: JunkDef[];
  first: { kinds: FirstKind[]; replies: Record<string, Record<'good' | 'flat' | 'cool', Variants>>; mgrCall: string };
  missedFollow: Record<Expect, Variants>;
  profiles: { pools: Record<string, string[]>; photoDefs: Record<string, PhotoDef | string>; relStages: { list: RelStageDef[] }; ui: Record<string, string | Record<string, string>> };
  notes: Record<string, string>;
}
export const CHAT = chatJson as unknown as ChatData;
/** 프로필 사진 한 장의 정의(id는 영문 · 그림 파일 이름). label = 장면 이름(화면 글) */
export interface PhotoDef { pool: string; label: string; sample?: string; samplePos?: string }
export interface RelStageDef { id: string; icon: string; name: string; saved: string }
/** 프로필 사진 id 목록(풀별, 파일에 적힌 순서 = 뽑기 순서). `_`로 시작하는 키는 설명 */
export function photoPool(pool: string): string[] {
  return Object.entries(CHAT.profiles.photoDefs).filter(([k, d]) => !k.startsWith('_') && typeof d !== 'string' && d.pool === pool).map(([k]) => k);
}
/** 프로필 사진 id → 장면 이름(모르는 id · 빈 값이면 ''). */
export function photoLabel(id: string): string {
  const d = CHAT.profiles.photoDefs[id];
  return d && typeof d !== 'string' ? d.label : '';
}
/** 사진 id 전체(그림 파일 지시서 · 시험용) */
/** 그림이 오기 전 예시 픽셀 그림(public 기준 경로 · 자르는 위치). 없으면 null */
export function photoSample(id: string): { src: string; pos: string } | null {
  const d = CHAT.profiles.photoDefs[id];
  return d && typeof d !== 'string' && d.sample ? { src: d.sample, pos: d.samplePos ?? '50% 50%' } : null;
}
export const photoIds = (): string[] => Object.keys(CHAT.profiles.photoDefs).filter((k) => !k.startsWith('_'));
export type Expect = 'late_ok' | 'half' | 'read_ok';
/** 사연 화 사이 「이 화가 끝날 때까지 기다림」 표시(저장해도 그대로인 큰 수) */
export const ARC_WAIT = Number.MAX_SAFE_INTEGER;
const STYLES: Style[] = ['f', 'd', 'e', 'p'];
const SPEECH_STYLE: Record<SpeechId, Style> = { formal: 'f', direct: 'd', express: 'e', play: 'p' };

// ── 작은 도구 ───────────────────────────────────────
const C = (R: Rules): ChatRules => R.chat;
export const absNow = (st: GameState) => st.day * 1440 + st.minute;
const dayOf = (at: number) => Math.floor(at / 1440);
const member = (st: GameState, id: string) => st.members.find((m) => m.id === id);
export function relativeName(st:GameState,from:string,to:string){
  const order=['T02','T01','T03','T20'];
  const name=nameOf(st,to);
  if(!order.includes(from)||!order.includes(to))return name;
  return name.slice(1)+(order.indexOf(to)<order.indexOf(from)?' 형':'');
}
const nameOf = (st: GameState, id: string) => member(st, id)?.name ?? '';
const pickW = <T>(rng: Rng, xs: T[], w: (x: T) => number): T | undefined => {
  const ws = xs.map(w);
  const tot = ws.reduce((a, b) => a + b, 0);
  if (tot <= 0) return undefined;
  let r = rng.next() * tot;
  for (let i = 0; i < xs.length; i++) { r -= ws[i]!; if (r <= 0) return xs[i]; }
  return xs[xs.length - 1];
};
const coreAvg = (m: Member) => CORE_SKILLS.reduce((a, k) => a + m.skills[k], 0) / CORE_SKILLS.length;

export function withRng<T>(st: GameState, f: (rng: Rng) => T): T {
  // Changing the number of LINK messages must not reroll the next activity.
  const ch=campaign(st)?st.chat:undefined;
  const rng = new Rng(ch?.sceneRng??st.rng);
  const out = f(rng);
  if(ch)ch.sceneRng=rng.state;
  else st.rng = rng.state;
  return out;
}

export function freshChat(st: GameState): ChatState {
  return {
    day: -1, quota: 0, count: 0, replyable: 0, maxReply: 0, per: {}, draws: [], junkPlan: [], firstLeft: 0, callDay: -1,
    threads: [], used: {}, topics: {}, firstLog: {}, ignored: {}, sulk: {}, strain: {}, warn: {}, closed: {},
    arc: null, arcsDone: [], arcRest: 0, call: null, profiles: {}, heard: [], seq: 0,
  };
}
export function ensureChat(st: GameState): ChatState {
  if (!st.chat) st.chat = freshChat(st);
  return st.chat;
}

/** 채팅이 열렸나: 창업 첫 주는 '연락'이 열리는 날부터(DEC-077 · 086). 공백기도 열림(PR #237). */
export function chatOpen(st: GameState, R: Rules): boolean {
  return st.members.length > 0 && featureOpen(st, 'incident', R);
}
/** LINK 탭 · 방이 열렸나. 새 저장(DEC-114)은 연락 뽑기(chatOpen)보다 먼저 — 첫 이틀에 안준희 첫 연락만 들어옴. 옛 저장은 chatOpen과 같음. */
export function invitedGroup(st: GameState) {
  return !!st.chat?.threads.some(t=>t.id==='intro:d1.group');
}
export function linkOpen(st: GameState, R: Rules): boolean {
  return st.members.length > 0 && (featureOpen(st, 'link', R)
    || invitedGroup(st) || contactScene(st));
}
export function callOpen(st: GameState, R: Rules): boolean {
  if (!chatOpen(st, R) || !featureOpen(st, 'social', R)) return false;
  if (st.opening && st.opening.stage !== 'done' && !st.opening.skipTips) return st.day >= C(R).call.fromDay;
  return true;
}

// ── 숨은 값 → 조건 · 성향(글에 안 나옴) ─────────────
const bandOf = (v: number, R: Rules): Band => ({ 낮음: 'low', 보통: 'mid', 높음: 'high' } as const)[band3(v, R.bandEdges)];
export const guardBand = (v: number, R: Rules): Band => ({ 낮음: 'low', 보통: 'mid', 높음: 'high' } as const)[band3(v, R.guardCrackBands)];

/** 선연락 성향: 말수 · 케미 · 의욕 · 라포가 높을수록, 가드가 높을수록 드물게(voice-card §2). */
export function propensity(st: GameState, m: Member, R: Rules): number {
  const P = C(R).propensity;
  const rel = st.rel.mgr[m.id];
  if (!rel) return 0;
  const n = (v: number) => (v - 50) / 50;
  const s = 1 + P.talk * n(m.temper.talk) + P.chemi * n(rel.chemi) + P.motivation * n(m.state.motivation) + P.rapport * n(rel.rapport) + P.guard * n(rel.guard);
  return Math.max(P.min, s);
}

/** 기대 답 속도(§5): 늦어도 괜찮음 · 반나절 지나면 서운함 · 읽음만 확인하면 괜찮음. */
export function expectOf(st: GameState, m: Member, R: Rules): Expect {
  const rel = st.rel.mgr[m.id];
  const guard = guardBand(rel?.guard ?? 50, R);
  const swing = bandOf(m.temper.swing, R);
  const rapHigh = rel?.high?.rapport ?? false;
  if (guard === 'high' || (swing === 'low' && !rapHigh)) return 'late_ok';
  if (swing === 'high' || (rapHigh && swing === 'mid' && (rel?.high?.chemi ?? false))) return 'half';
  return 'read_ok';
}

/** 그 멤버의 말 변형(화법 축 중 가장 센 쪽, 공식 말높이면 격식). */
export function styleOf(st: GameState, m: Member, R: Rules): Style {
  const card = voiceCard(st, m, { channel: 'dm', serious: false, private: true }, R);
  if (card.register === '합쇼') return 'f';
  const best = (Object.keys(m.speech) as SpeechId[]).filter((k) => k !== 'formal').reduce((a, k) => (m.speech[k] > m.speech[a] ? k : a), 'direct' as SpeechId);
  return SPEECH_STYLE[best];
}

/** 관계대로 바뀌는 타자 속도(화면 '입력 중…' 연출 시간, ms). 가까워질수록 짧아지고 멀어지면(경고) 길어짐. */
export function typingMs(st: GameState, id: string, R: Rules): number {
  const T = C(R).typing;
  const rel = st.rel.mgr[id];
  if (!rel) return T.baseMs;
  const lv = st.chat?.warn[id]?.lv ?? 0;
  return Math.max(T.minMs, T.baseMs + T.perStage * stage(rel, R) + T.perWarn * lv);
}

function variant(v: Variants, style: Style, seed: string): string {
  if (typeof v === 'string') return v;
  const order: Style[] = [style, ...STYLES.filter((s) => s !== style)];
  const own = v[style];
  if (own) return own;
  const keys = order.filter((s) => v[s]);
  return v[keys[hashStr(seed) % keys.length]!] ?? '';
}

/** 글 채우기 + 말투(짧게 · 웃음). 칸이 비면 중립으로 칸만 뺌. 여러 말풍선은 '|'로 나눔. */
export function voice(st: GameState, who: string | null, v: Variants, vars: Record<string, string>, seed: string, R: Rules): string[] {
  const m = who ? member(st, who) : undefined;
  const style = m ? styleOf(st, m, R) : 'd';
  // 첫 팀 전용 말투가 빠진 경우에도 격식체를 무작위로 섞지 않는다.
  const fallback = m && isFirstTeam(m.id, R) && typeof v !== 'string' && !v[style]
    ? v.d ?? v.e ?? v.p : undefined;
  const raw = normalizeManagerAddress(fallback ?? variant(v, style, seed));
  const all = { 그룹: st.group.name, 회사: st.company.name, ...vars };
  const text = render(raw, all) ?? raw.replace(/\{[^}]*\}/g, '');
  let parts = text.split('|').map((x) => x.trim()).filter(Boolean);
  if (m) {
    const card = voiceCard(st, m, { channel: 'dm', serious: false, private: true }, R);
    const lv = st.chat?.warn[m.id]?.lv ?? 0;
    if ((card.short || lv >= 1) && parts.length > 1) {
      // 말수 낮음 · 단절 신호 → 한 줄. 첫 팀은 용건(묻는 말)이 뒤에 있으면 그 줄을 남김(V5.1: 요청 · 약속 보존)
      const ask = isFirstTeam(m.id, R) && !parts[0]!.includes('?') ? parts.find((x) => x.includes('?')) : undefined;
      parts = ask ? [ask] : parts.slice(0, 1);
    }
    if (lv >= 1) parts = parts.map((p) => p.replace(/\s*(ㅎㅎ|ㅋㅋ|!+)$/, '').replace(/!/g, '.'));
  }
  return parts;
}

// ── 조건 ───────────────────────────────────────────
interface Ctx { slotGrade?: Record<string, 'great' | 'bad'> }
function pairPartner(st: GameState, id: string, axis: 'combi' | 'crack', R: Rules): string | null {
  let best: string | null = null, bv = -1;
  for (const p of Object.values(st.rel.pairs)) {
    if (p.a !== id && p.b !== id) continue;
    const v = p[axis];
    const ok = axis === 'combi' ? (p.high?.combi ?? false) : band3(v, R.guardCrackBands) !== '낮음';
    if (ok && v > bv) { bv = v; best = p.a === id ? p.b : p.a; }
  }
  return best;
}
const isPost = (st: GameState) => typeof st.company.debutDay === 'number' && st.day >= st.company.debutDay;
const moneyWorry = (st: GameState, id: string) => (st.settle?.[id]?.pnl ?? 0) < 0 || st.company.balance < 0;

/** 멤버 조건. 맞으면 채울 칸(상대 · 친구), 아니면 null. */
function memberCond(st: GameState, m: Member, c: Cond | undefined, R: Rules, ctx: Ctx): Record<string, string> | null {
  const vars: Record<string, string> = { 이름: m.name, ...profileVars(st, m.id) }; // 취미 · 특기 · 고향 · 좋아함/싫어함 힌트(DEC-092)
  if (!c) return vars;
  const rel = st.rel.mgr[m.id];
  if (!rel) return null;
  for (const k of ['stamina', 'mental', 'motivation'] as const) if (c[k] && bandOf(m.state[k], R) !== c[k]) return null;
  if (c.talk && bandOf(m.temper.talk, R) !== c.talk) return null;
  if (c.swing && bandOf(m.temper.swing, R) !== c.swing) return null;
  if (c.guard && guardBand(rel.guard, R) !== c.guard) return null;
  if (c.rapport && (rel.high?.rapport ?? false) !== (c.rapport === 'high')) return null;
  if (c.chemi && (rel.high?.chemi ?? false) !== (c.chemi === 'high')) return null;
  if (c.stage !== undefined && stage(rel, R) < c.stage) return null;
  if (c.mem && !st.memories.some((x) => x.owner === m.id && x.tag === c.mem && (x.status === 'active' || x.status === 'unresolved'))) return null;
  if (c.slot && ctx.slotGrade?.[m.id] !== c.slot) return null;
  if (c.period && (c.period === 'post') !== isPost(st)) return null;
  if (c.minDay !== undefined && st.day < c.minDay) return null;
  if (c.money && !moneyWorry(st, m.id)) return null;
  if (c.pair) {
    const o = pairPartner(st, m.id, c.pair, R);
    if (!o) return null;
    vars['상대'] = relativeName(st,m.id,o);
    vars['_other'] = o;
  }
  if (c.other) {
    const list = st.otherCompany ?? [];
    if (!list.length) return null;
    const f = list[hashStr(m.id + st.day) % list.length]!;
    vars['친구'] = f.name;
  }
  return vars;
}

/** 바깥 인물 · 단톡 조건(그룹 단위). 누구 얘기인지(pick)를 골라 칸을 채움. */
function groupCond(st: GameState, c: Cond | undefined, R: Rules): Record<string, string> | null {
  const vars: Record<string, string> = {};
  if (!c) return vars;
  if (c.period && (c.period === 'post') !== isPost(st)) return null;
  if (c.minDay !== undefined && st.day < c.minDay) return null;
  if (c.ceo && !c.ceo.includes(st.company.ceoStyle || '실리')) return null;
  if (c.other) {
    const list = st.otherCompany ?? [];
    if (!list.length) return null;
    vars['친구'] = list[hashStr('o' + st.day) % list.length]!.name;
  }
  if (c.money && st.company.balance >= 0) return null;
  if (c.pick && st.members.length) {
    const ms = st.members;
    const who = c.pick === 'lowCore' ? ms.reduce((a, b) => (coreAvg(b) < coreAvg(a) ? b : a))
      : c.pick === 'highCore' ? ms.reduce((a, b) => (coreAvg(b) > coreAvg(a) ? b : a))
      : c.pick === 'tired' ? ms.reduce((a, b) => (b.state.stamina < a.state.stamina ? b : a))
      : ms[hashStr('p' + st.day) % ms.length]!;
    if (c.pick === 'tired' && bandOf(who.state.stamina, R) === 'high') return null;
    vars['이름'] = who.name;
    vars['_member'] = who.id;
  }
  if (c.pair) {
    const pairs = Object.values(st.rel.pairs).filter((p) => (c.pair === 'combi' ? p.high?.combi : band3(p.crack, R.guardCrackBands) !== '낮음'));
    if (!pairs.length) return null;
    const p = pairs[hashStr('g' + st.day) % pairs.length]!;
    vars['A'] = nameOf(st, p.a); vars['B'] = nameOf(st, p.b); vars['_a'] = p.a; vars['_b'] = p.b;
  }
  return vars;
}

const timeOk = (t: Tpl['time'], now: 'day' | 'night') => !t || t === 'any' || t === now;

// ── 하루 몫 · 뽑기 ─────────────────────────────────
function newDay(st: GameState, ch: ChatState, rng: Rng, R: Rules): void {
  // Scripted tutorial days keep their own sequence. After that reserve a single
  // daily seed, regardless of how many conversations actually qualify.
  if(campaign(st)&&st.day>=7){
    const daily=new Rng(st.rng);
    rng.state=daily.next()*0x100000000>>>0;
    st.rng=daily.state;
  }
  const X = C(R);
  // 지난날 남은 답: 읽씹 처리 · 울리던 통화는 부재중
  settleOverdue(st, R, true);
  closeVocal(st);
  if (ch.call && isTutCall(ch.call.script) && ['ring', 'later', 'live'].includes(ch.call.status) && dayOf(ch.call.at) < st.day) tutCallClose(st); // 첫 주 대본 전화는 날이 넘어가면 부재중 없이 마무리
  if (ch.call && !ch.call.waitingForLink && (ch.call.status === 'ring' || ch.call.status === 'later') && dayOf(ch.call.at) < st.day) missCall(st, R);
  if (ch.call?.status === 'live' && dayOf(ch.call.at) < st.day) { // 받고 끝맺지 않은 통화는 그냥 끊김
    const t = ch.threads.find((x) => x.id === ch.call!.thread);
    if (t) { t.turn = -1; t.status = 'done'; }
    ch.call.status = 'done';
  }
  for (const id of Object.keys(ch.strain)) ch.strain[id] = Math.max(0, ch.strain[id]! - X.bond.nightRelief);
  ch.day = st.day;
  if (ch.callbacks) ch.callbacks = ch.callbacks.filter((x) => redialOpen(st, x, R));
  resumeScenes(st,ch,absNow(st));
  for(const f of ch.phoneFollow??[]){
    if(f.day!==st.day||!member(st,f.room)||ch.closed[f.room]!==undefined)continue;
    const at=absNow(st);
    ch.threads.push({id:f.id+':next',kind:'member',tpl:'phone-follow',room:f.room,members:[f.room],at,
      lines:[...(f.manager?[{at,from:'manager',text:f.manager}]:[]),{at:at+1,from:f.room,text:f.text}],
      turn:-1,status:'read',read:false,chosen:[],vars:{}});
  }
  if(ch.phoneFollow)ch.phoneFollow=ch.phoneFollow.filter(f=>f.day>st.day);
  // PR #237: 공백기에는 멤버 선연락이 더 자주(하루 몫 + offseasonQuotaBonus)
  const bonus = st.mode === 'offseason' && st.company.debutDay != null ? X.offseasonQuotaBonus : 0;
  ch.quota = rng.int(X.quota[0], X.quota[1]) + bonus;
  ch.maxReply = rng.int(X.replyable[0], X.replyable[1]);
  if(freeLink(st))ch.maxReply=Math.min(2,ch.maxReply);
  ch.count = 0; ch.replyable = 0; ch.per = {}; ch.draws = []; ch.firstLeft = X.first.perDay;
  const nj = rng.int(X.junkPerDay[0], X.junkPerDay[1]);
  ch.junkPlan = Array.from({ length: nj }, () => st.day * 1440 + rng.int(9 * 60, 23 * 60));
  // 오래된 대화 정리(다시 읽기는 keepDays일까지)
  ch.threads = ch.threads.filter((t) => {
    if ((t.vars.story && st.day < 56) || dayOf(t.at) > st.day - X.keepDays || (linkLifeSection(t) === 'invite' && t.status === 'wait')) return true;
    archiveContact(ch, t);
    return false;
  });
  ch.heard = ch.heard.slice(-30);
  // 닫힌 LINK: 라포가 크게 오르면(큰 사건 · 직접 만남으로) 다시 열림
  for (const [id, d] of Object.entries(ch.closed)) {
    if ((st.rel.mgr[id]?.rapport ?? 0) >= X.bond.reopenRapport && d < st.day) {
      delete ch.closed[id];
      ch.strain[id] = X.bond.warn1 - 1;
      ch.warn[id] = { lv: 1, day: st.day };
    }
  }
}

interface Cand { kind: ThreadKind; tpl: Tpl | GroupTpl; who: string | null; room: string; vars: Record<string, string>; w: number; reply: boolean }

function gather(st: GameState, ch: ChatState, now: 'day' | 'night', when: 'morning' | 'slot' | 'night', R: Rules, ctx: Ctx): Cand[] {
  const X = C(R);
  const out: Cand[] = [];
  // Campaign conversations are delivered by the actual job / incident or the cast script.
  const rest = (id: string) => (ch.used[id] ?? -999) > st.day - X.templateRest;
  if (campaign(st)) return [];
  for (const m of st.members) {
    if (ch.closed[m.id] !== undefined || (ch.per[m.id] ?? 0) >= X.perPerson) continue;
    const pr = propensity(st, m, R);
    const recent = (ch.topics[m.id] ?? []).filter((x) => x.day >= st.day - 1);
    for (const t of CHAT.templates) {
      if (rest(t.id) || !timeOk(t.time, now)) continue;
      if (recent.some((x) => x.topic === t.topic)) continue; // 같은 주제 이틀 연속 없음
      const vars = memberCond(st, m, t.when, R, ctx);
      if (!vars) continue;
      out.push({ kind: 'member', tpl: t, who: m.id, room: m.id, vars, w: (t.w ?? 1) * pr * X.kindWeight.member * X.timeWeight[now][t.time ?? 'any'], reply: !!t.turns?.length });
    }
  }
  if (featureOpen(st, 'social', R) && st.members.length >= 2) {
    for (const g of CHAT.group) {
      if (rest(g.id) || !timeOk(g.time, now) || st.members.length < Math.min(g.cast, 2) || !phaseFits(g.phase, st, R)) continue;
      const vars = groupCond(st, g.when, R);
      if (!vars) continue;
      // 배역: 조건 쌍이 있으면 A · B, 나머지는 시드 순서로
      const ids = st.members.map((m) => m.id).filter((id) => id !== vars['_a'] && id !== vars['_b']);
      const cast = [vars['_a'], vars['_b']].filter(Boolean) as string[];
      for (const id of ids.sort((a, b) => hashStr(a + g.id + st.day) - hashStr(b + g.id + st.day))) if (cast.length < g.cast) cast.push(id);
      if (cast.length < 2) continue;
      ['A', 'B', 'C', 'D'].forEach((k, i) => { if (cast[i]) { vars[k] = nameOf(st, cast[i]!); vars[`_${k}`] = cast[i]!; } });
      vars['_cast'] = cast.join('+');
      out.push({ kind: 'group', tpl: g, who: null, room: 'group', vars, w: (g.w ?? 1) * X.kindWeight.group * X.timeWeight[now][g.time ?? 'any'], reply: false });
    }
  }
  for (const t of CHAT.outsiders) {
    if (rest(t.id) || !timeOk(t.time, now)) continue;
    const vars = groupCond(st, t.when, R);
    if (!vars) continue;
    let room = t.role ?? 'ceo';
    if (room === 'family' || room === 'friend') {
      const id = vars['_member'] ?? st.members[hashStr(t.id + st.day) % st.members.length]!.id;
      vars['이름'] = nameOf(st, id); vars['_member'] = id;
      room = `${room}:${id}`;
    }
    if ((ch.per[room] ?? 0) >= X.perPerson) continue;
    out.push({ kind: 'outsider', tpl: t, who: null, room, vars, w: (t.w ?? 1) * X.kindWeight.outsider * X.timeWeight[now][t.time ?? 'any'], reply: !!t.turns?.length });
  }
  // 무게 고르기: 사람 한 명(또는 단톡 · 바깥 무리)의 몫은 틀 수와 상관없이 정함 — 틀이 많은 무리가 몰리지 않게.
  // 멤버 몫 = 선연락 성향 × (1 + 0.5 × 지금 상태 · 칸 결과 · 기억 · 사이 계기 수), 단톡 · 바깥 = 무리 무게.
  const groups = new Map<string, Cand[]>();
  for (const c of out) { const k = c.kind === 'member' ? `m:${c.who}` : c.kind; groups.set(k, [...(groups.get(k) ?? []), c]); }
  for (const [k, list] of groups) {
    const sum = list.reduce((a, c) => a + c.w, 0);
    let total: number;
    if (k.startsWith('m:')) {
      const m = member(st, k.slice(2))!;
      const specific = list.filter((c) => (c.tpl as Tpl).trig !== 'life').length;
      total = propensity(st, m, R) * X.kindWeight.member * (1 + 0.5 * specific) * habitRate(m.id, R) * habitDraw(m.id, when, R); // 연락 습관(link-status §D): 멤버마다 횟수 · 시간대가 다름
    } else total = k === 'group' ? X.kindWeight.group : X.kindWeight.outsider;
    for (const c of list) c.w = sum > 0 ? (c.w / sum) * total : 0;
  }
  return out;
}

function stamp(st: GameState, rng: Rng, when: string): number {
  const base = st.day * 1440;
  if (when === 'night') return base + rng.int(Math.min(Math.max(st.minute, 22 * 60), 23 * 60 + 50), 23 * 60 + 50);
  if (when === 'morning') return absNow(st) + rng.int(0, 6 * 60);
  if (when === 'now') return absNow(st);
  return absNow(st) + rng.int(5, 90);
}

function lineFrom(st: GameState, t: Tpl, who: string | null, room: string, vars: Record<string, string>, at: number, seed: string, R: Rules): ChatLine[] {
  const from = who ?? room;
  const texts = voice(st, who, t.open, vars, seed, R);
  if (t.fmt === 'deleted') return [{ at, from, text: CHAT.notes.deleted!, kind: 'deleted' }];
  if (who && (!t.fmt || t.fmt === 'text')) return habitLines(st, who, texts, at, seed, R); // 멤버 연락 습관: 짧게 여러 개 · 한 번에 길게 · 사진 · 음성(link-status §D)
  if (t.fmt === 'photo') return [{ at, from, text: texts[0] ?? '', kind: 'photo', meta: t.meta }, ...texts.slice(1).map((x) => ({ at, from, text: x }))];
  if (t.fmt === 'voice') return [{ at, from, text: texts.join(' '), kind: 'voice', meta: t.meta }];
  return texts.map((x, i) => ({ at: at + i, from, text: x }));
}

function addHeard(st: GameState, ch: ChatState, from: string, about: string, text: string, vars: Record<string, string>) {
  const t = render(text, { 그룹: st.group.name, 회사: st.company.name, ...vars }) ?? text.replace(/\{[^}]*\}/g, '');
  if (!ch.heard.some((h) => h.text === t && h.day === st.day)) ch.heard.push({ day: st.day, from, about, text: t });
}

export const roomName = (st: GameState, room: string): string => {
  if (st.members.some((m) => m.id === room)) return nameOf(st, room);
  const [k, id] = room.split(':') as [string, string | undefined];
  if (k === 'alumni') return st.alumni?.people.find((p) => p.id === id)?.name ?? '떠난 멤버'; // DEC-098
  if(!id&&isOutsider(st,k))return outsideName(k)!;
  if(Object.hasOwn(contactNames,k))return contactNames[k]!;
  const n = k === 'oldgroup' ? '옛 연습생 단톡' : CHAT.rooms[k] ?? k;
  return id ? render(n, { 이름: nameOf(st, id) || '멤버' }) ?? n : n;
};

function makeThread(st: GameState, ch: ChatState, c: Cand, at: number, R: Rules, arc?: { id: string; part: number }): ChatThread {
  const id = `c${st.day}.${ch.seq++}:${c.tpl.id}:${c.room}`;
  const vars = Object.fromEntries(Object.entries(c.vars).filter(([k]) => !k.startsWith('_') || k === '_other' || k === '_member' || k === '_cast'));
  const t: ChatThread = {
    id, kind: arc ? 'arc' : c.kind, room: c.room, tpl: c.tpl.id, members: [], at, lines: [], turn: -1, status: 'read', read: false, chosen: [], vars, arc,
  };
  if (c.kind === 'group') {
    const g = c.tpl as GroupTpl;
    const cast = (c.vars['_cast'] ?? '').split('+').filter(Boolean);
    t.members = cast;
    const who = (k: string) => c.vars[`_${k}`] ?? cast[0]!;
    g.lines.forEach((row, i) => {
      const from = who(row[0]);
      const text = groupSpeech(st,row,cast,R);
      for (const x of voice(st, from, text, c.vars, `${id}|${i}`, R)) t.lines.push({ at: at + i * 2, from, text: x });
    });
    t.turn = 0; t.status = 'wait'; // 끼어들기 / 그냥 보기(답 안 해도 서운함 없음)
    if (g.heard) addHeard(st, ch, 'group', c.vars['A'] ?? '', g.heard.text, c.vars);
  } else {
    const tp = c.tpl as Tpl;
    t.members = c.who ? [c.who] : c.vars['_member'] ? [c.vars['_member']] : [];
    if (c.who && ch.sulk[c.who] && c.kind !== 'outsider') {
      for (const x of voice(st, c.who, CHAT.sulk, c.vars, id + 's', R)) t.lines.push({ at, from: c.who, text: x });
      delete ch.sulk[c.who];
    }
    t.lines.push(...lineFrom(st, tp, c.who, c.room, c.vars, at + t.lines.length, id, R));
    if (tp.turns?.length) { t.turn = 0; t.status = 'wait'; }
    if (tp.heard) {
      const about = tp.heard.about === 'other' ? c.vars['상대'] ?? '' : tp.heard.about === 'friend' ? c.vars['친구'] ?? '' : c.vars['이름'] ?? '';
      addHeard(st, ch, roomName(st, c.room), about, tp.heard.text, c.vars);
    }
    if (c.who && c.kind !== 'outsider') ch.topics[c.who] = [...(ch.topics[c.who] ?? []).filter((x) => x.day >= st.day - 1), { topic: tp.topic, day: st.day }];
  }
  ch.used[c.tpl.id] = st.day;
  ch.threads.push(t);
  return t;
}

/** 사연(3~5화): 하나만 열림. 조건이 맞으면 확률로 열고, 화 사이 2~4일. 다음 화는 아침 뽑기에 먼저 들어감. */
function arcStep(st: GameState, ch: ChatState, rng: Rng, R: Rules): ChatThread | null {
  const A = C(R).arc;
  if (!ch.arc) {
    if (st.day < A.firstDay || st.day < ch.arcRest || rng.next() >= A.startP) return null;
    const opts: { def: ArcDef; m: Member; vars: Record<string, string> }[] = [];
    for (const def of CHAT.arcs) {
      if (ch.arcsDone.includes(def.id) || !open(st, 'CHAT/arcs/' + def.id)) continue;
      for (const m of st.members) {
        if (ch.closed[m.id] !== undefined || maActive(st, m.id)) continue; // 멤버 상태 사연이 진행 중인 멤버에게는 공통 사연을 안 걸음(겹침 방지)
        if(campaign(st)&&!arcSource(st,m.id,def.id))continue;
        const vars = memberCond(st, m, def.start, R, {});
        if (vars && (!def.pair || (vars['_other'] && !maActive(st, vars['_other'])))) opts.push({ def, m, vars });
      }
    }
    const o = pickW(rng, opts, ({ m }) => propensity(st, m, R));
    if (!o) return null;
    ch.arc = { id: o.def.id, member: o.m.id, other: o.vars['_other'] ?? null, part: 0, next: st.day, score: 0, vars: Object.fromEntries(Object.entries(o.vars).filter(([k]) => !k.startsWith('_'))) };
  }
  const a = ch.arc;
  // 화가 끝나길 기다리는 중 = ARC_WAIT. 예전 저장은 Infinity가 JSON에서 null로 바뀌어 있으니 null도 기다림으로 읽음
  if ((a.next ?? ARC_WAIT) > st.day || ch.threads.some((t) => t.arc?.id === a.id && t.status === 'wait')) return null;
  const def = CHAT.arcs.find((d) => d.id === a.id);
  const m = member(st, a.member);
  if (!def || !m || ch.closed[m.id] !== undefined) { ch.arc = null; return null; }
  const part = def.parts[a.part]!;
  const vars = { ...a.vars, 이름: m.name, ...(a.other ? { 상대: relativeName(st,a.member,a.other) } : {}) };
  const t = makeThread(st, ch, { kind: 'member', tpl: part, who: m.id, room: m.id, vars, w: 1, reply: !!part.turns?.length }, stamp(st, rng, 'morning'), R, { id: a.id, part: a.part });
  a.next = ARC_WAIT; // 이 화가 끝나면 다음 날짜를 정함(Infinity는 저장하면 null이 되어 못 씀)
  ch.per[m.id] = (ch.per[m.id] ?? 0) + 1;
  ch.count++;
  if (t.status === 'wait') ch.replyable++;
  return t;
}

/** 아침 · 칸 끝 · 밤 뽑기 한 번. when: morning · slot · night. 이미 한 뽑기는 다시 안 함(새로고침 재추첨 없음). */
import {offerVocal,closeVocal} from './weekly-link';
import { isLifeThread, lifeOptions, linkLifeSection, placeLifeInvite, pulseLinkLife, rememberLifeSources, replyLife } from './link-life';
export function drawChat(st: GameState, when: 'morning' | 'slot' | 'night', R: Rules, ctx: Ctx = {}, key?: string): ChatThread[] {
  if (!chatOpen(st, R)) return [];
  const ch = ensureChat(st);
  return withRng(st, (rng) => {
    if (ch.day !== st.day) newDay(st, ch, rng, R);
    const k = key ?? when;
    if (ch.draws.includes(k)) return [];
    ch.draws.push(k);
    const X = C(R);
    const out: ChatThread[] = [];
    if (when === 'morning' && linkOpen(st,R)) offerVocal(st,ch,R);
    if (when === 'morning') { maTick(st, R); const a = arcStep(st, ch, rng, R); if (a) out.push(a); } // 멤버 상태 사연은 하루 한 번(link-status.ts)
    // 결과 후속 톡(P0-3, followup.ts): 몫 · 답할 것 · 한 사람 상한 안에서 먼저. 받은 멤버는 이번 뽑기에서 칸 결과 톡(trig slot)을 또 받지 않음
    const fu = followDraw(st, ch, R, X.perPerson, when, () => rng.next());
    out.push(...fu);
    if(when==='morning'&&featureOpen(st,'social',R)&&ch.count<ch.quota){
      const intro=introGroup(st,ch,absNow(st));
      if(intro){
        out.push(intro);ch.count++;ch.per.group=(ch.per.group??0)+1;
        const note=introNote(st,ch,intro,(who)=>habitAt(st,who,absNow(st)+2,intro.tpl,R));
        if(note){out.push(note);ch.count++;ch.per[note.room]=(ch.per[note.room]??0)+1;}
      }
    }
    if(when!=='morning'&&featureOpen(st,'social',R)&&!fu.length&&ch.count<ch.quota&&ch.replyable<ch.maxReply){
      const solo=offerPersonal(st,ch,absNow(st));
      const daily=solo?[solo]:ch.count+2<=ch.quota&&!ch.per.group?offerScene(st,ch,absNow(st)):[];
      for(const t of daily){
        out.push(t); ch.count++; ch.per[t.room]=(ch.per[t.room]??0)+1;
        if(t.status==='wait')ch.replyable++;
      }
    }
    const share = when === 'night' ? ch.quota - ch.count : Math.min(ch.quota - ch.count, (when === 'morning' ? X.drawShare.morning : X.drawShare.slot) - fu.length);
    const now = when === 'night' ? 'night' : 'day';
    let cands = gather(st, ch, now, when, R, ctx);
    if (fu.length) cands = cands.filter((c) => !(c.kind === 'member' && fu.some((t) => t.room === c.who) && (c.tpl as Tpl).trig === 'slot'));
    for (let n = 0; n < share && cands.length; n++) {
      const needReply = ch.replyable < ch.maxReply;
      const pool = cands.filter((c) => (needReply || !c.reply) && (!c.who || (ch.per[c.who] ?? 0) < X.perPerson)
        && (ch.per[c.room] ?? 0) < (c.room === 'group' ? X.groupPerDay : X.perPerson));
      // 답할 것이 몫(2~3)에 못 미치면 답할 것을 먼저
      const want = ch.replyable < Math.min(2, ch.maxReply) ? pool.filter((c) => c.reply) : pool;
      const c = pickW(rng, want.length ? want : pool, (x) => x.w);
      if (!c) break;
      const first = when === 'morning' && ch.count === 0; // 그날 첫 톡은 바로 도착(습관 시각을 안 따름)
      const base = stamp(st, rng, first ? 'now' : when);
      const t = makeThread(st, ch, c, c.who && !first ? habitAt(st, c.who, base, `${c.tpl.id}:${st.day}`, R) : base, R);
      out.push(t);
      ch.count++;
      if (t.status === 'wait' && t.kind !== 'group') ch.replyable++;
      ch.per[c.room] = (ch.per[c.room] ?? 0) + 1;
      cands = cands.filter((x) => x.tpl.id !== c.tpl.id && !(c.who && x.who === c.who && ((ch.per[c.who] ?? 0) >= X.perPerson || (x.tpl as Tpl).topic === (c.tpl as Tpl).topic)));
    }
    if (when === 'morning') for (const at of ch.junkPlan) {const j=junk(st,ch,rng,at);if(j)out.push(j);}
    if (when === 'night' || when === 'slot') { const c = maybeCall(st, ch, rng, R, when); if (c) out.push(...c); }
    paceCasualChat(st,out);
    refreshProfiles(st, R);
    return out;
  });
}

function junk(st: GameState, ch: ChatState, rng: Rng, at: number): ChatThread | undefined {
  const all = CHAT.junk.filter((j) => due(st, 'JUNK/' + j.id)); // 툴에서 날을 옮긴 것은 그때만
  const free = all.filter((j) => (ch.used[j.id] ?? -999) <= st.day - 7);
  const j = free[rng.int(0, Math.max(0, free.length - 1))] ?? all[0]!;
  if(freeLink(st)&&j.kind!=='invite'){
    if(ch.used.spamWeek===Math.floor(st.day/7))return;
    ch.used.spamWeek=Math.floor(st.day/7);
  }
  return junkThread(st, ch, rng, j, at);
}
function junkThread(st: GameState, ch: ChatState, rng: Rng, j: (typeof CHAT.junk)[number], at: number): ChatThread {
  ch.used[j.id] = st.day;
  const vars = { 그룹: st.group.name, 회사: st.company.name, 이름: st.members[rng.int(0, st.members.length - 1)]?.name ?? '' };
  const text = render(j.text, vars) ?? j.text;
  const t: ChatThread = { id: `c${st.day}.${ch.seq++}:${j.id}:junk`, kind: 'junk', room: 'junk', tpl: j.id, members: [], at, lines: [{ at, from: 'junk', text, meta: j.from }], turn: -1, status: 'read', read: false, chosen: [], vars: {} };
  if (j.heard) addHeard(st, ch, j.from, '', j.heard, vars);
  if (j.kind === 'invite') placeLifeInvite(st,t);
  else ch.threads.push(t);
  return t;
}

// ── 답하기 ─────────────────────────────────────────
/** 그 줄기에서 고를 답: 데이터 답 2~3개 + 선 긋기(없으면 기본 하나를 붙임). 단톡은 끼어들기 / 그냥 보기. */
export function threadOptions(st: GameState, t: ChatThread): { id: string; label: string; line: boolean }[] {
  return queued(st,'link:'+t.id)?[]:availableReplies(st,t);
}
export function availableReplies(st:GameState,t:ChatThread):{id:string;label:string;line:boolean}[]{
  if (t.status !== 'wait' || t.turn < 0) return [];
  if(t.vars.page){
    if(isUrgentLink(t)&&!urgentOptions(st,t).length)return [];
    return branches(t).map(([id,label])=>({id,label,line:false}));
  }
  if (isUrgentLink(t)) return urgentOptions(st, t);
  if(t.tpl.startsWith('scene:')&&Math.floor(t.at/1440)!==st.day)return [];
  if (t.vars.daily) return dailyReplies(t);
  if (isLifeThread(t)) return lifeOptions(st,t);
  if(t.tpl.startsWith('ev:'))return eventReplies(st,t);
  if (t.kind === 'group') {
    const g = CHAT.group.find((x) => x.id === t.tpl);
    return g ? [{ id: 'join', label: g.join.label, line: false }, { id: 'watch', label: CHAT.notes.watch!, line: true }] : [];
  }
  const turn = tplOf(t)?.turns?.[t.turn];
  if (!turn) return [];
  const list = turn.replies.map((r, i) => ({ id: r.id ?? `r${i}`, label: fill(st, r.label, t.vars), line: r.tone === 'line' }));
  if (!t.tpl.startsWith('scene:') && !list.some((x) => x.line) && !t.tpl.startsWith('lk:') && !t.tpl.startsWith('ma:') && !t.tpl.startsWith('rt:') && !t.tpl.startsWith('mw:') && !isTutLink(t.tpl)) { // LINK 관계 사건(link-events.ts)은 선 긋기 답을 따로 안 붙임
    const d = CHAT.lineDefault[hashStr(t.id + t.turn) % CHAT.lineDefault.length]!;
    list.push({ id: 'line', label: t.tpl === LEGACY_LINK ? TUT.link.decline : d.label, line: true });
  }
  if(t.vars._policyTask)for(const item of list){
    const type=policyFor(t.vars._policyTask,item.id);
    if(type!==undefined)item.label+=' · 팀 방침 '+policyName(type);
  }
  return list;
}
const fill = (st: GameState, s: string, vars: Record<string, string>) => render(s, { 그룹: st.group.name, 회사: st.company.name, ...vars }) ?? s.replace(/\{[^}]*\}/g, '');

export function tplOf(t: ChatThread): Tpl | undefined {
  if (t.tpl.startsWith('scene:'))return sceneTpl(t);
  if (t.arc) return CHAT.arcs.find((a) => a.id === t.arc!.id)?.parts[t.arc.part];
  if (t.tpl.startsWith('alumni:')) return alumniTpl(t); // 떠난 멤버 근황 톡(DEC-098)
  if (t.tpl.startsWith('fu:')) return followTpl(t); // 결과 후속 톡(P0-3, followup.ts)
  if (t.tpl.startsWith('sj:')) return sjTpl(t); // 표승재 확정 이벤트(seungjae.ts)
  if (t.tpl.startsWith('lk:')) return lkTpl(t); // LINK 관계 사건 · 전화 · 개인톡(link-events.ts)
  if (t.tpl.startsWith('tut:')) return tutTpl(t); // 첫 이틀 튜토리얼 LINK(DEC-114, fixed4.ts)
  if (t.tpl.startsWith('ma:')) return maTpl(t); // 멤버 상태 사연 풀림 선택(link-status.ts)
  if (t.tpl.startsWith('rt:')) return rtTpl(t); // 실시간 선톡(realtime-dm.ts, DEC-152)
  if (t.tpl.startsWith('mw:')) return mwTpl(t); // 공백기 멤버 프로듀싱(member-work.ts, PR #238)
  if (t.kind === 'outsider') return CHAT.outsiders.find((x) => x.id === t.tpl);
  return CHAT.templates.find((x) => x.id === t.tpl);
}

/** 짧은 효과 키 → 효과 사전. r 라포 · c 케미 · g 가드 · mo 의욕 · me 멘탈 · st 체력 · trust 신임 · tag 기억 태그. */
const KEY: Record<string, string> = { r: 'm.rapport', c: 'm.chemi', g: 'm.guard', mo: 'm.motivation', me: 'm.mental', st: 'm.stamina', trust: 'co.trust', combi: 'pair.combi', crack: 'pair.crack' };
export function toEffects(eff: Record<string, number | string> | undefined, scale: number): Effects {
  const out: Effects = {};
  for (const [k, v] of Object.entries(eff ?? {})) {
    if (k === 'tag' && typeof v === 'string') out[`mem:${v}:1`] = 1;
    else if (k === 'tag2' && typeof v === 'string') out[`mem:${v}:2`] = 1;
    else if (typeof v === 'number' && KEY[k]) out[KEY[k]!] = (out[KEY[k]!] ?? 0) + v * scale;
  }
  return out;
}

/** 톡 답의 효과(DEC-138): 관계 세 값(호감 · 신뢰 · 경계심)은 talk.ts가 한 규칙으로 따로 주므로 여기서는 뺀다(교체, 덧붙이지 않음). */
const REL_KEYS = ['m.rapport', 'm.chemi', 'm.guard'];
export function choiceEffects(eff: Record<string, number | string> | undefined, scale: number): Effects {
  const out = toEffects(eff, scale);
  for (const k of REL_KEYS) delete out[k];
  return out;
}

/** 답 하나의 보상 정보를 만드는 데 읽는 모습(키 = 틀:턴:답, 사연은 arc:사연.화:턴:답). */
export function replyCtx(t: ChatThread, tp: Tpl | undefined, r: Reply | undefined, optId: string, label: string, line: boolean): ChoiceCtx {
  const key = t.arc ? `arc:${t.arc.id}.${t.arc.part}:${t.turn}:${optId}` : `${t.tpl}:${t.turn}:${optId}`;
  const inline: TalkOverride | undefined = r && (r.skill || r.rel || r.try || r.free || r.noExp) ? { skill: r.skill, rel: r.rel, try: r.try, free: r.free, noExp: r.noExp } : undefined;
  return { key, label, kind: t.arc ? 'arc' : t.kind, trig: tp?.trig, topic: tp?.topic, role: tp?.role, arcId: t.arc?.id, tone: r?.tone, eff: r?.eff, line, inline };
}
/** 이 대화 · 이 답의 보상(예고 · 지급 공용). 단톡 · 먼저 보내기 · LINK는 각자 만듦. */
export function replyReward(st: GameState, t: ChatThread, optId: string, R: Rules): RewardMeta | null {
  if(t.vars.page)return null;
  if (t.kind === 'group') {
    const g = CHAT.group.find((x) => x.id === t.tpl);
    return g && optId === 'join' ? rewardOf(groupCtx(g), R) : null;
  }
  if (t.tpl.startsWith('lk:')) return lkReward(st, t, optId, R);
  const o = threadOptions(st, t).find((x) => x.id === optId);
  const tp = tplOf(t);
  const turn = tp?.turns?.[t.turn];
  if (!o || !turn) return null;
  const idx = turn.replies.findIndex((r, i) => (r.id ?? `r${i}`) === optId);
  const r: Reply | undefined = idx >= 0 ? turn.replies[idx] : CHAT.lineDefault[hashStr(t.id + t.turn) % CHAT.lineDefault.length];
  return rewardOf(replyCtx(t, tp, r, optId, o.label, o.line), R);
}
export const groupCtx = (g: GroupTpl): ChoiceCtx => ({ key: `group:${g.id}:join`, label: g.join.label, kind: 'group', topic: g.id, eff: g.join.good.eff, tone: 'warm' });

/** 효과 반영(사건 한 번 = 반영 한 번, id로 중복 막음). 쌍 축(콤비 · 크랙)은 그 멤버와 상대 사이에만. */
export function applyChatEffects(st: GameState, evId: string, members: string[], eff: Effects, R: Rules, other?: string): void {
  const own: Effects = {}, pair: Effects = {};
  for (const [k, v] of Object.entries(eff)) (k.startsWith('pair.') ? pair : own)[k] = v;
  if (Object.keys(own).length) applyEvent(st, buildEvent(st, { id: evId, day: st.day, minute: st.minute, kind: 'chat' }, own, { members, scale: 1 }, R), R);
  if (Object.keys(pair).length && other && members[0]) {
    applyEvent(st, buildEvent(st, { id: `${evId}#pair`, day: st.day, minute: st.minute, kind: 'chat' }, pair, { members: [members[0], other], scale: 1 }, R), R);
  }
}

/** 단절 누적 → 경고(짧은 답 → 상태 메시지 비움) → 닫힘. 닫힘은 2단 경고가 하루 전에 나간 뒤에만. */
function bump(st: GameState, id: string, by: number, R: Rules): void {
  const ch = ensureChat(st);
  const B = C(R).bond;
  if (ch.closed[id] !== undefined) return;
  const s = Math.max(0, (ch.strain[id] ?? 0) + by);
  ch.strain[id] = s;
  const w = ch.warn[id] ?? { lv: 0, day: -1 };
  if (s >= B.close && w.lv >= 2 && w.day < st.day) {
    ch.closed[id] = st.day;
    applyChatEffects(st, `chat:close:${id}:${st.day}`, [id], { 'mem:연락_닫음:3': 1 }, R);
  } else if (s >= B.warn2 && w.lv < 2) ch.warn[id] = { lv: 2, day: st.day };
  else if (s >= B.warn1 && w.lv < 1) ch.warn[id] = { lv: 1, day: st.day };
  else if (s < B.warn1 - 1 && w.lv > 0) ch.warn[id] = { lv: 0, day: st.day }; // 다정한 답이 쌓이면 신호가 풀림
}

/** 말풍선 밖 결과 한 줄(DEC-138): 답 직후 한 번. 보여 줄 것이 없으면 아무것도 안 넣음. */
export function addResult(t: ChatThread, at: number, res: TalkResult | null): void {
  if (res?.text) t.lines.push({ at: Math.max(at, (t.lines.at(-1)?.at ?? 0) + 0), from: 'system', text: res.text, kind: 'result' });
}

/** 답 고르기. 고른 답은 바꿀 수 없음(다시 읽기만). 잘못된 요청이면 false. */
export function replyChat(st:GameState,threadId:string,optId:string,R:Rules):boolean{
  const prev=st.chat?.threads.find(t=>t.id===threadId);
  const key=prev&&threadKey(prev),fresh=!!prev&&!prev.read; // 답하면 차례와 대목이 바뀐다
  const ok=applyReply(st,threadId,optId,R);
  if(ok){
    if(key){if(fresh||!has(st,{ev:key[0]}))look(st,R,prev,key);note(st,R,key[0],bare(optId),key[1]);}
    const q=st.chat?.delivery;
    const continuation=prev?.life&&st.chat?.threads.find(t=>t.life===prev.life&&t.status==='wait'&&t.id!==threadId);
    if(q&&continuation&&q.active==='link:'+threadId)q.active='link:'+continuation.id;
    syncContacts(st);
  }
  return ok;
}
function applyReply(st: GameState, threadId: string, optId: string, R: Rules): boolean {
  if (pendingInvite(st)) return false;
  const ch = ensureChat(st);
  const t = ch.threads.find((x) => x.id === threadId);
  if (!t || t.status !== 'wait' || t.kind === 'call' || !arrived(st, t)) return false;
  const opts = threadOptions(st, t);
  const o = opts.find((x) => x.id === optId);
  if (!o) return false;
  if(t.vars.page&&!(isUrgentLink(t)&&['yes','no'].includes(optId)))return advance(st,t,optId);
  if (t.vars.daily) {
    if (!finishDaily(t,optId,Math.max(absNow(st),roomTail(st,t.room)))) return false;
    if (t.kind==='first') applyChatEffects(st, 'chat:daily:'+t.id, t.members,
      optId==='daily-0' ? {'m.rapport':1} : {'m.chemi':1},R);
    return true;
  }
  if (isLifeThread(t)) return replyLife(st,t,o);
  if (isUrgentLink(t)) return replyUrgent(st, t, optId, R); // 급한 일 톡(DEC-227, urgent-link.ts)
  if(t.tpl.startsWith('ev:'))return replyEvent(st,t,optId,R);
  t.read = true;
  if (t.tpl.startsWith('lk:')) { // LINK 관계 사건: 응답 줄 · 다른 방 줄 · 장면 정리는 link-events.ts
    const replied=lkReply(st,t,optId,R);
    if(replied)paceCasualChat(st);
    return replied;
  }
  const at = Math.max(absNow(st), t.lines.at(-1)?.at ?? 0, roomTail(st, t.room)) + 1;
  const scale = C(R).effectScale;
  const evId = `chat:${t.id}:${t.turn}:${optId}`;
  if (t.kind === 'group') {
    const g = CHAT.group.find((x) => x.id === t.tpl)!;
    t.chosen.push(optId);
    if (optId === 'watch') t.lines.push({ at, from: 'system', text: CHAT.notes.seen!, kind: 'note' });
    else {
      t.lines.push({ at, from: 'manager', text: fill(st, g.join.label, t.vars) });
      const chem = t.members.reduce((a, id) => a + (st.rel.mgr[id]?.chemi ?? 50), 0) / Math.max(1, t.members.length);
      const good = (hashStr(evId) % 100) < chem + 20; // 케미가 높을수록 끼어들어도 분위기가 살아남(결정적)
      const b = good ? g.join.good : g.join.bad;
      const cast = Object.fromEntries(['A', 'B', 'C', 'D'].map((k, i) => [k, t.members[i] ?? t.members[0]!]));
      b.lines.forEach(([k, text], i) => { const from = cast[k] ?? t.members[0]!; for (const x of voice(st, from, text, t.vars, evId + i, R)) t.lines.push({ at: at + 1 + i, from, text: x }); });
      applyChatEffects(st, evId, t.members, choiceEffects(b.eff, scale), R);
      // 관계는 반응한 멤버만(단톡 총량 분배), 나쁜 분위기(bad)는 관계 점수 없음 — 기술 경험은 답했으므로 지급(DEC-138)
      const react = [...new Set(b.lines.map(([k]) => cast[k] ?? t.members[0]!))];
      addResult(t, at + 1 + b.lines.length, payTalk(st, R, { key: evId, talkId: t.id, label: g.join.label, meta: rewardOf(groupCtx(g), R), targets: react, split: true, relScale: good ? 1 : 0 }));
    }
    t.turn = -1; t.status = 'done';
    return true;
  }
  const tp = tplOf(t)!;
  const turn = tp.turns![t.turn]!;
  const idx = turn.replies.findIndex((r, i) => (r.id ?? `r${i}`) === optId);
  const r: Reply = idx >= 0 ? turn.replies[idx]! : CHAT.lineDefault[hashStr(t.id + t.turn) % CHAT.lineDefault.length]!;
  t.chosen.push(optId);
  const policy=t.vars._policyTask?policyFor(t.vars._policyTask,optId):undefined;
  if(policy!==undefined){
    st.teamPolicy={type:policy,day:st.day,source:t.vars._fu??t.id};
    o.label=fill(st,r.label,t.vars);
  }
  t.lines.push({ at, from: 'manager', text: o.label, tone: r.tone });
  const who = t.kind === 'outsider' ? null : t.members[0] ?? null;
  const from = who ?? t.room;
  const say = r.say ?? (o.line ? CHAT.lineDefault[0]!.say : undefined);
  if (say) voice(st, who, say, t.vars, evId, R).forEach((x, i) => t.lines.push({ at: at + 1 + i, from, text: x }));
  applyChatEffects(st, evId, t.members, choiceEffects(r.eff, scale), R, t.vars['_other']);
  addResult(t, at + 1 + (say ? 2 : 1), payTalk(st, R, { key: evId, talkId: t.id, label: o.label, meta: rewardOf(replyCtx(t, tp, r, optId, o.label, o.line), R), targets: t.members }));
  settleScene(st,t,at+3);
  maAfterReply(st, t, optId, R); // 멤버 상태 사연: 풀림 선택을 사연에 적음(link-status.ts)
  afterLinkReply(st, t, optId, at + 1 + (say ? 1 : 0)); // 첫 주 대본: 안준희 첫 LINK 답 뒤 이어지는 줄(다른 방은 아무 일 없음)
  if (who && t.kind !== 'outsider') {
    if (r.tone === 'hurt') bump(st, who, C(R).bond.hurtStrain, R);
    else if (r.tone === 'warm' || (!o.line && r.tone !== 'line')) bump(st, who, -C(R).bond.warmRelief, R);
  }
  if (t.arc && ch.arc && ch.arc.id === t.arc.id) ch.arc.score += r.arc ?? (r.tone === 'hurt' ? -2 : o.line ? -1 : 1);
  t.turn += 1;
  if (t.turn >= tp.turns!.length) finishThread(st, t, R);
  mwAfterReply(st, t, optId, R);
  paceCasualChat(st);
  return true;
}

function finishThread(st: GameState, t: ChatThread, R: Rules): void {
  t.turn = -1;
  if (t.status === 'wait') t.status = 'done';
  const ch = ensureChat(st);
  if (!t.arc || !ch.arc || ch.arc.id !== t.arc.id) return;
  const a = ch.arc;
  const def = CHAT.arcs.find((d) => d.id === a.id)!;
  a.part += 1;
  if (a.part >= def.parts.length) {
    const end = a.score >= 0 ? def.end.good : def.end.bad;
    const at = (t.lines.at(-1)?.at ?? absNow(st)) + 1;
    voice(st, a.member, end.say, t.vars, `${t.id}:end`, R).forEach((x, i) => t.lines.push({ at: at + i, from: a.member, text: x }));
    applyChatEffects(st, `chat:arc:${a.id}:end`, [a.member], toEffects(end.eff, C(R).effectScale), R, a.other ?? undefined);
    ch.arcsDone.push(a.id);
    ch.arc = null;
    ch.arcRest = st.day + C(R).arc.restDays;
    return;
  }
  const [lo, hi] = C(R).arc.gap;
  a.next = st.day + lo + (hashStr(t.id) % (hi - lo + 1));
}

// ── 읽음 · 읽씹 ─────────────────────────────────────
// 예전 직접 시작 모드에는 초대 장면이 없다. 대본 판은 초대 수락 전까지 수신과 만료를 함께 보류한다.
export const pendingInvite=(st:GameState)=>firstContact(st)||(!!st.opening?.t4?.script && !linkOpen(st,RULES));
// 내가 먼저 보낸 말은 방의 앞 줄 때문에 1~2분 뒤로 적혀도 바로 보인다(DEC-414)
export const arrived = (st: GameState, t: { at: number; heldForReply?: true;id?:string;kind?:string }) => !queued(st,'link:'+t.id)&&!t.heldForReply && !pendingInvite(st) && (t.at <= absNow(st) || (t.kind === 'first' && dayOf(t.at) <= st.day) || (st.phase === 'night' && dayOf(t.at) <= st.day)
  || (st.firstWeek08 && st.day===2 && t.at===st.day*1440+543 && st.chat?.threads.some(x=>x.id==='intro:d3.time-a'))===true);
// 답을 요구하지 않는 생활 선톡만 뒤로 미룬다. 업무·사연·전화·다른 방에는 손대지 않는다.
export const casualTemplates = new Set(CHAT.templates.filter(t=>t.trig==='life'&&!t.turns?.length&&!t.heard).map(t=>t.id));
export function paceCasualChat(st: GameState, fresh: readonly ChatThread[] = []): void {
  const ch=st.chat;
  if(!ch)return;
  const blocked=new Map<string,number>();
  for(const t of ch.threads)if(t.status==='wait'&&!urgentHeld(t)&&(t.kind==='member'||t.kind==='arc'||t.kind==='first')){
    blocked.set(t.room,Math.min(t.at,blocked.get(t.room)??Infinity));
  }
  const newIds=new Set(fresh.map(t=>t.id));
  const now=absNow(st),released=new Map<string,number>();
  for(const t of ch.threads){
    if(t.kind!=='member'||t.status!=='read'||t.read||!casualTemplates.has(t.tpl))continue;
    if(t.heldForReply){
      // 지난날 점심·안부를 오늘 새 메시지로 보내거나 오늘 발송 몫에 얹지 않는다.
      if(dayOf(t.at)<st.day||blocked.has(t.room)||pendingInvite(st))continue;
      const at=Math.max(now+2,(released.get(t.room)??roomTail(st,t.room))+2,t.at);
      if(dayOf(at)!==dayOf(t.at))continue;
      const shift=at-t.at;
      t.at=at;
      t.lines.forEach(line=>{line.at+=shift});
      released.set(t.room,t.lines.at(-1)?.at??at);
      delete t.heldForReply;
    }else if((blocked.get(t.room)??Infinity)<=t.at&&(newIds.has(t.id)||!arrived(st,t))){
      // 이미 도착해 보일 수 있었던 연락은 기록에서 소급 제거하지 않음.
      t.heldForReply=true;
    }
  }
}

/** 그 방에서 이미 보이는 마지막 줄의 시각(도착한 대화 · 방 메시지). 새로 쓰는 줄은 이것보다 뒤에 둬야 화면에서 예전 대화 위로 안 올라감. */
export function roomTail(st: GameState, room: string): number {
  let tail = -1;
  for (const t of st.chat?.threads ?? []) if (t.room === room && arrived(st, t)) for (const l of t.lines) if (l.at > tail) tail = l.at;
  for (const m of st.inbox ?? []) if (room === 'group' ? m.channel === 'group' : m.channel === 'dm' && m.from === room) tail = Math.max(tail, m.day * 1440 + m.minute);
  return tail;
}

/** 프로필 카드를 열면 바뀜 고리만 지움(대화는 읽음으로 바꾸지 않음). */
export function seenProfile(st: GameState, id: string): void {
  const p = st.chat?.profiles[id];
  if (p) p.seen = true;
}

/** 잡연락(광고)을 지움. 저장 상태에서 빼므로 다시 불러와도 되살아나지 않고, 친구에도 들어가지 않음. 지운 수를 돌려줌. */
export function dismissJunk(st: GameState): number {
  const ch = st.chat;
  if (!ch) return 0;
  rememberLifeSources(st);
  const before = ch.threads.length;
  ch.threads = ch.threads.filter((t) => linkLifeSection(t) !== 'junk');
  return before - ch.threads.length;
}

/** 「봤다」. 답한 뒤 이어지는 대목에서는 「다 보면」 지표를 다시 주지 않음 */
function look(st: GameState, R: Rules, t: ChatThread, key = threadKey(t)): void {
  if (!key) return;
  const [ev, beat = 'main'] = key;
  if (beat === 'main' || beat === t.room || beat.startsWith('task-') || t.tpl.startsWith('studio:') || !has(st, { ev })) note(st, R, ev);
  if (!has(st, { ev, beat })) note(st, R, ev, undefined, beat);
}

/** 방을 열면 도착한 것을 읽음으로. 프로필 점도 지움. */
export function readRoom(st: GameState, room: string): void {
  const ch = ensureChat(st);
  for (const t of ch.threads) if (t.room === room && arrived(st, t)) { if (!t.read) look(st, RULES, t); t.read = true; }
  if (ch.profiles[room]) ch.profiles[room]!.seen = true;
}

/** 답 기다리는 연락이 지나감(읽씹). force = 하루 끝. 멤버의 기대 답 속도로 갈림 — 벌이 아니라 다음 말투 · 작은 라포. */
export function settleOverdue(st: GameState, R: Rules, force = false): number {
  const ch = st.chat;
  if (!ch) return 0;
  const I = C(R).ignore;
  let n = 0;
  for (const t of ch.threads) {
    if(t.vars.daily){
      if(force && t.status==='wait' && arrived(st,t)) settleDaily(st,t,Math.max(absNow(st),roomTail(st,t.room)));
      continue;
    }
    if(t.tpl.startsWith('ev:')){if(force&&t.status==='wait'&&arrived(st,t)&&dayOf(t.at)<st.day)closeEvent(st,R,t);continue;}
    if (t.vars.page || isLifeThread(t) || t.status !== 'wait' || t.kind === 'call' || !arrived(st, t) || t.tpl.startsWith('tut:') || t.tpl.startsWith('sj:') || t.tpl.startsWith('lk:') || t.tpl.startsWith('ma:') || t.tpl.startsWith('rt:') || isUrgentLink(t)) continue; // 튜토리얼 연락은 읽씹 · 서운함 없이 그대로 둠(DAY 4 이후에도 안 읽음 표시만)
    const who = t.kind === 'member' || t.kind === 'arc' ? t.members[0] : undefined;
    const m = who ? member(st, who) : undefined;
    const late = absNow(st) - t.at;
    const ex = m ? expectOf(st, m, R) : 'late_ok';
    if(t.tpl.startsWith('scene:')){
      if(dayOf(t.at)<st.day){t.status='done';t.turn=-1;}
      continue;
    }
    const overdue = force ? dayOf(t.at) < st.day : ex === 'half' && late >= I.halfDayMinutes;
    if (!overdue) continue;
    t.status = t.kind === 'group' ? 'done' : 'ignored';
    if (t.kind === 'group') { t.turn = -1; continue; }
    n++;
    if (t.arc) { if (ch.arc?.id === t.arc.id) ch.arc.score -= 1; finishThread(st, t, R); }
    else t.turn = -1;
    if (!m) continue;
    const id = m.id;
    let dr = 0, strain = 0;
    if (ex === 'half') { dr = I.rapport; strain = C(R).bond.ignoreStrain; ch.sulk[id] = true; }
    else if (ex === 'read_ok') { if (!t.read) { dr = I.readOkRapport; strain = C(R).bond.ignoreStrain / 2; } }
    else strain = C(R).bond.ignoreStrain / 2;
    const days = (ch.ignored[id] ??= []);
    days.push(st.day);
    ch.ignored[id] = days.filter((d) => d > st.day - I.repeatDays);
    const eff: Effects = dr ? { 'm.rapport': dr } : {};
    if (ch.ignored[id]!.length >= I.repeatCount) eff['mem:답_없음:1'] = 1;
    applyChatEffects(st, `chat:ignore:${t.id}`, [id], eff, R);
    if (strain) bump(st, id, strain, R);
  }
  return n;
}

// ── 매니저가 먼저 톡(하루 2번, 통화 포함) ───────────
export function firstLeft(st: GameState, R: Rules): number {
  const ch = st.chat;
  if (!ch || ch.day !== st.day) return C(R).first.perDay;
  return ch.firstLeft;
}

/** 그 멤버에게 어제까지 며칠 연달아 먼저 보냈나(효과 × fade^n). 화면의 효과 한 줄(hint.ts)도 씀. */
export function firstStreak(st: GameState, to: string): number {
  const log = st.chat?.firstLog?.[to] ?? [];
  let streak = 0;
  for (let d = st.day - 1; log.includes(d); d--) streak++;
  return streak;
}

/** 오늘 이 방에 같은 종류로 이미 먼저 보냈나(화면 목록에서도 뺌). */
export function sentFirstToday(st: GameState, to: string, kind: string): boolean {
  return (st.chat?.threads ?? []).some((t) => t.kind !== 'call' && t.room === to && t.tpl === `first-${kind}` && Math.floor(t.at / 1440) === st.day);
}

function firstReaction(st: GameState, m: Member, R: Rules): 'good' | 'flat' | 'cool' {
  const rel = st.rel.mgr[m.id]!;
  return guardBand(rel.guard, R) === 'high' ? 'cool' : bandOf(m.state.mental, R) === 'low' || bandOf(m.state.stamina, R) === 'low' ? 'flat' : 'good';
}

/** 이 종류로 보내면 멤버 답이 방금 한 말과 똑같아지나(후보가 그 말 하나뿐) — 그러면 화면 목록에서 뺌. */
export function firstReplyRepeats(st: GameState, to: string, kind: string, R: Rules): boolean {
  const m = member(st, to);
  const v = CHAT.first.replies[kind]?.[m ? firstReaction(st, m, R) : 'good'];
  const last = lastMemberText(st, to);
  if (!m || !v || last === null) return false;
  // 말투(styleOf)에 맞는 글이 있으면 그 하나뿐 → 방금 한 말과 같으면 후보 없음
  const personal=firstWordsFor(st,to,kind,firstReaction(st,m,R));
  if(personal)return personal.split('|')[0]===last;
  const own = voice(st, to, v, { 이름: m.name }, 'x', R)[0];
  const m2 = styleOf(st, m, R);
  if (typeof v !== 'string' && !(v as Record<string, string>)[m2]) return false; // 말투 글이 없으면 시드로 골라지므로 sendFirst가 다른 후보를 고름
  return own === last;
}

/** 이 방에서 시각 t 바로 뒤(같은 분 이후)에 멤버가 처음 한 말. 없으면 null. */
function nextMemberText(st: GameState, to: string, after: number): string | null {
  let best: { at: number; text: string } | null = null;
  for (const t of st.chat?.threads ?? []) if (t.room === to) for (const l of t.lines) if (l.from === to && l.kind !== 'note' && l.at > after && (!best || l.at < best.at)) best = { at: l.at, text: l.text };
  return best?.text ?? null;
}

/** 이 방에서 멤버가 마지막으로 한 말(같은 답을 연달아 하지 않게). 없으면 null. */
function lastMemberText(st: GameState, to: string, before = absNow(st)): string | null {
  let best: { at: number; text: string } | null = null;
  for (const t of st.chat?.threads ?? []) if (t.room === to) for (const l of t.lines) if (l.from === to && l.kind !== 'note' && l.at <= before && (!best || l.at >= best.at)) best = { at: l.at, text: l.text };
  return best?.text ?? null;
}

/** 먼저 보내기로 실제로 나가는 매니저의 말. 보내기(sendFirst)와 「말 걸 이유」 화면(DEC-244)의 점선 말풍선이 같이 씀. 상태는 바꾸지 않음. */
export function firstText(st: GameState, to: string, kind: string, source = contact(st, to, kind)): string {
  const daily = dailyText(kind);
  if (daily) return daily.open;
  const m = member(st, to);
  const k = CHAT.first.kinds.find((x) => x.id === kind);
  if (!m || !k || !source) return '';
  let text = fill(st, k.text, { 이름: m.name, source });
  if (campaign(st)) {
    const task = source.startsWith('plan:') ? source.split(':')[3] : /^d\d+:([a-z0-9_]+)\./i.exec(source)?.[1];
    const title = task && taskDef(task)?.name;
    if (kind === 'plan') text = title ? `이번 주 일정표에 ${title} 넣어 뒀어. 시간 괜찮아?` : '이번 주 일정 봤어? 네 시간부터 확인해 줘.';
    if (kind === 'hi') text = m.name.slice(1) + '야, ' + (title ? `${title} 때문에 연락했어. 컨디션 어때?` : '지금은 좀 어때?');
    if (kind === 'yesterday' && title) text = `어제 ${title.replace(/ 배분$/, '')} 끝나고 어땠어?`;
  }
  return text;
}

/** 매니저가 먼저 보냄. kind = hi(안부) · praise(칭찬) · yesterday(어제 일) · plan(일정 알림) · call(전화 걸기). */
export function sendFirst(st: GameState, to: string, kind: string, R: Rules): ChatThread | null {
  if(sleeping(st,to))return null;
  if (!chatOpen(st, R)) return null;
  const ch = ensureChat(st);
  if (ch.day !== st.day) withRng(st, (rng) => newDay(st, ch, rng, R));
  const m = member(st, to);
  const daily = dailyKey(kind);
  const k = CHAT.first.kinds.find((x) => x.id === (daily ? "hi" : kind));
  if (daily && (!dailyChoices(st,to).some(x=>x.id===kind)
    || ch.threads.some(t=>t.room===to && t.status==='wait' && t.kind!=='call' && arrived(st,t))
    || st.incidents.some(i=>i.status==='open' && st.inbox.some(x=>x.incident===i.uid && x.channel==='dm' && x.from===to)))) return null;
  const source=daily ? kind : contact(st,to,kind);
  if (!source || !m || !k || ch.firstLeft <= 0 || (campaign(st)&&ch.closed[to]!==undefined)) return null;
  if (kind === 'call' && (ch.callDay === st.day || !callOpen(st, R) || ch.call?.status === 'ring' || ch.call?.status === 'live')) return null;
  if (kind !== 'call' && sentFirstToday(st, to, kind)) return null; // 같은 방 같은 날 같은 첫 마디는 한 번만
  if (kind === 'status_ask' && !statusAskReady(st, to, R)) return null; // 상태 보고 묻기: 상태가 오늘 바뀌었고 카드를 열어 봤을 때만(link-status §C)
  ch.firstLeft -= 1;
  tutFirst(st, to); // 첫 주 대본: DAY 4에 처음 연락한 멤버를 기록(6일째 자료 검토 · 4일째 저녁 장면)
  // 시간 순서: 멤버 답도 보낸 분과 같은 분에 두고(화면 정렬이 안정 정렬) → 두 번 보내도 보냄 → 답 → 보냄 → 답 순서
  const at = Math.max(absNow(st), roomTail(st, to) + 1); // 방에 이미 뒤 시각 줄(밤에 도착한 대화 등)이 있으면 그 뒤로
  const id = `c${st.day}.${ch.seq++}:first-${kind}:${to}`;
  const vars = { 이름: m.name,source };
  // 같은 멤버에게 연달아 보낸 날 수만큼 효과가 줄어듦
  const streak = firstStreak(st, to);
  const log = (ch.firstLog[to] ??= []);
  if (!log.includes(st.day)) log.push(st.day);
  ch.firstLog[to] = log.filter((d) => d > st.day - 14);
  const scale = C(R).effectScale * Math.pow(C(R).first.fade, streak);
  const t: ChatThread = { id, kind: kind === 'call' ? 'call' : 'first', room: to, tpl: `first-${kind}`, members: [to], at, lines: [], turn: -1, status: 'done', read: true, chosen: [kind], vars };
  if (kind !== 'call') t.lines.push({ at, from: 'manager', text: firstText(st, to, kind, source) });
  if (ch.closed[to] !== undefined) {
    t.lines.push({ at: at + 1, from: 'system', text: CHAT.notes.unread!, kind: 'note' });
    ch.threads.push(t);
    return t;
  }
  if (daily) {
    beginDaily(st,t,daily);
    ch.threads.push(t);
    look(st,R,t);
    return t;
  }
  const reaction = firstReaction(st, m, R);
  if (kind === 'call') {
    ch.callDay = st.day;
    const script = CHAT.calls.find((c) => c.id === CHAT.first.mgrCall)!;
    t.lines.push({ at, from: 'system', text: CHAT.notes.mgrCall!, kind: 'note' });
    script.lines.forEach((v, i) => voice(st, to, v, vars, `${id}:${i}`, R).forEach((x) => t.lines.push({ at: at + 1 + i, from: to, text: x })));
  }
  // 멤버 답: 이 방에서 바로 앞에 한 답과 같은 글이면 다른 후보로(후보가 하나뿐이면 그대로)
  const prevReply = lastMemberText(st, to, at);
  let reply: string[];
  let asked: ReturnType<typeof statusAskReply> | null = null;
  if (kind === 'status_ask') { // 사연 단계 → 일부 털어놓고 한 단계 · 평소 → 짧은 잡담 · 경계심 높음 → 막힘(link-status.ts). 글이 아직 없으면 안부 답으로 대신
    asked = statusAskReply(st, ch, m, id, R);
    reply = asked.lines.length ? asked.lines : voice(st, to, CHAT.first.replies.hi![asked.outcome === 'blocked' ? 'cool' : reaction === 'cool' ? 'good' : reaction], vars, id, R);
  } else {
    const personal=firstWordsFor(st,to,kind,reaction);
    reply = personal?personal.split('|'):voice(st, to, CHAT.first.replies[kind]![reaction], vars, id, R);
    for (let n = 1; !personal && n < 8 && prevReply !== null && reply[0] === prevReply; n++) reply = voice(st, to, CHAT.first.replies[kind]![reaction], vars, `${id}~${n}`, R);
  }
  reply.forEach((x, i) => t.lines.push({ at, from: to, text: x }));
  look(st, R, t, kind === 'call' ? ['CHAT/calls/' + CHAT.first.mgrCall] : undefined);
  if (asked?.outcome === 'blocked') { ch.threads.push(t); return t; } // 막힘: 보낸 것 말고는 아무 값도 안 움직임
  lkNoteFirst(st, to, kind); // LINK 관계 사건: 같은 칭찬을 두 멤버에게 보낸 기록(EP04)
  const eff = choiceEffects(k.eff, reaction === 'cool' ? scale * 0.5 : scale);
  applyChatEffects(st, `chat:${id}`, [to], eff, R);
  // 연달아 보낸 날(반복 전송)은 보상 없음(DEC-138 제외 대상)
  const rep = streak > 0;
  addResult(t, at, payTalk(st, R, { key: `chat:${id}`, talkId: id, label: k.label, meta: rewardOf({ key: `first:${kind}`, label: k.label, kind: 'first', topic: kind, eff: k.eff }, R), targets: [to], noExp: rep, noRel: rep }));
  bump(st, to, -C(R).bond.warmRelief * (streak ? 0.5 : 1), R);
  ch.threads.push(t);
  if (asked?.changed) refreshProfiles(st, R); // 사연이 한 단계 올랐으면 상태 · 사진이 바로 바뀜
  return t;
}

// ── 통화(하루 최대 1통, 밤 또는 긴급) ───────────────
function maybeCall(st: GameState, ch: ChatState, rng: Rng, R: Rules, when: 'slot' | 'night'): ChatThread[] | null {
  const K = C(R).call;
  if (!callOpen(st, R) || ch.callDay === st.day || hasBlocking(st) || (ch.call && ['live','later','ring'].includes(ch.call.status))) return null;
  const urgentOnly = when === 'slot';
  const opts: { other?:string; def: CallDef; m: Member; w: number; urgent: boolean }[] = [];
  for (const m of st.members) {
    if (ch.closed[m.id] !== undefined) continue;
    const urgent = m.state.mental <= K.urgentMental;
    if (urgentOnly && !urgent) continue;
    for (const def of CHAT.calls) {
      if (def.id === 'studio_frame' || def.id === CHAT.first.mgrCall || !!def.urgent !== urgent || !open(st,'CHAT/calls/'+def.id)) continue;
      const vars=memberCond(st,m,def.when,R,{});
      if(!vars||!phoneReady(st,m.id,def.id)||ch.callbacks?.some(x=>x.member===m.id&&redialOpen(st,x,R)))continue;
      const low = m.state.mental <= K.mentalLow;
      opts.push({ def, m, urgent, other:vars._other, w: propensity(st, m, R) * (low || urgent ? 2 : 1) });
    }
  }
  const studio=st.studio;
  if(when==='night'&&studio?.sharedAt!==undefined&&!studio.photoCalled&&open(st,'CHAT/calls/studio_frame')&&studio.sharedAt<=absNow(st)
    && !opts.some(o=>o.urgent)&&!['ring','live','later'].includes(ch.call?.status??'')
    &&ch.closed.T20===undefined&&st.members.some(m=>m.id==='T20')
    &&st.feed?.posts.some(p=>p.kind==='official'&&p.at===studio.sharedAt)){
    studio.photoCalled=true;
    const at=absNow(st);
    ch.callDay=st.day;
    ch.call={id:'call'+st.day+':T20',member:'T20',script:'studio_frame',at,status:'ring',urgent:false,thread:null};
    return [];
  }
  if(when==='night'&&st.firstWeek08?.free&&st.day<108*7&&!opts.some(o=>o.urgent||o.def.id==='call_fan_worry')){
    // 첫 이틀은 승재 고정 통화를 위해 비워 둔다.
    if(st.day<2)return null;
    const blocked=new Set((ch.callbacks??[]).filter(x=>redialOpen(st,x,R)).map(x=>x.member));
    if(drawFirstCall(st,R,rng,blocked))return [];
    if(freeLink(st)){ // 56일 전에는 통화를 안 건다. 툴에서 옮긴 것만 예외
      opts.splice(0,opts.length,...opts.filter(o=>movedAt('CHAT/calls/'+o.def.id)));
      if(!opts.length)return null;
    }
  }
  if (!opts.length || (!opts.some((o) => o.urgent) && rng.next() >= K.p)) return null;
  const o = pickW(rng, opts.some(x=>x.urgent)?opts.filter(x=>x.urgent):opts, (x) => x.w);
  if (!o) return null;
  ch.callDay = st.day;
  if (movedAt('CHAT/calls/' + o.def.id)) ch.used['sent:CHAT/calls/' + o.def.id] = st.day;
  const at = when === 'night' ? st.day * 1440 + Math.max(st.minute, K.nightFrom) + rng.int(0, 90) : absNow(st) + rng.int(5, 30);
  ch.call = { id: `call${st.day}:${o.m.id}`, member: o.m.id, script: o.def.id, other:o.other, at, status: 'ring', urgent: o.urgent, thread: null };
  return [];
}

/** 옮긴 일반 전화를 오늘 꼭 건다(확률 · 하루 한 통 · 가중치는 건너뜀). 앞 통화가 끝나야 건다 */
function callForce(st: GameState, R: Rules, ev: string): Sent {
  const ch = ensureChat(st), K = C(R).call, at = movedAt(ev)!, def = CHAT.calls.find((c) => 'CHAT/calls/' + c.id === ev);
  if (!def || def.id === 'studio_frame' || def.id === CHAT.first.mgrCall) return false;
  if ((ch.used['sent:' + ev] ?? -1) >= at.day) return 'sent';
  if (!callOpen(st, R) || !condOk(st, ev) || st.day < 2 && def.id !== 'call_fan_worry') return false;
  const fits = st.members.flatMap((m) => {
    const urgent = m.state.mental <= K.urgentMental;
    if (ch.closed[m.id] !== undefined || !!def.urgent !== urgent) return [];
    const vars = memberCond(st, m, def.when, R, {});
    return vars && phoneReady(st, m.id, def.id) && !ch.callbacks?.some((x) => x.member === m.id && redialOpen(st, x, R))
      ? [{ m, urgent, other: vars._other, w: propensity(st, m, R) }] : [];
  }).sort((a, b) => b.w - a.w);
  const o = fits[0];
  if (!o) return false;
  if (!o.urgent && st.phase !== 'night' || hasBlocking(st) || ch.call && ['ring', 'live', 'later'].includes(ch.call.status)) return 'wait';
  ch.callDay = st.day;
  ch.used['sent:' + ev] = st.day;
  const time = st.phase === 'night' ? Math.max(absNow(st), st.day * 1440 + K.nightFrom) : absNow(st) + 5;
  ch.call = { id: `call${st.day}:${o.m.id}`, member: o.m.id, script: def.id, other: o.other, at: time, status: 'ring', urgent: o.urgent, thread: null };
  return 'sent';
}
function junkForce(st: GameState, _: Rules, ev: string): Sent {
  const ch = ensureChat(st), j = CHAT.junk.find((x) => 'JUNK/' + x.id === ev);
  if (!j || j.kind === 'invite') return false;
  if ((ch.used[j.id] ?? -1) >= movedAt(ev)!.day) return 'sent';
  if (!condOk(st, ev)) return false;
  withRng(st, (rng) => junkThread(st, ch, rng, j, absNow(st)));
  return 'sent';
}
/** 툴에서 날을 정한 것 중 오늘 꼭 보낼 것. 없으면 아무것도 건드리지 않는다 */
export function forceMoved(st: GameState, R: Rules): void {
  const ids = movedToday(st);
  if (!ids.length) return;
  const ch = ensureChat(st);
  if (ch.day !== st.day) withRng(st, (rng) => newDay(st, ch, rng, R));
  sendMoved(st, R, ids, { CHAT: callForce, JUNK: junkForce });
}

export const ringing = (st: GameState): ChatCall | null => {
  const c = st.chat?.call;
  return c && c.status === 'ring' && !c.waitingForLink && arrived(st, c) ? c : null;
};
export const liveCall = (st: GameState): ChatCall | null => (!pendingInvite(st) && st.chat?.call?.status === 'live' ? st.chat.call : null);

/** 놓친 전화를 지금 다시 걸 수 있는가(DEC-350). 긴급 연락 · 숙소 앞 안전 확인은 기한 없음.
 * 그 밖은 놓친 날과 다음 날 아침까지(다음 날 일정을 시작하면 닫힘). */
export function redialOpen(st:GameState,c:ChatCall,R:Rules):boolean{
  if(c.urgent||c.script==='call_fan_worry')return true;
  const last=dayOf(c.at)+R.chat.redial.days;
  return st.day<last||(st.day===last&&(st.phase==='morning'||st.phase==='queue'));
}
/** 대화방 안에서 다시 걸어 받은 통화(DEC-350): 통화 창 · 아침 창을 띄우지 않음 */
export const inRoomCall = (st: GameState): boolean => { const c = liveCall(st); return !!c && !!st.chat!.threads.find((t) => t.id === c.thread)?.vars._redial; };
/** 받기: 도트 얼굴 + 4~8줄이 대화에 들어가고 선택이 남음. later면 '나중에 걸기'를 다시 거는 것. */
export function activeScript(c:ChatCall){
  const base=CHAT.calls.find(d=>d.id===c.script);
  return base&&phoneScript(c,base);
}
export function returnCall(st:GameState,id:string,R:Rules){
  const ch=st.chat, pending=ch?.callbacks?.find(x=>x.id===id);
  if(!ch||!pending||pendingInvite(st)||!member(st,pending.member)||ch.call?.receipt||
    (ch.call&&['ring','later','live'].includes(ch.call.status)))return false;
  if(!redialOpen(st,pending,R))return false;
  const prev=ch.call;
  // 받고 답하기 전에 날이 넘어가 끊긴 통화를 다시 걸 때: 앞의 끊긴 기록은 바꿔 놓음
  const cut=ch.threads;
  ch.threads=cut.filter(t=>t.id!==`${id}:talk`);
  ch.call={...pending,at:absNow(st),status:'later'};
  if(!answerCall(st,R)){ch.call=prev;ch.threads=cut;return false}
  if(pending.script.startsWith('lk:phone')){
    const key=pending.script.split(':')[1]!;
    const event=st.link?.ev[key];
    if(event){
      event.i=key==='phone01'?1:0;
      event.wait=id;event.done=false;delete event.picks.talk;
    }
  }
  // 화면이 대화방 안 통화로 그리는 표시(DEC-350). 다시 걸 수 있는 목록에서는 답한 뒤에 빠짐
  const talk=ch.threads.find(t=>t.id===ch.call!.thread);
  if(talk)talk.vars._redial='1';
  ch.callDay=st.day;
  return true;
}
export function answerCall(st: GameState, R: Rules): boolean {
  if (pendingInvite(st)) return false;
  const ch = st.chat;
  const c = ch?.call;
  if (!ch || !c || c.waitingForLink || (c.status !== 'ring' && c.status !== 'later')) return false;
  if (c.script.startsWith('lk:')) { // LINK 관계 전화(link-events.ts)
    if (!lkAnswer(st, R)) return false;
    const t = ch.threads.find((x) => x.id === `${c.id}:talk`);
    if (t?.status === 'done') look(st, R, t); // 고를 답이 없는 전화는 받으면 끝
    return true;
  }
  if (isTutCall(c.script)) return tutCallAnswer(st); // 첫 주 대본 전화(DAY 2 21:47 표승재)
  const def = activeScript(c)!;
  const m = member(st, c.member);
  if (!m) return false;
  const at = Math.max(absNow(st), c.at);
  if(c.script==='call_after_fight'&&!c.other)c.other=pairPartner(st,c.member,'crack',R)??undefined;
  const vars = { 이름: m.name, 상대:callPartner(st,c) };
  const t: ChatThread = { id: `${c.id}:talk`, kind: 'call', room: c.member, tpl: def.id, members: [c.member], at, lines: [{ at, from: 'system', text: CHAT.notes.callIn!, kind: 'note' }], turn: 0, status: 'wait', read: true, chosen: [], vars };
  def.lines.forEach((v, i) => voice(st, c.member, v, vars, `${c.id}:${i}`, R).forEach((x) => t.lines.push({ at: at + 1 + i, from: c.member, text: x })));
  ch.threads.push(t);
  c.status = 'live';
  c.thread = t.id;
  return true;
}

/** 전화 틀: 일반 전화(chat.json calls) 또는 LINK 관계 전화(link-events.ts, 'lk:'). */
export const callDefOf = (script: string): { id: string; face: string; choices: { id?: string; label: string }[] } | undefined =>
  script.startsWith('lk:') ? lkCallDef(script) : isTutCall(script) ? tutCallDef(script) : CHAT.calls.find((d) => d.id === script);

export function callOptions(st: GameState, R?: Rules): { id: string; label: string }[] {
  const c = liveCall(st);
  if (c?.script.startsWith('lk:')) return R ? lkCallOptions(st, R) : (lkCallDef(c.script)?.choices ?? []);
  if (c && isTutCall(c.script)) {
    const redial=redialOptions(st);
    return redial.length?redial:[{id:'end',label:CHAT.notes.callEnd!}];
  }
  const def = c && activeScript(c);
  if (!def) return [];
  const base = def.choices.map((r, i) => ({ id: r.id ?? `r${i}`, label: r.label }));
  // DEC-216: 오늘 한 활동 · 매니저 능력이 카드로 더해짐(잠긴 카드는 고를 수 없어 여기 없음)
  return R ? [...base, ...callCards(st, c, R).flatMap((x) => x.kind === 'locked' ? [] : [{ id: x.id, label: x.label }])] : base;
}

export function chooseCall(st: GameState, optId: string, R: Rules): boolean {
  const c = liveCall(st);
  if (!c) return false;
  const rel = () => { const r = st.rel.mgr[c.member]; return { c: r?.chemi ?? 0, r: r?.rapport ?? 0, g: r?.guard ?? 0 }; };
  const was = rel(), xp = { ...st.manager.xp };
  const ch = st.chat!, talk = ch.threads.find((t) => t.id === c.thread), key = talk && threadKey(talk);
  if (!chooseCallOne(st, optId, R)) return false;
  if (key) {
    if (talk.status === 'done') look(st, R, talk, key);
    note(st, R, key[0], optId, key[1]);
    if (optId.startsWith('act:')) { note(st, R, 'CALL/cards', optId, optId.slice(4)); note(st, R, 'CALL/cards'); }
  }
  if (ch.call?.id === c.id && ch.call.status === 'done' && ch.callbacks) ch.callbacks = ch.callbacks.filter((x) => x.id !== c.id);
  // 통화 화면이 보여 줄 바뀐 값. 첫 주 전화의 중간 답(ride · cover)은 끝이 아니라 적지 않음.
  if (st.chat?.call?.id === c.id && st.chat.call.status === 'done') {
    const now = rel(), d = (a: number, b: number) => Math.round((a - b) * 10) / 10;
    const skill = Object.keys(st.manager.xp).find((k) => (st.manager.xp[k] ?? 0) > (xp[k] ?? 0));
    st.chat.call.gain = {
      c: d(now.c, was.c), r: d(now.r, was.r), g: d(now.g, was.g),
      ...(optId.startsWith('act:') ? { card: 'activity' as const } : optId.startsWith('skill:') ? { card: 'ability' as const } : {}),
      ...(skill ? { skill: { id: skill, from: xp[skill] ?? 0, to: st.manager.xp[skill]! } } : {}),
    };
  }
  return true;
}
function chooseCallOne(st: GameState, optId: string, R: Rules): boolean {
  const ch = st.chat;
  const c = liveCall(st);
  if (!ch || !c) return false;
  if (c.script.startsWith('lk:')) return lkChoose(st, optId, R);
  if (isTutCall(c.script)) return redialOptions(st).length?redialPick(st,optId):optId==='end'&&tutCallEnd(st);
  const def = activeScript(c)!;
  const idx = def.choices.findIndex((r, i) => (r.id ?? `r${i}`) === optId);
  const extra = idx < 0 ? cardReply(st, c, optId, R) : null;
  const r = extra?.reply ?? def.choices[idx];
  const t = ch.threads.find((x) => x.id === c.thread);
  if (!r || !t) return false;
  // 급한 전화는 말이 끝나기 전에 고를 수 있음: 들은 말만 기록에 남김
  if (c.urgent && c.cursor !== undefined) t.lines.splice(c.cursor + 2);
  else if (c.urgent) t.lines.splice(2);
  if (extra?.card.kind === 'activity') ch.cardLog = [...(ch.cardLog ?? []), { key: extra.card.key, day: st.day }].slice(-24);
  const at = (t.lines.at(-1)?.at ?? absNow(st)) + 1;
  t.lines.push({ at, from: 'manager', text: r.label });
  if (r.say) voice(st, c.member, r.say, t.vars, `${c.id}:end`, R).forEach((x, i) => t.lines.push({ at: at + 1 + i, from: c.member, text: x }));
  t.lines.push({ at: at + 5, from: 'system', text: CHAT.notes.callEnd!, kind: 'note' });
  t.chosen.push(optId);
  t.turn = -1; t.status = 'done';
  applyChatEffects(st, `chat:${c.id}:${optId}`, [c.member], choiceEffects(r.eff, C(R).effectScale), R,c.other);
  const next=extra?undefined:callNext(c,idx);
  if(next&&next[1]) (ch.phoneFollow??=[]).push({day:st.day+1,id:c.id,room:c.member,manager:next[0]??undefined,
    text:next[1].replaceAll('{상대}',callPartner(st,c))});
  addResult(t, at + 6, payTalk(st, R, { key: `chat:${c.id}:${optId}`, talkId: c.id, label: r.label, meta: rewardOf({ key: `call:${def.id}:${optId}`, label: r.label, kind: 'call', topic: def.id, tone: r.tone, eff: r.eff, inline: r.skill || r.rel || r.try ? { skill: r.skill, rel: r.rel, try: r.try } : undefined }, R), targets: [c.member] }));
  if (r.tone === 'hurt') bump(st, c.member, C(R).bond.hurtStrain, R);
  else bump(st, c.member, -C(R).bond.warmRelief, R);
  c.status = 'done';
  return true;
}

/** 나중에 걸기: 다음 칸 시작 전까지 다시 걸 수 있음(그 전에 안 걸면 부재중). */
export function laterCall(st: GameState): boolean {
  const c = st.chat?.call;
  if (!c || c.waitingForLink || c.status !== 'ring') return false;
  c.status = 'later';
  return true;
}

/** 안 받기 → 부재중 → 잠시 뒤 톡 한 줄(멤버마다 다른 뜻). */
export function declineCall(st: GameState, R: Rules): boolean {
  if (pendingInvite(st)) return false;
  const c = st.chat?.call;
  if (!c || c.waitingForLink || (c.status !== 'ring' && c.status !== 'later')) return false;
  missCall(st, R);
  return true;
}

function missCall(st: GameState, R: Rules): void {
  const ch = st.chat!;
  const c = ch.call!;
  const m = member(st, c.member);
  c.status = 'missed';
  if (!m) return;
  const at = Math.max(c.at, Math.min(absNow(st), c.at + 60));
  const ex = expectOf(st, m, R);
  const t: ChatThread = { id: `${c.id}:missed`, kind: 'call', room: c.member, tpl: c.script, members: [c.member], at, lines: [{ at, from: 'system', text: CHAT.notes.missed!, kind: 'note' }], turn: -1, status: 'read', read: false, chosen: [], vars: { 이름: m.name } };
  // 놓친 전화 뒤 한마디: 이 방에서 바로 앞에 한 말과 같으면 되풀이하지 않고 건너뜀
  const prevSaid = lastMemberText(st, c.member, at + 10);
  const nextSaid = nextMemberText(st, c.member, at + 10);
  // 하루 안(앞뒤 1440분)에 이 방에서 같은 말을 이미 했으면 건너뜀 — 부재중이 이어질 때 같은 한마디가 연달아 보이던 것
  const near = new Set<string>();
  for (const th of ch.threads) if (th.room === c.member) for (const l of th.lines) if (l.from === c.member && Math.abs(l.at - at) < 1440) near.add(l.text);
  const def=activeScript(c);
  if(def||c.script.startsWith('lk:phone'))(ch.callbacks??=[]).push({...c}); // lk: 관계 전화 · 첫 주 대본 전화는 부재중 갈래가 따로 있음(def 없음)
  if (!c.script.startsWith('lk:')) voice(st, c.member, def?.missed??CHAT.missedFollow[ex], {...t.vars,상대:callPartner(st,c)}, c.id, R).filter((x) => x !== prevSaid && x !== nextSaid && !near.has(x)).forEach((x, i) => t.lines.push({ at: at + 10 + i, from: c.member, text: x }));
  ch.threads.push(t);
  if (c.script.startsWith('lk:')) lkMissed(st, R, c, t); // 부재중 한 줄은 그 장면의 글(link-events.ts)
  if (ex === 'half') { ch.sulk[c.member] = true; bump(st, c.member, C(R).bond.ignoreStrain, R); }
  if (c.urgent) applyChatEffects(st, `chat:${c.id}:missed`, [c.member], { 'm.mental': -2 }, R);
}

/** 칸이 새로 시작될 때: '나중에 걸기'로 미룬 통화는 부재중. */
export function expireLaterCall(st: GameState, R: Rules): void {
  if (pendingInvite(st)) return;
  const c = st.chat?.call;
  if (c && c.status === 'later') missCall(st, R);
}

// ── 프로필(상태 메시지 · 사진) ──────────────────────
function profileNow(st: GameState, m: Member, R: Rules): { status: string; photo: string; arc: boolean } {
  const ch = ensureChat(st);
  const P = CHAT.profiles;
  const pickOf = (pool: string, seed: string, who?: string) => { const own = who ? memberPool(who, pool) : []; const xs = own.length ? own : P.pools[pool] ?? ['']; return xs[hashStr(seed) % xs.length] ?? ''; }; // 멤버 풀이 비면 공유 풀(link-status §A)
  const photoOf = (pool: string, seed: string) => { const xs = photoPool(pool).length ? photoPool(pool) : photoPool('plain'); return xs.length ? xs[hashStr(seed) % xs.length]! : ''; };
  const wk = Math.floor(st.day / 4);
  if (ch.closed[m.id] !== undefined || (ch.warn[m.id]?.lv ?? 0) >= 2) return { status: '', photo: '', arc: false }; // 비는 것도 신호
  const ma = maProfile(st, m);
  if (ma) return { status: ma.status, photo: ma.photo, arc: true }; // 멤버 상태 사연(link-status.ts): 단계마다 상태 · 사진
  if (ch.arc?.member === m.id) {
    const part = CHAT.arcs.find((a) => a.id === ch.arc!.id)?.parts[Math.max(0, ch.arc.part - 1)];
    if (part?.status && ch.arc.part > 0) return { status: part.status, photo: photoOf('arc', m.id + ch.arc.id), arc: true };
  }
  let pool = 'plain';
  if (bandOf(m.state.stamina, R) === 'low') pool = 'tired';
  else if (bandOf(m.state.mental, R) === 'low') pool = 'down';
  else if (bandOf(m.state.motivation, R) === 'high') pool = 'fired';
  else if (st.memories.some((x) => x.owner === m.id && x.targets.includes('manager') && x.status === 'active' && st.day - x.learnedDay <= 3)) pool = 'mem';
  return { status: pickOf(pool, `${m.id}:${pool}:${wk}`, m.id), photo: photoOf(pool, `${m.id}:${wk}`), arc: false };
}

/** 관계 세 값 → 점수(0~100). 식은 relations.relScore 하나(DEC-176) */
export { relScore };
/** 관계 단계 번호(0 ~ cuts.length) — relations.stage와 같은 값(DEC-176). 모르는 사람(관계 없음)은 0 */
export function relStageOf(rel: { chemi: number; rapport: number; guard: number; stage?: number } | undefined, R: Rules): number {
  return rel ? stage(rel, R) : 0;
}
/** 이 멤버의 지금 관계 단계 번호 */
export const stageOfMember = (st: GameState, id: string, R: Rules): number => relStageOf(st.rel.mgr[id], R);
/** 단계 번호 → 글 정의(범위 밖이면 가까운 쪽) */
export function stageDef(stage: number): RelStageDef {
  const xs = CHAT.profiles.relStages.list;
  return xs[Math.max(0, Math.min(xs.length - 1, stage))]!;
}

export function refreshProfiles(st: GameState, R: Rules): void {
  const ch = ensureChat(st);
  const max = Math.max(1, C(R).profileHistoryMax);
  for (const m of st.members) {
    const now = profileNow(st, m, R);
    const stage = stageOfMember(st, m.id, R);
    const was = ch.profiles[m.id];
    const log = { day: st.day, status: now.status, photo: now.photo, ...(now.arc ? { arc: true } : {}) };
    if (!was) ch.profiles[m.id] = { status: now.status, photo: now.photo, day: st.day, seen: true, history: [log], stage };
    else if (was.status !== now.status || was.photo !== now.photo) {
      if (ch.viewed) delete ch.viewed[m.id]; // 상태가 바뀌었으니 다시 카드를 열어 봐야 「상태 보고 묻기」가 열림
      ch.profiles[m.id] = { status: now.status, photo: now.photo, day: st.day, seen: false, history: [log, ...(was.history ?? [])].slice(0, max), stage };
    } else if (stage > (was.stage ?? stage)) { was.stage = stage; was.seen = false; } // 관계 단계가 오르면 바뀜 고리(DEC-138 공개 값의 결과)
    else was.stage = stage; // 내려갈 때는 고리 없이 따라감(옛 저장은 여기서 채워짐)
    if (was && !was.history) was.history = [log];
    noteStage(st, ch, m.id, stage, R); // 관계 단계가 오르면 그 멤버가 선톡 한 번(link-status §F)
  }
}
export const profileOf = (st: GameState, id: string): ChatProfile | undefined => st.chat?.profiles[id];

// ── 화면이 읽는 요약 ────────────────────────────────
export const isClosed = (st: GameState, id: string) => st.chat?.closed[id] !== undefined;
/** 답할 연락 수(도착한 것만, 단톡 잡담 제외). */
export function waitingCount(st: GameState): number {
  return (st.chat?.threads ?? []).filter((t) => !isLifeThread(t) && t.status === 'wait' && t.kind !== 'group' && t.kind !== 'call' && !urgentHeld(t) && arrived(st, t)).length;
}
export function unreadCount(st: GameState, room?: string): number {
  return (st.chat?.threads ?? []).filter((t) => !t.read && arrived(st, t) && t.room !== 'junk' && (!room || t.room === room)).length;
}
/** 오늘 들어온 사연 화(장면 위 한 줄 알림). */
export function arcToday(st: GameState): ChatThread | undefined {
  return (st.chat?.threads ?? []).find((t) => t.arc && dayOf(t.at) === st.day && arrived(st, t) && !t.read);
}

/** 한 번 '맥박': 아침 뽑기 · 밤 뽑기 · 반나절 읽씹 처리. 게임 층이 틱마다 부름(뽑기는 날마다 한 번씩만). */
export function chatPulse(st: GameState, R: Rules): void {
  pairNight(st, R); // 둘이 정한 연습의 밤(pair-practice.ts)
  practiceNight(st); // 멤버가 고른 연습을 마친 날 밤 한 통(member-practice.ts)
  eveNight(st, R); // 저녁 반응(evening.ts, DEC-338)
  syncUrgentLink(st, R); // 급한 카드 ↔ 그 방의 말풍선(DEC-227). 연락 뽑기(chatOpen)보다 먼저 — LINK만 열려 있어도
  if (!chatOpen(st, R)) return;
  if (st.opening && (st.opening.stage === 'prologue' || st.opening.stage === 'select')) return;
  forceMoved(st, R);
  drawChat(st, 'morning', R);
  if (st.day === lunchDay(st)) startLunch(st);
  lkDraw(st, R, 'morning'); // LINK 관계 사건: 이어지는 장면 · 새 사건 한 통(link-events.ts)
  if (st.phase === 'night') { lkDraw(st, R, 'night'); drawChat(st, 'night', R); } // 밤 전화는 일반 전화보다 먼저(하루 1통)
  memoryTick(st);
  syncContacts(st);
  settleOverdue(st, R);
  paceCasualChat(st);
  lkSync(st, R);
  if (st.phase === 'morning' || st.phase === 'night') pulseLinkLife(st,R,st.phase);
  syncContacts(st);
  if (linkOpen(st,R) && !pendingInvite(st)) pulseCasual(st);
}

/** 칸(업무)이 끝났을 때: 칸 결과 계기로 뽑기 한 번 + 미룬 통화 정리. */
export function chatAfterSlot(st: GameState, members: string[], grade: string, uid: string, R: Rules): void {
  if (!chatOpen(st, R)) return;
  expireLaterCall(st, R);
  const g = grade === 'great' ? 'great' : grade === 'fail' || grade === 'botch' ? 'bad' : null;
  const slotGrade = g ? Object.fromEntries(members.map((id) => [id, g])) as Record<string, 'great' | 'bad'> : {};
  forceMoved(st, R);
  drawChat(st, 'morning', R);
  drawChat(st, 'slot', R, { slotGrade }, `slot:${uid}`);
  pulseLinkLife(st,R,'slot',members);
}

/** 개발자 도구: 지금 첫 멤버에게서 전화가 걸려 오게(하루 1통 제한은 무시). */
export function devCall(st: GameState, R: Rules): void {
  const m = st.members[0];
  if (!m) return;
  const ch = ensureChat(st);
  if (ch.day !== st.day) withRng(st, (rng) => newDay(st, ch, rng, R));
  const def = CHAT.calls.find((c) => c.id === 'call_cant_sleep')!;
  ch.callDay = st.day;
  ch.call = { id: `call${st.day}:${m.id}:dev${ch.seq++}`, member: m.id, script: def.id, at: absNow(st), status: 'ring', urgent: false, thread: null };
}

export type { ChatArc, ChatCall, ChatLine, ChatProfile, ChatState, ChatThread };

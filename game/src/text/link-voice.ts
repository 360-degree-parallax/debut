// 첫 팀 네 명의 호칭 · 말높이(PR #33 첫 팀 화법 V5.1 §07, handoff link-voice-v5.1.md). DEC-176: 관계 단계로 바꾸지 않음 — 플레이어 허용으로만.
// 규칙값은 config/rules.json linkVoice. 화면 · 브라우저 API 없음. 화법 같은 숨김 값을 읽지 않고 글자로도 내지 않음.
// 구분: 화자 · 실제 청자(매니저 / 멤버) · 채널 · 대면 여부 · 직접 부르기 / 제삼자에게 말하기.
import pairAddresses from '../../config/studio-addresses.json';
import persona from '../../data/link-voice.json';
import type { Rules } from '../core/config';
import type { GameState } from '../core/model';
import { jongOf } from './josa';

export interface AddressOption { text: string; w: number; when: string[] }
export interface LinkVoiceRules {
  firstTeam: string[];
  addressWeights: Record<string, AddressOption[]>;
  third: Record<string, { text: string; kin: boolean }>;
  toOlder: Record<string, '반말' | '해요'>;
  groupBanmalFrom: Record<string, { day: number; slot: string }>;
}

/** 사적 호칭 허용 범위(플레이어가 정함): none = 안 씀 · outside = 회사 밖에서만 · allowed = 늘. 철회는 none으로 돌림(관계 불이익 없음). */
export type CallPermit = 'none' | 'outside' | 'allowed';
/** 호칭 허용 · 반말 허용을 따로 기억(호칭과 반말은 따로 합의). GameState.addr 칸. */
export interface AddrPref { call: CallPermit; banmal: boolean }
export const DEFAULT_PREF: AddrPref = { call: 'none', banmal: false };
export const addrPref = (st: GameState, id: string): AddrPref => st.addr?.[id] ?? DEFAULT_PREF;
export function setAddrPref(st: GameState, id: string, p: Partial<AddrPref>): AddrPref {
  const next = { ...addrPref(st, id), ...p };
  (st.addr ??= {})[id] = next;
  return next;
}

export type Chan = 'dm' | 'group' | 'face' | 'official';
export type Tone = 'plain' | 'plea' | 'joy' | 'thanks' | 'apology' | 'serious';
export interface AddressCtx {
  channel: Chan;
  form: 'direct' | 'third';
  permit: CallPermit;
  outside: boolean; // 지금 회사 밖인가
  managerFemale: boolean;
  managerName: string | null; // 플레이어가 정한 이름(없으면 null)
  tone: Tone;
  /** 앞서 매니저가 「이름 + 씨」 장난을 쳤나(태건만 되받음) */
  teased?: boolean;
  /** 이번 발화에 호칭이 필요한가(이미 대화 중 · 단답 · 같은 답의 두 번째 말풍선이면 false) */
  need: boolean;
}
export const MGR = '매니저님';
export function normalizeManagerAddress(text: string): string {
  if (!text.includes('맨님')) return text;
  return text.replace(/(?:저희\s+)?맨님/g, MGR).replace(/매니저님(?:[\s,]+매니저님)+/g, MGR);
}

export const isFirstTeam = (id: string, R: Rules): boolean => R.linkVoice.firstTeam.includes(id);

/** 사적 호칭을 쓸 수 있나: 플레이어가 허용한 범위만 본다. 관계 단계로는 열지 않음(DEC-176). */
function privateAllowed(c: AddressCtx): boolean {
  if (c.channel === 'group' || c.channel === 'official') return false; // 단톡 · 공식 업무는 늘 매니저님
  if (c.permit === 'none') return false;
  if (c.permit === 'outside' && !c.outside) return false;
  return true;
}

/** 조건 낱말 하나가 지금 맞는가. */
function whenOk(w: string, c: AddressCtx): boolean {
  switch (w) {
    case 'name': return !!c.managerName;
    case 'face': return c.channel === 'face';
    case 'link': return c.channel === 'dm';
    case 'third': return c.form === 'third';
    case 'plea': return c.tone === 'plea' || c.tone === 'joy' || c.tone === 'thanks';
    default: return false;
  }
}
const render = (t: string, c: AddressCtx) => t.replace('{이름}', c.managerName ?? '');

/** 이번 발화에 쓸 수 있는 호칭 후보와 다시 맞춘 비중(합 1). 첫 팀이 아니거나 호칭 필요 없으면 빈 목록. */
export function addressOptions(id: string, c: AddressCtx, R: Rules): { text: string; p: number }[] {
  const L = R.linkVoice;
  if (!isFirstTeam(id, R) || !c.need) return [];
  const fallback = [{ text: MGR, p: 1 }];
  if (!privateAllowed(c) || !c.managerFemale) return fallback;
  const ok = (L.addressWeights[id] ?? []).filter((o) => o.when.every((w) => whenOk(w, c)));
  const sum = ok.reduce((a, o) => a + o.w, 0);
  if (!ok.length || sum <= 0) return fallback;
  return ok.map((o) => ({ text: render(o.text, c), p: o.w / sum }));
}

/** 고른 호칭 한 마디. '' = 생략. roll은 0 이상 1 미만(호출하는 쪽이 시드로 정함 — 여기서는 난수를 쓰지 않음). */
export function pickAddress(id: string, c: AddressCtx, R: Rules, roll: number): string {
  if (!isFirstTeam(id, R) || !c.need) return '';
  if (id === 'T02' && c.teased && c.channel !== 'group' && c.channel !== 'official' && c.tone !== 'serious' && c.managerName) return `${c.managerName} 씨`; // 앞선 장난에 대한 답으로만
  if (c.form === 'third') {
    const t = R.linkVoice.third[id];
    // 「우리 매니저님」 같은 말도 관계 단계가 아니라 플레이어의 호칭 허용으로만 엶(DEC-176). kin이면 허용 범위(회사 밖만 등)까지 따름.
    const permitted = t?.kin ? privateAllowed({ ...c, channel: c.channel === 'face' ? 'face' : 'dm' }) : c.permit !== 'none';
    if (t && c.managerFemale && c.channel !== 'official' && permitted) return t.text;
    return MGR;
  }
  const opts = addressOptions(id, c, R);
  let acc = 0;
  for (const o of opts) { acc += o.p; if (roll < acc) return o.text; }
  return opts[opts.length - 1]?.text ?? MGR;
}

/** 카드(voiceCard)가 쓰는 기본 호칭: 저장된 허용 범위만 보고 비중은 쓰지 않음(발화 쪽이 pickAddress로 고름). */
export function cardAddress(st: GameState, id: string, channel: Chan, R: Rules): string {
  const pref = addrPref(st, id);
  const c: AddressCtx = { channel, form: 'direct', permit: pref.call, outside: false, managerFemale: st.manager.gender === 'f', managerName: null, tone: 'plain', need: true };
  const o = addressOptions(id, c, R);
  return o.length === 1 ? o[0]!.text : MGR;
}

// ── 멤버끼리 ─────────────────────────────────────
const name1 = (n: string) => n.slice(-2); // 「진태건」 → 「태건」
export const firstName = (full: string): string => (full.length >= 3 ? name1(full) : full);
export const vocative = (n: string): string => n + (jongOf(n) === 0 ? '야' : '아');

export type PairCall = 'older' | 'younger' | 'same';
/** 나이로만 정한 방향: 청자가 화자보다 위면 older. 나이를 모르면 same. */
export function direction(speakerAge: number | null, listenerAge: number | null): PairCall {
  if (speakerAge === null || listenerAge === null || speakerAge === listenerAge) return 'same';
  return listenerAge > speakerAge ? 'older' : 'younger';
}

/** 멤버가 멤버를 부르는 말. 위면 「형」(여럿 · 단톡이면 「이름 형」), 아래면 「이름야/아」. 지칭은 「이름 형」 · 「이름」. */
export function callMember(listenerName: string, dir: PairCall, form: 'call' | 'refer', ambiguous: boolean): string {
  const n = firstName(listenerName);
  if (dir === 'older') return form === 'call' && !ambiguous ? '형' : `${n} 형`;
  return form === 'call' ? vocative(n) : n;
}

export type Level = '반말' | '해요';
// 이전 저장의 장면 기록은 유지한다. 형에게는 장면 시점과 무관하게 존대한다.
export function groupAgreement(st:GameState): boolean | undefined {
  const intro = st.opening?.t4;
  return intro?.script && !intro.skipped && !st.opening?.skipTips
    ? !!intro.flags?.['s:d4.group'] : undefined;
}
interface Moment { channel: Chan; day: number; slot: string; groupSeen?: boolean }
/** 실제 청자 한 명에게 쓸 수 있는 말높이는 한 가지다. */
export function levelTo(speaker: string, listener: string, dir: PairCall, R: Rules, moment?: Moment): { base: Level; allowed: Level[] } {
  const key = `${speaker}>${listener}`;
  const normal = dir === 'older' ? R.linkVoice.toOlder[key] ?? '해요' : '반말';
  const base = moment?.channel === 'group' && !groupBanmalOk(speaker,listener,moment.day,moment.slot,R,moment.groupSeen)
    ? '해요' : normal;
  return { base, allowed: [base] };
}
/** 장면 진행을 모르는 독립 대본만 시간표로 판정한다. */
export function groupBanmalOk(speaker: string, listener: string, day: number, slot: string, R: Rules, seen?: boolean): boolean {
  const key = `${speaker}>${listener}`;
  if (R.linkVoice.toOlder[key] === '해요') return false;
  const g = R.linkVoice.groupBanmalFrom[key];
  if (!g) return true;
  return seen ?? (day > g.day || (day === g.day && slot === g.slot));
}

// ── 글 검사(데이터 · AI 답 점검용) ─────────────────
export interface CastAge { id: string; name: string; age: number }
/** 한 줄의 호칭 위반 찾기: 아래가 위를 이름 + 야/아 · 씨로 부름, 위가 아래를 「형」으로 부름. 위반 설명 목록. */
export function addressViolations(speaker: string, text: string, cast: CastAge[]): string[] {
  const me = cast.find((x) => x.id === speaker);
  if (!me) return [];
  const bad: string[] = [];
  for (const o of cast) {
    if (o.id === speaker) continue;
    const n = firstName(o.name);
    const voc = new RegExp(`(?:^|[^가-힣])${n}[야아](?![가-힣])`);
    const ssi = new RegExp(`${n}\\s?씨`);
    const hyung = new RegExp(`${n}\\s?형`);
    if (o.age > me.age && voc.test(text)) bad.push(`${n} 호칭: 위 멤버를 이름으로 부름`);
    if (o.age > me.age && ssi.test(text)) bad.push(`${n} 호칭: 위 멤버에게 씨`);
    if (o.age < me.age && hyung.test(text)) bad.push(`${n} 호칭: 아래 멤버에게 형`);
  }
  return bad;
}

// ── AI 대화 지시문(모델은 아직 안 붙음 — 같은 판정을 쓸 수 있게 글만 만든다) ─────────
export interface AiGuideCtx extends Omit<AddressCtx, 'need' | 'form'> { day: number; slot: string; listener?: string }
/** 열린 방의 멤버 한 명용 지시문 줄. 호칭은 이번 발화에 허용된 것만(비중표 · 계정 · 내부 수치는 담지 않음). */
export function aiGuide(st: GameState, id: string, c: AiGuideCtx, R: Rules): string[] {
  const p = (persona.members as Record<string, { name: string; wants: string; avoid: string[] }>)[id];
  if (!p || !isFirstTeam(id, R)) return persona.common.map((l) => l.replace('@@나이@@', String(R.managerAge)));
  if (c.listener && isFirstTeam(c.listener,R) && c.listener !== id) {
    const listener = c.listener;
    const other = (persona.members as Record<string,{name:string}>)[listener]!;
    const dir = R.linkVoice.toOlder[`${id}>${listener}`] ? 'older' : 'younger';
    const groupSeen = groupAgreement(st);
    const level = levelTo(id,listener,dir,R,{...c,groupSeen}).base;
    const pair = pairAddresses[`${id}>${listener}` as keyof typeof pairAddresses];
    const call = pair?.[c.channel==='group' ? 'group' : 'direct'] || callMember(other.name,dir,'call',c.channel==='group');
    return [`${p.name}의 말로 ${other.name}에게 답한다. 부를 때는 ‘${call}’. ${level==='해요'?'해요체':'반말'}만 쓴다.`,
      ...persona.common.slice(1), p.wants, ...persona.limits];
  }
  const direct = addressOptions(id, { ...c, form: 'direct', need: true }, R).map((o) => o.text);
  const pref = addrPref(st, id);
  const lines = [
    ...persona.common.map((l) => l.replace('@@나이@@', String(R.managerAge))),
    `맡은 멤버: ${p.name}. ${p.wants}`,
    ...p.avoid,
    `매니저를 직접 부를 때 허용된 말: ${[...new Set(direct)].join(' · ')}. 호칭이 필요 없는 말은 생략한다.`,
    pref.banmal ? '매니저와 말을 놓기로 했다. 매니저에게는 반말만 쓴다.' : '매니저에게는 해요체를 쓴다.',
    ...persona.limits,
  ];
  return lines;
}

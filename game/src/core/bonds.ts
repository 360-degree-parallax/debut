// 멤버 프로필 놀이(DEC-092, con-05-character-schema §2-6 ①②④): 생일 사건 · 명단 프로필 화면 값 · 선물 · 좋아함/싫어함 알아내기.
// 화면 · 브라우저 API를 쓰지 않는다. 숨김 값(기질 · 화법 · 포텐 · 관계 숫자)은 profileView에 넣지 않는다.
// 좋아함 · 싫어함은 처음엔 숨김 — 선물 반응 · 채팅 힌트로 알아낸 것만 st.bonds.known에 적고 화면에 보인다.
// 값은 config/rules.json profile(가안), 글은 data/bonds.json(가안).
import bondsJson from '../../data/bonds.json';
import PARTY from '../../data/birthday.json';
import type { Rules } from './config';
import { buildEvent } from './effects';
import { applyEvent } from './events';
import { forceIncident } from './incidents';
import type { GameState } from './model';
import { GIFT_TAGS, giftReaction, profileOf } from './profile';
import { hashStr } from './rng';
import { render } from '../text/josa';
import { roleWords } from './team';

export interface ProfileRules {
  calendar: { startMonth: number; startDay: number; yearDays: number };
  midnight: { countMs: number; exactMs: number; autoMs: number };
  birthday: { fanCafeAfterDebut: boolean };
  gift: {
    cost: number; perDay: number; sameMemberDays: number;
    like: { rapport: number; mental: number }; plain: { rapport: number; mental: number }; dislike: { rapport: number; mental: number };
  };
}

/** 저장 칸(선택 — 저장 판 번호를 올리지 않음). 없으면 처음 쓸 때 만듦. */
export interface BondState {
  /** 알아낸 좋아함 · 싫어함(멤버 id → 낱말) */
  known: Record<string, { likes: string[]; dislikes: string[] }>;
  /** 생일 사건을 연 해(멤버 id → 해 번호). 한 해 한 번 */
  birthdays: Record<string, number>;
  /** 선물 기록(최근 것만) */
  gifts: { day: number; member: string; tag: string; r: -1 | 0 | 1 }[];
  /** 생일 「열두 시 정각」(DEC-232, birthday.ts) */
  party?: import('./birthday').PartyState;
}

const T = bondsJson as unknown as {
  birthday: { brief: string; fanPhoto: string; fanPost: string[] };
  gift: { like: string[]; plain: string[]; dislike: string[]; knowLike: string; knowDislike: string; plainNote: string };
  hint: { like: string; dislike: string };
  languages: Record<string, string>;
};

const P = (R: Rules): ProfileRules => R.profile;
const fill = (s: string, v: Record<string, string>) => render(s, v) ?? s.replace(/\{[^}]*\}/g, '');
const pickBy = <X>(xs: X[], key: string): X => xs[hashStr(key) % xs.length]!;

export function ensureBonds(st: GameState): BondState {
  return (st.bonds ??= { known: {}, birthdays: {}, gifts: [] });
}

// ── 달력: 게임 날짜 → 월 · 일(가안) ─────────────────
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** 게임 day → 몇 번째 해 · 월 · 일. 0일째 = rules profile.calendar 시작일. 한 해 = yearDays일(365일 달력에서 해 끝 하루를 건너뜀). */
export function dateOf(day: number, R: Rules): { year: number; month: number; date: number } {
  const C = P(R).calendar;
  const year = Math.floor(day / C.yearDays);
  let doy = (day - year * C.yearDays) + MONTH_DAYS.slice(0, C.startMonth - 1).reduce((a, b) => a + b, 0) + (C.startDay - 1);
  doy %= 365;
  let m = 0;
  while (doy >= MONTH_DAYS[m]!) { doy -= MONTH_DAYS[m]!; m++; }
  return { year, month: m + 1, date: doy + 1 };
}
export const dateText = (month: number, date: number) => `${month}월 ${date}일`;
/** 'MM-DD' → '3월 14일'. */
export function birthdayText(mmdd: string | null): string | null {
  const m = mmdd ? /^(\d{2})-(\d{2})$/.exec(mmdd) : null;
  return m ? dateText(Number(m[1]), Number(m[2])) : null;
}

/** 오늘 생일인 멤버(데뷔조 · 연습생만). */
export function birthdaysToday(st: GameState, R: Rules): string[] {
  const d = dateOf(st.day, R);
  const key = `${String(d.month).padStart(2, '0')}-${String(d.date).padStart(2, '0')}`;
  return st.members.filter((m) => profileOf(m.id)?.birthday === key).map((m) => m.id);
}

/**
 * 아침(game.ts, 하루가 바뀐 뒤): 오늘 생일인 멤버마다 단톡 사건(data/incidents.json birthday)을 열고 브리핑 한 줄.
 * 같은 해엔 한 번만(st.bonds.birthdays). 데뷔 뒤면 팬 생카(BUZZ · PULSE)도 — fan 콜백이 받음.
 * 돌려주는 값 = 브리핑 줄.
 */
export function birthdayMorning(st: GameState, R: Rules, fan?: (st: GameState, id: string, photo: string, text: string) => void): string[] {
  if (!st.members.length || (st.opening && (st.opening.stage === 'prologue' || st.opening.stage === 'select'))) return [];
  const b = ensureBonds(st);
  const { year, month, date } = dateOf(st.day, R);
  const lines: string[] = [];
  for (const id of birthdaysToday(st, R)) {
    if (b.birthdays[id] === year) continue;
    b.birthdays[id] = year;
    // 자정에 이미 보낸 해는 단톡 사건을 열지 않음(이중 보상 금지, DEC-232)
    const sent = b.party?.id === id && b.party.year === year && !!b.party.sent;
    if (!sent) forceIncident(st, 'birthday', [id]);
    const name = st.members.find((m) => m.id === id)?.name ?? '';
    lines.push(fill(sent ? PARTY.ui.brief : T.birthday.brief, { 이름: name, 날짜: dateText(month, date) }));
    const posted = typeof st.company.debutDay === 'number' && st.day >= st.company.debutDay;
    if (fan && (posted || !P(R).birthday.fanCafeAfterDebut)) {
      fan(st, id, fill(T.birthday.fanPhoto, { 이름: name }), fill(pickBy(T.birthday.fanPost, `${id}|${year}`), { 이름: name }));
    }
  }
  return lines;
}

// ── 알아낸 좋아함 · 싫어함 ─────────────────────────
export function knownOf(st: GameState, id: string): { likes: string[]; dislikes: string[] } {
  return st.bonds?.known[id] ?? { likes: [], dislikes: [] };
}

/** 낱말 하나를 알아냄. 실제 좋아함 · 싫어함에 있는 낱말만 적힘. 새로 알아냈으면 true. */
export function discover(st: GameState, id: string, kind: 'like' | 'dislike', tag: string): boolean {
  const p = profileOf(id);
  if (!p || !(kind === 'like' ? p.likes : p.dislikes).includes(tag)) return false;
  const b = ensureBonds(st);
  const k = (b.known[id] ??= { likes: [], dislikes: [] });
  const list = kind === 'like' ? k.likes : k.dislikes;
  if (list.includes(tag)) return false;
  list.push(tag);
  return true;
}

/**
 * 채팅 끼움 칸(chat.ts memberCond가 씀): 취미(날마다 하나) · 특기 · 고향 · 좋아함/싫어함 힌트(아직 모르는 것 먼저).
 * 프로필이 없는 멤버면 빈 사전(그 칸을 쓰는 틀은 안 뽑힘).
 */
export function profileVars(st: GameState, id: string): Record<string, string> {
  const p = profileOf(id);
  if (!p) return {};
  const k = knownOf(st, id);
  const out: Record<string, string> = {};
  if (p.hobbies.length) out['취미'] = p.hobbies[hashStr(`${id}|${st.day}`) % p.hobbies.length]!;
  if (p.specialty) out['특기'] = p.specialty;
  if (p.hometown) out['고향'] = p.hometown;
  const likes = [...p.likes.filter((x) => !k.likes.includes(x)), ...p.likes.filter((x) => k.likes.includes(x))];
  const dis = [...p.dislikes.filter((x) => !k.dislikes.includes(x)), ...p.dislikes.filter((x) => k.dislikes.includes(x))];
  if (likes[0]) out['좋아함'] = likes[0];
  if (dis[0]) out['싫어함'] = dis[0];
  return out;
}

/** 채팅 힌트 틀(id가 lk_ · dk_로 시작)을 읽으면 그 낱말을 알아냄. 돌려주는 값 = 새로 알아낸 줄(수첩 · 알림용). */
export function discoverFromChat(st: GameState): string[] {
  const out: string[] = [];
  for (const t of st.chat?.threads ?? []) {
    if (!t.read || !t.members[0]) continue;
    const kind = t.tpl.startsWith('lk_') ? 'like' : t.tpl.startsWith('dk_') ? 'dislike' : null;
    const tag = kind === 'like' ? t.vars['좋아함'] : kind === 'dislike' ? t.vars['싫어함'] : undefined;
    if (!kind || !tag) continue;
    if (discover(st, t.members[0], kind, tag)) {
      const name = st.members.find((m) => m.id === t.members[0])?.name ?? '';
      out.push(fill(kind === 'like' ? T.gift.knowLike : T.gift.knowDislike, { 이름: name, 선물: tag }));
    }
  }
  return out;
}

// ── 선물 ──────────────────────────────────────────
export type GiftBlock = '없는 멤버' | '없는 선물' | '오늘 다 씀' | '며칠 뒤' | '잔고';

/** 지금 이 멤버에게 선물할 수 없는 까닭(되면 null). */
export function giftBlock(st: GameState, id: string, R: Rules, tag?: string): GiftBlock | null {
  const G = P(R).gift;
  if (!st.members.some((m) => m.id === id) || !profileOf(id)) return '없는 멤버';
  if (tag !== undefined && !GIFT_TAGS.includes(tag)) return '없는 선물';
  const gifts = st.bonds?.gifts ?? [];
  if (gifts.filter((g) => g.day === st.day).length >= G.perDay) return '오늘 다 씀';
  if (gifts.some((g) => g.member === id && g.day > st.day - G.sameMemberDays)) return '며칠 뒤';
  if (st.company.balance < G.cost) return '잔고';
  return null;
}

export interface GiftResult { r: -1 | 0 | 1; text: string; learned: string | null }

/** 선물하기: 돈이 나가고 반응(+1 · 0 · −1)대로 라포 · 멘탈. 좋아함 · 싫어함이면 그 낱말을 알아냄. */
export function giveGift(st: GameState, id: string, tag: string, R: Rules): GiftResult | GiftBlock {
  const block = giftBlock(st, id, R, tag);
  if (block) return block;
  const G = P(R).gift;
  const p = profileOf(id)!;
  const r = giftReaction(p, tag);
  const fx = r > 0 ? G.like : r < 0 ? G.dislike : G.plain;
  const evId = `gift:d${st.day}:${id}:${tag}`;
  const ev = buildEvent(st, { id: evId, day: st.day, minute: st.minute, kind: 'gift' }, { 'm.rapport': fx.rapport, 'm.mental': fx.mental }, { members: [id], scale: 1 }, R);
  ev.deltas.push({ kind: 'company', key: 'balance', by: -G.cost, cat: '선물' });
  applyEvent(st, ev, R);
  const b = ensureBonds(st);
  b.gifts.push({ day: st.day, member: id, tag, r });
  if (b.gifts.length > 40) b.gifts.splice(0, b.gifts.length - 40);
  const name = st.members.find((m) => m.id === id)?.name ?? '';
  const v = { 이름: name, 선물: tag };
  const text = fill(pickBy(r > 0 ? T.gift.like : r < 0 ? T.gift.dislike : T.gift.plain, evId), v);
  let learned: string | null = null;
  if (r !== 0 && discover(st, id, r > 0 ? 'like' : 'dislike', tag)) learned = fill(r > 0 ? T.gift.knowLike : T.gift.knowDislike, v);
  st.log.push({ day: st.day, minute: st.minute, eventId: evId, text: `${name}에게 선물(${tag}). ${text}` });
  return { r, text, learned: learned ?? (r === 0 ? T.gift.plainNote : null) };
}

// ── 명단 프로필 화면(숨김 값 없음) ─────────────────
export interface ProfileView {
  id: string;
  name: string;
  age: number | null;
  birthday: string | null; // '3월 14일'
  hometown: string | null;
  languages: string[]; // '한국어' 등
  height: number | null;
  hobbies: string[];
  specialty: string | null;
  origin: string | null;
  concept: string[]; // 컨셉 칩 2개(방송 이미지 · 회사 포지션)
  likes: string[]; // 알아낸 것만
  dislikes: string[]; // 알아낸 것만
  roles: string[]; // 팀 역할(DEC-095 역할 회의로 정함). 아직이면 빈 배열
}

export function profileView(st: GameState, id: string): ProfileView | null {
  const m = st.members.find((x) => x.id === id);
  const p = profileOf(id);
  if (!m || !p) return null;
  const k = knownOf(st, id);
  return {
    id, name: m.name, age: m.age, birthday: birthdayText(p.birthday), hometown: p.hometown,
    languages: (p.languages ?? []).map((l) => T.languages[l] ?? l), height: p.height,
    hobbies: [...p.hobbies], specialty: p.specialty, origin: p.origin, concept: [...p.concept],
    likes: [...k.likes], dislikes: [...k.dislikes], roles: roleWords(st, id),
  };
}

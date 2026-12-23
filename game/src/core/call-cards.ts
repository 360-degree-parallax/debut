// DEC-216 전화 카드: 내가 해 온 일(오늘 활동 · 매니저 능력)이 답 카드가 됨. 화면 · DOM 없음.
// 글은 data/call-cards.json. 「(자리글)」이 남은 카드는 만들지 않음(게임에 안 나옴).
import table from '../../data/call-cards.json';
import type { ChatCall } from './chat-model';
import type { Reply } from './chat';
import type { Rules } from './config';
import { skillLevel, SKILL_NAME } from './manager';
import type { GameState, SkillId } from './model';

export type CardCat = 'solo' | 'pair' | 'team' | 'content' | 'outside' | 'rest';
/** 폰 화면에 채울 그림: 경로 · 얼굴 위치(0~1) · 그림 크기. */
export type ArtCrop = [string, number, number, number];
type Words = { label: string; reply: Record<string, string>; byScript?: Record<string, Record<string, string>> };
export interface CardTable { ui: Record<'today' | 'yesterday' | 'level' | 'locked' | 'more' | 'longer' | 'hang' | 'later' | 'decline' | 'answer' | 'lateNote', string>; art: Record<string, [ArtCrop, ArtCrop, ArtCrop]>; activity: Record<string, Words>; ability: Record<string, Words> }
export const CARD_TEXT = table as unknown as CardTable;
export const PLACEHOLDER = '(자리글)';
const real = (t: string | undefined): t is string => !!t && !t.includes(PLACEHOLDER);
const fill = (t: string, v: Record<string, string | number>) => t.replace(/\{([^}]+)\}/g, (_, k: string) => String(v[k] ?? ''));

export type CallCard =
  | { id: string; kind: 'activity'; label: string; tag: string; task: string; approach?: string; members: string[]; duo?: { with: string; video?: true }; today: boolean; title: string; reply: Reply; key: string }
  | { id: string; kind: 'ability'; label: string; tag: string; skill: string; reply: Reply }
  | { id: string; kind: 'locked'; tag: string; skill: string; need: number; have: number };

// 카드 글의 뜻과 맞는 일만 카드가 됨. 병원 · 회식 · 휴가 · 여행 · 협상 · 사무 · 레슨 · 라이브 방송 등은 내지 않음.
const REST = ['sched_rest', 'rest_dorm', 'rest_one'];
const OUTSIDE = ['field_escort', 'field_shoot', 'ad_small', 'variety_solo', 'fan_meeting', 'concert_door', 'train_open'];
const PRACTICE = ['train_solo', 'train_joint', 'train_team4', 'train_drill', 'train_variety', 'practice_group', 'song_rehearsal'];
const WHOLE = ['practice_group', 'train_team4'];

/** 업무 → 여섯 갈래(혼자 · 둘이 · 넷이 · 콘텐츠 · 밖에서 · 쉬기). 카드가 되지 않는 일은 null. */
export function cardCat(task: string, approach: string | undefined, members: number): CardCat | null {
  if (REST.includes(task)) return 'rest';
  if (task === 'pr_fan') return approach === 'live' ? null : 'content';
  if (task === 'train_variety' && approach === 'camera') return 'content';
  if (OUTSIDE.includes(task)) return 'outside';
  if (!PRACTICE.includes(task)) return null;
  if (WHOLE.includes(task) || members >= 3) return 'team';
  return members === 2 ? 'pair' : 'solo';
}

interface Done { cat: CardCat; task: string; approach?: string; title: string; members: string[]; duo?: { with: string; video?: true }; direct: boolean; order: number }
function doneOn(st: GameState, member: string, day: number): Done[] {
  const out: Done[] = [];
  (st.studio?.receipts ?? []).forEach((r, order) => {
    if (r.day !== day) return;
    const direct = r.members.includes(member) || r.task === 'practice_group';
    const side = direct ? undefined : r.parallel?.[member];
    if (!direct && !side) return;
    // 둘이 연습은 한 사람씩 영수증이 남으므로 짝 표시를 보고 둘이 한 것으로 셈
    const duo = direct ? r.duo : undefined;
    const cat = direct ? cardCat(r.task, r.approach ?? undefined, duo ? Math.max(2, r.members.length) : r.members.length) : side === 'rest' || side === 'phone' ? 'rest' : 'solo';
    if (cat) out.push({ cat, task: direct ? r.task : side === 'rest' || side === 'phone' ? 'rest_dorm' : 'train_solo', approach: direct ? r.approach ?? undefined : side, title: r.title, members: r.members, duo, direct, order });
  });
  // 직접 한 것 먼저, 그 안에서 가장 늦은 것
  return out.sort((a, b) => Number(b.direct) - Number(a.direct) || b.order - a.order);
}

/** 이 통화가 카드 손을 쓰나: 다섯 가지 일상 전화만(급한 전화 · 첫 주 대본 · LINK 관계 전화는 아님). */
export const cardCall = (c: ChatCall, R: Rules): boolean => !c.urgent && !!R.callCards.skillByScript[c.script];

function activityCard(st: GameState, c: ChatCall, R: Rules): CallCard | null {
  const today = Math.floor(c.at / 1440);
  let day = today;
  let list = doneOn(st, c.member, day);
  // 자정이 지나 아침에 온 전화는 전날 한 것
  if (!list.length && c.at % 1440 < 720) list = doneOn(st, c.member, --day);
  const log = st.chat?.cardLog ?? [];
  for (const d of list) {
    const key = `${c.member}:${d.cat}`;
    if (log.some((x) => x.key === key && st.day - x.day < R.callCards.repeatDays)) continue;
    const words = CARD_TEXT.activity[d.cat];
    const say = words?.reply[c.member];
    if (!words || !real(words.label) || !real(say)) continue;
    // 활동 이름 · 그림은 화면이 블록 이름으로 고침(week-blocks를 여기서 부르면 순환 참조)
    const today_ = day === today;
    return { id: `act:${d.cat}`, kind: 'activity', label: words.label, tag: fill(today_ ? CARD_TEXT.ui.today : CARD_TEXT.ui.yesterday, { 업무: d.title }),
      task: d.task, approach: d.approach, members: d.members.length ? d.members : [c.member], duo: d.duo, today: today_, title: d.title, key,
      reply: { id: `act:${d.cat}`, label: words.label, say, tone: 'warm', rel: R.callCards.activity.rel, eff: R.callCards.activity.eff } };
  }
  return null;
}

/** 나이 순(위가 형). 준희의 중재 대답은 상대를 「형」이라 부르므로 형일 때만 맞음. */
const AGE = ['T02', 'T01', 'T03', 'T20'];
const senior = (other: string | undefined, me: string) => !!other && AGE.indexOf(other) >= 0 && AGE.indexOf(other) < AGE.indexOf(me);
function abilityWords(skill: string, c: ChatCall): { label: string; say: string } | null {
  if (skill === 'mediate' && c.member === 'T20' && !senior(c.other, c.member)) return null;
  const w = CARD_TEXT.ability[skill];
  const say = w?.byScript?.[c.script]?.[c.member] ?? w?.reply[c.member];
  return w && real(w.label) && real(say) ? { label: w.label, say } : null;
}
/** 잠긴 카드로 약속해도 되는가: 그 능력 카드의 글이 이 멤버에게 실제로 있는가(어느 전화에서든). */
function promised(skill: string, c: ChatCall, R: Rules): boolean {
  return Object.entries(R.callCards.skillByScript).some(([script, id]) => id === skill && !!abilityWords(skill, { ...c, script, other: AGE[0] }));
}

/** 지금 손에 더해지는 카드(기본 답 두 장 뒤). 활동 → 능력 → 잠긴 순. */
export function callCards(st: GameState, c: ChatCall, R: Rules): CallCard[] {
  if (!cardCall(c, R)) return [];
  const out: CallCard[] = [];
  const act = activityCard(st, c, R);
  if (act) out.push(act);
  const mine = R.callCards.skillByScript[c.script]!;
  const need = R.callCards.need;
  const tag = (skill: string) => fill(CARD_TEXT.ui.level, { 축: SKILL_NAME[skill] ?? skill, n: need });
  const words = abilityWords(mine, c);
  if (words && skillLevel(st, mine, R) >= need) {
    out.push({ id: `skill:${mine}`, kind: 'ability', label: words.label, tag: tag(mine), skill: mine,
      reply: { id: `skill:${mine}`, label: words.label, say: words.say, tone: 'warm', skill: mine as SkillId, rel: R.callCards.ability.rel, eff: R.callCards.ability.eff } });
  }
  const others = [...new Set([mine, ...Object.values(R.callCards.skillByScript)])];
  const next = others.find((id) => skillLevel(st, id, R) < need && promised(id, c, R));
  if (next) out.push({ id: `locked:${next}`, kind: 'locked', tag: tag(next), skill: next, need, have: skillLevel(st, next, R) });
  return out.slice(0, Math.max(0, R.callCards.max - 2));
}

/** 카드 하나의 답(기본 답 말고). 잠긴 카드는 답이 없음. */
export function cardReply(st: GameState, c: ChatCall, id: string, R: Rules): { reply: Reply; card: CallCard & { kind: 'activity' | 'ability' } } | null {
  const card = callCards(st, c, R).find((x) => x.id === id);
  return card && card.kind !== 'locked' ? { reply: card.reply, card } : null;
}

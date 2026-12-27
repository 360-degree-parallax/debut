// 데뷔 전 HOME(DEC-247)의 계산: 앞에 설 멤버 · 말풍선 글 · 칸의 「오르는 것」과 오늘 늘어난 값.
// 화면 · DOM 없음. 읽기만 한다(고르기 setFront만 선택 칸 하나를 씀). 난수를 쓰지 않는다. 숨김 값은 읽지 않는다.
import TEXT from '../../data/home-sun.json';
import type { Rules } from '../core/config';
import type { ChatLine, ChatThread } from '../core/chat-model';
import { arrived, linkOpen, profileOf } from '../core/chat';
import { previewOrder } from '../core/hand';
import { SKILL_LABEL } from '../core/labels';
import type { GameState, ResultCard, SlotId } from '../core/model';
import { displayChange } from '../core/points';
import { participants, type Job } from '../core/studio';
import { render } from '../text/josa';

export const SUN_TEXT = TEXT;
export interface SunJob { task: string; approach: string; members: string[] }

/** 앞에 설 멤버 고르기. 빈 값 = 자동. */
export function setFront(s: GameState, id: string): void {
  if (id && s.members.some((m) => m.id === id)) s.homeFront = id;
  else delete s.homeFront;
}

/** 말로 온 것(사진 · 음성 · 알림 · 지운 메시지 제외)인지, 그리고 톡으로 온 것인지. */
const isTalk = (l: ChatLine) => !l.kind || l.kind === 'photo' || l.kind === 'voice';
interface Said { from: string; at: number; text: string; speech: boolean; room: string; wait: boolean }
/** 지금까지 실제로 도착한 멤버의 톡(LINK가 잠겨 있으면 없음). */
function said(s: GameState, R: Rules): Said[] {
  if (!linkOpen(s, R)) return [];
  const member = new Set(s.members.map((m) => m.id));
  const out: Said[] = [];
  // 대화 중간의 대답은 앞뒤를 모르면 뜻이 안 통함: 말풍선에는 매니저가 답하기 전의 말(먼저 건 말)만 씀
  for (const t of (s.chat?.threads ?? []) as ChatThread[]) {
    if (t.kind === 'call' || t.kind === 'junk' || t.room === 'junk' || !arrived(s, t)) continue;
    let answered = false;
    for (const l of t.lines) {
      if (l.from === 'manager') answered = true;
      if (!member.has(l.from) || !isTalk(l) || !arrived(s, l)) continue;
      out.push({ from: l.from, at: l.at, text: l.text, speech: !l.kind && !answered, room: t.room, wait: t.status === 'wait' });
    }
  }
  for (const m of s.inbox) {
    const at = m.day * 1440 + m.minute;
    if ((m.channel !== 'dm' && m.channel !== 'group') || !member.has(m.from) || !arrived(s, { at })) continue;
    out.push({ from: m.from, at, text: m.text, speech: true, room: m.channel === 'group' ? 'group' : m.from, wait: false });
  }
  return out.sort((a, b) => a.at - b.at);
}

/**
 * 앞에 설 멤버: 고른 사람(팀에 있을 때) → 오늘 가장 최근에 톡을 보낸 사람 → 오늘 업무를 하는 사람을 날마다 돌아가며.
 * jobIds = 오늘 업무의 멤버.
 */
export function frontMember(s: GameState, R: Rules, jobIds: string[]): string {
  if (s.homeFront && s.members.some((m) => m.id === s.homeFront)) return s.homeFront;
  const last = said(s, R).filter((x) => Math.floor(x.at / 1440) === s.day).at(-1);
  if (last) return last.from;
  const working = s.members.filter((m) => jobIds.includes(m.id));
  const pool = working.length ? working : s.members;
  return pool[s.day % pool.length]?.id ?? '';
}

/** 두 줄 안에 들어오는 길이. */
const SHORT = 40;
export interface Speech { text: string; /** 누르면 갈 대화방(상태 메시지는 그 멤버 방, LINK가 잠겼으면 없음) */ room?: string; wait: boolean }
/** 앞말에 기대는 첫머리(「이번엔 받을게요」 · 「그럼요」). */
const LEANS = /^(이번|그럼|그래|그거|그건|그게|거기|근데|그리고|아까|저도|네[\s,.!]|넵|아니|맞아)/;
/** 따로 떼어 읽어도 뜻이 통하는 말인지. */
const alone = (t: string) => t.length >= 5 && t.length <= SHORT && !t.includes('\n') && /[가-힣]{2}/.test(t) && !LEANS.test(t);
/** 말풍선: 그 멤버가 먼저 건 짧은 톡(오늘 온 것 먼저, 앞뒤 없이 읽히는 것) → 프로필 상태 메시지 → 없음. */
export function frontSpeech(s: GameState, R: Rules, id: string): Speech | null {
  const mine = said(s, R).filter((x) => x.from === id && x.speech && alone(x.text));
  const pick = mine.filter((x) => Math.floor(x.at / 1440) === s.day).at(-1) ?? mine.at(-1);
  if (pick) return { text: pick.text, room: pick.room, wait: pick.wait };
  const status = profileOf(s, id)?.status?.trim();
  return status ? { text: status, room: linkOpen(s, R) ? id : undefined, wait: false } : null;
}

/** 「넷」 · 「승재」 · 「승재·태건」. */
export function whoLabel(s: GameState, ids: string[]): string {
  const mine = s.members.filter((m) => ids.includes(m.id));
  if (mine.length > 1 && mine.length === s.members.length) return (TEXT.count as Record<string, string>)[String(mine.length)] ?? '';
  return mine.map((m) => m.name.slice(1)).join('·');
}

/** 아침 칸의 한 줄: 이 업무에서 오르는 것(값은 말하지 않고 방향만). */
export function growLine(s: GameState, R: Rules, job: SunJob, slot: SlotId): string {
  const pv = previewOrder(s, job, R, slot);
  if (!pv) return '';
  const who = whoLabel(s, participants(s, job as Job));
  const names = TEXT.names as Record<string, string>;
  const up = pv.effects.find((e) => e.hi > 0 && names[e.key]);
  const what = pv.grows[0] ? SKILL_LABEL[pv.grows[0]] : up ? names[up.key]! : '';
  if (!what) return '';
  const tpl = pv.grows[0] ? (who ? TEXT.grows : TEXT.growsAlone) : who ? TEXT.ups : TEXT.upsAlone;
  return render(tpl, { 이름: who, 특기: what }) ?? '';
}

export interface SlotGain { label: string; value: string }
const num = (n: number) => `${n > 0 ? '+' : ''}${(Math.round(n * 10) / 10).toLocaleString('ko-KR')}`;
/** 그 칸의 오늘 업무 결과에 실제로 적힌 값 중 가장 크게 늘어난 것(실력 먼저). 없으면 null. */
export function slotGain(s: GameState, R: Rules, slot: SlotId): SlotGain | null {
  const half = (c: ResultCard): SlotId => c.slot ?? (c.minute <= R.dayStartMinute + R.hand.slotMinutes.am ? 'am' : 'pm');
  const cards = s.results.filter((c) => c.day === s.day && (c.work || c.slot) && half(c) === slot);
  const skills = Object.values(SKILL_LABEL) as string[];
  const bySkill = new Map<string, { sum: number; ids: Set<string> }>();
  const other = new Map<string, { sum: number; ids: Set<string> }>();
  for (const c of cards) for (const ch of c.changes) {
    if (ch.by <= 0) continue;
    const m = s.members.find((x) => ch.label.startsWith(`${x.name} `));
    const what = m ? ch.label.slice(m.name.length + 1) : ch.label;
    const map = m && skills.includes(what) ? bySkill : Object.values(TEXT.names).includes(what) ? other : null;
    if (!map) continue;
    const row = map.get(what) ?? { sum: 0, ids: new Set<string>() };
    row.sum += displayChange(ch, R);
    if (m) row.ids.add(m.id);
    map.set(what, row);
  }
  const top = (map: typeof bySkill) => [...map].filter(([, v]) => Math.round(v.sum * 10) > 0).sort((a, b) => b[1].sum - a[1].sum)[0];
  const best = top(bySkill) ?? top(other);
  if (!best) return null;
  return { label: [whoLabel(s, [...best[1].ids]), best[0]].filter(Boolean).join(' '), value: num(best[1].sum / Math.max(1, best[1].ids.size)) };
}

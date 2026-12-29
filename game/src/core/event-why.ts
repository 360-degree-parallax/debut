import { reach } from './reach';
// 툴에서 만든 이벤트(e.…)가 왜 나왔고 왜 아직 안 나왔는가. 읽기만 한다. 만드는 사람용이라 src/dev에서만 불러온다.
// 판정은 게임이 쓰는 함수를 그대로 부른다. 여기에 규칙을 다시 적지 않는다.
import days from '../../data/event-days.json';
import { josa } from '../text/josa';
import { ringing, liveCall } from './chat';
import { RULES, type Rules } from './config';
import { AT, bondDay, close, delivering, deliverEvents, lastSend, placeOf, ready, roomOf, sendBlock, timeTo, type Place, type SendBlock, type Spot } from './event-run';
import { NAMES } from './event-edits';
import { baseId } from './event-expand';
import { hasBlocking } from './incidents';
import { LEVEL_LABEL, REL_LABEL, SKILL_LABEL, STATE_LABEL } from './labels';
import { won } from './ledger';
import { APT_NAME, SKILL_NAME } from './manager';
import type { GameState } from './model';
import { points } from './points';
import { DB, eventOf, read, type Cond, type EventDef } from './stat';
import { check, has } from './story-mark';
import { tutPick } from './tutscene';
import { aheadOf, heldAt, slotNow, weekly, weeklyScenes } from './weekly-prologue';

export type State = '예정' | '조건 미충족' | '대기' | '진행 중' | '완료' | '만료' | '취소';
/** state가 '예정'이고 reasons가 비었으면 지금 바로 나온다. day = 본 날 · 놓인 날 · 마지막 날(0 = 1주차 월요일) */
export interface Why { state: State; reasons: string[]; day?: number }

const table = days.scenes as Record<string, Place>;
export const dayText = (d: number): string => `${Math.floor(d / 7) + 1}주차 ${'월화수목금토일'[d % 7]}요일`;
export const clockText = (m: number): string => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
export const SPOT_TEXT: Record<Spot, string> = { morning: '아침', start: '연습 시작', noon: '점심', end: '연습 끝', night: '밤', side: '밤 덤' };
/** 배치 표의 분(글로 안 적었으면 칸의 시각) */
export const minuteOf = (p: Place): number => {
  const [h, m] = (p.time ?? '').split(':').map(Number);
  return p.time ? h! * 60 + (m ?? 0) : AT[p.spot];
};
export const titleOf = (id: string): string => {
  const bare = id.replace(/^TUT\//, ''), t = eventOf(id)?.title ?? DB.events[id]?.title ?? table[baseId(bare)]?.title ?? bare;
  const who = id.split('@')[1];
  return who ? `${t}(${NAMES[who] ?? who})` : t;
};

// ── 조건을 한국어로 ──
const LABEL: Record<string, string> = { ...LEVEL_LABEL, ...REL_LABEL, ...STATE_LABEL, ...SKILL_LABEL, ...APT_NAME, popularity: '인기', fandom: '팬덤', opinion: '여론', balance: '자금' };
const whoText = (s: GameState, who: string) => (who === 'team' ? '팀' : who === 'manager' ? '매니저' : who === 'company' ? '회사'
  : s.members.find((m) => m.id === who)?.name ?? NAMES[who] ?? who);
const statText = (s: GameState, who: string, k: string) => k === 'teamLevel' ? LABEL[k]! : `${whoText(s, who)}의 ${DB.stats[k]?.name ?? (who === 'manager' && k in SKILL_NAME ? SKILL_NAME[k]! + ' 경험' : LABEL[k] ?? k)}`;
const num = (k: string, v: number) => DB.stats[k]?.type === 'flag' ? (Math.round(v) ? '켜짐' : '꺼짐')
  : k === 'teamLevel' ? String(Math.floor(v * 100) / 100) // 39.75를 40으로 올려 적지 않는다
  : k === 'balance' ? won(v) : (k in SKILL_LABEL && !DB.stats[k] ? points(v, RULES) : Math.round(v)).toLocaleString('ko-KR');
const answerText = (ev: string, ans: string) => eventOf(ev)?.cmds.flatMap((c) => (c.c === 'ask' ? c.opts : [])).find((o) => o.id === ans)?.label ?? ans;
const CMP = { '>': '보다 커야', '>=': ' 이상이어야', '=': '과 같아야', '!=': '과 달라야', '<=': ' 이하여야', '<': '보다 작아야' };
/** 안 맞은 조건만. 맞으면 빈 목록 */
const far = (s: GameState, d: EventDef): string[] => [
  ...(close(s, d) ? [] : [`${whoText(s, d.bond!.who)}${josa(whoText(s, d.bond!.who), '과/와')}의 관계가 ${d.bond!.stage}단계가 되어야 해요`]),
  ...(!d.bond ? [] : s.day < bondDay(s) ? [`관계 이야기는 ${dayText(bondDay(s))}부터 나와요`] : s.bondScenes?.pending ? ['다른 관계 장면을 먼저 봐야 해요'] : []),
];
function unmet(s: GameState, c: Cond | undefined): string[] {
  if (!c || check(s, c)) return [];
  if ('all' in c) return c.all.flatMap((x) => unmet(s, x));
  if ('any' in c) return [`다음 가운데 하나는 맞아야 해요: ${c.any.map((x) => unmet(s, x).join(', ')).join(' / ')}`];
  if ('during' in c) return [s.day < c.during.day ? dayText(c.during.day) + '부터 가능해요' : dayText(c.during.until) + '에 기간이 끝났어요'];
  if ('ev' in c) {
    const t = `「${titleOf(c.ev)}」`;
    if (c.ans !== undefined) return [c.not ? `${t}에서 「${answerText(c.ev, c.ans)}」를 고르면 안 나와요` : `${t}에서 「${answerText(c.ev, c.ans)}」를 골라야 해요`];
    return [c.not ? `${t}${josa(titleOf(c.ev), '을/를')} 본 뒤에는 안 나와요` : `${t}${josa(titleOf(c.ev), '을/를')} 먼저 봐야 해요`];
  }
  if ('in' in c) { const n = whoText(s, c.in); return [`${n}${josa(n, '이/가')} 팀에 ${c.not ? '없어야' : '있어야'} 해요`]; }
  const name = statText(s, c.who, c.stat), v = read(s, c.who, c.stat);
  if (v === undefined) return [`${name} 값이 없어요(팀에 없는 멤버예요)`];
  const now = ` (지금 ${num(c.stat, v)})`;
  if ('grade' in c) return [`${name} ${c.grade}등급 · ${num(c.stat, reach(s.day, c))} 이상이어야 해요${now}`];
  if ('cmp' in c) {
    const w = read(s, c.to.who, c.to.stat);
    return [`${name} 값이 ${statText(s, c.to.who, c.to.stat)}${w === undefined ? '' : `(${num(c.to.stat, w)})`}${CMP[c.cmp]} 해요${now}`];
  }
  if (DB.stats[c.stat]?.type === 'flag') return [`${name} 값이 ${(c.min ?? 0) >= 1 !== !!c.not ? '켜져' : '꺼져'} 있어야 해요${now}`];
  const lo = c.min === undefined ? '' : num(c.stat, c.min), hi = c.max === undefined ? '' : num(c.stat, c.max);
  const range = lo && hi ? (lo === hi ? lo : `${lo}~${hi}`) : lo ? `${lo} 이상` : `${hi} 이하`;
  return [`${name} 값이 ${range}${c.not ? '가 아니어야' : lo && hi ? '여야' : lo ? '이어야' : '여야'} 해요${now}`];
}

const BLOCK: Record<Exclude<SendBlock, '' | 'asking' | 'member'>, string> = {
  link: 'LINK가 아직 안 열렸어요', invite: '첫 단톡 초대를 아직 안 읽었어요', closed: '닫힌 LINK 방이에요', feed: 'PULSE가 아직 안 열렸어요',
};

function send(s: GameState, R: Rules, id: string, p: Place | undefined, due: boolean, dry: () => GameState): Why {
  const d = eventOf(id)!, day = p?.day, wait = (...reasons: string[]): Why => ({ state: '대기', reasons, ...(day === undefined ? {} : { day }) });
  if (!due && p && !timeTo(s, p)) return { state: '예정', day: day!, reasons: [s.day < day! ? `아직 그날이 아니에요(${dayText(day!)})` : `${clockText(minuteOf(p))}이 되어야 가요`] };
  if (!delivering(s)) return wait(weekly(s) ? '첫 만남을 마치기 전에는 아무것도 오지 않아요' : '주 단위로 진행하는 판에서만 나와요');
  const room = roomOf(d), name = room === 'group' ? '단톡' : `${whoText(s, room)} 방`, block = sendBlock(s, R, id, d);
  if (block === 'asking') return wait(`${name}에 답하지 않은 말이 있어요. 답한 뒤에 가요`);
  if (block) {
    // 막힌 동안에는 대기열에 안 들어가서, 날이 놓인 것은 마지막 날이 지나면 사라진다
    const lost = !due && day !== undefined ? [`${dayText(lastSend(p!)!)}까지 안 풀리면 가지 않고 사라져요`] : [];
    return wait(block === 'member' ? `${whoText(s, room)}의 LINK 방이 없어요` : BLOCK[block], ...lost);
  }
  if (due && s.story?.seen[id] === s.day) return wait('오늘 이미 한 번 갔어요. 내일 다시 가요');
  // 앞선 차례가 먼저 가서 막는 경우는 사본에 실제로 보내 봐야 안다
  const after = dry();
  if (after.story?.runs[id] || after.story?.seen[id] !== undefined && !after.story.due.includes(id)) return { state: '예정', reasons: [], day: s.day };
  const first = after.chat?.threads.slice(s.chat?.threads.length ?? 0).find((t) => t.tpl.startsWith('ev:') && t.room === room);
  return wait(first ? `${name}에 「${titleOf(first.tpl.slice(3))}」${josa(titleOf(first.tpl.slice(3)), '이/가')} 먼저 가요. 답한 뒤에 가요` : '이번 차례에는 가지 않아요');
}

function scene(s: GameState, R: Rules, id: string, p: Place | undefined, due: boolean): Why {
  const day = p?.day, wait = (...reasons: string[]): Why => ({ state: '대기', reasons, ...(day === undefined ? {} : { day }) });
  const soon = (...reasons: string[]): Why => ({ state: '예정', reasons, day: day !== undefined && day > s.day ? day : s.day });
  if (!weekly(s)) return wait('주 단위로 진행하는 판에서만 나와요');
  if (!due && p) {
    if (p.send) return wait('LINK · 메일 자리에 놓인 장면이라 게임이 내지 않아요');
    if (day !== undefined && s.day < day) return soon(`아직 그날이 아니에요(${dayText(day)})`);
    if (p.spot === 'morning' && slotNow(s) === 'night') return { state: '예정', reasons: ['다음 날 아침에 나와요'], day: s.day + 1 };
    if (heldAt(s, p.spot).includes(id)) {
      const ahead = aheadOf(s, p.spot, id);
      return wait(...ahead.map((a) => `같은 시간대(${SPOT_TEXT[p.spot]})에 ${a.who.map((w) => whoText(s, w)).join(' · ')}의 다른 장면 「${titleOf(a.id)}」${josa(titleOf(a.id), '이/가')} 먼저예요`));
    }
    if (p.spot !== 'morning' && slotNow(s) === 'morning') return soon(p.spot === 'night' || p.spot === 'side' ? '밤에 나와요' : `${SPOT_TEXT[p.spot]} 때나 밤에 나와요`);
  }
  if (!['morning', 'queue', 'night'].includes(s.phase)) return soon('일과가 흐르는 중이에요. 다음에 멈출 때 나와요');
  const pick = tutPick(s, R, slotNow(s));
  if (pick?.id === id) return soon();
  if (pick) return soon(`「${titleOf(pick.id)}」 장면을 먼저 읽어요`);
  if (hasBlocking(s)) return wait('급한 일을 먼저 처리해야 해요');
  if (ringing(s) || liveCall(s)) return wait('걸려 온 전화를 먼저 받아야 해요');
  return wait(weeklyScenes(s, slotNow(s)).includes(id) ? '지금은 장면이 나오지 않는 때예요' : '이번 차례에는 나오지 않아요');
}

function one(s: GameState, R: Rules, id: string, dry: () => GameState): Why {
  const d = eventOf(id);
  if (!d) return { state: '취소', reasons: ['지웠거나 없는 이벤트예요'] };
  if (s.story?.runs[id]) return { state: '진행 중', reasons: [d.kind === 'LINK' ? '답을 기다리고 있어요' : '읽는 중이에요'] };
  const due = !!s.story?.due.includes(id), seen = s.story?.seen[id];
  if (!due && has(s, { ev: id })) return { state: '완료', reasons: ['이미 봤어요'], ...(seen === undefined ? {} : { day: seen }) };
  const gone = (d.who ?? []).filter((x) => /^T\d/.test(x) && !s.members.some((m) => m.id === x));
  if (gone.length) return { state: '취소', reasons: gone.map((x) => `${whoText(s, x)}${josa(whoText(s, x), '이/가')} 팀에 없어요`) };
  const p = placeOf(id);
  if (!due && p?.day !== undefined) {
    const isSend = d.kind !== '장면', last = isSend ? lastSend(p)! : p.until ?? p.day;
    if (s.day > last || !isSend && p.spot === 'morning' && s.day === last && slotNow(s) === 'night') {
      const block = isSend ? sendBlock(s, R, id, d) : '', how = d.kind === 'LINK' ? 'LINK가 안 열렸거나 방이 닫힌' : d.kind === 'PULSE' ? 'PULSE가 안 열린' : '';
      // 지난 일은 저장에 안 남는다. 지금도 막혀 있으면 그 까닭을, 아니면 그럴 수 있다고 말한다
      const lost = block && block !== 'asking' && block !== 'member' ? [`${BLOCK[block]}. 막힌 것은 보내지 않고 날이 지나가요`] : how ? [`${how} 동안에는 보내지 않고 날이 지나가요`] : [];
      return { state: '만료', day: last, reasons: [`${dayText(last)}까지였는데 지났어요`, ...lost, ...far(s, d), ...unmet(s, d.cond)] };
    }
  }
  if (!ready(s, id) || !p && !due) {
    const reasons = [...(!p && !due ? ['앞 이벤트에서 이어져야 나와요'] : []), ...far(s, d), ...unmet(s, d.cond)];
    if (p?.day !== undefined && s.day < p.day) reasons.push(`아직 그날이 아니에요(${dayText(p.day)})`);
    return { state: '조건 미충족', reasons, ...(p?.day === undefined ? {} : { day: p.day }) };
  }
  return d.kind === '장면' ? scene(s, R, id, p, due) : send(s, R, id, p, due, dry);
}

/** 여럿을 한 번에. 사본에 보내 보는 일은 한 번만 한다 */
export function whys(s: GameState, R: Rules, ids: string[]): Map<string, Why> {
  let copy: GameState | undefined;
  const dry = () => {
    if (!copy) deliverEvents(copy = structuredClone(s), R);
    return copy;
  };
  return new Map(ids.map((id) => [id, one(s, R, id, dry)]));
}
export const why = (s: GameState, R: Rules, id: string): Why => whys(s, R, [id]).get(id)!;

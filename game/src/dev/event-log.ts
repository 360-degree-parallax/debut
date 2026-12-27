// 테스트 플레이 동안 툴에서 만든 이벤트가 언제 어떻게 됐는지 적는다. 이 창의 메모리에만 두고 게임 저장은 건드리지 않는다.
import { R } from '../game';
import { isEvent, isPeriod, placeOf, ready } from '../core/event-run';
import { copies } from '../core/event-expand';
import { clockText, dayText, minuteOf, SPOT_TEXT, whys, type Why } from '../core/event-why';
import type { GameState } from '../core/model';
import { DB, eventOf } from '../core/stat';

export interface When { day: number; minute: number }
/** 'start' = 테스트를 시작할 때 이미 그랬다(시각을 모른다) */
/** blocked = 마지막으로 '대기'였을 때의 까닭. 만료된 뒤에도 왜 못 갔는지 남는다 */
export interface Row { id: string; why: Why; met?: When | 'start'; shown?: When | 'start'; done?: When | 'start'; blocked?: string[] }
export type Log = { rows: Map<string, Row>; now?: When };

export const toolEvents = (): string[] => Object.keys(DB.events).filter((id) => isEvent(id) && id !== 'e.test-play').flatMap((id) => copies(DB.events, id));
export const whenText = (w: When | 'start'): string => (w === 'start' ? '시작할 때 이미' : `${dayText(w.day)} ${clockText(w.minute)}`);

/** LINK · 메일은 온 시각이 저장에 남아 있다 */
function arrivedAt(s: GameState, id: string): When | undefined {
  const t = s.chat?.threads.find((x) => x.tpl === 'ev:' + id);
  if (t) return { day: Math.floor(t.at / 1440), minute: t.at % 1440 };
  const m = s.inbox.find((x) => x.id === 'story:' + id);
  return m && { day: m.day, minute: m.minute };
}

export function record(log: Log, s: GameState): void {
  const first = !log.now, now = log.now = { day: s.day, minute: s.minute }, seen: When | 'start' = first ? 'start' : now;
  for (const [id, why] of whys(s, R, toolEvents())) {
    const row: Row = log.rows.get(id) ?? { id, why };
    row.why = why;
    if (why.state === '대기') row.blocked = why.reasons;
    log.rows.set(id, row);
    const out = why.state === '진행 중' || why.state === '완료';
    // 앞에서 이어져야 나오는 것은 이어지기 전에는 조건을 말할 것이 없다
    if (!row.met && (out || (placeOf(id) || s.story?.due.includes(id)) && ready(s, id))) row.met = seen;
    if (!row.shown && out) row.shown = arrivedAt(s, id) ?? seen;
    if (!row.done && why.state === '완료') row.done = seen;
  }
}

/** 놓아 둔 때 */
export function planText(id: string): string {
  const p = placeOf(id);
  if (!p) return '자리 없음(앞 이벤트에서 이어져요)';
  const at = p.time ?? (eventOf(id)?.kind === '장면' ? SPOT_TEXT[p.spot] : clockText(minuteOf(p)));
  return p.day === undefined ? `조건이 맞는 첫날 · ${at}` : isPeriod(p) ? `${dayText(p.day)} ~ ${dayText(p.until!)} · ${at}` : `${dayText(p.day)} ${at}`;
}
const span = (min: number) => [min >= 60 ? `${Math.floor(min / 60)}시간` : '', min % 60 ? `${min % 60}분` : ''].filter(Boolean).join(' ');
/** 예정과 실제의 차이. 견줄 것이 없으면 '' */
export function lateText(id: string, at: When | 'start' | undefined): string {
  const p = placeOf(id);
  if (!p || p.day === undefined || !at || at === 'start') return '';
  if (isPeriod(p)) return at.day > p.until! ? `기간보다 ${at.day - p.until!}일 늦게` : `기간 ${at.day - p.day + 1}일째`;
  const days = at.day - p.day;
  if (days) return `${Math.abs(days)}일 ${days > 0 ? '늦게' : '일찍'}`;
  if (eventOf(id)?.kind === '장면') return '예정한 날';
  const min = Math.round(at.minute - minuteOf(p));
  return min ? `${span(Math.abs(min))} ${min > 0 ? '늦게' : '일찍'}` : '예정한 시각';
}

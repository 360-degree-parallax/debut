// DEC-213 「받은 곳에서 끝내요」: 답한 사건을 결과 창 없이 그 자리(LINK 방 · 메일 · 기사 · 장면)에 남김. 숨김 값은 읽지 않음.
import { useState } from 'preact/hooks';
import type { Change, GameState, Incident, ResultCard } from '../core/model';
import type { LineFx } from '../core/chat-model';
import { incidentDef } from '../core/incidents';
import { points } from '../core/points';
import { given } from '../core/talk';
import { R } from '../game';
import { relFxPlan } from './rel-fx';
import { REL_LABEL } from '../core/labels';
import { RelLights } from './ResultRel';
import { ReplyMark } from './LinkSide';
import { Pfp } from './Pfp';
import { money } from './num';
import './incident-done.css';

/** 방금 고른 사건(화면 상태만). 두 불빛은 한 번만 보임. */
const fresh = new Set<string>();
export const justAnswered = Object.assign((uid: string) => { fresh.add(uid); }, { has: (uid: string) => fresh.has(uid) });

export const cardOf = (s: GameState, inc: Incident): ResultCard | undefined =>
  inc.card ? s.results.find((c) => c.id === inc.card) : undefined;
export const replyOf = (s: GameState, inc: Incident) => s.inbox.find((m) => m.id === inc.uid + '#reply');
export const answerLabel = (inc: Incident) => incidentDef(inc.id)?.options.find((o) => o.id === inc.chosen)?.label ?? '';

/** 변화 한 칸: 「보컬 +1,044」 · 「체력 −6」 · 「−300만원」. 잔고는 낱말 없이 돈 표기만 */
function chip(x: Change, label: string): string {
  if (x.unit === '원') return /(^|회사 )잔고$/.test(label) ? money(x.by, true) : `${label} ${money(x.by, true)}`;
  const v = x.from === undefined ? Math.round(x.by * 10) / 10 : points(x.by, R);
  return `${label} ${v > 0 ? '+' : '−'}${Math.abs(v).toLocaleString('ko-KR')}`;
}
/** 바뀐 값을 사람마다 한 줄로(멤버 → 나 → 그룹 · 회사). 신임은 내지 않음. */
export function changeLines(s: GameState, changes: Change[]): { who: string; id?: string; text: string }[] {
  const rows: { who: string; id?: string; items: string[] }[] = [];
  for (const x of changes) {
    if (x.label === '신임') continue;
    const m = s.members.find((y) => x.label.startsWith(y.name + ' '));
    const who = m ? given(m.name) : /( 경험| 단계)$/.test(x.label) ? '나' : '';
    let row = rows.find((r) => r.who === who);
    if (!row) rows.push((row = { who, id: m?.id, items: [] }));
    row.items.push(chip(x, m ? x.label.slice(m.name.length + 1) : x.label));
  }
  return rows.map((r) => ({ who: r.who, id: r.id, text: r.items.join(' · ') }));
}
export function ChangeLines({ s, changes }: { s: GameState; changes: Change[] }) {
  const rows = changeLines(s, changes);
  if (!rows.length) return null;
  return <ul class="inc-lines">{rows.map((r) => <li key={r.who}>
    {r.id && <Pfp link who={r.id} size={24} />}{r.who && <b>{r.who}</b>}<span>{r.text}</span>
  </li>)}</ul>;
}

/** 결과 카드의 관계 변화 → 내 말풍선 아래 표시(DEC-198)와 같은 모양 */
function fxOf(c: ResultCard): LineFx {
  return { bits: (c.rel ?? []).flatMap((d) => (['c', 'r', 'g'] as const).filter((k) => d[k]).map((k) => ({ id: d.id, k, d: d[k] }))) };
}

/** mark=false: 두 불빛 연출만(값은 화면이 따로 그림) */
export function AnswerMark({ s, inc, room, mark = true }: { s: GameState; inc: Incident; room: string; mark?: boolean }) {
  const c = cardOf(s, inc);
  const [live] = useState(() => fresh.has(inc.uid));
  const [plan] = useState(() => (live && c ? relFxPlan(c.rel?.map((d) => ({ ...d, name: given(s.members.find((m) => m.id === d.id)?.name ?? '') }))) : null));
  const [shown, setShown] = useState(!!plan);
  const done = () => { fresh.delete(inc.uid); setShown(false); };
  if (!c) return null;
  const fx = fxOf(c);
  return <>
    {mark && fx.bits.length > 0 && <ReplyMark s={s} room={room} fx={fx} live={live} numbers />}
    {shown && plan && <RelLights plan={plan} onDone={done} />}
  </>;
}

/** 사람마다 바뀐 값(관계 세 값 포함). PULSE의 큰 값 줄용 */
export function valueRows(s: GameState, c: ResultCard) {
  const rows: { who: string; id?: string; items: { text: string; good?: boolean }[] }[] =
    changeLines(s, c.changes).map((r) => ({ who: r.who, id: r.id, items: [{ text: r.text }] }));
  for (const b of fxOf(c).bits) {
    const m = s.members.find((y) => y.id === b.id);
    if (!m) continue;
    let row = rows.find((r) => r.id === m.id);
    if (!row) rows.push((row = { who: given(m.name), id: m.id, items: [] }));
    const label = REL_LABEL[b.k === 'c' ? 'chemi' : b.k === 'r' ? 'rapport' : 'guard'];
    row.items.push({ text: `${label} ${b.d > 0 ? '+' + b.d : '−' + Math.abs(b.d)}`, good: b.k === 'g' ? b.d < 0 : b.d > 0 });
  }
  return rows;
}

/** 메일 · 기사에 남는 「내가 보낸 말 · 답 · 바뀐 값」 */
export function IncidentDone({ s, inc }: { s: GameState; inc: Incident }) {
  const c = cardOf(s, inc), reply = replyOf(s, inc);
  const who = inc.members.length > 1 ? 'group' : inc.members[0] ?? 'group';
  return <div class="inc-done" data-inc-done={inc.status}>
    <p class="inc-mine">{answerLabel(inc)}{inc.status === 'expired' ? ' (시한 지나 멤버가 정함)' : ''}</p>
    {reply && <p class="inc-reply"><b>{s.members.find((m) => m.id === reply.from)?.name}</b>{reply.text}</p>}
    {/* 바뀐 값은 답 바로 아래 한 줄에 모음 */}
    <div class={'inc-result' + (reply ? '' : ' mine')}>
      {c && <ChangeLines s={s} changes={c.changes} />}
      {inc.status === 'done' && <AnswerMark s={s} inc={inc} room={who} />}
    </div>
  </div>;
}

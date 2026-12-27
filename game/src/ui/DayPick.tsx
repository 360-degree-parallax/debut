// HOME에서 일정 고르기(DEC-423): 그림 세 장 · 네 모서리의 꺾인 선. 얼굴을 누르면 함께할 사람이 바뀐다.
import { useState } from 'preact/hooks';
import type { GameState, SlotId } from '../core/model';
import { R } from '../game';
import { rerollsLeft, HAND_DATA, SLOT_NAME } from '../core/hand';
import { featureOpen } from '../core/opening';
import { PickPic, gainOf } from './DayArc';
import { PLAN_TEXT as T, planPage, planRows, staminaAfter, swapWho, type PlanEdit, type PlanRow } from './day-pick-view';
import { hasArt } from '../art';
import { cardCode } from './day-arc-art';
import { px, py } from './day-arc-view';
import { StaminaRing } from './stamina-ring';
import { money } from './num';
import './day-pick.css';

const BIG = 278, SMALL = 132, GAP = 24, FLOOR = 325;
const spots = (w: number, h: number) => (n: number) => Array.from({ length: n }, (_, i) => {
  // 넷이면 크게 겹쳐 세워 몸 아래 끝이 글 자리 뒤로 내려가게
  const face = Math.min(w / n * (n === 4 ? .84 : .62), h * .5);
  return { x: w * (i + .5) / n, head: h * (n < 4 ? .14 : w < h ? .36 : .17), face };
});
const fill = (t: string, v: Record<string, string | number>) => t.replace(/\{([^}]+)\}/g, (_, k: string) => String(v[k] ?? ''));

/** 고르는 중의 값(화면에만 있음) */
export function useDayPick(s: GameState, slot: SlotId | null) {
  const [edit, setEdit] = useState<Record<string, PlanEdit>>({});
  const [sel, setSel] = useState('');
  const [page, setPage] = useState(0);
  const all = slot ? planRows(s, R, slot, edit) : [];
  const { rows, rest } = planPage(all, page);
  const on = rows.find((r) => r.uid === sel && !r.off) ?? rows.find((r) => !r.off);
  return { all, rows, rest, on, setSel, next: () => { setSel(''); setPage((n) => n + 1); }, reset: () => { setSel(''); setPage(0); setEdit({}); },
    change: (uid: string, e: PlanEdit) => setEdit((x) => ({ ...x, [uid]: { ...x[uid], ...e } })) };
}
export type DayPickState = ReturnType<typeof useDayPick>;

function Card({ s, r, code, on, x, pick }: { s: GameState; r: PlanRow; code: string | null; on: boolean; x: number; pick: () => void }) {
  const w = on ? BIG : SMALL, h = on ? 254 : 190, foot = on ? 78 : 80, gain = gainOf(s, r.pv, r.task, r.members);
  // 여러 실력이 함께 오르면 「실력」 하나로, 숫자가 없으면 무엇이 오르는지 이름을 붙임
  const many = (r.pv?.grows.length ?? 0) > 3, name = many ? T.skills : gain?.word ?? '';
  const word = r.off ?? (gain ? (on ? (many ? `${name} ${gain.value}` : `${gain.text} ${gain.value}`) : /\d/.test(gain.value) && `${name} ${gain.value}`.length > 8 ? gain.value : `${name} ${gain.value}`).trim() : '');
  return <button type="button" class={'dp-card' + (on ? ' on' : '')} data-card={r.uid} data-task={r.task} aria-pressed={on} disabled={!!r.off} onClick={pick}
    style={{ left: px(x), top: py(FLOOR - h), width: px(w), height: py(h) }}>
    <span class="dp-in"><span class="dp-art"><PickPic s={s} r={{ task: r.task, approach: r.way, ids: r.faces }} code={code} w={w} h={h} spots={spots(w, h - foot * .6)} /></span>
      <span class="dp-t" style={{ height: `${foot / h * 100}%` }}><b>{r.title}</b>{word && <span class={r.off ? 'off' : ''}>{word}</span>}{on && r.cost > 0 && <small>{money(r.cost)}</small>}</span></span>
  </button>;
}

export function DayPick({ s, slot, v, left, time, reroll }: { s: GameState; slot: SlotId; v: DayPickState; /** 카드 자리의 왼쪽 끝 */ left: number; time: string; reroll: () => void }) {
  const r = v.on;
  let x = left;
  const codes: (string | null)[] = [];
  for (const c of v.rows) codes.push(cardCode(c.task, c.way, c.faces, codes.filter((z): z is string => !!z), hasArt));
  const cards = v.rows.map((c, i) => { const on = c.uid === r?.uid, at = x; x += (on ? BIG : SMALL) + GAP; return <Card key={c.uid} s={s} r={c} code={codes[i]!} on={on} x={at} pick={() => v.setSel(c.uid)} />; });
  const way = r?.ways.findIndex((a) => a.id === r.way) ?? -1;
  const again = featureOpen(s, 'reroll', R) && s.hand!.cards.some((c) => c.kind !== 'urgent') ? rerollsLeft(s, R) : 0;
  return <>
    {cards}
    <div class="dp-row" style={{ top: py(FLOOR + 9) }}>
{r && way >= 0
        ? <button type="button" class="dp-now" data-way-next aria-label={`${SLOT_NAME[slot]} ${time} ${r.title}, 방식 ${r.ways[way]!.label}, 눌러서 바꾸기`} onClick={() => v.change(r.uid, { way: r.ways[(way + 1) % r.ways.length]!.id })}><time>{SLOT_NAME[slot]} {time}</time><b>{r.ways[way]!.label}</b></button>
        : <p class="dp-now"><time>{SLOT_NAME[slot]} {time}</time><b>{r?.title ?? ''}</b></p>}
      <ul class="dp-who" aria-label="함께할 사람">{s.members.map((m) => {
        const v0 = Math.round(m.state.stamina), to = Math.round(staminaAfter(s, r, m.id)), on = !!r?.faces.includes(m.id);
        const ring = <StaminaRing id={m.id} v={v0} to={to} low={to < R.studio.lowStamina} />;
        const label = `${m.name} 체력 ${v0}${to !== v0 ? ` → ${to}` : ''}`;
        return <li key={m.id} class={on ? 'on' : ''}>{r?.pick ? <button type="button" data-who={m.id} aria-pressed={on} aria-label={label} onClick={() => v.change(r.uid, { who: swapWho(r.members, m.id, r.pick) })}>{ring}</button>
          : <span role="img" aria-label={label}>{ring}</span>}</li>;
      })}</ul>
      {v.rest > 0 && <button type="button" class="dp-sub" data-more onClick={v.next}>{fill(T.more, { n: v.rest })}</button>}
      {again > 0 && <button type="button" class="dp-sub" data-reroll onClick={reroll}>{fill(T.reroll, { n: again })}</button>}
    </div>
    {!v.all.length && <p class="arc-none">{HAND_DATA.ui.emptyHand}</p>}
  </>;
}

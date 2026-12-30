import { dailyChoices, dailyText } from '../core/link-daily';
// 먼저 연락하기(DEC-244 · 295 · 413): 그 멤버의 그림을 화면 가득 두고 보낼 말을 한 줄씩 크게 보여 준다. 옆으로 넘기거나 아래 이름을 눌러 고르고 「보내기」로만 보낸다.
// 줄 = firstChoices · dailyChoices가 돌려준 것만. 조건 · 횟수 · 효과는 여기서 바꾸지 않는다.
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { arrived, firstLeft, firstText } from '../core/chat';
import { firstReason, reasonOrder, reasonPick, REASON_TEXT as T } from '../core/first-reason';
import type { FirstChoice } from '../core/hint';
import type { GameState } from '../core/model';
import { given } from '../core/talk';
import { render } from '../text/josa';
import { R } from '../game';
import { portraitUrl } from './Face';
import { bigPhoto } from './LinkSide';
import './first-panel.css';

/** 저녁에 만나러 가기(core/life/place.ts visitOption) */
type Visit = NonNullable<ReturnType<typeof import('../core/life/place').visitOption>>;
export interface Flight { text: string; top: number; left: number; width: number; height: number }
/** 가로 그림과 얼굴 자리. 그림이 없는 사람은 방의 사진을 오른쪽에 */
const WIDE: Record<string, [string, string]> = { T01: ['T01-0', '50% 22%'], T02: ['T02-1', '50% 0'], T03: ['T03-0', '50% 0'], T20: ['T20-1', '50% 0'] };
const Go = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
const CALL = 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z';

export function FirstPanel({ s, room, name, kinds, waiting, canLife, visit, onVisit, onSend, onLife, onClose }: {
  s: GameState; room: string; name: string; kinds: FirstChoice[]; waiting: boolean; canLife: boolean;
  onSend: (kind: string, flight?: Flight) => void; onLife: () => void; visit?: Visit; onVisit: () => void; onClose: () => void;
}) {
  const left = firstLeft(s, R);
  const daily = kinds.length || (!waiting && left > 0) ? dailyChoices(s, room) : [];
  const basic = reasonOrder(kinds);
  const [tab, setTab] = useState<'today' | 'basic' | 'past'>('today');
  const today = daily.length > 0 && tab === 'today';
  const rows: { id: string; label: string }[] = today ? daily : basic;
  const past = (s.chat?.threads ?? []).filter((t) => t.room === room && t.vars.daily && arrived(s, t)).reverse();
  const call = kinds.find((k) => k.id === 'call');
  const [picked, pick] = useState<string>();
  const sel = rows.some((k) => k.id === picked) ? picked : reasonPick(rows.map((k) => k.id)) ?? rows[0]?.id;
  const at = rows.findIndex((k) => k.id === sel);
  const turn = (by: number) => { if (rows.length) pick(rows[(at + by + rows.length) % rows.length]!.id); };
  const box = useRef<HTMLDivElement>(null), from = useRef(-1);
  useLayoutEffect(() => { box.current?.querySelector('.fp-tags [aria-pressed=true]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); }, [sel, tab]);
  const send = () => {
    if (!sel) return;
    const line = box.current?.querySelector('.fp-line b'), host = box.current?.closest('.lkx-room, .lkx');
    if (!host || !line || matchMedia('(prefers-reduced-motion: reduce)').matches) return onSend(sel);
    const a = host.getBoundingClientRect(), b = line.getBoundingClientRect();
    onSend(sel, { text: firstText(s, room, sel), top: b.top - a.top, left: b.left - a.left, width: b.width, height: b.height });
  };
  const art = WIDE[room], photo = art ? undefined : bigPhoto(room, 'half', 1.1);
  const why = sel && !today ? firstReason(s, room, sel, R) : null;
  return (
    <div class={'fp chat-sheet' + (room === 'T01' || !art ? '' : ' is-right') + (tab === 'past' ? ' is-past' : '')} role="dialog" aria-label="먼저 연락하기" ref={box}
      onPointerDown={(e) => { from.current = e.clientX; }} onPointerUp={(e) => { const x = from.current; from.current = -1; if (tab !== 'past' && x >= 0 && Math.abs(e.clientX - x) > 50) turn(e.clientX < x ? 1 : -1); }}>
      {art ? <img class="fp-art" src={portraitUrl(`art/story/${art[0]}.webp`)} style={{ objectPosition: art[1] }} alt="" draggable={false} />
        : <img class="fp-art is-side" {...photo} alt="" draggable={false} />}
      <h3 class="chat-first-head">{render(T.title!, { 이름: given(name) })}</h3>
      {tab === 'past' ? <ol class="fp-past">{past.map((t) => <li key={t.id}>
        <small>DAY {Math.floor(t.at / 1440) + 1}</small>
        {t.lines.map((l, i) => <p key={i} class={l.from === 'manager' ? 'me' : ''}>{l.text}</p>)}
      </li>)}</ol> : rows.length ? <div class="fp-line chat-first">
        {why && <small>{why.when} · {why.text}</small>}
        <div>
          {rows.length > 1 && <button type="button" aria-label="앞의 말" onClick={() => turn(-1)}><Go d="M15 4l-8 8 8 8" /></button>}
          <b key={sel} aria-live="polite">{firstText(s, room, sel!)}</b>
          {rows.length > 1 && <button type="button" aria-label="다음 말" onClick={() => turn(1)}><Go d="M9 4l8 8-8 8" /></button>}
        </div>
      </div> : <p class="fp-empty">{left <= 0 ? T.emptyLeft : waiting ? T.emptyWait : T.emptyDone}</p>}
      <div class="fp-foot">
        <nav class="fp-tags" aria-label="보낼 말 고르기">
          {tab !== 'past' && rows.map((k) => <button type="button" key={k.id} data-first={k.id} aria-pressed={k.id === sel} onClick={() => pick(k.id)}>{today ? dailyText(k.id)?.tag : k.label}</button>)}
          {daily.length > 0 && !today && <button type="button" class="sub" onClick={() => setTab('today')}>오늘의 이야기</button>}
          {daily.length > 0 && basic.length > 0 && tab !== 'basic' && <button type="button" class="sub" onClick={() => setTab('basic')}>기본 연락</button>}
          {past.length > 0 && tab !== 'past' && <button type="button" class="sub" onClick={() => setTab('past')}>지난 대화</button>}
          {tab === 'past' && !daily.length && <button type="button" class="sub" onClick={() => setTab('today')}>돌아가기</button>}
        </nav>
        {tab !== 'past' && rows.length > 0 && <button type="button" class="fp-send chat-opt" data-first-send onClick={send}>{T.send}</button>}
      </div>
      <button type="button" class="fp-back" aria-label="먼저 연락하기 닫기" onClick={onClose}>‹ <b>{name}</b></button>
      <div class="fp-top">
        {visit && <button type="button" class="chat-opt lkx-life fp-visit" data-visit={visit.place} disabled={!visit.rate} onClick={onVisit}>{visit.label}
          <small>{visit.hint}</small></button>}
        {canLife && <button type="button" class="chat-opt lkx-life" data-link-life-start onClick={onLife}>{T.life}</button>}
        <span>{render(T.left!, { n: String(left) })}</span>
        {call && <button type="button" class="chat-opt" data-first="call" aria-label={T.call} disabled={call.disabled} onClick={() => onSend('call')}><Go d={CALL} /></button>}
      </div>
    </div>
  );
}

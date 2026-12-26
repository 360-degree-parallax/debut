// 먼저 연락하기(DEC-244 · 295): 방 오른쪽에 마지막 말 · 보낼 말풍선 후보(실제로 나가는 말)와 작은 이유. 고른 것을 다시 누르거나 「보내기」.
// 줄 = firstChoices가 돌려준 종류만. 조건 · 횟수 · 효과는 여기서 바꾸지 않는다.
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { firstLeft, firstText } from '../core/chat';
import { firstReason, reasonOrder, reasonPick, REASON_TEXT as T } from '../core/first-reason';
import type { FirstChoice } from '../core/hint';
import type { GameState } from '../core/model';
import { given } from '../core/talk';
import { render } from '../text/josa';
import { R } from '../game';
import { Clock } from './num';
import { PxFace } from './pixel';

export interface Flight { text: string; top: number; left: number; width: number; height: number }

export function FirstPanel({ s, room, name, last, kinds, waiting, canLife, onSend, onLife }: {
  s: GameState; room: string; name: string; last?: { text: string; at: number; day: string }; kinds: FirstChoice[]; waiting: boolean; canLife: boolean;
  onSend: (kind: string, flight?: Flight) => void; onLife: () => void;
}) {
  const rows = reasonOrder(kinds);
  const call = kinds.find((k) => k.id === 'call');
  const [picked, pick] = useState<string>();
  const sel = rows.some((k) => k.id === picked) ? picked : reasonPick(rows.map((k) => k.id));
  const left = firstLeft(s, R);
  const list = useRef<HTMLOListElement>(null);
  // 낮은 화면은 줄 목록만 안에서 스크롤: 고른 줄이 보이게
  useLayoutEffect(() => { list.current?.querySelector('li.on')?.scrollIntoView?.({ block: 'nearest' }); }, [sel]);
  const send = () => {
    if (!sel) return;
    const bubble = list.current?.querySelector('li.on .fp-bub');
    const host = list.current?.closest('.lkx-room, .lkx');
    if (!host || !bubble || matchMedia('(prefers-reduced-motion: reduce)').matches) return onSend(sel);
    const a = host.getBoundingClientRect(), b = bubble.getBoundingClientRect();
    onSend(sel, { text: firstText(s, room, sel), top: b.top - a.top, left: b.left - a.left, width: b.width, height: b.height });
  };
  const empty = left <= 0 ? T.emptyLeft : waiting ? T.emptyWait : T.emptyDone;
  return (
    <div class="fp chat-sheet" role="dialog" aria-label="먼저 연락하기">
      <div class="fp-head">
        <h3 class="chat-first-head">{render(T.title!, { 이름: given(name) })}</h3>
        {last && <p class="fp-last"><PxFace id={room} /><span>{last.text}</span><small>{last.day}<Clock min={last.at} /></small></p>}
        <b>{render(T.left!, { n: String(left) })}</b>
      </div>
      {rows.length ? (
        <ol class="fp-list chat-first" ref={list} aria-label="먼저 보내기">
          {rows.map((k) => {
            const why = firstReason(s, room, k.id, R)!;
            const on = k.id === sel;
            return (
              <li key={k.id} class={on ? 'on' : ''}>
                <button type="button" class="fp-row" data-first={k.id} aria-pressed={on} title={k.label} onClick={() => (on ? send() : pick(k.id))}>
                  <span class="fp-why">{why.when} · {why.text}</span>
                  <span class="fp-bub">{firstText(s, room, k.id)}</span>
                </button>
              </li>
            );
          })}
        </ol>
      ) : <p class="fp-empty">{empty}</p>}
      {(rows.length > 0 || canLife || call) && <div class="fp-foot">
        {canLife && <button type="button" class="fp-btn chat-opt lkx-life" data-link-life-start onClick={onLife}>
          <span>{T.life}<small>{T.lifeNote}</small></span>
        </button>}
        {call && <button type="button" class="fp-btn chat-opt" data-first="call" disabled={call.disabled} onClick={() => onSend('call')}>
          <span>{T.call}</span>
        </button>}
        {rows.length > 0 && <button type="button" class="fp-send chat-opt" data-first-send onClick={send}>{T.send}</button>}
      </div>}
    </div>
  );
}

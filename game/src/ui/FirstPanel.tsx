// 먼저 연락하기 「말 걸 이유」(DEC-244): 방 오른쪽 자리에 있었던 일을 때 순으로. 누르면 점선 말풍선(실제로 나가는 말)과 「보내기」.
// 줄 = firstChoices가 돌려준 종류만. 조건 · 횟수 · 효과는 여기서 바꾸지 않는다.
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { firstLeft, firstText } from '../core/chat';
import { firstReason, reasonOrder, reasonPick, REASON_TEXT as T } from '../core/first-reason';
import type { FirstChoice } from '../core/hint';
import type { GameState } from '../core/model';
import { given } from '../core/talk';
import { render } from '../text/josa';
import { R } from '../game';

export interface Flight { text: string; top: number; left: number; width: number; height: number }

export function FirstPanel({ s, room, name, kinds, waiting, canLife, onSend, onLife }: {
  s: GameState; room: string; name: string; kinds: FirstChoice[]; waiting: boolean; canLife: boolean;
  onSend: (kind: string, flight?: Flight) => void; onLife: () => void;
}) {
  const rows = reasonOrder(kinds);
  const call = kinds.find((k) => k.id === 'call');
  const [picked, pick] = useState<string>();
  const sel = rows.some((k) => k.id === picked) ? picked : reasonPick(rows.map((k) => k.id));
  const left = firstLeft(s, R);
  const list = useRef<HTMLOListElement>(null);
  // 낮은 화면은 줄 목록만 안에서 스크롤: 펴진 줄이 보이게
  useLayoutEffect(() => { list.current?.querySelector('li.on')?.scrollIntoView?.({ block: 'nearest' }); }, [sel]);
  const send = (kind: string, at: Element, text: string) => {
    const host = at.closest('.lkx-room, .lkx');
    const bubble = at.closest('li')?.querySelector('.fp-bub');
    if (!host || !bubble || matchMedia('(prefers-reduced-motion: reduce)').matches) return onSend(kind);
    const a = host.getBoundingClientRect(), b = bubble.getBoundingClientRect();
    onSend(kind, { text, top: b.top - a.top, left: b.left - a.left, width: b.width, height: b.height });
  };
  const empty = left <= 0 ? T.emptyLeft : waiting ? T.emptyWait : T.emptyDone;
  return (
    <div class="fp chat-sheet" role="dialog" aria-label="먼저 연락하기">
      <div class="fp-head">
        <h3 class="chat-first-head">{render(T.title!, { 이름: given(name) })}</h3>
        <b>{render(T.left!, { n: String(left) })}</b>
      </div>
      {rows.length ? (
        <ol class="fp-list chat-first" ref={list} aria-label="먼저 보내기">
          {rows.map((k, i) => {
            const why = firstReason(s, room, k.id, R)!;
            const on = k.id === sel;
            const text = on ? firstText(s, room, k.id) : '';
            return (
              <li key={k.id} class={on ? 'on' : ''} style={{ '--t': `${rows.length > 1 ? Math.round((i / (rows.length - 1)) * 100) : 0}%` } as Record<string, string>}>
                <button type="button" class="fp-row" data-first={k.id} aria-expanded={on} title={k.label} onClick={() => pick(k.id)}>
                  <i aria-hidden="true" /><span>{why.when}</span><b>{why.text}</b>
                </button>
                {on && <div class="fp-say">
                  <p class="fp-bub">{text}</p>
                  <button type="button" class="fp-send chat-opt" data-first-send onClick={(e) => send(k.id, e.currentTarget, text)}>{T.send}</button>
                </div>}
              </li>
            );
          })}
        </ol>
      ) : <p class="fp-empty">{empty}</p>}
      {(canLife || call) && <div class="fp-foot">
        {canLife && <button type="button" class="fp-btn chat-opt lkx-life" data-link-life-start onClick={onLife}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h12v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h2a3 3 0 0 1 0 6h-2M7 5V3M12 5V3" /></svg>
          <span>{T.life}<small>{T.lifeNote}</small></span>
        </button>}
        {call && <button type="button" class="fp-btn chat-opt" data-first="call" disabled={call.disabled} onClick={() => onSend('call')}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3l4 1 1 5-3 2a13 13 0 0 0 5 5l2-3 5 1 1 4c-1 2-3 3-5 2C9 18 4 12 3 7c0-2 1-4 3-4z" /></svg>
          <span>{T.call}</span>
        </button>}
      </div>}
    </div>
  );
}

// 받은 곳에서 끝내기(DEC-213): 약속 · 수습 대화를 LINK 「멤버의 방」(DEC-198) 모양 그대로. 지문은 대화 사이 작은 글.
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { GameState } from '../core/model';
import { cssUrl } from './Face';
import type { LineFx } from '../core/chat-model';
import { relNow } from '../core/rel-delta';
import { given } from '../core/talk';
import { R } from '../game';
import { ReplyMark, RoomSide } from './LinkSide';
import { relFxPlan, type RelFxPlan } from './rel-fx';
import { readResultLines } from './result-pref';
import { RelLights } from './ResultRel';
import { shortName } from './pulse/short-name';
import './link-story.css';

export function LinkStory({ s, id, name, label, title, lines, result, note, children }: {
  s: GameState; id: string; name: string; label: string; title: string; lines: { who: string; text: string }[];
  result?: string; note?: string; children: ComponentChildren;
}) {
  const log = useRef<HTMLDivElement>(null);
  // 고른 뒤 바뀐 공개 값: 두 불빛(DEC-195)을 한 번 보이고, 걷히면 LINK처럼 막대가 움직임(DEC-198)
  const value = relNow(s, R).find((x) => x.id === id);
  const base = useRef(value);
  const [move, setMove] = useState<{ fx: LineFx; plan: RelFxPlan | null }>();
  useLayoutEffect(() => {
    const was = base.current;
    base.current = value;
    if (!was || !value) return;
    const bits = (['c', 'r', 'g'] as const).filter((k) => value[k] !== was[k]).map((k) => ({ id, k, d: value[k] - was[k] }));
    if (!bits.length && value.n === was.n) return;
    const plan = readResultLines() ? relFxPlan([{ id, name: given(name), c: value.c - was.c, r: value.r - was.r, g: value.g - was.g, from: was.n, to: value.n, was: was.name, now: value.name }]) : null;
    setMove({ fx: { bits }, plan });
  }, [value?.c, value?.r, value?.g, value?.n]);
  const live = move && { fx: move.fx, waiting: !!move.plan };
  useLayoutEffect(() => { const el = log.current; if (el) el.scrollTop = el.scrollHeight; }, [lines.length, result, live?.waiting]);
  return (
    <div class="wrap app tab-chat lk-story"><main class="tabbed">
      <section class={'phone pane pane-chat chat chat-in lkx lkx-room' + (live && !live.waiting ? ' moving' : '')} aria-label={title} data-lk-room={id}
        style={{ '--lk-room-bg': cssUrl('scene/portrait/practice-room.webp') } as Record<string, string>}>
        <RoomSide s={s} id={id} live={live} />
        <div class="chat-bar lkx-bar"><span class="lkx-back lks-mark"><b>LINK</b></span><span class="lkx-tools"><small class="lks-day">{label}</small></span></div>
        <div class="lkx-main">
          <div class="chat-log" ref={log} tabIndex={0}>
            <p class="chat-date"><span>{title}</span></p>
            {lines.map(({ who, text }, i) => who === 'manager' || who === 'member'
              ? <div key={i} class={`brow head ${who === 'manager' ? 'me' : 'them'}`}><div class={`bub ${who === 'manager' ? 'me' : 'them'}`}>
                {who === 'member' && <span class="chat-who">{shortName(name)}</span>}<span class="txt">{text}</span></div></div>
              : <p key={i} class="chat-note">{text}</p>)}
            {live && !live.waiting && <ReplyMark s={s} room={id} fx={live.fx} live numbers={readResultLines()} />}
            {result && <p class="chat-result" role="status">{result}</p>}
          </div>
          <div class="chat-opts lk-chips lkx-answers">{note && <small>{note}</small>}<div class="lkx-answer-row">{children}</div></div>
        </div>
      </section>
    </main>{move?.plan && <RelLights plan={move.plan} onDone={() => setMove({ fx: move.fx, plan: null })} />}</div>
  );
}

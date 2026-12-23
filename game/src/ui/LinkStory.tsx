// 받은 곳에서 끝내기(DEC-213): 약속 · 수습 대화를 LINK 「멤버의 방」(DEC-198) 모양 그대로. 지문은 대화 사이 작은 글.
import { useLayoutEffect, useRef } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { GameState } from '../core/model';
import { cssUrl } from './Face';
import { RoomSide } from './LinkSide';
import { shortName } from './pulse/short-name';
import './link-story.css';

export function LinkStory({ s, id, name, label, title, lines, result, note, children }: {
  s: GameState; id: string; name: string; label: string; title: string; lines: { who: string; text: string }[];
  result?: string; note?: string; children: ComponentChildren;
}) {
  const log = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { const el = log.current; if (el) el.scrollTop = el.scrollHeight; }, [lines.length, result]);
  return (
    <div class="wrap app tab-chat lk-story"><main class="tabbed">
      <section class="phone pane pane-chat chat chat-in lkx lkx-room" aria-label={title} data-lk-room={id}
        style={{ '--lk-room-bg': cssUrl('scene/portrait/practice-room.webp') } as Record<string, string>}>
        <RoomSide s={s} id={id} />
        <div class="chat-bar lkx-bar"><span class="lkx-back lks-mark"><b>LINK</b></span><span class="lkx-tools"><small class="lks-day">{label}</small></span></div>
        <div class="lkx-main">
          <div class="chat-log" ref={log} tabIndex={0}>
            <p class="chat-date"><span>{title}</span></p>
            {lines.map(({ who, text }, i) => who === 'manager' || who === 'member'
              ? <div key={i} class={`brow head ${who === 'manager' ? 'me' : 'them'}`}><div class={`bub ${who === 'manager' ? 'me' : 'them'}`}>
                {who === 'member' && <span class="chat-who">{shortName(name)}</span>}<span class="txt">{text}</span></div></div>
              : <p key={i} class="chat-note">{text}</p>)}
            {result && <p class="chat-result" role="status">{result}</p>}
          </div>
          <div class="chat-opts lk-chips lkx-answers">{note && <small>{note}</small>}<div class="lkx-answer-row">{children}</div></div>
        </div>
      </section>
    </main></div>
  );
}

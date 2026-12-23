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

export function LinkStory({ s, id, name, label, title, lines, result, note, bare, children }: {
  s: GameState; id: string; name: string; label: string; title: string; lines: { who: string; text: string; name?: string }[];
  result?: string; note?: string;
  /** 앱의 LINK 탭 안에 그림(아래 탭이 보임, DEC-213 사건). 없으면 화면을 덮는 창 안 */ bare?: boolean; children: ComponentChildren;
}) {
  const log = useRef<HTMLDivElement>(null);
  // 고른 뒤 바뀐 공개 값: 두 불빛(DEC-195)을 한 번 보이고, 걷히면 LINK처럼 막대가 움직임(DEC-198). 단톡은 네 멤버 모두
  const group = id === 'group';
  const values = relNow(s, R).filter((x) => group || x.id === id).map((x) => ({ ...x, s: Math.round(s.members.find((m) => m.id === x.id)?.state.stamina ?? 0) }));
  const base = useRef(values);
  const [move, setMove] = useState<{ fx: LineFx; plan: RelFxPlan | null }>();
  useLayoutEffect(() => {
    const was = base.current;
    base.current = values;
    const pairs = values.flatMap((v) => { const w = was.find((x) => x.id === v.id); return w ? [[w, v] as const] : []; });
    const bits = pairs.flatMap(([w, v]) => (['c', 'r', 'g', 's'] as const).filter((k) => v[k] !== w[k]).map((k) => ({ id: v.id, k, d: v[k] - w[k] })));
    if (!bits.length && pairs.every(([w, v]) => v.n === w.n)) return;
    const plan = readResultLines() ? relFxPlan(pairs.map(([w, v]) => ({ id: v.id, name: given(s.members.find((m) => m.id === v.id)?.name ?? name), c: v.c - w.c, r: v.r - w.r, g: v.g - w.g, from: w.n, to: v.n, was: w.name, now: v.name }))) : null;
    setMove({ fx: { bits }, plan });
  }, [values.map((v) => [v.c, v.r, v.g, v.s, v.n].join()).join('|')]);
  const live = move && { fx: move.fx, waiting: !!move.plan };
  useLayoutEffect(() => { const el = log.current; if (el) el.scrollTop = el.scrollHeight; }, [lines.length, result, live?.waiting]);
  const mark = live && !live.waiting && <ReplyMark key="mark" s={s} room={id} fx={live.fx} live numbers={readResultLines()} />;
  const mine = lines.map((l) => l.who).lastIndexOf('manager');
  const room = (
      <section class={'phone pane pane-chat chat chat-in lkx lkx-room' + (bare ? ' lkx-incident' : '') + (live && !live.waiting ? ' moving' : '')} aria-label={title} data-lk-room={id}
        style={{ '--lk-room-bg': cssUrl('scene/portrait/practice-room.webp') } as Record<string, string>}>
        <RoomSide s={s} id={id} live={live} quad={group} />
        <div class="chat-bar lkx-bar"><span class="lkx-back lks-mark"><b>LINK</b></span><span class="lkx-tools"><small class="lks-day">{label}</small></span></div>
        <div class="lkx-main">
          <div class="chat-log" ref={log} tabIndex={0}>
            <p class="chat-date"><span>{title}</span></p>
            {lines.map(({ who, text, name: said }, i) => [who === 'manager' || who === 'member'
              ? <div key={i} class={`brow head ${who === 'manager' ? 'me' : 'them'}`}><div class={`bub ${who === 'manager' ? 'me' : 'them'}`}>
                {who === 'member' && <span class="chat-who">{shortName(said ?? name)}</span>}<span class="txt">{text}</span></div></div>
              : <p key={i} class="chat-note">{text}</p>, bare && i === mine && mark])}
            {!bare && mark}
            {result && <p class="chat-result" role="status">{result}</p>}
          </div>
          <div class="chat-opts lk-chips lkx-answers">{note && <small>{note}</small>}<div class="lkx-answer-row">{children}</div></div>
        </div>
      </section>
  );
  const lights = move?.plan && <RelLights plan={move.plan} onDone={() => setMove({ fx: move.fx, plan: null })} />;
  if (bare) return <>{room}{lights}</>;
  return <div class="wrap app tab-chat lk-story"><main class="tabbed">{room}</main>{lights}</div>;
}

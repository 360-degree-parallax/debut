// 며칠 만에 돌아왔을 때(DEC-310 「먼저 온 연락」). 게임 화면을 그리기 전에 한 번: 온 연락을 보고 답하거나 나중에.
// 답하기는 LINK와 같은 판정(replyChat · 빠른 답)을 그대로 씀. 서운해하는 말 · 비운 날 수 · 깎이는 값은 없음.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import D from '../../data/return-loop.json';
import { calOf, weekday } from '../core/calendar';
import { arrived, threadOptions } from '../core/chat';
import type { ChatThread } from '../core/chat-model';
import type { GameState } from '../core/model';
import { given } from '../core/talk';
import { jobName } from '../core/week-grid';
import { act, F } from '../game';
import { PlaceShot } from './PlaceShot';
import { rtLeave, rtReplied } from './rt-store';
import { play } from './sfx';
import './return-talk.css';

const T = D.back;
const WD = ['월', '화', '수', '목', '금', '토', '일'];
/** 휴대폰을 든 새 그림. 없는 멤버는 장소 + 새 반신 */
const ART: Record<string, { art: string; pos: string }> = {
  T01: { art: 'art/story/paid-T01.webp', pos: '62% 0' },
  T02: { art: 'art/story/paid-T02.webp', pos: '40% 0' },
  T03: { art: 'art/story/paid-T03.webp', pos: '55% 0' },
  T20: { art: 'art/story/week2/video-1.webp', pos: '50% 0' },
};
const clock = (ms: number) => {
  const d = new Date(ms), now = new Date();
  const days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000);
  const date = days === 0 ? T.today : days === 1 ? T.yesterday : `${d.getMonth() + 1}월 ${d.getDate()}일`;
  return `${date} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export function ReturnTalk({ s, thread, at, save, done }: { s: GameState; thread: ChatThread; at: number; save: () => void; done: () => void }) {
  const id = thread.members[0] ?? thread.room;
  const t = s.chat!.threads.find((x) => x.id === thread.id)!;
  const [, redraw] = useState(0);
  const [first] = useState(() => t.lines.length);
  const [gain, setGain] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const answered = t.chosen.length > 0;
  const open = t.status === 'wait' && arrived(s, t);
  const options = open ? threadOptions(s, t) : [];
  const finished = answered && !options.length;
  const name = given(s.members.find((m) => m.id === id)?.name ?? '');
  // 이 화면에서 닫아도 다음 선톡 시각은 잡아 둠
  useEffect(() => { addEventListener('pagehide', rtLeave); return () => removeEventListener('pagehide', rtLeave); }, []);
  useLayoutEffect(() => { if (list.current) list.current.scrollTop = list.current.scrollHeight; }, [t.lines.length, finished]);
  const reply = (opt: string) => {
    const before = s.rel.mgr[id]?.chemi ?? 0;
    if (!act.chat.reply(s, t.id, opt)) return done();
    rtReplied(s, t.id);
    act.chat.read(s, t.room);
    setGain((g) => g + Math.round(((s.rel.mgr[id]?.chemi ?? 0) - before) * 10) / 10);
    play('send');
    save();
    redraw((n) => n + 1);
  };
  const order = s.running?.order;
  const work = order && [order.members?.length === 1 ? given(s.members.find((m) => m.id === order.members[0])?.name ?? '') : '', jobName(order as Parameters<typeof jobName>[0])].filter(Boolean).join(' ');
  const part = s.minute < 720 ? '오전' : s.minute < 1080 ? '오후' : '밤';
  const art = ART[id];
  return (
    <main class="rt-back" data-return={finished ? 'done' : 'ask'}>
      <div class="rt-art"><PlaceShot pic={art ?? { place: 'scene/portrait/practice-room.webp', who: [id] }} iw={1} cap={.9} /></div>
      <div class="rt-who">
        <b>{name}</b>
        {!answered && <span>{T.lead}</span>}
        {gain > 0 && <span class="rt-gain" data-return-gain>호감도 <b>+{gain}</b></span>}
      </div>
      <div class="rt-side">
        <div class="rt-talk" ref={list} aria-live="polite">
          <small>{clock(at)}</small>
          {t.lines.map((x, i) => x.from === 'system' ? null : (
            <p key={i} class={x.from === 'manager' ? 'me' : ''} style={i >= first ? { '--i': i - first } as never : undefined} data-new={i >= first || undefined}>{x.text}</p>
          ))}
        </div>
        {options.length > 0 && <div class="rt-options">
          {options.map((o) => <button key={o.id} class="rt-opt" data-reply={o.id} onClick={() => reply(o.id)}>{o.label}</button>)}
        </div>}
        {finished ? <>
          <div class="rt-next">
            <b>{WD[weekday(s.day, calOf(s, F))]}요일 {part}</b>
            <span>{work ? T.next.replace('{일정}', work) : T.here}</span>
          </div>
          <button class="rt-go" data-return-go onClick={done}>{T.go}</button>
        </> : <button class="rt-later" data-return-later onClick={done}>{T.later}</button>}
      </div>
    </main>
  );
}

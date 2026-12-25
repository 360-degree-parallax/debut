// 신곡이 공개되는 날(DEC-351, 시안 newsong FINAL): 고르기 → 답하기 (두 번) → 공개. 쇼케이스 결과 앞에 한 번.
// 시계 · 시청자 · 하트는 연출이다. 단추를 눌러야만 넘어가고, 게임 값은 바꾸지 않는다.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { GameState } from '../../core/model';
import { closeLive, liveAnswers, liveCount, liveSong, liveView, NEWSONG, nextChat, readChat, ROUNDS, type LiveCard } from '../../core/newsong-live';
import { cssUrl, portraitUrl } from '../Face';
import { PlaceShot } from '../PlaceShot';
import { Stage } from '../meet/Stage';
import { play } from '../sfx';
import { memberColor } from '../vn-logic';

type Run = (f: (s: GameState) => unknown) => void;
const T = NEWSONG.ui;
const ALL = ['T01', 'T02', 'T03', 'T20'];
const ROOM = 'scene/portrait/practice-small-night.webp';
const HEART = 'M12 21C5 15.5 2 12 2 8a5 5 0 0 1 10-1.5A5 5 0 0 1 22 8c0 4-3 7.5-10 13z';
/** 화면 양옆에 떠오르는 하트(자리 %는 번호로 정해 늘 같음) */
const HEARTS = Array.from({ length: 14 }, (_, i) => ({ side: i % 2 ? 'r' : 'l', x: (i * 37) % 13, y: 28 + ((i * 17) % 47), size: 17 + ((i * 29) % 21), tone: i % 4 }));

const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** from에서 to까지 세면서 오름. 움직임 줄이기면 바로 to. */
function useCount(from: number, to: number): number {
  const [n, setN] = useState(still() ? to : from);
  useEffect(() => {
    if (still()) { setN(to); return; }
    let id = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 1100);
      setN(Math.round(from + (to - from) * p));
      if (p < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [from, to]);
  return n;
}

function Top({ s, stage, title }: { s: GameState; stage: number; title: string }) {
  const now = liveCount(s, stage), was = liveCount(s, stage - 1);
  const viewers = useCount(was.viewers, now.viewers), hearts = useCount(was.hearts, now.hearts);
  return (
    <p class="ns-top">
      <span class="ns-live"><i />LIVE</span>
      <b>{title}</b>
      <span data-viewers={now.viewers}><svg viewBox="0 0 24 24" aria-label={T.viewers}><path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm0 2c-5 0-9 2.6-9 6v1h18v-1c0-3.4-4-6-9-6z" /></svg>{viewers.toLocaleString('ko-KR')}</span>
      <span data-hearts={now.hearts}><svg class="h" viewBox="0 0 24 24" aria-label={T.hearts}><path d={HEART} /></svg>{hearts.toLocaleString('ko-KR')}</span>
    </p>
  );
}
const Clock = ({ at }: { at: number }) => <p class="ns-clock"><span>{T.until}</span><b>{NEWSONG.clock[at]}</b></p>;
const Hearts = () => (
  <div class="ns-hearts" aria-hidden="true">
    {HEARTS.map((h, i) => <svg key={i} class={`${h.side} t${h.tone}`} viewBox="0 0 24 24" style={{ '--x': h.x, '--y': h.y, '--s': h.size, '--i': i } as never}><path d={HEART} /></svg>)}
  </div>
);
const Crew = ({ s }: { s: GameState }) => <div class="ns-crew"><PlaceShot pic={{ place: ROOM, who: ALL.filter((id) => s.members.some((m) => m.id === id)) }} iw={.86} cap={.5} y={.4} /></div>;
const Chat = ({ card, cls = '', ...rest }: { card: LiveCard; cls?: string } & Record<string, unknown>) => (
  <button type="button" class={'ns-card ' + cls} {...rest}><b>{card.nick}</b><span>{card.text}</span></button>
);

export function NewSong({ s, run }: { s: GameState; run: Run }) {
  const v = liveView(s)!;
  const [sel, setSel] = useState<number>();
  const shown = useRef(0);
  const closing = useRef(false);
  const at = `${v.step}:${v.read.length}`;
  // 그리는 때에 바로 적어야 연타의 둘째 누름이 걸림
  const key = useRef('');
  if (key.current !== at) { key.current = at; shown.current = Date.now(); }
  useEffect(() => {
    setSel(undefined);
    if (v.step === 'open') { play('applause'); play('cheer'); }
    else if (v.step === 'answer') play('whoosh');
  }, [at]);
  // 같은 자리에 다음 단추가 바로 생기므로, 연타는 잠깐 받지 않음
  const once = (f: () => void) => () => { if (Date.now() - shown.current > 350 && !closing.current) f(); };
  const song = liveSong(s);
  const title = T.title.replace('{곡}', song);
  const clock = v.read.length * 2 - (v.step === 'answer' ? 1 : 0);

  let body;
  if (v.step === 'pick') {
    const cards = v.cards.filter((c) => !v.read.includes(c.index));
    const picked = cards.findIndex((c) => c.index === sel);
    body = <>
      <Crew s={s} />
      <Top s={s} stage={v.read.length} title={title} />
      <Clock at={clock} />
      <div class="ns-hand" role="group" aria-label={T.cards} style={{ '--n': cards.length } as never}>
        {cards.map((c, i) => <Chat key={c.index} card={c} cls={`r${i}` + (sel === c.index ? ' on' : '')} data-card={c.index} aria-pressed={sel === c.index} onClick={once(() => { play('select'); setSel(c.index); })} />)}
        {picked >= 0 && <button type="button" class="ns-go" data-read style={{ gridColumn: picked + 1 }} onClick={once(() => run((x) => readChat(x, sel!)))}>{T.read}</button>}
      </div>
    </>;
  } else if (v.step === 'answer') {
    const i = v.read.length - 1;
    const card = v.cards.find((c) => c.index === v.read[i])!;
    const answer = liveAnswers(s, v.read)[i]!;
    body = <>
      <div class="ns-answer" data-member={answer.member} style={{ '--c': memberColor(answer.member)?.bg ?? '#8a55f2' } as never}>
        {answer.art ? <i class="ns-shot"><img src={portraitUrl(answer.art)} alt="" /></i> : <i class="ns-shot half"><PlaceShot pic={{ place: ROOM, who: [answer.member] }} iw={.8} cap={.8} y={.4} /></i>}
      </div>
      <Top s={s} stage={v.read.length} title={title} />
      <Clock at={clock} />
      <Hearts />
      <div class="ns-card ns-pinned"><b>{card.nick}</b><span>{card.text}</span></div>
      <p class="ns-say" role="status">{answer.line}</p>
      <button type="button" class="ns-go ns-end" data-next onClick={once(() => { play('select'); run(nextChat); })}>{v.read.length < ROUNDS ? T.next : T.open.replace('{곡}', song)}</button>
    </>;
  } else {
    const done = () => { closing.current = true; setTimeout(() => run(closeLive), 350); };
    body = <>
      {/* 하트는 장소 그림과 멤버 사이(얼굴 위를 지나지 않게) */}
      <div class="ns-open"><Crew s={s} /><Hearts /></div>
      <Top s={s} stage={3} title={song} />
      <div class="ns-song"><span>{T.out}</span><b>{song}</b></div>
      <ul class="ns-chat">{v.cards.slice(0, 3).map((c, i) => <li key={c.index} style={{ '--i': i } as never}><b>{c.nick}</b>{NEWSONG.chat[i]![v.read[0]! % 2]}</li>)}</ul>
      <button type="button" class="ns-go ns-end" data-ok onClick={once(done)}>{T.ok}</button>
      <i class="ns-bar" aria-hidden="true" />
      <i class="ns-flash" aria-hidden="true" />
    </>;
  }
  return (
    <Stage room label={title} kind="road-newsong" attrs={{ 'data-newsong': v.step }}>
      <div class="ns" style={{ '--room': cssUrl(ROOM) } as never}>{body}</div>
    </Stage>
  );
}

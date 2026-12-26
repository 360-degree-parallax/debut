// #379 「곡별 파트」 시트의 두 줄: 첫 소절 · 후렴 직전. 고른 곡 하나만. 적용하기 전에 닫거나 곡을 바꾸면 버림.
import { useState } from 'preact/hooks';
import {
  SPOTS_TEXT as T, defaultSpots, setTrackSpots, shownSpot, spotsLocked, spotsWarning, takeSpotsTalk, trackSpots, type Spots,
} from '../core/album-spots';
import type { GameState } from '../core/model';
import { render } from '../text/josa';
import { PxFace } from './pixel';
import './album-spots.css';

type Run = (f: (s: GameState) => unknown) => void;
type Row = 'first' | 'pre';

export function useSpots(s: GameState, run: Run, comeback: number, trackId: string) {
  const [row, setRow] = useState<Row | null>(null);
  const [lead, setLead] = useState<string | null>(null);
  const [draft, setDraft] = useState<Spots | null>(null);
  const [talk, setTalk] = useState<{ who: string; say: string }[]>([]);
  const [notice, setNotice] = useState('');
  const close = () => { setRow(null); setLead(null); };
  const reset = () => { close(); setDraft(null); setTalk([]); setNotice(''); };
  const saved = trackSpots(s, comeback, trackId), base = defaultSpots(s, comeback, trackId);
  if (!saved || !base) return { view: null, open: false, reset };
  const now = draft ?? saved;
  const locked = spotsLocked(s, comeback), shown = shownSpot(s, comeback, trackId);
  const name = (id: string) => s.members.find((m) => m.id === id)?.name ?? '';
  const text = (ids: string[]) => ids.map(name).join(' → ');
  const warn = spotsWarning(s, comeback, trackId, now);
  const pick = (next: Spots) => { setDraft(next); close(); setNotice(''); };
  const apply = () => run((x) => {
    if (setTrackSpots(x, comeback, trackId, now)) { setNotice(T.failed); return; }
    reset();
    setNotice(T.saved);
    if (trackId === 't1') setTalk(takeSpotsTalk(x, comeback));
  });
  const face = (id: string) => <button type="button" key={id} class="as-face" data-spot-member={id}
    aria-pressed={row === 'first' ? id === now.first : lead ? id === now.pre[1] : id === now.pre[0]}
    onClick={() => (row === 'first' ? pick({ ...now, first: id }) : lead ? pick({ ...now, pre: [lead, id] }) : setLead(id))}>
    <PxFace id={id} /><span>{name(id)}</span></button>;
  const line = (key: Row, value: string, was: string) => <>
    <button type="button" class="as-row" data-spot={key} aria-expanded={row === key} disabled={locked || shown === key}
      onClick={() => { setRow(row === key ? null : key); setLead(null); }}>
      <b>{T[key]}</b><span>{value}</span>
      {shown === key ? <small>{T.shown}</small> : was && <small data-was>{render(T.was, { A: was })}</small>}
    </button>
    {row === key && <div class="as-pick" data-spot-pick={key}>
      {key === 'pre' && <p>{lead ? render(T.pairNext, { A: name(lead) }) : T.pairFirst}</p>}
      <div class="as-faces">
        {lead && <button type="button" class="as-alone" data-spot-alone onClick={() => pick({ ...now, pre: [lead] })}>{T.alone}</button>}
        {s.members.filter((m) => m.id !== lead).map((m) => face(m.id))}
      </div>
    </div>}
  </>;
  const view = <div class="as-spots" data-spots={trackId}>
    {line('first', name(now.first), now.first !== base.first ? name(base.first) : '')}
    {line('pre', text(now.pre), now.pre.join() !== base.pre.join() ? text(base.pre) : '')}
    {!locked && (row || draft) && <div class="as-apply">
      {warn && <p data-spot-warn>{warn}</p>}
      <button type="button" data-spot-cancel onClick={reset}>{T.cancel}</button>
      <button type="button" class="rd-main" data-spot-apply disabled={!!lead} onClick={apply}>{T.apply}</button>
    </div>}
    <div role="status">{notice}</div>
    {!!talk.length && <div class="as-talk" data-spot-talk>{talk.map((l, i) => <p key={i} class={l.who ? '' : 'as-stage'}>{l.who && <><b>{l.who}</b>　</>}{l.say}</p>)}</div>}
  </div>;
  return { view, open: !!row, reset };
}

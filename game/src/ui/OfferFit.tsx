// POST 「이번 주에 넣어 보기」(기획 #370 M1): 왼쪽 원래 일정 · 오른쪽 바뀌는 일정과 돈. 여는 것만으로는 아무것도 바뀌지 않는다.
// 계산과 확정은 core/offer-fit.ts. 글은 data/post-ui.json fit(칸 이름 · 단추)과 이미 쓰던 막힌 이유뿐.
import { useEffect, useRef, useState } from 'preact/hooks';
import { F, R } from '../game';
import type { GameState } from '../core/model';
import { PT } from '../core/post';
import { confirmFit, fitOffer, fitWeekday, type FitDay, type FitDone } from '../core/offer-fit';
import { won } from '../core/ledger';
import { render } from '../text/josa';
import './offer-fit.css';

type Run = (f: (s: GameState) => unknown) => void;
const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
const T = PT.fit;

export function OfferFit({ s, run, uid, dn, onBack, onDone }: { s: GameState; run: Run; uid: string; dn: (d: number) => string; onBack: () => void; onDone: () => void }) {
  const [pick, setPick] = useState<'empty' | 'move' | null>(null);
  const [error, setError] = useState('');
  const sent = useRef(false), back = useRef<HTMLButtonElement>(null);
  useEffect(() => { back.current?.focus(); }, []);
  const fit = fitOffer(s, R, uid);
  if (!fit) return null;
  const o = fit.options.find((x) => x.kind === pick) ?? fit.options[0];
  const day = (d: number) => DAYS[fitWeekday(s, F, d)]! + '요일';
  const people = (x: { who: string[]; everyone: boolean }) => x.everyone ? PT.detail.everyone : x.who.join(' · ');
  const list = (days: FitDay[]) => days.map((d) => <div class="of-day" key={d.day}>
    <h4>{day(d.day)}</h4>
    {d.rows.length === 0 ? <p class="of-blank">{T.blank}</p>
      : <ol>{d.rows.map((r, i) => <li key={i} data-tag={r.tag}><time>{r.time}</time><b>{r.name}</b><small>{[r.length, people(r)].filter(Boolean).join(' · ')}</small></li>)}</ol>}
  </div>);
  const confirm = () => {
    if (!o || sent.current) return;
    sent.current = true;
    let out: FitDone | null = null;
    run((x) => { out = confirmFit(x, R, uid, o.key, dn(o.day), dn); });
    const r = out as FitDone | null;
    if (r?.ok) onDone();
    else { sent.current = false; setError(r && !r.ok ? r.error : PT.detail.gone); }
  };
  return <section class="of" data-fit aria-label={T.title} onKeyDown={(e) => { if (e.key === 'Escape') onBack(); }}>
    <header class="of-top">
      <h2>{T.title}</h2>
      {fit.options.length > 1 && <span role="group" aria-label={T.title}>{fit.options.map((x) =>
        <button type="button" key={x.kind} data-fit-pick={x.kind} aria-pressed={x === o} onClick={() => { setPick(x.kind); setError(''); }}>{x.kind === 'move' ? T.optMove : T.optEmpty}</button>)}</span>}
      <button type="button" class="of-back" ref={back} data-fit-back onClick={onBack}>{T.back}</button>
    </header>
    <div class="of-cols">
      <article class="of-col" data-side="before" tabIndex={0} aria-label={T.before}>
        <h3>{T.before}</h3>
        {o ? list(o.before) : null}
        <dl><dt>{T.floor}</dt><dd>{won(fit.keepFloor)}</dd></dl>
        <p class="of-hold">{T.noHold}</p>
      </article>
      <article class="of-col" data-side="after" tabIndex={0} aria-label={T.after}>
        <h3>{T.after}</h3>
        {!o ? <p class="of-why" role="status" data-fit-blocked={fit.blocked?.why}>{fit.blocked?.text}</p> : <>
          {!o.moved && <p class="of-put">{render(T.put, { 날: `${day(o.day)} ${o.half === 'am' ? PT.time.am : PT.time.pm}` }) ?? ''}</p>}
          {list(o.after)}
          <dl>
            {o.moved && <><dt>{T.move}</dt><dd>{`${o.moved.name} · ${day(o.moved.from)} → ${day(o.moved.to)}`}</dd>
              <dt>{T.people}</dt><dd>{people(o.moved)}{o.change && <small>{o.change}</small>}</dd></>}
            {o.lost.length > 0 && <><dt class="is-lost">{T.lost}</dt><dd class="is-lost">{o.lost.map((x) => `${x.who} · ${x.name}`).join(', ')}</dd></>}
            <dt>{T.fee}</dt><dd>{won(o.fee)}</dd>
            {o.cost > 0 && <><dt>{T.cost}</dt><dd>{won(o.cost)}</dd></>}
            <dt>{T.floor}</dt><dd><b>{won(o.floor)}</b><small>{T.known}</small></dd>
          </dl></>}
      </article>
    </div>
    {error && <p class="of-error" role="alert">{error}</p>}
    {o && <button type="button" class="of-go" data-fit-go onClick={confirm}>{render(T.go, { 날: day(o.day) }) ?? T.go}</button>}
  </section>;
}

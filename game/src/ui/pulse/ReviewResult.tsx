// DEC-199 올린 뒤: ① 팬 댓글 카드가 한 장씩 ② 오르고 내린 값이 하나씩. 누르면 건너뜀. 고르기 전에는 어디에도 안 보임.
import { useEffect, useState } from 'preact/hooks';
import UI from '../../../data/pulse-ui.json';
import { render } from '../../text/josa';
import { portraitUrl } from '../Face';
import { useBack } from '../navigation';
import { reviewOutcome, showOutcome, watchOutcome } from './review-result';
import './review-cards.css';

export interface ReviewOutcome {
  member: string; memberId: string; asked: string | null; ok: boolean; fixed: boolean;
  likes: number; lines: string[]; values: { label: string; from: number; to: number }[];
  streak: number; need: number; photo: string | null; trend: { word: string; from: number | null; to: number } | null;
}

export function ReviewResultHost() {
  const [, tick] = useState(0);
  useEffect(() => watchOutcome(() => tick((n) => n + 1)), []);
  const o = reviewOutcome();
  return o ? <ReviewResult o={o} close={() => showOutcome(null)} /> : null;
}

const R = UI.result;
const num = (n: number) => (Math.round(n * 10) / 10).toLocaleString('ko-KR');

function ReviewResult({ o, close }: { o: ReviewOutcome; close: () => void }) {
  const [page, show] = useState(o.lines.length ? 0 : 1);
  const [step, go] = useState(1);
  const total = page === 0 ? o.lines.length : o.values.length + 1;
  useBack('pulse', close, 3);
  useEffect(() => {
    if (step >= total) return;
    const t = setTimeout(() => go(step + 1), 480);
    return () => clearTimeout(t);
  }, [step, total]);
  const next = () => {
    if (step < total) go(total);
    else if (page === 0) { show(1); go(1); }
    else close();
  };
  return <div class={'rr' + (o.ok ? '' : ' rr-miss')} role="dialog" aria-modal="true" aria-label={page === 0 ? R.comments : o.ok ? R.fixed : R.miss}>
    {page === 0 ? <div class="rr-comments" onClick={next}>
      <div class="rr-head"><b>{R.comments}</b><span class="rr-heart">♥ {Math.round((o.likes * step) / Math.max(1, total)).toLocaleString('ko-KR')}</span></div>
      {o.trend && <p class="rr-trend">#{o.trend.word}　{o.trend.from ? render(UI.trendRise, { n: String(o.trend.from), m: String(o.trend.to) }) : render(UI.trendNewRank, { m: String(o.trend.to) })}</p>}
      <ul>{o.lines.slice(0, step).map((l, i) => <li key={i} style={{ '--tilt': `${(i % 2 ? 1 : -1) * (1 + (i % 3))}deg` }}>{l}</li>)}</ul>
    </div> : <div class="rr-values" onClick={next}>
      <img class="rr-art" src={portraitUrl(`art/link-live/${o.memberId}.webp`)} alt={o.member} />
      <div class="rr-side">
        <h2>{!o.ok ? R.miss : o.fixed ? (o.asked ? render(R.kept, { name: o.asked }) : R.fixed) : R.clean}</h2>
        <ul>{o.values.slice(0, step).map((v) => <li key={v.label} class={v.to < v.from ? 'down' : 'up'}>
          <span>{v.label}</span><b>{num(v.from)} → {num(v.to)}</b><em>{v.to > v.from ? '+' : ''}{num(v.to - v.from)}</em></li>)}</ul>
        {o.ok && step >= total && <p class="rr-streak">{R.streak}　{Array.from({ length: o.need }, (_, i) => <i key={i} class={o.photo || i < o.streak ? 'on' : ''}>♥</i>)}</p>}
        {o.photo && step >= total && <figure class="rr-photo"><img src={portraitUrl(o.photo)} alt={`${o.member} ${R.photo}`} /><figcaption>{R.photo}</figcaption></figure>}
      </div>
    </div>}
    <button class="rr-next" onClick={next}>{page === 1 && step >= total ? R.close : R.next}</button>
  </div>;
}

// DEC-199 올린 뒤: ① 팬 댓글 카드가 한 장씩 ② 오르고 내린 값이 하나씩. 누르면 건너뜀. 고르기 전에는 어디에도 안 보임.
import { shortName } from './short-name';
import { useEffect, useState } from 'preact/hooks';
import UI from '../../../data/pulse-ui.json';
import { render } from '../../text/josa';
import { cssUrl, portraitUrl } from '../Face';
import { Pfp } from '../Pfp';
import { fanArt } from './Stories';
import { useBack } from '../navigation';
import { reviewOutcome, showOutcome, watchOutcome } from './review-result';
import './review-cards.css';

export interface ReviewOutcome {
  text: string; image: string | null; fans: { id: string; nick: string }[];
  member: string; memberId: string; asked: string | null; askedId: string | null; ok: boolean; fixed: boolean;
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
  // 아래 메뉴를 누르면 결과 화면은 닫힘
  useEffect(() => {
    const leave = (e: Event) => { if ((e.target as Element).closest?.('nav.mtabs')) close(); };
    document.addEventListener('click', leave, true);
    return () => document.removeEventListener('click', leave, true);
  }, []);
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
  // 제목의 주인공 이름은 값 이름에서 빼고, 다른 멤버는 짧게
  const label = (text: string) => {
    const who = o.asked ?? o.member;
    if (text.startsWith(who + ' ')) return text.slice(who.length + 1);
    const [first, ...rest] = text.split(' ');
    return rest.length ? shortName(first!) + ' ' + rest.join(' ') : text;
  };
  const hearts = Math.round((o.likes * step) / Math.max(1, total));
  const shown = o.values.slice(0, step);
  return <div class={'rr' + (o.ok ? '' : ' rr-miss') + (page === 0 ? ' rr-post' : '')} role="dialog" aria-modal="true" aria-label={page === 0 ? R.comments : o.ok ? R.fixed : R.miss}
    style={{ '--pu-art': cssUrl('scene/portrait/practice-room.webp') }}>
    {page === 0 ? <div class="rr-comments" onClick={next}>
      <b class="rr-sr">{R.comments}</b>
      {o.image && <img class="rr-photo0" src={portraitUrl(o.image)} alt="" />}
      <div class={'rr-text' + (o.image ? '' : ' wide')}>
        <div class="rr-author"><Pfp who={o.memberId} name={o.member} size={36} /><b>{shortName(o.member)}</b><small>{R.justPosted}</small></div>
        {o.text.split(/\n|(?<=[.?!…])\s+/).map((l, i) => <p key={i}>{l}</p>)}
      </div>
      <span class="rr-heart">♥ {hearts.toLocaleString('ko-KR')}</span>
      {o.trend && <p class="rr-trend">#{o.trend.word}　{o.trend.from ? render(UI.trendRise, { n: String(o.trend.from), m: String(o.trend.to) }) : render(UI.trendNewRank, { m: String(o.trend.to) })}</p>}
      <ul style={{ '--n': o.lines.length }}>{o.lines.slice(0, step).map((l, i) => {
        const cut = l.indexOf('　'), fan = cut > 0 ? undefined : o.fans[i % Math.max(1, o.fans.length)];
        const who = cut > 0 ? l.slice(0, cut) : fan?.nick ?? '';
        const icon = fan ? fanArt(fan.id, 'icon') : undefined;
        return <li key={i} style={{ '--i': i }}><b>{icon ? <img src={icon} alt="" /> : <i aria-hidden="true">{Array.from(who || UI.anonName)[0]}</i>}{who || UI.anonName}</b><span>{cut > 0 ? l.slice(cut + 1) : l}</span></li>;
      })}</ul>
    </div> : <div class="rr-values" onClick={next}>
      <img class="rr-art" src={portraitUrl(`art/link-live/${o.askedId ?? o.memberId}.webp`)} alt={o.askedId ? o.asked! : o.member} />
      <div class="rr-side">
        <h2>{!o.ok ? R.miss : o.fixed ? (o.asked ? render(R.kept, { name: shortName(o.asked) }) : R.fixed) : R.clean}</h2>
        <ul>{shown.map((v) => {
          const rapport = v.label.endsWith('신뢰도'), pop = v.label === '인기';
          const delta = (v.to > v.from ? '+' : '') + num(v.to - v.from);
          return <li key={v.label} class={(v.to < v.from ? 'down' : 'up') + (pop ? ' pop' : rapport ? ' main' : ' sub')}>
            <span>{label(v.label)}</span>
            {pop ? <b>{delta}</b> : <><s>{num(v.from)}</s><b>{num(v.to)}</b></>}
          </li>;
        })}</ul>
        {o.ok && step >= total && <div class="rr-streak"><p>{R.streak}</p><div>{Array.from({ length: o.need }, (_, i) => <i key={i} class={o.photo || o.streak === 0 || i < o.streak ? 'on' : ''}>♥</i>)}</div></div>}
      </div>
      {o.photo && step >= total && <figure class="rr-gift"><img src={portraitUrl(o.photo)} alt={R.photo} /><figcaption>{R.photo}</figcaption></figure>}
    </div>}
    <button class="rr-next" onClick={next}>{page === 1 && step >= total ? R.close : R.next}</button>
  </div>;
}

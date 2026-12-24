// DEC-199 올린 뒤: ① 팬 댓글 카드가 한 장씩 ② 오르고 내린 값이 하나씩. 누르면 건너뜀. 고르기 전에는 어디에도 안 보임.
import { shortIn, shortName } from './short-name';
import { useEffect, useState } from 'preact/hooks';
import UI from '../../../data/pulse-ui.json';
import { render } from '../../text/josa';
import { cssUrl, portraitUrl } from '../Face';
import { faceArt } from '../new-art';
import { memberImg } from '../member-art';
import { FaceSlot, PulseFace } from './PulseFace';
import { anonHandle, memberHandle } from './ids';
import { fanRecord } from '../../core/pulseStories';
import { useBack } from '../navigation';
import { marked } from './phrase-marks';
import { reviewOutcome, showOutcome, watchOutcome } from './review-result';
import './review-cards.css';

export interface ReviewOutcome {
  text: string; image: string | null; fans: { id: string; nick: string }[];
  flagged: string[]; trends: { word: string; posts: number; news: number; ids: string[] }[]; members: { name: string }[];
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
  const drops = o.values.filter((v) => v.to < v.from);
  const comments = o.lines.slice(0, step).map((l, i) => {
    const cut = l.indexOf('　'), fan = cut > 0 ? undefined : o.fans[i % Math.max(1, o.fans.length)];
    const who = cut > 0 ? l.slice(0, cut) : fan?.nick ?? '';
    const at = fan ? fanRecord(fan.id)?.handle : who ? undefined : anonHandle(o.text + i);
    return <li key={i} style={{ '--i': i }}><b><PulseFace who={{ kind: 'fan', id: fan?.id ?? null, name: who || UI.anonName }} /><span class="pu-name">{who || UI.anonName}</span>{at && <small class="pu-at">@{at}</small>}</b><span>{cut > 0 ? l.slice(cut + 1) : l}</span></li>;
  });
  return <div class={'rr' + (o.ok ? '' : ' rr-miss') + (page === 0 ? ' rr-post' : '')} role="dialog" aria-modal="true" aria-label={page === 0 ? R.comments : o.ok ? R.fixed : R.miss}
    style={{ '--pu-art': cssUrl('scene/portrait/practice-room.webp') }}>
    {page === 0 ? <div class={'rr-comments' + (o.ok ? ' rr-after' : '')} onClick={next}>
      <b class="rr-sr">{R.comments}</b>
      {o.ok ? <>
        <b class="rr-head" aria-hidden="true">PULSE</b>
        <figure class="rr-pin">
          <img src={portraitUrl(o.image ?? `art/link-live/${o.memberId}.webp`)} alt="" />
          <span class="rr-heart">♥ {hearts.toLocaleString('ko-KR')}</span>
          <figcaption><span class="rr-author"><PulseFace who={{ kind: 'member', id: o.memberId }} /><b class="pu-name" data-m={o.memberId}>{shortName(o.member)}</b><small class="pu-at">@{memberHandle(o.memberId)}</small></span><span>{o.text}</span></figcaption>
        </figure>
        <div class="rr-follow"><h3 aria-hidden="true">{R.comments}</h3><ul>{comments}</ul></div>
        {o.trends.length > 0 && <div class="rr-trends"><h3>{UI.trends}</h3><ol>{o.trends.map((t, i) => {
          const up = o.trend?.word === t.word;
          const count = [t.posts && render(UI.trendPosts, { n: String(t.posts) }), t.news && render(UI.trendNews, { n: String(t.news) })].filter(Boolean).join(' · ');
          const rise = up ? (o.trend!.from ?? o.trends.length + 1) - o.trend!.to : 0; // 올라온 칸 수만큼 아래에서 올라옴
          return <li key={t.word} class={up ? (rise > 0 ? 'up rise' : 'up') : ''} style={rise > 0 ? { '--rise': String(rise) } : undefined}>
            <em>{i + 1}</em>
            <span><b>{shortIn(t.word, o.members)}</b><small class={up ? 'rr-trend' : ''}>{!up ? count : o.trend!.from === null ? render(UI.trendNewRank, { m: String(o.trend!.to) }) : o.trend!.to < o.trend!.from ? render(UI.trendRise, { n: String(o.trend!.from), m: String(o.trend!.to) }) : count}</small></span>
            <FaceSlot ids={t.ids} />
          </li>;
        })}</ol></div>}
      </> : <>
        <img class="rr-photo0" src={portraitUrl(o.image ?? `art/link-live/${o.memberId}.webp`)} alt="" />
        <div class="rr-text">
          <div class="rr-author"><PulseFace who={{ kind: 'member', id: o.memberId }} /><b class="pu-name" data-m={o.memberId}>{shortName(o.member)}</b><small class="pu-at">@{memberHandle(o.memberId)}</small><small>{R.justPosted}</small></div>
          <p>{marked(o.text, o.flagged).map((x, i) => x.bad ? <span key={i} class="rr-bad">{x.text}</span> : x.text)}</p>
        </div>
        {drops.length > 0 && <p class="rr-drop"><PulseFace who={{ kind: 'member', id: o.memberId }} /><span>{drops.map((v) => label(v.label) + ' ' + num(v.to - v.from)).join(' · ')}</span></p>}
        <ul style={{ '--n': o.lines.length }}>{comments}</ul>
      </>}
    </div> : <div class="rr-values" onClick={next}>
      <img class="rr-art" {...memberImg(portraitUrl(faceArt(o.askedId ?? o.memberId)), 'talk', { aspect: 1.1, screen: 'link' })} alt={o.askedId ? o.asked! : o.member} />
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

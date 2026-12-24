// DEC-199 승인 시안의 안쪽 화면: 트렌드 묶음(PT5) · 악플 대응(PU2 · PU3) · 저장한 글 카드(PU6). 글과 값은 게임 데이터 그대로.
import { memberImg, asMember } from '../member-art';
import { shortName } from './short-name';
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { act, R } from '../../game';
import { fanDef, TROLL_LABEL, type PostView, type TaskView, type TrollChoice } from '../../core/feed';
import type { GameState } from '../../core/model';
import { render } from '../../text/josa';
import UI from '../../../data/pulse-ui.json';
import { portraitUrl } from '../Face';
import { Pfp } from '../Pfp';
import { Money } from '../num';
import { anonArt, fanArt } from './Stories';

export type Run = (f: (s: GameState) => unknown) => void;
const FIRST = ['T01', 'T02', 'T03', 'T20'];
/** 큰 그림이 필요한 자리의 멤버 기본 그림. */
export const memberArt = (id: string) => asMember(FIRST.includes(id) ? 'art/link-live/' + id + '.webp' : 'roster/pixel/portrait/' + id + '.webp');

/** 댓글 카드에 붙일 확정 팬 계정(떠난 계정은 뺌). 시안의 순서. */
export function commentFans(s: GameState) {
  const gone = new Set(s.feed?.fans.filter((f) => f.stage === 'away').map((f) => f.id));
  return ['fan_core', 'fan_all', 'fan_skill', 'fan_photo', 'fan_light'].filter((id) => !gone.has(id)).flatMap((id) => {
    const def = fanDef(id);
    return def ? [{ id, nick: def.nick }] : [];
  });
}

export function CardFace({ who }: { who: { kind: 'news' } | { kind: 'anon'; key: string } | { kind: 'post'; post: PostView } }) {
  if (who.kind === 'news') return <span class="pu-sq" aria-hidden="true">S</span>;
  if (who.kind === 'anon') return <img class="pd-face" src={anonArt(who.key)} alt="" />;
  const p = who.post;
  if (p.kind === 'member' && p.authorId) return <Pfp who={p.authorId} name={p.author} size={32} />;
  const icon = p.authorId ? fanArt(p.authorId, 'icon') : undefined;
  return icon ? <img class="pd-face" src={icon} alt="" /> : <span class="pd-face pd-letter" aria-hidden="true">{Array.from(p.author)[0]}</span>;
}

export function Card({ face, name, text, image, open, disabled, cls }: { face: ComponentChildren; name: string; text: string; image?: string; open: () => void; disabled?: boolean; cls?: string }) {
  return <button class={'pd-card' + (image ? ' has-img' : '') + (cls ? ' ' + cls : '')} disabled={disabled} onClick={open}>
    {image && <img class="pd-img" src={portraitUrl(image)} alt="" />}
    <span class="pd-who">{face}<small>{name}</small></span>
    <span class="pd-text">{text}</span>
  </button>;
}

export interface TrendCard { key: string; face: ComponentChildren; name: string; text: string; image?: string; open: () => void; cls?: string }

/** 트렌드: 왼쪽 큰 그림, 오른쪽에 기사와 팬들의 글. */
export function TrendDesk({ title, cards, art }: { title: string; cards: TrendCard[]; art?: string }) {
  const big = cards.find((c) => c.image);
  const rest = big && cards.length > 1 ? cards.filter((c) => c !== big) : cards;
  return <div class="pd-trend">
    {big ? <button class="pd-big" onClick={big.open}>
      <img {...memberImg(portraitUrl(big.image!), 'chest')} alt="" />
      <span class="pd-cap"><b>{big.name}</b><span>{big.text}</span></span>
    </button> : art ? <figure class="pd-big"><img {...memberImg(portraitUrl(art), 'chest')} alt="" /></figure> : <figure class="pd-big" />}
    <div class="pd-side">
      <h2>{title}</h2>
      <div class="pd-list">{rest.map((c) => <Card key={c.key} face={c.face} name={c.name} text={c.text} open={c.open} cls={c.cls} />)}</div>
    </div>
  </div>;
}

/** 악플 · 소문: 글을 보고 카드로 대응, 이어서 멤버에게 알릴지 결정. */
export function TrollDesk({ s, t, run }: { s: GameState; t: TaskView; run: Run }) {
  const [resp, setResp] = useState<TrollChoice | null>(null);
  const T = UI.troll;
  const m = s.members.find((x) => x.name === t.member);
  const cost = R.feed.troll.legalCost;
  const say = (x: string) => render(x, { name: shortName(t.member) })!;
  return <div class="pd-troll ftask">
    {m && <img class="pd-art" {...memberImg(portraitUrl(memberArt(m.id)), 'chest')} alt={m.name} />}
    {!resp ? <div class="pd-rumor">
      <div><span class="pd-face pd-letter" aria-hidden="true">?</span><b>{T.account}</b><em>{T.spread}</em></div>
      <p>{t.text}</p>
    </div> : <p class="pd-unknown">{say(T.unknown)}</p>}
    <div class="pd-ask">
      <h2>{resp ? say(T.askTell) : T.askPost}</h2>
      <div class={'pd-fan' + (resp ? ' two' : '')}>
        {!resp ? (['ignore', 'notice', 'legal'] as TrollChoice[]).map((c) => <button key={c} data-troll={c} disabled={c === 'legal' && s.company.balance < cost} onClick={() => setResp(c)}>
          <b>{TROLL_LABEL[c]}</b><span>{c === 'legal' ? <Money v={cost} /> : T.desc[c]}</span>
        </button>)
          : ([true, false] as const).map((tell) => <button key={String(tell)} data-tell={String(tell)} onClick={() => run((x) => act.feed.troll(x, t.uid, resp, tell))}>
            <b>{tell ? T.yes : T.no}</b><span>{tell ? T.desc.yes : T.desc.no}</span>
          </button>)}
      </div>
      {resp && <button class="pd-again" onClick={() => setResp(null)}>{T.back}</button>}
    </div>
  </div>;
}

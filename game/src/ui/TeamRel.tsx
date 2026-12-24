// TEAM 「관계」(DEC-201): 가운데 나, 둘레 멤버. 빛의 색 · 굵기 = 단계(data/relmap.json). 아는 만큼만 보인다(단계가 없으면 「미정」).
import { memberImg, memberBg, asMember } from './member-art';
import { useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { R } from '../game';
import { featureOpen } from '../core/opening';
import { pairKey } from '../core/model';
import { available } from '../core/studio';
import { firstWeekend } from '../core/first-week08';
import { personalDay } from '../core/week-plan';
import { pastScenes } from '../core/book-pages';
import { tutScene, tutView } from '../core/tutscene';
import { TutScene } from './TutScene';
import { DuoBook } from './Duo';
import { RelBox, RelList, type RelGroup } from './Notebook';
import { companyDetail, companyRows, managerDetail, memberRel, nbText, pairDetail, relMapView, RELMAP_TEXT, type MapEdge, type RelDetail } from './notebook-view';
import { memberColor } from './vn-logic';
import { portraitUrl } from './Face';
import { padDay } from './BookPages';
import { seenWeek } from './chapter';
import relmap from '../../data/relmap.json';
import { TEAM, bigArt, cardArt, fill, pairArt, roadCards, type TeamNav } from './team-view';
import { PRACTICE_BG } from './new-art';

const T = TEAM.rel;
const tone = (id: string) => ({ '--c': memberColor(id)?.bg ?? '#b794ff' }) as never;
const ARROW = { up: '↑', down: '↓' } as const;
const arrowText = (a: 'up' | 'down') => (a === 'up' ? RELMAP_TEXT.arrowUp : RELMAP_TEXT.arrowDown);
const nameOf = (s: GameState, id: string) => s.members.find((m) => m.id === id)?.name ?? id;
const rankOf = (e: MapEdge) => (e.stage ? (relmap.stages[e.kind] as Record<string, { rank: number }>)[e.stage]?.rank ?? -1 : -1);

type Pt = { x: number; y: number };
const CENTER: Pt = { x: 50, y: 49 };
/** 네 명: 왼쪽 위부터 시계 방향(시안). 그 밖의 인원은 둘레에 고르게. */
function spots(n: number): Pt[] {
  if (n === 4) return [{ x: 16, y: 22 }, { x: 84, y: 22 }, { x: 84, y: 76 }, { x: 16, y: 76 }];
  if (n === 3) return [{ x: 16, y: 22 }, { x: 84, y: 22 }, { x: 50, y: 81 }]; // 아래 얼굴과 「나」 사이에 이름표 한 칸이 들어가게
  return Array.from({ length: n }, (_, i) => {
    const a = ((-90 + (360 * i) / n) * Math.PI) / 180;
    return { x: 50 + 36 * Math.cos(a), y: 48 + 34 * Math.sin(a) };
  });
}
/** 선 모양과 이름 칩 자리. 네 명의 대각선 두 짝은 「나」 아래로 서로 반대쪽에 휘게 해 겹치지 않게 함. */
function shape(e: MapEdge, ids: string[], p: Pt[]): { d: string; chip: Pt } {
  const at = e.members.map((id) => ids.indexOf(id)).sort((a, b) => a - b);
  if (e.kind === 'mgr') {
    const q = p[at[0]!]!;
    const t = q.x === CENTER.x ? 0.47 : q.y < CENTER.y ? 0.5 : 0.6;
    return { d: `M${CENTER.x} ${CENTER.y}L${q.x} ${q.y}`, chip: { x: CENTER.x + (q.x - CENTER.x) * t, y: CENTER.y + (q.y - CENTER.y) * t } };
  }
  const a = p[at[0]!]!, b = p[at[1]!]!;
  if (ids.length === 4 && at[1]! - at[0]! === 2) {
    const c = { x: at[0] === 0 ? 36 : 64, y: 86 };
    // 이름 칩은 위쪽 끝에서 3할 자리: 매니저 선 칩 두 줄의 한가운데라 어느 쪽에도 붙지 않음
    const u = 0.31;
    return { d: `M${a.x} ${a.y}Q${c.x} ${c.y} ${b.x} ${b.y}`, chip: { x: a.x * (1 - u) ** 2 + c.x * 2 * u * (1 - u) + b.x * u * u, y: a.y * (1 - u) ** 2 + c.y * 2 * u * (1 - u) + b.y * u * u } };
  }
  return { d: `M${a.x} ${a.y}L${b.x} ${b.y}`, chip: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - (ids.length === 4 && a.x === b.x ? 4 : 0) } }; // 세로 선 칩은 조금 위: 휜 선의 칩과 나란히 붙지 않게
}

export function TeamRelMap({ s, nav, openCompany }: { s: GameState; nav: TeamNav; openCompany: () => void }) {
  const [focus, setFocus] = useState<string | null>(null);
  if (!featureOpen(s, 'social', R)) return <p class="t1-empty">{nbText('rel', 'locked')}</p>;
  if (!s.members.length) return <p class="t1-empty">{T.none}</p>;
  const map = relMapView(s, R);
  const ids = map.nodes.map((n) => n.id);
  const p = spots(ids.length);
  const openEdge = (e: MapEdge) => e.kind === 'mgr' ? nav.go('mgr', e.members[0]) : nav.go('pair', pairKey(e.members[0]!, e.members[1]!));
  const dim = (e: MapEdge) => !!focus && !e.members.includes(focus);
  const lines = map.edges.map((e) => ({ e, ...shape(e, ids, p) }));
  const byRank = (a: MapEdge, b: MapEdge) => rankOf(b) - rankOf(a);
  const changed = map.edges.filter((e) => e.arrow).sort((a, b) => (a.kind === b.kind ? byRank(a, b) : a.kind === 'pair' ? -1 : 1)).slice(0, 2);
  const nearest = map.edges.filter((e) => e.kind === 'pair' && e.stage).sort(byRank).slice(0, 2);
  const colorOf = (id: string) => map.nodes.find((n) => n.id === id)!.color;
  /** 선의 양 끝(자리 · 색): 매니저 선은 흰빛에서 멤버 색으로 */
  const ends = (e: MapEdge) => {
    const at = e.members.map((id) => ({ p: p[ids.indexOf(id)]!, c: colorOf(id) }));
    return e.kind === 'mgr' ? [{ p: CENTER, c: '#fff4ff' }, at[0]!] : at;
  };
  const title = (e: MapEdge) => e.kind === 'mgr' ? fill(T.toMe, { name: nameOf(s, e.members[0]!) }) : fill(T.pairOpen, { 이름A: nameOf(s, e.members[0]!), 이름B: nameOf(s, e.members[1]!) });
  const card = (e: MapEdge, note: string) => {
    const art = e.kind === 'pair' ? pairArt(e.members[0]!, e.members[1]!) : bigArt(e.members[0]!);
    return <button key={e.id} class={'t1-photo ' + (e.arrow ?? '')} data-change={e.id} style={art ? { backgroundImage: 'url(' + portraitUrl(art) + ')' } : undefined} onClick={() => openEdge(e)}>
      <span><small>{note}</small>{title(e)}</span></button>;
  };
  const node = focus ? map.nodes.find((n) => n.id === focus) : null;
  return (
    <div class="t1-rel">
      <section class="t1-sky nb-map" aria-label={RELMAP_TEXT.mapLabel}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>{lines.map(({ e }, i) => { const [from, to] = ends(e); return <linearGradient key={e.id} id={'t1g' + i} gradientUnits="userSpaceOnUse" x1={from!.p.x} y1={from!.p.y} x2={to!.p.x} y2={to!.p.y}>
            <stop offset="0.12" stop-color={from!.c} /><stop offset="0.88" stop-color={to!.c} /></linearGradient>; })}</defs>
          {/* 가까울수록 굵고 밝게. 비즈니스 · 무관심 · 미정도 가는 실선 */}
          {lines.map(({ e, d }, i) => { const r = Math.max(-1, rankOf(e)) + 1; return <path key={e.id} class={'t1-edge' + (dim(e) ? ' dim' : '')} d={d} fill="none" stroke={'url(#t1g' + i + ')'}
            style={{ strokeWidth: [1.5, 2.5, 4.5, 6.5, 8.5][r] + 'px', opacity: dim(e) ? undefined : [0.45, 0.7, 0.85, 0.95, 1][r] }} stroke-linecap="round" vector-effect="non-scaling-stroke" />; })}
          {lines.map(({ e, d }) => <path key={'h' + e.id} class="t1-hit" data-edge={e.id} d={d} fill="none" vector-effect="non-scaling-stroke" onClick={() => openEdge(e)} />)}
        </svg>
        {lines.filter(({ e }) => e.stage).map(({ e, chip }) => (
          <button key={e.id} class={'t1-stage' + (dim(e) ? ' dim' : '')} data-edge={e.id} style={{ left: chip.x + '%', top: chip.y + '%', '--k': e.style.color } as never}
            aria-label={title(e) + ' ' + e.stage + (e.arrow ? ' ' + arrowText(e.arrow) : '')} onClick={() => openEdge(e)}>
            <span>{e.stage}{e.arrow && <b aria-hidden="true">{ARROW[e.arrow]}</b>}</span>
          </button>
        ))}
        <div class="t1-me" style={{ left: CENTER.x + '%', top: CENTER.y + '%' }} aria-hidden="true">{T.me}</div>
        {map.nodes.map((n, i) => (
          <button key={n.id} class={'t1-node' + (focus && focus !== n.id ? ' dim' : '')} style={{ left: p[i]!.x + '%', top: p[i]!.y + '%', '--c': n.color } as never}
            aria-pressed={focus === n.id} aria-label={fill(RELMAP_TEXT.linesOf!, { name: n.name })} onClick={() => setFocus(focus === n.id ? null : n.id)}>
            <span class="t1-orb"><img {...memberImg(portraitUrl(cardArt(n.id)), 'face', { screen: 'team' })} alt="" /></span><span class="t1-fname">{n.name}</span>
          </button>
        ))}
      </section>
      <div class="t1-relside">
        <div class="t1-relscroll" data-scroll="relside">
          {node ? <div class="t1-focus" role="group" aria-label={fill(RELMAP_TEXT.linesOf!, { name: node.name })}>
            <b>{fill(RELMAP_TEXT.linesOf!, { name: node.name })}</b>
            <div class="t1-relnums">{node.nums.map((x) => <span key={x.key} data-rel={x.key}>{x.label}<b>{x.value}</b></span>)}</div>
            {map.edges.filter((e) => e.members.includes(node.id)).map((e) => (
              <button key={e.id} class="t1-row nb-row" onClick={() => openEdge(e)}>
                <span>{e.kind === 'mgr' ? T.me : nameOf(s, e.members.find((x) => x !== node.id)!)}</span>
                <em>{e.stage ?? RELMAP_TEXT.noStage}{e.arrow && ' ' + ARROW[e.arrow]}</em>
              </button>
            ))}
            <button class="t1-row" onClick={() => nav.go('big', node.id, 'members')}>{fill(TEAM.members.openMember, { name: node.name })}<span aria-hidden="true">›</span></button>
            <DuoBook s={s} focus={node.id} />
          </div> : <>
            <h3>{changed.length ? T.week : T.near}</h3>
            {changed.length ? changed.map((e) => card(e, e.arrow === 'up' ? T.closer : T.farther))
              : nearest.length ? nearest.map((e) => card(e, e.stage!)) : <p class="t1-muted">{T.none}</p>}
          </>}
        </div>
        <div class="t1-relfoot">
          <button class="t1-chip" data-team-rellist onClick={() => nav.go('list')}>{T.list}</button>
          <button class="t1-chip" data-team-company onClick={openCompany}>{T.company}</button>
        </div>
      </div>
    </div>
  );
}

function Detail({ d }: { d: RelDetail }) {
  return <>
    <p class="t1-tags">{d.tags.map((t, i) => <span key={i} class="chip">{t.from && t.to ? `${t.from} → ${t.to} ` : ''}{t.text}</span>)}</p>
    <p class="t1-oneline">{d.oneLiner ?? <span class="t1-muted">{nbText('rel', 'noLine')}</span>}</p>
  </>;
}
function Causes({ d, head }: { d: RelDetail; head: string }) {
  return <>
    <h3>{head}</h3>
    {d.causes.length === 0 ? <p class="t1-muted">{nbText('rel', 'noCause')}</p> : (
      <ul class="t1-causes">{d.causes.map((c, i) => <li key={i}><small>{padDay(c.day)}</small> {c.from} → {c.to} · {c.text} <span class="chip">{c.status}</span></li>)}</ul>
    )}
  </>;
}

export function TeamPair({ s, id, openWeek }: { s: GameState; id: string; openWeek: () => void }) {
  const [a, b] = id.split('|') as [string, string];
  const [sel, select] = useState('');
  const d = pairDetail(s, a, b, R);
  if (!d) return null;
  const edge = relMapView(s, R).edges.find((e) => e.kind === 'pair' && e.members.includes(a) && e.members.includes(b));
  const art = pairArt(a, b);
  const shared = pastScenes(s, R, [a, b]);
  const pictures = new Map(shared.length ? roadCards(s).map((c) => [c.id, c.image]) : []);
  const sc = sel ? tutScene(sel) : null;
  const canPlan = available(s, R) && s.day % 7 < 5 && !personalDay(s) && !firstWeekend(s);
  const face = (x: string) => <span class="t1-orb small" style={tone(x)}><img {...memberImg(portraitUrl(cardArt(x)), 'face', { screen: 'team' })} alt={nameOf(s, x)} /></span>;
  return <div class="t1-pair">
    <div class="t1-pairart" style={art ? { backgroundImage: 'url(' + portraitUrl(art) + ')' } : undefined}>
      {!art && <>{face(a)}{face(b)}</>}
    </div>
    <div class="t1-scroll nb-body" data-scroll="pair">
      <div class="t1-link" style={{ '--a': memberColor(a)?.bg, '--b': memberColor(b)?.bg, '--k': edge?.style.color } as never}>
        {face(a)}<span><b class="t1-bigstage">{d.label ?? RELMAP_TEXT.noStage}{edge?.arrow && ' ' + ARROW[edge.arrow]}</b></span>{face(b)}
      </div>
      <h2>{d.title}</h2>
      <Detail d={d} />
      <h3>{T.together}</h3>
      {!shared.length && !d.causes.length && !(s.duo?.length) && <p class="t1-muted">{T.noTogether}</p>}
      <div class="t1-shared">{shared.map((x) => <button key={x.id} class="t1-photo" data-shared={x.id}
        style={{ backgroundImage: 'url(' + portraitUrl(pictures.get(x.id) ?? PRACTICE_BG) + ')' }} onClick={() => select(x.id)}>
        <span><small>{seenWeek(x.day)}</small>{x.title.replace(/^(DAY|WEEK) \d+( · )?/, '')}</span></button>)}</div>
      <DuoBook s={s} focus={null} pair={[a, b]} />
      {d.causes.length > 0 && <Causes d={d} head={nbText('rel', 'causes') || '있었던 일'} />}
    </div>
    {canPlan && <button class="t1-cta" data-team-plan onClick={openWeek}>{T.schedule}</button>}
    {sc && <TutScene s={s} v={tutView(s, R, sc)} run={() => {}} replay={() => select('')} modal />}
  </div>;
}

export function TeamMgr({ s, id, nav }: { s: GameState; id: string; nav: TeamNav }) {
  const d = managerDetail(s, id, R);
  if (!d) return null;
  const rel = memberRel(s, id);
  return <div class="t1-pair">
    <div class="t1-pairart face" style={{ backgroundImage: 'url(' + portraitUrl(bigArt(id)) + ')', ...memberBg(asMember(bigArt(id), 'team'), 'chest', { screen: 'team' }) }} />
    <div class="t1-scroll nb-body" data-scroll="mgr">
      <h2>{d.title}</h2>
      <p class="t1-bigstage solo">{d.label ?? RELMAP_TEXT.noStage}</p>
      {rel && <div class="t1-tiles three">{rel.bars.map((b) => <div key={b.key} data-rel={b.key}>{b.label}<b>{b.value}</b></div>)}</div>}
      {rel && <p class="t1-muted">{rel.guardLegend}<br />{rel.recentHead} {rel.recent}</p>}
      <Detail d={d} />
      <Causes d={d} head={T.mgrTogether} />
      <button class="t1-row" onClick={() => nav.go('big', id, 'members')}>{fill(TEAM.members.openMember, { name: nameOf(s, id) })}<span aria-hidden="true">›</span></button>
    </div>
  </div>;
}

export function TeamCo({ s }: { s: GameState }) {
  const [sel, set] = useState<string | null>(null);
  const d = sel ? companyDetail(s, sel, R) : null;
  return <div class="t1-scroll nb-body t1-old" data-scroll="co">
    <h2>{RELMAP_TEXT.companyHead}</h2>
    <div class="t1-co">
      <ul class="nb-pairs nb-show">{companyRows(s, R).map((r) => <li key={r.id}>
        <button class={'nb-row' + (sel === r.id ? ' on' : '')} aria-pressed={sel === r.id} onClick={() => set(r.id)}>
          <span class="nb-rname">{r.name} → 회사</span><span class="nb-rlabel">{r.label ?? '—'}</span></button></li>)}</ul>
      {d && <RelBox s={s} pair={null} d={d} onClose={() => set(null)} />}
    </div>
  </div>;
}

export function TeamRelList({ s, nav }: { s: GameState; nav: TeamNav }) {
  const [group, setGroup] = useState<RelGroup>('pair');
  return <div class="t1-scroll nb-body t1-old" data-scroll="rellist">
    <RelList s={s} group={group} sel={null} pickGroup={setGroup} setSel={(k) => group === 'pair' ? nav.go('pair', k) : group === 'mgr' ? nav.go('mgr', k) : nav.go('co')} />
    <DuoBook s={s} focus={null} />
  </div>;
}

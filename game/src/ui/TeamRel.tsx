// TEAM 「관계」(DEC-201 · 369): 가운데 나, 둘레 멤버 지도 → 두 사람 · 나와 멤버 상세. 아는 만큼만 보인다(단계가 없으면 「미정」). 상태는 읽기만 함.
import { useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { R } from '../game';
import { featureOpen } from '../core/opening';
import { pairKey } from '../core/model';
import { cracked } from '../core/life/bond';
import { available } from '../core/studio';
import { firstWeekend } from '../core/first-week08';
import { personalDay } from '../core/week-plan';
import { syncOf } from '../core/duo-practice';
import { tutScene, tutView } from '../core/tutscene';
import { TutScene } from './TutScene';
import { DuoScript } from './Duo';
import { Sheet } from './kit';
import { RelBox } from './Notebook';
import { companyDetail, companyRows, managerDetail, memberRel, nbText, pairDetail, relMapView, RELMAP_TEXT, type CauseRow, type MapEdge } from './notebook-view';
import { memberColor } from './vn-logic';
import { portraitUrl } from './Face';
import { given } from './week-lights';
import { padDay } from './BookPages';
import { faceArt } from './new-art';
import { teamArt } from './pulse/parts';
import { colorOf } from './WeekBlocks';
import './quiet-pages.css';
import relmap from '../../data/relmap.json';
import { TEAM, bigArt, fill, type TeamNav } from './team-view';
import { pairMoments, pairOrder, pairScreenArt, pairWords } from './team-pair-view';

const T = TEAM.rel;
const ARROW = { up: '↑', down: '↓' } as const;
const arrowText = (a: 'up' | 'down') => (a === 'up' ? RELMAP_TEXT.arrowUp : RELMAP_TEXT.arrowDown);
const nameOf = (s: GameState, id: string) => s.members.find((m) => m.id === id)?.name ?? id;
const rankOf = (e: MapEdge) => (e.stage ? (relmap.stages[e.kind] as Record<string, { rank: number }>)[e.stage]?.rank ?? -1 : -1);
const colorOfMember = (id: string) => memberColor(id)?.bg ?? '#b794ff';
/** 얼굴 사진: 첫 팀 네 명은 LINK 큰 얼굴 */
export const faceShot = (id: string): string => (['T01', 'T02', 'T03', 'T20'].includes(id) ? `art/link-team/${id}.webp` : bigArt(id));
const Face = ({ id }: { id: string }) => <span class="t1-orb" style={{ '--c': colorOfMember(id) } as never}><img src={portraitUrl(faceShot(id))} alt="" /></span>;
const GUARD = '#ffb3b3';
/** 호감도 · 신뢰도 · 경계심: 숫자와 픽셀 칸 열 개 */
function Gauges({ rows, color }: { rows: { key: string; label: string; value: number }[]; color: string }) {
  return <div class="tp-gauges">{rows.map((r) => <div key={r.key} data-rel={r.key}><span>{r.label}</span><b>{r.value}</b>
    <u aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} style={i < Math.round(r.value / 10) ? { background: r.key === 'guard' ? GUARD : color } : undefined} />)}</u></div>)}</div>;
}

type Pt = { x: number; y: number };
/** 「나」의 자리. 세 명이면 아래 얼굴이 바로 밑이라 위로 올려 이름표 자리를 냄 */
const centerOf = (n: number): Pt => ({ x: 50, y: n === 3 ? 41 : 49 });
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
function shape(e: MapEdge, ids: string[], p: Pt[], rift = false): { d: string; chip: Pt } {
  const at = e.members.map((id) => ids.indexOf(id)).sort((a, b) => a - b), CENTER = centerOf(ids.length);
  if (e.kind === 'mgr') {
    const q = p[at[0]!]!;
    const t = q.x === CENTER.x ? 0.47 : q.y < CENTER.y ? 0.5 : 0.6;
    return { d: `M${CENTER.x} ${CENTER.y}L${q.x} ${q.y}`, chip: { x: CENTER.x + (q.x - CENTER.x) * t, y: CENTER.y + (q.y - CENTER.y) * t } };
  }
  const a = p[at[0]!]!, b = p[at[1]!]!;
  if (ids.length === 4 && at[1]! - at[0]! === 2) {
    const c = { x: at[0] === 0 ? 36 : 64, y: 86 };
    // 이름 칩은 위쪽 끝에서 3할 자리: 매니저 선 칩 두 줄의 한가운데라 어느 쪽에도 붙지 않음
    // 갈등 칩은 언제나 보이고 매니저 선 칩과 함께 뜨므로 한가운데(DEC-369 자리에서는 좁은 폰에서 누르는 칸이 겹침)
    const u = rift ? 0.5 : 0.31;
    return { d: `M${a.x} ${a.y}Q${c.x} ${c.y} ${b.x} ${b.y}`, chip: { x: a.x * (1 - u) ** 2 + c.x * 2 * u * (1 - u) + b.x * u * u, y: a.y * (1 - u) ** 2 + c.y * 2 * u * (1 - u) + b.y * u * u } };
  }
  return { d: `M${a.x} ${a.y}L${b.x} ${b.y}`, chip: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - (ids.length === 4 && a.x === b.x ? -1 : 0) } }; // 세로 선 칩은 조금 위: 휜 선의 칩과 나란히 붙지 않게
}

/** 선 굵기 · 밝기: 가까운 사이만 굵고 빛남(rank -1 = 미정) */
const LINE = [[1.4, 0.35], [1.4, 0.5], [3, 0.9], [5.5, 1], [7, 1]] as const;

export function TeamRelMap({ s, nav }: { s: GameState; nav: TeamNav }) {
  const [focus, setFocus] = useState<string | null>(null);
  if (!featureOpen(s, 'social', R)) return <p class="t1-empty">{nbText('rel', 'locked')}</p>;
  if (!s.members.length) return <p class="t1-empty">{T.none}</p>;
  const map = relMapView(s, R);
  const ids = map.nodes.map((n) => n.id);
  const p = spots(ids.length), CENTER = centerOf(ids.length);
  const openEdge = (e: MapEdge) => e.kind === 'mgr' ? nav.go('mgr', e.members[0]) : nav.go('pair', pairKey(e.members[0]!, e.members[1]!));
  const dim = (e: MapEdge) => !!focus && !e.members.includes(focus);
  const byRank = (a: MapEdge, b: MapEdge) => rankOf(b) - rankOf(a);
  const pairs = map.edges.filter((e) => e.kind === 'pair');
  // 갈등이 깊은 둘: 선은 산호색, 오른쪽 맨 위에 한 장(운영 창 재기획 관계 A안). 조정은 아직 운영 창에 있음
  const rifts = new Set(cracked(s, R).map((x) => pairKey(x.a, x.b)));
  const isRift = (e: MapEdge) => e.kind === 'pair' && rifts.has(pairKey(e.members[0]!, e.members[1]!));
  const lines = map.edges.map((e) => ({ e, ...shape(e, ids, p, isRift(e)) }));
  const worst = [...rifts][0], worry = worst && pairs.find((e) => pairKey(e.members[0]!, e.members[1]!) === worst);
  const rest = pairs.filter((e) => e !== worry), room = worry ? 1 : 2;
  const changed = rest.filter((e) => e.arrow).sort(byRank).slice(0, room);
  const nearest = rest.filter((e) => e.stage && !isRift(e)).sort(byRank).slice(0, room);
  const colorOf = (id: string) => map.nodes.find((n) => n.id === id)!.color;
  /** 선의 양 끝(자리 · 색): 매니저 선은 흰빛에서 멤버 색으로 */
  const ends = (e: MapEdge) => {
    const at = e.members.map((id) => ({ p: p[ids.indexOf(id)]!, c: colorOf(id) }));
    return e.kind === 'mgr' ? [{ p: CENTER, c: '#f1e9ff' }, at[0]!] : at;
  };
  const pairTitle = (a: string, b: string) => fill(T.pairOpen, { 이름A: given(s, a), 이름B: given(s, b) });
  const title = (e: MapEdge) => e.kind === 'mgr' ? fill(T.toMe, { name: nameOf(s, e.members[0]!) }) : fill(T.pairOpen, { 이름A: nameOf(s, e.members[0]!), 이름B: nameOf(s, e.members[1]!) });
  const card = (e: MapEdge) => {
    const [a, b] = e.members as [string, string], art = pairScreenArt(a, b);
    return <button key={e.id} class={'t1-photo ' + (e.arrow ?? '')} data-change={e.id} style={art ? { backgroundImage: 'url(' + portraitUrl(art.file) + ')' } : undefined} onClick={() => openEdge(e)}>
      <span><small data-rift={isRift(e) || undefined}>{isRift(e) ? `${T.crack} · ${fill(T.crackEffect, { n: Math.round((1 - R.worldPair.growth.crack) * 100) })}` : e.arrow === 'down' ? T.farther : e.stage ?? RELMAP_TEXT.noStage}</small>{pairTitle(a, b)}</span></button>;
  };
  const node = focus ? map.nodes.find((n) => n.id === focus) : null;
  /** 그 사람의 줄: 나 먼저, 다음은 가까운 순 */
  const mine = node ? map.edges.filter((e) => e.members.includes(node.id)).sort((a, b) => (a.kind === b.kind ? byRank(a, b) : a.kind === 'mgr' ? -1 : 1)) : [];
  const weight = (e: MapEdge) => { const [w, o] = isRift(e) ? [3, 1] as const : LINE[rankOf(e) + 1]!; return !focus ? [w, o] : dim(e) ? [w, 0.12] : [Math.max(w, 2.4), 1]; };
  return (
    <div class="t1-rel">
      <section class="t1-sky nb-map" aria-label={RELMAP_TEXT.mapLabel}>
        <svg class="t1-glow" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {lines.map(({ e, d }, i) => rankOf(e) >= 2 && !dim(e) && !isRift(e) && <path key={e.id} d={d} fill="none" stroke={'url(#t1g' + i + ')'} style={{ strokeWidth: '16px', opacity: 0.55 }} stroke-linecap="round" vector-effect="non-scaling-stroke" />)}
        </svg>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>{lines.map(({ e }, i) => { const [from, to] = ends(e); return <linearGradient key={e.id} id={'t1g' + i} gradientUnits="userSpaceOnUse" x1={from!.p.x} y1={from!.p.y} x2={to!.p.x} y2={to!.p.y}>
            <stop offset="0.12" stop-color={from!.c} /><stop offset="0.88" stop-color={to!.c} /></linearGradient>; })}</defs>
          {lines.map(({ e, d }, i) => { const [w, o] = weight(e); return <path key={e.id} class={'t1-edge' + (dim(e) ? ' dim' : '')} d={d} fill="none" stroke={isRift(e) ? GUARD : 'url(#t1g' + i + ')'}
            style={{ strokeWidth: w + 'px', opacity: o }} stroke-linecap="round" vector-effect="non-scaling-stroke" />; })}
          {lines.map(({ e, d }) => <path key={'h' + e.id} class="t1-hit" data-edge={e.id} d={d} fill="none" vector-effect="non-scaling-stroke" onClick={() => openEdge(e)} />)}
        </svg>
        {lines.filter(({ e }) => isRift(e) ? !dim(e) : e.stage && (focus ? !dim(e) : rankOf(e) >= 1)).map(({ e, chip }) => (
          <button key={e.id} class="t1-stage" data-edge={e.id} style={{ left: chip.x + '%', top: chip.y + '%' }}
            data-rift={isRift(e) || undefined} aria-label={title(e) + ' ' + (isRift(e) ? T.crack : e.stage) + (e.arrow ? ' ' + arrowText(e.arrow) : '')} onClick={() => openEdge(e)}>
            <span>{isRift(e) ? T.crack : e.stage}{e.arrow && !isRift(e) && <b aria-hidden="true">{ARROW[e.arrow]}</b>}</span>
          </button>
        ))}
        <div class="t1-me" style={{ left: CENTER.x + '%', top: CENTER.y + '%' }} aria-hidden="true">{T.me}</div>
        {map.nodes.map((n, i) => (
          <button key={n.id} class={'t1-node' + (focus && focus !== n.id ? ' dim' : '')} style={{ left: p[i]!.x + '%', top: p[i]!.y + '%', '--c': n.color } as never}
            aria-pressed={focus === n.id} aria-label={fill(RELMAP_TEXT.linesOf!, { name: n.name })} onClick={() => setFocus(focus === n.id ? null : n.id)}>
            <Face id={n.id} /><span class="t1-fname">{given(s, n.id)}</span>
          </button>
        ))}
      </section>
      <div class="t1-relside">
        <div class="t1-relscroll" data-scroll="relside">
          {node ? <div class="t1-focus" role="group" aria-label={fill(RELMAP_TEXT.linesOf!, { name: node.name })}>
            <button type="button" class="tp-who" data-focus-member onClick={() => nav.go('big', node.id, 'members')} aria-label={fill(TEAM.members.openMember, { name: node.name })}>{node.name}<span aria-hidden="true">›</span></button>
            <Gauges rows={node.nums} color={node.color} />
            {mine.map((e) => { const other = e.members.find((x) => x !== node.id); return (
              <button key={e.id} class="t1-row nb-row" onClick={() => openEdge(e)}>
                {e.kind === 'mgr' ? <><i class="tp-me" aria-hidden="true">{T.me}</i><span>{T.me}</span></> : <><Face id={other!} /><span>{given(s, other!)}</span></>}
                <em data-rift={isRift(e) || undefined}>{isRift(e) ? T.crack : e.stage ?? RELMAP_TEXT.noStage}{e.arrow && ' ' + ARROW[e.arrow]}<span class="tp-go-mark" aria-hidden="true"> ›</span></em>
              </button>
            ); })}
          </div> : <>
            {worry && <><h3>{T.worry}</h3>{card(worry)}</>}
            <h3>{!changed.length ? T.near : changed.every((e) => e.arrow === 'up') ? T.weekCloser : T.week}</h3>
            {changed.length ? changed.map(card) : nearest.length ? nearest.map(card) : <p class="t1-muted">{T.none}</p>}
          </>}
        </div>
      </div>
    </div>
  );
}

const Causes = ({ rows }: { rows: CauseRow[] }) => <ul class="t1-causes">{rows.map((c, i) => <li key={i}><small>{padDay(c.day)}</small> {c.from} → {c.to} · {c.text} <span class="chip">{c.status}</span></li>)}</ul>;

/** 두 사람 상세(DEC-369). moment = 고른 함께한 순간의 id(빈 글 = 처음 상태). 뒤로 가기가 먼저 풀 수 있게 MePane이 가짐 */
export function TeamPair({ s, id, openWeek, moment, pick }: { s: GameState; id: string; openWeek: () => void; moment: string; pick: (id: string) => void }) {
  const [a, b] = id.split('|') as [string, string];
  const [replay, setReplay] = useState(false);
  const [more, setMore] = useState(false);
  const d = pairDetail(s, a, b, R);
  if (!d) return null;
  const edge = relMapView(s, R).edges.find((e) => e.kind === 'pair' && e.members.includes(a) && e.members.includes(b));
  const art = pairScreenArt(a, b), order = pairOrder(a, b);
  const words = pairWords(s, a, b), moments = pairMoments(s, a, b);
  const on = moments.find((m) => m.id === moment);
  const empty = !moments.length && !Object.keys(words).length;
  const canPlan = available(s, R) && s.day % 7 < 5 && !personalDay(s) && !firstWeekend(s);
  const sync = syncOf(s, R, a, b), max = R.duoPractice.max;
  const hasMore = d.causes.length > 0 || d.tags.length > 0 || (!!d.oneLiner && Object.keys(words).length > 0);
  // 제목에 이미 두 이름이 있으니 앞의 「이름, 이름:」은 떼고 보임
  const oneLine = d.oneLiner?.replace(/^[^:“”]{2,20}: /, '') ?? nbText('rel', 'noLine');
  const head = <>
    <small>{d.label ?? RELMAP_TEXT.noStage}{edge?.arrow && ' ' + ARROW[edge.arrow]}</small>
    <b>{fill(T.pairOpen, { 이름A: given(s, a), 이름B: given(s, b) })}{hasMore && <span aria-hidden="true"> ›</span>}</b>
  </>;
  const sc = replay && on?.kind === 'story' ? tutScene(on.id) : null;
  const entry = replay && on?.kind === 'duo' ? s.duo?.find((e) => e.id === on.id) : undefined;
  const image = on?.image ?? art?.file;
  const framed = !on || on.image.startsWith('activity-cards/');
  return <div class="t1-pair tp-pair" data-pair={id} data-moment={on?.id}>
    <div class={'tp-art' + (framed ? ' framed' : '')} aria-hidden="true">
      {image ? <img key={image} src={portraitUrl(image)} alt="" style={framed && art && image === art.file ? { height: art.h + '%', top: art.top + '%' } : undefined} />
        : <div class="tp-faces"><Face id={order[0]} /><Face id={order[1]} /></div>}
    </div>
    <div class="tp-head">
      {hasMore ? <button type="button" class="tp-title" data-pair-more onClick={() => setMore(true)}>{head}</button> : <div class="tp-title">{head}</div>}
      <div class="tp-sync" aria-label={`${T.sync} ${sync} / ${max}`}><span aria-hidden="true">{T.sync}</span>{Array.from({ length: max }, (_, i) => <i key={i} class={i < sync ? 'on' : ''} />)}</div>
    </div>
    {on ? <button type="button" class="tp-act px-btn" data-replay onClick={() => setReplay(true)}>{T.replay}</button>
      : canPlan && !empty && <button type="button" class="tp-act px-btn" data-team-plan onClick={openWeek}>{T.schedule}</button>}
    {order.map((who, i) => {
      const other = order[1 - i]!, w = words[who], line = on?.lines[who];
      if (on ? !line : !w) return null;
      return <div key={who} class={'tp-side ' + (i ? 'r' : 'l')} data-word={who}>
        {on ? <><small>{given(s, who)}</small><p>“{line}”</p></>
          : <><small>{given(s, who)} → {given(s, other)}</small><b>{w!.tag}</b><p>“{w!.quote}”</p></>}
      </div>;
    })}
    {empty ? <div class="tp-empty"><p>{oneLine}</p>{canPlan && <button type="button" class="tp-go px-btn-main" data-team-plan onClick={openWeek}>{T.schedule}</button>}</div> : <>
      {!on && !Object.keys(words).length && <p class="tp-line">{oneLine}</p>}
      {moments.length > 0 && <div class="tp-moments">
        <div class={'tp-strip' + (moments.length > 3 ? ' many' : '')} data-scroll="moments">{moments.map((m) => <button type="button" key={m.id} data-shared={m.id} aria-pressed={on?.id === m.id} aria-label={m.title}
          class={on ? (on.id === m.id ? 'on' : 'off') : ''} onClick={() => pick(on?.id === m.id ? '' : m.id)}><img src={portraitUrl(m.image)} alt="" /></button>)}</div>
        <p>{on?.title ?? T.moments}</p>
      </div>}
    </>}
    {more && <Sheet class="t1-sheet tp-sheet" label={nbText('rel', 'causes') || '있었던 일'} onDismiss={() => setMore(false)}>
      <div class="t1-sheethead"><b>{d.title}</b><button type="button" aria-label={TEAM.common.close} onClick={() => setMore(false)}>×</button></div>
      <p class="t1-oneline">{oneLine}</p>
      {d.tags.length > 0 && <p class="t1-tags">{d.tags.map((t, i) => <span key={i} class="chip">{t.from && t.to ? `${t.from} → ${t.to} ` : ''}{t.text}</span>)}</p>}
      <h3>{nbText('rel', 'causes') || '있었던 일'}</h3>
      {d.causes.length ? <Causes rows={d.causes} /> : <p class="t1-muted">{nbText('rel', 'noCause')}</p>}
    </Sheet>}
    {entry && <Sheet class="t1-sheet tp-sheet" label={on!.title} onDismiss={() => setReplay(false)}>
      <div class="t1-sheethead"><span /><button type="button" aria-label={TEAM.common.close} onClick={() => setReplay(false)}>×</button></div>
      <DuoScript entry={entry} />
    </Sheet>}
    {sc && <TutScene s={s} v={tutView(s, R, sc)} run={() => {}} replay={() => setReplay(false)} modal />}
  </div>;
}

export function TeamMgr({ s, id, nav }: { s: GameState; id: string; nav: TeamNav }) {
  const d = managerDetail(s, id, R);
  if (!d) return null;
  const rel = memberRel(s, id);
  return <div class="t1-pair tp-mgr">
    <div class="tp-mgrart" aria-hidden="true" style={{ backgroundImage: 'url(' + portraitUrl(bigArt(id)) + ')' }} />
    <div class="t1-scroll nb-body tp-mgrside" data-scroll="mgr">
      <small class="tp-stage">{d.label ?? RELMAP_TEXT.noStage}{d.tags.map((t) => ' · ' + t.text)}</small>
      <h2>{fill(T.mine, { name: given(s, id) })}</h2>
      {rel && <Gauges rows={rel.bars} color={colorOfMember(id)} />}
      <p class="tp-oneline">{d.oneLiner ?? <span class="t1-muted">{nbText('rel', 'noLine')}</span>}</p>
      <h3>{T.mgrTogether}</h3>
      {d.causes.length === 0 ? <p class="t1-muted">{nbText('rel', 'noCause')}</p> : (
        <ul class="t1-causes">{d.causes.map((c, i) => <li key={i}><small>{padDay(c.day)}</small> {c.text}{c.status === '미해결' && <span class="chip">{c.status}</span>}</li>)}</ul>
      )}
      {rel && <p class="t1-muted tp-recent">{rel.recent && <>{rel.recentHead} {rel.recent}<br /></>}{rel.guardLegend}</p>}
      <button class="t1-row" onClick={() => nav.go('big', id, 'members')}>{fill(TEAM.members.openMember, { name: nameOf(s, id) })}<span aria-hidden="true">›</span></button>
    </div>
  </div>;
}

export function TeamCo({ s }: { s: GameState }) {
  const rows = companyRows(s, R);
  const [sel, set] = useState(rows[0]?.id ?? '');
  return <div class="t1-co" role="group" aria-label={RELMAP_TEXT.companyHead}>
    <h2>{RELMAP_TEXT.companyHead}</h2>
    {rows.map((r) => {
      const on = r.id === sel, d = on ? companyDetail(s, r.id, R) : null;
      return <button type="button" key={r.id} data-co={r.id} aria-pressed={on} style={{ '--c': colorOf(r.id) } as never} onClick={() => set(r.id)}>
        <img src={portraitUrl(teamArt(r.id) ?? faceArt(r.id))} alt="" draggable={false} />
        <span><em>{given(s, r.id)}</em><b>{r.label ?? nbText('rel', 'noLabel')}</b>
          {d && <span class="t1-co-more"><span>{d.oneLiner ?? nbText('rel', 'noLine')}</span>{d.causes.slice(0, 2).map((c, i) => <small key={i}>{c.text}</small>)}</span>}</span>
      </button>;
    })}
  </div>;
}

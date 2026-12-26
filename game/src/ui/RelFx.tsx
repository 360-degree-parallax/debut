// 관계 변화 연출 「이어지는 두 불빛」(DEC-195). 매니저 불빛(민트)과 멤버 불빛(멤버 색)이 가까워지거나 멀어짐.
// 작은 변화는 누르기를 막지 않고, 단계 변화만 화면 전체를 덮음(누르면 끝, 닫기 버튼 없음).
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { CHAT, stageDef } from '../core/chat';
import { render } from '../text/josa';
import fx from '../../data/rel-fx-ui.json';
import { memberColor } from './vn-logic';
import { halfFile } from './member-art';
import { portraitUrl } from './Face';
import type { RelFxPlan } from './rel-fx';
import './rel-fx.css';

const MINT = '#bafffc';
// 확정 그림(DEC-309, 993×459): 매니저 불빛(민트)과 멤버 불빛(멤버 색)을 잇는 매끈한 선 하나. 멀어지면 가운데가 끊김.
const SMALL = 'M113 239C190 272 290 200 396 233', SMALL_CUT = ['M113 239C142 251 173 255 207 250', 'M301 226C330 220 363 222 396 233'];
const BIG = 'M-19 205C182 287 315 124 535 239', BIG_TAIL = 'S669 287 726 251', BIG_CUT = ['M-19 205C60 237 130 242 214 226', 'M330 199C400 184 462 201 535 239'];
const orb = (x: number, y: number, c: string, r: number, cls: string) => <g class={'rf-orb ' + cls}>
  <circle cx={x} cy={y} r={r * 6} fill={`url(#rf-halo-${c === MINT ? 'a' : 'b'})`} />
  <circle cx={x} cy={y} r={r} fill="#fff" style={{ filter: `drop-shadow(0 0 9px ${c})` }} /></g>;

function Lights({ p, mc }: { p: RelFxPlan; mc: string }) {
  const up = p.dir === 'up', k = p.big ? 'big' : 'small';
  const paint = `url(#rf-th-${k})`, [x1, x2] = p.big ? [66, 726] : [113, 396];
  const thread = (d: string, width: number, cls: string, stroke = paint) => <path class={cls} d={d} pathLength="1" fill="none" stroke={stroke} stroke-width={width} stroke-linecap="round" />;
  return <svg class="rf-svg" viewBox="0 0 993 459" preserveAspectRatio="xMidYMid meet">
    <defs>
      <linearGradient id={'rf-th-' + k} gradientUnits="userSpaceOnUse" x1={x1} x2={p.big ? 535 : x2} y1="0" y2="0"><stop offset="0" stop-color={MINT} /><stop offset="1" stop-color={mc} /></linearGradient>
      <linearGradient id="rf-far" gradientUnits="userSpaceOnUse" x1={x1} x2={x2} y1="0" y2="0"><stop offset="0" stop-color={MINT} /><stop offset=".7" stop-color={mc} /><stop offset="1" stop-color={mc} stop-opacity="0" /></linearGradient>
      {[['a', MINT], ['b', mc]].map(([n, c]) => <radialGradient key={n} id={'rf-halo-' + n}><stop offset="0" stop-color={c} stop-opacity=".7" /><stop offset=".5" stop-color={c} stop-opacity=".2" /><stop offset="1" stop-color={c} stop-opacity="0" /></radialGradient>)}
    </defs>
    {up ? <>
      {p.big && <><g class="rf-glow wide">{thread(BIG + BIG_TAIL, 56, '', 'url(#rf-far)')}</g><g class="rf-glow">{thread(BIG + BIG_TAIL, 15, '', 'url(#rf-far)')}</g></>}
      {!p.big && <g class="rf-glow">{thread(SMALL, 13, '')}</g>}
      {thread(p.big ? BIG : SMALL, p.big ? 3.5 : 3, 'rf-draw')}
    </> : <g class="rf-cut">{(p.big ? BIG_CUT : SMALL_CUT).map((d, i) => <g key={i} class={i ? 'rf-out-r' : 'rf-out-l'}>{thread(d, p.big ? 3.5 : 3, '')}</g>)}</g>}
    {p.big ? orb(67, 229, MINT, 11, 'rf-pop') : <>{orb(113, 239, MINT, 8, 'rf-in-l')}{orb(396, 233, mc, 8, 'rf-in-r')}</>}
  </svg>;
}

export function RelFx({ plan: p, onTap }: { plan: RelFxPlan; onTap: () => void }) {
  const mc = memberColor(p.id)?.bg ?? '#8A939E';
  const total = CHAT.profiles.relStages.list.length;
  const lit = p.stage === undefined ? 0 : p.stage + 1;
  const lost = p.big && p.dir === 'down' && p.stage !== undefined ? p.stage + 1 : -1;
  const meter = p.stage !== undefined && <span class="rf-five">{Array.from({ length: total }, (_, i) =>
    <i key={i} class={i < lit ? (i === lit - 1 && p.big && p.dir === 'up' ? 'on new' : 'on') : i === lost ? 'lost' : ''} />)}</span>;
  const title = p.dir === 'up' ? fx.up : fx.down;
  // 고른 답이 두 줄 이상이면 대사가 올라오므로 글과 선을 위로 올림. 뒤에 장면이 없으면(결과 창 앞) 멤버 그림을 직접 세움
  const root = useRef<HTMLDivElement>(null);
  const [aside, setAside] = useState(false);
  const [alone, setAlone] = useState(false);
  useLayoutEffect(() => {
    const host = root.current?.parentElement;
    const t = host?.querySelector<HTMLElement>('.sl-reading .sl-text');
    if (t) setAside(t.offsetHeight > parseFloat(getComputedStyle(t).lineHeight) * 1.5);
    setAlone(!!host && !host.querySelector('.sl-stage'));
    host?.style.setProperty('--rf-mc', mc);
    return () => { host?.style.removeProperty('--rf-mc'); };
  }, []);
  const who = alone && p.big && /^T\d/.test(p.id);
  return <div ref={root} class={`vn-relfx ${p.big ? 'big' : 'small'} ${p.dir}${aside && !p.big ? ' high' : ''}${alone ? ' alone' : ''}`} aria-hidden="true" data-vn-stop={p.big ? '' : undefined}
    onClick={p.big ? e => { e.stopPropagation(); onTap(); } : undefined}>
    {p.big && <div class="rf-shade" />}
    {who && <img class="rf-who" src={portraitUrl(halfFile(p.id, 'base', 'A0'))} alt="" draggable={false} />}
    <Lights p={p} mc={mc} />
    {!p.big ? <div class={aside ? 'rf-msg aside' : 'rf-msg'}><h3>{title}</h3><div class="rf-row">{p.bits.map(b => <span key={b.label} class={'rf-v ' + (b.good ? 'good' : 'bad')}>{b.label}<b>{b.text}</b></span>)}</div></div> : <>
      <div class="rf-tx">
        <p>{render(fx.saved, { 이름: p.name })}</p>
        {p.was && p.was !== p.now && <s>{p.was}</s>}
        <h1 class={(p.now?.length ?? 0) > 8 ? 'long' : ''}>{p.now}</h1>
      </div>
      <div class="rf-bt">
        <div class="rf-row"><span class="rf-stage"><em>{stageDef(p.from!).name}</em><i aria-hidden="true">→</i>{stageDef(p.stage!).name}</span></div>
        {meter}
      </div>
    </>}
  </div>;
}

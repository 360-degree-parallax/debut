// 관계 변화 연출 「이어지는 두 불빛」(DEC-195). 매니저 불빛(민트)과 멤버 불빛(멤버 색)이 가까워지거나 멀어짐.
// 작은 변화는 누르기를 막지 않고, 단계 변화만 화면 전체를 덮음(누르면 끝, 닫기 버튼 없음).
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { CHAT, stageDef } from '../core/chat';
import { render } from '../text/josa';
import fx from '../../data/rel-fx-ui.json';
import { memberColor } from './vn-logic';
import type { RelFxPlan } from './rel-fx';
import './rel-fx.css';

const Y = 228, MINT = 'var(--fl-mint)';
/** 조각: 늘 같은 자리(난수 없음) */
const bits = (x: number, y: number, fill: string, n: number, r0: number, r1: number) => <g class="rf-bits">{Array.from({ length: n }, (_, i) => {
  const a = i / n * 6.283 + ((i * 7) % 10) / 50, r = r0 + ((i * 37) % 100) / 100 * (r1 - r0);
  return <circle key={i} cx={(x + Math.cos(a) * r).toFixed(1)} cy={(y + Math.sin(a) * r * .7).toFixed(1)} r={1.2 + ((i * 53) % 24) / 10} fill={fill} opacity={.35 + ((i * 29) % 65) / 100} />;
})}</g>;
const orb = (x: number, y: number, c: string, cls: string) => <g class={'rf-orb ' + cls}>
  <circle cx={x} cy={y} r={28} fill={c} opacity=".18" /><circle cx={x} cy={y} r={17} fill="none" stroke={c} stroke-width="2" opacity=".75" />
  <circle cx={x} cy={y} r={10} fill="#fff" style={{ filter: `drop-shadow(0 0 7px ${c})` }} /></g>;
const dim = (x: number, c: string, dx: number, cls: string) => <g class={'rf-orb ' + cls}><circle cx={x} cy={Y} r={26} fill={c} opacity=".16" />
  <circle cx={x} cy={Y} r={8} fill={c} opacity=".6" /><circle cx={x + dx} cy={Y} r={8} fill="none" stroke="#fff" stroke-opacity=".35" stroke-dasharray="2 3" /></g>;
const line = (d: string, stroke: string, extra: Record<string, unknown> = {}) => <path d={d} fill="none" stroke={stroke} stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" {...extra} />;

function Lights({ p, mc }: { p: RelFxPlan; mc: string }) {
  const up = p.dir === 'up';
  return <svg class="rf-svg" viewBox="0 0 993 459" preserveAspectRatio="xMidYMid meet">
    {!p.big && up && <>
      <path class="rf-glow" d={`M330 ${Y}H400M593 ${Y}H663`} stroke={MINT} stroke-opacity=".5" stroke-width="16" fill="none" />
      <path d={`M150 ${Y}H330M663 ${Y}H843`} stroke="#fff" stroke-opacity=".28" stroke-width="2" stroke-dasharray="1 9" stroke-linecap="round" />
      <g class="rf-in-l">{line(`M262 ${Y - 8}l8 8-8 8`, MINT, { opacity: .5 })}{line(`M286 ${Y - 8}l8 8-8 8`, MINT)}{orb(330, Y, MINT, '')}</g>
      <g class="rf-in-r">{line(`M731 ${Y - 8}l-8 8 8 8`, mc, { opacity: .5 })}{line(`M707 ${Y - 8}l-8 8 8 8`, mc)}{orb(663, Y, mc, '')}</g>
      {bits(330, Y, MINT, 20, 22, 74)}{bits(663, Y, mc, 20, 22, 74)}
    </>}
    {!p.big && !up && <>
      <g class="rf-out-l">{line(`M108 ${Y}H250l10-7 5 12 9-8`, '#c9b4c6', { opacity: .8 })}{dim(96, MINT, 84, '')}</g>
      <g class="rf-out-r">{line(`M885 ${Y}H745l-9 8-6-13-9 8`, '#c9b4c6', { opacity: .8 })}{dim(897, mc, -84, '')}</g>
      {bits(292, Y + 16, '#ff9dbb', 7, 6, 26)}{bits(702, Y + 16, '#ff9dbb', 7, 6, 26)}
    </>}
    {p.big && up && <>
      <path class="rf-glow" d="M66 262C210 324 330 220 452 280S600 404 706 408" stroke={MINT} stroke-opacity=".45" stroke-width="16" fill="none" stroke-linecap="round" />
      <defs><linearGradient id="rf-th" gradientUnits="userSpaceOnUse" x1="66" x2="706" y1="0" y2="0"><stop offset="0" stop-color="#BAFFFC" /><stop offset="1" stop-color={mc} /></linearGradient></defs>
      <path class="rf-draw" pathLength="1" d="M66 262C210 324 330 220 452 280S600 404 706 408" stroke="url(#rf-th)" stroke-width="3.5" fill="none" stroke-linecap="round" />
      {orb(66, 262, MINT, 'rf-pop')}{orb(706, 408, mc, 'rf-pop rf-late')}
      {bits(66, 262, MINT, 16, 20, 60)}{bits(706, 408, mc, 30, 24, 96)}
    </>}
    {p.big && !up && <>
      <g class="rf-out-l">{line('M66 262C150 296 226 286 300 262l12-10 6 16 12-9', '#c9b4c6', { opacity: .75 })}<circle cx="66" cy="262" r="8" fill={MINT} opacity=".55" /></g>
      <g class="rf-out-r">{line('M706 408C640 406 600 392 566 372l-12-3 5-15-15 1', '#c9b4c6', { opacity: .75 })}<circle cx="706" cy="408" r="8" fill={mc} opacity=".65" /></g>
      {bits(430, 310, '#ff9dbb', 12, 14, 90)}
    </>}
  </svg>;
}

export function RelFx({ plan: p, onTap }: { plan: RelFxPlan; onTap: () => void }) {
  const mc = memberColor(p.id)?.bg ?? '#8A939E';
  const total = CHAT.profiles.relStages.list.length;
  const lit = p.stage === undefined ? 0 : p.stage + 1;
  const lost = p.big && p.dir === 'down' && p.stage !== undefined ? p.stage + 1 : -1;
  const meter = p.stage !== undefined && <span class="rf-five">{Array.from({ length: total }, (_, i) =>
    <i key={i} class={i < lit ? (i === lit - 1 && p.big && p.dir === 'up' ? 'on new' : 'on') : i === lost ? 'lost' : ''} />)}</span>;
  const values = p.bits.map(b => <span key={b.label} class={'rf-v ' + (b.good ? 'good' : 'bad')}>{b.label}<b>{b.text}</b></span>);
  const title = p.dir === 'up' ? fx.up : fx.down;
  // 고른 답이 두 줄 이상이면 가운데 자리가 얼굴까지 올라가므로 왼쪽 위에 둠
  const root = useRef<HTMLDivElement>(null);
  const [aside, setAside] = useState(false);
  useLayoutEffect(() => {
    const t = root.current?.parentElement?.querySelector<HTMLElement>('.sl-reading .sl-text');
    if (t) setAside(t.offsetHeight > parseFloat(getComputedStyle(t).lineHeight) * 1.5);
  }, []);
  return <div ref={root} class={`vn-relfx ${p.big ? 'big' : 'small'} ${p.dir}`} aria-hidden="true" data-vn-stop={p.big ? '' : undefined}
    onClick={p.big ? e => { e.stopPropagation(); onTap(); } : undefined}>
    {p.big && <div class="rf-shade" />}
    <div class="rf-edge" />
    <Lights p={p} mc={mc} />
    {!p.big ? <div class={aside ? 'rf-msg aside' : 'rf-msg'}><h3>{title}</h3><div class="rf-row">{values}{meter}</div></div> : <>
      <div class="rf-tx">
        <p>{render(fx.saved, { 이름: p.name })}</p>
        {p.was && p.was !== p.now && <s>{p.was}</s>}
        <h1 class={(p.now?.length ?? 0) > 8 ? 'long' : ''}>{p.now}</h1>
      </div>
      <div class="rf-bt">
        <div class="rf-row"><span class="rf-stage"><em>{stageDef(p.from!).name}</em>{stageDef(p.stage!).name}</span>{values}</div>
        {meter}
      </div>
    </>}
  </div>;
}

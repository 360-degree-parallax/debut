// 비주얼노벨에서 고른 답으로 바뀐 지표(DEC-477). 상대는 인물 옆에 이름 · 숫자 · 막대로, 매니저 능력치는 대사의 「나」 옆에 칸으로 보인다. 얼굴과 대사를 가리지 않는다.
// 답한 줄에 머무는 동안만 보이고 누르기를 막지 않는다. 고르기 전에는 무엇이 바뀔지 보이지 않는다(DEC-194).
import { useEffect, useState } from 'preact/hooks';
import { RULES } from '../core/config';
import type { FxGauge } from '../core/choice-fx';
import { SKILL_NAME } from '../core/manager';
import { memberColor } from './vn-logic';
import { PxFace } from './pixel';
import './vn-gauge.css';

const good = (x: FxGauge) => (x.key === 'guard' ? x.by < 0 : x.by > 0);
const show = (n: number) => (Math.round(n * 10) / 10).toLocaleString('ko-KR');
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
/** 숫자가 세어지는 시간. 막대가 움직이는 시간과 같다 */
const COUNT_MS = 600;

/** 네모 점 그림. 1 = 칠한 칸 */
const ART = {
  heart: ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'],
  ring: ['0011100', '0100010', '1011101', '1010101', '1011101', '0100010', '0011100'],
  shield: ['1111111', '1111111', '1111111', '0111110', '0111110', '0011100', '0001000'],
  gem: ['0001000', '0011100', '0111110', '1111111', '0111110', '0011100', '0001000'],
  star: ['00000100000', '00000100000', '00001110000', '00001110000', '11111111111', '01111111110', '00111111100', '00111111100', '01111011110', '01100000110', '11000000011'],
};
const LOOK: Record<string, keyof typeof ART> = { chemi: 'heart', rapport: 'ring', guard: 'shield' };
const Dots = ({ name }: { name: keyof typeof ART }) => {
  const rows = ART[name], w = rows[0]!.length;
  return <svg class={'vg-ic ' + name} viewBox={`0 0 ${w} ${w}`} shape-rendering="crispEdges" aria-hidden="true">
    <path d={rows.flatMap((r, y) => [...r].flatMap((v, x) => (v === '1' ? `M${x} ${y}h1v1h-1z` : []))).join('')} />
  </svg>;
};

/** 앞의 값에서 지금 값까지 센다. at = 시작을 미루는 시간 */
function useCount(from: number, to: number, at: number): number {
  const [n, set] = useState(from);
  useEffect(() => {
    if (still()) return set(to);
    let raf = 0;
    const wait = setTimeout(() => {
      const t0 = performance.now();
      const tick = (t: number) => { const k = Math.min(1, Math.max(0, (t - t0) / COUNT_MS)); set(k < 1 ? from + (to - from) * (1 - (1 - k) ** 3) : to); if (k < 1) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    }, at);
    return () => { clearTimeout(wait); cancelAnimationFrame(raf); };
  }, []);
  return n;
}

function Row({ x, i }: { x: FxGauge; i: number }) {
  const min = x.min ?? 0, span = (x.max ?? 100) - min || 1, was = x.now - x.by, whole = [x.now, was].every(Number.isInteger);
  const n = useCount(was, x.now, 260 + i * 90), pos = (v: number) => Math.max(0, Math.min(100, (v - min) / span * 100));
  return <li key={x.key} data-label={x.label} class={(good(x) ? 'up' : 'down') + (LOOK[x.key] ? '' : ' named')} style={{ '--i': i } as Record<string, number>}>
    <Dots name={LOOK[x.key] ?? 'gem'} /><span>{x.label}</span>
    <b>{show(whole ? Math.round(n) : n)}{x.max ? `/${show(x.max)}` : ''}</b><em>{x.by > 0 ? '▲' : '▼'} {show(Math.abs(x.by))}</em>
    <u aria-hidden="true" class={LOOK[x.key]}><i style={{ width: pos(Math.min(n, was)) + '%' }} /><i class="vg-by" style={{ left: pos(Math.min(n, was)) + '%', width: Math.abs(pos(n) - pos(was)) + '%' }} /></u>
  </li>;
}

/** 상대(멤버 · 팀 밖 사람 · 팀)의 변화. 인물 오른쪽 */
export function VnGauge({ rows, nameOf }: { rows: FxGauge[]; nameOf: (id: string) => string }) {
  const people = [...new Set(rows.map((x) => x.who))];
  let i = 0;
  return <><i class="vg-shade" aria-hidden="true" /><div class="vn-gauge" data-many={people.length > 2 ? 'line' : rows.length + people.length > 5 ? 'tight' : undefined} role="status">
    {people.map((id) => <div class="vg-who" key={id} style={{ '--mc': memberColor(id)?.bg ?? '#cdbfe6' } as Record<string, string>}>
      <h3>{/^T\d/.test(id) && <PxFace id={id} />}{nameOf(id)}</h3>
      <ul>{rows.filter((x) => x.who === id).map((x) => <Row key={x.key} x={x} i={people.length > 2 ? i++ / 4 : i++} />)}</ul>
    </div>)}
  </div></>;
}

/** 매니저 능력치. 대사의 「나」 바로 옆. 단계가 오르면 별과 단계를 보인다 */
export function VnGaugeMe({ rows, named }: { rows: FxGauge[]; named: boolean }) {
  return <span class="vg-me" role="status">
    {!named && <span>나</span>}
    {rows.map((x) => {
      const steps = RULES.skillLevels, was = x.now - x.by, name = SKILL_NAME[x.key];
      if (!name) return <span class="vg-skill" key={x.key} data-label={x.label}>{x.label}<em>{x.by > 0 ? '▲' : '▼'} {show(Math.abs(x.by))}</em></span>;
      const hit = steps.filter((t) => was < t && t <= x.now).at(-1), level = steps.filter((t) => t <= x.now).length;
      const max = hit ?? x.max ?? x.now, on = Math.min(x.now, max);
      return <span class={'vg-skill' + (hit ? ' vg-rise' : '')} key={x.key} data-label={x.label}>
        {hit && <Dots name="star" />}{name}{hit && ` ${level}단계`}
        <span class="vg-pips" role="img" aria-label={`${show(on)}/${show(max)}`} data-long={max > 10 ? '' : undefined} style={{ '--p': on / max, '--was': Math.max(0, was) / max } as Record<string, number>}>
          {max <= 10 && Array.from({ length: max }, (_, i) => <i key={i} class={i < Math.floor(was) ? 'on' : i < on ? 'on new' : ''} style={{ '--i': i } as Record<string, number>} />)}
        </span>
        {!hit && <em>{x.by > 0 ? '▲' : '▼'} {show(Math.abs(x.by))}</em>}
      </span>;
    })}
  </span>;
}

// 사선으로 나눈 화면(시안 YA1x): 곡 · 편곡 · 타이틀. 누르거나 옆으로 밀면 그쪽이 넓어지고 밝아짐.
import type { ComponentChildren } from 'preact';
import { useRef } from 'preact/hooks';
import { art, px } from './Stage';

const SLANT: Record<number, number> = { 2: 11.6, 3: 7 };
/** 고른 쪽에 따라 칸 사이 선의 가운데 위치(%). */
function cuts(n: number, on: number): number[] {
  if (n === 2) return [on === 0 ? 59 : 41.25];
  const w = [0, 1, 2].map((i) => (i === on ? 50 : 25));
  return [w[0]!, w[0]! + w[1]!];
}

export interface Side { id: string; name: string; art: string; pos?: string; big: ComponentChildren; small: ComponentChildren }

export function Split({ sides, on, pick }: { sides: Side[]; on: number; pick: (i: number) => void }) {
  const x = useRef<number | null>(null);
  const s = SLANT[sides.length]!;
  const c = [-s, ...cuts(sides.length, on), 100 + s];
  const clamp = (v: number) => Math.max(0, Math.min(100, v));
  return (
    <div class="split" onPointerDown={(e) => { x.current = e.clientX; }}
      onPointerUp={(e) => {
        const d = x.current == null ? 0 : e.clientX - x.current;
        x.current = null;
        // 오른쪽으로 밀면 왼쪽 칸이 넓어짐
        if (Math.abs(d) > 45) pick(Math.max(0, Math.min(sides.length - 1, on - Math.sign(d))));
      }}>
      {sides.map((side, i) => {
        const a = c[i]!, b = c[i + 1]!;
        const l = clamp(a - s / 2), w = clamp(b + s / 2) - l;
        const at = (v: number) => `${(100 * (clamp(v) - l)) / w}%`;
        return (
          <button key={side.id} type="button" class={`split-side ${i === on ? 'on' : ''}`} aria-pressed={i === on} aria-label={side.name} data-side={side.id}
            style={{ left: l + '%', width: w + '%', clipPath: `polygon(${at(a + s / 2)} 0, ${at(b + s / 2)} 0, ${at(b - s / 2)} 100%, ${at(a - s / 2)} 100%)`, backgroundImage: `linear-gradient(transparent 40%, #120c24f0 92%), ${art(side.art)}`, backgroundPosition: `0 0, ${side.pos ?? '50% 35%'}` }}
            onClick={() => pick(i)} />
        );
      })}
      <div class={'split-shade' + (on && on === sides.length - 1 ? ' right' : '')} aria-hidden="true" />
      <svg class="split-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {c.slice(1, -1).map((v, i) => <line key={i} x1={v + s / 2} y1="0" x2={v - s / 2} y2="100" />)}
      </svg>
      {sides.map((side, i) => {
        const a = c[i]!, b = c[i + 1]!;
        return i === on
          ? <div key={side.id} class={'split-big' + (i && i === sides.length - 1 ? ' last' : '')} data-on={side.id} style={{ left: `calc(${clamp(a + s / 2 - (i ? 6 : 0))}% + ${px(36)})` }}>{side.big}</div>
          : <div key={side.id} class="split-small" style={{ left: clamp(a) + '%', width: clamp(b) - clamp(a) + '%' }}>{side.small}</div>;
      })}
    </div>
  );
}

/** 소리 모양 막대(시안 w12): 소리 파일이 없으면 흐린 모양만. */
export function Wave({ n = 70, seed, playing, lit = 0 }: { n?: number; seed: number; playing?: boolean; /** 0~1: 앞에서부터 밝힌 몫(DEC-219 노래 줄) */ lit?: number }) {
  return (
    <span class={'wave' + (playing ? ' on' : '')} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => <i key={i} class={i / n < lit ? 'lit' : undefined} style={{ height: Math.max(9, Math.abs(Math.sin(i * seed) * Math.sin(i * 1.73 + 0.7)) * 100) + '%', animationDelay: (i % 9) * -0.11 + 's' }} />)}
    </span>
  );
}

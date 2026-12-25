// 무대 위 포스터(DEC-294): 데뷔곡 · 편곡 · 타이틀이 같이 씀. 고른 것이 앞으로 크게, 누르거나 옆으로 밀면 바뀜.
import type { ComponentChildren } from 'preact';
import { useRef } from 'preact/hooks';
import { Half } from './Half';

export interface PosterSide { id: string; name: string; bg: string; who: string[]; note?: ComponentChildren }

export function Posters({ sides, on, pick }: { sides: PosterSide[]; on: number; pick: (i: number) => void }) {
  const x = useRef<number | null>(null);
  return (
    <div class={`po po-${sides.length}`} data-at={on} onPointerDown={(e) => { x.current = e.clientX; }}
      onPointerUp={(e) => {
        const d = x.current == null ? 0 : e.clientX - x.current;
        x.current = null;
        if (Math.abs(d) > 45) pick(Math.max(0, Math.min(sides.length - 1, on - Math.sign(d))));
      }}>
      <i class="po-beam" aria-hidden="true" />
      {sides.map((s, i) => (
        <button key={s.id} type="button" class={'split-side' + (i === on ? ' on' : '') + ` at${i}`} aria-pressed={i === on} aria-label={s.name} data-side={s.id} style={{ background: s.bg }} onClick={() => pick(i)}>
          {s.who.length === 1 ? <Half id={s.who[0]!} z={1.55} y={36} />
            : s.who.slice(0, 4).map((id, n) => <Half key={id} id={id} z={0.66} x={15 + n * (70 / Math.max(1, s.who.slice(0, 4).length - 1))} y={38} />)}
          <span class="po-name"><b>{s.name}</b>{s.note && <small>{s.note}</small>}</span>
        </button>
      ))}
    </div>
  );
}

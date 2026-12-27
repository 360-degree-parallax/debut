// 비주얼노벨에서 고른 답으로 바뀐 지표. LINK 왼쪽 게이지(LinkSide)와 같은 이름 · 숫자 · 막대로, 고르기 전 값에서 지금 값으로 움직인다.
// 답한 줄에 머무는 동안만 보이고 누르기를 막지 않는다. 고르기 전에는 무엇이 바뀔지 보이지 않는다(DEC-194).
import { useEffect, useState } from 'preact/hooks';
import type { FxGauge } from '../core/choice-fx';
import { memberColor } from './vn-logic';
import { PxFace } from './pixel';
import './vn-gauge.css';

const good = (x: FxGauge) => (x.key === 'guard' ? x.by < 0 : x.by > 0);
const show = (n: number) => (Math.round(n * 10) / 10).toLocaleString('ko-KR');

export function VnGauge({ rows, nameOf }: { rows: FxGauge[]; nameOf: (id: string) => string }) {
  const [live, setLive] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLive(true), 260); return () => clearTimeout(t); }, []);
  const people = [...new Set(rows.map((x) => x.who))];
  return <div class="vn-gauge" data-wide={people.length > 2 || (people.length > 1 && rows.length > 3) ? '' : undefined} role="status">
    {people.map((id) => <div class="vg-who" key={id} style={{ '--mc': memberColor(id)?.bg ?? '#cdbfe6' } as Record<string, string>}>
      <h3>{/^T\d/.test(id) && <PxFace id={id} />}{nameOf(id)}</h3>
      <ul>{rows.filter((x) => x.who === id).map((x) => {
        const n = live ? x.now : x.now - x.by, up = x.by > 0;
        return <li key={x.key} data-label={x.label} class={good(x) ? 'up' : 'down'}>
          <span>{x.label}</span><b>{show(n)}{x.max ? `/${show(x.max)}` : ''}</b><em>{up ? '▲' : '▼'} {show(Math.abs(x.by))}</em>
          <u aria-hidden="true"><i style={{ width: Math.max(0, Math.min(100, (n - (x.min ?? 0)) / ((x.max ?? 100) - (x.min ?? 0) || 1) * 100)) + '%' }} /></u>
        </li>;
      })}</ul>
    </div>)}
  </div>;
}

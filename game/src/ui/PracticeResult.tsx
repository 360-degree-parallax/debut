import { useState } from 'preact/hooks';
import { hasArt } from '../art';
import { bodyStillPath } from './bodyPath';
import { MemberFace, portraitUrl } from './Face';
import type { practiceRows } from './practice-result';
import './practice-result.css';

type Row = ReturnType<typeof practiceRows>[number];
function Stat({ stat }: { stat: Row['top'] }) {
  return <span class="pr-stat">{stat.label}<b>{stat.value > 0 ? '+' : ''}{stat.value}</b>
    {stat.tag && <span class="pr-tag" data-tier={stat.tag.index}>{stat.tag.label}</span>}
  </span>;
}

export function PracticeMember({ row }: { row: Row }) {
  const [selected, select] = useState<Row["top"] | null>(row.top);
  const path = bodyStillPath(row.id);
  return <details class="pr-member">
    <summary>
      <span class="pr-face">{hasArt(path) ? <img alt="" src={portraitUrl(path)} /> : <MemberFace id={row.id} size={44} />}</span>
      <strong>{row.name}</strong><Stat stat={row.top} />
    </summary>
    <div class="pr-list">{row.stats.map((stat, i) => stat.tag ?
      <div key={i}><button type="button" aria-expanded={selected?.change === stat.change} onClick={() => select(selected?.change === stat.change ? null : stat)}>
        <Stat stat={stat} />
      </button>
        {selected?.change === stat.change && <div class="pr-observe"><b>{stat.label} 관찰 기록</b>{stat.note}</div>}
      </div> : <Stat key={i} stat={stat} />)}</div>
  </details>;
}

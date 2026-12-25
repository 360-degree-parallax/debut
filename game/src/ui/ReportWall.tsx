// TEAM 「지나온 길」의 월말 보고 한 장(DEC-293): 건넨 사진 세 장과 도장 · 대표의 말, 아래에 그달 숫자.
import type { MonthReport } from '../core/model';
import { R } from '../game';
import { reportView } from '../core/month-report';
import { shortLine } from '../core/report-board';
import { Stamp } from './Stamp';
import { MonthRecap } from './CareerHistory';
import { img, topicPic } from './report-bits';
import './report-wall.css';

export function ReportWall({ rep }: { rep: MonthReport }) {
  const sub = reportView(rep, R)?.submitted;
  return <div class="rp-wall">
    {sub && <div class="rp-wall-photos">{sub.lines.map((l, i) => {
      const tone = rep.topics!.find((t) => t.kind === l.kind)!.tone, a = topicPic(l.kind, tone);
      return <figure key={l.kind} class={i ? undefined : 'first'}>
        <i style={{ backgroundImage: img(a.src), backgroundPosition: a.pos }} />
        <figcaption><b>{l.name}</b><span>{shortLine(l.text, tone, l.way === 'spin')}</span></figcaption></figure>;
    })}</div>}
    {sub && <p class="rp-wall-memo"><Stamp kind={sub.stamp} label={sub.stampLabel}>{sub.stampLabel}</Stamp><span>{sub.memo}</span></p>}
    <MonthRecap rep={rep} archive brief={!!sub} />
  </div>;
}

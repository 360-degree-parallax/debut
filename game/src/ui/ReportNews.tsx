// 「대표에게 보고」 도장 · 정산서 뒤의 두 화면(DEC-217): 정산 후 이야기 · 다음 달 개인 활동. 내용은 Review.tsx 그대로, 어두운 판.
import type { ComponentChildren } from 'preact';
import type { GameState, MonthReport } from '../core/model';
import { FirstDeposits, ProjectOffer, SettlementNotes } from './Review';
import { RT } from './report-bits';

type Run = (f: (s: GameState) => unknown) => void;
const Page = ({ head, children, foot }: { head: string; children: ComponentChildren; foot: ComponentChildren }) =>
  <section class="rp-screen rp-news" aria-label={head}>
    <div class="rp-panel">
      <div class="rp-head"><b>{head}</b></div>
      <div class="rp-scroll">{children}</div>
      {foot}
    </div>
  </section>;

export function ReportNews({ s, rep, children }: { s: GameState; rep: MonthReport; children: ComponentChildren }) {
  return <Page head={RT.deposit} foot={children}><SettlementNotes s={s} rep={rep} /><FirstDeposits s={s} rep={rep} /></Page>;
}
export function ReportOffer({ s, rep, run, children }: { s: GameState; rep: MonthReport; run: Run; children: ComponentChildren }) {
  return <Page head={RT.offer} foot={children}><ProjectOffer key={rep.month} s={s} rep={rep} run={run} /></Page>;
}

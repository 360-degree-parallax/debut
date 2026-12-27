// 「할 일과 기록」의 맡긴 일(운영 창 재기획 맡긴 일 B): 팬레터 · 일반 게시물 스위치와 대신 처리한 일.
import script from '../../../data/world-work.json';
import type { GameState } from '../../core/model';
import { entrusted, setEntrust, type Entrust } from '../../core/life/delegate';
import { logLine } from '../../core/life/workload';

const T = script.entrust;
export const ENTRUST_TAB = T.tab;
export function EntrustTab({ s, run }: { s: GameState; run: (f: (s: GameState) => unknown) => void }) {
  const log = s.teamOps?.work ?? [];
  return <div class="qp-entrust">
    {(['letters', 'posts'] as Entrust[]).map((k) => { const on = entrusted(s.teamOps, k); return <button key={k} type="button" role="switch" aria-checked={on} aria-label={T[k][0]} data-entrust={k} onClick={() => run((x) => setEntrust(x, k, !on))}>
      <span><b>{T[k][0]}</b><small>{T[k][1]}</small></span><i aria-hidden="true" /><em>{on ? T.on : T.off}</em>
    </button>; })}
    <p class="muted">{T.keep}</p>
    <h3>{T.done}</h3>
    {log.length ? log.map((x) => <p key={x.kind + (x.id ?? '') + x.day}>{logLine(x)}</p>) : <p class="muted">{T.none}</p>}
  </div>;
}

// 매니저 능력이 올라 새 답이 열린 순간(시안 NC2). 주간 결과를 확인한 뒤 한 장. 여러 개면 한 장에 모음.
import type { Rise } from './manager-unlock';
import { TEAM, fill } from './team-view';
import './manager-unlock.css';

export function ManagerUnlock({ rise, done }: { rise: Rise; done: () => void }) {
  const T = TEAM.office;
  const first = rise.raised.find((x) => rise.answers.some((a) => a.need[x.id])) ?? rise.raised[0]!;
  // 첫 카드에 적힌 능력으로 열린 답을 맨 위에
  const answers = [...rise.answers].sort((a, b) => Number(!!b.need[first.id]) - Number(!!a.need[first.id]));
  return <section class="mu" role="dialog" aria-modal="true" aria-label={T.unlockTitle} data-manager-unlock>
    <div class="mu-card">
      <b>{first.name}</b>
      <strong>{first.level}<small>{T.levelUnit}</small></strong>
      <span>{T.unlockNew}</span>
      <em>{answers[0]!.label}</em>
    </div>
    <div class="mu-copy">
      <h2>{T.unlockTitle}</h2>
      <p>{T.unlockSub}</p>
      <ul data-scroll="mu">{answers.map((a) => <li key={a.task + a.label}><b>{a.label}</b><small>{fill(T.unlockTask, { 업무: a.task })}</small></li>)}</ul>
      <button class="mu-go" onClick={done}>{T.confirm}</button>
    </div>
  </section>;
}

// 내 사원증(DEC-246, 시안 DK_ID). 옛 CareerDesk의 정보 · 기능 그대로: 직급 · 월급 · 근속 · 대표 신임(낱말) · 영향력(낱말) · 승진 수락 · 연봉 협상 · 인사 이력.
import { useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { canNegotiate, ensureCareer, influenceBand, promote, promotionCheck, raiseSalary, tenureMonths, trustBand, type Rank } from '../core/manager-career';
import { R } from '../game';
import { won } from '../core/ledger';
import rules from '../../config/rules.json';
import { outcomes, ranks } from './OfficeDesk';
import { NightSky, pixelStar, useBox } from './ManagerSky';
import { TEAM, fill, type TeamNav } from './team-view';
import { portraitUrl } from './Face';
import './manager-sky.css';

const T = TEAM.idcard;
const RANKS = rules.managerCareer.ranks.value as Rank[];
const TRUST = ['위험', '불만', '보통', '만족', '아주 만족'], PULL = ['낮음', '보통', '높음', '매우 높음'];

interface Cond { name: string; now: string; done: boolean; progress: number }
/** 다음 자리 조건. 판정은 promotionCheck 그대로, 숫자는 근속 달만 보임 */
function conditions(s: GameState): { to: Rank | null; ok: boolean; rows: Cond[] } {
  const view = { ...s };
  const check = promotionCheck(view, R), c = ensureCareer(view);
  if (!check.to) return { to: null, ok: false, rows: [] };
  const need = rules.managerCareer.promotion.value[check.to as 'senior' | 'chief'];
  const ok = (k: (typeof check.missing)[number]) => !check.missing.includes(k);
  const months = tenureMonths(view, R);
  const rows: Cond[] = [
    { name: fill(T.months, { name: ranks[c.rank], n: need.months }), now: fill(T.monthNow, { n: months }), done: ok('months'), progress: Math.min(1, months / need.months) },
    { name: need.wins > 1 ? fill(T.win, { n: need.wins }) : T.winOne, now: ok('performance') ? T.winDone : T.winNot, done: ok('performance'), progress: ok('performance') ? 1 : 0 },
    { name: T.trust, now: fill(ok('trust') ? T.enough : T.short, { name: TRUST[trustBand(view)]! }), done: ok('trust'), progress: ok('trust') ? 1 : 0 },
  ];
  if (need.minTier > 0) rows.unshift({ name: fill(T.tier, { name: R.company.tiers[need.minTier]! }), now: fill(T.tierNow, { name: s.company.tier }), done: ok('tier'), progress: ok('tier') ? 1 : 0 });
  return { to: check.to, ok: check.ok, rows };
}

export function ManagerCard({ s, run, nav }: { s: GameState; run: (f: (x: GameState) => void) => void; nav: TeamNav }) {
  const [note, tell] = useState('');
  const [history, show] = useState(false);
  const [ref, { w, h }] = useBox();
  const X = (v: number) => v * w / 993, Y = (v: number) => v * h / 459;
  const view = { ...s };
  const c = ensureCareer(view), next = conditions(s), review = c.review;
  const name = s.manager.name || TEAM.office.manager;
  const at = RANKS.indexOf(c.rank);
  const bw = Math.min(X(224), Y(318) / 1.42);
  return <div class="sk sk-full" data-manager="card"><div class="sk-stage" ref={ref}>
    <NightSky at="25% 50%" />
    <header class="sk-head" style={{ left: X(72) + 'px' }}>
      <button class="sk-back" aria-label={TEAM.common.back} onClick={nav.back}><span aria-hidden="true">‹</span><b>{T.title}</b></button>
    </header>
    <div class="sk-badge" style={{ left: X(92) + 'px', top: Y(84) + 'px', width: bw + 'px', height: bw * 1.42 + 'px' }}>
      <img alt="" src={portraitUrl('art/manager-id.png')} />
      <div><b>{name}</b><span>{ranks[c.rank]}</span></div>
    </div>
    <div class="sk-id" style={{ left: X(380) + 'px', width: X(921) - X(380) + 'px', top: Y(68) + 'px' }}>
      <h2>{fill(T.now, { name: ranks[c.rank] })}</h2>
      <p>{fill(T.pay, { target: won(c.salary), n: s.day + 1 })}</p>
      <p class="sk-extra">{fill(T.extra, { target: won(c.salary * 12), name: PULL[influenceBand(view)]! })}</p>
      <ol class="sk-ladder">{RANKS.map((r, i) => <li key={r} class={i < at ? 'done' : i === at ? 'on' : i === at + 1 ? 'next' : 'later'}>
        <svg viewBox="0 0 28 28" aria-hidden="true">{i === at ? <path class="sk-on" d={pixelStar(14, 14, 13)} /> : <rect class="sk-off" x="9" y="9" width="10" height="10" />}</svg><b>{ranks[r]}</b><small>{i === at ? T.current : fill(T.salary, { target: won(rules.managerCareer.salary.value[r]) })}</small></li>)}</ol>
      {review && !review.promoted
        ? <button class="sk-accept" data-promote disabled={!next.ok} onClick={() => run((x) => tell(promote(x) ? T.accepted : T.recheck))}>{fill(T.accept, { name: ranks[review.to] })}</button>
        : review?.promoted && canNegotiate(s)
          ? <><h3>{T.raise}</h3><div class="sk-raise">{rules.showOperations.value.raiseOptions.map((pct) => <button key={pct} data-raise={pct}
            onClick={() => run((x) => tell(pct === 0 ? (raiseSalary(x, 0) === 'accepted' ? T.kept : outcomes.closed) : outcomes[raiseSalary(x, pct)]))}>{pct ? fill(T.ask, { n: pct }) : T.keep}</button>)}</div></>
          : next.to
            ? <><h3>{fill(T.need, { name: ranks[next.to] })}{next.ok && ' · ' + T.wait}</h3>
              <div class="sk-conds">{next.rows.map((r) => <div key={r.name} class={r.done ? 'y' : ''}><b>{r.name}</b><span>{r.now}</span><i aria-hidden="true" style={{ width: r.progress * 100 + '%' }} /></div>)}</div></>
            : <h3>{T.top}</h3>}
      <p class="sk-note" role="status">{note}</p>
    </div>
    <div class="sk-idfoot" style={{ right: w - X(921) + 'px', bottom: Math.max(6, h - Y(446)) + 'px' }}>
      <button class="sk-ghost" data-history onClick={() => show(true)}>{T.history}</button>
    </div>
    {history && <div class="sk-history" role="dialog" aria-modal="true" aria-label={T.history}><div>
      <h3>{T.history}</h3>
      <ul>{c.history.map((x, i) => <li key={i}>{fill(T.row, { n: x.day + 1, name: ranks[x.rank], target: won(x.salary) })}</li>)}</ul>
      <button class="sk-ghost" onClick={() => show(false)}>{T.close}</button>
    </div></div>}
  </div></div>;
}

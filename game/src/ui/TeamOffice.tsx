// TEAM 「나와 회사」(DEC-201): 첫 화면은 사무실. 물건을 누르면 별자리(ManagerSky) · 회사 성장(DEC-383, 시설 포함) · 돈 · 숙소. 읽기와 기존 명령만 — 계산 · 저장은 그대로.
// 성공 확률 · 숨김 값은 안 냄(바깥 평판은 이뤘는지만).
import { RELMAP_TEXT } from './notebook-view';
import { featureOpen } from '../core/opening';
import { useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { R } from '../game';
import { inUse, readyStars } from './manager-stars';
import './manager-sky.css';
import { buyFacility, type FacilityId } from '../core/company-growth';
import { answerTier } from '../core/company';
import { cashFlow } from '../core/cash-flow';
import { companyNote, companyOffer } from './Company';
import { DormPanel } from './Dorm';
import { dormView } from '../core/dorm';
import { areaViews, type SkillView } from './notebook-view';
import { isDebuted } from '../core/notebook';
import { won } from '../core/ledger';
import { portraitUrl } from './Face';
import { TEAM, fill, type TeamNav } from './team-view';
import './office.css';
import './team-office.css';
import './team-company.css';
import { OFFICE_BG } from './new-art';
import { COMPANY_ART, buyableFacility, conditions, facilityCards, incomeTimes } from './team-company-view';

type Run = (f: (s: GameState) => void) => void;
const T = TEAM.office;
const managerArt = () => 'art/manager-id.png';
const balanceWords = (v: number) => won(v === 0 ? 0 : v);

// ── 읽기 ────────────────────────────────────────
const skillsOf = (s: GameState) => areaViews(s, R).flatMap((a) => a.skills).filter((k) => inUse(k.id));
const left = (k: SkillView) => k.next === null ? Infinity : Math.max(0, Math.round((k.next - k.xp) * 10) / 10);
/** 다음 단계에 가장 가까운 기술(같으면 앞의 것) */
const nearest = (list: SkillView[]) => [...list].sort((a, b) => left(a) - left(b))[0]!;

// ── 사무실 ──────────────────────────────────────
export function Office({ s, nav, openBank, week, note }: { s: GameState; nav: TeamNav; openBank: () => void; /** 주간표를 열 수 있는 날만. 아니면 수첩(DEC-240) */ week?: () => void; note: () => void }) {
  const near = nearest(skillsOf(s));
  const up = conditions(s);
  const buy = buyableFacility(s);
  const money = cashFlow(s, R).remaining;
  const debuted = isDebuted(s);
  const spot = (id: string, title: string, sub: preact.ComponentChildren, cls = '', open?: (el: HTMLElement) => void, dot?: boolean) =>
    <button class={'to-spot sp-' + id + ' ' + cls} data-office={id} onClick={(e) => open ? open(e.currentTarget) : nav.go(id)}><b>{title}</b><small>{sub}</small>
      {dot && <i class="to-dot" role="img" aria-label={TEAM.sky.dot} />}</button>;
  // 데뷔 전 숙소는 들어가지 않고 표지만 짧게 흔들림
  const shake = (el: HTMLElement) => el.animate?.([0, -6, 6, -4, 4, 0].map((x) => ({ translate: x + 'px 0' })), { duration: 320 });
  return <div class="to-scene" style={{ backgroundImage: 'url(' + portraitUrl('scene/portrait/ilshin-office' + (s.phase === 'night' ? '-night' : '') + '.webp') + ')' }} data-night={s.phase === 'night' ? '' : undefined}>
    {spot('desk', T.desk, near.next === null ? T.deskMax : <>{fill(T.deskNext, { 실력: near.name, n: near.level + 1 })} <em>{left(near)}</em></>, '', undefined, readyStars(s).length > 0)}
    {spot('growth', T.growth, <><span>{up.to ? <>{fill(T.growthNext, { name: up.to })} <em>{up.rows.filter((r) => r.done).length} / {up.rows.length}</em></> : T.growthTop}</span>
      {buy && <span>{buy.name} <em>{buy.price}</em></span>}</>)}
    {spot('money', T.money, <>{money < 0 ? T.moneyShort : T.moneyLeft} <em>{balanceWords(Math.abs(money))}</em></>, money < 0 ? 'to-short' : '', openBank)}
    {spot('dorm', T.dorm, debuted ? fill(T.dormOpen, { name: dormView(s, R).now.name }) : T.dormLocked, debuted ? '' : 'to-locked', debuted ? undefined : shake)}
    <div class="to-me"><img alt="" src={managerArt()} /><span><b>{s.manager.name || T.manager}</b><small>{fill(T.joined, { n: s.day + 1 })}</small></span></div>
    <div class="to-foot">
      <span class="to-res" data-office-money><small>{T.balance}</small><b>{won(s.company.balance)}</b></span>
      {featureOpen(s, 'social', R) && <button class="to-work" data-team-company onClick={() => nav.go('rel')}>{RELMAP_TEXT.companyHead}</button>}
      <button class="to-work" data-office={week ? 'week' : 'note'} onClick={week ?? note}>{week ? T.week : T.note}</button>
    </div>
  </div>;
}

// ── 회사 성장(DEC-383): 왼쪽 다음 체급 조건, 오른쪽 전용 연습실 · 녹음 부스 ──
export function Growth({ s, run, openBank }: { s: GameState; run: Run; openBank: () => void }) {
  const tiers = R.company.tiers;
  const at = tiers.indexOf(s.company.tier);
  const up = conditions(s);
  const missing = up.rows.filter((r) => !r.done).length;
  const offer = companyOffer(s);
  const [ask, setAsk] = useState<FacilityId | null>(null);
  const answer = (yes: boolean) => run((x) => { const t = answerTier(x, R, yes); if (t) companyNote(x, 'tier', t); });
  return <div class="tc">
    <i class="tc-office" aria-hidden="true" style={{ backgroundImage: 'url(' + portraitUrl(COMPANY_ART[s.company.tier] ?? OFFICE_BG) + ')' }} />
    <div class="tc-left" role="group" aria-label={T.growth}>
      <div class="tc-head">
        <div>
          <p>{up.to ? <>{s.company.tier} → {up.to}<small>{fill(T.mult, { n: incomeTimes(s, up.to) })}</small></> : s.company.tier}</p>
          <h2>{!up.to ? T.condTop : missing ? fill(T.left, { n: missing }) : T.ready}</h2>
        </div>
        <button class="tc-bank px-btn" data-office="money" onClick={openBank}>{T.money}</button>
      </div>
      {offer?.kind === 'tier' && <div class="tc-offer" role="group" aria-label={T.offer}>
        <button class="px-btn-main" data-tier="go" onClick={() => answer(true)}>{fill(T.offerGo, { name: offer.to })}</button>
        <button class="px-btn" data-tier="wait" onClick={() => answer(false)}>{T.offerWait}</button></div>}
      <ul class="tc-conds">
        {up.rows.map((r) => <li key={r.name} data-done={r.done}>
          <span>{r.name}</span>
          <em>{r.have !== undefined ? <><b>{r.have}</b> / {r.need}</> : r.value}</em>
          <i aria-hidden="true"><u style={{ width: r.fill * 100 + '%' }} /></i>
        </li>)}
      </ul>
      <ol class="tc-ladder">
        {tiers.map((t, i) => <li key={t} class={i === at ? 'on' : i === at + 1 ? 'next' : i < at ? 'past' : ''} aria-current={i === at ? 'step' : undefined}>{t}</li>)}
      </ol>
    </div>
    <div class="tc-right">
      {facilityCards(s).map((c) => <article key={c.id} class="tc-fac" data-facility={c.id} data-state={c.state}>
        <i class="tc-photo" aria-hidden="true" style={{ backgroundImage: 'url(' + portraitUrl(c.art) + ')' }} />
        <div class="tc-body">
          <div class="tc-info"><h3>{c.name}</h3><p>{c.fx}</p><p>{c.price}</p></div>
          {c.state === 'full' ? <b class="tc-done">{T.bought}</b>
            : c.state === 'money' ? <span class="tc-lack">{fill(T.lack, { target: c.short })}</span>
              : ask === c.id ? <div class="tc-ask">
                <span>{T.rest} <b>{c.rest}</b></span>
                <button class="px-btn-main" data-buy="ok" onClick={() => { setAsk(null); run((x) => { buyFacility(x, c.id); }); }}>{T.confirm}</button>
                <button class="px-btn" data-buy="cancel" onClick={() => setAsk(null)}>{T.cancel}</button>
              </div>
                : <button class="px-btn-main" data-buy="ask" onClick={() => setAsk(c.id)}>{T.buy}</button>}
        </div>
      </article>)}
    </div>
  </div>;
}

// ── 숙소 ────────────────────────────────────────
export function Dorm({ s, run }: { s: GameState; run: Run }) {
  return <div class="t1-scroll nb-body t1-old to-dorm" data-scroll="dorm">
    <div class="team-board office-board">{isDebuted(s) ? <DormPanel s={s} run={run} /> : <div class="tm-lock">{T.dorm}<small>{T.dormLocked}</small></div>}</div>
  </div>;
}

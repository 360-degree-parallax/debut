// TEAM 「나와 회사」(DEC-201): 첫 화면은 사무실. 물건을 누르면 내 책상 · 회사 성장 · 시설 · 돈 · 숙소. 읽기와 기존 명령만 — 계산 · 저장은 그대로.
// 성공 확률 · 숨김 값은 안 냄(대표 신임은 CareerDesk의 낱말, 바깥 평판은 이뤘는지만).
import { useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { R } from '../game';
import { CareerDesk, CompanyExtra, ranks } from './OfficeDesk';
import { buyBlock, buyFacility, facilityCount, upkeepPerMonth, type FacilityId } from '../core/company-growth';
import { answerTier, ensureOps, fixedPerMonth, tierUpCheck } from '../core/company';
import { promotionCheck } from '../core/manager-career';
import { cashFlow } from '../core/cash-flow';
import { CashFlow } from './CashFlow';
import { CompanyBook, CompanyPanel, companyNote, companyOffer } from './Company';
import { DormPanel } from './Dorm';
import { dormView } from '../core/dorm';
import { areaViews, type SkillView } from './notebook-view';
import { GOALS, isDebuted } from '../core/notebook';
import { firstWeekend } from '../core/first-week08';
import { studies, personalDay } from '../core/week-plan';
import { won } from '../core/ledger';
import rules from '../../config/rules.json';
import { portraitUrl } from './Face';
import { openAnswers, levelsOf } from './manager-unlock';
import { VigorChip } from './VigorGate';
import { paidMode } from './edition-store';
import { TEAM, fill, type TeamNav } from './team-view';
import './office.css';
import './team-office.css';
import { ROOM_ART } from './new-art';

type Run = (f: (s: GameState) => void) => void;
const T = TEAM.office;
const managerArt = () => 'art/manager-id.png';
const balanceWords = (v: number) => won(v === 0 ? 0 : v);

// ── 읽기 ────────────────────────────────────────
const skillsOf = (s: GameState) => areaViews(s, R).flatMap((a) => a.skills);
const prevNeed = (level: number) => level > 0 ? R.skillLevels[level - 1]! : 0;
const progress = (k: SkillView) => k.next === null ? 0 : Math.max(0, Math.min(1, (k.xp - prevNeed(k.level)) / (k.next - prevNeed(k.level))));
const left = (k: SkillView) => k.next === null ? Infinity : Math.max(0, Math.round((k.next - k.xp) * 10) / 10);
/** 다음 단계에 가장 가까운 기술(같으면 앞의 것) */
const nearest = (list: SkillView[]) => [...list].sort((a, b) => left(a) - left(b))[0]!;

/** 다음 체급 조건 하나씩(이뤘는지 + 지금 값). 판정은 tierUpCheck 그대로 */
function conditions(s: GameState) {
  const ops = s.ops ?? ensureOps({ ...s } as GameState);
  const goalsDone = new Set(Object.keys(s.goals ?? {}));
  const up = tierUpCheck(s, ops, goalsDone, R);
  const rule = R.company.tierUp.find((x) => x.to === up.to);
  if (!up.to || !rule) return { to: null as string | null, rows: [] as { done: boolean; name: string; now: string }[], fixed: null as null | number };
  const rows = rule.goals.map((g) => ({ done: goalsDone.has(g), name: GOALS.find((x) => x.id === g)?.label ?? g, now: goalsDone.has(g) ? T.done : T.notYet }));
  if (rule.plusMonths > 0) {
    const recent = ops.history.filter((h) => h.tier === s.company.tier).slice(-rule.plusMonths);
    const name = fill(T.net, { n: rule.plusMonths });
    const done = !up.missing.includes(`최근 ${rule.plusMonths}달 손익 합 플러스`);
    rows.push({ done, name, now: done ? T.done : recent.length < rule.plusMonths ? fill(T.netMonths, { n: recent.length }) : won(recent.reduce((a, h) => a + h.net, 0), true) });
  }
  if (rule.opinionMonths > 0) {
    const done = !up.missing.includes('바깥 평판');
    rows.push({ done, name: T.opinion, now: done ? T.done : T.notYet });
  }
  const fixed = rule.fixedMonths > 0 ? fixedPerMonth(s.company.tier, R, ops.cuts) * rule.fixedMonths : null;
  if (fixed !== null) rows.push({ done: s.company.balance >= fixed, name: fill(T.fixed, { target: won(fixed) }), now: fill(T.now, { target: won(s.company.balance) }) });
  return { to: up.to, rows, fixed };
}

// ── 사무실 ──────────────────────────────────────
export function Office({ s, nav }: { s: GameState; nav: TeamNav }) {
  const near = nearest(skillsOf(s));
  const up = conditions(s);
  const items = rules.companyGrowth.facilities.value;
  const unbought = (Object.keys(items) as FacilityId[]).find((id) => !facilityCount(s, id));
  const money = cashFlow(s, R).remaining;
  const debuted = isDebuted(s);
  const spot = (id: string, title: string, sub: preact.ComponentChildren, cls = '', open?: (el: HTMLElement) => void) =>
    <button class={'to-spot sp-' + id + ' ' + cls} data-office={id} onClick={(e) => open ? open(e.currentTarget) : nav.go(id)}><b>{title}</b><small>{sub}</small></button>;
  // 데뷔 전 숙소는 들어가지 않고 표지만 짧게 흔들림
  const shake = (el: HTMLElement) => el.animate?.([0, -6, 6, -4, 4, 0].map((x) => ({ translate: x + 'px 0' })), { duration: 320 });
  return <div class="to-scene" style={{ backgroundImage: 'url(' + portraitUrl('scene/portrait/ilshin-office' + (s.phase === 'night' ? '-night' : '') + '.webp') + ')' }} data-night={s.phase === 'night' ? '' : undefined}>
    {spot('desk', T.desk, near.next === null ? T.deskMax : <>{fill(T.deskNext, { 실력: near.name, n: near.level + 1 })} <em>{left(near)}</em></>)}
    {spot('growth', T.growth, up.to ? <>{fill(T.growthNext, { name: up.to })} <em>{up.rows.filter((r) => r.done).length} / {up.rows.length}</em></> : T.growthTop)}
    {spot('facility', T.facility, unbought ? <>{T[unbought]} <em>{won(items[unbought].price)}</em></> : (Object.keys(items) as FacilityId[]).map((id) => T[`${id}Fx`]).join(' · '))}
    {spot('money', T.money, <>{money < 0 ? T.moneyShort : T.moneyLeft} <em>{balanceWords(money)}</em></>, money < 0 ? 'to-short' : '')}
    {spot('dorm', T.dorm, debuted ? fill(T.dormOpen, { name: dormView(s, R).now.name }) : T.dormLocked, debuted ? '' : 'to-locked', debuted ? undefined : shake)}
    <div class="to-me"><img alt="" src={managerArt()} /><span><b>{s.manager.name || T.manager}</b><small>{fill(T.joined, { n: s.day + 1 })}</small></span></div>
    <div class="to-foot">
      <span class="to-res" data-office-money><b>{won(s.company.balance)}</b>{!paidMode() && <span class="to-vg">{T.vigor}<VigorChip /></span>}</span>
      <button class="to-work" data-office="work" onClick={() => nav.go('work')}>{T.work}</button>
    </div>
  </div>;
}

// ── 내 책상 ─────────────────────────────────────
function Pips({ k }: { k: SkillView }) {
  return <span class="to-pip" aria-hidden="true">{[0, 1, 2].map((i) => <i key={i} class={i < k.level ? 'f' : ''}>{i === k.level && <b style={{ width: progress(k) * 100 + '%' }} />}</i>)}</span>;
}
function Study({ s, goHome, index }: { s: GameState; goHome: () => void; index: number }) {
  if (!s.firstWeek08 || isDebuted(s)) return null;
  const can = (firstWeekend(s) || personalDay(s)) && s.phase === 'morning';
  const study = studies[index]!;
  return <div class="to-study"><b>{T.study}</b><small>{fill(T.studyGain, { name: study.label, n: study.xp })}</small>
    {can ? <button onClick={goHome}>{T.studyOpen}</button> : <small>{T.studyLater}</small>}</div>;
}
export function Desk({ s, run, nav, goHome }: { s: GameState; run: Run; nav: TeamNav; goHome: () => void }) {
  const areas = areaViews(s, R);
  const five = areas.map((a) => nearest(a.skills));
  const open = openAnswers(levelsOf(s));
  const soon = skillsOf(s).filter((k) => k.unlock && k.next !== null).sort((a, b) => left(a) - left(b))[0];
  const next = promotionCheck({ ...s }, R).to;
  const study = areas.findIndex((a) => a.skills.some((k) => k.id === nearest(skillsOf(s)).id));
  return <div class="to-desk">
    <button class="to-pass" data-office="career" aria-label={T.career} onClick={() => nav.go('career')}>
      <img alt="" src={managerArt()} />
      <span><b>{s.manager.name || T.manager}</b><small>{s.company.name} · {fill(T.joined, { n: s.day + 1 })}</small>
        <small>{next ? T.nextRank : T.rank} <em>{ranks[next ?? s.career?.rank ?? 'manager']}</em></small></span>
    </button>
    <div class="to-panel t1-scroll" data-scroll="desk">
      <section>
        <h3>{T.good}</h3>
        {five.map((k) => <div class="to-lv" key={k.id}><span>{k.name}</span><Pips k={k} /><em>{fill(T.level, { n: k.level })}</em></div>)}
        <button class="to-link" data-office="skills" onClick={() => nav.go('skills')}>{T.allSkills}</button>
        <Study s={s} goHome={goHome} index={study} />
      </section>
      <section>
        <h3>{T.can}</h3>
        {soon && <div class="to-soon"><small>{T.soon}</small><b>{soon.unlock!.approach}</b><small>{fill(T.soonLeft, { target: soon.unlock!.need.replace(' 필요', ''), n: left(soon) })}</small></div>}
        {open.length ? <ul class="to-open">{open.map((a) => <li key={a.task + a.label}><b>{a.label}</b><small>{a.task}</small></li>)}</ul> : <p class="to-muted">{T.canNone}</p>}
      </section>
    </div>
  </div>;
}
export function Skills({ s, goHome }: { s: GameState; goHome: () => void }) {
  return <div class="t1-scroll to-skills" data-scroll="skills">
    {areaViews(s, R).map((a, i) => <section key={a.id} class="to-area">
      <h3>{a.name}<small>{fill(T.level, { n: a.level })}</small></h3>
      {a.skills.map((k) => <div key={k.id} class="to-skill">
        <div class="to-lv"><span>{k.name}</span><Pips k={k} /><em>{fill(T.level, { n: k.level })}</em></div>
        <small>{k.next === null ? fill(T.xpMax, { n: k.xp }) : fill(T.xp, { n: k.xp, max: k.next })}{k.unlock && ` · ${k.unlock.task} · ${k.unlock.approach} (${k.unlock.need})`}</small>
      </div>)}
      <Study s={s} goHome={goHome} index={i} />
    </section>)}
  </div>;
}
export function Career({ s, run }: { s: GameState; run: Run }) {
  return <div class="t1-scroll nb-body t1-old to-career" data-scroll="career">
    <div class="team-board office-board"><CareerDesk s={s} run={run} /></div>
  </div>;
}

// ── 회사 성장 ───────────────────────────────────
export function Growth({ s, run, nav }: { s: GameState; run: Run; nav: TeamNav }) {
  const tiers = R.company.tiers;
  const at = tiers.indexOf(s.company.tier);
  const up = conditions(s);
  const missing = up.rows.filter((r) => !r.done).length;
  const offer = companyOffer(s);
  const income = R.company.tierIncome;
  const times = up.to ? Math.round((income[up.to]! / income[s.company.tier]!) * 10) / 10 : 0;
  return <div class="to-growth">
    <ol class="to-towers" aria-label={T.growth}>
      {tiers.map((t, i) => <li key={t} class={i === at ? 'on' : i === at + 1 ? 'next' : ''} aria-current={i === at ? 'step' : undefined} style={{ '--h': 36 + i * 14 + '%', '--cols': i ? 3 : 2 }}>
        {i === at && <img alt="" src={managerArt()} />}<span><b>{t}</b></span>
        <u aria-hidden="true">{Array.from({ length: i ? 48 : 8 }, (_, w) => <s key={w} />)}</u></li>)}
    </ol>
    <div class="to-panel to-cond t1-scroll" data-scroll="growth">
      <h3>{!up.to ? T.condTop : missing ? fill(T.cond, { name: up.to, n: missing }) : fill(T.condReady, { name: up.to })}</h3>
      {up.rows.map((r) => <div class={'to-c' + (r.done ? ' y' : '')} key={r.name}><i aria-hidden="true" /><span>{r.name}</span><em>{r.now}</em></div>)}
      {up.fixed !== null && <span class="to-bar" aria-hidden="true"><i style={{ width: Math.max(0, Math.min(100, 100 * s.company.balance / up.fixed)) + '%' }} /></span>}
      {up.to && <p>{fill(T.mult, { n: times })}</p>}
      {offer?.kind === 'tier' && <div class="to-offer"><b>{T.offer}</b>
        <button class="to-go" onClick={() => run((x) => { const t = answerTier(x, R, true); if (t) companyNote(x, 'tier', t); })}>{fill(T.offerGo, { name: offer.to })}</button>
        <button onClick={() => run((x) => { const t = answerTier(x, R, false); if (t) companyNote(x, 'tier', t); })}>{T.offerWait}</button></div>}
      <button data-office="ledger" onClick={() => nav.go('ledger')}>{T.ledger}</button>
    </div>
  </div>;
}
export function CompanyLedger({ s, run }: { s: GameState; run: Run }) {
  return <div class="t1-scroll nb-body t1-old to-ledger" data-scroll="ledger">
    <div class="team-board office-board">
      <CompanyBook s={s} />
      <CompanyPanel s={s} run={run} />
      <CompanyExtra s={s} run={run} />
    </div>
  </div>;
}

// ── 시설 ────────────────────────────────────────
const FACILITY_ART: Record<FacilityId, string> = { practice: 'art/story/w1-11.webp', booth: ROOM_ART.record! };
export function Facility({ s, run }: { s: GameState; run: Run }) {
  const items = rules.companyGrowth.facilities.value;
  const ids = Object.keys(items) as FacilityId[];
  const [pick, set] = useState<FacilityId>(() => ids.find((id) => !buyBlock(s, id)) ?? ids.find((id) => !facilityCount(s, id)) ?? ids[0]!);
  const item = items[pick], block = buyBlock(s, pick), rest = s.company.balance - item.price;
  return <div class="to-facility">
    <div class="to-cards" role="group" aria-label={T.facilityTitle}>
      {ids.map((id) => <button key={id} class="to-card" data-facility={id} data-state={buyBlock(s, id) ?? 'open'} aria-pressed={id === pick} onClick={() => set(id)}
        style={{ backgroundImage: 'linear-gradient(#120c2400 40%, #120c24e8), url(' + portraitUrl(FACILITY_ART[id]) + ')' }}>
        <b>{T[id]}</b><small>{T[`${id}Fx`]}</small></button>)}
    </div>
    <div class="to-buy t1-scroll" data-scroll="facility">
      <h3>{T[pick]}</h3>
      {block !== 'full' && <dl>
        <div><dt>{T.balance}</dt><dd>{won(s.company.balance)}</dd></div>
        <div class="to-minus"><dt>{T.price}</dt><dd>{won(-item.price)}</dd></div>
        <div class="to-rest"><dt>{T.rest}</dt><dd class={rest < 0 ? 'to-neg' : ''}>{won(rest)}</dd></div>
      </dl>}
      <p>{item.upkeep ? fill(T.upkeep, { target: won(item.upkeep) }) : T.noUpkeep}</p>
      {block === 'money' && <p class="to-neg">{fill(T.short, { target: won(item.price - s.company.balance) })}</p>}
      <button class="to-go" disabled={!!block} onClick={() => run((x) => { buyFacility(x, pick); })}>{block === 'full' ? T.bought : T.buy}</button>
      <small>{fill(T.monthly, { target: won(upkeepPerMonth(s)) })}</small>
    </div>
  </div>;
}

// ── 돈 ──────────────────────────────────────────
function Bar({ label, value, peak, minus }: { label: string; value: number; peak: number; minus?: boolean }) {
  return <div class={'to-row' + (minus ? ' to-minus' : '')}><span>{label}</span><span class="to-bar" aria-hidden="true"><i style={{ width: Math.min(100, 100 * Math.abs(value) / Math.max(1, peak)) + '%' }} /></span><b>{balanceWords(value)}</b></div>;
}
export function MoneyScreen({ s }: { s: GameState }) {
  const f = cashFlow(s, R);
  const week = f.weeks.find((w) => w.start === s.day - s.day % 7);
  const months = (s.ops?.history ?? []).slice(-6);
  const peak = Math.max(1, ...months.map((m) => Math.abs(m.net)));
  const base = Math.max(1, s.company.balance, f.fixed, f.booked);
  const report = s.reports?.filter((r) => r.closed && r.sheets?.length).at(-1);
  return <div class="to-wallet t1-scroll" data-scroll="money">
    <section class="to-total">
      <h3>{T.expected}</h3>
      <strong class={f.remaining < 0 ? 'to-neg' : ''}>{balanceWords(f.remaining)}</strong>
      <Bar label={T.current} value={s.company.balance} peak={base} />
      <Bar label={T.fixedLeft} value={-f.fixed} peak={base} minus />
      <Bar label={T.booked} value={-f.booked} peak={base} minus />
      <p>{T.fixedMonth} <b>{won(fixedPerMonth(s.company.tier, R, s.ops?.cuts) + upkeepPerMonth(s))}</b></p>
      {f.remaining < 0 && <p class="to-neg">{T.over}</p>}
      <small>{T.note}</small>
    </section>
    <section>
      <h3>{T.week}</h3>
      <Bar label={T.income} value={week?.income ?? 0} peak={Math.max(week?.income ?? 0, week?.spent ?? 0)} />
      <Bar label={T.spent} value={-(week?.spent ?? 0)} peak={Math.max(week?.income ?? 0, week?.spent ?? 0)} minus />
      <h3>{T.months}</h3>
      {months.length ? months.map((m) => <Bar key={m.day} label={fill(T.monthLabel, { n: m.month })} value={m.net} peak={peak} minus={m.net < 0} />) : <p class="to-muted">{T.noMonths}</p>}
      <h3>{T.settle}{report && <small> {fill(T.settleMonth, { n: report.month })}</small>}</h3>
      {report ? report.sheets!.map((row) => <div class="to-settle" key={row.member}><span>{s.members.find((m) => m.id === row.member)?.name ?? T.gone}</span>
        <b class={row.result < 0 ? 'to-neg' : ''}>{row.result < 0 ? T.carry : T.paid} {won(row.result < 0 ? -row.result : row.paid)}</b></div>) : <p class="to-muted">{T.noSettle}</p>}
      <details class="to-weeks"><summary>{T.weeks}</summary><CashFlow s={s} /></details>
    </section>
  </div>;
}

// ── 숙소 ────────────────────────────────────────
export function Dorm({ s, run }: { s: GameState; run: Run }) {
  return <div class="t1-scroll nb-body t1-old to-dorm" data-scroll="dorm">
    <div class="team-board office-board">{isDebuted(s) ? <DormPanel s={s} run={run} /> : <div class="tm-lock">{T.dorm}<small>{T.dormLocked}</small></div>}</div>
  </div>;
}

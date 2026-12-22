// TEAM 「멤버」(DEC-201): 네 명 → 한 명 크게 → 실력 · 프로필 · 성장 기록, 위 목표 줄 → 이번 달 목표.
import { useEffect, useRef, useState } from 'preact/hooks';
import { SKILL_GROUPS, SKILLS, type GameState, type Member, type SkillId } from '../core/model';
import { R } from '../game';
import { SKILL_LABEL, STATE_LABEL } from '../core/labels';
import { isDebuted } from '../core/notebook';
import { tierNow } from '../core/recognition-state';
import { recognitionText } from './team-road-text';
import { available } from '../core/studio';
import { growth } from '../core/team-growth';
import { goalViews, memberDetail, memberRel } from './notebook-view';
import { memberColor } from './vn-logic';
import { portraitUrl } from './Face';
import { FaceCrop } from './DayParts';
import { TeamGrowth } from './TeamGrowth';
import { MemberTakes } from './MemberTakes';
import { MemberPage } from './Notebook';
import { Operations } from './NotebookBook';
import { SharedScenes } from './BookPages';
import { evalClock } from '../core/today';
import { num } from './week-delta';
import { TeamResources } from './Home';
import { resView } from './home-view';
import { StudioMeter } from './Studio';
import { skillDetail } from './practice-result';
import { TEAM, bigArt, cardArt, fill, goalBars, highlight, skillGains, type TeamNav } from './team-view';

type Run = (f: (s: GameState) => unknown) => void;
const M = TEAM.members;
const tone = (id: string) => ({ '--c': memberColor(id)?.bg ?? '#b794ff' }) as never;
const low = (v: number) => v < R.notebook.lowBar;

function Meter({ now, before, max, color }: { now: number; before: number; max: number; color?: string }) {
  const pct = (v: number) => Math.max(0, Math.min(100, (100 * v) / Math.max(1, max)));
  return (
    <span class="t1-bar" aria-hidden="true" style={color ? ({ '--k': color } as never) : undefined}>
      <i style={{ width: pct(Math.min(before, now)) + '%' }} />
      {now > before && <u style={{ width: pct(now) - pct(before) + '%' }} />}
    </span>
  );
}

/** 위 목표 줄: 누르면 이번 달 목표 */
function GoalStrip({ s, nav }: { s: GameState; nav: TeamNav }) {
  const b = goalBars(s);
  const clock = evalClock(s, R, b.goal);
  const debuted = isDebuted(s);
  const rank = tierNow(s, R);
  const left = (debut: boolean, n: number) => b.goal.done ? M.evalDone : fill(M.evalLeft, { name: debut ? M.debutEval : M.monthly, n });
  const marks = b.pop ? R.weekBlocks.milestones.filter((x) => x.at < b.pop!.max) : [];
  return (
    <div class="t1-goalrow">
      <button class="t1-goal" data-team-goal aria-label={M.goalAria} onClick={() => nav.go('goals')}>
        {debuted ? <>
          <span class="t1-dd"><small>{M.active}</small>{s.group.name}</span>
          <span class="t1-stat">{M.pop}<b>{Math.round(s.group.popularity)}</b></span>
          <span class="t1-stat">{M.fandom}<b>{Math.round(s.group.fandom)}</b></span>
          <span class="t1-stat">{M.recog}<b>{fill(M.recogStep, { n: rank + 1, max: R.recognition.gates.length })}</b></span>
        </> : <>
          {b.core && <span class="t1-gl" data-goal="core"><span><b>{M.core}</b><small>{left(clock.skillDebut, clock.skillLeft)}</small><em>{num(b.core.now)} / {num(b.core.max)}</em></span><Meter {...b.core} /></span>}
          {b.pop && <span class="t1-gl" data-goal="pop"><span><b>{M.pop}</b><small>{left(true, clock.popLeft)}</small><em>{b.pop.now.toFixed(1)} / {b.pop.max}</em></span>
            <span class="t1-marked"><Meter {...b.pop} />{marks.map((x) => <i key={x.at} style={{ left: 100 * x.at / b.pop!.max + '%' }}>{x.at}</i>)}</span></span>}
          {!b.core && !b.pop && <span class="t1-stat">{b.goal.name}</span>}
        </>}
      </button>
      {s.members.length > 1 && <button class="t1-chip" data-team-compare onClick={() => nav.go('compare')}>{M.compare}</button>}
    </div>
  );
}

export function MemberCards({ s, nav }: { s: GameState; nav: TeamNav }) {
  return (
    <div class="t1-home">
      <GoalStrip s={s} nav={nav} />
      {!s.members.length ? <p class="t1-empty">{M.empty}</p> : (
        <div class="t1-cards" data-count={s.members.length}>
          {s.members.map((m) => {
            const h = highlight(s, m.id);
            const k = h?.skill;
            const tired = low(m.state.stamina);
            return (
              <button key={m.id} class="t1-card" data-member={m.id} style={tone(m.id)} aria-label={fill(M.openMember, { name: m.name })} onClick={() => nav.go('big', m.id)}>
                <img src={portraitUrl(cardArt(m.id))} alt="" />
                <span class="t1-cardtext">
                  <b>{m.name}</b>
                  {k && <span class="t1-line">{SKILL_LABEL[k.id]} {k.grade}{' · '}
                    {h!.kind === 'near' ? <span>{fill(M.nextGrade, { target: k.next! })} <em>{fill(M.points, { n: k.gap! })}</em></span>
                      : h!.kind === 'gain' ? <span>{M.monthGain} <em>+{k.gain}</em></span> : <span>{M.top}</span>}</span>}
                  <span class={'t1-stam' + (tired ? ' low' : '')}>{M.stamina} {Math.round(m.state.stamina)}{tired ? ', ' + M.staminaLow : ''}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SkillSheet({ s, m, k, run, close, scenes }: { s: GameState; m: Member; k: SkillId; run: Run; close: () => void; scenes: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal?.(); }, []);
  const d = skillGains(s, m.id).find((x) => x.id === k)!;
  const since = s.opening?.baseline;
  const old = since && since.day < s.day ? since.skills[m.id]?.[k] : undefined;
  const then = old === undefined ? null : skillDetail(old);
  return (
    <dialog ref={ref} class="t1-sheet" onClose={close}>
      <div class="t1-sheethead"><b>{fill(TEAM.skill.title, { name: m.name, 실력: SKILL_LABEL[k] })}</b>
        <button aria-label={TEAM.common.close} onClick={() => ref.current?.close()}>×</button></div>
      <p class="t1-score"><em>{d.grade}</em>{d.score}<small> / 10,000</small>
        <span>{d.next ? fill(TEAM.skill.toNext, { n: d.gap! }) : M.top}</span></p>
      <Meter now={d.score} before={d.score - Math.max(0, d.gain)} max={10000} />
      {then && <p class="t1-since">{fill(TEAM.skill.since, { n: since!.day + 1 })}　{then.score} → {d.score}<em>{d.score - then.score > 0 ? '+' : ''}{d.score - then.score}</em></p>}
      <TeamGrowth key={m.id + k} s={s} k={k} id={m.id} run={run} />
      <button class="t1-row" data-team-scenes onClick={() => { ref.current?.close(); scenes(); }}>{TEAM.skill.scenes}<span aria-hidden="true">›</span></button>
    </dialog>
  );
}

export function MemberBig({ s, id, run, nav, pick }: { s: GameState; id: string; run: Run; nav: TeamNav; pick: (id: string) => void }) {
  const [skill, open] = useState<SkillId | null>(null);
  const m = s.members.find((x) => x.id === id);
  if (!m) return null;
  const gains = skillGains(s, id);
  const top = [...gains].sort((a, b) => b.gain - a.gain)[0]!;
  const rel = memberRel(s, id);
  return (
    <div class="t1-big" style={tone(id)}>
      <div class="t1-bigart" style={{ backgroundImage: 'url(' + portraitUrl(bigArt(id)) + ')' }} />
      <div class="t1-bigname">
        <button class="t1-name" data-team-profile aria-label={fill(M.openProfile, { name: m.name })} onClick={() => nav.go('profile', id)}>{m.name}<span aria-hidden="true">›</span></button>
        <p>{top.gain > 0 ? fill(M.bestLine, { 실력: SKILL_LABEL[top.id] }) : M.noGain}</p>
        <div class="t1-thumbs" role="group" aria-label={M.members}>
          {s.members.map((x) => <button key={x.id} aria-pressed={x.id === id} aria-label={x.name} style={tone(x.id)} onClick={() => pick(x.id)}><img src={portraitUrl(cardArt(x.id))} alt="" /></button>)}
        </div>
      </div>
      <div class="t1-bigside">
        <div class="t1-sidehead"><b>{M.skills}</b><small>{M.glow}</small><button class="t1-chip" data-team-takes onClick={() => nav.go('takes', id)}>{M.takes}</button></div>
        <div class="t1-skills">
          {SKILLS.map((k) => {
            const d = gains.find((x) => x.id === k)!;
            return (
              <button key={k} class="t1-skill" data-skill={k} data-grade={d.grade} onClick={() => open(k)}>
                <span>{SKILL_LABEL[k]}</span><b>{d.grade}</b>
                <Meter now={d.score} before={d.score - Math.max(0, d.gain)} max={10000} />
                <em>{d.gain > 0 ? '+' + d.gain : ''}</em>
              </button>
            );
          })}
        </div>
        <div class="t1-tiles">
          {rel?.bars.map((b) => <div key={b.key} data-rel={b.key}>{b.label}<b>{b.value}</b></div>)}
          {(Object.keys(STATE_LABEL) as (keyof typeof STATE_LABEL)[]).map((k) => <div key={k} class={low(m.state[k]) ? 'low' : ''} data-state={k}>{STATE_LABEL[k]}<b>{Math.round(m.state[k])}</b></div>)}
        </div>
      </div>
      {skill && <SkillSheet s={s} m={m} k={skill} run={run} close={() => open(null)} scenes={() => { open(null); nav.go('takes', id); }} />}
    </div>
  );
}

export function TeamTakes({ s, id, nav, pick, home }: { s: GameState; id: string; nav: TeamNav; pick: (id: string) => void; home: () => void }) {
  const m = s.members.find((x) => x.id === id);
  if (!m) return null;
  return <div class="t1-scroll nb-body" data-scroll="takes">
    <MemberTakes s={s} m={m} initial="기록" pick={pick} note={(x) => nav.go('profile', x)} home={home} back={() => nav.back()} />
  </div>;
}

/** 프로필(옛 수첩 멤버 쪽): 관찰 노트 · 실력 · 관계 · 프로필 · 선물 · 활동 이력 · 함께 본 장면 */
export function TeamProfile({ s, id, run, nav, goRoom }: { s: GameState; id: string; run: Run; nav: TeamNav; goRoom?: (id: string) => void }) {
  return <div class="t1-profile" style={tone(id)}>
    <div class="t1-profileart" style={{ backgroundImage: 'url(' + portraitUrl(bigArt(id)) + ')' }} />
    <div class="t1-scroll nb-body t1-old" data-scroll="profile">
      <MemberPage s={s} id={id} run={run} back={() => nav.back()} goRoom={goRoom} />
      <SharedScenes s={s} pair={id} />
    </div>
  </div>;
}

/** 옛 「멤버 비교」: 네 명을 한 항목으로 나란히 + 4주 변화 · 개인 연습 편성 */
export function TeamCompare({ s, run, nav, focus, choose }: { s: GameState; run: Run; nav: TeamNav; focus: string | null; choose: (id: string) => void }) {
  const [mode, setMode] = useState('컨디션');
  const chosen = SKILLS.find((id) => SKILL_LABEL[id] === mode);
  const member = s.members.find((m) => m.id === focus) ?? s.members[0];
  if (!member) return <p class="t1-empty">{M.empty}</p>;
  const bars = memberDetail(s, member.id, R, SKILL_GROUPS)!.card.bars;
  const modes = ['컨디션', ...SKILLS.map((k) => SKILL_LABEL[k])];
  return <div class="t1-scroll t1-old"><div class="team-board">
    <section class="compare-list">
      <div class="compare-head"><b>멤버 비교</b>
        <select aria-label="비교할 항목" value={mode} onChange={(e) => setMode(e.currentTarget.value)}>
          {modes.map((name) => <option key={name}>{name}</option>)}
        </select>
      </div>
      <div class="tm-roster">
        {s.members.map((m) => {
          const skill = chosen && skillDetail(m.skills[chosen]);
          const delta = chosen ? growth(s, m.id, chosen, R)[0] : null;
          const state = memberDetail(s, m.id, R, SKILL_GROUPS)!.card.bars;
          return <button key={m.id} class="tm-member" aria-pressed={member.id === m.id} onClick={() => choose(m.id)}>
            <FaceCrop id={m.id} size={34} round />
            <span><span class="tm-line"><b>{m.name}</b>
              {skill ? <span>{skill.grade}　{skill.score}　<em>{delta == null ? '—' : delta > 0 ? '+' + delta : delta}</em></span> : <small>{state[0]?.label} {Math.round(state[0]?.pct ?? 0)}</small>}
            </span><span class="tm-rail" aria-hidden="true"><i style={{ width: (skill ? skill.progress * 100 : state[0]?.pct ?? 0) + '%' }} /></span></span>
          </button>;
        })}
      </div>
    </section>
    <section class="compare-detail">
      <div class="compare-head"><b>{member.name}</b><button onClick={() => nav.go('big', member.id)}>상세 보기 ›</button>
        <button onClick={() => nav.go('profile', member.id)}>{TEAM.common.profile} ›</button></div>
      <div class="compare-modes">{modes.map((name) => <button key={name} aria-pressed={name === mode} onClick={() => setMode(name)}>{name}</button>)}</div>
      {chosen ? <TeamGrowth key={member.id + chosen} s={s} k={chosen} id={member.id} run={run} /> :
        <div class="compare-bars">{bars.map((v) => <div key={v.label}>
          <div class="tm-line">{v.label}<b>{Math.round(v.pct)}</b></div><span class="tm-rail" aria-hidden="true"><i style={{ width: v.pct + '%' }} /></span>
        </div>)}</div>}
    </section>
  </div></div>;
}

/** 이번 달 목표: 월간 목표 · 대표 보고 · 목표 장부 · 그룹 현황 */
export function TeamGoals({ s, nav, openWeek }: { s: GameState; nav: TeamNav; openWeek?: () => void }) {
  const G = TEAM.goals;
  const goals = goalViews(s, R), visible = goals.filter((x) => !x.locked);
  const rank = tierNow(s, R);
  return <div class="t1-scroll nb-body t1-old t1-goals" data-scroll="goals">
    <h2>{G.title}</h2>
    <Operations s={s} page={1} openWeek={openWeek} />
    <section class="t1-box">
      <header><b>{G.group}</b><button data-team-resources onClick={() => nav.go('resources')}>{G.resources}　›</button></header>
      <p>{s.group.name}　·　{fill(G.people, { n: s.members.length })}　·　{isDebuted(s) ? M.active : M.preparing}</p>
      <div class="t1-nums"><span>{M.pop}<b>{Math.round(s.group.popularity)}</b></span><span>{M.fandom}<b>{Math.round(s.group.fandom)}</b></span>
        <span>{M.recog}<b>{fill(M.recogStep, { n: rank + 1, max: R.recognition.gates.length })}</b></span></div>
      {s.naming?.fandomName && <p>{G.fandomName}　{s.naming.fandomName}</p>}
      <p class="t1-muted">{recognitionText(s)}</p>
    </section>
    <section class="t1-box">
      <header><b>{G.ledger}</b><small>{visible.filter((x) => x.done).length} / {visible.length}</small></header>
      {visible.map((x) => <div key={x.id} class="tm-goal"><em>{x.done ? '✓' : '○'}</em>{x.label}</div>)}
      {visible.length < goals.length && <p class="t1-muted">{fill(G.later, { n: goals.length - visible.length })}</p>}
    </section>
  </div>;
}

export function TeamRes({ s, back, company, members, manager }: { s: GameState; back: () => void; company: () => void; members: () => void; manager: () => void }) {
  return <div class="t1-scroll nb-body t1-old" data-scroll="res">
    <TeamResources s={s} res={resView(s, R)} back={back} company={company} members={members} manager={manager} />
    {available(s, R) && <StudioMeter s={s} />}
  </div>;
}

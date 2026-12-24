// TEAM 「멤버」(DEC-201 · 248): 첫 화면 「띠가 열리면 연습실」 → 크게 보기 「자라는 막대」 → 실력 · 프로필 · 성장 기록. 좌표는 시안 993×459(team-band.css --u).
import { useEffect, useRef, useState } from 'preact/hooks';
import { SKILL_GROUPS, SKILLS, type GameState, type Member, type SkillId } from '../core/model';
import { R } from '../game';
import { SKILL_LABEL, STATE_LABEL } from '../core/labels';
import { growth } from '../core/team-growth';
import { memberDetail, memberRel } from './notebook-view';
import { memberColor } from './vn-logic';
import { cssUrl, portraitUrl } from './Face';
import { WARDROBE, WARDROBE_MEMBERS, freshOutfits } from '../core/wardrobe';
import { Wardrobe } from './Wardrobe';
import { HOME_EVENT, RESUME_EVENT } from './ScenePause';
import { PRACTICE_BG } from './new-art';
import { outfitArt, wornNow } from './wear';
import { FaceCrop } from './DayParts';
import { TeamGrowth } from './TeamGrowth';
import { MemberTakes } from './MemberTakes';
import { MemberPage } from './Notebook';
import { SharedScenes } from './BookPages';
import { skillDetail } from './practice-result';
import { TEAM, bestSkill, bigLayers, cardArt, fill, mostGrown, nearestSkill, skillGains, startMember, type TeamNav } from './team-view';

type Run = (f: (s: GameState) => unknown) => void;
const M = TEAM.members;
/** 띠 아래로 가라앉는 멤버 색의 짙은 쪽(시안 값). */
const DEEP: Record<string, string> = { T01: '#5b34c4', T02: '#a3202a', T03: '#1f56b8', T20: '#b56a0c' };
/** 시안에서 도하는 웃지 않는 얼굴(B1). 그림이 없는 옷은 outfitArt가 A0로 돌아감. */
const LOOK: Record<string, string> = { T03: 'B1' };
const colorOf = (id: string) => memberColor(id)?.bg ?? '#9B7BF0';
const tone = (id: string) => ({ '--c': colorOf(id), '--dk': DEEP[id] ?? `color-mix(in srgb,${colorOf(id)} 62%,#120c24)` }) as never;
/** 옷 그림은 첫 팀 네 명만. 나중에 들어온 멤버는 카드 그림. */
const dressed = (id: string) => WARDROBE_MEMBERS.includes(id);
const artOf = (id: string) => (dressed(id) ? outfitArt(id, wornNow(id), LOOK[id]) : cardArt(id));
const amount = (n: number) => n.toLocaleString('ko-KR');
/** 체력은 시안대로 50 밑, 멘탈 · 의욕은 다른 화면과 같은 빨간 선. */
const low = (k: keyof typeof STATE_LABEL, v: number) => v < (k === 'stamina' ? R.notebook.teamStaminaBar : R.notebook.lowBar);

function Meter({ now, before, max }: { now: number; before: number; max: number }) {
  const pct = (v: number) => Math.max(0, Math.min(100, (100 * v) / Math.max(1, max)));
  return (
    <span class="t1-bar" aria-hidden="true">
      <i style={{ width: pct(Math.min(before, now)) + '%' }} />
      {now > before && <u style={{ width: pct(now) - pct(before) + '%' }} />}
    </span>
  );
}

/** 옷을 입은 한 사람(확정 시안 그림처럼 덧입힌 빛 없이). */
function Person({ id }: { id: string }) {
  const src = artOf(id);
  return <span class="tb-art" data-art={src}><img src={portraitUrl(src)} alt="" /></span>;
}
const Face = ({ id }: { id: string }) => <i class="tb-face" style={{ backgroundImage: cssUrl(dressed(id) ? outfitArt(id, wornNow(id)) : cardArt(id)) }} />;

export function MemberCards({ s, nav, seen, look }: { s: GameState; nav: TeamNav; seen: string | null; look: (id: string) => void }) {
  const list = useRef<HTMLDivElement>(null);
  const [scroll, scrolled] = useState(0);
  const sel = startMember(s, seen);
  const k = s.members.findIndex((m) => m.id === sel);
  const open = () => nav.go('big', sel!);
  if (!sel) return <div class="t1-home"><p class="t1-empty">{M.empty}</p></div>;
  return (
    <div class="t1-home tb" data-count={s.members.length} style={{ ...(tone(sel) as object), '--k': k, '--n': s.members.length, '--sc': scroll + 'px' }}>
      <div class="tb-open" aria-hidden="true">
        <i class="tb-room" style={{ backgroundImage: cssUrl(PRACTICE_BG) }} />
        {s.members.map((m) => <i key={m.id} class={'tb-tint' + (m.id === sel ? ' on' : '')} style={tone(m.id)} />)}
      </div>
      <i class="tb-fill" aria-hidden="true" />
      <i class="tb-line" aria-hidden="true" /><i class="tb-line low" aria-hidden="true" />
      <button type="button" key={sel} class="tb-person" aria-label={fill(M.openMember, { name: s.members[k]!.name })} onClick={open}><Person id={sel} /></button>
      <i class="tb-top" aria-hidden="true" />
      <div class="t1-cards" ref={list} role="group" aria-label={M.members} onScroll={() => scrolled(list.current!.scrollTop)}>
        {s.members.map((m, i) => {
          const on = m.id === sel;
          const all = skillGains(s, m.id);
          const grown = mostGrown(all), top = bestSkill(all)!, near = nearestSkill(all);
          const hp = Math.round(m.state.stamina);
          const tired = low('stamina', m.state.stamina);
          const main = grown ? <>{SKILL_LABEL[grown.id]} <b class="tb-up">+{amount(grown.gain)}</b></> : <>{SKILL_LABEL[top.id]} <b>{top.grade}</b></>;
          return (
            <button type="button" key={m.id} class={'t1-card' + (on ? ' on' : '') + (i > k ? ' after' : '')} data-member={m.id} aria-pressed={on}
              style={{ ...(tone(m.id) as object), '--i': i }} aria-label={[on ? fill(M.openMember, { name: m.name }) : m.name, `${M.stamina} ${hp}`, tired ? M.staminaLow : ''].filter(Boolean).join(' · ')}
              onClick={() => (on ? open() : look(m.id))}>
              {on ? <span class="tb-pick">
                <b class="tb-name">{m.name}</b>
                <span class={'tb-ring' + (tired ? ' low' : '')} style={{ '--v': hp } as never}><em>{hp}</em></span>
                <span class="tb-when">{grown ? M.thisMonth : M.best}</span>
                <span class="tb-main">{main}</span>
                {near ? <>
                  <span class="tb-goal" aria-hidden="true"><i style={{ width: near.progress * 100 + '%' }} /></span>
                  <span class="tb-left" data-near={near.id}>{fill(M.toGrade, { 실력: SKILL_LABEL[near.id], 대상: near.next! })} <b>{amount(near.gap!)}</b></span>
                </> : <span class="tb-left max">{M.allTop}</span>}
              </span> : <span class="tb-row">
                <Face id={m.id} />
                <b class="tb-name">{m.name}</b>
                <span class="tb-main">{main}</span>
                <span class="tb-hp">{M.stamina}</span>
                <span class={'tb-hpbar' + (tired ? ' low' : '')} aria-hidden="true"><i style={{ width: hp + '%' }} /></span>
              </span>}
            </button>
          );
        })}
      </div>
      <div class="tb-acts">
        <button type="button" class="tb-btn goal" data-team-goal onClick={() => nav.go('goals')}>{M.monthGoals}</button>
        {s.members.length > 1 && <button type="button" class="tb-btn compare" data-team-compare onClick={() => nav.go('compare')}>{M.compare}</button>}
      </div>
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
  const rel = memberRel(s, id);
  return (
    <div class="t1-big tb2" style={tone(id)}>
      <span class="tb-ghost" aria-hidden="true">{m.name}</span>
      <div class="tb-person" role="img" aria-label={m.name}><Person key={id} id={id} /></div>
      <div class="tb-title">
        <button type="button" class="t1-back" aria-label={TEAM.common.back} onClick={() => nav.back()}>‹</button>
        <button type="button" class="t1-name" data-team-profile aria-label={fill(M.openProfile, { name: m.name })} onClick={() => nav.go('profile', id)}>{m.name}<small>{TEAM.common.profile} ›</small></button>
        <div class="tb-states">
          {(Object.keys(STATE_LABEL) as (keyof typeof STATE_LABEL)[]).map((k) => <span key={k} class={low(k, m.state[k]) ? 'low' : ''} data-state={k}>
            <span class="tb-ring" style={{ '--v': Math.round(m.state[k]) } as never}><em>{Math.round(m.state[k])}</em></span>{STATE_LABEL[k]}</span>)}
        </div>
      </div>
      <div class="t1-skills" role="group" aria-label={M.skills}>
        {SKILLS.map((k, i) => {
          const d = gains.find((x) => x.id === k)!;
          const up = d.gain > 0;
          return (
            <button type="button" key={k} class={'t1-skill' + (up ? ' up' : '') + (d.progress > .3 ? ' past' : '') + (d.progress >= .75 ? ' full' : '')} data-skill={k} data-grade={d.grade}
              aria-label={[SKILL_LABEL[k], d.grade, up ? `${M.thisMonth} +${d.gain}` : ''].filter(Boolean).join(' · ')} style={{ '--i': i, '--p': d.progress * 100 + '%' } as never} onClick={() => open(k)}>
              <span class="tb-bar"><span>{SKILL_LABEL[k]}</span>{up && <em>+{amount(d.gain)}</em>}</span><b>{d.grade}</b>
            </button>
          );
        })}
      </div>
      <div class="t1-tiles">
        {rel?.bars.map((b) => <div key={b.key} data-rel={b.key}>{b.label}<b>{b.value}</b></div>)}
      </div>
      {s.members.length > 1 && <div class="t1-thumbs" role="group" aria-label={M.members}>
        {s.members.map((x) => <button type="button" key={x.id} aria-pressed={x.id === id} aria-label={x.name} style={tone(x.id)} onClick={() => { if (x.id !== id) pick(x.id); }}><Face id={x.id} /></button>)}
      </div>}
      <div class="tb-acts">
        {dressed(id) && <button type="button" class="tb-btn wear" data-team-wear onClick={() => nav.go('wear', id)}>{WARDROBE.text.title}
          {freshOutfits(s).some((k) => k.startsWith(id + ':')) && <i class="wr-dot" role="img" aria-label={WARDROBE.text.fresh} />}</button>}
        <button type="button" class="tb-btn takes" data-team-takes onClick={() => nav.go('takes', id)}>{M.takes}</button>
      </div>
      {skill && <SkillSheet s={s} m={m} k={skill} run={run} close={() => open(null)} scenes={() => { open(null); nav.go('takes', id); }} />}
    </div>
  );
}

/** DEC-234: 멤버 화면의 옷장. 여는 길 = nav.go('wear', 멤버 id). ‹ · 뒤로 가기는 온 화면(같은 멤버)으로. */
export function TeamWear({ s, id, run, nav }: { s: GameState; id: string; run: Run; nav: TeamNav }) {
  return <Wardrobe s={s} run={run} member={id} scope="me" close={nav.back}
    goStory={() => { nav.back(); dispatchEvent(new Event(HOME_EVENT)); dispatchEvent(new Event(RESUME_EVENT)); }} />;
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
    <div class="t1-profileart" style={{ backgroundImage: bigLayers(id).map(cssUrl).join(',') }} />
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

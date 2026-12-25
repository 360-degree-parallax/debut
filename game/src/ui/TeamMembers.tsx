// TEAM 「멤버」(DEC-201 · 248): 첫 화면 「띠가 열리면 연습실」 → 크게 보기 「자라는 막대」 → 실력 · 프로필 · 성장 기록. 좌표는 시안 993×459(team-band.css --u).
import { useEffect, useRef, useState } from 'preact/hooks';
import { SKILLS, type GameState, type Member, type SkillId } from '../core/model';
import { R } from '../game';
import { SKILL_LABEL, STATE_LABEL } from '../core/labels';
import { growth } from '../core/team-growth';
import { dayLabel } from '../core/calendar';
import { PRACTICE_TEXT, recentPractice } from '../core/member-practice';
import { memberDetail, memberRel } from './notebook-view';
import { memberColor } from './vn-logic';
import { cssUrl, portraitUrl } from './Face';
import { memberImg } from './member-art';
import { WARDROBE, WARDROBE_MEMBERS, freshOutfits, wardrobeOpen } from '../core/wardrobe';
import { Wardrobe } from './Wardrobe';
import { HOME_EVENT, RESUME_EVENT } from './ScenePause';
import { PRACTICE_BG } from './new-art';
import { outfitArt, wornNow } from './wear';
import { Grade, PxCells, PxFace, PxGrade, PxStat } from './pixel';
import { TeamGrowth } from './TeamGrowth';
import { MemberTakes } from './MemberTakes';
import { MemberPage } from './Notebook';
import { skillDetail } from './practice-result';
import { TEAM, bestSkill, bigLayers, bigLook, cardArt, fill, mostGrown, nearestSkill, skillGains, startMember, type TeamNav } from './team-view';

type Run = (f: (s: GameState) => unknown) => void;
const M = TEAM.members;
/** 띠 아래로 가라앉는 멤버 색의 짙은 쪽(시안 값). */
const DEEP: Record<string, string> = { T01: '#5b34c4', T02: '#1c7a41', T03: '#1f56b8', T20: '#b56a0c' };
/** 시안에서 도하는 웃지 않는 얼굴(B1). 그림이 없는 옷은 outfitArt가 A0로 돌아감. */
const LOOK: Record<string, string> = { T03: 'B1' };
const colorOf = (id: string) => memberColor(id)?.bg ?? '#9B7BF0';
const tone = (id: string) => ({ '--c': colorOf(id), '--dk': DEEP[id] ?? `color-mix(in srgb,${colorOf(id)} 62%,#120c24)` }) as never;
/** 옷 그림은 첫 팀 네 명만. 나중에 들어온 멤버는 카드 그림. */
const dressed = (id: string) => wardrobeOpen() && WARDROBE_MEMBERS.includes(id);
const artOf = (id: string) => (dressed(id) ? outfitArt(id, wornNow(id), LOOK[id]) : cardArt(id));
const amount = (n: number) => n.toLocaleString('ko-KR');
/** 체력은 시안대로 50 밑, 멘탈 · 의욕은 다른 화면과 같은 빨간 선. */
const low = (k: keyof typeof STATE_LABEL, v: number) => v < (k === 'stamina' ? R.notebook.teamStaminaBar : R.notebook.lowBar);

function Meter({ now, before, max, grade }: { now: number; before: number; max: number; grade: string }) {
  const pct = (v: number) => Math.max(0, Math.min(100, (100 * v) / Math.max(1, max)));
  return (
    <span class="t1-bar" data-grade={grade} aria-hidden="true">
      <i style={{ width: pct(Math.min(before, now)) + '%' }} />
      {now > before && <u style={{ width: pct(now) - pct(before) + '%' }} />}
    </span>
  );
}

/** 옷을 입은 한 사람(확정 시안 그림처럼 덧입힌 빛 없이). */
function Person({ id }: { id: string }) {
  const src = artOf(id);
  return <span class="tb-art" data-art={src}><img {...memberImg(portraitUrl(src), 'arms', { screen: 'team' })} alt="" /></span>;
}
/** 계단 모양 빗금: (x0,y0) → (x1,y1)을 n칸 네모 계단으로(DEC-259). 좌표는 CSS 식이라 화면이 바뀌어도 그대로 */
const STEPS = 48;
function stair(x0: string, y0: string, x1: string, y1: string): string[] {
  const at = (a: string, b: string, i: number) => `calc(${a} + (${b} - ${a}) * ${+(i / STEPS).toFixed(4)})`;
  const out = [`${x0} ${y0}`];
  for (let i = 1; i <= STEPS; i++) out.push(`${at(x0, x1, i)} ${at(y0, y1, i - 1)}`, `${at(x0, x1, i)} ${at(y0, y1, i)}`);
  return out;
}
const poly = (...p: (string | string[])[]) => `polygon(${p.flat().join(',')})`;
const Y0 = 'var(--y0)', Y1 = 'var(--y1)', AX = 'var(--ax)', BX = 'var(--bx)', CX = 'var(--cx)', half = 'var(--w) / 2';
const CLIP_OPEN = poly(stair(AX, Y0, BX, '0px'), '100% 0px', '100% 100%', stair(CX, '100%', AX, Y1));
const CLIP_TOP = poly(`0px calc(${Y0} - ${half})`, stair(AX, `calc(${Y0} - ${half})`, BX, '0px'),
  stair(`calc(${BX} + var(--w) * 1.4)`, '0px', `calc(${AX} + ${half})`, `calc(${Y0} + ${half})`), `0px calc(${Y0} + ${half})`);
const CLIP_LOW = poly(`0px calc(${Y1} - ${half})`, stair(`calc(${AX} + ${half})`, `calc(${Y1} - ${half})`, `calc(${CX} + var(--w) * 1.2)`, '100%'),
  stair(CX, '100%', AX, `calc(${Y1} + ${half})`), `0px calc(${Y1} + ${half})`);
/** 「장악 D까지」의 등급만 점 칸으로 */
const GRADE_AT = '\u0001';

export function MemberCards({ s, nav, seen, look }: { s: GameState; nav: TeamNav; seen: string | null; look: (id: string) => void }) {
  const list = useRef<HTMLDivElement>(null);
  const [scroll, scrolled] = useState(0);
  const sel = startMember(s, seen);
  const k = s.members.findIndex((m) => m.id === sel);
  const open = () => nav.go('big', sel!);
  if (!sel) return <div class="t1-home"><p class="t1-empty">{M.empty}</p></div>;
  return (
    <div class="t1-home tb" data-count={s.members.length} style={{ ...(tone(sel) as object), '--k': k, '--n': s.members.length, '--sc': scroll + 'px' }}>
      <div class="tb-open" aria-hidden="true" style={{ clipPath: CLIP_OPEN }}>
        <i class="tb-room" style={{ backgroundImage: cssUrl(PRACTICE_BG) }} />
        {s.members.map((m) => <i key={m.id} class={'tb-tint' + (m.id === sel ? ' on' : '')} data-who={m.id} style={tone(m.id)} />)}
      </div>
      <i class="tb-fill" data-who={sel} aria-hidden="true" />
      <div class="tb-lines" aria-hidden="true"><i class="tb-line" style={{ clipPath: CLIP_TOP }} /><i class="tb-line low" style={{ clipPath: CLIP_LOW }} /></div>
      <button type="button" key={sel} class="tb-person" aria-label={fill(M.openMember, { name: s.members[k]!.name })} onClick={open}><Person id={sel} /></button>
      <i class="tb-top" aria-hidden="true" />
      <div class="t1-cards" ref={list} role="group" aria-label={M.members} onScroll={() => scrolled(list.current!.scrollTop)}>
        {s.members.map((m, i) => {
          const on = m.id === sel;
          const all = skillGains(s, m.id);
          const grown = mostGrown(all), top = bestSkill(all)!, near = nearestSkill(all);
          const hp = Math.round(m.state.stamina);
          const tired = low('stamina', m.state.stamina);
          const main = grown ? <>{SKILL_LABEL[grown.id]} <b class="tb-up">+{amount(grown.gain)}</b></> : <>{SKILL_LABEL[top.id]} <b><PxGrade g={top.grade} /></b></>;
          return (
            <button type="button" key={m.id} class={'t1-card' + (on ? ' on' : '') + (i > k ? ' after' : '')} data-member={m.id} aria-pressed={on}
              style={{ ...(tone(m.id) as object), '--i': i }} aria-label={[on ? fill(M.openMember, { name: m.name }) : m.name, `${M.stamina} ${hp}`, tired ? M.staminaLow : ''].filter(Boolean).join(' · ')}
              onClick={() => (on ? open() : look(m.id))}>
              {on ? <span class="tb-pick">
                <b class="tb-name">{m.name}</b>
                <PxStat v={hp} low={tired} />
                <span class="tb-when">{grown ? M.thisMonth : M.best}</span>
                <span class="tb-main">{main}</span>
                {near ? <>
                  <span class="tb-goal" aria-hidden="true"><PxCells v={near.progress} n={14} w={7} h={5} tone="white" /></span>
                  <span class="tb-left" data-near={near.id}>{fill(M.toGrade, { 실력: SKILL_LABEL[near.id], 대상: GRADE_AT }).split(GRADE_AT).map((t, j) => <>{j > 0 && <PxGrade g={near.next!} />}{t}</>)} <b>{amount(near.gap!)}</b></span>
                </> : <span class="tb-left max">{M.allTop}</span>}
              </span> : <span class="tb-row">
                <PxFace id={m.id} />
                <b class="tb-name">{m.name}</b>
                <span class="tb-main">{main}</span>
                <span class="tb-hp">{M.stamina}</span>
                <span class={'tb-hpbar' + (tired ? ' low' : '')} aria-hidden="true"><PxCells v={hp / 100} low={tired} /></span>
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
  const recent = recentPractice(s, m.id); // 멤버가 고른 연습을 마지막으로 마친 방법과 날(T1)
  return (
    <dialog ref={ref} class="t1-sheet" onClose={close}>
      <div class="t1-sheethead"><b>{fill(TEAM.skill.title, { name: m.name, 실력: SKILL_LABEL[k] })}</b>
        <button aria-label={TEAM.common.close} onClick={() => ref.current?.close()}>×</button></div>
      <p class="t1-score"><Grade g={d.grade} />{d.score}<small> / 10,000</small>
        <span>{d.next ? fill(TEAM.skill.toNext, { n: d.gap! }) : M.top}</span></p>
      <Meter now={d.score} before={d.score - Math.max(0, d.gain)} max={10000} grade={d.grade} />
      {then && <p class="t1-since">{fill(TEAM.skill.since, { n: since!.day + 1 })}　{then.score} → {d.score}<em>{d.score - then.score > 0 ? '+' : ''}{d.score - then.score}</em></p>}
      {recent && <p class="t1-since" data-recent-practice>{PRACTICE_TEXT.ui.recent}　{recent.text}<em>{dayLabel(recent.day)}</em></p>}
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
        <button type="button" class="t1-name" data-team-profile aria-label={fill(M.openProfile, { name: m.name })} onClick={() => nav.go('note', id)}>{m.name}<small>{TEAM.common.note} ›</small></button>
        <div class="tb-states">
          {(Object.keys(STATE_LABEL) as (keyof typeof STATE_LABEL)[]).map((k) => {
            const value = Math.round(m.state[k]);
            const isLow = low(k, m.state[k]);
            const hint = isLow ? M[`${k}Low` as const] : undefined;
            return <span key={k} class={isLow ? 'low' : ''} data-state={k} title={hint}
              role="img" aria-label={[`${STATE_LABEL[k]} ${value}`, hint].filter(Boolean).join(' · ')}>
              <PxStat v={value} low={isLow} />{STATE_LABEL[k]}</span>;
          })}
        </div>
      </div>
      <div class="t1-skills" role="group" aria-label={M.skills}>
        {SKILLS.map((k, i) => {
          const d = gains.find((x) => x.id === k)!;
          const up = d.gain > 0;
          return (
            <button type="button" key={k} class={'t1-skill' + (up ? ' up' : '') + (d.progress > .3 ? ' past' : '') + (d.progress >= .75 ? ' full' : '')} data-skill={k} data-grade={d.grade}
              aria-label={[SKILL_LABEL[k], d.grade, up ? `${M.thisMonth} +${d.gain}` : ''].filter(Boolean).join(' · ')} style={{ '--i': i, '--p': d.progress * 100 + '%' } as never} onClick={() => open(k)}>
              <span class="tb-bar"><span>{SKILL_LABEL[k]}</span>{up && <em>+{amount(d.gain)}</em>}</span><b><PxGrade g={d.grade} /></b>
            </button>
          );
        })}
      </div>
      <div class="t1-tiles">
        {rel?.bars.map((b) => <div key={b.key} data-rel={b.key}>{b.label}<b>{b.value}</b></div>)}
      </div>
      {s.members.length > 1 && <div class="t1-thumbs" role="group" aria-label={M.members}>
        {s.members.map((x) => <button type="button" key={x.id} aria-pressed={x.id === id} aria-label={x.name} style={tone(x.id)} onClick={() => { if (x.id !== id) pick(x.id); }}><PxFace id={x.id} on={x.id === id} /></button>)}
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
    <MemberTakes s={s} m={m} initial="기록" pick={pick} note={(x) => nav.go('note', x)} home={home} back={() => nav.back()} />
  </div>;
}

/** 이번 달 목표: 월간 목표 · 대표 보고 · 목표 장부 · 그룹 현황 */

import { CurrentWork, FocusChoice, WeekSheet, WeekStrip } from './WeeklyFlow';
import { focusPrompt, rememberShoot, scheduleFocus } from '../core/week-choice';
import { weekReview } from '../core/week-review';
import { WordReview } from './pulse/WordReview';
import {DuoResult} from './Duo';
import { Still } from './StoryStill';
import { lineupArt } from './StoryArt';
import {personalDay} from '../core/week-plan';
import {PersonalWeekend,WeekendInvite} from './PersonalWeekend';
import {DayScreen} from './DayFlow';
import {dailyWeek} from '../core/day-flow';
import {RunA2} from './RunA2';
import { WorkResult, NightSummary } from './WorkSummary';
import { WeekResult, stopText } from './WeekResult';
import { runWeek, weekCard, paused, canResume } from './week-run';
import {answerRetake,tutScene} from '../core/tutscene';
import { completed, kindOf, pendingWork } from './work-summary';
import { practiceRows } from './practice-result';
import { PracticeMember } from './PracticeResult';
import { displayChange, points } from '../core/points';
import { StudioCall, StudioScene, StudioLog } from './Studio';
import { HandHome, StudioHome } from './HomeStudio';
import { slotsFromPlans } from './home-view';
import { pendingCheckIn, available } from '../core/studio';
// 오늘 장면(DEC-080 · DEC-078): 서울 2033식 글 + 선택지. 하루 선택(손패 · 오전/오후 · 고정 2)도 선택지 줄로.
// 엔진은 core/hand.ts. 화면은 상태를 읽고 act.hand만 부른다. 숨김 값은 쓰지 않음(카드 이유 글은 엔진이 숫자 없이 만듦).
import { runSceneOf } from './Npc';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { CAT_NAME, HAND_DATA, PRACTICE_TASK, SUPPORT_TEXT, leaveConflict, taskCost, SLOT_NAME, SLOTS, cardLeft, cardOf, cardTitle, catOf, defaultApproach, handActive, originOf, previewOrder, programsFor, rerollLimit, rerollsLeft, slotOrder, slotPlans, type ProgramView, type SlotPlan } from '../core/hand';
import { GRADE_NAME } from '../core/judge';
import { motionOf, valueLine } from '../core/homeview';
import { gutText } from './HomeBits';
import { render } from '../text/josa';
import { SKILL_LABEL, STATE_LABEL } from '../core/labels';
import { SKILL_NAME } from '../core/manager';
import { STATE_KEYS, approachNote, gainDays, memberChips, memberSkills, nightView, runView, todayRisks } from '../core/today';
import type { TaskPreview } from '../core/tasks';
import type { Change, GameState, HandCard, Grade, Message, SlotId } from '../core/model';
import { featureOpen, tipsLeft } from '../core/opening';
import { fandomNameDue, fixedMorning, fixedRecord, linkPrompt, TUT } from '../core/fixed4';
import { cleanName } from '../core/naming';
import { MORNING as MORNING_TEXT } from '../core/morning';
import { approachLock, approachOpen, taskDef } from '../core/tasks';
import { act, guideToday, R } from '../game';
import { autoReason, needsChoice } from '../core/week-auto';
import { tryStartDay } from './vigor-store';
import {beforeReply} from '../core/link-follow';
import { waitingCount as chatWaiting } from '../core/chat';
import { followPending } from '../core/followup';
import { ActivityHead } from './Activity';
import { taskHint } from '../core/hint';
import { Fx } from './Fx';
import { MemberFace } from './Face';
import { BodySprite } from './BodySprite';
import { FaceCrop, FacePh, Hero, MainBar, PickHead, type FxChip } from './DayParts';
import './dayhand.css';
import { Num, money } from './num';
import { play } from './sfx';
import { gateDay } from './VigorGate';
import { TomorrowPreview } from './TomorrowPreview';
import { CardBoard, type CardRow } from './CardBoard';

type Run = (f: (s: GameState) => unknown) => void;
/** 선택지 한 줄. 몸통 = 이름표 · 이름 · 이유(sub) · 미리 보기(prev) · 숨은 영향 한 줄(note). 아래에 힌트 줄을 더 붙일 수 있게 몸통 안에 차례로 둠. */
interface Choice { key: string; label: string; cat?: string; origin?: string; deadline?: string; who?: string; sub?: string; fx?: string; meta?: string; tag?: string; prev?: TaskPreview | null; note?: string | null; kind?: HandCard['kind'] | 'fixed' | 'go' | 'back' | 'locked' | 'program'; disabled?: boolean; on: () => void }

/** 손패 모드면 장면을 그림. 아니면 null(예전 화면이 그림). */
export function useHandMode(s: GameState): boolean {
  return handActive(s, R);
}

/** 선택지 세로 목록. PC는 1~9 키로 고름. */
function Choices({ list, shared, keys = true, numbered = true }: { list: Choice[]; shared?: Choice; keys?: boolean; numbered?: boolean }) {
  useEffect(() => {
    if (!keys) return;
    const k = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.target as HTMLElement)?.tagName === 'INPUT') return;
      const n = Number(e.key);
      const c = n >= 1 && n <= 9 ? list[n - 1] : undefined;
      if (c && !c.disabled) { e.preventDefault(); c.on(); }
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [list, keys]);
  return (
    <ol class={`choices ${numbered ? '' : 'plain'}`}>
      {shared?.prev && <li class="c-body"><b>공통</b><Prev p={shared.prev} /><Fx text={shared.fx} /></li>}
      {list.map((c, i) => (
        <li key={c.key}>
          <button class={`choice ${c.kind ? `k-${c.kind}` : ''}`} disabled={c.disabled} onClick={c.on}>
            {numbered && <span class="c-no" aria-hidden="true">{i + 1}</span>}
            <span class="c-body">
              {c.cat && <span class={`kind k-${c.kind ?? 'program'}`}><i aria-hidden="true" />{c.cat}{c.origin && <em class="kind-tag"> · {c.origin}</em>}{c.deadline && <em class="kind-tag"> · {c.deadline}</em>}</span>}
              <span class="c-label">{c.label}</span>
              {c.who && <span class="c-who"><em>{HAND_DATA.ui.who}</em> {c.who}</span>}
              {c.sub && <span class="c-sub">{c.sub}</span>}
              {c.prev && <Prev p={c.prev} />}
              <Fx text={c.fx} />
              {c.note && <span class="c-note">{c.note}</span>}
            </span>
            {c.meta && <span class="c-meta">{c.meta}</span>}
          </button>
        </li>
      ))}
    </ol>
  );
}


// ── 미리 보기 줄(DEC-100 P0-2): 공개 역량 기여 · 보이는 효과 폭 · 자라는 축 · 관계 닿음 ──
const FX_NAME: Record<string, string> = { stamina: '체력', mental: '멘탈', motivation: '의욕', balance: '잔고', trust: '신임', popularity: '인기', fandom: '팬덤', opinion: '여론' };
const WHO_NAME: Record<string, string> = { all: '모두 ', others: '다른 멤버 ', group: '', company: '', member: '', me: '' };
const n1 = (v: number) => (Math.abs(v) >= 10000 ? `${Math.round(v / 10000)}만` : `${Math.round(v * 10) / 10}`);
const sg = (v: number) => (v > 0 ? `+${n1(v)}` : v < 0 ? `−${n1(-v)}` : '0');
function fxText(e: TaskPreview['effects'][number]): string {
  const name = `${WHO_NAME[e.who] ?? ''}${FX_NAME[e.key] ?? e.key}`;
  if (!e.exact) return `${name} ${e.hi <= 0 ? '↓' : e.lo >= 0 ? '↑' : '↕'}`; // 기질이 크기를 바꿈 → 방향만
  return `${name} ${e.lo === e.hi ? sg(e.lo) : `${sg(e.lo)}~${sg(e.hi)}`}`;
}
function previewItems(p: TaskPreview) {
  const items: string[] = [];
  if (p.skill && p.skill.level > 0) items.push(`${SKILL_NAME[p.skill.id] ?? p.skill.id} ${p.skill.level}단계 +${p.skill.bonus}`);
  for (const g of p.grows) items.push(`${SKILL_LABEL[g]} ↑`);
  for (const e of p.effects) items.push(fxText(e));
  if (p.bond) items.push('관계 영향');
  if (p.risk) items.push('덤 위험');
  return items;
}

export function Prev({ p }: { p: TaskPreview }) {
  const items = previewItems(p);
  if (!items.length) return null;
  return <span class="c-prev">{items.map((t) => <i key={t}>{t}</i>)}</span>;
}


const BAND_WORD = { 낮음: '지침', 보통: '보통', 높음: '좋음' } as const;

function MemberPeek({ s, id, onBack }: { s: GameState; id: string; onBack: () => void }) {
  const c = memberChips(s, R).find((x) => x.id === id);
  if (!c) return null;
  return (
    <div class="peek">
      <BodySprite id={id} signature scale={2} className="body-stand peek-stand" />
      <div class="peek-head">
        <MemberFace id={id} size={48} />
        <div><b>{c.name}</b><span class="peek-state">{STATE_KEYS.map((k) => `${STATE_LABEL[k]} ${BAND_WORD[c.bands[k]]}`).join(' · ')}</span></div>
      </div>
      <ul class="peek-skills">
        {memberSkills(s, id, R).map((k) => (
          <li key={k.skill}><span>{k.label}</span><span class="bar"><span class="track"><span class="fill" style={{ width: `${Math.min(100, k.v)}%` }} /></span><em><Num value={points(k.v,R)} /></em></span>
            <small class={k.gain > 0 ? 'up' : k.gain < 0 ? 'down' : ''}>{k.gain ? `${gainDays(R)}일 ${k.gain > 0 ? '+' : ''}${points(k.gain,R)}` : ''}</small></li>
        ))}
      </ul>
      <Choices list={[{ key: 'back', kind: 'back', label: '돌아가기', on: onBack }]} />
    </div>
  );
}



// ── 와이어프레임 v2(DEC-108) 조각 ───────────────────────────
const H = HAND_DATA.home;
const fmt = (tpl: string, vars: Record<string, string>) => render(tpl, vars) ?? tpl;
/** 대상 멤버를 따로 안 고르는 팀 업무(연습 맡기기 · 다 같이 쉬기 · 외출) */
const teamTask = (task: string) => task === PRACTICE_TASK || task === 'rest_dorm' || task === 'rest_out';
/** 업무 대상 멤버 id: 고른 멤버, 없으면 팀 업무일 때 모두, 아니면 없음. */
const whoIds = (s: GameState, task: string, members: string[]): string[] => (members.length ? members : teamTask(task) ? s.members.map((m) => m.id) : []);
const whoText = (s: GameState, ids: string[]): string => {
  if (ids.length > 1 && ids.length === s.members.length && s.members.every((m) => ids.includes(m.id))) return H.everyone;
  const f = s.members.find((m) => m.id === ids[0])?.name ?? '';
  return ids.length > 1 ? `${f} ${fmt(H.more, { n: String(ids.length - 1) })}` : f;
};
const heroMembers = (s: GameState, ids: string[]) => (ids.length ? ids : s.members.map((m) => m.id)).flatMap((id) => { const m = s.members.find((x) => x.id === id); return m ? [{ id: m.id, name: m.name }] : []; });
/** 미리 보기 → 효과 칩(+ 초록 · − 빨강, 이름만 · 숫자 없음). 보이는 지표 · 자라는 축만. */
const chipFx = (p: TaskPreview | null): FxChip[] => {
  const out: FxChip[] = [];
  const add = (c: FxChip) => { if (!out.some((x) => x.text === c.text && x.kind === c.kind)) out.push(c); };
  if (!p) return out;
  for (const g of p.grows) add({ kind: 'up', text: SKILL_LABEL[g] });
  for (const e of p.effects) {
    const text = `${WHO_NAME[e.who] ?? ''}${FX_NAME[e.key] ?? e.key}`.trim();
    if (e.lo >= 0 && e.hi > 0) add({ kind: 'up', text });
    else if (e.hi <= 0 && e.lo < 0) add({ kind: 'down', text });
  }
  if (p.bond) add({ kind: 'neutral', text: '관계' });
  if (p.risk) add({ kind: 'warn', text: '덤 위험' });
  return out.slice(0, 6);
};

/** 오늘 할 일 줄(DEC-117, 새 저장): 아침 창이 겹친 날 창 하나만 띄우고 나머지를 여기 줄로 — 누르면 그 창이 열림. */
/** 홈 A가 App에 기대는 이동: 수첩 열기 · 홈에서 연 LINK 방(뒤로 = 홈) · 메일 한 건 그리기. */
export interface HomeLinks { goMember: (id: string) => void; goNote: (month?:boolean) => void; goRoom: (room: string) => void; mailItem: (m: Message) => ComponentChildren }
export interface TodoRow { key: string; text: string; on: () => void }
function TodoRows({ rows }: { rows?: TodoRow[] }) {
  if (!rows?.length) return null;
  return (
    <ul class="contacts todo-rows">
      {rows.map((r) => (
        <li key={r.key}>
          <button type="button" class="contact" onClick={r.on}>
            <i class="pxi" data-i="tab-notebook" aria-hidden="true" />
            <span class="contact-text">{r.text}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** ② 업무 카드 판(DEC-120): 거르기 칩 + 2×2 카드 판(CardBoard). 숫자 키 1~9 = 지금 보이는 카드 순서대로 고르기. */
function PickCards({ s, rows, sel, setSel, filter, setFilter, am, run }: { s: GameState; rows: CardRow[]; sel: string | null; setSel: (uid: string) => void; filter: string; setFilter: (f: string) => void; am: { task: string; approach: string | null } | null; run: Run }) {
  const cats = [...new Map(rows.map((r) => [r.catId, r.cat])).entries()];
  const shown = filter === 'all' ? rows : rows.filter((r) => r.catId === filter);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.target as HTMLElement)?.tagName === 'INPUT') return;
      const n = Number(e.key);
      const r = n >= 1 && n <= 9 ? shown[n - 1] : undefined;
      if (r) { e.preventDefault(); setSel(r.uid); }
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [shown.map((r) => r.uid).join()]);
  return (
    <>
      {cats.length > 1 && (
        <ul class="fchips" aria-label={H.filterLabel}>
          {[['all', H.filterAll!] as [string, string], ...cats].map(([id, name]) => (
            <li key={id}><button type="button" class={`fchip ${filter === id ? 'on' : ''}`} aria-pressed={filter === id} onClick={() => setFilter(id)}><span>{name}</span></button></li>
          ))}
        </ul>
      )}
      <CardBoard s={s} rows={shown} sel={sel} setSel={setSel} filterKey={filter} am={am} run={run} />
    </>
  );
}

// ── ③ 진행 · 결과 ───────────────────────────────────────
const MGR_LABEL = /^(.+ 경험|.+ 단계)$/;
const firstSentence = (t: string | undefined): string => {
  const f = (t ?? '').trim().split(/(?<=[.!?])\s/)[0] ?? '';
  return f.length > 70 ? `${f.slice(0, 68)}…` : f;
};
/** 변화 줄 = 둥근 얼굴 40 · 이름 · 무엇 · +/−. 멤버 아닌 변화(나 · 그룹 · 회사)는 얼굴 자리에 첫 글자. */
function ChangeLines({ s, changes, more }: { s: GameState; changes: Change[]; more: number }) {
  return (
    <ul class="chl">
      {changes.map((x, i) => {
        const m = s.members.find((y) => x.label.startsWith(`${y.name} `));
        const who = m ? m.name : MGR_LABEL.test(x.label) ? '나' : '그룹 · 회사';
        const what = m ? x.label.slice(m.name.length + 1) : x.label;
        return (
          <li key={`${x.label}${i}`}>
            {m ? <FaceCrop id={m.id} size={40} round /> : <FacePh label={who} size={40} round />}
            <b class="chl-who">{who}</b>
            <span class="chl-what">{m ? what : who === '나' ? what : what}</span>
            <b class={`chl-by ${x.by > 0 ? 'up' : 'down'}`}>{x.unit === '원' ? `${sg(x.by)}원` : sg(displayChange(x, R))}</b>
          </li>
        );
      })}
      {more > 0 && <li class="chl-more">{fmt(H.more, { n: String(more) })}</li>}
    </ul>
  );
}

/** 결과 도장 카드(대성공 · 성공 · 실패, 명조 24) + 변화 줄. 장면과 겹치지 않게 호출하는 쪽이 구분선 뒤 18px을 띄움. */
function ResultBlocks({ s, rows, summary=false }: { summary?:boolean; s: GameState; rows: ReturnType<typeof nightView>['rows'] }) {
  if (!rows.length) return null;
  return (
    <ol class="rblocks">
      {rows.map((r) => {
        const card = s.results.find((c) => c.id === r.id);
        const desc = firstSentence(card?.text);
        const members = card && practiceRows(card.id, s.members, card.changes);
        if (card && members?.length) {
          const shown = new Set(members.flatMap(m => m.stats.map(x => x.change)));
          const other = card.changes.filter(x => !shown.has(x));
          return <li class="pr-card" key={r.id}>
            <div class="pr-title">{r.slot && SLOT_NAME[r.slot] + ' · '}{r.title.split(' — ')[0]}
              <span>{r.grade ? GRADE_NAME[r.grade as Grade] : '완료'}</span>
            </div>
            <p>{desc}</p>
            {!summary&&<DuoResult s={s} event={card.id}/>}
            {members.map(row => <PracticeMember key={row.id} row={row} member={s.members.find(m=>m.id===row.id)} first={s.firstTakes?.[row.id]?.promotions[0]?.event===card.id} promotion={s.firstTakes?.[row.id]?.promotions.find(p=>p.event===card.id)} />)}
            {other.length > 0 && <ChangeLines s={s} changes={other} more={0} />}
          </li>;
        }
        return (
          <li key={r.id} class={`rblock ${r.grade ? `g-${r.grade}` : 'g-none'}`}>
            <div class="stamp">
              <span class="st-slot">{r.slot ? `${SLOT_NAME[r.slot]} · ` : ''}{r.title.split(' — ')[0]}</span>
              <b class="st-grade">{r.grade ? GRADE_NAME[r.grade as Grade] : '끝'}</b>
              {desc && <span class="st-desc">{desc}</span>}
            </div>
            <ChangeLines s={s} changes={r.top} more={r.more} />
          </li>
        );
      })}
    </ol>
  );
}

/** 진행 중: 장면 약 300px 폭 가득 · 전신 2배 · 아래에 무엇을 하는지 · 진행 막대 · 끝난 칸의 결과. 엔진 결과는 건드리지 않음. */
function RunStage({ s, onPick, run }: { s: GameState; onPick: (id: string) => void; run: Run }) {
  if(pendingCheckIn(s))return <StudioCall s={s} run={run} onPick={onPick}/>;
  const v = runView(s, R);
  if (!v) return null;
  const night = nightView(s, R);
  night.rows = night.rows.filter(row=>!s.results.find(c=>c.id===row.id)?.work?.viewed);
  const src = runSceneOf(v.task, v.area);
  const ids = v.members.length ? v.members : s.members.map((m) => m.id); // 대상 없는 고정 일정(연습 맡기기 · 다 같이 쉬기)은 팀 모두
  const chip = v.slot ? fmt(H.runChip, { 칸: SLOT_NAME[v.slot], 업무: v.name }) : v.name;
  const mo = motionOf(v.task, H.motion);
  const r = s.running!;
  const pct = Math.min(100, ((s.minute - r.startedAt) / Math.max(1, r.endsAt - r.startedAt)) * 100);
  return (
    <div class={`run ${v.strong ? 'strong' : 'quick'}`} data-motion={mo.css}>
      {s.studio?.started===s.day ? <StudioScene s={s} w={s.studio} j={r.order} onPick={onPick}/> : <Hero tall src={src} members={heroMembers(s, ids)} chip={v.approach ? `${chip} · ${v.approach}` : chip} hint={(n) => fmt(H.peekHint, { 이름: n })} onPick={onPick} motionArt={mo.art} />}
      <div class="scene-progress" role="progressbar" aria-label={v.name} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${pct}%` }} /></div>
      <div class="run-skip"><button type="button" onClick={() => { play('tap'); run((x) => { const rr = x.running; if (rr) act.tick(x,beforeReply(x,Math.max(1, rr.endsAt - x.minute))); }); }}>{H.skip}</button></div>
      <div class="run-info">
        <p class="run-what"><b>{v.name}</b>{v.area && <span class="run-area">{v.area}</span>}</p>
        {v.line && <p class="run-line">{v.line}</p>}
        {s.studio?.started===s.day ? <p>다음 일정 · {s.queue.map(q=>taskDef(q.task)?.name).join(" → ")||"오늘 기록"}</p> : <ol class="timeline">
          {v.timeline.map((t) => (
            <li key={t.slot} class={`tl-${t.state} ${t.grade ? `g-${t.grade}` : ''}`}>
              <span>{SLOT_NAME[t.slot]}</span><b>{t.name}</b>
              <em>{t.state === 'done' ? (t.grade ? GRADE_NAME[t.grade] : '끝') : t.state === 'now' ? '하는 중' : '다음'}</em>
            </li>
          ))}
        </ol>}
      </div>
      {night.rows.length > 0 && <div class="rzone"><ResultBlocks s={s} rows={night.rows} /></div>}
    </div>
  );
}

/** 밤: 마지막 칸 장면 · 칸마다 결과 도장 + 변화 줄 · 반응 한 줄 · 내일 목표. 주 버튼은 호출하는 쪽. */
function NightStage({ s }: { s: GameState }) {
  const v = nightView(s, R);
  const best = v.rows.some((r) => r.grade === 'great') ? 'great' : v.rows.some((r) => r.grade === 'success') ? 'success' : v.rows.some((r) => r.grade === 'fail' || r.grade === 'botch') ? 'fail' : null;
  useEffect(() => { if (best) play(best); }, [s.day, best]); // 결과 카드가 보일 때 하루에 한 번(가장 좋은 등급 기준)
  return <div class="night-tail"><TomorrowPreview s={s} /></div>;
}

/** 첫 이틀 튜토리얼(DEC-114) 아침 안내: 문서 원고 줄 + 처음 놓을 때 짧은 도움말. 새 저장 · 첫 이틀만. */
/** 오늘 할 일 한 줄: 팬덤 이름 짓기(DEC-117, DAY 5부터 · 새 저장). 누르면 입력 칸이 열림 — 강제 창이 아님, 안 지어도 하루를 끝낼 수 있음. */
function FandomTodo({ s, run }: { s: GameState; run: Run }) {
  const [open, setOpen] = useState(false);
  const [nm, setNm] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false); // 저장 성공 직후 한 줄(T05) — 줄이 사라져도 이 화면에서는 남김
  const F = TUT.fandom;
  if (!fandomNameDue(s, R)) return saved ? <p class="fandom-done contact-text" role="status">{F.done}</p> : null;
  const submit = () => {
    const c = cleanName(nm, R);
    if (!c.ok) { setErr(c.error); return; }
    run((x) => { const e = act.t4.nameFandom(x, c.name); if (e) setErr(e); else setSaved(true); });
  };
  return (
    <ul class="contacts fandom-todo">
      <li>
        {!open
          ? <button type="button" class="contact" onClick={() => setOpen(true)}><i class="pxi" data-i="tab-link" aria-hidden="true" /><span class="contact-text">{F.row}</span></button>
          : (
            <div class="contact fandom-form">
              <p class="contact-text">{F.prompt}</p>
              <span class="nm-row">
                <input value={nm} maxLength={R.naming.maxLen + 4} placeholder={F.placeholder} aria-label={F.placeholder}
                  onInput={(e) => { setNm((e.target as HTMLInputElement).value); setErr(null); }}
                  onKeyDown={(e) => { if (e.key === 'Enter') submit(); }} />
                <button class="primary" disabled={!nm.trim()} onClick={submit}>{F.confirm}</button>
                <button class="link" onClick={() => setOpen(false)}>{F.later}</button>
              </span>
              {err && <p class="err small" role="alert">{err}</p>}
            </div>
          )}
      </li>
    </ul>
  );
}

function FixedMorning({ s }: { s: GameState }) {
  const m = fixedMorning(s, R);
  if (!m || (!m.lines.length && !m.hint)) return null;
  return (
    <div class="t4-note" aria-label="첫 이틀 안내">
      {m.lines.map((l, i) => <p key={i} class={`t4-line t4-${l.who}`}>{l.role && <b>{l.role}</b>}{l.text}</p>)}
      {m.hint && <p class="t4-hint" role="status">{m.hint}</p>}
    </div>
  );
}
/** 밤: 「오늘 기록」 한 줄(실제 결과에 맞는 줄만) + 첫 LINK 안내([열기] [나중에]). 날짜 넘기기를 막지 않음. */
function FixedNight({ s, run, goRoom, mode }: { s: GameState; run: Run; goRoom?: (room: string | null) => void; mode: 'record' | 'link' }) {
  const rec = mode==='record'?fixedRecord(s):null;
  const lk = mode==='link'?linkPrompt(s):null;
  if (!rec && !lk) return null;
  return (
    <div class="t4-night">
      {rec && <div class="t4-rec" aria-label={rec.head}><h3>{rec.head}</h3>{rec.lines.map((l) => <p key={l}>{l}</p>)}</div>}
      {lk && (
        <div class="t4-link" aria-label="LINK">
          <p class="t4-prev"><b>{lk.name}</b>{lk.preview}</p>
          <ol class="choices t4-acts">
            <li><button class="choice k-go" onClick={() => { let room: string | null = null; run((x) => { room = act.t4.openLink(x) as string | null; }); goRoom?.(room); }}><span class="c-body"><span class="c-label">{lk.open}</span></span></button></li>
            <li><button class="choice k-back" onClick={() => run((x) => act.t4.later(x))}><span class="c-body"><span class="c-label">{lk.later}</span></span></button></li>
          </ol>
        </div>
      )}
    </div>
  );
}

/** openApproach = 손패 카드 uid: 그 카드를 빈 칸에 넣고 방식 고르기 화면을 바로 엶(첫 7일 안내 버튼용, 선택). */
export function DayHand({ s, run:dispatch, goChat, goRoom, openApproach, after, todo, home }: { s: GameState; run: Run; goChat: () => void; goRoom?: (room: string | null) => void; openApproach?: string | null; after?: ComponentChildren; todo?: TodoRow[]; home: HomeLinks }) {
  const run:Run=fn=>dispatch(x=>{
    const before=x.phase;
    const result=fn(x);
    if(before!=='running' && x.phase==='running')scheduleFocus(x,R);
    return result;
  });
  const [sheetDay,setSheetDay]=useState<number>();
  const [reviewId,setReviewId]=useState<string>();
  const weekly=!!s.firstWeek08 && (s.day>=7||s.firstWeek08?.free);
  const finishDay=()=>{
    setSheetDay(undefined);
    play('tap');
    gateDay(s,run,x=>{if(x.phase==='night'&&(!weekly||!weekReview(x).approvals.length)){rememberShoot(x);act.endDay(x);
      // 주간 일정을 확정한 평일이면 다음 날부터 이어서 자동 진행(week-auto). 새 주 첫날은 autoReason이 막아 활력을 두 번 쓰지 않는다.
      if((x.phase as string)==='morning'&&!autoReason(x,R)&&!needsChoice(x,R)){tryStartDay(x.day);act.week.run(x,d=>tryStartDay(d))}}});
  };
  // 평일 자동 진행이 연락 · 장면 · 사건으로 잠깐 멈췄다면, 답하고 나서 버튼 없이 남은 평일을 이어 감(2026-12-17 무트).
  // 같은 상태에서 다시 멈추면(진행 0일) 한 번만 시도하고 상태가 바뀔 때까지 기다림.
  const resume = canResume(s);
  const tried = useRef('');
  const resumeKey = [s.day, s.phase, s.minute, s.results.length, s.incidents.length, s.studio?.runLog?.stop].join('|');
  useEffect(() => {
    if (!resume || tried.current === resumeKey) return;
    tried.current = resumeKey;
    runWeek(run);
  }, [resume, resumeKey]);
  // 오늘 처음 열면 손패를 받음(옛 저장 · 안내 건너뛰기 직후)
  const need = handActive(s, R) && (s.phase === 'morning' || s.phase === 'queue') && s.hand?.day !== s.day;
  useEffect(() => { if (need) run((x) => act.hand.ensure(x)); }, [need, s.day]);
  // 방식 · 멤버 고르는 중인 칸 · 카드 목록을 연 칸 · 멤버 상세(화면 상태만 — 엔진 결과와 상관없이)
  const [sub0, setSub] = useState<{ slot: SlotId; step: 'approach' | 'member' } | null>(null);
  const [target, setTarget] = useState<SlotId | null>(null);
  // 직접 일정 잡기: 목록을 연 칸 · 대상을 고르는 중인 프로그램(화면 상태만)
  const [prog, setProg] = useState<{ slot: SlotId; id: string | null; picked: string[] } | null>(null);
  const [peek, setPeek] = useState<string | null>(null);
  const [pickUid, setPickUid] = useState<string | null>(null);
  const [catF, setCatF] = useState('all');
  useEffect(() => { setSub(null); setTarget(null); setPeek(null); setProg(null); setPickUid(null); setCatF('all'); }, [s.day]);
  const h = s.hand;
  const planning = s.phase === 'morning' || s.phase === 'queue';
  const apprOpen = featureOpen(s, 'approach', R);
  const openCount = s.incidents.filter((i) => i.status === 'open' && !i.blocking).length + chatWaiting(s); // 사건 연락 + 답 기다리는 톡(LINK)
  const tips = tipsLeft(s, R);

  useEffect(() => {
    if (!openApproach || !planning || !h) return;
    const c = h.cards.find((x) => x.uid === openApproach);
    const slot = SLOTS.find((x) => !h.slots[x]);
    if (!c || !slot) return;
    run((x) => act.hand.place(x, slot, c.uid));
    if (apprOpen) setSub({ slot, step: 'approach' });
  }, [openApproach]);

  // 글: 브리핑은 접어 둠(「오늘 아침 소식」)
  const lines = s.briefing.length ? s.briefing : ['조용한 아침이다.'];

  // 하위 화면 하나(방식 · 멤버 · 직접 일정 잡기)는 선택지 목록, 카드 목록은 ② 카드 화면, 그 밖은 ① 홈
  let prompt = '';
  let shared: Choice | undefined;
  let list: Choice[] = [];
  let subBack: (() => void) | null = null;
  let plans: SlotPlan[] = [];
  let cur: SlotId | null = null;
  let pickRows: CardRow[] = [];
  let extras: Choice[] = [];
  const links: { key: string; label: string; on: () => void }[] = []; // 선택지 줄을 줄이려고 글 옆 작은 링크로
  const locked = (x: SlotId) => h?.slots[x]?.type === 'fixed';
  if (planning && h) {
    plans = slotPlans(s, R);
    const am = h.slots.am;
    const p0 = sub0 ? h.slots[sub0.slot] : null;
    const sub = sub0 && p0 && (((p0.type === 'card' || p0.type === 'program') && sub0.step === 'approach' && apprOpen) || p0.type === 'rest' || p0.type === 'fixed') ? sub0 : null;
    const tgt = target && !locked(target) ? target : null;
    const pg = prog && !locked(prog.slot) ? prog : null;
    if (pg) {
      const progs = programsFor(s, R, pg.slot);
      const def = pg.id ? progs.find((x) => x.id === pg.id) : undefined;
      const place = (d: ProgramView, members: string[]) => {
        play('select');
        run((x) => act.hand.program(x, pg.slot, d.id, members));
        setProg(null);
        setTarget(null);
        if (d.task === 'rest_dorm') setSub({ slot: pg.slot, step: 'approach' });
        else if (apprOpen && d.task !== 'practice_group' && (taskDef(d.task)?.approaches.length ?? 0) > 1) setSub({ slot: pg.slot, step: 'approach' });
      };
      if (def && def.arity > 0) {
        prompt = pg.picked.length ? HAND_DATA.ui.pickTwo : HAND_DATA.ui.pickOne;
        list = s.members.filter((m) => !pg.picked.includes(m.id)).map((m) => {
          const busy = leaveConflict(s, R, pg.slot, def.task, [m.id]); // DEC-129 휴가 멤버는 그날 다른 칸에 못 들어감
          return {
          key: m.id, label: m.name, disabled: busy, sub: busy ? SUPPORT_TEXT.ui.onLeave : undefined,
          on: () => {
            const picked = [...pg.picked, m.id];
            if (picked.length >= def.arity) place(def, picked); else setProg({ ...pg, picked });
          },
        }; });
        subBack = () => setProg({ slot: pg.slot, id: null, picked: [] });
      } else {
        prompt = HAND_DATA.ui.programAsk;
        list = progs.map((d) => {
          const o = d.arity === 0 ? { task: d.task, approach: defaultApproach(s, d.task, d.approach, R) ?? d.approach, members: [] as string[] } : null;
          return {
            key: d.id, kind: 'program', cat: CAT_NAME[d.cat], label: d.name, sub: d.why === 'member' ? HAND_DATA.ui.noMember : d.why === 'money' ? SUPPORT_TEXT.ui.noMoney : d.why === 'limit' ? SUPPORT_TEXT.ui.lessonLimit : HAND_DATA.programNote[d.id] ?? SUPPORT_TEXT.programNote[d.id], disabled: !d.ok,
            fx: o ? taskHint(s, d.task, o.approach, [], R) : undefined,
            prev: o ? previewOrder(s, o, R, pg.slot) : null, meta: d.cost > 0 ? money(d.cost) : o && !taskDef(d.task)?.nocheck ? gutText(previewOrder(s, o, R, pg.slot)?.chance ?? 0) : undefined,
            on: () => (d.arity === 0 ? place(d, []) : setProg({ slot: pg.slot, id: d.id, picked: [] })),
          };
        });
        subBack = () => setProg(null);
      }
      list.push({ key: 'back', kind: 'back', label: '돌아가기', on: subBack });
    } else if (sub) {
      const p = h.slots[sub.slot];
      if ((p?.type === 'card' || p?.type === 'program') && sub.step === 'approach') {
        const c = p.type === 'card' ? cardOf(s, p.card)! : { task: p.task, approach: null as string | null, members: p.members };
        const t = taskDef(c.task)!;
        prompt = `「${t.name}」, 어떻게 할까.`;
        list = t.approaches.map((a) => {
          const open = approachOpen(s, a, R);
          const pv = previewOrder(s, { task: t.id, approach: a.id, members: c.members }, R, sub.slot);
          const pct = pv?.chance ?? 0;
          return {
            key: a.id, label: a.label + (a.id === c.approach ? ' · 추천' : ''), disabled: !open, kind: undefined,
            fx: taskHint(s, t.id, a.id, c.members, R),
            meta: open ? (taskCost(t.id, R) > 0 ? money(taskCost(t.id, R)) : t.nocheck ? undefined : gutText(pct)) : approachLock(s, a, R), prev: pv, note: approachNote(t.id, a.id),
            on: () => { run((x) => act.hand.approach(x, sub.slot, a.id)); setSub(null); },
          };
        });
        const first = list[0];
        if (c.task === 'train_team4' && list.length > 1 && first?.prev) {
          const visible = JSON.stringify(previewItems(first.prev));
          if (visible !== '[]' && list.every(x => !x.disabled && x.prev && x.fx === first.fx && JSON.stringify(previewItems(x.prev)) === visible)) {
            shared = first;
            list = list.map(x => ({ ...x, prev: null, fx: undefined }));
          }
        }
      } else if (p?.type === 'fixed') {
        const t = taskDef(p.task)!;
        prompt = `「${p.label}」, 어떻게 할까.`;
        list = t.approaches.map((a) => {
          const open = approachOpen(s, a, R);
          return {
            key: a.id, label: a.label + (a.id === p.approach ? ' · 지금' : ''), disabled: !open,
            fx: taskHint(s, t.id, a.id, p.members ?? [], R),
            meta: open ? undefined : approachLock(s, a, R), prev: previewOrder(s, { task: t.id, approach: a.id, members: p.members }, R, sub.slot),
            on: () => { run((x) => act.hand.approach(x, sub.slot, a.id)); setSub(null); },
          };
        });
      } else if (p?.type === 'rest' && sub.step === 'approach') {
        prompt = '어떻게 쉬게 할까.';
        list = HAND_DATA.rest.map((r) => ({
          key: r.id, label: r.label, sub: r.note, meta: r.who,
          prev: previewOrder(s, { task: r.task, approach: r.id, members: r.id === 'one' && s.members[0] ? [s.members[0].id] : [] }, R, sub.slot),
          disabled: r.id === 'one' && s.members.length === 0,
          on: () => { run((x) => act.hand.approach(x, sub.slot, r.id)); setSub(r.id === 'one' ? { slot: sub.slot, step: 'member' } : null); },
        }));
      } else if (p?.type === 'rest' && sub.step === 'member') {
        prompt = '누구를 빼 줄까.';
        list = s.members.map((m) => ({ key: m.id, label: m.name, on: () => { run((x) => act.hand.approach(x, sub.slot, 'one', m.id)); setSub(null); } }));
      }
      subBack = () => setSub(null);
      list.push(p?.type === 'fixed'
        ? { key: 'back', kind: 'back', label: '돌아가기', on: () => setSub(null) }
        : { key: 'back', kind: 'back', label: '다시 고르기', on: () => { run((x) => act.hand.clear(x, sub.slot)); setSub(null); } });
    } else if (tgt) {
      cur = tgt;
      const filled = !!h.slots[cur];
      const used = new Set(SLOTS.map((x) => h.slots[x]).flatMap((p) => (p?.type === 'card' ? [p.card] : [])));
      pickRows = h.cards.filter((c) => !used.has(c.uid)).map((c) => {
        const ap = defaultApproach(s, c.task, c.approach, R); // 방식 해금 전에도 기본 방식으로 미리 보기
        const pv = ap ? previewOrder(s, { task: c.task, approach: ap, members: c.members }, R, tgt) : null;
        const ids = whoIds(s, c.task, c.members);
        return {
          uid: c.uid, kind: c.kind, task: c.task, approach: ap, members: c.members, pv,
          cat: CAT_NAME[catOf(c.task)], catId: catOf(c.task), origin: HAND_DATA.origin[originOf(c)], left: cardLeft(s, c), title: taskDef(c.task) ? cardTitle(c) : c.task,
          ids, who: whoText(s, ids), chance: pv?.chance ?? null, line: valueLine(pv, R, H.line), chips: chipFx(pv), reason: c.reason, fx: taskHint(s, c.task, c.approach, c.members, R), note: null,
        };
      });
      extras.push({ key: 'program', kind: 'program', label: HAND_DATA.ui.programRow, sub: HAND_DATA.ui.programRowNote, on: () => { setSub(null); setProg({ slot: tgt, id: null, picked: [] }); } });
      for (const x of SLOTS) if (locked(x)) extras.unshift({ key: `lock-${x}`, kind: 'locked', label: `${SLOT_NAME[x]} ${h.slots[x]?.type === 'fixed' ? (h.slots[x] as { label: string }).label : ''}`, sub: (h.slots[x] as { drill?: true }).drill ? MORNING_TEXT.drill.lock : '회사가 잡은 일정. 빠질 수 없다.', disabled: true, on: () => undefined });
      const rl = rerollsLeft(s, R);
      if (featureOpen(s, 'reroll', R) && h.cards.some((c) => c.kind !== 'urgent')) {
        extras.push({ key: 'reroll', kind: 'back', label: `다시 뽑기 (오늘 ${rl}/${rerollLimit(s, R)})`, sub: '급한 일이 아닌 카드를 버리고 새로 받는다.', disabled: rl <= 0, on: () => run((x) => act.hand.reroll(x)) });
      }
      if (filled) extras.push({ key: 'clear', kind: 'back', label: `${SLOT_NAME[tgt]} 비우기`, on: () => { run((x) => act.hand.clear(x, tgt)); setTarget(null); } });
    } else {
      // ① 홈 아래 작은 링크: 방식 바꾸기 · 안내 건너뛰기
      for (const slot of SLOTS) {
        const p = h.slots[slot];
        const multi = p?.type === 'fixed' && (taskDef(p.task)?.approaches.length ?? 0) > 1;
        if (multi || (apprOpen && p && p.type !== 'practice' && p.type !== 'fixed')) links.push({ key: `ap-${slot}`, label: `${SLOT_NAME[slot]} 방식 바꾸기`, on: () => setSub({ slot, step: 'approach' }) });
      }
      void am;
    }
    if (tips) links.push({ key: 'tips', label: '안내 건너뛰기(모든 기능 열기)', on: () => run((x) => act.skipTips(x)) });
  } else if (s.phase === 'night') {
    for (const f of followPending(s)) if (f.what === 'dm') links.push({ key: `fu-${f.id}`, label: f.label, on: goChat }); // 미처리 후속 톡(P0-3) — 강제 아님
  }
  const onSlot = (p: SlotPlan) => {
    setPeek(null);
    if (p.locked) { if ((taskDef(p.order?.task ?? '')?.approaches.length ?? 0) > 1) setSub({ slot: p.slot, step: 'approach' }); return; }
    setSub(null);
    setPickUid(null);
    setCatF('all');
    setTarget(p.slot);
  };
  const placeSel = (slot: SlotId, uid: string) => { play('select'); run((x) => act.hand.place(x, slot, uid)); setTarget(null); setPickUid(null); if (apprOpen) setSub({ slot, step: 'approach' }); };

  const guide = planning ? guideToday(s) : [];
  const handPlan = !!(planning && h);
  const homeView = handPlan && !list.length && !cur;
  const cardView = handPlan && !!cur;
  const subView = handPlan && list.length > 0;
  const newsRows = guide.map((g) => <p key={g} class="guide"><span class="guide-tag">새로 열림</span>{g}</p>);

  // ── 화면 ──
  const receipt = pendingWork(s);
  const weekLog = weekCard(s);
  const pausedLog = paused(s);
  const practice = completed(s).filter(c=>c.work?.task.match(/^(train_|practice_)/));
  let body;
  const mid=s.day===1&&s.firstWeek08?.day2;
  if(reviewId){
    body=<WordReview s={s} run={run} uid={reviewId} origin="HOME" back={()=>{setReviewId(undefined);setSheetDay(s.day)}}/>;
  } else if(focusPrompt(s,R)){
    body=<FocusChoice s={s} run={run}/>;
  } else if(s.day===2&&s.firstWeek08?.day3==='retry'){
    const retry=tutScene('d3.reshoot')!;
    body=<div class="wf-night"><div class="ws">
      <div class="ws-head"><small>단체 영상 · 끝 동작이 잘렸어요</small><h2>다시 찍을까요?</h2></div>
      <div class="ws-scene"><b>진태건</b><p>{retry.lines[0]!.text}</p></div>
      <div style={{width:'min(100%, 88dvh, 480px)',margin:'0 auto'}}>
        <Still wide src={lineupArt(s.members.map(m=>m.id),'w1-10')}/>
      </div>
      <div class="ws-actions">{retry.choice!.options.map(o=>
        <button key={o.id} class={o.id==='yes'?'ws-go':''} onClick={()=>run(x=>answerRetake(x,R,o.id))}>{o.label}</button>)}</div>
    </div></div>;
  }else if (mid==='result'||mid==='junhee') {
    body=<div class="wf-night"><div class="ws day2-results">
      <div class="ws-head"><small>11:00　·　오전 일정 완료</small><h2>합동 연습 결과</h2></div>
      <ResultBlocks s={s} rows={practice.map(c=>({id:c.id,title:c.title,slot:null,grade:c.roll?.grade??null,
        top:c.changes.filter(x=>x.label!=='신임'),more:0}))}/>
      <div class="ws-actions"><button class="ws-go" disabled={mid!=='result'} onClick={()=>run(x=>{
        if(x.day===1&&x.firstWeek08?.day2==='result')x.firstWeek08.day2='junhee';
      })}>준희와 이야기하기　›</button></div>
    </div></div>;
  } else if (peek && (handPlan || s.phase === 'night' || s.phase === 'running')) {
    body = <div class="wf-pad"><MemberPeek s={s} id={peek} onBack={() => setPeek(null)} /></div>;
  } else if (subView) {
    body = (
      <div class="wf-sub">
        <PickHead title={prompt} back={H.back} onBack={subBack ?? (() => setSub(null))} />
        <div class="wf-pad"><Choices shared={shared} list={list} /></div>
      </div>
    );
  } else if (cardView && cur) {
    const shownRows = catF === 'all' ? pickRows : pickRows.filter((r) => r.catId === catF);
    const sel = shownRows.find((r) => r.uid === pickUid)?.uid ?? shownRows[0]?.uid ?? null;
    const amO = cur === 'pm' && h?.slots.am ? slotOrder(s, 'am', R) : null; // 오전이 정해졌으면 오후 카드에 조합 배지
    const amRef = amO ? { task: amO.task, approach: amO.approach } : null;
    body = (
      <div class="wf-cards" data-auto-pick={sel && sel !== pickUid ? "yes" : "no"}>
        <PickHead title={fmt(H.pickHead, { 칸: SLOT_NAME[cur] })} back={H.back} onBack={() => setTarget(null)} />
        <div class="wf-pad">
          {pickRows.length > 0 ? <PickCards s={s} rows={pickRows} sel={sel} setSel={setPickUid} filter={catF} setFilter={setCatF} am={amRef} run={run} /> : <p class="scene-hint">{HAND_DATA.ui.emptyHand}</p>}
          <Choices list={extras} keys={false} numbered={false} />
        </div>
        <MainBar label={fmt(H.putIn, { 칸: SLOT_NAME[cur] })} disabled={!sel} onClick={() => sel && placeSel(cur!, sel)} />
      </div>
    );
  } else if (weekLog) {
    // 평일 자동 진행 결과(2026-12-17 ①+③): 평일이 끝나면 주간 결과 카드 한 장. 팝업 · 업무별 결과 · 오늘의 정산 · 하루 마치기를 대신함
    body = <WeekResult s={s} log={weekLog} close={() => run((x) => act.week.seen(x))} />;
  } else if (pausedLog && (s.phase === 'night' || dailyWeek(s) && s.phase === 'morning')) {
    // 진행 중 밤에 멈춤: 하루 결과 · 하루 마치기 대신 멈춘 이유와 답할 일만. 답하면 위 효과가 이어 감
    body = <div class="wf-pad wk-pause"><p class="wk-pause-line"><b>평일 진행 중 · DAY {s.day + 1}</b>{stopText(pausedLog.stop)}</p>
      {s.phase === 'morning' && <WeekendInvite s={s} run={run}/>}
      <TodoRows rows={todo} />
      {links.length > 0 && <p class="scene-links">{links.map((l) => <button key={l.key} class="link" onClick={l.on}>{l.label}</button>)}</p>}
      {after}</div>;
  } else if (s.phase === 'night' && dailyWeek(s)) {
    // DEC-197: 확정한 주는 하루 한 장면. 「○요일로」를 눌러야 날짜가 넘어감
    body = <DayScreen s={s} run={run}/>;
  } else if (homeView && available(s,R) && personalDay(s)) {
    body=<PersonalWeekend s={s} run={run} openRoom={home.goRoom}/>;
  } else if (homeView && available(s,R)) {
    // 홈 A(2026-12-13): 윗줄 · 대표 사건 · 도착한 소식 · 오늘의 일정 · 일정 시작. 옛 브리핑 카드 · 연락 줄 · 주간표 본문은 홈에서 빠지고(주간 일정 화면 · 소식 · 재화 시트로 옮김).
    body = <StudioHome s={s} run={run} c={{
      top:weekly?<WeekStrip s={s} open={()=>setSheetDay(s.day)}/>:null,
      todo: todo ?? [], goNote: home.goNote, goRoom: home.goRoom, mailItem: home.mailItem, onPick: setPeek,
      bottom: <><FandomTodo s={s} run={run} />{after}</>, briefing: s.briefing, guide,
    }} />;
  } else if (homeView) {
    // 홈 A(옛 손패 판): 같은 홈 모양. 칸을 누르면 카드 고르기, 아래 버튼은 하루 시작.
    const slots = slotsFromPlans(s, R, plans, (p) => { const fx = h?.slots[p.slot]; return fx?.type === 'fixed' ? fx.label : taskDef(p.order!.task)?.name ?? p.order!.task; }, (p) => whoIds(s, p.order!.task, p.order!.members));
    const booked = SLOTS.flatMap((x) => { const p = h?.slots[x]; return p?.type === 'card' ? [p.card] : []; });
    body = <HandHome s={s} run={run} slots={slots} booked={booked} onSlot={(x) => { const p = plans.find((y) => y.slot === x.slot); if (p) onSlot(p); }} onStart={() => { play('tap'); run((x) => act.hand.start(x)); }} c={{
      todo: todo ?? [], goNote: home.goNote, goRoom: home.goRoom, mailItem: home.mailItem, onPick: setPeek,
      top: <>{todayRisks(s, R).length > 0 && <ul class="risks">{todayRisks(s, R).map((r) => <li key={r.kind} class={`risk r-${r.kind}`}><i aria-hidden="true" />{r.text}</li>)}</ul>}</>,
      bottom: <>
        <FixedMorning s={s} />
        <FandomTodo s={s} run={run} />
        {links.length > 0 && <p class="scene-links">{links.map((l) => <button key={l.key} class="link" onClick={l.on}>{l.label}</button>)}</p>}
        {planning && h && !h.cards.length && <p class="scene-hint">{HAND_DATA.ui.emptyHand}</p>}
        {after}
      </>, briefing: lines, guide,
    }} />;
  } else if (receipt && (s.phase === 'night' || (s.phase === 'running' && !pendingCheckIn(s)))) {
    body = <WorkResult key={receipt.id} s={s} c={receipt} run={run} member={home.goMember}/>;
  } else if (s.phase === 'running' && s.running) {
    body = s.studio?.started===s.day ? <RunA2 s={s} run={run} onPick={setPeek}/> : <div class="wf-run"><RunStage s={s} onPick={setPeek} run={run} /><div class="wf-pad wf-after">{after}</div></div>;
  } else if (s.phase === 'night') {
    body = (
      <div class="wf-night">
        <NightSummary run={run} key={s.day} s={s} member={home.goMember} pending={openCount}
          room={id=>goRoom ? goRoom(id) : goChat()}
          tutorialLink={linkPrompt(s)?<FixedNight s={s} run={run} goRoom={goRoom} mode="link"/>:null}
          finish={finishDay}
          records={completed(s).map(c=>kindOf(c)
            ? <WorkResult key={c.id} s={s} c={c} run={run} member={home.goMember} history/>
            : <ResultBlocks key={c.id} s={s} rows={[{id:c.id,title:c.title,slot:null,grade:c.roll?.grade??null,top:c.changes.filter(x=>x.label!=='신임'),more:0}]}/>)}>
        {s.studio?.started===s.day && <StudioLog s={s}/>}
        <NightStage s={s} />
        <div class="wf-pad wf-after">
          <TodoRows rows={todo} />
          <FixedNight s={s} run={run} goRoom={goRoom} mode="record" />
          {links.length > 0 && <p class="scene-links">{links.map((l) => <button key={l.key} class="link" onClick={l.on}>{l.label}</button>)}</p>}
          {after}
        </div>
        </NightSummary>
      </div>
    );
  } else {
    body = <div class="wf-pad scene-text">{planning ? lines.map((l, i) => <p key={i}>{l}</p>) : null}</div>;
  }
  return (
    <div class={`scene wf2 ${homeView ? 'is-home' : ''}`}>
      {guide.length > 0 && !homeView && !weekLog && <div class="wf-pad">{newsRows}</div>}
      {planning && !peek && !weekLog && <div class="wf-pad"><ActivityHead s={s} /></div>}
      {weekly&&s.phase==="running"&&!peek&&!receipt&&!weekLog&&s.studio?.started!==s.day&&<CurrentWork s={s}/>}
      {weekly && sheetDay===s.day && <WeekSheet s={s} close={()=>setSheetDay(undefined)}
        review={id=>{setSheetDay(undefined);setReviewId(id)}}/>}
      {body}
    </div>
  );
}

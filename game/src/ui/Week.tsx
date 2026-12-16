import {StudioEvent} from './WorkSummary';
import {DuoResult} from './Duo';
import {WeeklyRecord} from './WeeklyRecord';
import { tryStartDay } from './vigor-store';
import { GroupLevel } from './GroupLevel';
import { WeeklyTakes } from './MemberTakes';
import { PersonalSchedule } from './PersonalSchedule';
import { assignmentAt } from '../core/personal-settlement';
import { rewardHint } from '../core/points';
// 공백기 한 주 화면(DEC-059, con-05-offseason-rules §9): 그룹 루틴 → 매니저 칸 → 실행 → (중요 사건) → 주말 묶음.
// 엔진 상태를 읽어 그리기만 한다. 관계 숫자 · 기질 · 화법 · 포텐은 쓰지 않음.
import { optionHint } from '../core/hint';
import { Fx } from './Fx';
import { useState } from 'preact/hooks';
import { calOf, careerCalendar, dayLabel, weekday } from '../core/calendar';
import { chance } from '../core/judge';
import { SKILL_LABEL } from '../core/labels';
import { SKILL_NAME } from '../core/manager';
import { SKILL_GROUPS, type ActionBranch, type GameState, type ResultCard, type RoutinePreset, type WeekState } from '../core/model';
import {
  ACTIONS, BRANCH_LABEL, PRESET_LABEL, actionChance, actionDef, actionLock, offIncidentDef, offOptionOpen, planIssues,
  routineKind, slotsUsed, targetCount, type ActionDef,
} from '../core/week';
import { act, F, R } from '../game';
import { ComebackPlan } from './Activity';
import { Num } from './num';
import { ResultBody } from './ResultCard';
import { gutText } from './HomeBits';

type Run = (f: (s: GameState) => unknown) => void;
const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
const dateName = (s: GameState, d: number) => `${dayLabel(d)} (${DAYS[weekday(d, calOf(s,F))]})`;
const nameOf = (s: GameState, id: string) => s.members.find((m) => m.id === id)?.name ?? id;

const ADD_ERR: Record<string, string> = {
  '칸 부족': '이번 주 칸이 모자라요. 하나를 빼세요.',
  '이미 넣음': '같은 일을 같은 사람과 이번 주에 이미 넣었어요.',
  대상: '대상을 골라 주세요.',
  잠김: '아직 할 수 없는 일이에요.',
};

export function Week({ s, run }: { s: GameState; run: Run }) {
  const w = s.week!;
  const first = w.days[0]!, last = w.days[w.days.length - 1]!;
  const dayName = (d: number) => dateName(s,d);
  return (
    <section class="today week pane pane-today">
      <small class="muted">{careerCalendar({...s,day:first},R).label}</small>
      <h2>공백기 한 주 <span class="muted small">{dayName(first)} ~ {dayName(last)} · {w.days.length}일{w.days.length < 7 ? ' (부분 주)' : ''}</span></h2>
      <GroupLevel s={s}/>
      <WeeklyRecord s={s}/>
      <PersonalSchedule s={s} days={w.days}/>
      {w.phase === 'plan' && w.days.some(d=>assignmentAt(s,d)) && <p class="hint">개인 일정이 있는 멤버는 그날 팀 루틴을 쉬어요. 그 멤버와 잡은 업무는 가능한 다음 날로 옮겨요.</p>}
      {w.phase === 'plan' && <Plan s={s} w={w} run={run} />}
      {w.phase === 'paused' && <Paused s={s} w={w} run={run} />}
      {w.phase === 'summary' && <WeeklyTakes s={s} from={w.start}/>}
      {w.phase === 'summary' && <Summary s={s} w={w} run={run} />}
      {w.phase !== 'plan' && <WeekCards s={s} w={w} />}
    </section>
  );
}

// ── 계획 ───────────────────────────────────────────
function Plan({ s, w, run }: { s: GameState; w: WeekState; run: Run }) {
  const issues = planIssues(s, R);
  const duty = issues.some((i) => i.kind === 'duty');
  const blocked = issues.some((i) => i.kind === 'days');
  return (
    <>
      <div class="brief">
        <b>{w.days.length < 7 ? "주 시작" : "월요일"} 브리핑</b>
        <ul class="small">
          {s.members.map((m) => <li key={m.id}>{m.name}: 체력 {m.state.stamina < 25 ? '바닥 — 연습 대신 쉬게 됨' : m.state.stamina < 50 ? '조금 지침' : '괜찮음'}</li>)}
          <li>매니저 칸 {w.budget}개 (주 시작 기력 {Math.round(s.manager.energy)}){w.dutyRequired ? ' · 회사 일 1칸은 꼭' : ''}</li>
        </ul>
      </div>
      <ComebackPlan s={s} />

      <h3>1. 그룹 루틴 <span class="muted small">칸을 쓰지 않음</span></h3>
      <div class="row">
        {(Object.keys(PRESET_LABEL) as RoutinePreset[]).map((p) => {
          const n = R.offseason.routinePresets[p].practice;
          return <button key={p} class={w.preset === p ? 'on' : ''} onClick={() => run((x) => act.weekPreset(x, p))}>{PRESET_LABEL[p]} {n}/{7 - n}</button>;
        })}
      </div>
      <div class="small">
        {w.days.map((d) => <span key={d} class="chip">{DAYS[weekday(d, calOf(s,F))]} {routineKind(w, d, calOf(s,F), R) === 'P' ? '연습' : '휴식'}</span>)}
      </div>
      <div class="small" style={{ marginTop: '6px' }}>
        연습 비중(10% 단위):
        {SKILL_GROUPS.map((g) => (
          <div key={g.name}>
            <span class="muted">{g.name}</span>{' '}
            {g.skills.map((k) => (
              <span key={k} class="sk">
                {SKILL_LABEL[k]}{' '}
                <button class="ghost" onClick={() => run((x) => act.weekMix(x, k, -1))}>−</button>
                {' '}{w.mix[k]}%{' '}
                <button class="ghost" onClick={() => run((x) => act.weekMix(x, k, 1))}>+</button>
              </span>
            ))}
          </div>
        ))}
      </div>

      <h3>2. 매니저 칸 <span class="muted small">{slotsUsed(w)}/{w.budget}칸</span></h3>
      <Slots s={s} w={w} run={run} />
      <Actions s={s} w={w} run={run} />

      {issues.map((i) => <p key={i.kind} class={i.kind === 'energy' ? 'hint' : 'err'}>{i.text}</p>)}
      <div class="row">
        <button class="primary" disabled={blocked || duty} onClick={() => run((x) => act.weekRun(x))}>이 계획으로 한 주 보내기</button>
        {duty && !blocked && <button onClick={() => run((x) => act.weekRun(x, true))}>회사 일 없이 그대로 보내기</button>}
      </div>
    </>
  );
}

function Slots({ s, w, run }: { s: GameState; w: WeekState; run: Run }) {
  if (!w.slots.length) return <p class="muted small">아직 넣은 일이 없다. 아래에서 고른다.</p>;
  return (
    <ul class="queue">
      {w.slots.map((sl) => {
        const d = actionDef(sl.action)!;
        return (
          <li key={sl.uid}>
            <span class="chip">{BRANCH_LABEL[d.branch]}</span> <b>{d.name}</b>
            {sl.target.length > 0 && <> — {sl.target.map((id) => nameOf(s, id)).join(' · ')}</>}
            <span class="muted small"> · {sl.days.length ? sl.days.map((x) => DAYS[weekday(x, calOf(s,F))]).join('~') : '놓을 날 없음'} · {d.slots}칸</span>
            {' '}<button class="ghost" onClick={() => run((x) => act.weekRemove(x, sl.uid))}>빼기</button>
          </li>
        );
      })}
    </ul>
  );
}

function Actions({ s, w, run }: { s: GameState; w: WeekState; run: Run }) {
  const [branch, setBranch] = useState<ActionBranch>('personal');
  const [err, setErr] = useState<string | null>(null);
  return (
    <>
      <div class="tabs">
        {(Object.keys(BRANCH_LABEL) as ActionBranch[]).map((b) => (
          <button key={b} class={branch === b ? 'on' : ''} onClick={() => { setBranch(b); setErr(null); }}>{BRANCH_LABEL[b]}</button>
        ))}
      </div>
      <div class="tasks">
        {ACTIONS.filter((a) => a.branch === branch).map((a) => <ActionCard key={a.id} s={s} w={w} a={a} run={run} onErr={setErr} />)}
      </div>
      {err && <p class="err">{ADD_ERR[err] ?? err}</p>}
    </>
  );
}

function ActionCard({ s, w, a, run, onErr }: { s: GameState; w: WeekState; a: ActionDef; run: Run; onErr: (e: string | null) => void }) {
  const lock = actionLock(s, a, R);
  const need = targetCount(a);
  const [pick, setPick] = useState<string[]>([]);
  const pool = s.members.filter((m) => a.target !== 'heart' || m.heartEligible === true);
  const p = actionChance(s, a, pick.length === need ? pick : [], R);
  const toggle = (id: string) => setPick((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id].slice(-need)));
  const full = slotsUsed(w) + a.slots > w.budget;
  return (
    <div class={`task ${lock ? 'lock' : ''}`}>
      <div><b>{a.name}</b> <span class="muted small"><Num value={a.slots} unit="칸" /> · 기력 <Num value={a.energy} />{p !== null ? <> · {SKILL_NAME[a.check!.skill]} 판정 {gutText(p)}</> : ''}</span></div>
      <div class="small muted">{a.desc}</div>
      {lock ? <div class="small lock">{lock}</div> : (
        <div class="row">
          {need > 0 && pool.map((m) => <button key={m.id} class={pick.includes(m.id) ? 'on' : ''} onClick={() => toggle(m.id)}>{m.name}</button>)}
          <button disabled={full || pick.length !== need} onClick={() => run((x) => { const e = act.weekAdd(x, a.id, pick); onErr(e); if (!e) setPick([]); })}>넣기</button>
        </div>
      )}
    </div>
  );
}

// ── 중요 사건(그날만 하루 모드) ─────────────────────
function Paused({ s, w, run }: { s: GameState; w: WeekState; run: Run }) {
  const inc = w.incidents.find((i) => i.uid === w.pending)!;
  const def = offIncidentDef(inc.id)!;
  const msg = s.inbox.find((m) => m.id === `${inc.uid}#msg`);
  return (
    <div class="inc urgent">
      <p class="stop">{dateName(s,inc.day)} — 급한 일이 생겨 이 날은 하루 단위로 펼쳐졌다. 답해야 남은 날이 이어진다.</p>
      <div class="inc-head"><b>{def.title}</b>{inc.members.length > 0 && <span class="muted"> — {inc.members.map((id) => nameOf(s, id)).join(' · ')}</span>}</div>
      <p class="inc-text">{msg?.text}</p>
      {w.slots.some((x) => x.status === 'cancelled') && <p class="small muted">이 날 잡혀 있던 매니저 일정은 취소됐다.</p>}
      <div class="opts">
        {def.options.map((o) => {
          const open = offOptionOpen(s, o, R);
          const p = o.check ? chance(s, { ...o.check, members: inc.members }, R) : null;
          return (
            <button key={o.id} disabled={!open} onClick={() => run((x) => act.weekChoose(x, inc.uid, o.id))}>
              {o.label}{p !== null && <span class="pct"> {SKILL_NAME[o.check!.skill]} 판정 {gutText(p)}</span>}
              <Fx text={optionHint(s, o, inc.members, R)} />{rewardHint(o)&&<small class="st-reward">{rewardHint(o)}</small>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── 주말 묶음(§12) ─────────────────────────────────
function Summary({ s, w, run }: { s: GameState; w: WeekState; run: Run }) {
  return (
    <>
      {[...new Set(s.duo?.filter(e=>w.days.includes(e.day)).map(e=>e.event))].map(event=>
        <DuoResult key={event} s={s} event={event}/>)}
      <StudioEvent s={s} run={run} weekly/>
      {w.summary!.map((sec) => (
        <div key={sec.key} class="card">
          <b>{sec.title}</b>
          <ul class="small">{sec.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
        </div>
      ))}
      <button class="primary" onClick={() => run(x=>{
        if(x.week!==w||w.phase!=='summary'||!tryStartDay(x.day))return;
        act.weekNext(x);
      })}>{s.mode === 'offseason' ? '다음 주로' : '일상으로(하루 단위)'}</button>
    </>
  );
}

function WeekCards({ s, w }: { s: GameState; w: WeekState }) {
  const cards: ResultCard[] = s.results.filter((c) => w.days.includes(c.day)).slice().reverse();
  if (!cards.length) return null;
  return (
    <details>
      <summary class="small">이번 주 결과 카드 {cards.length}장</summary>
      {cards.map((c) => (
        <div key={c.id} class={`rcard g-${c.roll?.grade ?? 'none'}`}>
          <div class="rc-head"><b>{c.title}</b>{c.approach && <span class="chip">{c.approach}</span>}<span class="muted small">{dateName(s,c.day)}</span></div>
          <ResultBody c={c} s={s} />
        </div>
      ))}
    </details>
  );
}

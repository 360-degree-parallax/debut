// 오늘 장면(DEC-080 · DEC-078): 서울 2033식 글 + 선택지. 하루 선택(손패 · 오전/오후 · 고정 2)도 선택지 줄로.
// 엔진은 core/hand.ts. 화면은 상태를 읽고 act.hand만 부른다. 숨김 값은 쓰지 않음(카드 이유 글은 엔진이 숫자 없이 만듦).
import { RunScene, runSceneOf } from './Npc';
import { useEffect, useState } from 'preact/hooks';
import { CAT_NAME, HAND_DATA, SLOT_NAME, SLOTS, cardLeft, cardOf, cardTitle, catOf, defaultApproach, handActive, originOf, previewOrder, programsFor, rerollLimit, rerollsLeft, slotOrder, slotPlans, type ProgramView, type SlotPlan } from '../core/hand';
import { GRADE_NAME, chanceWord } from '../core/judge';
import { SKILL_LABEL, STATE_LABEL } from '../core/labels';
import { SKILL_NAME } from '../core/manager';
import { STATE_KEYS, approachNote, gainDays, memberChips, memberSkills, nightView, rankChanges, runView, todayGoal, todayRisks } from '../core/today';
import type { TaskPreview } from '../core/tasks';
import { needText } from '../core/manager';
import type { GameState, HandCard, SlotId } from '../core/model';
import { featureOpen } from '../core/opening';
import { approachOpen, taskDef } from '../core/tasks';
import { act, guideToday, R } from '../game';
import { arcToday, roomName, waitingCount as chatWaiting } from '../core/chat';
import { followPending } from '../core/followup';
import { ActivityHead, ComebackPlan } from './Activity';
import { slotStageChance } from '../core/activity';
import { taskHint } from '../core/hint';
import { Fx } from './Fx';
import { MemberFace } from './Face';
import { RosterPixel } from './RosterPixel';
import './dayhand.css';

type Run = (f: (s: GameState) => unknown) => void;
/** 선택지 한 줄. 몸통 = 이름표 · 이름 · 이유(sub) · 미리 보기(prev) · 숨은 영향 한 줄(note). 아래에 힌트 줄을 더 붙일 수 있게 몸통 안에 차례로 둠. */
interface Choice { key: string; label: string; cat?: string; origin?: string; deadline?: string; who?: string; sub?: string; fx?: string; meta?: string; tag?: string; prev?: TaskPreview | null; note?: string | null; kind?: HandCard['kind'] | 'fixed' | 'go' | 'back' | 'locked' | 'program'; disabled?: boolean; on: () => void }

const names = (s: GameState, ids: string[]) => ids.map((id) => s.members.find((m) => m.id === id)?.name ?? id).join(' · ');

/** 손패 모드면 장면을 그림. 아니면 null(예전 화면이 그림). */
export function useHandMode(s: GameState): boolean {
  return handActive(s, R);
}

/** 선택지 세로 목록. PC는 1~9 키로 고름. */
function Choices({ list }: { list: Choice[] }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.target as HTMLElement)?.tagName === 'INPUT') return;
      const n = Number(e.key);
      const c = n >= 1 && n <= 9 ? list[n - 1] : undefined;
      if (c && !c.disabled) { e.preventDefault(); c.on(); }
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [list]);
  return (
    <ol class="choices">
      {list.map((c, i) => (
        <li key={c.key}>
          <button class={`choice ${c.kind ? `k-${c.kind}` : ''}`} disabled={c.disabled} onClick={c.on}>
            <span class="c-no" aria-hidden="true">{i + 1}</span>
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

function slotSummary(s: GameState, slot: SlotId): string {
  const o = slotOrder(s, slot, R);
  if (!o) return '연습 맡기기';
  const t = taskDef(o.task)!;
  const a = t.approaches.find((x) => x.id === o.approach);
  const fx = s.hand?.slots[slot];
  if (fx?.type === 'fixed') { // 활동 고정 일정(DEC-085): 시간 · 이름 · 무대 가능성
    const sp = slotStageChance(s, o.task, R);
    return `${fx.time.slice(0, 5)} ${fx.label}${t.approaches.length > 1 ? ` · ${a?.label}` : ''}${sp !== null ? ` ${sp}%` : ''}`;
  }
  const who = o.members.length ? ` — ${names(s, o.members)}` : '';
  if (t.nocheck) return `${t.name}${t.id.startsWith('rest') ? ` · ${a?.label}` : ''}${who}`;
  const p = previewOrder(s, o, R, slot)?.chance ?? 0;
  return `${t.name}${who} · ${a?.label} ${p}%`;
}

// ── 미리 보기 줄(DEC-100 P0-2): 공개 역량 기여 · 기력 · 보이는 효과 폭 · 자라는 축 · 관계 닿음 ──
const FX_NAME: Record<string, string> = { stamina: '체력', mental: '멘탈', motivation: '의욕', energy: '기력', balance: '잔고', trust: '신임', popularity: '인기', fandom: '팬덤', opinion: '여론' };
const WHO_NAME: Record<string, string> = { all: '모두 ', others: '다른 멤버 ', group: '', company: '', member: '', me: '' };
const n1 = (v: number) => (Math.abs(v) >= 10000 ? `${Math.round(v / 10000)}만` : `${Math.round(v * 10) / 10}`);
const sg = (v: number) => (v > 0 ? `+${n1(v)}` : v < 0 ? `−${n1(-v)}` : '0');
function fxText(e: TaskPreview['effects'][number]): string {
  const name = `${WHO_NAME[e.who] ?? ''}${FX_NAME[e.key] ?? e.key}`;
  if (!e.exact) return `${name} ${e.hi <= 0 ? '↓' : e.lo >= 0 ? '↑' : '↕'}`; // 기질이 크기를 바꿈 → 방향만
  return `${name} ${e.lo === e.hi ? sg(e.lo) : `${sg(e.lo)}~${sg(e.hi)}`}`;
}
export function Prev({ p }: { p: TaskPreview }) {
  const items: string[] = [];
  if (p.skill && p.skill.level > 0) items.push(`${SKILL_NAME[p.skill.id] ?? p.skill.id} ${p.skill.level}단계 +${p.skill.bonus}`);
  if (p.energy) items.push(`기력 −${p.energy}`);
  for (const g of p.grows) items.push(`${SKILL_LABEL[g]} ↑`);
  for (const e of p.effects) if (e.key !== 'energy' || e.lo !== -p.energy || e.hi !== -p.energy) items.push(fxText(e));
  if (p.bond) items.push('관계 영향');
  if (p.risk) items.push('덤 위험');
  if (!items.length) return null;
  return <span class="c-prev">{items.map((t) => <i key={t}>{t}</i>)}</span>;
}

/** 위: 목표(평가 이름 · D-day · 공개 본업 평균/기준) + 위험 1~2줄. */
function TodayHead({ s }: { s: GameState }) {
  const g = todayGoal(s, R);
  const risks = todayRisks(s, R);
  return (
    <div class="today-head">
      <p class="goal">
        <b>{g.done ? `${g.name} 끝` : `${g.name} D-${g.left}`}</b>
        {g.avg !== null && g.target !== null && <span class={`goal-avg ${g.avg >= g.target ? 'ok' : ''}`}>본업 평균 <b>{g.avg}</b> / 기준 {g.target}</span>}
      </p>
      {risks.map((r) => <p key={r.kind} class={`risk r-${r.kind}`}><i aria-hidden="true" />{r.text}</p>)}
    </div>
  );
}

const BAND_WORD = { 낮음: '지침', 보통: '보통', 높음: '좋음' } as const;
/** 멤버 얼굴 줄: 누르면 상세(상태 띠 · 실력 · 최근 누적), 돌아가기로 고르던 화면으로. */
function FaceStrip({ s, on, open }: { s: GameState; on: (id: string) => void; open: string | null }) {
  const chips = memberChips(s, R);
  if (!chips.length) return null;
  return (
    <ul class="faces" aria-label="멤버 상태">
      {chips.map((c) => (
        <li key={c.id}>
          <button class={`face ${c.low ? 'low' : ''} ${open === c.id ? 'on' : ''}`} aria-pressed={open === c.id}
            aria-label={`${c.name} — ${STATE_KEYS.map((k) => `${STATE_LABEL[k]} ${BAND_WORD[c.bands[k]]}`).join(', ')}`} onClick={() => on(c.id)}>
            <MemberFace id={c.id} size={28} />
            <span class="face-name">{c.name}</span>
            <span class="face-bands" aria-hidden="true">{STATE_KEYS.map((k) => <i key={k} class={`b-${c.bands[k]}`} title={STATE_LABEL[k]} />)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function MemberPeek({ s, id, onBack }: { s: GameState; id: string; onBack: () => void }) {
  const c = memberChips(s, R).find((x) => x.id === id);
  if (!c) return null;
  return (
    <div class="peek">
      <div class="peek-head">
        <MemberFace id={id} size={48} />
        <div><b>{c.name}</b><span class="peek-state">{STATE_KEYS.map((k) => `${STATE_LABEL[k]} ${BAND_WORD[c.bands[k]]}`).join(' · ')}</span></div>
      </div>
      <ul class="peek-skills">
        {memberSkills(s, id, R).map((k) => (
          <li key={k.skill}><span>{k.label}</span><span class="bar"><span class="track"><span class="fill" style={{ width: `${Math.min(100, k.v)}%` }} /></span><em>{k.v}</em></span>
            <small class={k.gain > 0 ? 'up' : k.gain < 0 ? 'down' : ''}>{k.gain ? `${gainDays(R)}일 ${k.gain > 0 ? '+' : ''}${k.gain}` : ''}</small></li>
        ))}
      </ul>
      <Choices list={[{ key: 'back', kind: 'back', label: '돌아가기', on: onBack }]} />
    </div>
  );
}

const CONFLICT_TEXT = { energy: '기력 모자람', sameMember: '같은 멤버 연달아', shift: '오전 결과로 바뀔 수 있음' } as const;
/** 오전 · 오후 칸: 칸마다 무엇 · 가능성 · 기력 · 충돌. 누르면 그 칸을 고르거나 바꿈(잠긴 칸은 방식만). */
function SlotRows({ s, plans, target, pending, on }: { s: GameState; plans: SlotPlan[]; target: SlotId | null; pending?: SlotId; on: (p: SlotPlan) => void }) {
  return (
    <ol class="slots">
      {plans.map((p) => {
        const t = p.order ? taskDef(p.order.task) : undefined;
        const wholeTeam = p.kind === 'practice' || (p.kind === 'rest' && p.order?.approach !== 'one');
        const members = p.kind !== 'empty' && p.slot !== pending && p.order
          ? s.members.filter((m) => wholeTeam || p.order?.members.includes(m.id))
          : [];
        const label = p.kind === 'empty' ? '비었음' : t?.name;
        return (
          <li key={p.slot}>
            <button class={`slot ${p.kind === 'empty' ? 'empty' : ''} ${target === p.slot ? 'on' : ''} ${p.locked ? 'locked' : ''}`} onClick={() => on(p)} aria-pressed={target === p.slot}>
              <span class="slot-name">{SLOT_NAME[p.slot]}</span>
              <span class="slot-body">
                <span class="slot-what">{label}{p.kind === 'empty' && <em> · 그대로면 연습 맡기기</em>}{p.locked && <em> · 고정</em>}</span>
                {members.length > 0 && <span class="roster-slot-members">
                  {members.map((m) => (
                    <span key={m.id} class="roster-slot-member">
                      <span class="roster-pixel-frame roster-pixel-body">
                        <RosterPixel id={m.id} kind="fullbody" fallback={<span aria-hidden="true">{m.name[0]}</span>} />
                      </span>
                      <span>{m.name}</span>
                    </span>
                  ))}
                </span>}
                {p.kind !== 'empty' && p.preview && (
                  <span class="slot-cost">{p.preview.chance !== null && <b>{p.preview.chance}%</b>}{p.preview.energy ? ` 기력 −${p.preview.energy}` : ''}{` · ${p.preview.minutes / 60}시간`}
                    {p.conflicts.map((c) => <em key={c} class="slot-warn">{CONFLICT_TEXT[c]}</em>)}</span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/** 진행 중(P0-4): 오전 · 오후 줄 · 지금 멤버 얼굴 · 무엇을 하는지 · 관찰 한 줄 · 진행 막대. 엔진 결과는 건드리지 않음. */
function RunPanel({ s }: { s: GameState }) {
  const v = runView(s, R);
  if (!v) return null;
  const chips = memberChips(s, R).filter((c) => v.members.includes(c.id));
  const scene = runSceneOf(v.task, v.area);
  const actors = v.members.length ? v.members : s.members.map((m) => m.id); // 대상 없는 고정 일정(연습 맡기기 · 다 같이 쉬기)은 팀 모두
  return (
    <div class={`run ${v.strong ? 'strong' : 'quick'}`}>
      {scene && actors.length > 0 && <RunScene src={scene} members={actors} />}
      <ol class="timeline">
        {v.timeline.map((t) => (
          <li key={t.slot} class={`tl-${t.state} ${t.grade ? `g-${t.grade}` : ''}`}>
            <span>{SLOT_NAME[t.slot]}</span><b>{t.name}</b>
            <em>{t.state === 'done' ? (t.grade ? GRADE_NAME[t.grade] : '끝') : t.state === 'now' ? '하는 중' : '다음'}</em>
          </li>
        ))}
      </ol>
      <p class="run-what"><b>{v.name}</b>{v.approach && <span> · {v.approach}</span>}{v.area && <span class="run-area">{v.area}</span>}</p>
      {chips.length > 0 && (
        <ul class={`run-faces ${scene ? 'has-scene' : ''}`}>
          {chips.map((c) => (
            <li key={c.id}><span class="roster-pixel-frame run-sprite"><RosterPixel id={c.id} kind="fullbody" fallback={<MemberFace id={c.id} size={v.strong ? 40 : 28} />} /></span><span>{c.name}</span>
              <small>{STATE_KEYS.map((k) => `${STATE_LABEL[k]} ${BAND_WORD[c.bands[k]]}`).join(' · ')}</small></li>
          ))}
        </ul>
      )}
      {v.line && <p class="run-line">{v.line}</p>}
    </div>
  );
}

/** 밤(P0-4): 두 칸 결과 · 중요한 반응/위험/기회 한 줄 · 내일 목표 하나. */
function NightPanel({ s }: { s: GameState }) {
  const v = nightView(s, R);
  return (
    <div class="night">
      {v.rows.length > 0 && (
        <ol class="night-rows">
          {v.rows.map((r) => (
            <li key={r.id} class={r.grade ? `g-${r.grade}` : ''}>
              <span class="nr-slot">{r.slot ? SLOT_NAME[r.slot] : ''}</span>
              <span class="nr-body"><b>{r.title}</b>{r.grade && <em class="grade"> {GRADE_NAME[r.grade]}</em>}
                <span class="nr-ch">{r.top.map((c) => <i key={c.label} class={c.by > 0 ? 'up' : 'down'}>{c.label} {c.unit === '원' ? sg(c.by) + '원' : sg(c.by)}</i>)}{r.more > 0 && <i class="more">외 {r.more}</i>}</span></span>
            </li>
          ))}
        </ol>
      )}
      {v.note && <p class="night-note">{v.note}</p>}
      <p class="night-goal"><span>내일</span>{v.goal.text}</p>
    </div>
  );
}

/** openApproach = 손패 카드 uid: 그 카드를 빈 칸에 넣고 방식 고르기 화면을 바로 엶(첫 7일 안내 버튼용, 선택). */
export function DayHand({ s, run, goChat, openApproach }: { s: GameState; run: Run; goChat: () => void; openApproach?: string | null }) {
  // 오늘 처음 열면 손패를 받음(옛 저장 · 안내 건너뛰기 직후)
  const need = handActive(s, R) && (s.phase === 'morning' || s.phase === 'queue') && s.hand?.day !== s.day;
  useEffect(() => { if (need) run((x) => act.hand.ensure(x)); }, [need, s.day]);
  // 방식 · 멤버 고르기 중인 칸 · 고를 칸 · 멤버 상세(화면 상태만 — 엔진 결과와 상관없음)
  const [sub0, setSub] = useState<{ slot: SlotId; step: 'approach' | 'member' } | null>(null);
  const [target, setTarget] = useState<SlotId | null>(null);
  // 직접 일정 잡기: 목록을 연 칸 · 대상을 고르는 중인 프로그램(화면 상태만)
  const [prog, setProg] = useState<{ slot: SlotId; id: string | null; picked: string[] } | null>(null);
  const [peek, setPeek] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  useEffect(() => { setSub(null); setTarget(null); setPeek(null); setProg(null); }, [s.day]);
  const h = s.hand;
  const planning = s.phase === 'morning' || s.phase === 'queue';
  const apprOpen = featureOpen(s, 'approach', R);
  const openCount = s.incidents.filter((i) => i.status === 'open' && !i.blocking).length + chatWaiting(s); // 사건 연락 + 답 기다리는 톡(LINK)
  const tips = s.opening && !s.opening.skipTips && s.opening.stage !== 'done' && Object.values(R.opening.unlocks).some((d) => d > s.day);

  useEffect(() => {
    if (!openApproach || !planning || !h) return;
    const c = h.cards.find((x) => x.uid === openApproach);
    const slot = SLOTS.find((x) => !h.slots[x]);
    if (!c || !slot) return;
    run((x) => act.hand.place(x, slot, c.uid));
    if (apprOpen) setSub({ slot, step: 'approach' });
  }, [openApproach]);

  // 글: 브리핑 3~4문장, 나머지는 「자세히」
  const lines = s.briefing.length ? s.briefing : ['조용한 아침이다.'];
  const shown = more ? lines : lines.slice(0, 3);
  const text = (
    <div class="scene-text">
      {shown.map((l, i) => <p key={i}>{l}</p>)}
      {lines.length > 3 && <button class="link" onClick={() => setMore(!more)}>{more ? '접기' : `자세히 (${lines.length - 3}줄 더)`}</button>}
    </div>
  );

  let prompt = '';
  let list: Choice[] = [];
  let plans: SlotPlan[] = [];
  const links: { key: string; label: string; on: () => void }[] = []; // 선택지 줄을 줄이려고 글 옆 작은 링크로
  if (planning && h) {
    plans = slotPlans(s, R);
    const am = h.slots.am, pm = h.slots.pm;
    const p0 = sub0 ? h.slots[sub0.slot] : null;
    const sub = sub0 && p0 && (((p0.type === 'card' || p0.type === 'program') && sub0.step === 'approach' && apprOpen) || p0.type === 'rest' || p0.type === 'fixed') ? sub0 : null;
    const locked = (x: SlotId) => h.slots[x]?.type === 'fixed';
    const tgt = target && !locked(target) ? target : null;
    const cur: SlotId | null = sub ? sub.slot : tgt ?? (!am ? 'am' : !pm ? 'pm' : null);
    const pg = prog && !locked(prog.slot) ? prog : null;
    if (pg) {
      const progs = programsFor(s, R);
      const def = pg.id ? progs.find((x) => x.id === pg.id) : undefined;
      const place = (d: ProgramView, members: string[]) => {
        run((x) => act.hand.program(x, pg.slot, d.id, members));
        setProg(null);
        if (d.task === 'rest_dorm') setSub({ slot: pg.slot, step: 'approach' });
        else if (apprOpen && d.task !== 'practice_group' && (taskDef(d.task)?.approaches.length ?? 0) > 1) setSub({ slot: pg.slot, step: 'approach' });
      };
      if (def && def.arity > 0) {
        prompt = pg.picked.length ? HAND_DATA.ui.pickTwo : HAND_DATA.ui.pickOne;
        list = s.members.filter((m) => !pg.picked.includes(m.id)).map((m) => ({
          key: m.id, label: m.name,
          on: () => {
            const picked = [...pg.picked, m.id];
            if (picked.length >= def.arity) place(def, picked); else setProg({ ...pg, picked });
          },
        }));
        list.push({ key: 'back', kind: 'back', label: '돌아가기', on: () => setProg({ slot: pg.slot, id: null, picked: [] }) });
      } else {
        prompt = HAND_DATA.ui.programAsk;
        list = progs.map((d) => {
          const o = d.arity === 0 ? { task: d.task, approach: defaultApproach(s, d.task, d.approach, R) ?? d.approach, members: [] as string[] } : null;
          return {
            key: d.id, kind: 'program', cat: CAT_NAME[d.cat], label: d.name, sub: d.ok ? HAND_DATA.programNote[d.id] : HAND_DATA.ui.noMember, disabled: !d.ok,
            fx: o ? taskHint(s, d.task, o.approach, [], R) : undefined,
            prev: o ? previewOrder(s, o, R, pg.slot) : null, meta: o && !taskDef(d.task)?.nocheck ? `${previewOrder(s, o, R, pg.slot)?.chance ?? 0}%` : undefined,
            on: () => (d.arity === 0 ? place(d, []) : setProg({ slot: pg.slot, id: d.id, picked: [] })),
          };
        });
        list.push({ key: 'back', kind: 'back', label: '돌아가기', on: () => setProg(null) });
      }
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
            key: a.id, label: a.label + (a.id === c.approach ? ' · 카드가 권함' : ''), disabled: !open, kind: undefined,
            fx: taskHint(s, t.id, a.id, c.members, R),
            meta: open ? `${pct}% ${chanceWord(pct)}` : needText(a.need), prev: pv, note: approachNote(t.id, a.id),
            on: () => { run((x) => act.hand.approach(x, sub.slot, a.id)); setSub(null); },
          };
        });
      } else if (p?.type === 'fixed') {
        const t = taskDef(p.task)!;
        prompt = `「${p.label}」, 어떻게 할까.`;
        list = t.approaches.map((a) => {
          const open = approachOpen(s, a, R);
          return {
            key: a.id, label: a.label + (a.id === p.approach ? ' · 지금' : ''), disabled: !open,
            fx: taskHint(s, t.id, a.id, p.members ?? [], R),
            meta: open ? undefined : needText(a.need), prev: previewOrder(s, { task: t.id, approach: a.id, members: p.members }, R, sub.slot),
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
      list.push(p?.type === 'fixed'
        ? { key: 'back', kind: 'back', label: '돌아가기', on: () => setSub(null) }
        : { key: 'back', kind: 'back', label: '다시 고르기', on: () => { run((x) => act.hand.clear(x, sub.slot)); setSub(null); } });
    } else if (cur) {
      const filled = !!h.slots[cur];
      prompt = filled ? `${SLOT_NAME[cur]}을 바꾼다. 무엇으로 할까.`
        : cur === 'am' ? '오전에 무엇을 할까.' : locked('am') || !am ? '오후에 무엇을 할까.' : `오전은 ${slotSummary(s, 'am')}. 오후에는?`;
      const used = new Set(SLOTS.map((x) => h.slots[x]).flatMap((p) => (p?.type === 'card' ? [p.card] : [])));
      const cards = h.cards.filter((c) => !used.has(c.uid));
      const done = () => { setTarget(null); };
      list = cards.map((c) => {
        const t = taskDef(c.task);
        const ap = defaultApproach(s, c.task, c.approach, R); // 방식 해금 전에도 기본 방식으로 미리 보기
        const pv = ap ? previewOrder(s, { task: c.task, approach: ap, members: c.members }, R, cur) : null;
        return {
          key: c.uid, kind: c.kind, cat: CAT_NAME[catOf(c.task)], origin: HAND_DATA.origin[originOf(c)], deadline: cardLeft(s, c), label: t ? cardTitle(c) : c.task,
          who: c.members.length ? names(s, c.members) : undefined, sub: c.reason, fx: taskHint(s, c.task, c.approach, c.members, R), prev: pv, meta: pv?.chance != null ? `${pv.chance}%` : undefined,
          on: () => { run((x) => act.hand.place(x, cur, c.uid)); done(); if (apprOpen) setSub({ slot: cur, step: 'approach' }); },
        };
      });
      list.push({ key: 'program', kind: 'program', label: HAND_DATA.ui.programRow, sub: HAND_DATA.ui.programRowNote, on: () => { setSub(null); setProg({ slot: cur, id: null, picked: [] }); } });
      for (const x of SLOTS) if (locked(x)) list.unshift({ key: `lock-${x}`, kind: 'locked', label: `${SLOT_NAME[x]} ${slotSummary(s, x)}`, sub: '회사가 잡은 일정. 빠질 수 없다.', disabled: true, on: () => undefined });
      const rl = rerollsLeft(s, R);
      if (featureOpen(s, 'reroll', R) && h.cards.some((c) => c.kind !== 'urgent')) {
        list.push({ key: 'reroll', kind: 'back', label: `다시 뽑기 (오늘 ${rl}/${rerollLimit(s, R)})`, sub: '급한 일이 아닌 카드를 버리고 새로 받는다.', disabled: rl <= 0, on: () => run((x) => act.hand.reroll(x)) });
      }
      if (filled) list.push({ key: 'clear', kind: 'back', label: `${SLOT_NAME[cur]} 비우기`, on: () => { run((x) => act.hand.clear(x, cur)); done(); } });
      if (tgt) list.push({ key: 'keep', kind: 'back', label: '그대로 두기', on: done });
      else if (cur === 'pm' && am && !locked('am')) links.push({ key: 'back', label: '오전 다시 고르기', on: () => setTarget('am') });
      else if (cur === 'pm' && (taskDef(slotOrder(s, 'am', R)?.task ?? '')?.approaches.length ?? 0) > 1) links.push({ key: 'ap-am', label: '오전 방식 바꾸기', on: () => setSub({ slot: 'am', step: 'approach' }) });
    } else {
      prompt = `오전은 ${slotSummary(s, 'am')}. 오후는 ${slotSummary(s, 'pm')}.`;
      list = [{ key: 'go', kind: 'go', label: '하루 시작', sub: plans.some((p) => p.conflicts.includes('shift')) ? '오후 가능성은 오전 결과(기력 · 경험 · 사이)에 따라 달라질 수 있다.' : undefined, on: () => run((x) => act.hand.start(x)) }];
      for (const slot of SLOTS) {
        const p = h.slots[slot];
        const multi = p?.type === 'fixed' && (taskDef(p.task)?.approaches.length ?? 0) > 1;
        if (multi || (apprOpen && p && p.type !== 'practice' && p.type !== 'fixed')) list.push({ key: `ap-${slot}`, kind: 'back', label: `${SLOT_NAME[slot]} 방식 바꾸기`, on: () => setSub({ slot, step: 'approach' }) });
        if (!locked(slot)) list.push({ key: slot, kind: 'back', label: `${SLOT_NAME[slot]} 다시 고르기`, on: () => setTarget(slot) });
      }
    }
    if (openCount) links.push({ key: 'chat', label: `답할 연락 ${openCount}건 — 채팅 보기`, on: goChat });
    const arc = arcToday(s);
    if (arc) links.push({ key: 'arc', label: `${roomName(s, arc.room)}에게서 긴 톡이 왔다`, on: goChat });
  } else if (s.phase === 'running' && s.running) {
    const slot = s.running.order.slot;
    const t = taskDef(s.running.order.task);
    prompt = slot ? `${SLOT_NAME[slot]} — ${t?.name ?? ''}${s.running.order.members.length ? `(${names(s, s.running.order.members)})` : ''} 중.` : '일하는 중.';
  } else if (s.phase === 'night') {
    prompt = '하루가 저문다.';
    list = [{ key: 'end', kind: 'go', label: '하루 마치기', sub: openCount ? '답하지 않은 연락은 밤에 멤버가 알아서 정한다.' : undefined, on: () => run((x) => act.endDay(x)) }];
    for (const f of followPending(s)) if (f.what === 'dm') links.push({ key: `fu-${f.id}`, label: f.label, on: goChat }); // 미처리 후속 톡(P0-3) — 강제 아님
  }
  const onSlot = (p: SlotPlan) => {
    setPeek(null);
    if (p.locked) { if ((taskDef(p.order?.task ?? '')?.approaches.length ?? 0) > 1) setSub({ slot: p.slot, step: 'approach' }); return; }
    setSub(null);
    setTarget(target === p.slot ? null : p.slot);
  };

  const r = s.running;
  const pct = r ? Math.min(100, ((s.minute - r.startedAt) / Math.max(1, r.endsAt - r.startedAt)) * 100) : 0;
  const guide = planning ? guideToday(s) : [];
  const handPlan = planning && h;
  return (
    <div class="scene">
      {guide.map((g) => <p key={g} class="guide"><span class="guide-tag">새로 열림</span>{g}</p>)}
      {planning && <ActivityHead s={s} />}
      {handPlan && <TodayHead s={s} />}
      {(handPlan || s.phase === 'night') && <FaceStrip s={s} open={peek} on={(id) => setPeek(peek === id ? null : id)} />}
      {peek && (handPlan || s.phase === 'night') ? <MemberPeek s={s} id={peek} onBack={() => setPeek(null)} /> : (
        <>
          {planning && !sub0 && s.activity?.phase === 'prep' && <ComebackPlan s={s} run={run} withLine={false} />}
          {planning && text}
          {tips && planning && <button class="link" onClick={() => run((x) => act.skipTips(x))}>안내 건너뛰기(모든 기능 열기)</button>}
          {handPlan && <SlotRows s={s} plans={plans} pending={sub0?.slot} target={sub0?.slot ?? (target && !plans.find((p) => p.slot === target)?.locked ? target : null)} on={onSlot} />}
          {s.phase === 'running' && <RunPanel s={s} />}
          {s.phase === 'night' && <NightPanel s={s} />}
          {prompt && <p class="scene-q">{prompt}</p>}
          {links.length > 0 && <p class="scene-links">{links.map((l) => <button key={l.key} class="link" onClick={l.on}>{l.label}</button>)}</p>}
          {r && <div class="scene-progress" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${pct}%` }} /></div>}
          {list.length > 0 && <Choices list={list} />}
          {planning && h && !h.cards.length && !sub0 && <p class="scene-hint">{HAND_DATA.ui.emptyHand}</p>}
        </>
      )}
    </div>
  );
}


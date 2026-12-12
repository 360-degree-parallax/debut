// 오늘 장면(DEC-080 · DEC-078): 서울 2033식 글 + 선택지. 하루 선택(손패 · 오전/오후 · 고정 2)도 선택지 줄로.
// 엔진은 core/hand.ts. 화면은 상태를 읽고 act.hand만 부른다. 숨김 값은 쓰지 않음(카드 이유 글은 엔진이 숫자 없이 만듦).
import { useEffect, useState } from 'preact/hooks';
import { HAND_DATA, KIND_NAME, SLOT_NAME, SLOTS, cardOf, handActive, rerollLimit, rerollsLeft, slotOrder } from '../core/hand';
import { chanceWord } from '../core/judge';
import { needText } from '../core/manager';
import type { GameState, HandCard, SlotId } from '../core/model';
import { featureOpen } from '../core/opening';
import { approachOpen, taskChance, taskDef } from '../core/tasks';
import { OPENING_TEXT } from '../core/opening';
import { act, guideToday, R } from '../game';
import { arcToday, roomName, waitingCount as chatWaiting } from '../core/chat';
import { followPending } from '../core/followup';
import { ActivityHead, ComebackPlan } from './Activity';
import { slotStageChance } from '../core/activity';
import { taskHint } from '../core/hint';
import { Fx } from './Fx';
import './dayhand.css';

type Run = (f: (s: GameState) => unknown) => void;
interface Choice { key: string; label: string; sub?: string; fx?: string; meta?: string; kind?: HandCard['kind'] | 'fixed' | 'go' | 'back' | 'locked'; disabled?: boolean; on: () => void }

const names = (s: GameState, ids: string[]) => ids.map((id) => s.members.find((m) => m.id === id)?.name ?? id).join(' · ');
const left = (s: GameState, c: HandCard) => (c.expires <= s.day ? '오늘까지' : c.expires === s.day + 1 ? '내일까지' : `${c.expires - s.day + 1}일 남음`);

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
              {c.kind && c.kind in KIND_NAME && <span class={`kind k-${c.kind}`}><i aria-hidden="true" />{KIND_NAME[c.kind as HandCard['kind']]}</span>}
              <span class="c-label">{c.label}</span>
              {c.sub && <span class="c-sub">{c.sub}</span>}
              <Fx text={c.fx} />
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
  const p = taskChance(s, o, R);
  return `${t.name}${who} · ${a?.label} ${p}%`;
}

export function DayHand({ s, run, goChat }: { s: GameState; run: Run; goChat: () => void }) {
  // 오늘 처음 열면 손패를 받음(옛 저장 · 안내 건너뛰기 직후)
  const need = handActive(s, R) && (s.phase === 'morning' || s.phase === 'queue') && s.hand?.day !== s.day;
  useEffect(() => { if (need) run((x) => act.hand.ensure(x)); }, [need, s.day]);
  // 방식 · 멤버 고르기 중인 칸(화면 상태만)
  const [sub0, setSub] = useState<{ slot: SlotId; step: 'approach' | 'member' } | null>(null);
  const [more, setMore] = useState(false);
  useEffect(() => { setSub(null); }, [s.day]);
  const h = s.hand;
  const planning = s.phase === 'morning' || s.phase === 'queue';
  const apprOpen = featureOpen(s, 'approach', R);
  const openCount = s.incidents.filter((i) => i.status === 'open' && !i.blocking).length + chatWaiting(s); // 사건 연락 + 답 기다리는 톡(LINK)
  const tips = s.opening && !s.opening.skipTips && s.opening.stage !== 'done' && Object.values(R.opening.unlocks).some((d) => d > s.day);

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
  const links: { key: string; label: string; on: () => void }[] = []; // 선택지 줄을 줄이려고 글 옆 작은 링크로
  if (planning && h) {
    const am = h.slots.am, pm = h.slots.pm;
    const p0 = sub0 ? h.slots[sub0.slot] : null;
    const sub = sub0 && p0 && ((p0.type === 'card' && sub0.step === 'approach' && apprOpen) || p0.type === 'rest' || p0.type === 'fixed') ? sub0 : null;
    const locked = (x: SlotId) => h.slots[x]?.type === 'fixed';
    const cur: SlotId | null = sub ? sub.slot : !am ? 'am' : !pm ? 'pm' : null;
    if (sub) {
      const p = h.slots[sub.slot];
      if (p?.type === 'card' && sub.step === 'approach') {
        const c = cardOf(s, p.card)!;
        const t = taskDef(c.task)!;
        prompt = `「${t.name}」, 어떻게 할까.`;
        list = t.approaches.map((a) => {
          const open = approachOpen(s, a, R);
          const pct = taskChance(s, { task: t.id, approach: a.id, members: c.members }, R);
          return {
            key: a.id, label: a.label + (a.id === c.approach ? ' · 카드가 권함' : ''), disabled: !open, kind: undefined,
            fx: taskHint(s, t.id, a.id, c.members, R),
            meta: open ? `${pct}% ${chanceWord(pct)}` : needText(a.need),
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
            meta: open ? undefined : needText(a.need),
            on: () => { run((x) => act.hand.approach(x, sub.slot, a.id)); setSub(null); },
          };
        });
      } else if (p?.type === 'rest' && sub.step === 'approach') {
        prompt = '어떻게 쉬게 할까.';
        list = HAND_DATA.rest.map((r) => ({
          key: r.id, label: r.label, sub: r.note, meta: r.who,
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
      prompt = cur === 'am' ? '오전에 무엇을 할까.' : locked('am') ? '오후에 무엇을 할까.' : `오전은 ${slotSummary(s, 'am')}. 오후에는?`;
      const used = new Set(SLOTS.map((x) => h.slots[x]).flatMap((p) => (p?.type === 'card' ? [p.card] : [])));
      const cards = h.cards.filter((c) => !used.has(c.uid));
      list = cards.map((c) => {
        const t = taskDef(c.task);
        return {
          key: c.uid, kind: c.kind, label: `${t?.name ?? c.task}${c.members.length ? ` — ${names(s, c.members)}` : ''}`,
          sub: c.reason, fx: taskHint(s, c.task, c.approach, c.members, R), meta: left(s, c),
          on: () => { run((x) => act.hand.place(x, cur, c.uid)); if (apprOpen) setSub({ slot: cur, step: 'approach' }); },
        };
      });
      list.push(
        { key: 'practice', kind: 'fixed', label: '연습 맡기기', sub: '트레이너에게 그룹 루틴을 맡긴다. 고르게 조금씩 · 체력이 든다.', on: () => run((x) => act.hand.fixed(x, cur, { type: 'practice' })) },
        { key: 'rest', kind: 'fixed', label: '쉬게 하기', sub: '숙소에서 · 한 명만 · 다 같이 외출 중에서 고른다.', on: () => { run((x) => act.hand.fixed(x, cur, { type: 'rest', approach: 'dorm', member: null })); setSub({ slot: cur, step: 'approach' }); } },
      );
      for (const x of SLOTS) if (locked(x)) list.unshift({ key: `lock-${x}`, kind: 'locked', label: `${SLOT_NAME[x]} ${slotSummary(s, x)}`, sub: '회사가 잡은 일정. 빠질 수 없다.', disabled: true, on: () => undefined });
      const rl = rerollsLeft(s, R);
      if (featureOpen(s, 'reroll', R) && h.cards.some((c) => c.kind !== 'urgent')) {
        list.push({ key: 'reroll', kind: 'back', label: `다시 뽑기 (오늘 ${rl}/${rerollLimit(s, R)})`, sub: '급한 일이 아닌 카드를 버리고 새로 받는다.', disabled: rl <= 0, on: () => run((x) => act.hand.reroll(x)) });
      }
      if (cur === 'pm' && !locked('am')) links.push({ key: 'back', label: '오전 다시 고르기', on: () => run((x) => act.hand.clear(x, 'am')) });
      else if (cur === 'pm' && (taskDef(slotOrder(s, 'am', R)?.task ?? '')?.approaches.length ?? 0) > 1) links.push({ key: 'ap-am', label: '오전 방식 바꾸기', on: () => setSub({ slot: 'am', step: 'approach' }) });
    } else {
      prompt = `오전은 ${slotSummary(s, 'am')}. 오후는 ${slotSummary(s, 'pm')}.`;
      list = [{ key: 'go', kind: 'go', label: '하루 시작', on: () => run((x) => act.hand.start(x)) }];
      for (const slot of SLOTS) {
        const p = h.slots[slot];
        const multi = p?.type === 'fixed' && (taskDef(p.task)?.approaches.length ?? 0) > 1;
        if (multi || (apprOpen && p && p.type !== 'practice' && p.type !== 'fixed')) list.push({ key: `ap-${slot}`, kind: 'back', label: `${SLOT_NAME[slot]} 방식 바꾸기`, on: () => setSub({ slot, step: 'approach' }) });
        if (!locked(slot)) list.push({ key: slot, kind: 'back', label: `${SLOT_NAME[slot]} 다시 고르기`, on: () => run((x) => act.hand.clear(x, slot)) });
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

  const r = s.running;
  const pct = r ? Math.min(100, ((s.minute - r.startedAt) / Math.max(1, r.endsAt - r.startedAt)) * 100) : 0;
  const guide = planning ? guideToday(s) : [];
  return (
    <div class="scene">
      {guide.map((g) => <p key={g} class="guide"><span class="guide-tag">새로 열림</span>{g}</p>)}
      {planning && <ActivityHead s={s} />}
      {planning && !sub0 && s.activity?.phase === 'prep' && <ComebackPlan s={s} run={run} withLine={false} />}
      {planning && text}
      {tips && planning && <button class="link" onClick={() => run((x) => act.skipTips(x))}>안내 건너뛰기(모든 기능 열기)</button>}
      {prompt && <p class="scene-q">{prompt}</p>}
      {links.length > 0 && <p class="scene-links">{links.map((l) => <button key={l.key} class="link" onClick={l.on}>{l.label}</button>)}</p>}
      {r && <div class="scene-progress" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${pct}%` }} /></div>}
      {list.length > 0 && <Choices list={list} />}
      {planning && h && !h.cards.length && !sub0 && <p class="scene-hint">손패가 비었다. 고정 메뉴로 하루를 채울 수 있다.</p>}
    </div>
  );
}

/** 창업 첫날(DEC-081): 데뷔조 셀렉 직후. 짧은 장면 + 「첫날을 마친다」 하나. */
export function FirstDay({ s, run }: { s: GameState; run: Run }) {
  const T = OPENING_TEXT.select;
  const lines = s.briefing.length ? s.briefing : T.firstDay;
  return (
    <div class="scene">
      <div class="scene-text">{lines.map((l, i) => <p key={i}>{l}</p>)}</div>
      <Choices list={[{ key: 'end', kind: 'go', label: T.endFirstDay, on: () => run((x) => { act.start(x); act.endDay(x); }) }]} />
    </div>
  );
}

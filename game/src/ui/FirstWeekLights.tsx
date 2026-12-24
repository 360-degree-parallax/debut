// 첫 주 배우기 「한 명씩 불이 켜져요」(DEC-214, 확정 그림 MA1 · MA2). 판단은 core/first-week-lights.ts.
import { memberImg } from './member-art';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { claimLights, duoPlanned, LIGHTS, lightsDirty, lightsView, markDayShown, markDuoPut, markLitSeen, syncLights } from '../core/first-week-lights';
import { firstDuoOpen } from '../core/first-duo';
import { FirstDuo } from './FirstDuo';
import { runWeek } from './week-run';
import { R } from '../game';
import { render } from '../text/josa';
import memberColors from '../../data/member-colors.json';
import { bustArt, PRACTICE_BG } from './new-art';
import './first-week-lights.css';

const colors = memberColors.colors as Record<string, string>;
const T = LIGHTS.text;
/** 서 있는 순서 = 요일 순서 */
const ORDER = LIGHTS.days.map((d) => d.member);
const LIT_MS = 1600;
const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const text = (t: string, v: Record<string, string>) => render(t, v) ?? t;

export function FirstWeekLights({ s, run, goWeek, goPulse }: {
  s: GameState;
  run: (f: (x: GameState) => void) => void;
  /** 버튼을 누른 뒤 가는 실제 화면: 주간 일정 · PULSE */
  goWeek: () => void;
  goPulse: () => void;
}) {
  const [duo, setDuo] = useState(false);
  const dirty = lightsDirty(s);
  useEffect(() => { if (dirty) run((x) => { syncLights(x, R); }); });
  const onGo = (go: string) => {
    if (go === 'schedule' && s.day === 0) goWeek();
    else if (go === 'write') goPulse();
    else runWeek(run);
  };
  const v = lightsView(s, R);
  const ref = useRef<HTMLDialogElement>(null);
  const open = !!v;
  useEffect(() => { const d = ref.current; if (open && d && !d.open) { d.showModal?.(); d.focus(); } }, [open, v?.kind, duo]);
  const litNow = v?.kind === 'lit';
  useEffect(() => {
    if (!litNow) return;
    const t = setTimeout(() => run(markLitSeen), still() ? 600 : LIT_MS);
    return () => clearTimeout(t);
  }, [litNow]);
  if (duo && firstDuoOpen(s, R)) {
    return (
      <div class="fw1-duo home-a df-week" data-home="a"><div class="hm-detail" data-home-detail><div class="hm-detail-body">
        <FirstDuo s={s} run={run} close={() => setDuo(false)} done={() => { setDuo(false); run((x) => { markDayShown(x); markDuoPut(x); syncLights(x, R); }); runWeek(run); }} />
      </div></div></div>
    );
  }
  if (!v) return null;
  const nameOf = (id: string) => s.members.find((m) => m.id === id)?.name.slice(1) ?? '';
  const swallow = { onClick: (e: Event) => e.stopPropagation(), onKeyDown: (e: Event) => e.stopPropagation(), onCancel: (e: Event) => e.preventDefault() };

  if (v.kind === 'final') {
    return (
      <dialog ref={ref} class="fw1 fw1-final" tabIndex={-1} aria-label={T.label} {...swallow}>
        <div class="fw1-frame">
          <img class="fw1-photo" src={LIGHTS.photo} alt="" />
          {LIGHTS.photoOrder.map((id) => {
            if (v.lit.includes(id)) return null;
            const [x, y, rx, ry] = LIGHTS.photoSpots[id as keyof typeof LIGHTS.photoSpots] as [number, number, number, number];
            return <i key={id} class="fw1-shade" data-who={id} style={{ left: `${x - rx}%`, top: `${y - ry}%`, width: `${rx * 2}%`, height: `${ry * 2}%` }} aria-hidden="true" />;
          })}
        </div>
        <div class="fw1-title"><p>{T.kicker}</p><h2>{text(T.title, { 그룹: s.group.name })}</h2></div>
        <span class="fw1-fans">{text(T.fans, { n: String(v.fans) })}</span>
        <button class="fw1-go" onClick={() => run((x) => { claimLights(x, R); })}>{T.keep}</button>
      </dialog>
    );
  }

  const cur = v.kind === 'day' ? v.current : undefined;
  const at = cur ? ORDER.indexOf(cur.member) : -1;
  const fresh = v.kind === 'lit' ? v.fresh : [];
  const state = (id: string, i: number) => fresh.includes(id) ? 'fresh' : v.lit.includes(id) ? 'on' : i === at ? 'now' : 'off';
  const F = LIGHTS.friday; // 금요일 아침: 넷이 선 화면 → 오늘 일정 시작, 밤에 단체 사진
  const go = () => {
    const to = cur?.go ?? 'start';
    // 둘이 고르기는 뒤로 가면 이 아침 화면으로 돌아옴: 넣은 뒤에야 본 것으로
    if (cur?.done === 'duo' && !duoPlanned(s, R) && firstDuoOpen(s, R)) { setDuo(true); return; }
    run(markDayShown);
    onGo(to);
  };
  return (
    <dialog ref={ref} class="fw1" tabIndex={-1} data-kind={v.kind} aria-label={T.label} style={{ backgroundImage: `linear-gradient(#0d0819d9,#0d0819e6), url(${PRACTICE_BG})` }} {...swallow}
      onClick={(e: Event) => { e.stopPropagation(); if (v.kind === 'lit') run(markLitSeen); }}>
      {ORDER.map((id, i) => (
        <div key={id} class="fw1-man" data-state={state(id, i)} style={{ '--i': i, '--c': colors[id] }}>
          <i class="fw1-cone" aria-hidden="true" />
          <img {...memberImg(bustArt(id), 'chest')} alt={nameOf(id)} />
        </div>
      ))}
      <div class="fw1-floor" aria-hidden="true" />
      {LIGHTS.days.map((d, i) => (
        <p key={d.id} class="fw1-label" data-state={state(d.member, i)} style={{ '--i': i }}>
          <b>{v.lit.includes(d.member) && <span class="fw1-ck" aria-label="완료">✓</span>}{d.weekday}</b><small>{d.task}</small>
        </p>
      ))}
      {cur && <div class="fw1-say" style={{ '--i': at, '--c': colors[cur.member] }} data-side={at === ORDER.length - 1 ? 'top' : 'right'}><b>{nameOf(cur.member)}</b><p>{cur.line}</p></div>}
      {v.kind === 'day' && <button class="fw1-go" onClick={go}>{!cur || (cur.done === 'duo' && duoPlanned(s, R)) ? LIGHTS.text.start : cur.button}</button>}
      {cur?.done === 'duo' && !duoPlanned(s, R) && firstDuoOpen(s, R) && <button class="fw1-later" onClick={() => { run(markDayShown); onGo('start'); }}>{T.later}</button>}
      {v.kind === 'day' && cur && <span class="fw1-goal">{F.goal}</span>}
      {v.kind === 'lit' && <p class="fw1-news" role="status">{text(T.lit, { 이름: fresh.map(nameOf).join(' · ') })}</p>}
    </dialog>
  );
}

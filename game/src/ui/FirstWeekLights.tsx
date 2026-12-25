// 첫 주 배우기 「한 명씩 불이 켜져요」(DEC-214 → 237): 할 일을 해낸 멤버에게 불이 켜지는 장면. 아침 화면은 없음.
// 판단은 core/first-week-lights.ts. 단체 사진은 금요일 퇴근길 마지막(FridayBye), 놓쳤으면 여기서 늦게 봄.
import { useEffect, useRef } from 'preact/hooks';
import type { GameState } from '../core/model';
import { portraitUrl } from './Face';
import { memberImg } from './member-art';
import { claimLights, LIGHTS, lightsDirty, lightsView, markLitSeen, seedFirstDuo, seedDue, syncLights } from '../core/first-week-lights';
import { R } from '../game';
import { render } from '../text/josa';
import memberColors from '../../data/member-colors.json';
import { bustArt, PRACTICE_BG } from './new-art';
import { FirstWeekPhoto } from './FirstWeekPhoto';
import './first-week-lights.css';

const colors = memberColors.colors as Record<string, string>;
const T = LIGHTS.text;
/** 서 있는 순서 = 요일 순서 */
const ORDER = LIGHTS.days.map((d) => d.member);
const LIT_MS = 1600;
const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const text = (t: string, v: Record<string, string>) => render(t, v) ?? t;

export function FirstWeekLights({ s, run }: { s: GameState; run: (f: (x: GameState) => void) => void }) {
  const dirty = lightsDirty(s), seed = seedDue(s, R);
  useEffect(() => { if (dirty) run((x) => { syncLights(x, R); }); });
  // 첫 월요일: 수요일 칸에 둘이 연습을 추천으로 넣어 둠(주간 목표를 고른 뒤)
  useEffect(() => { if (seed) run((x) => { seedFirstDuo(x, R); }); });
  const v = lightsView(s, R);
  const ref = useRef<HTMLDialogElement>(null);
  const open = !!v;
  useEffect(() => { const d = ref.current; if (open && d && !d.open) { d.showModal?.(); d.focus(); } }, [open, v?.kind]);
  const litNow = v?.kind === 'lit';
  useEffect(() => {
    if (!litNow) return;
    const t = setTimeout(() => run(markLitSeen), still() ? 600 : LIT_MS);
    return () => clearTimeout(t);
  }, [litNow]);
  if (!v) return null;
  const nameOf = (id: string) => s.members.find((m) => m.id === id)?.name.slice(1) ?? '';
  const swallow = { onClick: (e: Event) => e.stopPropagation(), onKeyDown: (e: Event) => e.stopPropagation(), onCancel: (e: Event) => e.preventDefault() };

  if (v.kind === 'final') {
    return (
      <dialog ref={ref} class="fw1 fw1-final" tabIndex={-1} aria-label={T.label} {...swallow}>
        <FirstWeekPhoto s={s} fans={v.fans} />
        <button class="fw1-go" onClick={() => run((x) => { claimLights(x, R); })}>{T.keep}</button>
      </dialog>
    );
  }

  const fresh = v.fresh;
  const state = (id: string) => fresh.includes(id) ? 'fresh' : v.lit.includes(id) ? 'on' : 'off';
  return (
    <dialog ref={ref} class="fw1" tabIndex={-1} data-kind={v.kind} aria-label={T.label} style={{ backgroundImage: `linear-gradient(#0d0819d9,#0d0819e6), url(${PRACTICE_BG})` }} {...swallow}
      onClick={(e: Event) => { e.stopPropagation(); run(markLitSeen); }}>
      {ORDER.map((id, i) => (
        <div key={id} class="fw1-man" data-state={state(id)} style={{ '--i': i, '--c': colors[id] }}>
          <i class="fw1-cone" aria-hidden="true" />
          <img {...memberImg(portraitUrl(bustArt(id)), 'chest')} alt={nameOf(id)} />
        </div>
      ))}
      <div class="fw1-floor" aria-hidden="true" />
      {LIGHTS.days.map((d, i) => (
        <p key={d.id} class="fw1-label" data-state={state(d.member)} style={{ '--i': i }}>
          <b>{v.lit.includes(d.member) && <span class="fw1-ck" aria-label="완료">✓</span>}{d.weekday}</b><small>{d.task}</small>
        </p>
      ))}
      <p class="fw1-news" role="status">{text(T.lit, { 이름: fresh.map(nameOf).join(' · ') })}</p>
    </dialog>
  );
}

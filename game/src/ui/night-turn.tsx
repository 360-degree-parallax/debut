/** 화면 이동 ③ 하루 넘김: 왼쪽에 그날의 멤버, 오른쪽에 주차 · 요일 · 월~금 줄과 밤사이 찬 체력.
 *  오늘 요일 칸 → 네 명의 체력 차례로 막대가 천천히 차고, 두 번 깜빡인 뒤 확정된다(소리: 칸마다 째깍, 다 차면 오름).
 *  상태는 이미 다음 날이다(보이기만). 저절로 닫히지 않고, 화면을 누르면 HOME으로 넘어간다.
 *  평일 밤(화~금 아침)에만. 첫 주 · 금요일 인사 · 주말 · 자기 화면이 있는 아침 · 회차 제목 화면(chapter.ts)이 뜨는 밤에는 끼어들지 않음. */
import { render } from 'preact';
import { calOf, weekday } from '../core/calendar';
import { given } from '../core/fan-watch';
import type { GameState } from '../core/model';
import { STAGE_TEXT } from '../core/stage-day';
import { weekLabel } from '../core/weekly-prologue';
import { F } from '../game';
import look from '../../data/day-title.json';
import { dayStrip, picture } from './chapter';
import { play } from './sfx';

export interface Night { day: number; stamina: Record<string, number> }
export const nightBefore = (s: GameState): Night => ({ day: s.day, stamina: Object.fromEntries(s.members.map((m) => [m.id, m.state.stamina])) });

const FIRST_WEEK = 7;
const IN = 320, OUT = 350;
/** 막대: 요일 칸이 차는 시간 · 체력이 차는 시간 · 사람 사이 간격 · 두 번 깜빡이는 시간(ms) */
const DAY = 600, FILL = 1300, STEP = 180, BLINK = 760;
const EASE = 'cubic-bezier(.45,0,.2,1)';
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** 아침에 자기 화면이 있는 것(이야기 · 무대 · 평가 · 인사): 연달아 두 번 옮기지 않음 */
const OWN = '.vn, .sd, .fb, .eval-cinema, dialog[open]:not(.chapter-turn)';

export interface NightArt { id: string; src: string; x: number; y: number }
/** 그날의 멤버 그림. 요일의 멤버가 팀에 없으면 팀에 있는 다른 멤버, 아무도 없으면 그림 없이 바탕만 */
export function nightArt(s: GameState, day: number): NightArt | undefined {
  const list: readonly NightArt[] = look.night.art, team = list.filter((a) => s.members.some((m) => m.id === a.id));
  const wd = weekday(day, calOf(s, F));
  if (day < FIRST_WEEK || wd < 1 || wd > 4) return;
  return team.find((a) => a === list[wd - 1]) ?? team[(wd - 1) % (team.length || 1)];
}
/** 넘어갈 날의 그림을 미리 받아 둠 */
export function preloadNightArt(s: GameState): void {
  const art = nightArt(s, s.day + 1);
  if (art && typeof Image !== 'undefined') picture(art.src);
}

function Row({ name, a, b }: { name: string; a: number; b: number }) {
  return <li data-from={a} data-to={b}>
    <b>{name}</b><span aria-label={`${a} → ${b}`}>{a} → <em>{b > a ? a : b}</em></span>
    <i aria-hidden="true"><u style={{ width: `${Math.min(a, b)}%` }} />{b > a && <u class="up" style={{ left: `${a}%`, width: `${b - a}%` }} />}</i>
  </li>;
}

/** 막대가 왼쪽부터 차고(숫자도 같이) 두 번 깜빡인 뒤 확정. 화면을 먼저 누르면 멈춤 */
function fill(bar: HTMLElement, delay: number, duration: number, settled: () => void, count?: { el: HTMLElement; a: number; b: number }): Animation[] {
  const grow = bar.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], { delay, duration, easing: EASE, fill: 'backwards' });
  const blink = bar.animate([{ opacity: 1 }, { opacity: 0.25 }, { opacity: 1 }, { opacity: 0.25 }, { opacity: 1 }], { delay: delay + duration, duration: BLINK, easing: 'ease-in-out' });
  if (count) {
    const step = () => {
      const p = grow.effect?.getComputedTiming().progress ?? (grow.playState === 'finished' ? 1 : 0);
      count.el.textContent = String(Math.round(count.a + (count.b - count.a) * p));
      if (grow.playState === 'running') requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  void blink.finished.then(settled, () => {});
  return [grow, blink];
}

/** 해가 다시 뜨며 HOME의 조각이 차례로 켜짐 */
function sunrise(anims: Animation[]) {
  const home = document.querySelector('.sun-home');
  if (!home) return;
  const rise = (q: string, delay: number, from: string, duration = 260) => home.querySelectorAll(q).forEach((el) => {
    const time = { delay, duration, easing: EASE, fill: 'backwards' as const };
    anims.push(el.animate([{ opacity: 0, offset: 0 }], time), el.animate([{ translate: from }, { translate: '0 0' }], { ...time, composite: 'add' }));
  });
  rise('.sun-orb', 0, '-160px 60px', 520);
  rise('.arc-dday, .arc-top, .arc-menu', 60, '0 -8px');
  rise('.sun-bust', 120, '-56px 0');
  rise('.arc-seq, .sun-bubble, .sun-ask', 260, '0 8px');
  rise('.sun-faces, .sun-line', 320, '0 8px');
  rise('.sun-go', 390, '0 8px');
}

export function nightTurn(s: GameState, before: Night): void {
  if (s.day === before.day || reduced() || typeof requestAnimationFrame !== 'function') return;
  const cal = calOf(s, F), wd = weekday(s.day, cal);
  // 회차 제목 화면이 뜨는 밤(주가 바뀌는 밤)은 그 화면이 대신함. 새 화면은 평일 밤에만
  if (document.querySelector('dialog.chapter-turn') || s.day < FIRST_WEEK || wd < 1 || wd > 4) return;
  const rows = s.members.slice(0, 4).map((m) => ({ id: m.id, name: given(s, m.id), a: Math.round(before.stamina[m.id] ?? m.state.stamina), b: Math.round(m.state.stamina) }));
  const week = weekLabel(Math.floor(s.day / 7) + 1), word = `${STAGE_TEXT.ui.weekday[wd]}요일`;
  const days = dayStrip(s.day, cal).slice(0, 5), art = nightArt(s, s.day);
  // 다음 날 화면이 그려진 뒤, 칠하기 전
  requestAnimationFrame(() => {
    if (document.querySelector(OWN) || !document.body.animate || !HTMLDialogElement.prototype.showModal) return;
    const root = document.createElement('dialog');
    root.className = 'night-turn';
    root.setAttribute('aria-label', `${week} ${word}`);
    render(<button type="button" data-sfx="whoosh">
      {art && <img class="nt-art" src={import.meta.env.BASE_URL + art.src} alt="" style={{ objectPosition: `${art.x}% ${art.y}%` }} onLoad={(e) => e.currentTarget.classList.add('on')} />}
      <span class="nt-shade" aria-hidden="true" />
      <span class="nt-side">
        <span class="nt-week">{week}</span>
        <strong>{word}</strong>
        <span class="nt-days">{days.map((c) => <span class={'is-' + c.state}><i>{c.state === 'now' && <u />}</i>{c.label}</span>)}</span>
        <ul>{rows.map((r) => <Row key={r.id} {...r} />)}</ul>
      </span>
      <span class="nt-go">{look.night.go}</span>
    </button>, root);
    document.body.append(root);
    try { root.showModal(); } catch { render(null, root); root.remove(); return; }
    // 바탕은 바로 깔고 안의 그림과 글만 나타나게(다음 날 HOME이 먼저 비치지 않음)
    root.firstElementChild!.animate([{ opacity: 0 }, { opacity: 1 }], { duration: IN, easing: EASE });
    const bars: Animation[] = [];
    const now = root.querySelector<HTMLElement>('.nt-days .is-now u');
    if (now) bars.push(...fill(now, IN, DAY, () => play('tick')));
    const up = [...root.querySelectorAll<HTMLElement>('li .up')];
    up.forEach((el, i) => {
      const li = el.closest('li')!;
      bars.push(...fill(el, IN + DAY + i * STEP, FILL, () => { play(i === up.length - 1 ? 'statUp' : 'tick'); if (i === up.length - 1) root.dataset.set = ''; },
        { el: li.querySelector('em')!, a: Number(li.dataset.from), b: Number(li.dataset.to) }));
    });
    let gone = false;
    const end = () => {
      if (gone) return;
      gone = true;
      bars.forEach((x) => x.cancel());
      const anims: Animation[] = [];
      sunrise(anims);
      const fade = root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: OUT, fill: 'forwards' });
      const drop = () => { root.close(); render(null, root); root.remove(); };
      // 걷히는 동안에도 아래 단추가 바로 눌리게
      root.style.pointerEvents = 'none';
      void fade.finished.then(drop, drop);
    };
    root.querySelector('button')!.onclick = end;
    root.oncancel = (e) => { e.preventDefault(); end(); };
  });
}

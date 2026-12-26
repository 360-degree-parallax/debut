/** DEC-269 화면 이동 ③ 하루 넘김: 해가 지고 → 별 · 요일 → 네 얼굴의 체력이 밤사이 실제로 찬 만큼 차고 → 해가 뜨며 HOME이 차례로 켜짐.
 *  상태는 이미 다음 날이다(보이기만). 한 번 누르면 바로 끝. 회차 제목 암전(chapter-turn)이 뜨는 밤에는 새 화면 없이 그 화면에 얼굴만 붙인다.
 *  새 화면은 평일 밤(화~금 아침)에만. 첫 주 · 금요일 인사 · 주말 · 자기 화면이 있는 아침에는 끼어들지 않음. */
import { render } from 'preact';
import { calOf, weekday } from '../core/calendar';
import type { GameState } from '../core/model';
import { STAGE_TEXT } from '../core/stage-day';
import { F } from '../game';
import { FaceRing, faceColor, ringArc, ringDash, ringKnob } from './FaceRing';
import { PxCells, PxFace } from './pixel';

export interface Night { day: number; stamina: Record<string, number> }
export const nightBefore = (s: GameState): Night => ({ day: s.day, stamina: Object.fromEntries(s.members.map((m) => [m.id, m.state.stamina])) });

const FIRST_WEEK = 7;
const HOLD = 1800, OUT = 350;
const EASE = 'cubic-bezier(.45,0,.2,1)', BACK = 'cubic-bezier(.3,1.5,.5,1)';
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** 아침에 자기 화면이 있는 것(이야기 · 무대 · 평가 · 인사): 연달아 두 번 옮기지 않음 */
const OWN = '.vn, .sd, .fb, .eval-cinema, dialog[open]:not(.chapter-turn)';
const STARS = [[12, 16], [29, 30], [73, 14], [87, 36], [59, 25], [20, 62], [81, 74]];

function Faces({ list }: { list: { id: string; a: number; b: number }[] }) {
  return <ul class="nt-faces" aria-hidden="true">{list.map(({ id, a, b }) => <li key={id} data-from={a} data-to={b}>
    <PxFace id={id} />
    <span class="nt-cells">
      <PxCells v={Math.min(a, b) / 100} n={6} color="#b79cff" />
      {b > a && <span class="nt-fill" style={{ '--a': `${a}%`, '--b': `${b}%` } as never}><PxCells v={b / 100} n={6} color="#b79cff" /></span>}
    </span>
  </li>)}</ul>;
}

/** 하루 제목 화면의 얼굴 원: 밤 전 체력까지 보라, 회복한 몫은 밝게 차오름. 회복이 없으면 지금 값만. 숫자는 넘어간 뒤 체력 */
function Rings({ list, d }: { list: { id: string; a: number; b: number }[]; d: number }) {
  return <ul class="nt-faces nt-rings" aria-hidden="true">{list.map(({ id, a, b }) => {
    const from = Math.min(a, b);
    return <li key={id} class="face-ring" data-from={a} data-to={b} style={{ width: d + 'px' }}>
      <FaceRing id={id} d={d} fill={faceColor(id)}>
        {ringArc(1, '#ffffff40', 2.8)}
        {b > from && ringArc(b / 100, '#d9ccff', 3, 'nt-gain')}
        {from > 0 && ringArc(from / 100, '#8f6bff', 3)}
        <g class="nt-knob">{ringKnob(b)}</g>
      </FaceRing>
      <span>{b}</span>
    </li>;
  })}</ul>;
}

/** 얼굴이 하나씩 올라오고 칸(원)이 참. at = 시작(ms) */
function raise(box: Element, at: number, anims: Animation[]) {
  box.querySelectorAll('li').forEach((li, i) => {
    anims.push(li.animate([{ opacity: 0, translate: '0 36px' }, { opacity: 1, translate: '0 0' }], { delay: at + i * 70, duration: 260, easing: BACK, fill: 'backwards' }));
  });
  box.querySelectorAll<HTMLElement>('.nt-rings li').forEach((li) => {
    const a = Number(li.dataset.from), b = Number(li.dataset.to);
    if (b <= a) return;
    const time = { delay: at + 440, duration: 500, easing: EASE, fill: 'backwards' as const };
    anims.push(li.querySelector('.nt-gain')!.animate([{ strokeDasharray: ringDash(a / 100) }, { strokeDasharray: ringDash(b / 100) }], time));
    anims.push(li.querySelector('.nt-knob')!.animate([{ rotate: `${2.7 * (a - b)}deg` }, { rotate: '0deg' }], time));
  });
  box.querySelectorAll<HTMLElement>('.nt-fill').forEach((el) => {
    const a = parseFloat(el.style.getPropertyValue('--a')), b = parseFloat(el.style.getPropertyValue('--b'));
    anims.push(el.animate([{ clipPath: `inset(0 ${100 - a}% 0 0)` }, { clipPath: `inset(0 ${100 - b}% 0 0)` }], { delay: at + 440, duration: 500, easing: 'steps(6)', fill: 'both' }));
  });
}

/** 해가 다시 뜨며 HOME의 조각이 차례로 켜짐 */
function sunrise(at: number, anims: Animation[]) {
  const home = document.querySelector('.sun-home');
  if (!home) return;
  const rise = (q: string, delay: number, from: string, duration = 260) => home.querySelectorAll(q).forEach((el) => {
    const time = { delay: at + delay, duration, easing: EASE, fill: 'backwards' as const };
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
  const wd = weekday(s.day, calOf(s, F));
  // 회차 제목 암전이 뜨는 밤(주가 바뀌는 밤 포함)은 그 화면에 붙이고, 새 화면은 평일 밤에만
  const titled = !!document.querySelector('dialog.chapter-turn');
  if (s.day < FIRST_WEEK || (!titled && (wd < 1 || wd > 4))) return;
  const list = s.members.slice(0, 4).map((m) => ({ id: m.id, a: Math.round(before.stamina[m.id] ?? m.state.stamina), b: Math.round(m.state.stamina) }));
  const word = `${STAGE_TEXT.ui.weekday[wd]}요일`;
  // 다음 날 화면이 그려진 뒤, 칠하기 전
  requestAnimationFrame(() => {
    const card = document.querySelector('dialog.chapter-turn > button');
    if (card) {
      const box = card.appendChild(document.createElement('div'));
      box.className = 'nt-card';
      // 844×390 시안의 56px(chapter.css의 --u와 같은 배율)
      render(<Rings list={list} d={56 * Math.max(.88, Math.min(innerWidth / 844, innerHeight / 390, 1.62))} />, box);
      raise(box, 120, []);
      return;
    }
    if (document.querySelector(OWN) || !document.body.animate) return;
    const root = document.body.appendChild(document.createElement('div'));
    root.className = 'night-turn';
    const nav = document.querySelector('.wrap.app > nav.mtabs')?.getBoundingClientRect();
    if (nav?.height) root.style.bottom = `${Math.max(0, innerHeight - nav.top)}px`;
    render(<>
      <i class="nt-sun" aria-hidden="true" />
      {STARS.map(([x, y]) => <i class="nt-star" style={{ left: `${x}%`, top: `${y}%` }} aria-hidden="true" />)}
      <p class="nt-day" role="status">{word}</p>
      <Faces list={list} />
    </>, root);
    const anims: Animation[] = [];
    const play = (el: Element, frames: Keyframe[], delay: number, duration: number) => anims.push(el.animate(frames, { delay, duration, easing: EASE, fill: 'backwards' }));
    play(root, [{ opacity: 0, offset: 0 }], 0, 420);
    const w = root.clientWidth, h = root.clientHeight;
    anims.push(root.querySelector('.nt-sun')!.animate(
      [{ translate: `${w * 0.2}px ${h * 0.18}px`, opacity: 1 }, { translate: `${w * 0.62}px ${h * 0.16}px`, opacity: 1, offset: 0.55 }, { translate: `${w * 0.96}px ${h * 0.9}px`, opacity: 0 }],
      { duration: 640, easing: EASE, fill: 'both' },
    ));
    root.querySelectorAll('.nt-star').forEach((el, i) => play(el, [{ opacity: 0, offset: 0 }], 360 + i * 30, 200));
    play(root.querySelector('.nt-day')!, [{ opacity: 0, offset: 0 }], 420, 200);
    raise(root, 560, anims);
    const fade = root.animate([{ opacity: 1 }, { opacity: 0 }], { delay: HOLD, duration: OUT, fill: 'forwards' });
    anims.push(fade);
    sunrise(HOLD, anims);

    let gone = false;
    let dropped = false;
    const drop = () => { if (dropped) return; dropped = true; render(null, root); root.remove(); };
    const end = () => {
      if (gone) return;
      gone = true;
      removeEventListener('click', tap, true);
      removeEventListener('keydown', key, true);
      anims.forEach((a) => a.cancel());
      drop();
    };
    // 덮은 화면을 누른 것은 건너뛰기만. 아래 메뉴를 누른 것은 그대로 눌리고 옮김만 끊음
    const tap = (e: Event) => { if (root.contains(e.target as Node)) e.stopPropagation(); end(); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); e.preventDefault(); } end(); };
    addEventListener('click', tap, true);
    addEventListener('keydown', key, true);
    // 덮개는 흐려진 뒤 먼저 걷고, HOME의 켜짐은 이어서 끝남(시계가 아니라 옮김이 끝난 때에)
    void fade.finished.then(() => { if (!gone) drop(); }, () => {});
    void Promise.allSettled(anims.map((a) => a.finished)).then(end);
  });
}

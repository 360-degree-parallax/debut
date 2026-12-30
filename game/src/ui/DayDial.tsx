// 시계 판(DEC-464, 확정 시안 3안): 오전 · 오후 · 저녁이 한 판에 있고, 판 둘레의 눈금과 「저녁 ›」 글자로 더 돌아간다는 것을 보여 준다.
// 돌리기는 미리 보기일 뿐이다. 시간은 각 화면의 시작 단추로만 간다. 계산은 day-dial-view.ts, 화면마다의 내용은 부르는 쪽이 준다.
import type { ComponentChildren, RefObject } from 'preact';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { DIAL, LEFT, OUT, RIM, RIM_PATH, STEP, VH, VW, arcPath, clamp, nameAt, on, orbAt, pull, say, settle, textAt, ticks, tilt, wedge } from './day-dial-view';
import type { Sky } from './day-arc-view';
import './day-dial.css';

const M = DIAL.move;
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const ease = (x: number) => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
let learned = false; // 한 번 돌려 본 뒤에는 흔들어 알려 주지 않음

/** 판을 돌리는 손잡이. at = 머문 칸, go = 그 칸으로. paint는 돌아가는 동안 프레임마다 불린다. */
export function useDial<T extends HTMLElement>({ now, min = now, max, fixed, paint }: { now: number; min?: number; max: number; /** 저절로만 돌아감(진행 중) */ fixed?: boolean; paint: (u: number) => void }) {
  const el = useRef<T | null>(null), off = useRef<() => void>(undefined), u = useRef(now), frame = useRef(0), [at, setAt] = useState(now);
  const draw = useRef(paint); draw.current = paint;
  const set = (x: number) => { u.current = x; draw.current(x); };
  const go = useCallback((to: number, ms = M.turnMs) => {
    cancelAnimationFrame(frame.current);
    const from = u.current;
    setAt(to);
    if (still() || Math.abs(to - from) < .001) { set(to); return; }
    const t0 = performance.now();
    const step = (t: number) => { const k = clamp((t - t0) / ms); set(from + (to - from) * ease(k)); if (k < 1) frame.current = requestAnimationFrame(step); };
    frame.current = requestAnimationFrame(step);
  }, []);
  useLayoutEffect(() => { draw.current(u.current); });
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const first = useRef(true);
  useEffect(() => { if (first.current) first.current = false; else go(now, 900); }, [now]);
  // 가만히 있으면 판이 조금 움직였다 돌아옴
  useEffect(() => {
    if (fixed || max <= now || at !== now || learned || still()) return;
    let n = 0, id = 0;
    const nudge = () => {
      if (learned || document.hidden) return;
      const t0 = performance.now();
      const step = (t: number) => { const k = clamp((t - t0) / M.nudgeMs); set(now + M.nudge * Math.sin(k * Math.PI)); if (k < 1) frame.current = requestAnimationFrame(step); };
      frame.current = requestAnimationFrame(step);
      if (++n < M.nudgeTimes) id = window.setTimeout(nudge, M.nudgeEveryMs);
    };
    id = window.setTimeout(nudge, M.nudgeAfterMs);
    return () => { clearTimeout(id); cancelAnimationFrame(frame.current); };
  }, [fixed, max, now, at]);
  // 어디를 밀어도 돌아감. 짧게 누른 것은 그대로 단추에 간다
  const ref = useCallback((node: T | null) => {
    off.current?.(); off.current = undefined;
    el.current = node;
    if (!node || fixed || max <= min) return;
    const el0 = node;
    let id = -1, x0 = 0, y0 = 0, from = 0, moved = false;
    const down = (e: PointerEvent) => { if (e.button || (e.target as Element).closest('dialog')) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; moved = false; };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - x0, w = el0.getBoundingClientRect().width;
      if (!moved) {
        if (Math.abs(dx) < w * .014 || Math.abs(dx) < Math.abs(e.clientY - y0)) return;
        moved = learned = true; cancelAnimationFrame(frame.current); from = u.current; x0 = e.clientX; el0.setPointerCapture(id); el0.dataset.turning = '';
        return;
      }
      set(pull(from - dx / (w * M.dragStep), min, max));
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1;
      if (!moved) return;
      delete el0.dataset.turning;
      go(settle(Math.round(from), u.current, min, max), 320);
    };
    // 돌리고 뗀 손은 그 자리의 단추를 누르지 않음
    const click = (e: MouseEvent) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } };
    el0.addEventListener('pointerdown', down); el0.addEventListener('pointermove', move); el0.addEventListener('pointerup', up); el0.addEventListener('pointercancel', up); el0.addEventListener('click', click, true);
    off.current = () => { el0.removeEventListener('pointerdown', down); el0.removeEventListener('pointermove', move); el0.removeEventListener('pointerup', up); el0.removeEventListener('pointercancel', up); el0.removeEventListener('click', click, true); };
  }, [fixed, min, max]);
  return { ref, el, at, go: (n: number) => { learned = true; go(clamp(n, min, max)); } };
}

/** 눈금 띠의 칸 이름. 누르면 그 칸으로. 그 밖의 칸은 글자만 */
export function DialNames({ names, at, min, max, go, refs, span = 1 }: { names: { j: number; label: string }[]; at: number; min: number; max: number; go: (n: number) => void; refs: RefObject<(HTMLElement | null)[]>; /** 한 번에 다 보이는 칸 수 */ span?: number }) {
  return <>{names.map((n, i) => {
    const set = (e: HTMLElement | null) => { refs.current![i] = e; };
    const here = n.j >= at && n.j < at + span, to = n.j < at ? n.j : n.j - span + 1, turn = !here && to >= min && to <= max;
    const body = <span>{turn && to < at && <i>‹</i>}<b>{n.label}</b>{turn && to > at && <i>›</i>}</span>, cls = 'dd-name' + (here ? ' on' : '');
    return turn
      ? <button key={n.j} ref={set} type="button" class={cls} data-dial-to={to} aria-label={say(DIAL.turn, { 이름: n.label })} onClick={() => go(to)}>{body}</button>
      : <p key={n.j} ref={set} class={cls} data-dial-at={here ? n.j : undefined}>{body}</p>;
  })}</>;
}

export interface DialSlot {
  /** 0 오전 · 1 오후 · 2 저녁 · 3 내일 */ j: number; key: string; label: string; sky: Sky; /** css url() */ art: string; night?: boolean;
  time?: string; name: string; sub?: ComponentChildren; /** 칸의 글을 눌렀을 때. 없으면 그 칸으로 돌림 */ onClick?: () => void; attrs?: Record<string, string>; /** 글을 부르는 쪽이 그림(진행 중) */ bare?: boolean;
}
/** 하늘 · 칸 그림 · 눈금 띠 · 해 · 칸 글까지 한 판. 좌표 720×406 */
export function DialStage({ slots, now, min = now, max, fixed, extra = 0, busts, men, piece, children }: {
  slots: DialSlot[]; now: number; min?: number; max: number; fixed?: boolean; /** 진행된 만큼 해가 더 감(0~1칸) */ extra?: number;
  busts?: { js: number[]; node: ComponentChildren }[]; men?: ComponentChildren; /** 일정 전 30분(DEC-274): 해 앞의 길 한 토막 */ piece?: boolean; children?: (at: number, go: (n: number) => void) => ComponentChildren;
}) {
  const names = useRef<(HTMLElement | null)[]>([]), size = useRef({ w: VW, h: VH }), last = useRef(now), far = useRef(-1);
  const first = slots[0]!.j;
  const paint = (u: number) => {
    const el = root.current;
    if (!el) return;
    last.current = u;
    const { w, h } = size.current, px = w / VW, py = h / VH, get = <T extends Element>(c: string) => [...el.querySelectorAll<T & HTMLElement>(c)];
    const sky = get('.dd-sky'), dome = get('.dd-wedge'), pic = get('.dd-pic'), dim = get('.dd-dim'), seq = get('.dd-seq'), seam = get<SVGPathElement>('.dd-seam');
    slots.forEach((s, i) => {
      // 진행 화면은 왼쪽에 글이 있어, 멈춘 자리에서는 지난 칸을 화면 밖까지 밀어 둠
      const d = s.j - u, tuck = (n: number) => fixed ? 9 * clamp(1 - Math.abs(n) * 4) : 0, a = LEFT + STEP * d - tuck(d), end = LEFT + STEP * (d + 1) - tuck(d + 1), hid = d > 1.7 || d < -1.6;
      dome[i]!.style.clipPath = wedge(i ? a : Math.min(a, -40), end);
      dome[i]!.style.visibility = hid ? 'hidden' : '';
      pic[i]!.style.transform = `translate(${((on(LEFT + STEP * d)[0] - 8 - 95 * Math.max(0, d)) * px).toFixed(1)}px,${((30 + Math.abs(d) * 14) * py).toFixed(1)}px)`;
      sky[i]!.style.opacity = i ? String(clamp(d <= 0 ? 1 : 1 - d * 1.15)) : '1';
      dim[i]!.style.opacity = String(.26 * clamp(d));
      const [x, y] = on(end), [x2, y2] = on(end, 300);
      seam[i]!.setAttribute('d', Math.abs(end) > 32 ? '' : `M${x} ${y}L${x2} ${y2}`);
      const t = textAt(d), e = seq[i]!;
      e.style.transform = `translate(${(t.x * px).toFixed(1)}px,${(t.y * py).toFixed(1)}px) scale(${t.k.toFixed(3)})`;
      e.style.opacity = String(t.o); e.style.visibility = t.o < .02 ? 'hidden' : '';
    });
    const at = slots.map((s) => nameAt(s.j - u)), t = ticks(u, at, first), line = (c: string, d: string) => el.querySelector(c)!.setAttribute('d', d);
    line('.dd-ticks', t.small); line('.dd-ticks.big', t.big);
    names.current.forEach((e, i) => {
      if (!e || i >= at.length) return;
      const z = at[i]!, [x, y] = on(z, OUT - RIM / 2);
      e.style.left = (x * px).toFixed(1) + 'px'; e.style.top = (y * py).toFixed(1) + 'px'; e.style.visibility = Math.abs(z) > 30 ? 'hidden' : '';
      (e.firstElementChild as HTMLElement).style.transform = `rotate(${tilt(z, w, h).toFixed(2)}deg)`;
    });
    far.current = fixed ? Math.max(far.current, u + extra) : u + extra; // 저절로 갈 때 해는 뒤로 가지 않음
    const o = orbAt(far.current), [ox, oy] = on(o.deg), orb = el.querySelector<HTMLElement>('.arc-orb')!;
    orb.style.left = ox / VW * 100 + '%'; orb.style.top = oy / VH * 100 + '%'; orb.classList.toggle('moon', o.moon);
    line('.dd-done', o.deg > -31.8 ? arcPath(-32, o.deg, OUT) : '');
    if (piece) line('.dd-piece', arcPath(o.deg + 2.5, o.deg + 8, OUT));
    el.querySelector<HTMLElement>('.dd-stars')!.style.opacity = String(clamp(1 - Math.abs(u - 2) * 1.6));
    const near = Math.round(u), f = 1 - clamp(Math.abs(u - near) * 2.6);
    for (const b of get('.dd-bust')) { const js = b.dataset.js!.split(',').map(Number), stay = js.includes(Math.floor(u)) && js.includes(Math.ceil(u)); b.style.opacity = stay ? '1' : js.includes(near) ? String(f) : '0'; b.style.visibility = b.style.opacity === '0' ? 'hidden' : ''; b.style.transform = stay || b.style.opacity === '0' ? '' : `translateX(${(-50 * (1 - f) * px).toFixed(1)}px)`; }
  };
  const { ref, el: root, at, go } = useDial<HTMLDivElement>({ now, min, max, fixed, paint });
  useLayoutEffect(() => {
    const el = root.current!;
    const read = () => { if (el.clientWidth && el.clientHeight) { size.current = { w: el.clientWidth, h: el.clientHeight }; paint(last.current); } };
    read();
    const o = new ResizeObserver(read);
    o.observe(el);
    return () => o.disconnect();
  }, [slots.length]);
  return <div class="dd" ref={ref} data-dial={at} data-dial-now={now} data-dial-max={max}
    onClick={(e) => { if (fixed || (e.target as Element).closest('button,a,dialog,[role=dialog]')) return; const r = e.currentTarget.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * VW, y = (e.clientY - r.top) / r.height * VH, z = Math.atan2(x - 360, 780 - y) * 180 / Math.PI; if (y > on(z, OUT)[1] && z > LEFT + STEP && at < max) go(at + 1); }}>
    <div class="dd-scene" aria-hidden="true">
      {slots.map((s) => <i key={'k' + s.key} class={`dd-sky sky-${s.sky}`} />)}
      <div class="dd-stars">{Array.from({ length: 34 }, (_, i) => <i key={i} style={{ left: (i * 97) % 720 / 7.2 + '%', top: (i * 41) % 130 / 4.06 + '%', opacity: .35 + i % 4 * .15 }} />)}</div>
      {slots.map((s) => <div key={'w' + s.key} class={'dd-wedge' + (s.night ? ' night' : '')} data-wedge={s.key}><i class="dd-pic" style={{ backgroundImage: s.art }} /><i class="dd-dim" /></div>)}
      <i class="dd-shade" />
      {men}
      <svg class="dd-svg" viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none">
        <path class="dd-rim" d={RIM_PATH} />
        {slots.map((s) => <path key={'s' + s.key} class="dd-seam" />)}
        <path class="dd-inner" d={arcPath(-32, 32, OUT - RIM)} /><path class="dd-ticks" /><path class="dd-ticks big" />
        <path class="dd-outer" d={arcPath(-32, 32, OUT)} /><path class="dd-done" />{piece && <path class="dd-piece" data-half-piece />}
      </svg>
      <i class="arc-orb" />
    </div>
    {busts?.map((b) => <div key={b.js.join()} class="dd-bust" data-js={b.js.join()}>{b.node}</div>)}
    <DialNames names={slots} at={at} min={fixed ? now : min} max={fixed ? now : max} go={go} refs={names} />
    {slots.map((s) => {
      const body = s.bare ? null : <>{s.time && <time>{s.time}</time>}<b class={s.name.length > 6 ? 'long' : ''}>{s.name}</b>{s.sub && <span>{s.sub}</span>}</>;
      const turn = !fixed && s.j !== at && s.j <= max && s.j >= min, press = fixed ? undefined : s.onClick ?? (turn ? () => go(s.j) : undefined), cls = `sun-seq dd-seq ${s.key}${s.j === at ? ' on' : ''}`;
      return press ? <button key={'t' + s.key} type="button" class={cls} {...s.attrs} onClick={press}>{body}</button> : <div key={'t' + s.key} class={cls} {...s.attrs}>{body}</div>;
    })}
    {children?.(at, go)}
  </div>;
}

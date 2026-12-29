// 튜토리얼 강조(코치 마크): 눌러야 할 곳 하나만 밝히고 나머지는 어둡게 + 눌리지 않게 막는다. 어느 단계인지는 core/coach.ts가 상태에서 정함.
// 막는 방법: 밝은 칸(대상 요소 자리) 둘레를 네 장의 투명 판이 덮어 눌림을 먹고, 어둡게 칠하는 것은 따로 둔 칸(box-shadow). 밝은 칸 안은 아무것도 안 덮어서 눌림이 진짜 요소로 간다.
// 대상 요소는 선택자로 찾는다(화면 코드를 안 건드림). 못 찾거나 창(.modal) · 대화 장면(.vn-stage)이 열려 있으면 아무것도 안 그려 갇히지 않는다.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { COACH, coachParts, coachStep, coachText, type CoachCand, type CoachGuide, type CoachKey } from '../core/coach';
import { dismissLightsCoach, lightsCoach } from '../core/first-week-lights';
import type { GameState } from '../core/model';
import { act, R } from '../game';
import { portraitUrl } from './Face';
import { faceArt } from './new-art';
import { NpcFace } from './Npc';
import './coach.css';

type Run = (f: (s: GameState) => unknown) => void;
type Cand = Omit<CoachCand, 'id' | 'text'> & { id: string; text: string; /** 말풍선을 이 요소 바로 위(그 왼쪽 끝)에 둠 */ over?: string; /** 눌러도 닫지 않는 곳(거쳐 가는 길) */ keep?: boolean; /** 이 말을 보는 동안 눌러도 닫지 않는 곳 */ stay?: string; /** 차례대로 짚는 말이면 그 이름 */ step?: string };
interface Pos { cand: Cand; stage: string; x: number; y: number; w: number; h: number; vw: number; vh: number }

const PAD = 6;
const visible = (el: Element | null): el is HTMLElement => !!el && (el as HTMLElement).getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';

/** 지금 화면에서 맞는 첫 후보와 그 요소 자리. */
function measure(stage: string, cands: Cand[]): { pos: Pos; el: HTMLElement } | null {
  if (document.querySelector('.modal, .vn-stage, dialog.fw1')) return null;
  const vw = document.documentElement.clientWidth, vh = window.innerHeight;
  for (const cand of cands) {
    if (!(cand.requires ?? []).every((q) => visible(document.querySelector(q)))) continue;
    const el = document.querySelector(cand.target);
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.bottom <= 0 || r.top >= vh || r.right <= 0 || r.left >= vw) { el.scrollIntoView({ block: 'center', inline: 'nearest' }); continue; } // 화면 밖이면 끌어 오고 다음 프레임에 다시 잼
    const x = Math.max(0, Math.round(r.left)), y = Math.max(0, Math.round(r.top));
    const w = Math.min(vw, Math.round(r.right)) - x, h = Math.min(vh, Math.round(r.bottom)) - y;
    if (w < 4 || h < 4) continue;
    return { pos: { cand, stage, x, y, w, h, vw, vh }, el };
  }
  return null;
}
const keyOf = (p: Pos | null) => (p ? `${p.cand.id}|${p.x}|${p.y}|${p.w}|${p.h}|${p.vw}|${p.vh}` : '');

export function Coach({ s, run }: { s: GameState; run: Run }) {
  return <CoachMark step={coachStep(s, R)} onClose={() => run((z) => act.coachOff(z))} />;
}

/** 첫 주 배우기의 밝히기(DEC-214): 막지 않고, 아무 데나 누르면 닫힘(누른 것은 그대로 눌림). */
export function LightsCoach({ s, run }: { s: GameState; run: Run }) {
  const c = lightsCoach(s);
  const step = c && { id: `lights-${c.day}`, cands: [c, ...c.way2].map((x, i) => ({ id: x.id ?? `lights-${i}`, step: x.id, target: x.target, text: x.text, over: x.over, requires: x.requires, stay: x.stay, keep: x.way, guide: x.guide as CoachGuide })) };
  return <CoachMark step={step} soft onClose={(id) => run((z) => dismissLightsCoach(z, id))} />;
}

/** soft가 아니면 text는 data/tutorial.json의 키, soft면 글 그대로. */
function CoachMark({ step, soft, onClose }: { step: { id: string; cands: Cand[] } | null; soft?: boolean; onClose: (step?: string) => void }) {
  const stepRef = useRef(step);
  stepRef.current = step;
  const [pos, setPos] = useState<Pos | null>(null);
  const [bh, setBh] = useState(0);
  const elRef = useRef<HTMLElement | null>(null);
  const skipRef = useRef<HTMLButtonElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const on = !!step;

  // 대상 자리를 다시 잼(크기 변경 · 스크롤 · 탭 이동 · 화면 안 상태 바뀜 모두 한 번에). 바뀔 때만 다시 그림.
  // 움직이는 동안은 매 프레임, 자리가 20프레임 그대로면 0.25초에 한 번으로 쉬었다가(배터리), 스크롤 · 크기 · 누름 · 전환 · 화면 변화가 오면 바로 깨어남.
  useEffect(() => {
    if (!on) { setPos(null); return; }
    let raf = 0, timer = 0, last = '', lastId = '', still = 0;
    const tick = () => {
      raf = 0; timer = 0;
      const st = stepRef.current;
      const m = st ? measure(st.id, st.cands) : null;
      elRef.current = m?.el ?? null;
      const k = keyOf(m?.pos ?? null);
      if (m && m.pos.cand.id !== lastId) { // 새 후보: 화면 안으로 · 키보드 포커스를 대상으로
        lastId = m.pos.cand.id;
        if (!m.pos.cand.step) m.el.scrollIntoView({ block: 'center', inline: 'nearest' }); // 차례대로 짚는 화면은 한 화면에 다 들어와 있어 밀지 않는다
        if (!document.activeElement?.closest?.('.devdock')) m.el.focus({ preventScroll: true });
        still = 0;
      } else if (!m) lastId = '';
      if (k !== last) { last = k; still = 0; setPos(m?.pos ?? null); } else still++;
      if (still < 20) raf = requestAnimationFrame(tick);
      else timer = window.setTimeout(() => { timer = 0; raf = requestAnimationFrame(tick); }, 250);
    };
    const wake = () => { still = 0; if (timer) { clearTimeout(timer); timer = 0; } if (!raf) raf = requestAnimationFrame(tick); };
    const evs = ['scroll', 'resize', 'pointerdown', 'keydown', 'transitionend', 'animationend', 'visibilitychange'] as const;
    for (const e of evs) window.addEventListener(e, wake, { capture: true, passive: true });
    const mo = typeof MutationObserver === 'function' ? new MutationObserver(wake) : null;
    mo?.observe(document.body, { childList: true, subtree: true, attributes: true });
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); clearTimeout(timer); mo?.disconnect(); for (const e of evs) window.removeEventListener(e, wake, true); };
  }, [on]);

  // 막지 않는 밝히기: 말풍선이 보이는 동안 아무 데나 누르면(또는 Esc) 닫음. 누름이 끝난 뒤 닫아 누른 것이 그대로 동작
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const shown = !!pos;
  const posRef = useRef(pos);
  posRef.current = pos;
  useEffect(() => {
    if (!soft || !shown) return;
    const done = (e: Event) => {
      if (stepRef.current?.cands.some((c) => c.keep && (e.target as Element | null)?.closest?.(c.target))) return;
      const id = posRef.current?.cand.step, stay = posRef.current?.cand.stay;
      if (stay && (e.target as Element | null)?.closest?.(stay)) return;
      setTimeout(() => closeRef.current(id), 0);
    };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') done(e); };
    addEventListener('click', done, true);
    addEventListener('keydown', key, true);
    return () => { removeEventListener('click', done, true); removeEventListener('keydown', key, true); };
  }, [soft, shown]);

  // Tab은 대상 ↔ 건너뛰기 사이만 돎(개발자 서랍은 그대로 쓸 수 있음)
  useEffect(() => {
    if (!on || soft) return;
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const t = elRef.current, sk = skipRef.current;
      const a = document.activeElement as HTMLElement | null;
      if (!t || a?.closest('.devdock')) return;
      e.preventDefault();
      (a === t && sk ? sk : t).focus({ preventScroll: true });
    };
    addEventListener('keydown', k, true);
    return () => removeEventListener('keydown', k, true);
  }, [on]);

  useLayoutEffect(() => {
    const h = bubbleRef.current?.offsetHeight ?? 0;
    if (h !== bh) setBh(h);
  });

  if (!step || !pos) return null;
  const { cand, x, y, w, h, vw, vh } = pos;
  const hx = Math.max(0, x - PAD), hy = Math.max(0, y - PAD), hw = Math.min(vw, x + w + PAD) - hx, hh = Math.min(vh, y + h + PAD) - hy;
  // 말풍선: 밝은 칸 아래가 들어가면 아래, 아니면 위, 둘 다 모자라면 넓은 쪽(안에서 스크롤)
  const gap = 12, below = vh - (hy + hh) - gap - 8, above = hy - gap - 8;
  const need = bh || 120;
  const down = below >= need || (above < need && below >= above);
  const room = Math.max(60, down ? below : above);
  const bw = Math.min(vw - 24, 420);
  const left = Math.max(12, Math.min(vw - 12 - bw, hx + hw / 2 - bw / 2));
  const tail = Math.max(18, Math.min(bw - 18, hx + hw / 2 - left));
  // over: 대화 글을 가리지 않게 다른 요소(사진 아래 이름) 위에 둠
  const over = cand.over ? document.querySelector(cand.over)?.getBoundingClientRect() : undefined;
  const bstyle = over ? { left: `${Math.max(8, over.left)}px`, width: `${Math.max(200, x - Math.max(8, over.left) - gap - 8)}px`, bottom: `${vh - over.top + 6}px` } as Record<string, string> : { left: `${left}px`, width: `${bw}px`, maxHeight: `${room}px`, '--tail': `${tail}px`, ...(down ? { top: `${hy + hh + gap}px` } : { bottom: `${vh - hy + gap}px` }) } as Record<string, string>;
  const text = soft ? cand.text : cand.text === 'confirm' && elRef.current?.closest('.wf-cards[data-auto-pick="yes"]')
    ? COACH.autoConfirm : coachText(cand.text as CoachKey);
  const block = (k: string, t: number, l: number, ww: number, hhh: number) => (
    <div key={k} class="coach-block" style={{ top: `${t}px`, left: `${l}px`, width: `${Math.max(0, ww)}px`, height: `${Math.max(0, hhh)}px` }} />
  );
  return (
    <div class={soft ? 'coach soft' : 'coach'} data-stage={step.id} data-cand={cand.id} data-guide={cand.step} data-target={cand.target}>
      {!soft && [block('t', 0, 0, vw, y), block('b', y + h, 0, vw, vh - (y + h)), block('l', y, 0, x, h), block('r', y, x + w, vw - (x + w), h)]}
      <div class="coach-hole" style={{ top: `${hy}px`, left: `${hx}px`, width: `${hw}px`, height: `${hh}px` }} />
      <div ref={bubbleRef} class={`coach-bubble ${over ? 'over' : down ? 'down' : 'up'}`} style={bstyle} role="status" aria-live="polite">
        <span class="coach-face" aria-hidden="true">{/^T\d/.test(cand.guide) ? <img src={portraitUrl(faceArt(cand.guide))} width={48} height={48} alt="" /> : <NpcFace who={cand.guide} size={48} />}</span>
        <p class="coach-text">{coachParts(text).map((p, i) => (p.em ? <b key={i} class="coach-em">{p.t}</b> : p.t))}</p>
        {!soft && <button ref={skipRef} type="button" class="coach-skip" onClick={() => onClose()}>{COACH.skip}</button>}
      </div>
    </div>
  );
}

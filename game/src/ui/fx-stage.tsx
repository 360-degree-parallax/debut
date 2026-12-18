// 연출 무대: 화면 위에 결과 연출(B 숫자 · A 도장) · 장면 전환 · S 카드를 덮어 그린다(연출 기획안 2026-12-14).
// 지키는 것: ① 아무 데나 누르면 바로 끝(눌림은 막지 않고 그대로 아래 버튼에 전달, S 카드만 눌러서 닫음) ② 일반 효과 최대 2.5초, 첫 무대와 첫 1위는 별도 재생 ③ 자동화 브라우저(webdriver)에서는 아무것도 안 그림 ④ 움직임 줄이기면 끝 모습만 ⑤ 던지지 않음.
// 숨김 값은 읽지 않음(감시는 moment-watch.ts, 화면에 보이는 값만). 움직임은 CSS transform · opacity, 캔버스는 S 카드 색종이에만.
import { useEffect, useRef, useState } from 'preact/hooks';
import fxUi from '../../data/fx-ui.json'; // 자리글 — _todo: codex
import type { GameState } from '../core/model';
import '../fx/fx.css';
import { CONFETTI_MS, cardColors, confettiPieces, fxEnabled, fxPlan, prefersReduced, stepPiece, type FxEvent, type FxPlan } from './fx-core';
import { FirstShow, preloadFirstShow } from './FirstShow';
import { subscribeFx } from './fx-bus';
import { useMomentWatch } from './moment-watch';

interface Active { id: number; ev: FxEvent; plan: FxPlan }
let seq = 0;
const dayText = (d: number) => fxUi.day.replace('{n}', String(d + 1));
/** 같은 자리를 쓰는 연출은 하나만(새것이 옛것을 바꿈): 숫자 · 도장 · 전환/카드는 각각 한 칸. */
const slot = (ev: FxEvent): string => (ev.kind === 'float' ? 'float' : ev.kind === 'stamp' ? 'stamp' : 'main');

export function FxStage({ s }: { s: GameState }) {
  useMomentWatch(s);
  const [shows, setShows] = useState<{kind: 'debut' | 'win'; title: string; id: number}[]>([]);
  useEffect(() => setShows([]), [s]);
  const [list, setList] = useState<Active[]>([]);
  const timers = useRef(new Map<number, number>());
  const end = (id?: number) => {
    setList((cur) => (id === undefined ? [] : cur.filter((a) => a.id !== id)));
    if (id === undefined) { for (const t of timers.current.values()) clearTimeout(t); timers.current.clear(); }
  };

  useEffect(() => {
    if (!fxEnabled()) return;
    const off = subscribeFx((ev) => {
      try {
        if (ev.kind === 'card' && ev.card !== 'exit') {
          const show = { kind: ev.card, title: ev.title, id: ++seq };
          setShows(queue => [...queue, show]);
          return;
        }
        const plan = fxPlan(ev, prefersReduced());
        if (!plan) return;
        const a: Active = { id: ++seq, ev, plan };
        setList((cur) => [...cur.filter((x) => { if (slot(x.ev) === slot(ev)) { const t = timers.current.get(x.id); if (t) clearTimeout(t); timers.current.delete(x.id); return false; } return true; }), a]);
        timers.current.set(a.id, window.setTimeout(() => end(a.id), plan.ms));
      } catch { /* 연출은 없어도 게임은 그대로 */ }
    });
    // 아무 데나 누르거나 키를 누르면 가려지지 않는 연출은 바로 끝. 눌림은 가로채지 않음(capture · passive).
    const stop = () => setList((cur) => { const keep = cur.filter((x) => x.plan.blocking); for (const x of cur) if (!x.plan.blocking) { const t = timers.current.get(x.id); if (t) clearTimeout(t); timers.current.delete(x.id); } return keep.length === cur.length ? cur : keep; });
    document.addEventListener('pointerdown', stop, { capture: true, passive: true });
    document.addEventListener('keydown', stop, { capture: true, passive: true });
    return () => { off(); document.removeEventListener('pointerdown', stop, true); document.removeEventListener('keydown', stop, true); for (const t of timers.current.values()) clearTimeout(t); timers.current.clear(); };
  }, []);

  // 데뷔 · 첫 1위 연출 사진과 글꼴을 미리 받아 둠(연출이 열릴 때 검은 화면으로 기다리지 않게). 날이 바뀔 때만 봄.
  const near = !!s.naming?.group && (s.company.debutDay != null || s.day >= s.checkpoint.day - 1);
  useEffect(() => {
    if (!near || !fxEnabled()) return;
    try {
      preloadFirstShow('debut', s.group.name);
      if (s.company.debutDay != null) preloadFirstShow('win', s.group.name);
    } catch { /* 미리 받기 실패는 연출 때 다시 받음 */ }
  }, [near, s.group.name, s.company.debutDay != null]);

  const show = shows[0];
  if (show) return <FirstShow key={show.id} kind={show.kind} title={show.title}
    chart={show.kind === 'win' ? s.activity?.firstChart : undefined}
    onEnd={() => setShows(queue => queue.slice(1))} />;
  if (!fxEnabled() || !list.length) return null;
  return (
    <div class="fxs-root" aria-hidden="false">
      {list.map((a) => <One key={a.id} a={a} onEnd={() => end(a.id)} />)}
    </div>
  );
}

function One({ a, onEnd }: { a: Active; onEnd: () => void }) {
  const { ev, plan } = a;
  const st = `--fx-ms:${plan.ms}ms`;
  const cls = plan.animate ? '' : ' fxs-static';
  if (ev.kind === 'float') {
    return <div class={`fxs fxs-float${cls}`} style={st} aria-hidden="true">{ev.items.map((i, n) => <b key={n} class={i.up ? 'up' : 'down'}>{i.text}</b>)}</div>;
  }
  if (ev.kind === 'stamp') {
    return <div class={`fxs fxs-stamp${cls}`} style={st} aria-hidden="true"><i class="fxs-seal" /><i class="fxs-edge" /></div>;
  }
  if (ev.kind === 'transition') {
    return (
      <div class={`fxs fxs-tr fxs-${ev.t}${cls}`} style={st} aria-hidden="true">
        {ev.t === 'morning' && <span class="fxs-day">{dayText(ev.day ?? 0)}</span>}
        {ev.t === 'week' && <i class="fxs-page" />}
      </div>
    );
  }
  const matte = ev.card === 'exit';
  return (
    <div class={`fxs-scrim${cls}`} style={st} role="dialog" aria-label={ev.title || fxUi.card[ev.card]} onClick={onEnd}>
      <div class={`fxs-card${matte ? ' matte' : ''}`}>
        <small class="fxs-card-label">{fxUi.card[ev.card]}</small>
        <b class="fxs-card-title">{ev.title}</b>
        <span class="fxs-card-day">{dayText(ev.day)}</span>
        {!matte && plan.animate && <i class="fxs-shine" />}
      </div>
      {plan.confetti && <Confetti colors={cardColors(ev.ids)} />}
    </div>
  );
}

/** 색종이(캔버스, 1.2초). 카드가 올라온 뒤 시작. 화면이 사라지면 바로 멈춤. */
function Confetti({ colors }: { colors: string[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    let raf = 0, alive = true;
    const delay = window.setTimeout(() => {
      try {
        const ctx = cv?.getContext('2d');
        if (!cv || !ctx) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = (cv.width = Math.max(1, Math.round(cv.clientWidth * dpr)));
        const h = (cv.height = Math.max(1, Math.round(cv.clientHeight * dpr)));
        const ps = confettiPieces(colors, 60);
        let t0 = 0, prev = 0;
        const frame = (t: number) => {
          if (!alive) return;
          if (document.hidden) { ctx.clearRect(0, 0, w, h); return; } // 탭이 가려지면 색종이 그리기를 끝냄(돌아와도 이어 그리지 않음)
          if (!t0) { t0 = t; prev = t; }
          const dt = Math.min((t - prev) / 1000, 0.05); prev = t;
          const el = t - t0;
          if (el >= CONFETTI_MS) { ctx.clearRect(0, 0, w, h); return; }
          ctx.clearRect(0, 0, w, h);
          ctx.globalAlpha = el > CONFETTI_MS - 300 ? Math.max(0, (CONFETTI_MS - el) / 300) : 1;
          for (const p of ps) {
            stepPiece(p, dt);
            ctx.save(); ctx.translate(p.x * w, p.y * h); ctx.rotate(p.rot); ctx.fillStyle = p.color;
            ctx.fillRect(-p.w * w / 2, -p.h * w / 2, p.w * w, p.h * w); ctx.restore();
          }
          raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);
      } catch { /* 색종이는 없어도 됨 */ }
    }, 700);
    return () => { alive = false; clearTimeout(delay); cancelAnimationFrame(raf); };
  }, []);
  return <canvas ref={ref} class="fxs-confetti" aria-hidden="true" />;
}

// 연출 무대: 화면 위에 결과 연출(B 숫자 · A 도장) · 장면 전환 · S 카드를 덮어 그린다(연출 기획안 2026-12-14).
// 지키는 것: ① 아무 데나 누르면 바로 끝(눌림은 막지 않고 그대로 아래 버튼에 전달) ② 일반 효과 최대 2.5초, S 카드(데뷔)는 첫 무대로 별도 재생 ③ 자동화 브라우저(webdriver)에서는 아무것도 안 그림 ④ 움직임 줄이기면 끝 모습만 ⑤ 던지지 않음.
// 숨김 값은 읽지 않음(감시는 moment-watch.ts, 화면에 보이는 값만). 움직임은 CSS transform · opacity.
import { useEffect, useRef, useState } from 'preact/hooks';
import fxUi from '../../data/fx-ui.json'; // 자리글 — _todo: codex
import type { GameState } from '../core/model';
import '../fx/fx.css';
import { fxEnabled, fxPlan, prefersReduced, type FxEvent, type FxPlan } from './fx-core';
import { FirstShow } from './FirstShow';
import { subscribeFx } from './fx-bus';
import { useMomentWatch } from './moment-watch';

interface Active { id: number; ev: FxEvent; plan: FxPlan }
let seq = 0;
const dayText = (d: number) => fxUi.day.replace('{n}', String(d + 1));
/** 같은 자리를 쓰는 연출은 하나만(새것이 옛것을 바꿈): 숫자 · 도장 · 전환/카드는 각각 한 칸. */
const slot = (ev: FxEvent): string => (ev.kind === 'float' ? 'float' : ev.kind === 'stamp' ? 'stamp' : 'main');

export function FxStage({ s }: { s: GameState }) {
  useMomentWatch(s);
  const [shows, setShows] = useState<{ title: string; id: number }[]>([]);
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
        if (ev.kind === 'card') {
          const show = { title: ev.title, id: ++seq };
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

  const show = shows[0];
  if (show) return <FirstShow key={show.id} title={show.title}
    onEnd={() => setShows(queue => queue.slice(1))} />;
  if (!fxEnabled() || !list.length) return null;
  return (
    <div class="fxs-root" aria-hidden="false">
      {list.map((a) => <One key={a.id} a={a} />)}
    </div>
  );
}

function One({ a }: { a: Active }) {
  const { ev, plan } = a;
  const st = `--fx-ms:${plan.ms}ms`;
  const cls = plan.animate ? '' : ' fxs-static';
  if (ev.kind === 'float') {
    return <div class={`fxs fxs-float${cls}`} style={st} aria-hidden="true">{ev.items.map((i, n) => <b key={n} class={i.up ? 'up' : 'down'}>{i.text}</b>)}</div>;
  }
  if (ev.kind === 'stamp') {
    return <div class={`fxs fxs-stamp${cls}`} style={st} aria-hidden="true"><i class="fxs-seal" /><i class="fxs-edge" /></div>;
  }
  if (ev.kind !== 'transition') return null; // S 카드는 FirstShow가 그림
  return (
    <div class={`fxs fxs-tr fxs-${ev.t}${cls}`} style={st} aria-hidden="true">
      {ev.t === 'morning' && <span class="fxs-day">{dayText(ev.day ?? 0)}</span>}
      {ev.t === 'week' && <i class="fxs-page" />}
    </div>
  );
}

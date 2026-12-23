// 주간표 「들어온 일」 픽셀 제안 카드. 그림은 있는 도트 장면 · 멤버 전신, 틀은 CSS · 인라인 SVG.
// 넘기기(스와이프 · 방향키 · 화살표)는 탐색만 한다. 일을 넣는 건 카드 안 「자세히」 버튼을 눌러 상세를 연 뒤에만.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { R } from '../game';
import { hasArt } from '../art';
import { RECOG_TEXT } from '../core/recognition-state';
import { taskDef, taskMinutes } from '../core/tasks';
import { issue, participants, dropToFit, dropText, FIT_ERROR, type Job, type StudioState, type offerList } from '../core/studio';
import { HAND_DATA } from '../core/hand';
import { OC, backdropOf, durationParts, effectLines, settleView } from '../core/offer-card';
import { render } from '../text/josa';
import type { GameState } from '../core/model';
import map from '../../data/studio-map.json';
import { portraitUrl } from './Face';
import './offer-card.css';
import { FaceCrop } from './DayParts';
type Offer = ReturnType<typeof offerList>[number];
const fill = (tpl: string, vars: Record<string, string>) => render(tpl, vars) ?? tpl;
const base = (p: string) => p.replace(/^.*\//, '').replace(/\.(png|webp)$/, '');
const placeName = (p: string) => map.rooms.find((r) => r.id === base(p))?.name ?? (HAND_DATA.home.places as Record<string, string>)[base(p)] ?? '';
const dayText = (days: number) => (days ? fill(OC.ui.left, { n: String(days) }) : OC.ui.today);
const SAME = 6; // 이 픽셀보다 덜 움직이면 누름으로 본다(마우스 끌기 구분)

/** 화면을 다시 열어도 같은 제안에 머물게 하는 기억(저장 파일에는 넣지 않는 화면 값). */
let lastUid = '';

export function OfferCards({ s, w, offers, onOpen }: { s: GameState; w: StudioState; offers: Offer[]; onOpen: (j: Job) => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(() => Math.max(0, offers.findIndex((o) => o.job.card === lastUid)));
  const n = offers.length;
  const cur = Math.min(idx, Math.max(0, n - 1));
  const quiet = useRef(false);
  useEffect(() => { lastUid = offers[cur]?.job.card ?? ''; }, [cur, offers]);
  const center = (i: number, smooth: boolean) => {
    const t = track.current, el = t?.children[i] as HTMLElement | undefined;
    if (!t || !el) return;
    const left = el.offsetLeft - (t.clientWidth - el.offsetWidth) / 2;
    const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    t.scrollTo({ left, behavior: smooth && !calm ? 'smooth' : 'auto' });
  };
  useLayoutEffect(() => { center(cur, false); }, []);
  const to = (i: number) => { const k = Math.max(0, Math.min(n - 1, i)); setIdx(k); center(k, true); };
  const nearest = () => {
    const t = track.current;
    if (!t) return cur;
    const mid = t.scrollLeft + t.clientWidth / 2;
    let best = 0, gap = Infinity;
    [...t.children].forEach((c, i) => { const el = c as HTMLElement; const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid); if (d < gap) { gap = d; best = i; } });
    return best;
  };
  const wait = useRef(0);
  const onScroll = () => {
    clearTimeout(wait.current);
    wait.current = window.setTimeout(() => { if (!quiet.current) setIdx(nearest()); }, 90);
  };
  const drag = useRef({ on: false, x: 0, left: 0, moved: false });
  const down = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return; // 손가락 · 펜은 브라우저 스크롤에 맡김
    const t = track.current!;
    drag.current = { on: true, x: e.clientX, left: t.scrollLeft, moved: false };
    t.style.scrollSnapType = 'none';
    const move = (m: PointerEvent) => {
      const d = drag.current;
      if (Math.abs(m.clientX - d.x) > SAME) d.moved = true;
      if (d.moved) t.scrollLeft = d.left - (m.clientX - d.x);
    };
    const up = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      t.style.scrollSnapType = '';
      if (drag.current.moved) to(nearest());
      drag.current.on = false;
      setTimeout(() => { drag.current.moved = false; }, 0);
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  };
  const stopClick = (e: Event) => { if (drag.current.moved) { e.preventDefault(); e.stopPropagation(); } };
  const key = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); to(cur - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); to(cur + 1); }
  };
  if (!n) return <small>{OC.ui.empty}</small>;
  const urgent = offers.filter((o) => o.urgent);
  const first = urgent.length ? Math.min(...urgent.map((o) => o.days)) : 0;
  return <div class="oc" role="region" aria-roledescription="carousel" aria-label={OC.ui.label}>
    <div class="oc-head">
      {n > 1 && <button type="button" class="oc-nav" aria-label={OC.ui.prev} disabled={cur <= 0} onClick={() => to(cur - 1)}>‹</button>}
      <span class="oc-count" aria-live="polite">{cur + 1} {OC.ui.count} {n}</span>
      {n > 1 && <button type="button" class="oc-nav" aria-label={OC.ui.next} disabled={cur >= n - 1} onClick={() => to(cur + 1)}>›</button>}
    </div>
    {urgent.length > 1 && <p class="oc-urgent" role="status">{fill(OC.ui.urgent, { n: String(urgent.length) })} · {dayText(first)}</p>}
    <div class="oc-track" ref={track} tabIndex={0} onKeyDown={key} onScroll={onScroll} onPointerDown={down} onClickCapture={stopClick} aria-label={OC.ui.label}>
      {offers.map((o, i) => <Card key={o.job.card} s={s} w={w} o={o} active={i === cur} onGo={() => to(i)} onOpen={onOpen} />)}
    </div>
  </div>;
}

function Card({ s, w, o, active, onGo, onOpen }: { s: GameState; w: StudioState; o: Offer; active: boolean; onGo: () => void; onOpen: (j: Job) => void }) {
  const job = o.job;
  const booked = w.jobs.some((j) => j.card === job.card);
  const mins = taskMinutes(job);
  const bg = backdropOf(job.task, hasArt);
  const who = participants(s, job);
  const view = settleView(s, job, R), fx = effectLines(s, job, R);
  const raw = booked ? '' : issue(s, { ...w, jobs: [...w.jobs, job] }, R);
  const canDrop = raw === FIT_ERROR && !!dropToFit(s, w, job, R); // 연습을 빼면 들어감 · 눌러 보면 확인(DEC-171 ③)
  const problem = canDrop ? dropText(job, dropToFit(s, w, job, R)!.dropped).hint : raw; // _todo: codex 문구
  const place = placeName(bg);
  const name = taskDef(job.task)?.name ?? o.title;
  return <article class="oc-card" data-active={active ? 'yes' : undefined} data-urgent={o.urgent ? 'yes' : undefined} aria-label={o.title}
    onClick={active ? undefined : (e) => { e.preventDefault(); onGo(); }}>
    <div class="oc-ribbon">{durationParts(mins).map((t) => <b key={t}>{t}</b>)}</div>
    <div class="oc-body">
      <div class="oc-stage" data-n={who.length} style={{ backgroundImage: `url(${portraitUrl(bg)})` }} role="img" aria-label={place || name}>
        {who.map((id) => <span key={id} class="oc-face"><FaceCrop id={id} size={44} round /></span>)}
        {place && <small class="oc-place">{place}</small>}
      </div>
      <h4 class="oc-title">{o.urgent ? '긴급 · ' : ''}{o.client > 0 ? RECOG_TEXT.client[o.client - 1] + ' · ' : ''}{o.title}</h4>
      <p class="oc-settle" data-tone={view.line.tone}><span>{view.line.label}</span><b>{view.line.text}</b></p>
      <ul class="oc-fx">
        {fx.top.map((l) => <li key={l.text} data-tone={l.tone}>{l.text}</li>)}
        {fx.xp && <li data-tone="xp">{fx.xp}</li>}
        {fx.rest.length > 0 && <li class="oc-more">{fill(OC.fx.moreFx, { n: String(fx.rest.length) })}</li>}
      </ul>
      {problem && <p class="oc-warn">{problem}</p>}
      <div class="oc-foot">
        <span class="oc-due" data-today={o.days ? undefined : 'yes'}>{dayText(o.days)}</span>
        <button type="button" disabled={booked} tabIndex={active ? 0 : -1} onClick={() => onOpen(job)}>{booked ? OC.ui.booked : OC.ui.open}</button>
      </div>
    </div>
  </article>;
}

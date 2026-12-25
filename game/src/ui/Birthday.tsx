// 생일 「열두 시 정각」(DEC-232, 확정 시안 BC1x~BC4x · 993×459 좌표 그대로): 자정 톡 → 00:00 → 14:00 → 저녁.
// 시간 재기는 화면이 하고 엔진(core/birthday.ts)에는 갈래 · 초만 넘김. 글은 data/birthday.json(초안).
import { memberImg, memberBg, FILL } from './member-art';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import BDAY from '../../data/birthday.json';
import {
  canBuyCake, closeBirthday, finishBirthday, noonDue, openBirthday, partyOf, pickNoon, sendBirthday, sleepBirthday, timingOf, type PartyState,
} from '../core/birthday';
import type { GameState } from '../core/model';
import { relNow } from '../core/rel-delta';
import { given } from '../core/talk';
import { R } from '../game';
import { render } from '../text/josa';
import { art, at, fs, src } from './act/kit';
import { Full } from './desk/shell';
import { resumeDay } from './birthday-gate';
import { REL_FX_GUARD_MS, REL_FX_MS, relFxPlan, type RelFxPlan } from './rel-fx';
import { RelFx } from './RelFx';
import { useBirthdayMusic, useCountdownSound } from './birthday-sound';
import { play } from './sfx';
import { vnBust } from './vn-art';
import { memberColor } from './vn-logic';
import './birthday.css';
import { isScene, scenePos } from './scene-focus';

type Run = (f: (s: GameState) => unknown) => void;
type Noon = { sub: string; say: string; board?: string; pill?: { from: string; text: string }; choices: { label: string; reply: string; photo: string }[] };
type Cast = {
  draft: string; pills: Record<string, string>; sends: Record<string, { text: string; sec: number }>;
  reply: Record<'early' | 'exact' | 'late', string>; noon: { after: Noon; before: Noon }; evening: { first: string; later: string };
};
const UI = BDAY.ui;
const CAST = BDAY.members as unknown as Record<string, Cast>;
const DORM = 'art/story/dorm-night.webp', ROOF = 'scene/portrait/dorm-rooftop.webp', ROOM = 'scene/portrait/practice-room.webp';
const cake = (id: string) => `art/story/bday-${id}.webp`;
const fill = (s: string, v: Record<string, string>) => render(s, v) ?? s;
const color = (id: string) => memberColor(id)?.bg ?? '#8A939E';
const secs = (n: number) => n.toFixed(1);
const bust = (id: string) => vnBust(id)?.src;
/** 생일 멤버가 아닌, 지금 팀에 있는 사람만. */
const here = <T,>(s: GameState, rows: Record<string, T>): [string, T][] => Object.entries(rows).filter(([id]) => s.members.some((m) => m.id === id));
const nameOf = (s: GameState, id: string) => given(s.members.find((m) => m.id === id)?.name ?? '');
const midnightNote = (p: PartyState) => {
  const x = p.sent!;
  return (x.t === 'exact' ? UI.capExact : x.t === 'early' ? UI.capEarly : UI.capLate).replace('{n}', secs(x.sec));
};
const debuted = (s: GameState) => typeof s.company.debutDay === 'number' && s.day >= s.company.debutDay;

const Face = ({ id }: { id: string }) => <i class="bd-face" style={{ '--c': color(id) }}>{bust(id) && <i style={{ ...art(bust(id)!, '50% 0'), ...memberBg(bust(id)!, 'face', { style: FILL }) }} />}</i>;
const Pill = ({ id, text }: { id: string; text: string }) => <p class="bd-pill" style={{ '--c': color(id), ...fs(18) }}><Face id={id} />{text}</p>;
const Say = ({ id, x, y, w, name, children }: { id: string; x: number; y: number; w: number; name: string; children: ComponentChildren }) =>
  <p class="bd-say" aria-label={name} style={{ ...at(x, y, w), ...fs(19), '--c': color(id) }} role="status">{children}</p>;
const Go = ({ x, y, w, h, on = true, onClick, children, focus, sfx }: { x: number; y: number; w: number; h: number; on?: boolean; onClick: () => void; children: ComponentChildren; focus?: boolean; sfx?: string }) =>
  <button type="button" data-sfx={sfx} class={'ax-btn' + (on ? ' on' : '')} autofocus={focus} style={{ ...at(x, y, w, h), ...fs(19) }} onClick={onClick}>{children}</button>;

/** 색종이(늘 같은 자리). */
const COLORS = [...['T01', 'T02', 'T03', 'T20'].map(color), '#bafffc', '#ffc4f0'];
const Confetti = ({ n }: { n: number }) => <>{Array.from({ length: n }, (_, i) => <i key={i} class="bd-conf" aria-hidden="true"
  style={{ left: (i * 61 + 7) % 99 + '%', top: (i * 37 + 3) % 55 + '%', background: COLORS[i % COLORS.length], rotate: (i * 47) % 180 + 'deg' }} />)}</>;

/** 자정 톡(BC1x): 23:59 → 00:00. 누른 때와 00:00의 차이로 갈래를 정함. */
function Countdown({ s, p, run, send }: { s: GameState; p: PartyState; run: Run; send: (deltaMs: number) => void }) {
  const M = R.profile.midnight, m = CAST[p.id]!;
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const zero = useRef(performance.now() + M.countMs);
  const [rang, setRang] = useState(false);
  const auto = useRef(send);
  auto.current = send;
  useCountdownSound(M.countMs, still);
  useEffect(() => {
    if (still) return;
    zero.current = performance.now() + M.countMs;
    const a = setTimeout(() => setRang(true), M.countMs);
    const b = setTimeout(() => auto.current(M.autoMs), M.countMs + M.autoMs);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  return <>
    <p class="bd-until" style={{ ...at(0, 28, 993), ...fs(22) }}>{fill(UI.until, { 이름: nameOf(s, p.id) })}{!still && !rang && ' · ' + UI.timing}</p>
    <p class="bd-clock mid" role="timer" style={{ ...at(0, 60, 993), ...fs(150) }}>{rang ? '00:00' : '23:59'}</p>
    {!still && <i class="bd-bar" aria-hidden="true" style={at(300, 226, 393, 12)}><i style={{ animationDuration: M.countMs + 'ms' }} /></i>}
    <div class="bd-pills" style={at(20, 262, 953)}>{here(s, m.pills).map(([id, t]) => <Pill key={id} id={id} text={t} />)}</div>
    <p class="bd-draft" style={{ ...at(60, 344, 640, 62), ...fs(21) }}>{m.draft}<i aria-hidden="true" /></p>
    <Go x={722} y={326} w={232} h={58} focus sfx="send" onClick={() => send(still ? 0 : performance.now() - zero.current)}>{UI.send}</Go>
    <Go x={788} y={392} w={166} h={54} on={false} onClick={() => { run(sleepBirthday); }}>{UI.sleep}</Go>
  </>;
}

/** 00:00(BC2x): 온 순서와 초, 생일인 멤버의 답. */
function Midnight({ s, p, done }: { s: GameState; p: PartyState; done: () => void }) {
  const m = CAST[p.id]!, x = p.sent!;
  const rows = [
    ...here(s, m.sends).map(([id, r]) => ({ id, text: r.text, at: r.sec, time: fill(UI.secs, { 초: secs(r.sec) }) })),
    { id: 'me', text: m.draft, at: x.t === 'early' ? -x.sec : x.sec, time: (x.t === 'early' ? UI.early : UI.secs).replace('{n}', secs(x.sec)) },
  ].sort((a, b) => a.at - b.at);
  return <>
    <p class="bd-clock mint" style={{ ...at(24, 22), ...fs(52) }}>00:00</p>
    <ol class={'bd-rows' + (rows.length > 3 ? ' four' : '')} style={at(rows.length > 3 ? 462 : 490, rows.length > 3 ? 20 : 24, rows.length > 3 ? 500 : 456)}>{rows.map((r, i) => <li key={r.id} class={r.id === 'me' ? 'me' : ''} style={{ '--c': r.id === 'me' ? '#bafffc' : color(r.id), ...fs(19) }}>
      <b>{i + 1}</b><span>{r.text}</span><time>{r.time}</time></li>)}</ol>
    <Say id={p.id} name={nameOf(s, p.id)} x={500} y={rows.length > 3 ? 302 : 282} w={450}>{m.reply[x.t].replace('{n}', secs(x.sec))}</Say>
    <Go x={760} y={398} w={196} h={48} focus onClick={done}>{UI.bed}</Go>
  </>;
}

/** 14:00(BC3x): 데뷔 뒤는 팬이 건 간판, 데뷔 전은 멤버들이 연습실 벽에 붙인 종이 축하판. */
function Noonday({ s, p, run, done }: { s: GameState; p: PartyState; run: Run; done: () => void }) {
  const fans = debuted(s), n = CAST[p.id]!.noon[fans ? 'after' : 'before'];
  const picked = p.noon === undefined ? undefined : n.choices[p.noon];
  return <>
    <figure class={'bd-board' + (fans ? '' : ' paper')} style={isScene(cake(p.id)) ? at(96, 34, 468, 320, -2) : at(50, 34, 560, 320, -2)}>
      <i style={art(cake(p.id), scenePos(cake(p.id), 468 / 320, '50% 22%'))} />
      <figcaption><b style={fs(34)}>{fans ? UI.boardFan[p.id as 'T01'] : n.board}</b><span style={fs(18)}>{fans ? UI.boardFanSub : UI.boardSub}</span></figcaption>
    </figure>
    <p class="bd-clock" style={{ ...at(664, 32), ...fs(54) }}>14:00</p>
    <p class="ax-t" style={{ ...at(666, 96, 310), ...fs(20) }}>{n.sub}</p>
    <Say id={p.id} name={nameOf(s, p.id)} x={664} y={146} w={296}>{picked ? picked.reply : n.say}</Say>
    {picked ? <Go x={664} y={362} w={296} h={56} focus onClick={done}>{UI.next}</Go>
      : <div class="bd-choices" style={at(664, 270, 296)}>{n.choices.map((c, i) => <button type="button" key={i} data-sfx="shutter" class={'ax-btn' + (i ? '' : ' on')} autofocus={!i} style={fs(19)} onClick={() => { run((x) => pickNoon(x, i)); }}>{c.label}</button>)}</div>}
    {n.pill && s.members.some((m) => m.id === n.pill!.from) && <div class="bd-pills left" style={at(70, 386, 580)}><Pill id={n.pill.from} text={n.pill.text} /></div>}
  </>;
}

/** 저녁(BC4x): 그날 실제로 생긴 사진만. */
function Evening({ s, p, keep }: { s: GameState; p: PartyState; keep: () => void }) {
  const m = CAST[p.id]!, fans = debuted(s), noon = m.noon[fans ? 'after' : 'before'];
  const cards: { time: string; cap: string; bg: string; who?: string; pos?: string }[] = [
    { time: '00:00', cap: midnightNote(p), bg: DORM, who: p.id },
    ...(p.noon === undefined ? [] : [{ time: '14:00', cap: noon.choices[p.noon]!.photo, bg: fans ? ROOF : ROOM, who: p.id }]),
    { time: '20:00', cap: UI.cake, bg: cake(p.id), pos: scenePos(cake(p.id), 130 / 186, '74% 94%') },
  ];
  const left = cards.length === 3 ? 570 : 637;
  return <>
    <h2 class="bd-day" style={{ ...at(578, 28), ...fs(32) }}>{fill(UI.day, { 이름: nameOf(s, p.id) })}</h2>
    {cards.map((c, i) => <figure key={c.time} class="bd-card" style={at(left + i * 134, 88, 130, 186, [-4, 2, -2][i])}>
      <i class="bg" style={art(c.bg, c.pos ?? '50% 40%')} />{c.who && bust(c.who) && <img alt="" {...memberImg(src(bust(c.who)!), 'arms')} />}
      <figcaption><b style={fs(20)}>{c.time}</b><span style={fs(16)}>{c.cap}</span></figcaption>
    </figure>)}
    <Say id={p.id} name={nameOf(s, p.id)} x={578} y={292} w={384}>{m.evening[p.year === 0 ? 'first' : 'later']}</Say>
    {!canBuyCake(s) && <p class="ax-t soft" style={{ ...at(578, 392, 160), ...fs(15) }}>{UI.noCake}</p>}
    <Go x={748} y={396} w={214} h={50} focus onClick={keep}>{UI.album}</Go>
  </>;
}

/** 관계 변화 연출(DEC-195)을 창 안에서 한 번. */
function Lights({ plan, done }: { plan: RelFxPlan; done: () => void }) {
  const from = useRef(performance.now());
  useEffect(() => {
    from.current = performance.now();
    play(plan.dir === 'up' ? 'relUp' : 'relDown');
    const end = setTimeout(done, plan.big ? REL_FX_MS.big : REL_FX_MS.small);
    return () => clearTimeout(end);
  }, []);
  const skip = () => { if (performance.now() - from.current >= REL_FX_GUARD_MS) done(); };
  return <div class="vn sl vn-cinema bd-fx" onClick={skip}><RelFx plan={plan} onTap={skip} /></div>;
}

export function Birthday({ s, run }: { s: GameState; run: Run }) {
  const p = partyOf(s);
  const [fx, setFx] = useState<{ plan: RelFxPlan; then?: () => void }>();
  const open = p?.open;
  useBirthdayMusic(!p || !open || !CAST[p.id] ? null : open === 'eve' ? (p.sent ? 'midnight' : 'count') : open, p?.id ?? '');
  // 14:00은 회차 제목 암전이 걷힌 뒤에 엶
  useEffect(() => {
    if (open || !noonDue(s)) return;
    let t = 0;
    const go = () => { if (document.querySelector('dialog.chapter-turn')) t = window.setTimeout(go, 300); else run((x) => openBirthday(x, R, 'noon')); };
    go();
    return () => clearTimeout(t);
  }, [open, s.day]);
  if (!p || !open || !CAST[p.id]) return null;
  const close = () => { run(closeBirthday); resumeDay(); };
  /** 값이 오른 일을 하고, 바뀐 관계를 연출로 */
  const apply = (f: (x: GameState) => unknown, then?: () => void) => {
    const before = relNow(s, R).find((r) => r.id === p.id);
    run(f);
    const after = relNow(s, R).find((r) => r.id === p.id);
    const plan = before && after ? relFxPlan([{ id: p.id, name: nameOf(s, p.id), c: after.c - before.c, r: after.r - before.r, g: after.g - before.g, from: before.n, to: after.n, was: before.name, now: after.name }]) : null;
    if (plan) setFx({ plan, then }); else then?.();
  };
  const send = (delta: number) => {
    const { t, sec } = timingOf(delta, R);
    apply((x) => sendBirthday(x, R, t, sec));
  };
  const night = open === 'eve';
  const fans = debuted(s);
  return <Full kind="birthday" label={fill(open === 'eve' ? UI.until : UI.day, { 이름: nameOf(s, p.id) })}
    bg={night ? DORM : open === 'noon' ? (fans ? ROOF : ROOM) : cake(p.id)} pos={night ? '50% 20%' : open === 'evening' ? scenePos(cake(p.id), 2, '50% 40%') : '50% 40%'}
    shade={night ? (p.sent ? 'linear-gradient(90deg,#120c2420,#120c2460 50%,#120c24d8)' : 'linear-gradient(#120c24a0,#1a124070 40%,#120c24f0)')
      : open === 'noon' ? 'linear-gradient(#120c2470,#1a124070 40%,#120c24f0)' : '#120c24c8'}
    over={<>
      {night && p.sent && !!bust(p.id) && <img class="bd-bust" alt="" {...memberImg(src(bust(p.id)!), 'arms')} />}
      {open === 'evening' && <i class="bd-art" style={art(cake(p.id), scenePos(cake(p.id), 1.25, '50% 30%'))} />}
      {((night && p.sent) || open === 'evening') && <Confetti n={night ? 16 : 22} />}
      {fx && <Lights plan={fx.plan} done={() => { setFx(undefined); fx.then?.(); }} />}
    </>}>
    {night && !p.sent && <Countdown s={s} p={p} run={(f) => { run(f); resumeDay(); }} send={send} />}
    {night && p.sent && <Midnight s={s} p={p} done={close} />}
    {open === 'noon' && <Noonday s={s} p={p} run={run} done={close} />}
    {open === 'evening' && <Evening s={s} p={p} keep={() => { if (p.done) close(); else apply((x) => finishBirthday(x, R), close); }} />}
  </Full>;
}

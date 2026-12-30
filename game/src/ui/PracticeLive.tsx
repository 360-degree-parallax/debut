// DEC-374 「연습실 라이브」(확정 시안 1, 993×459): 왼쪽은 연습하는 한두 사람의 그림, 오른쪽은 그 사람들의 능력치와 아래에서 올라오는 기록.
// DEC-372 「직접 본 장면」은 그 사람의 연습이 끝난 자리에서 이 화면 안에 열린다. 고르는 규칙 · 저장은 core/seen 그대로이고, 건너뛰면 지금처럼 밤에 한 번 나온다.
// 무엇을 보여 줄지는 practice-live.ts. 여기서는 시간을 흘려 순서대로 그리기만 한다.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { GameState } from '../core/model';
import { pendingLife } from '../core/life-night';
import { seenView } from '../core/seen';
import { hasArt } from '../art';
import { storyPath } from './StoryArt';
import { act } from '../game';
import { play } from './sfx';
import { playAlert } from './channel-alerts';
import { playSign } from './member-sign';
import { liveAct, liveLinks, markRang, rang, type LiveLink } from '../core/live-link';
import { roomName } from '../core/chat';
import { Room } from './Chat';
import { justAnswered } from './incident-done';
import { LinkFace, LinkToast } from './LinkToast';

import TEXT from '../../data/practice-live.json';
import { placeArt } from './DayArc';
import { bustsOf } from './day-arc-art';
import { clockOf } from './day-arc-view';
import { MemberScreen, standing, type Standing } from './member-art';
import { People } from './People';
import { SdFace } from './pixel';
import { cssUrl, portraitUrl } from './Face';
import { FaceCrop } from './DayParts';
import { takeArt } from './new-art';
import { gradeStep } from '../core/grade';
import { RULES } from '../core/config';
import { colorOf } from './WeekBlocks';
import { gradeMeter } from './live-practice';
import { beats, lineMs, sceneSpot, type LivePart, type Shot } from './practice-live';
import { scenePos } from './scene-focus';
import { useBox } from './use-box';
import './practice-live.css';

const TICK = 100, END = 700;
const num = (n: number) => n.toLocaleString('ko-KR', { maximumFractionDigits: 1 });

/** 새 그림이 아직 없는 사람: 그 자리의 배경 앞에 반신으로 */
function Stand({ who, part }: { who: string; part: LivePart }) {
  const bg = placeArt(part.task, part.approach, part.start, part.half === 'day' ? undefined : part.half);
  const list = (bustsOf([who]) ?? []).map((b) => standing(b, 'home')).filter((x): x is Standing => !!x);
  return <div class="plive-pic" data-cut={who} style={{ backgroundImage: bg.img, backgroundPosition: '50% 30%', backgroundSize: 'cover' }}>
    <People list={list} spots={[{ x: 326, head: 78, face: 150 }]} w={652} h={459} />
  </div>;
}
function Pic({ shot, part, ratio, name }: { shot: Shot; part: LivePart; ratio: number; name: string }) {
  if (!shot.src) return <Stand who={shot.who} part={part} />;
  return <img class="plive-pic" data-cut={shot.src.split('/').pop()!.replace('.webp', '')} src={portraitUrl(shot.src)} alt={`${name} · ${part.title}`} draggable={false} style={{ objectPosition: scenePos(shot.src, ratio) }} />;
}

/** 능력치 줄의 얼굴(DEC-412): 새 그림에서 얼굴만. [그림 크기, 자리] */
const CROP: Record<string, [string, string]> = { T01: ['210%', '44% 15%'], T02: ['196%', '44% 21%'], T03: ['210%', '45% 13%'], T20: ['210%', '47% 28%'] };
const Pin = ({ id }: { id: string }) => CROP[id]
  ? <i class="pin-face" aria-hidden="true" style={{ backgroundImage: cssUrl(takeArt(id)), backgroundSize: CROP[id]![0], backgroundPosition: CROP[id]![1] }} />
  : <i class="pin-face" aria-hidden="true"><FaceCrop id={id} size={52} /></i>;
const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
const PAUSE = 'M6.5 5h3v14h-3zM14.5 5h3v14h-3z', PLAY = 'M7 4.5v15l12-7.5z', SKIP = 'M4.5 5v14l10.5-7zM16.5 5h3v14h-3z';

type Said = { who: string; text: string }[];
/** from · hold: 점심 이야기 앞뒤로 나눠 틀 때 시작하는 때와 멈추는 때(ms). gate: 오전이 끝나 한 번 누르기를 기다리는 때 */
export function PracticeLive({ s, parts, run, close, from: begin = 0, hold = Infinity, gate = Infinity }: { s: GameState; parts: LivePart[]; run: (f: (s: GameState) => unknown) => void; close: () => void; from?: number; hold?: number; gate?: number }) {
  const list = useMemo(() => beats(parts), [parts]), last = list.at(-1)!, full = last.at + last.ms;
  const [t, setT] = useState(begin), [paused, setPaused] = useState(false), over = useRef(false), [passed, setPassed] = useState(false);
  const { ref, box } = useBox<HTMLDivElement>();
  // 연습 중 LINK: 알림은 잠깐, 그 뒤에는 작은 표시. 대화가 열려 있으면 연습 시계가 멈춘다
  const [toast, setToast] = useState<LiveLink>(), [talk, setTalk] = useState('');
  // 직접 본 장면: 그 칸의 끝에서 시간이 멈추고, 답까지 끝나면 이어진다
  const life = pendingLife(s), spot = life?.kind === 'seen' ? sceneSpot(parts, life) : -1;
  const [line, setLine] = useState(1), [kept, setKept] = useState<{ at: number; said: Said }>();
  const sceneAt = spot < 0 ? Infinity : Math.max(...list.filter((b) => b.part === spot).map((b) => b.at + b.ms)) - 1, stop = Math.min(sceneAt, hold - 1, passed ? Infinity : gate - 1);
  const scene = spot >= 0 && t >= sceneAt ? seenView(s) : null, all = !!scene && line >= scene.lines.length;
  const waiting = !scene && !passed && t >= gate - 1;
  const onward = () => {
    if (!scene) return;
    if (!all) setLine(line + 1);
    else if (scene.done) { setKept({ at: stop, said: scene.lines }); run((x) => act.life.seenClose(x)); }
  };
  useEffect(() => { for (const b of list) if (b.shot.src) new Image().src = portraitUrl(b.shot.src); }, [list]);
  useEffect(() => {
    if (paused || talk) return;
    const id = setInterval(() => { if (document.visibilityState !== 'hidden') setT((x) => Math.min(x + TICK, stop)); }, TICK);
    return () => clearInterval(id);
  }, [paused, talk, stop]);
  useEffect(() => {
    if (paused || talk || !scene || all && !scene.done) return;
    const id = setTimeout(onward, lineMs(scene.lines[line - 1]!.text));
    return () => clearTimeout(id);
  }, [paused, talk, scene?.key, scene?.done, line]);
  const finish = () => { if (!over.current) { over.current = true; close(); } };
  // 오전 끝: 어디를 눌러도 오후로. 점심 이야기가 있으면 여기서 닫고 이야기로 간다
  const toNoon = () => { play('tap'); setPassed(true); if (hold !== Infinity) finish(); else { setT(gate); setPaused(false); } };

  const at = Math.max(0, list.filter((b) => b.at <= t).length - 1), beat = list[at]!, part = parts[beat.part]!;
  const mine = list.filter((b) => b.part === beat.part), from = mine[0]!.at, until = mine.at(-1)!.at + mine.at(-1)!.ms;
  const next = parts.find((p) => p.half === 'pm');
  const nameOf = (id: string) => s.members.find((m) => m.id === id)?.name ?? '';
  const clock = part.start + (part.end - part.start) * Math.min(1, (t - from) / (until - from));
  const ratio = box ? box.w / box.h : 652 / 459;

  // 화면에 적힌 시계(10분 단위)가 그 시각이 된 연락. 끝 시각은 그날 밤(시계가 멎은 곳)을 넘지 않는다
  const shown = Math.floor(clock / 10) * 10, now = waiting ? part.end : shown, end = Math.min(Math.max(...parts.map((p) => p.end)), s.phase === 'night' ? s.minute : Infinity);
  const links = liveLinks(s, RULES, now, end), fresh = links.find((l) => !rang(s, l.key));
  useEffect(() => {
    if (toast || talk || !fresh) return;
    setToast(fresh);
    run((x) => markRang(x, fresh.key));
    if (playAlert('receive') && fresh.room !== 'group') playSign(fresh.room);
  }, [fresh?.key, toast, talk]);
  useEffect(() => {
    if (!toast || talk) return;
    const id = setTimeout(() => setToast(undefined), RULES.weekDaily.toastMs);
    return () => clearTimeout(id);
  }, [toast, talk]);
  // 알림이 떠 있거나 대화가 열려 있으면 연습 화면을 닫지 않는다
  useEffect(() => { if (!toast && !talk && (t >= full + END || t >= hold - 1 && gate === Infinity)) finish(); }, [t, toast, talk]);
  const openTalk = (room: string) => { play('tap'); setToast(undefined); setTalk(room); };
  const live: (f: (x: GameState) => unknown) => void = (f) => run((x) => liveAct(x, RULES, now, () => { f(x); }));
  // 대화 창은 화면 시계에서 본 판: 뒤 시각의 말은 아직 안 온 것
  const view: GameState | undefined = talk ? { ...s, minute: now, phase: 'running', inbox: s.inbox.filter((m) => m.day < s.day || m.minute <= now) } : undefined;
  const waits = !!talk && !!s.chat?.threads.some((x) => x.room === talk && x.status === 'wait' && x.kind !== 'call');

  // 지금까지 나온 기록. 두 칸이면 앞 칸의 기록이 위로 밀려 올라간다
  const rows: { key: string; at: number; body: ComponentChildren; cls: string }[] = [];
  parts.forEach((p, i) => {
    const own = list.filter((b) => b.part === i), start = own[0]!.at, done = own.find((b) => b.done)!.at;
    rows.push({ key: i + 'head', at: start, cls: 'head', body: <p><time>{p.half==='eve'?'저녁':TEXT.half[p.half]}</time>{p.title}</p> });
    let when=start+300;
    p.notes.forEach((n,k)=>{
      rows.push({key:i+'note'+k,at:when,cls:n.id?'say':'tell',body:<>
        {n.id&&<SdFace id={n.id} size={34}/>}<p>{n.id&&<b>{nameOf(n.id)}</b>}{n.text}</p></>});
      when+=lineMs(n.text);
    });
    p.result.forEach((r) => {
      rows.push({ key: i + 'end' + r.id, at: done, cls: 'end' + (r.good ? '' : ' bad'), body: <><SdFace id={r.id} size={34} /><p>{nameOf(r.id)} <b>{r.text}</b></p></> });
    });
    const mt = p.rel?.meter;
    if (p.rel && mt) rows.push({ key: i + 'rel', at: done + 700, cls: 'end sync', body: <><SdFace id={p.rel.who[0]!} size={34} />
      <div class="sync-in" role="img" aria-label={`${p.rel.label} ${mt.to} / ${mt.max}, +${p.rel.by}`}><p><span>{p.rel.label}</span><b>{mt.to}</b><small>/ {mt.max}</small><em>+{p.rel.by}</em></p>
        <s style={{ '--a': colorOf(p.rel.who[0]!), '--b': colorOf(p.rel.who[1]!), '--n': mt.max } as never}>{Array.from({ length: mt.max }, (_, k) => <i key={k} class={k >= mt.to ? '' : k >= mt.to - p.rel!.by ? 'new' : 'on'} style={{ '--k': k } as never} />)}</s></div>
      <SdFace id={p.rel.who[1]!} size={34} /></> });
    else if (p.rel) rows.push({ key: i + 'rel', at: done + 700, cls: 'end', body: <>{p.rel.who.map((id) => <SdFace key={id} id={id} size={34} />)}<p>{p.rel.label}</p><span class="gain"><b>+{p.rel.by}</b></span></> });
  });

  const said = (list: Said, key: string) => list.map(({ who, text }, i) => <div key={key + i} class={'plive-row ' + (who === '' ? 'tell' : who === 'manager' ? 'me' : 'say')}>
    {who && who !== 'manager' && <SdFace id={who} size={34} />}<p>{who && who !== 'manager' && <b>{nameOf(who)}</b>}{text}</p></div>);
  // 그 대목의 그림이 있으면 그 그림, 없으면 보던 연습 그림 그대로
  const cut = scene && storyPath('seen/' + scene.lines[Math.min(line, scene.lines.length) - 1]!.cut), cutSrc = cut && hasArt(cut) ? cut : undefined;
  const row = (r: (typeof rows)[number]) => <div key={r.key} class={'plive-row ' + r.cls}>{r.body}</div>;

  return <MemberScreen.Provider value="home"><section class={'plive' + (scene ? ' seen-on' : '') + (waiting ? ' at-noon' : '')} data-live={part.half} data-seen-live={scene?.member} data-beat={at} data-clock={now} aria-label={TEXT.title}>
    <div class="plive-safe">
      <button type="button" class="plive-cam" ref={ref as never} aria-label={TEXT.next} onClick={() => { if (waiting) { toNoon(); return; } if (scene) { onward(); return; } const n = list[at + 1]; if (n) setT(Math.min(n.at, stop)); else if (spot >= 0) setT(stop); else finish(); }}>
        {at > 0 && <Pic key={'was' + (at - 1)} shot={list[at - 1]!.shot} part={parts[list[at - 1]!.part]!} ratio={ratio} name="" />}
        <span class="plive-now" key={at}><Pic shot={beat.shot} part={part} ratio={ratio} name={nameOf(beat.shot.who)} /></span>
        {cutSrc && <span class="plive-now" key={cutSrc}><img class="plive-pic" data-cut={cutSrc.split('/').pop()!.replace('.webp', '')} src={portraitUrl(cutSrc)} alt={`${nameOf(scene!.member)} · ${scene!.title}`} draggable={false} style={{ objectPosition: scenePos(cutSrc, ratio) }} /></span>}
      </button>
      <h2 class="plive-title">{scene?.title ?? part.title}<small>{(scene ? [...new Set([scene.member, scene.with])] : part.people).map(nameOf).join(' · ')}</small></h2>
      <div class="plive-bar">
        {waiting ? <b>{TEXT.amEnd}</b> : <button type="button" onClick={() => setPaused(!paused)} aria-pressed={paused}><Icon d={paused ? PLAY : PAUSE} />{paused ? TEXT.play : TEXT.pause}</button>}
        {!waiting && <time>{clockOf(shown / 60)}</time>}
        <i style={{ '--v': Math.min(1, t / full) } as never}>{parts.slice(1).map((_, i) => <u key={i} style={{ left: `${list.find((b) => b.part === i + 1)!.at / full * 100}%` }} />)}</i>
        {!waiting && <button type="button" data-live-skip onClick={finish}>{TEXT.skip}<Icon d={SKIP} /></button>}
      </div>
      <div class="plive-side">
        <ul class="plive-pin">{part.gains.map((g) => {
          const now = beat.done ? g.from + g.by : g.from, was = gradeMeter(g.from, 0, 0).width, m = gradeMeter(g.from, now - g.from, 1), v = m.grade === m.start ? m.width : 100; // 등급이 오르면 가득 찬 막대(새 등급의 처음으로 줄어 보이지 않게)
          return <li key={beat.part + g.id} data-who={g.id}><Pin id={g.id} /><p><span>{g.label} {gradeStep(now, RULES.notebook.skillGrade).label}</span><b>{num(now)}</b>{beat.done && g.by > 0 && <em>+{num(g.by)}</em>}</p>
            <s style={{ '--c': colorOf(g.id), '--was': was + '%', '--now': v + '%' } as never} /></li>;
        })}</ul>
        <div class="plive-feed" role="log" aria-label={TEXT.log}>
          {rows.filter((r) => r.at <= t && r.at <= (kept?.at ?? Infinity)).map(row)}
          {scene ? said(scene.lines.slice(0, line), 'seen') : kept && said(kept.said, 'seen')}
          {kept && rows.filter((r) => r.at <= t && r.at > kept.at).map(row)}
        </div>
        {waiting && next && <button type="button" class="plive-noon" data-live-noon onClick={toNoon}><small>{clockOf(next.start / 60)} {TEXT.half.pm}</small><b>{next.title}</b><span>{TEXT.noon}</span></button>}
        {all && !scene!.done && <div class="plive-picks">{scene!.choices.map((c) => <button type="button" key={c.id} data-seen-pick={c.id} onClick={() => { play('tap'); setLine(line + 1); run((x) => act.life.seenPick(x, c.id)); }}>{c.label}</button>)}</div>}
      </div>
      {/* 하루 화면의 알림 · 옆에 여는 대화창을 그대로 씀(그 모양이 .df.sun-night에 묶여 있음) */}
      <div class="df sun-night plive-link">
        <div role="status">{toast && !talk && <LinkToast s={s} room={toast.room} text={toast.text} at={toast.at} open={() => openTalk(toast.room)} />}</div>
        {!toast && !talk && !!links.length && <button type="button" class="df-toast plive-unread" data-room={links[0]!.room} aria-label={TEXT.unread.replace('{n}', String(links.length))} style={{ '--c': colorOf(links[0]!.room) }} onClick={() => openTalk(links[0]!.room)}>
          <LinkFace s={s} room={links[0]!.room} /><b>LINK</b><i class="bn">{links.length}</i></button>}
        {view && <><div class="plive-shade" onClick={() => setTalk('')} />
          <aside class="df-talk" aria-label={roomName(s, talk) + ' 대화'}>
            <Room key={talk} s={view} run={live} choose={(inc, opt) => { justAnswered(inc.uid); live((x) => act.choose(x, inc.uid, opt)); }} room={talk} back={() => setTalk('')} openCard={() => {}} openRoom={setTalk} embedded />
            <button type="button" class="df-later" onClick={() => setTalk('')}>{waits ? TEXT.later : TEXT.close}</button>
          </aside></>}
      </div>
    </div>
  </section></MemberScreen.Provider>;
}

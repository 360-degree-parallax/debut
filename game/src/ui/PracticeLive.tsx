// DEC-369 「연습실 라이브」(확정 시안 1, 993×459): 왼쪽은 연습하는 한두 사람의 그림, 오른쪽은 그 사람들의 능력치와 아래에서 올라오는 기록.
// 무엇을 보여 줄지는 practice-live.ts. 여기서는 시간을 흘려 순서대로 그리기만 한다.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { GameState } from '../core/model';
import { given } from '../core/talk';
import TEXT from '../../data/practice-live.json';
import { placeArt } from './DayArc';
import { bustsOf } from './day-arc-art';
import { clockOf } from './day-arc-view';
import { MemberScreen, standing, type Standing } from './member-art';
import { People } from './People';
import { PxCells, PxFace } from './pixel';
import { portraitUrl } from './Face';
import { colorOf } from './WeekBlocks';
import { gradeMeter } from './live-practice';
import { beats, type LivePart, type Shot } from './practice-live';
import { scenePos } from './scene-focus';
import { useBox } from './use-box';
import './practice-live.css';

const TICK = 100, END = 700;
const num = (n: number) => n.toLocaleString('ko-KR', { maximumFractionDigits: 1 });

/** 새 그림이 아직 없는 사람: 그 자리의 배경 앞에 반신으로 */
function Stand({ who, part }: { who: string; part: LivePart }) {
  const bg = placeArt(part.task, part.approach);
  const list = (bustsOf([who]) ?? []).map((b) => standing(b, 'home')).filter((x): x is Standing => !!x);
  return <div class="plive-pic" data-cut={who} style={{ backgroundImage: bg.img, backgroundPosition: '50% 30%', backgroundSize: 'cover' }}>
    <People list={list} spots={[{ x: 326, head: 78, face: 150 }]} w={652} h={459} />
  </div>;
}
function Pic({ shot, part, ratio, name }: { shot: Shot; part: LivePart; ratio: number; name: string }) {
  if (!shot.src) return <Stand who={shot.who} part={part} />;
  return <img class="plive-pic" data-cut={shot.src.split('/').pop()!.replace('.webp', '')} src={portraitUrl(shot.src)} alt={`${name} · ${part.title}`} draggable={false} style={{ objectPosition: scenePos(shot.src, ratio) }} />;
}

export function PracticeLive({ s, parts, close }: { s: GameState; parts: LivePart[]; close: () => void }) {
  const list = useMemo(() => beats(parts), [parts]), last = list.at(-1)!, full = last.at + last.ms;
  const [t, setT] = useState(0), [paused, setPaused] = useState(false), over = useRef(false);
  const { ref, box } = useBox<HTMLDivElement>();
  useEffect(() => { for (const b of list) if (b.shot.src) new Image().src = portraitUrl(b.shot.src); }, [list]);
  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => { if (document.visibilityState !== 'hidden') setT((x) => x + TICK); }, TICK);
    return () => clearInterval(id);
  }, [paused]);
  const finish = () => { if (!over.current) { over.current = true; close(); } };
  useEffect(() => { if (t >= full + END) finish(); }, [t]);

  const at = Math.max(0, list.filter((b) => b.at <= t).length - 1), beat = list[at]!, part = parts[beat.part]!;
  const mine = list.filter((b) => b.part === beat.part), from = mine[0]!.at, until = mine.at(-1)!.at + mine.at(-1)!.ms;
  const nameOf = (id: string) => given(s.members.find((m) => m.id === id)?.name ?? '');
  const clock = part.start + (part.end - part.start) * Math.min(1, (t - from) / (until - from));
  const ratio = box ? box.w / box.h : 652 / 459;

  // 지금까지 나온 기록. 두 칸이면 앞 칸의 기록이 위로 밀려 올라간다
  const rows: { key: string; at: number; body: ComponentChildren; cls: string; color?: string }[] = [];
  parts.forEach((p, i) => {
    const own = list.filter((b) => b.part === i), start = own[0]!.at, done = own.find((b) => b.done)!.at;
    rows.push({ key: i + 'head', at: start, cls: 'head', body: <p><time>{TEXT.half[p.half]}</time>{p.title}</p> });
    p.notes.forEach((n, k) => rows.push({ key: i + 'note' + n.id, at: start + (done - start) * (k + 1) / (p.notes.length + 1), cls: 'say', body: <><PxFace id={n.id} /><p><b>{nameOf(n.id)}</b>{n.text}</p></> }));
    p.result.forEach((r) => {
      const g = p.gains.find((x) => x.id === r.id);
      rows.push({ key: i + 'end' + r.id, at: done, cls: 'end' + (r.good ? '' : ' bad'), color: colorOf(r.id), body: <><PxFace id={r.id} /><p>{nameOf(r.id)} <b>{r.text}</b></p>
        {g && g.by > 0 && <span class="gain">{g.label} {num(g.from)} <b>{num(g.from + g.by)}</b></span>}</> });
    });
    if (p.rel) rows.push({ key: i + 'rel', at: done + 700, cls: 'end', color: '#a673ff', body: <>{p.rel.who.map((id) => <PxFace key={id} id={id} />)}<p>{p.rel.label}</p><span class="gain"><b>+{p.rel.by}</b></span></> });
  });

  return <MemberScreen.Provider value="home"><section class="plive" data-live={part.half} data-beat={at} aria-label={TEXT.title}>
    <div class="plive-safe">
      <button type="button" class="plive-cam" ref={ref as never} aria-label={TEXT.next} onClick={() => { const n = list[at + 1]; if (n) setT(n.at); else finish(); }}>
        {at > 0 && <Pic key={'was' + (at - 1)} shot={list[at - 1]!.shot} part={parts[list[at - 1]!.part]!} ratio={ratio} name="" />}
        <span class="plive-now" key={at}><Pic shot={beat.shot} part={part} ratio={ratio} name={nameOf(beat.shot.who)} /></span>
      </button>
      <h2 class="plive-title">{part.title}<small>{part.people.map(nameOf).join(' · ')}</small></h2>
      <div class="plive-bar">
        <button type="button" onClick={() => setPaused(!paused)} aria-pressed={paused}>{paused ? TEXT.play : TEXT.pause}</button>
        <time>{clockOf(Math.floor(clock / 10) * 10 / 60)}</time>
        <i style={{ '--v': Math.min(1, t / full) } as never}>{parts.slice(1).map((_, i) => <u key={i} style={{ left: `${list.find((b) => b.part === i + 1)!.at / full * 100}%` }} />)}</i>
        <button type="button" data-live-skip onClick={finish}>{TEXT.skip}</button>
      </div>
      <div class="plive-side">
        <ul class="plive-pin">{part.gains.map((g) => {
          const m = gradeMeter(g.from, g.by, beat.done ? 1 : 0), v = m.grade === m.start ? m.width / 100 : 1; // 등급이 오르면 가득 찬 막대(새 등급의 처음으로 줄어 보이지 않게)
          return <li key={beat.part + g.id} data-who={g.id}><PxFace id={g.id} on={beat.shot.who === g.id} /><span>{g.label}</span><PxCells v={v} n={8} w={4} h={5} color={colorOf(g.id)} />
            <b>{num(beat.done ? g.from + g.by : g.from)}</b><em>{beat.done && g.by > 0 ? `+${num(g.by)}` : ''}</em></li>;
        })}</ul>
        <div class="plive-feed" role="log" aria-label={TEXT.log}>{rows.filter((r) => r.at <= t).map((r) => <div key={r.key} class={'plive-row ' + r.cls} style={r.color ? { '--c': r.color } as never : undefined}>{r.body}</div>)}</div>
      </div>
    </div>
  </section></MemberScreen.Provider>;
}

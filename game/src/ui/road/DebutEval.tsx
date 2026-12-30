import { background } from '../backgrounds';
// DEC-219 ③ 무대 5분 전(시안 ZC3x) → ④ 데뷔 평가(시안 ZB3x). 판정은 엔진에서 끝난 값을 그대로 보여 주기만 함.
import { crowdPoints } from '../../core/crowd';
import { useEffect, useRef, useState } from 'preact/hooks';
import openingJson from '../../../data/opening.json';
import ST from '../../../data/studio.json';
import type { EvalScene, GameState } from '../../core/model';
import { MORNING, evalView } from '../../core/morning';
import { openEval } from '../../core/opening';
import { points } from '../../core/points';
import { PRESSURE_TEXT } from '../../core/pressure-state';
import { ROAD, songSlots, weakAxis } from '../../core/road';
import { FW } from '../../core/firstweek';
import { act, R } from '../../game';
import { render } from '../../text/josa';
import { portraitUrl } from '../Face';
import { CEO_FACE } from '../new-art';
import { Stamp } from '../Stamp';
import { gateName } from '../ReadyRing';
import { play } from '../sfx';
import { playJingle } from '../jingle';
import { evalJingle } from '../jingle-map';
import { useTension } from '../tension';
import { Stage, art } from '../meet/Stage';
import { Half } from '../meet/Half';
import { STAND_Z, Sticks, Track, color, midOf, slotName, standAt } from './Track';
import { sceneArt } from '../scene-art';

const LINES = (openingJson as unknown as { lines: Record<'debutFail' | 'debutShort', string> }).lines;
export const STEP_MS = 1500;
type Run = (f: (s: GameState) => unknown) => void;
/** 평가장 · 통과 무대 배경(사람 없는 장소 그림) */
const PLACE = { room: 'scene/portrait/backstage.webp', stage: 'scene/portrait/monthly-stage.webp' };
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function Backstage({ s, run, name, done }: { s: GameState; run: Run; name: string; done: () => void }) {
  const [sat, setSat] = useState<string | null>(null);
  const T = ROAD.backstage;
  const m = s.members.find((x) => x.id === sat);
  const before = (id: string) => (T.before as Record<string, string>)[id] ?? ST.exam.find((x) => x.id === id)?.before;
  return (
    <Stage room label={name} kind="road-back" attrs={{ 'data-eval-phase': 'backstage' }} bg={`linear-gradient(#120c2400 40%, #120c2466 55%, #120c24f2 90%), ${art(background('BG36-01'))} 50% 0 / cover`}>
      <p class="rd-rec"><i />{T.tag}</p>
      <div class="rd-bottom back">
        {!m ? <>
          <h2 class="rd-ask">{T.ask}</h2>
          <div class="rd-pick">
            {s.members.map((x) => <button key={x.id} type="button" class="rd-pill" data-sit={x.id}
              onClick={() => { run((g) => act.road.sit(g, x.id)); setSat(x.id); }}>{x.name.slice(-2)}</button>)}
          </div>
        </> : <>
          <p class="rd-said"><b style={{ color: color(m.id) }}>{m.name}</b>{before(m.id) ?? render(T.other, { 이름: m.name })}</p>
          <p class="rd-up" role="status">{render(T.up, { 이름: m.name, n: String(R.opening.evalFirst.motivation) })}</p>
          <button type="button" class="m-go" data-go onClick={done}>{T.go}</button>
        </>}
      </div>
    </Stage>
  );
}

function Ticker({ at, next }: { at: number; next: () => void }) {
  useEffect(() => { const t = setTimeout(next, STEP_MS); return () => clearTimeout(t); }, [at]);
  return null;
}

export function DebutEval({ s, e, run }: { s: GameState; e: EvalScene; run: Run }) {
  const [back, setBack] = useState(e.sat === undefined);
  const [step, setStep] = useState(0);
  const [over, setOver] = useState(calm);
  const [details, setDetails] = useState(false);
  const sound = useRef(false), confirmed = useRef(false);
  const v = evalView(e);
  const slots = songSlots(s);
  const axis = weakAxis(s);
  const skillShort = e.avg < e.target;
  const popShort = !!e.stage && !e.stage.pass;
  const weak = !v.pass && skillShort ? slots.find((x) => x.axis === axis) ?? null : null;
  const stop = weak ? slots.indexOf(weak) : slots.length - 1;
  const at = Math.min(step, stop);
  const next = () => (at >= stop ? setOver(true) : setStep(at + 1));
  const result = !back && over;
  useTension(!back && !over && at === stop ? 'build' : null, STEP_MS);

  useEffect(() => {
    if (!result || sound.current) return;
    sound.current = true;
    if (!playJingle(evalJingle(v.pass))) play(v.pass ? 'great' : 'fail');
  }, [result]);

  if (back) return <Backstage s={s} run={run} name={v.name} done={() => setBack(false)} />;

  const T = ROAD.eval;
  const pt = (v: number) => points(v, R).toLocaleString('ko-KR');
  const popPt = (v: number) => crowdPoints(v, 'popularity', R).toLocaleString('ko-KR');
  const need = pt(e.target);
  if (!over) {
    const slot = slots[at]!, m = s.members.find((x) => x.id === slot.member);
    const part = (at + 1) / (stop + 1); // 마지막 칸에서 정확히 엔진 값
    const top1 = Math.max(e.target, e.avg) * 1.08;
    const skill = e.avg * part;
    const pop = e.stage ? e.stage.value * part : 0, top2 = e.stage ? Math.max(e.stage.target, e.stage.value) * 1.08 : 1;
    const rest = s.members.filter((x) => x.id !== slot.member).slice(0, 3);
    return (
      <Stage room label={v.name} kind="road-eval" attrs={{ 'data-eval-phase': 'intro', 'data-at': String(at) }} bg={`linear-gradient(#1d1140b0, #120c24e6 75%), linear-gradient(#5b3fb8, #5b3fb8), ${art(PLACE.room)} center / cover`}>
        <Ticker at={at} next={next} />
        {rest.map((x, i) => <div key={x.id} class="rd-back" style={{ left: `${i * 12.3}%` }}><Half id={x.id} z={1.2} y={38} /></div>)}
        {m && <div key={m.id + at} class="rd-singer center" style={{ '--c': color(m.id) } as never}><i class="rd-cone" aria-hidden="true" /><Half id={m.id} z={0.86} y={29} /></div>}
        <Sticks ratio={e.stage ? pop / Math.max(1, e.stage.target) : part} />
        <button type="button" class="rd-next" data-next aria-label={T.next} onClick={next} />
        <div class="rd-stats">
          <p class="rd-partname">{slotName(s, slot.key)}</p>
          <h2 class="rd-name">{m?.name}</h2>
          <p class="rd-stat"><span>{T.skill}</span><b>{pt(skill)}</b></p>
          <span class="rd-bar" style={{ '--c': '#a26bff' } as never}><span><i style={{ width: `${(skill / top1) * 100}%` }} /></span><u style={{ left: `${(e.target / top1) * 100}%` }} /></span>
          {e.stage && <>
            <p class="rd-stat pop"><span>{T.pop}</span><b>{popPt(pop)}</b></p>
            <span class="rd-bar" style={{ '--c': '#ffc4f0' } as never}><span><i style={{ width: `${(pop / top2) * 100}%` }} /></span><u style={{ left: `${(e.stage.target / top2) * 100}%` }} /></span>
          </>}
        </div>
        <div class="rd-bottom"><Track s={s} slots={slots} p={midOf(slots, at)} head /></div>
        <button type="button" class="m-chip rd-skip" data-skip onClick={() => setOver(true)}>{T.skip}</button>
      </Stage>
    );
  }

  const ext = v.extension;
  const prev = (s.opening?.evals ?? []).filter((x) => x.debut && x.day < e.day).at(-1);
  const moved = prev && prev.target !== e.target ? render(T.moved, { n: pt(prev.target), m: need }) : null;
  const movedPop = prev?.stage && e.stage && prev.stage.target !== e.stage.target ? `${PRESSURE_TEXT.evalStage.label} ${render(T.moved, { n: popPt(prev.stage.target), m: popPt(e.stage.target) })}` : null;
  const ceo = v.pass || !ext ? v.ceoLine.text : ext.short > 0 ? LINES.debutShort.replace('{n}', pt(ext.short)) : ext.stage ? PRESSURE_TEXT.evalStage.fail : LINES.debutFail;
  // 못 채운 조건(DEC-416). 점수 · 인기와 같은 줄에 모자란 것만 적는다
  const missed = v.pass ? [] : (e.gates ?? []).filter((g) => !g.ok);
  const todo = v.pass ? [] : [
    ...(weak ? [render(T.weak, { 축: slotName(s, weak.key) })!] : []),
    ...(popShort ? [T.seats, ...(PRESSURE_TEXT.evalStage.how ? [PRESSURE_TEXT.evalStage.how] : [])] : []),
    ...(missed.length ? [render(T.gate, { 축: missed.map((g) => gateName(g.id)).join(' · ') })!] : []),
  ];
  const confirm = () => {
    if (confirmed.current) return;
    confirmed.current = true;
    run((x) => { const now = openEval(x); if (now?.day === e.day && now.step === e.step && now.debut) act.closeEval(x); });
  };
  const ratio = e.stage ? Math.min(1, e.stage.value / Math.max(1, e.stage.target)) : 1;
  const values = <>
    <span>{T.skill} <b class={skillShort ? 'bad' : ''}>{pt(e.avg)}</b> / {need}</span>
    {e.stage && <span>{T.pop} <b class={popShort ? 'bad' : ''}>{popPt(e.stage.value)}</b> / {popPt(e.stage.target)}</span>}
    {missed.map((g) => { const n = (x: number) => g.id === 'stamina' ? Math.floor(x) : points(x, R); return <span key={g.id}>{gateName(g.id)} <b class="bad">{Math.min(n(g.value), n(g.target) - 1).toLocaleString('ko-KR')}</b> / {n(g.target).toLocaleString('ko-KR')}</span>; })}
  </>;
  const movedLine = [moved, movedPop].filter(Boolean).join(' · ');
  // 통과: 월말 평가 통과처럼 네 명이 밝게 서고 도장 → 노래 줄이 차례로 켜짐. 미달: 어둡게, 멈춘 곳과 맡은 사람만 밝게
  const bg = v.pass
    ? `linear-gradient(#120c2440, #120c2466 55%, #120c24f4 90%), ${art(PLACE.stage)} 50% 30% / cover`
    : `linear-gradient(#120c24b8, #120c24f4 80%), linear-gradient(#5b3fb8, #5b3fb8), ${art(PLACE.room)} center / cover`;
  const miss = v.pass ? '' : (weak ? ' miss-song' : '') + (popShort ? ' miss-seats' : '');
  const men = s.members.map((x) => x.id);
  return (
    <Stage room label={v.name} kind={'road-result' + (v.pass ? ' pass' : ' fail' + miss)} attrs={{ 'data-eval-phase': 'result' }} bg={bg}>
      {men.map((id, i) => <div key={id} class={'rd-stand' + (!v.pass && weak?.member !== id ? ' dim' : '') + (!v.pass && weak?.member === id ? ' lit' : '')} data-stand={id} style={{ ...standAt(i, men.length), '--c': color(id) } as never}>
        {(v.pass || weak?.member === id) && <i class="rd-cone" aria-hidden="true" />}
        <Half id={id} z={STAND_Z(men.length, 0.25)} y={v.pass ? 39 : 45} />
      </div>)}
      <Sticks ratio={v.pass ? 1 : ratio < 1 ? ratio : 0.15} label={popShort && !v.pass ? T.empty : undefined} />
      <div class="rd-stampbox"><Stamp kind={v.pass ? 'ok' : 'no'} class="evs-stamp">{v.stamp}</Stamp></div>
      <h2 class="rd-days">{ext ? ext.days : v.name}</h2>
      <div class="rd-ceo">
        <span class="rd-face"><img src={portraitUrl(CEO_FACE)} alt={FW.roles.ceo ?? ''} /></span>
        <div>
          <p class="rd-line"><b>{FW.roles.ceo}</b>{ceo}</p>
          <p class="rd-values">{values}{movedLine && <span class="rd-moved">{movedLine}</span>}</p>
        </div>
      </div>
      <div class="rd-bottom result">
        <Track s={s} slots={slots} p={weak ? midOf(slots, stop) : 1} weak={weak?.key} head />
        <div class="rd-foot">
          {todo.length > 0 && <p class="rd-todo"><span>{T.todo}</span> <b>{todo.join(' · ')}</b></p>}
          <button type="button" class="m-chip evs-secondary" aria-expanded={details} aria-controls={details ? 'eval-detail' : undefined} onClick={() => setDetails(!details)}>{details ? '근거 닫기' : '근거 보기'}</button>
          <button type="button" class="m-go evs-primary" onClick={confirm}>{MORNING.eval.ok}</button>
        </div>
      </div>
      {details && <div class="rd-details evs-details" id="eval-detail">
        <dl class="evs-rows">
          {v.rows.map((r, i) => <div key={r.label}><dt>{r.label}</dt><dd>{i < 2 ? pt(Number(r.value)) : r.value}</dd></div>)}
        </dl>
        {v.drill && <p><b>{v.drill.head}</b> {v.drill.text}</p>}
        {(() => { const x = ST.exam.find((q) => q.id === (e.sat ?? s.members[0]?.id)); const who = s.members.find((m) => m.id === x?.id); return x && who ? <p><b>{who.name}</b>　{v.pass ? x.pass : x.fail}</p> : null; })()}
      </div>}
    </Stage>
  );
}

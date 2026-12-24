// DEC-219 ③ 무대 5분 전(시안 ZC3x) → ④ 데뷔 평가(시안 ZB3x). 판정은 엔진에서 끝난 값을 그대로 보여 주기만 함.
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
import { play } from '../sfx';
import { playJingle } from '../jingle';
import { evalJingle } from '../jingle-map';
import { useTension } from '../tension';
import { Stage, art, low, top } from '../meet/Stage';
import { asMember, memberBg } from '../member-art';
import { Track, big, color, midOf, slotName } from './Track';
import { sceneArt } from '../scene-art';
import { isScene } from '../scene-focus';

const LINES = (openingJson as unknown as { lines: Record<'debutFail' | 'debutShort', string> }).lines;
export const STEP_MS = 1500;
type Run = (f: (s: GameState) => unknown) => void;
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function Backstage({ s, run, name, done }: { s: GameState; run: Run; name: string; done: () => void }) {
  const [sat, setSat] = useState<string | null>(null);
  const T = ROAD.backstage;
  const m = s.members.find((x) => x.id === sat);
  const before = (id: string) => (T.before as Record<string, string>)[id] ?? ST.exam.find((x) => x.id === id)?.before;
  return (
    <Stage label={name} kind="road-back" attrs={{ 'data-eval-phase': 'backstage' }} bg={`linear-gradient(#120c2470, #120c2400 36%, #120c2400 50%, #120c24f4 88%), ${art(sceneArt(ROAD.art.backstage))} 50% 30% / cover`}>
      {['tl', 'tr', 'bl', 'br'].map((c) => <i key={c} class={'rd-br ' + c} aria-hidden="true" />)}
      <p class="rd-rec" style={top(66, 22)}><i />{T.tag}</p>
      {!m ? <>
        <h2 class="rd-h1 center" style={top(0, 318, 993)}>{T.ask}</h2>
        <div class="rd-pick" style={top(40, 382, 913, 52)}>
          {s.members.map((x) => <button key={x.id} type="button" class="rd-pill" data-sit={x.id} style={{ '--c': color(x.id) } as never}
            onClick={() => { run((g) => act.road.sit(g, x.id)); setSat(x.id); }}>{x.name.slice(-2)}</button>)}
        </div>
      </> : <>
        <p class="rd-bubble" style={top(150, 262, 693)}><b>{m.name}</b>{before(m.id) ?? render(T.other, { 이름: m.name })}</p>
        <p class="rd-up" role="status" style={top(0, 356, 993)}>{render(T.up, { 이름: m.name, n: String(R.opening.evalFirst.motivation) })}</p>
        <button type="button" class="m-go" data-go style={low(391, 398, 50, 210)} onClick={done}>{T.go}</button>
      </>}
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
  const need = pt(e.target);
  if (!over) {
    const slot = slots[at]!, m = s.members.find((x) => x.id === slot.member);
    const part = (at + 1) / (stop + 1); // 마지막 칸에서 정확히 엔진 값
    const top1 = Math.max(e.target, e.avg) * 1.08;
    const skill = e.avg * part;
    const pop = e.stage ? e.stage.value * part : 0, top2 = e.stage ? Math.max(e.stage.target, e.stage.value) * 1.08 : 1;
    return (
      <Stage label={v.name} kind="road-eval" attrs={{ 'data-eval-phase': 'intro', 'data-at': String(at) }} bg={`linear-gradient(90deg, ${color(slot.member)}55, #120c24 62%), linear-gradient(#120c24b0, #120c24f0), ${art(ROAD.art.takeBg)} center / cover`}>
        <Ticker at={at} next={next} />
        {m && <div key={m.id + at} class="rd-cut" style={{ ...top(0, 0, 560, 459), backgroundImage: art(big(m.id)), ...memberBg(asMember(big(m.id)), 'chest'), ...(isScene(big(m.id)) && { backgroundPosition: '30% 0%' }) }} aria-hidden="true" />}
        <button type="button" class="rd-next" data-next aria-label={T.next} style={top(0, 0, 993, 386)} onClick={next} />
        <p class="rd-partname" style={top(560, 24)}>{slotName(s, slot.key)}</p>
        <h2 class="rd-name" style={top(560, 60, 396)}>{m?.name}</h2>
        <p class="rd-stat" style={top(560, 122, 392)}><span>{T.skill}</span><b>{pt(skill)}</b></p>
        <span class="rd-bar" style={{ ...top(560, 188, 392, 16), '--c': '#a26bff' } as never}><i style={{ width: `${(skill / top1) * 100}%` }} /><u style={{ left: `${(e.target / top1) * 100}%` }} /></span>
        {e.stage && <>
          <p class="rd-stat pop" style={top(560, 214, 130)}><span>{T.pop}</span><b>{Math.round(pop)}</b></p>
          <span class="rd-bar" style={{ ...top(690, 232, 262, 12), '--c': '#ffc4f0' } as never}><i style={{ width: `${(pop / top2) * 100}%` }} /><u style={{ left: `${(e.stage.target / top2) * 100}%` }} /></span>
        </>}
        <Track s={s} slots={slots} y={318} h={66} p={midOf(slots, at)} head />
        <button type="button" class="m-chip" data-skip style={top(806, 6)} onClick={() => setOver(true)}>{T.skip}</button>
      </Stage>
    );
  }

  const ext = v.extension;
  const prev = (s.opening?.evals ?? []).filter((x) => x.debut && x.day < e.day).at(-1);
  const moved = prev && prev.target !== e.target ? render(T.moved, { n: pt(prev.target), m: need }) : null;
  const movedPop = prev?.stage && e.stage && prev.stage.target !== e.stage.target ? `${PRESSURE_TEXT.evalStage.label} ${render(T.moved, { n: String(prev.stage.target), m: String(e.stage.target) })}` : null;
  const ceo = v.pass || !ext ? v.ceoLine.text : ext.short > 0 ? LINES.debutShort.replace('{n}', pt(ext.short)) : ext.stage ? PRESSURE_TEXT.evalStage.fail : LINES.debutFail;
  const todo = v.pass ? [] : [
    ...(weak ? [render(T.weak, { 축: slotName(s, weak.key) })!] : []),
    ...(popShort ? [T.seats, ...(PRESSURE_TEXT.evalStage.how ? [PRESSURE_TEXT.evalStage.how] : [])] : []),
  ];
  const confirm = () => {
    if (confirmed.current) return;
    confirmed.current = true;
    run((x) => { const now = openEval(x); if (now?.day === e.day && now.step === e.step && now.debut) act.closeEval(x); });
  };
  const ratio = e.stage ? Math.min(1, e.stage.value / Math.max(1, e.stage.target)) : 1;
  const values = <>
    <span>{T.skill} <b class={skillShort ? 'bad' : ''}>{pt(e.avg)}</b> / {need}</span>
    {e.stage && <span>{T.pop} <b class={popShort ? 'bad' : ''}>{e.stage.value}</b> / {e.stage.target}</span>}
  </>;
  const movedLine = [moved, movedPop].filter(Boolean).join(' · ');
  // 통과: 네 명을 밝게 크게(위쪽은 비움), 도장 → 노래 줄이 차례로 켜짐. 미달: 어둡게, 멈춘 곳만 밝게
  const bg = v.pass
    ? `linear-gradient(#120c2466, #120c2466 56%, #120c24f2 84%), ${art(ROAD.art.showcase.success)} center / cover`
    : `linear-gradient(#120c24d9, #120c24f6 70%), ${art(sceneArt(ROAD.art.backstage))} 50% 25% / cover`;
  const miss = v.pass ? '' : (weak ? ' miss-song' : '') + (popShort ? ' miss-seats' : '');
  return (
    <Stage label={v.name} kind={'road-result' + (v.pass ? ' pass' : ' fail' + miss)} attrs={{ 'data-eval-phase': 'result' }} bg={bg}>
      {v.pass && <i class="rd-fit" style={{ ...top(150, 0, 693, 459), backgroundImage: `linear-gradient(transparent 62%, #120c24 96%), ${art(ROAD.art.showcase.success)}` }} aria-hidden="true" />}
      <h2 class="rd-h1" style={top(40, 16, 600)}>{ext ? ext.days : v.name}</h2>
      <div style={v.pass ? top(832, 10, 124, 124) : top(808, 14, 140, 140)} class="rd-stampbox"><Stamp kind={v.pass ? 'ok' : 'no'} class="evs-stamp">{v.stamp}</Stamp></div>
      {v.pass ? <>
        <p class="rd-values plate" style={top(40, 62)}>{values}{movedLine && <span class="rd-moved">{movedLine}</span>}</p>
        <span class="rd-face ceo" style={low(204, 392, 56, 56)}><img src={portraitUrl(CEO_FACE)} alt={FW.roles.ceo ?? ''} /></span>
        <p class="rd-bubble left" style={low(270, 392, 56, 452)}><b>{FW.roles.ceo}</b>{ceo}</p>
      </> : <>
        <span class="rd-face ceo" style={top(40, 76, 76, 76)}><img src={portraitUrl(CEO_FACE)} alt={FW.roles.ceo ?? ''} /></span>
        <p class="rd-bubble left" style={top(128, 70, 668)}><b>{FW.roles.ceo}</b>{ceo}</p>
        <p class="rd-values" style={top(40, 178, 750)}>{values}</p>
        <div class="rd-todo" style={top(40, 210, popShort ? 540 : 913)}>
          <p><b>{T.todo}</b>　{todo.join(' · ')}</p>
          {movedLine && <p class="rd-moved">{movedLine}</p>}
        </div>
      </>}
      {popShort && !v.pass && <div class="rd-seats mini" style={top(596, 186, 357, 84)} role="img" aria-label={T.empty}>
        {Array.from({ length: 22 }, (_, i) => <i key={i} class={(i * 7) % 22 < Math.min(21, Math.round(ratio * 22)) ? 'on' : ''} />)}
      </div>}
      <Track s={s} slots={slots} y={v.pass ? 306 : 292} h={v.pass ? 48 : 60} p={weak ? midOf(slots, stop) : 1} weak={weak?.key} head />
      {details && <div class="rd-details evs-details" id="eval-detail" style={low(40, 96, 290, 560)}>
        <dl class="evs-rows">
          {v.rows.map((r, i) => <div key={r.label}><dt>{r.label}</dt><dd>{i < 2 ? pt(Number(r.value)) : r.value}</dd></div>)}
        </dl>
        {v.drill && <p><b>{v.drill.head}</b> {v.drill.text}</p>}
        {(() => { const x = ST.exam.find((q) => q.id === (e.sat ?? s.members[0]?.id)); const who = s.members.find((m) => m.id === x?.id); return x && who ? <p><b>{who.name}</b>　{v.pass ? x.pass : x.fail}</p> : null; })()}
      </div>}
      <button type="button" class="m-chip evs-secondary" aria-expanded={details} aria-controls={details ? 'eval-detail' : undefined} style={low(40, 396, 50, 150)} onClick={() => setDetails(!details)}>{details ? '근거 닫기' : '근거 보기'}</button>
      <button type="button" class="m-go evs-primary" style={low(736, 394, 54, 217)} onClick={confirm}>{MORNING.eval.ok}</button>
    </Stage>
  );
}

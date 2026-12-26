import { crowdPoints } from '../core/crowd';
import { evaluationCut } from './StoryArt';
import { MonthEval } from './MonthEval';
import { DebutEval } from './road/DebutEval';
import ST from '../../data/studio.json';
import { points } from '../core/points';
import { vnClock } from './vn-logic';
import { useEffect, useRef, useState } from 'preact/hooks';
import openingJson from '../../data/opening.json';
import { MORNING, evalView } from '../core/morning';
import type { EvalScene as EvalEvent, GameState } from '../core/model';
import { openEval, stageNeed } from '../core/opening';
import { PRESSURE_TEXT } from '../core/pressure-state';
import { act, R } from '../game';
import { hasArt } from '../art';
import { FW } from '../core/firstweek';
import { VnStage } from './VnStage';
import { play } from './sfx';
import { playJingle } from './jingle';
import { evalJingle } from './jingle-map';
import { useTension } from './tension';
import './eval-scene.css';
import { OFFICE_BG } from './new-art';

const LINES = (openingJson as unknown as { lines: Record<'debutFail' | 'debutShort', string> }).lines;
type Run = (f: (s: GameState) => unknown) => void;
type Phase = 'intro' | 'result' | 'extension';

export function EvalScene({ s, run }: { s: GameState; run: Run }) {
  const e = openEval(s);
  if (!e) return null;
  // 첫째 · 둘째 월말 평가만 새 화면(DEC-205). 데뷔 평가 · 화면 값이 없는 기록은 아래 화면 그대로.
  if (!e.debut && e.month?.members.length) return <MonthEval key={`${e.day}:${e.step}`} s={s} e={{ ...e, month: e.month }} run={run}/>;
  // 데뷔 평가: 무대 5분 전 → 노래 줄 평가(DEC-219)
  if (e.debut) return <DebutEval key={`${e.day}:${e.step}`} s={s} e={e} run={run}/>;
  return <Evaluation key={`${e.day}:${e.step}:${e.debut}`} s={s} e={e} run={run}/>;
}

function Evaluation({ s, e, run }: { s: GameState; e: EvalEvent; run: Run }) {
  const [phase, setPhase] = useState<Phase>('intro');
  const [details, setDetails] = useState(false);
  const soundPlayed = useRef(false);
  const confirmed = useRef(false);
  const resultLabel = useRef<HTMLDivElement>(null);
  const v = evalView(e);
  const ext = v.extension;
  const shot = evaluationCut(s.members.map(m => m.id), e.debut, v.pass, v.ceoLine.kind === 'pass');
  const reaction = ST.exam[(e.step + (v.pass ? 0 : 1)) % ST.exam.length];
  const speaker = s.members.find(m => m.id === reaction?.id);
  const scene = OFFICE_BG;
  const later = !e.debut && s.company.debutDay == null ? stageNeed(s, R) : null;
  const how = (later && !later.pass) || (e.debut && e.stage && !e.stage.pass) ? PRESSURE_TEXT.evalStage.how ?? '' : '';
  const numbers = v.rows.map((r, i) => ({ ...r, value: i < 2 ? points(Number(r.value), R) : r.value }));
  useTension(phase === 'intro' ? 'build' : null);
  const reveal = () => setPhase(p => p === 'intro' ? 'result' : p);
  const showExtension = () => { setDetails(false); setPhase('extension'); };

  useEffect(() => {
    if (phase === 'intro') return;
    if (!soundPlayed.current) {
      soundPlayed.current = true;
      if (!playJingle(evalJingle(v.pass))) play(v.pass ? 'great' : 'fail');
    }
    resultLabel.current?.focus({ preventScroll: true });
  }, [phase, v.pass]);

  function confirm() {
    if (confirmed.current || phase === 'intro' || (ext && phase !== 'extension')) return;
    confirmed.current = true;
    run(x => {
      const next = openEval(x);
      if (next?.day === e.day && next.step === e.step && next.debut === e.debut) act.closeEval(x);
    });
  }

  const extensionLine = ext && phase === 'extension' ? {
    // 도장은 먼저 공개하고, 실제로 연장될 때만 안내 장면을 펼친다.
    storyCut: shot === 'delay' ? 'extend' : undefined,
    who: 'ceo', name: FW.roles.ceo ?? '',
    text: ext.short > 0 ? LINES.debutShort.replace('{n}', String(points(ext.short, R))) : ext.stage ? PRESSURE_TEXT.evalStage.fail : LINES.debutFail,
  } : null;
  return (
    <VnStage state={s} fixedOutfit="eval"
      class="eval-cinema"
      attrs={{ 'data-eval-phase': phase, ...(!e.debut ? { 'data-monthly': String(e.step) } : {}) }}
      label={v.name}
      modal="wide"
      bg={hasArt(scene) ? scene : null}
      art={v.pass ? 'eval/pass' : 'eval/fail'}
      chapter={v.name}
      clock={vnClock(s)}
      cast={[{ id: 'ceo', kind: 'npc' }]}
      // 평가 전용 통과 CG는 아직 없다. 데뷔 통과는 기존 대표 장면을 유지한다.
      lines={[
        { storyCut: e.debut && phase === 'intro' ? undefined : shot, who: 'ceo', name: FW.roles.ceo ?? '', text: v.ceoLine.text },
        ...(extensionLine ? [extensionLine] : []),
      ]}
      onSkip={phase === 'intro' ? reveal : undefined}
      choices={phase === 'intro' ? (
        <div class="evs-intro">
          <button type="button" class="evs-primary" onClick={reveal}>{e.debut ? '결과 보기' : '평가 결과 보기'} <span aria-hidden="true">›</span></button>
        </div>
      ) : (
        <div class="evs">
          {details && <div class="evs-details" id="eval-detail" aria-label="평가 근거">
            <dl class="evs-rows">
              {numbers.map(r => <div key={r.label}><dt>{r.label}</dt><dd>{r.value}</dd></div>)}
              {later && <div><dt>{PRESSURE_TEXT.evalStage.later}</dt><dd>{crowdPoints(later.value, 'popularity', R)} / {crowdPoints(later.target, 'popularity', R)}</dd></div>}
            </dl>
            {how && <p class="evs-ext">{how}</p>}
            {ext && <p class="evs-ext"><b>{ext.head}</b> {ext.days}</p>}
            {v.drill && <p class="evs-ext"><b>{v.drill.head}</b> {v.drill.text}</p>}
            {speaker && reaction && <p class="evs-ext"><b>{speaker.name}</b>　{v.pass ? reaction.pass : reaction.fail}</p>}
          </div>}
          <div class="evs-bar">
            <div class="evs-summary" role="status" tabIndex={-1} ref={resultLabel}>
              <b class={`evs-stamp${v.pass ? ' foil-frame' : ' is-fail'}`}>{v.stamp}</b>
              <div class="evs-values">
                <span>팀 평균 <b>{numbers[1]?.value}</b> / 기준 <b>{numbers[0]?.value}</b></span>
                {e.debut && e.stage && <small>인기 <b>{crowdPoints(e.stage.value, 'popularity', R)}</b> / 기준 <b>{crowdPoints(e.stage.target, 'popularity', R)}</b></small>}
                {phase === 'extension' && ext && <small>{ext.head} · {ext.days}</small>}
              </div>
            </div>
            <button type="button" class="evs-secondary" aria-expanded={details} aria-controls={details ? 'eval-detail' : undefined} onClick={() => setDetails(v => !v)}>{details ? '근거 닫기' : '근거 보기'}</button>
            {ext && phase !== 'extension'
              ? <button type="button" class="evs-primary" onClick={showExtension}>연장 안내 <span aria-hidden="true">›</span></button>
              : <button type="button" class="evs-primary" onClick={confirm}>{MORNING.eval.ok} <span aria-hidden="true">›</span></button>}
          </div>
        </div>
      )}
    />
  );
}


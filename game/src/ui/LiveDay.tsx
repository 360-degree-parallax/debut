// 하루 진행 화면(DEC-391): 연습실 라이브(DEC-374) 사이에 그날의 이야기가 끼어든다. 연습 전 → 오전 연습 → 점심 → 오후 연습 → 연습 끝.
// 하루는 이미 엔진이 끝냈으므로 순서만 정한다. 새로 고치면 못 본 이야기의 자리부터 이어 본다(beatStep). 라이브가 없는 날은 밤에 순서대로(core/weekly-prologue).
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { beatStep, beatView } from '../core/tutscene';
import { placed } from '../core/weekly-prologue';
import { R } from '../game';
import { noonHold, pmGate, type LivePart } from './practice-live';
import { PracticeLive } from './PracticeLive';
import { TutScene } from './TutScene';

export function LiveDay({ s, parts, run, close }: { s: GameState; parts: LivePart[]; run: (f: (s: GameState) => unknown) => void; close: () => void }) {
  // 0 연습 전 · 1 오전 · 2 점심 · 3 오후 · 4 연습 끝
  const [step, setStep] = useState(() => beatStep(s));
  const hold = useMemo(() => (placed(s, 'noon').length ? noonHold(parts) : Infinity), [parts]);
  const gate = useMemo(() => pmGate(parts), [parts]);
  const story = step === 0 ? beatView(s, R, 'start') : step === 2 ? beatView(s, R, 'noon') : step === 4 && s.phase === 'night' ? beatView(s, R, 'end') : null;
  const film = step === 1 && hold > 0 || step === 3 && hold !== Infinity;
  const pass = !story && !film;
  useEffect(() => { if (pass) { if (step >= 4) close(); else setStep(step + 1); } }, [pass, step]);
  if (story) return <section class="today pane pane-today is-scene"><TutScene key={story.id} s={s} v={story} run={run} /></section>;
  if (film) return <PracticeLive key={step} s={s} parts={parts} run={run} from={step === 3 ? hold : 0} hold={step === 1 ? hold : Infinity} gate={step === 1 ? gate : Infinity} close={() => setStep(step + 1)} />;
  return null;
}

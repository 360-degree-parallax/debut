// 모의 평가(DEC-131, 새 저장만): 데뷔 평가 10일 전 아침, 실장이 기준 둘(본업 평균 · 인기)을 통과 / 모자람으로만 보여 줌. 숫자 · 숨김 값 없음.
// 모자라면 확인을 누를 때 추천 카드 1장이 손패에 들어옴(엔진 closeMock). 글은 data/signpost.json(자리글).
import type { GameState } from '../core/model';
import { mockView } from '../core/signpost';
import { act } from '../game';
import { RULES as R } from '../core/config';
import { vnClock } from './vn-logic';
import { hasArt } from '../art';
import { VnStage } from './VnStage';
import { npcBodyHas } from './Npc';
import './mock-eval.css';
import { OFFICE_BG } from './new-art';

type Run = (f: (s: GameState) => unknown) => void;

export function MockEval({ s, run }: { s: GameState; run: Run }) {
  const v = mockView(s, R);
  if (!v) return null;
  const scene = OFFICE_BG;
  return (
    <VnStage state={s}
      label={v.who}
      modal="wide"
      bg={hasArt(scene) ? scene : null}
      chapter={v.who}
      clock={vnClock(s)}
      cast={npcBodyHas('senior') ? [{ id: 'senior', kind: 'npc' }] : []}
      lines={v.open.map((text) => ({ who: 'senior', name: v.who, text }))}
      attrs={{ 'data-mock': 'open' }}
      choices={(
        <div class="mock">
          <dl class="mock-rows">
            {v.rows.map((r) => <div key={r.label} class={r.pass ? 'is-pass' : 'is-short'}><dt>{r.label}</dt><dd>{r.text}</dd></div>)}
          </dl>
          <button class="primary wide" onClick={() => run((x) => act.closeMock(x))}>{v.close}</button>
        </div>
      )}
    />
  );
}

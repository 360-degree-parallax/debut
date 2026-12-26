// 무료 마지막 날(DEC-307): DAY 1 사진 · 오늘 사진 · 다음 주 뒷면 → 사진 뒤집기 → 이어서 보기 → 구매 화면.
// 글은 edition-ui lastDay(9주차 확정 원고의 두 줄 그대로). 사진과 점수는 월말 평가 화면과 같은 원본을 읽기만 함.
import { useEffect, useRef, useState } from 'preact/hooks';
import T from '../../data/edition-ui.json';
import { lineup } from '../core/month-eval';
import type { GameState } from '../core/model';
import { points } from '../core/points';
import { R } from '../game';
import { PlaceShot } from './PlaceShot';
import { play } from './sfx';
import './lastday.css';

const L = T.lastDay;

export function LastDay({ s, label, lines, done }: { s: GameState; label: string; lines: { text: string }[]; done: () => void }) {
  const [flipped, flip] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const ready = useRef(0);
  // 화면이 바뀐 직후의 누름(연타)은 버림
  useEffect(() => { ready.current = performance.now() + 400; button.current?.focus({ preventScroll: true }); }, [flipped]);
  const gate = (f: () => void) => () => { if (performance.now() >= ready.current) f(); };
  const evals = (s.opening?.evals ?? []).filter((x) => !x.debut && x.month);
  const e = evals.at(-1), first = evals.find((x) => x.step === 0);
  const ids = e ? lineup(e.month!) : s.members.map((m) => m.id);
  const score = (v?: number) => v === undefined ? '' : points(v, R).toLocaleString('ko-KR');
  const title = L.title;
  const given = s.members.find((m) => m.id === L.member)?.name.slice(-2) ?? '';
  const photo = (cls: string, place: string, name: string, value: string) => (
    <figure class={'ld-photo ' + cls}>
      <div><PlaceShot pic={{ place, who: ids }} y={.4} iw={.94} /></div>
      <figcaption><span>{name}</span><b>{value}</b></figcaption>
    </figure>
  );
  return (
    <div class={'ld modal' + (flipped ? ' is-open' : '')} role="dialog" aria-modal="true" aria-label={label} data-lastday={flipped ? 'open' : 'cover'}>
      {photo('is-old', L.room, L.day1, score(first?.month?.fromAvg))}
      {photo('is-now', e && !e.pass ? L.fail : L.stage, L.today, score(e?.avg))}
      {!flipped ? <>
        <div class="ld-back" onClick={gate(() => { play('shine'); flip(true); })}>
          <small>{L.tab}</small>
          <b>{title}</b>
        </div>
        <button key="flip" ref={button} class="ld-go" data-flip onClick={gate(() => { play('shine'); flip(true); })}>{L.flip}</button>
      </> : <>
        <figure class="ld-front">
          <div><PlaceShot pic={{ art: L.art, pos: L.pos }} /></div>
          <figcaption>{L.caption.replace('{name}', given)}</figcaption>
        </figure>
        <div class="ld-text" aria-live="polite">
          <h2>{title}</h2>
          {lines.map((x, i) => <p key={i}>{x.text}</p>)}
        </div>
        <button key="next" ref={button} class="ld-go" data-lastday-next onClick={gate(done)}>{L.next}</button>
      </>}
    </div>
  );
}

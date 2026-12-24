// DEC-219 ① 열흘 전(시안 ZB1x): 모의 평가를 노래 줄과 객석으로. 판정 · 추천은 mockView 그대로, 일정은 바꾸지 않음.
import { memberImg } from '../member-art';
import type { GameState } from '../../core/model';
import { mockOpen, mockView } from '../../core/signpost';
import { popGoal } from '../../core/signpost-state';
import { ROAD, songSlots, weakAxis } from '../../core/road';
import ST from '../../../data/studio.json';
import { act } from '../../game';
import { RULES as R } from '../../core/config';
import { render } from '../../text/josa';
import { askWeekPick, requestShell } from '../shell-nav';
import { bust } from '../meet/bust';
import { portraitUrl } from '../Face';
import { Stage, art, top } from '../meet/Stage';
import { Track, color, slotName } from './Track';

type Run = (f: (s: GameState) => unknown) => void;
const SEATS = 33;

export function Mock({ s, run }: { s: GameState; run: Run }) {
  const v = mockView(s, R), m = mockOpen(s, R), goal = popGoal(s, R);
  if (!v || !m) return null;
  const T = ROAD.mock;
  const slots = songSlots(s);
  const axis = weakAxis(s);
  const weak = m.avg ? null : slots.find((x) => x.axis === axis) ?? null;
  // 객석 = 인기 / 기준. 기준 아래면 한 자리는 비워 둠
  const ratio = goal ? Math.min(1, s.group.popularity / Math.max(1, goal.target)) : 0;
  const lit = m.pop ? SEATS : Math.min(SEATS - 1, Math.round(ratio * SEATS));
  // 모자란 쪽 아래에 그쪽 단추(본업 → 노래 아래, 인기 → 객석 아래). 둘 다 모자라면 둘 다
  const skillGo = m.avg ? null : ST.goals[R.signpost.mock.skillGoal]!;
  const popGo = m.pop ? null : ST.goals[R.signpost.mock.popGoal]!;
  const close = () => run((x) => act.closeMock(x));
  const go = (k: 'skill' | 'pop') => { run((x) => act.closeMock(x)); requestShell('weekly'); askWeekPick(k); };
  const face = weak ? bust(weak.member) : '';
  return (
    <Stage label={T.title} kind="road-mock" attrs={{ 'data-mock': 'open' }} bg={`linear-gradient(#120c24b8, #120c24ec), ${art(ROAD.art.mockBg)} center / cover`}>
      <h2 class="rd-h1" style={top(40, 20, 700)}>{T.title}</h2>
      <p class="rd-sub" style={top(40, 68, 913)}>{v.who} · {v.open[0]}</p>
      <Track s={s} slots={slots} y={116} h={92} weak={weak?.key} />
      <div class="mock-rows">
        {v.rows.map((r, i) => <div key={r.label} class={'rd-row ' + (r.pass ? 'is-pass' : 'is-short')} style={top(i ? 516 : 40, 246, 430)}><b>{r.label}</b> <span>{r.text}</span></div>)}
      </div>
      <p class={'rd-weak' + (weak ? ' bad' : '')} style={top(40, 276, 440)}>{weak ? render(T.weak, { 축: slotName(s, weak.key) }) : T.fit}</p>
      {face && <span class="rd-face" style={{ ...top(40, 390, 58, 58), '--c': color(weak!.member) } as never}><img {...memberImg(portraitUrl(face), 'face')} alt="" /></span>}
      {skillGo && <button type="button" class="m-go" data-go="skill" style={top(face ? 112 : 40, 392, 270)} onClick={() => go('skill')}>{render(T.go, { 일정: skillGo })}</button>}
      {popGo && <button type="button" class="m-go" data-go="pop" style={top(516, 392, 290)} onClick={() => go('pop')}>{render(T.go, { 일정: popGo })}</button>}
      <button type="button" class="m-chip primary" style={top(846, 398, 110)} onClick={close}>{v.close}</button>
      <p class="rd-seathead" style={top(516, 274, 430)}>{m.pop ? T.seatsFull : T.seatsEmpty}</p>
      <div class="rd-seats" style={top(516, 308, 429, 50)} role="img" aria-label={m.pop ? T.seatsFull : T.seatsEmpty}>
        {Array.from({ length: SEATS }, (_, i) => <i key={i} class={(i * 7) % SEATS < lit ? 'on' : ''} />)}
      </div>
      {!m.pop && <p class="rd-hint" style={top(516, 362, 430)}>{T.seatHint}</p>}
    </Stage>
  );
}

import { background } from '../backgrounds';
// DEC-219 ① 열흘 전 · DEC-276 새 모양(시안 road-px-2 2a): 넷이 맡은 파트의 빛 아래에 섬. 판정 · 추천은 mockView 그대로, 일정은 바꾸지 않음.
import type { GameState } from '../../core/model';
import { mockOpen, mockView } from '../../core/signpost';
import { popGoal } from '../../core/signpost-state';
import { ROAD, songSlots, weakAxis } from '../../core/road';
import ST from '../../../data/studio.json';
import { act } from '../../game';
import { RULES as R } from '../../core/config';
import { render } from '../../text/josa';
import { askWeekPick, requestShell } from '../shell-nav';
import { Stage, art } from '../meet/Stage';
import { Half } from '../meet/Half';
import { STAND_Z, Sticks, color, slotName, standAt } from './Track';

type Run = (f: (s: GameState) => unknown) => void;

export function Mock({ s, run }: { s: GameState; run: Run }) {
  const v = mockView(s, R), m = mockOpen(s, R), goal = popGoal(s, R);
  if (!v || !m) return null;
  const T = ROAD.mock;
  const slots = songSlots(s);
  const axis = weakAxis(s);
  const weak = m.avg ? null : slots.find((x) => x.axis === axis) ?? null;
  // 객석 = 인기 / 기준. 기준 아래면 다 켜지지 않음
  const ratio = m.pop ? 1 : goal ? Math.min(0.9, s.group.popularity / Math.max(1, goal.target)) : 0;
  // 모자란 쪽 아래에 그쪽 단추(본업 → 왼쪽, 인기 → 가운데). 둘 다 모자라면 둘 다
  const skillGo = m.avg ? null : ST.goals[R.signpost.mock.skillGoal]!;
  const popGo = m.pop ? null : ST.goals[R.signpost.mock.popGoal]!;
  const close = () => run((x) => act.closeMock(x));
  const go = (k: 'skill' | 'pop') => { run((x) => act.closeMock(x)); requestShell('weekly'); askWeekPick(k); };
  // 사람은 노래에서 처음 맡은 파트 순서대로, 맡은 파트가 없으면 맨 뒤
  const order = [...new Set([...slots.map((x) => x.member), ...s.members.map((x) => x.id)])].filter((id) => s.members.some((x) => x.id === id));
  const rows = [
    { line: weak ? render(T.weak, { 축: slotName(s, weak.key) })! : T.fit, hint: null, bad: !!weak, go: skillGo, k: 'skill' as const },
    { line: m.pop ? T.seatsFull : T.seatsEmpty, hint: m.pop ? null : T.seatHint, bad: false, go: popGo, k: 'pop' as const },
  ];
  return (
    <Stage room label={T.title} kind="road-mock" attrs={{ 'data-mock': 'open' }} bg={`linear-gradient(#2a1a5cb8, #120c24e0 70%), ${art(background('BG12-01'))} center / cover`}>
      {order.map((id, i) => {
        const mine = slots.filter((x) => x.member === id), dim = weak?.member === id;
        return (
          <div key={id} class={'rd-stand' + (dim ? ' dim' : '')} data-stand={id} style={{ ...standAt(i, order.length), '--c': color(id) } as never}>
            <i class="rd-cone" aria-hidden="true" />
            <Half id={id} z={STAND_Z(order.length, 0.26)} y={26} />
            {!!mine.length && <p class="rd-mine">{mine.map((x, k) => <b key={x.key} class={x.key === weak?.key ? 'bad' : ''}>{k ? ' · ' : ''}{slotName(s, x.key)}</b>)}</p>}
          </div>
        );
      })}
      <Sticks ratio={ratio} label={m.pop ? T.seatsFull : T.seatsEmpty} />
      <h2 class="rd-title">{T.title}</h2>
      <p class="rd-who">{v.who} · {v.open[0]}</p>
      <div class="rd-bottom mock">
        <div class="mock-rows">
          {rows.map((r, i) => <div key={r.k}>
            {v.rows[i] && <p class={'rd-row ' + (v.rows[i]!.pass ? 'is-pass' : 'is-short')}><b>{v.rows[i]!.label}</b> <span>{v.rows[i]!.text}</span></p>}
            <p class={'rd-weak' + (r.bad ? ' bad' : '')}>{r.line}</p>
            {r.hint && <p class="rd-hint">{r.hint}</p>}
            {r.go && <button type="button" class="m-go" data-go={r.k} onClick={() => go(r.k)}>{render(T.go, { 일정: r.go })}</button>}
          </div>)}
        </div>
        <button type="button" class="m-chip primary" onClick={close}>{v.close}</button>
      </div>
    </Stage>
  );
}

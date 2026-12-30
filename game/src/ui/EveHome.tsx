// 저녁 칸(DEC-464): 하루 일이 끝난 밤에 시계 판이 저녁으로 돌아와 있고, 여기서 누구를 만날지 고르거나 쉰다.
// 만남은 새로 만들지 않는다. 답하기 · 약속 지키기 · 찾아가기 모두 원래의 LINK 방에서 이어진다(하루 한 번 제한도 그대로).
import { useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { eveningChoice, eveningPlan, keepTonight, passEvening } from '../core/life/evening-slot';
import { startVisit } from '../core/life/place';
import { R } from '../game';
import { play } from './sfx';
import { placeArt } from './DayArc';
import { DialStage, type DialSlot } from './DayDial';
import { DIAL, eveArt, eveText, nextText, say } from './day-dial-view';
import { cssUrl } from './Face';
import { MemberScreen } from './member-art';
import { Bust, Day, Faces, TopRight } from './SunHome';

type Run = (f: (s: GameState) => unknown) => void;

export function EveHome({ s, run, goRoom }: { s: GameState; run: Run; goRoom: (room: string) => void }) {
  const plan = eveningPlan(s, R), [pick, setPick] = useState(plan.id ?? '');
  const choice = pick ? eveningChoice(s, pick, R) : null;
  const name = s.members.find((m) => m.id === pick)?.name.slice(1) ?? '';
  const text = !pick ? eveText(s, R, { kind: 'open' }) : pick === plan.id ? eveText(s, R, plan)
    : { name: say(DIAL.meet, { 이름: name }), sub: choice!.act === 'reply' ? DIAL.wait : choice!.hint ?? '' };
  const next = nextText(s, R);
  const slots: DialSlot[] = [
    { j: 2, key: 'eve', label: DIAL.slot.eve, sky: 'night', night: !choice?.place, art: cssUrl(eveArt(choice?.place)), time: choice?.place ? `${DIAL.time} ${choice.place}` : DIAL.time, name: text.name, sub: text.sub, attrs: { 'data-slot': 'eve' } },
    { j: 3, key: 'next', label: next.label, sky: 'morn', art: placeArt(next.task, next.approach).img, time: next.time, name: next.name, attrs: { 'data-slot': 'next' } },
  ];
  const go = () => {
    if (!pick || !choice || choice.act === 'none') return;
    play('tap');
    if (choice.act === 'keep') run((x) => keepTonight(x, pick, R));
    if (choice.act === 'visit') run((x) => startVisit(x, R, pick));
    goRoom(pick);
  };
  return <MemberScreen.Provider value="home"><section class="arc sun sun-home eve-home" data-sun="evening" data-eve={plan.kind}>
    <div class="arc-canvas">
      <DialStage slots={slots} now={2} max={2} busts={pick ? [{ js: [2], node: <Bust key={pick} s={s} id={pick} /> }] : []} />
      <Day s={s} /><TopRight s={s} />
      <Faces s={s} front={pick} onPick={(id) => { play('tap'); setPick(id); }} />
      <button type="button" class={'eve-skip df-go' + (pick ? '' : ' main arc-go sun-go')} data-eve-skip onClick={() => { play('tap'); run(passEvening); }}>{DIAL.skip}</button>
      {pick && <button type="button" class="arc-go sun-go" data-eve-go disabled={choice!.act === 'none'} onClick={go}>{say(choice!.act === 'reply' ? DIAL.goReply : DIAL.goMeet, { 이름: name })}</button>}
    </div>
  </section></MemberScreen.Provider>;
}

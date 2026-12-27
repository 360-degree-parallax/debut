// 돌발 이야기 · 중간 연락으로 하루가 멈췄을 때(DEC-427). 다른 일정 화면으로 바꾸지 않고, 보던 진행 화면을 그대로 둔 채 답하러 가는 단추만 놓는다.
import { useMemo, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { GameState, Message } from '../core/model';
import { dayStop, openIncidents } from '../core/incidents';
import RUN from '../../data/day-running.json';
import { PracticeLive } from './PracticeLive';
import type { stopPart } from './practice-live';

type Run = (f: (s: GameState) => void) => void;
export function LiveStop({ s, run, stop, checkIn, resume, goRoom, mailItem }: {
  s: GameState; run: Run; stop: NonNullable<ReturnType<typeof stopPart>>; checkIn?: ComponentChildren; resume?: () => void; goRoom: (room: string) => void; mailItem: (m: Message) => ComponentChildren;
}) {
  const [answer, setAnswer] = useState(''), parts = useMemo(() => [stop.part], [s.day, s.minute]);
  const inc = openIncidents(s).find((i) => i.blocking) ?? dayStop(s), mail = inc && s.inbox.find((m) => m.incident === inc.uid);
  const reading = mail && answer === mail.id ? mail : undefined;
  return <>
    <PracticeLive key={s.day + ':' + s.minute} s={s} parts={parts} run={run} close={() => {}} stopped={{ done: stop.done, foot: checkIn ? <div class="plive-ask">{checkIn}</div>
      : inc ? <button type="button" data-live-answer onClick={() => mail ? setAnswer(mail.id) : goRoom('')}>{RUN.answer}</button>
      : resume && <button type="button" data-live-resume onClick={resume}>{RUN.resume}</button> }} />
    {reading && <aside class="plive-mail" aria-label={RUN.answer}><div><section class="se-card">{mailItem(reading)}</section></div>
      <button type="button" class="arc-chip" onClick={() => setAnswer('')}>닫기</button></aside>}
  </>;
}

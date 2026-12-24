// DEC-274 급한 일이 기다리는 동안 보낸 사람이 앞에 서서 첫 말을 함. 답한 뒤 오늘은 첫 답. 저장한 「앞에 설 멤버」는 바꾸지 않음.
import TEXT from '../../data/home-a.json';
import type { GameState } from '../core/model';
import { isUrgentLink, urgentChipAsks } from '../core/urgent-link';
import { clockOf, hourOf } from './day-arc-view';
import { urgentLine } from './home-chips';
import { PxFace } from './pixel';
import { R } from '../game';
import './urgent-say.css';

export interface UrgentSay { /** 멤버 id 또는 'ceo' */ id: string; name: string; text: string; /** 아직 답하기 전 */ ask: boolean; /** 단추의 읽는 이름 */ label: string }

export function urgentSay(s: GameState): UrgentSay | null {
  const name = (id: string) => (id === 'ceo' ? TEXT.urgent.ceo : s.members.find((m) => m.id === id)?.name.slice(1) ?? '');
  const wait = urgentChipAsks(s)[0];
  if (wait) return { id: wait.room, name: name(wait.room), text: wait.lines[0]?.text ?? '', ask: true, label: TEXT.urgent.chipTalk.replace('{이름}', name(wait.room)) };
  const booked = (s.urgentBooked ?? []).find((b) => !b.done && b.day === s.day);
  const t = booked && s.chat?.threads.find((x) => isUrgentLink(x) && x.vars.card === booked.card.uid);
  if (!t) return null;
  const mine = t.lines.map((l) => l.from).lastIndexOf('manager');
  const reply = mine < 0 ? undefined : t.lines.slice(mine + 1).find((l) => l.from === t.room);
  return reply ? { id: t.room, name: name(t.room), text: reply.text, ask: false, label: '' } : null;
}

/** 아침 HOME의 한 줄: 오늘 볼 것은 「07:30 태건 쉬게 하기」(첫 일정의 30분 전). 다음 날 것은 지금 글 그대로. */
export function halfAt(s: GameState, first: string | undefined): string {
  const line = urgentLine(s);
  const today = (s.urgentBooked ?? []).some((b) => !b.done && b.day === s.day);
  if (!line || !today || !first) return line;
  return `${clockOf(hourOf(first) - R.hand.urgentMinutes / 60)} ${line.slice(line.indexOf(' · ') + 3)}`;
}

/** 하루가 시작된 뒤의 화면: 얼굴 · 첫 말 · 「답하기」를 한 단추로. */
export function UrgentChip({ say, open, answer }: { say: UrgentSay; open: (room: string) => void; answer: string }) {
  return <button type="button" class="usay" data-chip="talk" data-urgent-say aria-label={`${say.label}: ${say.text}`} onClick={() => open(say.id)}>
    {say.id !== 'ceo' && <PxFace id={say.id} />}<span>{say.text}</span><b>{answer}</b>
  </button>;
}

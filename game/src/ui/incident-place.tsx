import {allows8} from '../core/free-eight';
// DEC-213: 바로 답해야 하는 톡 · 단톡은 LINK 방 전체 화면(a659의 LinkStory). 메일 · 기사는 POST · PULSE 화면으로 감.
import { useEffect, useRef } from 'preact/hooks';
import type { GameState, Incident } from '../core/model';
import { incidentDef, optionOpen, type IncidentOption } from '../core/incidents';
import { needText } from '../core/manager';
import { optionBlock, SP } from '../core/shoot-partner';
import { render } from '../text/josa';
import { pressHint } from '../core/press';
import { R } from '../game';
import { LinkStory } from './LinkStory';
import { nextUnread } from './LinkFaces';
import { useBack } from './navigation';
import { answerLabel, replyOf } from './incident-done';
import { money } from './num';
import { shortName } from './pulse/short-name';
import { playJingle } from './jingle';
import { play } from './sfx';

type Choose = (inc: Incident, opt: string) => void;

/** 고르기 전에는 무엇이 오르내리는지 보이지 않음(2026-12-22). 비용 · 못 고르는 이유만. */
export function optionNote(s: GameState, inc: Incident, o: IncidentOption): string {
  const block = optionBlock(s, o, R);
  if (block) return block.why;
  if (!optionOpen(s, o, R)) return needText(o.need);
  if (o.extend) return render(SP.extend, { n: String(R.post.partner.extendMinutes), 결과: money(-(o.effects?.['co.balance'] ?? 0)) }) ?? '';
  const press = pressHint(s, inc.id, R);
  if (press) return o.id === 'cover' ? (press.money ? '비용 ' + money(press.cost) : '인맥 소모') : o.id === 'wait' ? '대응 없이 여론을 지켜본다' : '';
  const spend = (o.check ? o.success : o.effects)?.['co.balance'] ?? 0;
  return spend < 0 ? '비용 ' + money(-spend) : '';
}

/** 톡 선택지 아래 작은 글: 몸이 안 좋은 날은 시간 · 비용까지 */
export const talkNote = (s: GameState, inc: Incident, o: IncidentOption): string =>
  inc.page8&&o.id==='endure'?'그대로 참여 · 체력 −8, 멘탈 −4':inc.page8&&o.id==='rest'?'이번 연습 제외 · 남은 인원은 개인 연습':inc.page8&&o.id==='clinic'?(allows8(s,inc,o.id,R)?'3시간 · 10만 원':'3시간 · 10만 원 필요, 중복 예약 불가'):optionNote(s, inc, o);

export function useArrival(inc: Incident) {
  useEffect(() => { if (inc.status === 'open' && !(inc.blocking && playJingle('suspense'))) play('notify'); }, [inc.uid]);
}

/** 그 방에 실제로 남아 있는 앞선 말 두세 줄 */
function earlier(s: GameState, room: string, inc: Incident) {
  const at = inc.day * 1440 + inc.minute;
  const mine = (from: string) => from === 'manager' || s.members.some((x) => x.id === from);
  const talk = (s.chat?.threads ?? []).filter((t) => t.room === room).flatMap((t) => t.lines.filter((l) => !l.kind && mine(l.from)).map((l) => ({ at: l.at, from: l.from, text: l.text })));
  const msgs = s.inbox.filter((m) => m.incident !== inc.uid && (room === 'group' ? m.channel === 'group' : m.channel === 'dm' && m.from === room) && mine(m.from))
    .map((m) => ({ at: m.day * 1440 + m.minute, from: m.from, text: m.text }));
  return [...talk, ...msgs].filter((l) => l.at <= at).sort((a, b) => a.at - b.at).slice(-3);
}

export function IncidentTalk({ s, inc, choose, close, goRoom }: { s: GameState; inc: Incident; choose: Choose; close: () => void; goRoom?: (id: string) => void }) {
  useBack('chat', inc.status === 'open' ? () => {} : close); // 답하기 전에는 뒤로 가기로 벗어나지 않음
  const def = incidentDef(inc.id)!;
  const done = inc.status !== 'open';
  // 앞 화면의 버튼을 두 번 눌러도 두 번째가 답으로 들어가지 않게
  const shown = useRef(performance.now());
  const ready = () => performance.now() - shown.current > 400;
  const m = s.inbox.find((x) => x.incident === inc.uid);
  const group = def.channel === 'group';
  const room = group ? 'group' : inc.members[0]!;
  const full = s.members.find((x) => x.id === room)?.name ?? '단톡';
  // 지문(단톡 상황 설명 · 「안에서 ○○이…」)은 말풍선이 아니라 가운데 작은 글
  const told = !!m && (group || s.members.some((x) => m.text.includes(x.name)));
  const reply = replyOf(s, inc);
  const said = (from: string) => s.members.find((x) => x.id === from)?.name;
  const lines = [
    ...earlier(s, room, inc).map((l) => ({ who: l.from === 'manager' ? 'manager' : 'member', text: l.text, name: said(l.from) })),
    ...(m && (inc.page8 || (inc.story&&!group)) ? m.text.split('\n').map(text=>({who:'member',text,name:full})) : m ? [{ who: told ? '' : 'member', text: m.text, name: said(m.from) }] : []),
    ...(done ? [{ who: 'manager', text: answerLabel(inc) }] : []),
    ...(done && inc.page8?.result ? inc.page8.result.split('\n').map(text=>({who:'member',text,name:full})) : []),
    ...(done && reply ? reply.text.split('\n').map(text=>({who:'member',text,name:said(reply.from)})) : []),
  ];
  const next = done && goRoom ? nextUnread(s, room) : null;
  return <div class="inc-talk" data-inc-place data-inc-done={inc.status}>
    <LinkStory bare s={s} id={room} name={full} label={`DAY ${s.day + 1}`} title={def.title} lines={lines}>
      {!done ? def.options.map((o) => {
        const note = talkNote(s, inc, o);
        return <button key={o.id} class="chat-opt lk-chip opt" disabled={!optionOpen(s, o, R)||!allows8(s,inc,o.id,R)} onClick={() => { if (ready()) choose(inc, o.id); }}>{o.label}{note && <small>{note}</small>}</button>;
      }) : next ? <button class="chat-opt lk-chip inc-close" onClick={() => { close(); goRoom!(next.id); }}>다음 연락: {s.members.some((x) => x.id === next.id) ? shortName(next.name) : next.name} ›</button>
        : <button class="chat-opt lk-chip inc-close" onClick={close}>일정 계속하기</button>}
    </LinkStory>
  </div>;
}

/** 메일 · 기사: 창을 띄우지 않고 그 화면으로. 답하기 전에 다른 곳으로 가면 다시 데려옴. */
export function GoPlace({ inc, tab, go }: { inc: Incident; tab: string; go: (inc: Incident) => void }) {
  useArrival(inc);
  useEffect(() => { go(inc); }, [inc.uid, tab]);
  return null;
}
/** 진행 화면에서 답할 돌발인데 다른 탭에 있으면 진행 화면으로 */
export function GoHome({ go }: { go: () => void }) {
  useEffect(go, []);
  return null;
}

// DEC-213: 바로 답해야 하는 톡 · 단톡은 LINK 방 전체 화면(a659의 LinkStory). 메일 · 기사는 POST · PULSE 화면으로 감.
import { useEffect } from 'preact/hooks';
import type { GameState, Incident } from '../core/model';
import { incidentDef, optionOpen, type IncidentOption } from '../core/incidents';
import { needText } from '../core/manager';
import { pressHint } from '../core/press';
import { R } from '../game';
import { LinkStory } from './LinkStory';
import { nextUnread } from './LinkFaces';
import { answerLabel, replyOf } from './incident-done';
import { money } from './num';
import { shortName } from './pulse/short-name';
import { playJingle } from './jingle';
import { play } from './sfx';

type Choose = (inc: Incident, opt: string) => void;

/** 고르기 전에는 무엇이 오르내리는지 보이지 않음(2026-12-22). 비용 · 못 고르는 이유만. */
export function optionNote(s: GameState, inc: Incident, o: IncidentOption): string {
  if (!optionOpen(s, o, R)) return needText(o.need);
  const press = pressHint(s, inc.id, R);
  if (press) return o.id === 'cover' ? (press.money ? '비용 ' + money(press.cost) : '인맥 소모') : o.id === 'wait' ? '대응 없이 여론을 지켜본다' : '';
  const spend = (o.check ? o.success : o.effects)?.['co.balance'] ?? 0;
  return spend < 0 ? '비용 ' + money(-spend) : '';
}

export function useArrival(inc: Incident) {
  useEffect(() => { if (inc.status === 'open' && !(inc.blocking && playJingle('suspense'))) play('notify'); }, [inc.uid]);
}

export function IncidentTalk({ s, inc, choose, close, goRoom }: { s: GameState; inc: Incident; choose: Choose; close: () => void; goRoom?: (id: string) => void }) {
  useArrival(inc);
  const def = incidentDef(inc.id)!;
  const done = inc.status !== 'open';
  const m = s.inbox.find((x) => x.incident === inc.uid);
  const group = def.channel === 'group';
  const room = group ? 'group' : inc.members[0]!;
  const full = s.members.find((x) => x.id === room)?.name ?? '단톡';
  // 지문(단톡 상황 설명 · 「안에서 ○○이…」)은 말풍선이 아니라 가운데 작은 글
  const told = !!m && (group || s.members.some((x) => m.text.includes(x.name)));
  const reply = replyOf(s, inc);
  const lines = [
    ...(m ? [{ who: told ? '' : 'member', text: m.text }] : []),
    ...(done ? [{ who: 'manager', text: answerLabel(inc) }] : []),
    ...(done && reply ? [{ who: 'member', text: reply.text }] : []),
  ];
  const next = done && goRoom ? nextUnread(s, room) : null;
  return <div class="inc-talk" data-inc-place data-inc-done={inc.status}>
    <LinkStory s={s} id={room} name={group && reply ? s.members.find((x) => x.id === reply.from)?.name ?? '' : full} label={`DAY ${s.day + 1}`} title={def.title} lines={lines}>
      {!done ? def.options.map((o) => {
        const note = optionNote(s, inc, o);
        return <button key={o.id} class="chat-opt lk-chip opt" disabled={!optionOpen(s, o, R)} onClick={() => choose(inc, o.id)}>{o.label}{note && <small>{note}</small>}</button>;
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

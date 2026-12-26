// LINK 「나에게」 방(DEC-381, 확정 시안 3번): 왼쪽 방 목록 · 가운데 탭과 날짜별 말풍선 · 오른쪽 큰 그림.
// 읽기만 한다(안 읽음 · 답장 · 급한 일과 무관). 목록 계산은 me-room.ts.
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { memberClues, NOTES } from '../core/notes';
import { tutScene, tutView } from '../core/tutscene';
import { R } from '../game';
import { portraitUrl } from './Face';
import { fixedFour } from './desk/four';
import { GroupPhoto } from './LinkSide';
import { MANAGER_ART, ME, ME_ROOM, meDayLabel, meDays, meEntries, meFilter, meCountLabel, roomReachable, type MeEntry, type MeLink } from './me-room';
import { Pfp } from './Pfp';
import { PRACTICE_BG } from './new-art';
import { bigArt } from './team-view';
import { TutScene } from './TutScene';
import { useBack } from './navigation';
import { given as givenName } from '../core/talk';
import './me-room.css';

const SHOT = ['T01', 'T02', 'T03', 'T20'];
const given = (s: GameState, id: string) => givenName(s.members.find((m) => m.id === id)?.name ?? '');

/** 둥근 얼굴. 첫 팀 네 명은 LINK 큰 얼굴, 그 밖은 프사 */
function Face({ s, id }: { s: GameState; id: string }) {
  if (id === 'group') return fixedFour(s) ? <img class="me-face" src={portraitUrl('art/link-team/group.webp')} alt="" />
    : <span class="me-face"><GroupPhoto small ids={s.members.map((m) => m.id)} /></span>;
  if (SHOT.includes(id)) return <img class="me-face" src={portraitUrl('art/link-team/' + id + '.webp')} alt="" />;
  return <span class="me-face"><Pfp link who={id} kind={id === 'junk' ? 'junk' : /^T\d+$/.test(id) ? 'member' : 'outsider'} size={40} /></span>;
}

/** 방을 나갔다 돌아와도 같은 탭 · 읽던 자리 */
export interface MeMemo { tab: string; top: Record<string, number> }

export function MeRoom({ s, memo, back, openRoom, openChat }: {
  s: GameState; memo: MeMemo; back: () => void; openRoom: (id: string) => void; openChat: (to: MeLink & { kind: 'chat' }) => void;
}) {
  const [picked, pick] = useState(memo.tab);
  const tab = picked === 'all' || s.members.some((m) => m.id === picked) ? picked : 'all';
  const [replay, setReplay] = useState<string | null>(null);
  const all = meEntries(s);
  const list = meFilter(all, tab);
  const log = useRef<HTMLDivElement>(null);
  useBack('chat', back);
  useLayoutEffect(() => { const el = log.current; if (el) el.scrollTop = memo.top[tab] ?? el.scrollHeight; }, [tab]);
  const choose = (t: string) => { memo.tab = t; pick(t); };
  const open = (to: MeLink) => {
    memo.top[tab] = log.current?.scrollTop ?? 0;
    if (to.kind === 'chat') openChat(to); else setReplay(to.scene);
  };
  const member = tab === 'all' ? null : tab;
  const art = member ? bigArt(member) : fixedFour(s) ? 'art/link-team/group.webp' : PRACTICE_BG;
  const sc = replay ? tutScene(replay) : undefined;
  const bubble = (e: MeEntry) => {
    const go = e.to && <span class="me-go">{e.to.kind === 'chat' ? ME.goChat : ME.goScene} ›</span>;
    const body = <>
      {e.speaker && <Face s={s} id={e.speaker.id} />}
      <span class="me-col">
        {e.speaker && <small>{ME.from.replace('{name}', given(s, e.speaker.id) || e.speaker.name)}</small>}
        <span class="me-row">{e.kind === 'seen' && go}<span class="me-bubble">{e.text}{e.clue && <i class="me-clue">{NOTES.ui.clue}</i>}</span>{e.kind === 'heard' && go}</span>
      </span>
    </>;
    const cls = 'me-line ' + e.kind;
    return e.to ? <button type="button" key={e.key} class={cls} data-me={e.kind} data-to={e.to.kind} onClick={() => open(e.to!)}>{body}</button>
      : <div key={e.key} class={cls} data-me={e.kind}>{body}</div>;
  };
  const row = (id: string, name: string, sub: string, on = false) => <button type="button" key={id} class={'me-roomrow' + (on ? ' on' : '')} aria-current={on ? 'true' : undefined}
    data-me-room={id} onClick={() => { if (!on) openRoom(id); }}>
    {id === ME_ROOM ? <img class="me-face" src={portraitUrl(MANAGER_ART)} alt="" /> : <Face s={s} id={id} />}
    <span><b>{name}</b><small>{sub}</small></span>
  </button>;
  return (
    <section class="phone pane pane-chat chat lkx lkx-me" data-lk-section="me" aria-label={ME.title}>
      <div class="me-art" aria-hidden="true"><img key={art} class={art.startsWith('roster/') ? 'px' : member ? '' : 'group'} src={portraitUrl(art)} alt="" /></div>
      <nav class="me-rooms">
        <button type="button" class="me-back" onClick={back} aria-label="방 목록으로">‹ <b>LINK</b></button>
        <div class="me-roomlist">
          {row(ME_ROOM, ME.title, meCountLabel(all.length), true)}
          {roomReachable(s, 'group') && row('group', s.group.name || '단톡', ME.group)}
          {s.members.map((m) => roomReachable(s, m.id) && row(m.id, given(s, m.id), ME.direct))}
        </div>
      </nav>
      <div class="me-main">
        <div class="me-tabs" role="tablist" aria-label={ME.title}>
          {['all', ...s.members.map((m) => m.id)].map((id) => <button type="button" key={id} role="tab" data-me-tab={id} aria-selected={tab === id} onClick={() => choose(id)}>
            {id === 'all' ? ME.tabAll : given(s, id)}</button>)}
        </div>
        <div class="me-log" ref={log} data-me-log tabIndex={0} onScroll={(e) => { memo.top[tab] = e.currentTarget.scrollTop; }}>
          {!list.length && <p class="me-empty">{ME.empty}</p>}
          {meDays(list).map((d) => <div key={d.day} data-day={d.day}>
            <h3>{meDayLabel(s, d.day)}</h3>
            {d.entries.map(bubble)}
          </div>)}
          {member && memberClues(s, member).filter((c) => c.have > 0).map((c) => <p key={c.id} class={'me-clues' + (c.ready ? ' ready' : '')} data-clue={c.id}>
            <b>{c.label}</b> {NOTES.ui.clueCount} {c.have}/{c.need}{c.ready && ` · ${NOTES.ui.clueReady}`}</p>)}
        </div>
      </div>
      {sc && <TutScene s={s} v={tutView(s, R, sc)} run={() => {}} replay={() => setReplay(null)} modal />}
    </section>
  );
}

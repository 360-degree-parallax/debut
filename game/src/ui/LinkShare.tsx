import { useState } from 'preact/hooks';
import { roomName } from '../core/chat';
import { canShareLink, linkLifeMailRooms, linkLifeShareRooms, shareLink, startLinkLifeMail, type LinkLifeShare } from '../core/link-life';
import type { GameState } from '../core/model';
import { R } from '../game';
import { Sheet } from './kit';
import { requestLinkRoom } from './shell-nav';

type Run = (action: (state: GameState) => unknown) => void;

export function LinkShare({ s, run, share, title }: { s: GameState; run: Run; share: LinkLifeShare; title: string }) {
  if (!canShareLink(s, share)) return null;
  return <LinkRecipients run={run} rooms={linkLifeShareRooms(s, R).map(id => ({ id, name: roomName(s,id) }))}
    kind={share.kind} label="LINK로 공유" title={title} action={(state,room)=>shareLink(state,R,room,share)} />;
}

export function LinkMailPrompt({ s, run }: { s: GameState; run: Run }) {
  return <LinkRecipients run={run} rooms={linkLifeMailRooms(s,R).map(id => ({ id, name: roomName(s,id) }))}
    kind="mail" label="일 얘기 꺼내기" title="대화방을 누르면 바로 업무 이야기를 시작해요."
    action={(state,room)=>startLinkLifeMail(state,R,room)} />;
}

function LinkRecipients({ run, rooms, kind, label, title, action }: {
  run: Run; rooms: { id: string; name: string }[]; kind: LinkLifeShare['kind'] | 'mail'; label: string; title: string;
  action: (state: GameState, room: string) => boolean;
}) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [sentRoom, setSentRoom] = useState<string>();
  const mail = kind === 'mail';
  const close = () => { setOpen(false); setNote(''); };

  if (!rooms.length && !note) return null;
  return <>
    {!!rooms.length && <button type="button" class="lk-life-share" data-link-share={kind} onClick={() => {
      setOpen(true); setNote(''); setSentRoom(undefined);
    }}>{label}</button>}
    {open && <Sheet label={label} class="lk-life-sheet" onDismiss={close}>
      <header><div><h2>{label}</h2><p>{title}</p></div><button type="button" aria-label="닫기" onClick={close}>×</button></header>
      {!mail && <p>대화방을 누르면 바로 보내요.</p>}
      <div class="lk-life-recipients" aria-label="받는 대화">
        {rooms.map(({id,name}) => <button key={id} type="button" onClick={() => run(x => {
          if (action(x,id)) {
            setOpen(false);
            setSentRoom(id);
            setNote(mail ? name + ' 대화에서 이야기를 골라 주세요.' : name + ' 대화에 보냈어요.');
          } else setNote(mail ? '아직 이야기를 꺼낼 수 없어요.' : '보내지 못했어요. 다른 대화방을 골라 주세요.');
        })}>{name}</button>)}
      </div>
      {note && <p role="status">{note}</p>}
    </Sheet>}
    {!open && note && <div class="lk-life-sent">
      <small class="lk-life-share-note" role="status">{note}</small>
      {sentRoom && <button type="button" class="lk-life-share" onClick={() => { requestLinkRoom(sentRoom); setNote(''); setSentRoom(undefined); }}>대화 보기</button>}
    </div>}
  </>;
}

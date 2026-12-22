// 새 연락 미리보기. 읽음 처리를 하지 않는 읽기 전용 화면 — 「대화 열기」로 실제 방에 들어간 뒤에만 기존 읽음 로직이 돈다.
// 잡연락(광고)은 여기서 지울 수 있음(친구에는 안 들어감). 글은 data/chat.json profiles.ui(자리글 → Codex).
import { CHAT, roomName } from '../core/chat';
import type { GameState } from '../core/model';
import { Pfp } from './Pfp';
import { previewLines, rooms } from './link-rooms';
import { useBack } from './navigation';
import './link.css';

const UI = CHAT.profiles.ui as unknown as Record<string, string>;

export function LinkPreview({ s, id, onOpen, onDelete, onClose, embedded }: { s: GameState; id: string; onOpen: () => void; onDelete: () => void; onClose: () => void; embedded?: boolean }) {
  useBack('chat', embedded ? undefined : onClose, 2);
  const item = rooms(s).find((r) => r.id === id);
  const lines = previewLines(s, id);
  const junk = id === 'junk';
  const name = junk ? roomName(s, id) : item?.name ?? roomName(s, id);
  return (
    <section class="lk-prev" data-lk-preview={id} aria-label={name}>
      <header class="lk-prev-head">
        {!embedded && <button class="lk-prev-back" onClick={onClose} aria-label={UI.previewBack}>‹</button>}
        <Pfp link who={id} photo="" kind={junk ? 'junk' : 'outsider'} name={name} />
        <b>{name}</b>
      </header>
      <div class="lk-prev-body" role="log" aria-live="off">
        {lines.length === 0 ? <p class="muted small">{UI.empty}</p> : lines.map((l) => <p key={l.key} class="lk-prev-line"><span>{l.text}</span></p>)}
      </div>
      <div class="lk-prev-acts">
        {junk && <button data-lk-act="delete" onClick={onDelete}>{UI.previewDelete}</button>}
        {!junk && <button class="primary" data-lk-act="open" onClick={onOpen}>{UI.previewOpen}</button>}
      </div>
    </section>
  );
}

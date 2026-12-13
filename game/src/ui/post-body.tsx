// 피드 글 한 칸(PostBody)과 그 조각들. HOME이 이것만 쓰므로 Feed.tsx(PULSE · 앨범까지 끌고 옴)와 떼어 둠 → 첫 로딩이 가벼움.
import { SignalIcon } from './SignalIcon';
import { Num } from './num';
import { address, cutById, type Cut } from '../core/pulsePhotos';
import type { PostView, SrcView } from '../core/feed';

export function PostBody({ p, setAlbum }: { p: PostView; setAlbum: (c: Cut) => void }) {
  return (
    <>
      <div class="post-head"><b>{p.author}</b><span class="post-info"><span class="ptag">{p.kind === 'official' && <SignalIcon name="account-official" />}{p.tag}</span><span class="when">{p.when}</span></span></div>
      {p.photo && <div class="photo">{p.photo}</div>}
      <p class="ptext">{p.text}</p>
      {p.cutId && <PhotoAddress id={p.cutId} open={setAlbum} />}
      <Rel members={p.members} src={p.src} />
      {p.scheduled
        ? <div class="pcount muted">예약됨 — 올라가면 반응이 붙는다</div>
        : <div class="pcount"><span class="pr" aria-label="좋아요"><ReactIcon kind="like" /><b><Num value={p.likes} /></b></span><span class="pr" aria-label="댓글"><ReactIcon kind="comment" /><b><Num value={p.comments} /></b></span>{p.frozen && <span class="muted">마감</span>}</div>}
      {p.lines.length > 0 && <ul class="plines">{p.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>}
      {p.similar > 0 && <div class="similar">비슷한 댓글 <Num value={p.similar} unit="개" /></div>}
    </>
  );
}


export function ReactIcon({ kind }: { kind: 'like' | 'comment' }) {
  return (
    <svg class="pr-i" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">
      {kind === 'like'
        ? <path d="M5 7.5V14H2.5V7.5H5ZM5 7.5L8 2.5C9.3 2.5 10 3.4 10 4.5V6.5H13.2C13.9 6.5 14.4 7.1 14.2 7.8L13.1 12.6C12.9 13.4 12.3 14 11.5 14H5" />
        : <path d="M2.5 3.5H13.5V10.5H8L5 13.5V10.5H2.5V3.5Z" />}
    </svg>
  );
}


function PhotoAddress({id,open}:{id:string;open:(c:Cut)=>void}){
  const cut=cutById(id);
  if(!cut) return null;
  return <button class="pulse-address" onClick={()=>open(cut)}>
    {cut.paid?'소장컷':'무료'} · {address(cut)}
  </button>;
}


export function Rel({ members, src }: { members: string[]; src: SrcView | null }) {
  if (!members.length && !src) return null;
  return (
    <div class="rel">
      {members.map((n) => <span key={n} class="chip">{n}</span>)}
      {src && <span class="chip src">{src.kind === 'task' ? '업무' : '사건'} · {src.label} · DAY {src.day + 1}</span>}
    </div>
  );
}

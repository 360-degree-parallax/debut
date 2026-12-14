import { BuzzClip, publicClip } from '../PublicMotion';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { buzzBoard, hotView, readBuzz, trendsView } from '../../core/feed';
import type { GameState } from '../../core/model';
import { R } from '../../game';
import { ReactIcon } from '../post-body';

type Thread = ReturnType<typeof buzzBoard>[number];
type Props = { s: GameState; run: (f: (s: GameState) => unknown) => void };

function Stats({post}: {post: Thread}) {
  return <span class="bz-stats">
    <span aria-label={'추천 '+post.up}><ReactIcon kind="like"/>{post.up}</span>
    <span aria-label={'댓글 '+post.replies.length}><ReactIcon kind="comment"/>{post.replies.length}</span>
  </span>;
}

function Detail({post, close,s}: {s:GameState;post:Thread; close:()=>void}) {
  const clip=publicClip(s,post.id);
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const modal = ref.current!;
    modal.showModal();
    return () => modal.close();
  }, []);
  return <dialog class="bz-detail" ref={ref} aria-labelledby="bz-title" data-noswipe
    onCancel={close} onClick={e=>{if(e.target===ref.current) close();}}>
    <div class="bz-inner">
      <header><b>BUZZ</b> 게시글<button onClick={close} aria-label="닫기">×</button></header>
      <div class="bz-body">
        <div class="bz-meta"><span class={'bz-tag tag-'+post.tag}>{post.tag}</span>익명 · {post.when}<Stats post={post}/></div>
        <h2 id="bz-title">{post.title}</h2>
        {post.body && <p>{post.body}</p>}
        {clip && <BuzzClip key={post.id} clip={clip}/>}
        <h3>댓글 <em>{post.replies.length}</em></h3>
        {post.replies.map((text,i)=><div class="bz-reply" key={i}><b>익명 {i+1}</b><p>{text}</p></div>)}
        {!post.replies.length && <p class="bz-none">아직 댓글이 없어요.</p>}
        {post.src && <aside>매니저 기록　·　DAY {post.src.day+1}<strong>{post.src.label}</strong></aside>}
      </div>
    </div>
  </dialog>;
}

export function BuzzBoard({s,run}: Props) {
  const [filter,setFilter] = useState<'인기순'|'최신순'|'안 읽음'>('인기순');
  const [word,setWord] = useState('');
  const [selected,setSelected] = useState<Thread>();
  const all = buzzBoard(s,R);
  const trends = trendsView(s,R);
  const active = trends.find(t => t.word === word);
  const ranks = new Map(hotView(s,R).map((h,i)=>[h.id,i+1]));
  const rows = all.filter(h => (!active || h.keywords.includes(active.word) || h.title.includes(active.word))
    && (filter !== '안 읽음' || h.unread));
  if (filter === '인기순') rows.sort((a,b)=>(ranks.get(a.id) ?? Infinity)-(ranks.get(b.id) ?? Infinity));
  else rows.sort((a,b)=>b.at-a.at);
  function open(post:Thread) {
    setSelected(post);
    if (post.unread) run(x=>readBuzz(x,post.id));
  }
  return <section class="bz-board" aria-label="BUZZ 커뮤니티">
    {trends.length>0 && <div class="bz-trends">
      <h3><svg width="18" height="16" viewBox="0 0 18 16" aria-hidden="true"><path d="M1 13L7 7L10 10L17 3M11 3H17V9" stroke="currentColor" fill="none" stroke-width="1.8"/></svg>실시간 키워드</h3>
      <div class="bz-chips" data-noswipe>{trends.map((t,i)=>
        <button key={t.word} aria-pressed={active===t} onClick={()=>setWord(active===t?'':t.word)}>
          <b>{i+1}</b>{t.word}{active===t && ' ×'}
        </button>)}</div>
    </div>}
    <div class="bz-sort">
      {(['인기순','최신순','안 읽음'] as const).map(k=><button key={k} aria-pressed={filter===k} onClick={()=>setFilter(k)}>{k}</button>)}
      <span aria-live="polite">{rows.length}개</span>
    </div>
    {rows.map(h=>{
      const rank = filter==='인기순' && !active && ranks.get(h.id);
      return <button class="bz-post" data-buzz={h.id} key={h.id} onClick={()=>open(h)}>
        <span class="bz-meta">{rank && <b class="bz-rank">HOT {rank}</b>}
          <span class={'bz-tag tag-'+h.tag}>{h.tag}</span><span>{h.when}</span>
          {h.unread && <i role="img" aria-label="안 읽음"/>}
          <Stats post={h}/>
        </span>
        <strong>{h.title}</strong>
      </button>;
    })}
    {!rows.length && <p class="bz-none">{active ? '이 키워드에 해당하는 글이 없어요.' : filter==='안 읽음' ? '새 글을 모두 읽었어요.' : '아직 올라온 글이 없어요.'}
      {(active || filter==='안 읽음') && <button onClick={()=>{setWord('');setFilter('인기순')}}>전체 글 보기</button>}</p>}
    {rows.length>0 && <p class="bz-note">최근 48시간 동안 팬들이 쓴 글이에요. 실제 상황과 다를 수 있어요.</p>}
    {selected && <Detail s={s} post={selected} close={()=>setSelected(undefined)}/>}
  </section>;
}

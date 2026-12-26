import { PulseFace } from './PulseFace';
import { anonHandle } from './ids';
import { buzzLines, saveBuzzLine, sourceName, type BuzzNote } from '../../core/buzzNotes';
import { BuzzClip, publicClip } from '../PublicMotion';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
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

export function BuzzDetail({s,run,id,close}:Props & {id:string;close:()=>void}){
  const post=buzzBoard(s,R).find(p=>p.id===id);
  const clip=publicClip(s,id);
  const [editing,edit]=useState(false);
  const [line,select]=useState(0);
  const [source,choose]=useState<BuzzNote['source']>('text');
  const body=useRef<HTMLDivElement>(null);
  const scroll=useRef(0);
  const saved=s.feed?.buzzNotes?.filter(n=>n.id===id && n.at===post?.at)??[];
  useLayoutEffect(()=>{if(body.current)body.current.scrollTop=editing?0:scroll.current},[editing]);
  if(!post)return <button onClick={close}>원문 열람 기간이 끝났어요. 목록으로</button>;
  const lines=buzzLines(post);
  function pick(i:number){
    select(i);
    const prior=saved.find(n=>n.line===i)?.source;
    choose(prior && prior===clip?.kind?prior:'text');
  }
  function begin(i:number){
    scroll.current=body.current?.scrollTop??0;
    pick(i);
    edit(true);
  }
  const sources:BuzzNote['source'][]=clip?['text',clip.kind]:['text'];
  return <section class="bz-detail bz-reading" aria-labelledby="bz-title" data-noswipe>
    <header><button onClick={editing?()=>edit(false):close} aria-label="닫기"><svg class="pu-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button><b>PULSE</b>{editing?'기록할 문장 선택':'게시글'}</header>
    <div class="bz-body" ref={body}>
      <div class={clip?'bz-grid has-media':'bz-grid'}>
        <div>
          <div class="bz-meta"><PulseFace who={{kind:'anon',id}}/><b class="pu-name">익명</b><small class="pu-at">@{anonHandle(id)} · {post.when}</small><span class={'bz-tag tag-'+post.tag}>{post.tag}</span><Stats post={post}/></div>
          <h2 id="bz-title">{post.title}</h2>
          {(editing||post.body)&&lines.map((text,i)=><button key={i} class={'bz-line'+(saved.some(n=>n.line===i)?' recorded':'')}
            aria-pressed={editing?i===line:undefined} onClick={()=>editing?pick(i):begin(i)}>
            {editing && <span aria-hidden="true">{i===line?'✓':'＋'}</span>}{text}
          </button>)}
        </div>
        {clip && <BuzzClip key={id} clip={clip}/>}
        {editing && <div class="bz-proof">
          <b>공개 출처　·　{sourceName[source]}</b>
          <div>{source==='text'?'익명 글의 문장을 그대로 인용해요.':source==='stage'?'게시글에 연결된 무대를 함께 기록해요.':'공개된 연속 사진을 함께 기록해요.'}</div>
        </div>}
        {editing && clip && <div class="bz-sources">{sources.map(k=>
          <button key={k} aria-pressed={source===k} onClick={()=>choose(k)}>{sourceName[k]}</button>)}</div>}
      </div>
      <div class="bz-side">
        <h3>댓글 <em>{post.replies.length}</em></h3>
        {post.replies.map((text,i)=><div class="bz-reply" key={i}><PulseFace who={{kind:'anon',id:id+i}}/><b>익명 {i+1}</b><small class="pu-at">@{anonHandle(id+i)}</small><p>{text}</p></div>)}
        {!post.replies.length && <p class="bz-none">아직 댓글이 없어요.</p>}
      </div>
    </div>
    <div class="bz-actions">
      {editing?<><button onClick={()=>edit(false)}>취소</button>
        <button onClick={()=>{run(x=>saveBuzzLine(x,R,id,line,source));edit(false)}}>저장한 글에 담기</button></>:
        <><span role="status">{saved.length?'저장한 글에 '+saved.length+'문장 저장됨':''}</span><button onClick={()=>begin(0)}>문장 담기</button></>}
    </div>
  </section>
}

export function BuzzBoard({s,run,selected,openPost,split,reset,expanded}:Props & {split?:boolean;reset?:()=>void;expanded?:boolean;selected?:string;openPost?:(id:string)=>void}) {
  const [local,setLocal]=useState<string>();
  const [filter,setFilter] = useState<'인기순'|'최신순'|'안 읽음'>('인기순');
  const [word,setWord] = useState('');

  const all = buzzBoard(s,R);
  const ranked = trendsView(s,R);
  const trends = split&&!ranked.length ? [...new Set(all.map(h=>h.tag).filter(Boolean))].map(word=>({word})) : ranked;
  const active = trends.find(t => t.word === word);
  const ranks = new Map(hotView(s,R).map((h,i)=>[h.id,i+1]));
  const rows = all.filter(h => (!active || (ranked.length ? h.keywords.includes(active.word) || h.title.includes(active.word) : h.tag===active.word))
    && (filter !== '안 읽음' || h.unread));
  if (filter === '인기순') rows.sort((a,b)=>(ranks.get(a.id) ?? Infinity)-(ranks.get(b.id) ?? Infinity));
  else rows.sort((a,b)=>b.at-a.at);
  function open(post:Thread) {
    (openPost??setLocal)(post.id);
    if (post.unread) run(x=>readBuzz(x,post.id));
  }
  const current=all.find(h=>h.id===selected)??rows[0];
  useEffect(()=>{
    if(split&&expanded&&current&&!selected)open(current);
  },[split,expanded]);
  if(local)return <BuzzDetail s={s} run={run} id={local} close={()=>setLocal(undefined)}/>;
  const board=<section class="bz-board" aria-label="BUZZ 커뮤니티">
    {trends.length>0 && <div class="bz-trends">
      <h3><svg width="18" height="16" viewBox="0 0 18 16" aria-hidden="true"><path d="M1 13L7 7L10 10L17 3M11 3H17V9" stroke="currentColor" fill="none" stroke-width="1.8"/></svg>{ranked.length?'지금 뜨는 키워드':'게시글 태그'}</h3>
      <div class="bz-chips" data-noswipe>{trends.map((t,i)=>
        <button key={t.word} aria-pressed={active===t} onClick={()=>{reset?.();setWord(active===t?'':t.word)}}>
          {ranked.length?<b>{i+1}</b>:'#'}{t.word}{active===t && ' ×'}
        </button>)}</div>
    </div>}
    <div class="bz-sort">
      {(['인기순','최신순','안 읽음'] as const).map(k=><button key={k} aria-pressed={filter===k} onClick={()=>{reset?.();setFilter(k)}}>{k}</button>)}
      <span aria-live="polite">{rows.length}개</span>
    </div>
    <div class="bz-rows">
    {rows.map(h=>{
      const rank = filter==='인기순' && !active && ranks.get(h.id);
      return <button aria-current={(split?current?.id:selected)===h.id} class="bz-post" data-buzz={h.id} key={h.id} onClick={()=>open(h)}>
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

    </div>
  </section>;
  if(!split)return board;
  return <div class="read-pair">{board}
    <div class="read-body" onClick={()=>{if(current?.unread)open(current)}}>
      {current&&<BuzzDetail s={s} run={run} key={current.id} id={current.id} close={()=>reset?.()}/>}
    </div>
  </div>;
}

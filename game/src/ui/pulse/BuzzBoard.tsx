import { anonHandle } from './ids';
import { buzzLines, saveBuzzLine, sourceName, type BuzzNote } from '../../core/buzzNotes';
import { BuzzClip, publicClip } from '../PublicMotion';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { buzzBoard, hotView, pulseView, readBuzz, trendsView } from '../../core/feed';
import feedUi from '../../../data/feed-ui.json';
import UI from '../../../data/pulse-ui.json';
import { Num } from '../num';
import { BackButton } from './Account';
import { Backdrop } from './PostDetail';
import { A, Avatar, PostLine, Tabs } from './parts';
import { shortName } from './short-name';
import type { GameState } from '../../core/model';
import { R } from '../../game';
import { ReactIcon } from '../post-body';

type Thread = ReturnType<typeof buzzBoard>[number];
type Props = { s: GameState; run: (f: (s: GameState) => unknown) => void };
type Links = { openPost?: (id: string) => void; openAccount?: (id: string) => void };

function Stats({post}: {post: Thread}) {
  return <span class="bz-stats">
    <span aria-label={'추천 '+post.up}><ReactIcon kind="like"/>{post.up}</span>
    <span aria-label={'댓글 '+post.replies.length}><ReactIcon kind="comment"/>{post.replies.length}</span>
  </span>;
}

export function BuzzDetail({s,run,id,close,openPost=()=>{},openAccount=()=>{}}:Props & Links & {id:string;close:()=>void}){
  const post=buzzBoard(s,R).find(p=>p.id===id);
  const clip=publicClip(s,id);
  const [editing,edit]=useState(false);
  const [line,select]=useState(0);
  const [source,choose]=useState<BuzzNote['source']>('text');
  const [quoted,setQuoted]=useState(false);
  const side=useRef<HTMLDivElement>(null);
  const body=useRef<HTMLDivElement>(null);
  const scroll=useRef(0);
  const saved=s.feed?.buzzNotes?.filter(n=>n.id===id && n.at===post?.at)??[];
  // 담기를 시작하거나 끝내도 글은 읽던 자리, 오른쪽은 담기 안내가 보이게 맨 위
  useLayoutEffect(()=>{if(body.current)body.current.scrollTop=scroll.current;if(editing&&side.current)side.current.scrollTop=0},[editing]);
  if(!post)return <div class="pa pa-detail bz-detail"><header class="bz-head"><BackButton back={close}/></header><p class="pa-empty"><button type="button" class="pa-link" onClick={close}>원문 열람 기간이 끝났어요. 목록으로</button></p></div>;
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
  const quotes=pulseView(s,R,200).filter(x=>!x.scheduled&&x.quote?.id===id).sort((a,b)=>b.at-a.at);
  const names=s.members.filter(m=>(post.title+' '+post.body).includes(shortName(m.name))).map(m=>m.name);
  return <div class={'pa pa-detail k-anon bz-detail'+(clip?' has-clip':'')} data-buzz-detail={id} data-noswipe>
    <div class="pa-stage">
      {clip?<div class="pa-media pic"><div class="bz-body"><BuzzClip key={id} clip={clip}/></div></div>:<Backdrop s={s} names={names}/>}
      <div class="pa-caption">
        <div class="pa-author"><Avatar s={s} who={{kind:'anon',id}}/><span><span class="pa-l1"><b>{UI.anonName}</b></span><small>@{anonHandle(id)} · {post.when} · {post.tag}</small></span></div>
        <div class="pa-bodytext" ref={body} data-noswipe>
          <h2 id="bz-title">{post.title}</h2>
          {(editing||post.body)&&lines.map((text,i)=><button type="button" key={i} class={'bz-line'+(saved.some(n=>n.line===i)?' recorded':'')}
            aria-pressed={editing?i===line:undefined} onClick={()=>editing?pick(i):begin(i)}>
            {editing && <span aria-hidden="true">{i===line?'✓':'＋'}</span>}{text}
          </button>)}
        </div>
        <p class="pa-counts"><span class="h" aria-label={'추천 '+post.up}><ReactIcon kind="like"/><Num value={post.up}/></span><span><ReactIcon kind="comment"/>{A.replies} <Num value={post.replies.length}/></span></p>
      </div>
      <header class="bz-head"><BackButton back={editing?()=>edit(false):close}/></header>
    </div>
    <div class="pa-side-col">
      <Tabs tabs={[['r',<>{A.replies} {post.replies.length}</>],['q',<>{A.quotes} {quotes.length}</>]]} on={quoted?'q':'r'} pick={k=>setQuoted(k==='q')} label={A.replies}>
        <span class="pa-acts">{editing?<><button type="button" class="pa-link" onClick={()=>edit(false)}>취소</button>
          <button type="button" class="pa-link pa-keep" onClick={()=>{run(x=>saveBuzzLine(x,R,id,line,source));edit(false)}}>저장한 글에 담기</button></>
          :<button type="button" class="pa-link pa-keep" onClick={()=>begin(0)}>문장 담기</button>}</span>
      </Tabs>
      <div class="pa-scroll" ref={side} data-noswipe>
        {editing?<>
          <div class="bz-proof"><b>기록할 문장 선택</b>
            <b>공개 출처　·　{sourceName[source]}</b>
            <div>{source==='text'?'익명 글의 문장을 그대로 인용해요.':source==='stage'?'게시글에 연결된 무대를 함께 기록해요.':'공개된 연속 사진을 함께 기록해요.'}</div>
          </div>
          {clip && <div class="bz-sources">{sources.map(k=><button type="button" class="pa-link" key={k} aria-pressed={source===k} onClick={()=>choose(k)}>{sourceName[k]}</button>)}</div>}
        </>:saved.length>0 && <p class="pa-more" role="status">저장한 글에 {saved.length}문장 저장됨</p>}
        {quoted?<>
          {!quotes.length && <p class="pa-empty">{A.noQuotes}</p>}
          <ul>{quotes.map(x=><li key={x.id} class="pa-item"><PostLine s={s} p={x} open={openPost} profile={openAccount}/></li>)}</ul>
        </>:<>
          {!post.replies.length && <p class="pa-empty">{feedUi.pulse.detail.noComments}</p>}
          <ul class="pa-replies">{post.replies.map((text,i)=><li class="pa-reply" key={i}>
            <span class="pa-avbtn"><Avatar s={s} who={{kind:'anon',id:id+i}}/></span>
            <span class="pa-replytx"><span class="pa-l1"><b>{UI.anonName} {i+1}</b><small>@{anonHandle(id+i)}</small></span><span class="pa-text">{text}</span></span>
          </li>)}</ul>
        </>}
      </div>
    </div>
  </div>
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

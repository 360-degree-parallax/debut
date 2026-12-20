import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { GameState } from '../../core/model';
import { privateDraft, reviewPlan } from '../../core/feed';
import { availableSources, holdReview, matches, recorded, recordSource, reviewLines,
  reviewNotice, reviewPhrases, reviewWords, submitReview, type HeldReview, type Source } from '../../core/wordReview';
import { R } from '../../game';
import { Pfp } from '../Pfp';
import { portraitUrl } from '../Face';
import { personalPath } from './PersonalPulse';
import './proof-desk.css';

type Props = {
  s: GameState; uid: string; version: string; back: () => void;
  run: (fn: (x: GameState) => unknown) => void; origin?: string;
};
const sessions = new WeakMap<GameState, Map<string,HeldReview>>();
const selfie = personalPath('J14',2);

export function ProofDesk({s,uid,version,run,back,origin='PULSE'}:Props) {
  const task = s.feed!.tasks.find(t=>t.uid===uid)!;
  const plan = reviewPlan(s,uid)!;
  const photoTask = privateDraft(task);
  const pane = useRef<HTMLDivElement>(null);
  const book = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const [draft,setDraft] = useState<HeldReview>(() => {
    const old = sessions.get(s)?.get(uid) ?? task.heldReview;
    return old?.version===version ? old : {version,scroll:0};
  });
  const [page,show] = useState<'edit'|'preview'|'reject'>('edit');
  const [source,read] = useState<Source>();
  const [line,select] = useState<number>();
  const [expanded,expand] = useState(false);
  const [error,warn] = useState(()=>reviewNotice(s,uid));
  const sources = availableSources(s);
  const words = reviewWords(plan.original);
  const {photo,proof,index,filter=0} = draft;
  const reason = proof && matches(s,uid,proof) && sources.find(c=>c.id===proof.source);
  const edited = !!reason && draft.choice==='fix';
  const saved = source && recorded(s,source.id);
  const lines = reviewLines(s,uid,plan.original,plan.publish.fix);
  const selected = lines.flatMap(l=>reviewPhrases(task.item,l.start,l.end)).find(q=>q.index===index);
  const phrase = (l:typeof lines[number])=>words.slice(l.start,l.end).join(' ');
  const replacement = lines.find(l=>l.replacement)?.replacement;
  useLayoutEffect(()=>{if(pane.current)pane.current.scrollTop=page==='edit'?draft.scroll:0},[page]);
  useLayoutEffect(()=>{if(book.current)book.current.scrollTop=0},[source,filter]);
  function update(change:Partial<HeldReview>) {
    const next = {...draft,scroll:pane.current?.scrollTop??0,...change};
    if(!sessions.has(s)) sessions.set(s,new Map());
    sessions.get(s)!.set(uid,next);
    setDraft(next);
    warn('');
  }
  function browse(c?:Source) {
    read(c); select(undefined); warn(''); expand(true);
  }
  function compare(c:Source) {
    run(x=>{
      if(!recorded(x,c.id) && (line===undefined || !recordSource(x,c.id,line))){
        warn('공개 조건이나 당사자의 부탁이 담긴 줄을 찾아보세요.'); return;
      }
      if(index===undefined){warn('수첩에 기록했어요. 원고에서 대조할 구절을 짚어 주세요.');return}
      const candidate = {source:c.id,index};
      if(!matches(x,uid,candidate)){warn('이 구절을 고칠 근거가 부족해요.');return}
      update({proof:candidate});
      browse(); expand(false);
      requestAnimationFrame(()=>pane.current?.querySelector('.pd-note')?.scrollIntoView({block:'nearest'}));
    });
  }
  function preview(){
    if(photoTask && !photo){warn('준희의 비공개 사진을 교체하거나 제외해 주세요.');return}
    if(photoTask && !edited){warn('공개 조건이 있는 원고예요. 수첩과 대조해 주세요.');return}
    update({}); show('preview');
  }
  function finish(hold=false) {
    if(busy.current || (!hold && page==='edit'))return;
    busy.current=true;
    run(x=>{
      const message=hold
        ? holdReview(x,uid,{...draft,scroll:pane.current?.scrollTop??0}) ? null : '원고가 바뀌었어요. 다시 확인해 주세요.'
        : submitReview(x,R,uid,version,page==='reject'?'block':edited?'fix':'ok',proof,photo);
      if(message){busy.current=false;warn(message);return}
      sessions.get(s)?.delete(uid);
      back();
    });
  }
  const edit=page==='edit';
  return <div class="wr pd" data-review={uid} data-comparing={edit && !!selected && !!source}>
    <div class="wr-top"><button onClick={()=>edit?back():show('edit')}>‹ {edit?origin:'원고'}</button>
      <b>PULSE · {edit?'멤버 글 검수':page==='reject'?'게시 반려':'공개 미리보기'}</b>
      <button disabled={!edit} onClick={()=>expand(!expanded)}>수첩</button></div>
    <div class={'pd-grid'+(expanded?' expanded':'')+(edit?'':' single')}>
      <div class="pd-paper" ref={pane}>
        <div class="pd-row"><Pfp who={plan.memberId} name={plan.member} size={40}/><b>{plan.member}</b>
          <span>{plan.deadlineDay===s.day?'오늘':'DAY '+(plan.deadlineDay+1)} 밤까지</span></div>
        {edit ? <>
          {lines.map((l,n)=><div class="pd-line" key={l.start}><span>0{n+1}</span>
            {edited && l.replacement ? <div><del>{phrase(l)}</del><br/><strong>↳ {l.replacement}</strong></div> :
              <div>{reviewPhrases(task.item,l.start,l.end).map(({index:k,text:word})=>{
                return <button key={k} data-word={k} aria-pressed={index===k}
                  onClick={()=>{update({index:k});browse()}}>{word}</button>
              })}</div>}
          </div>)}
          {reason ? <div class="pd-note"><b>{reason.title}</b> · {reason.memo}
            {!edited&&<p>교정안　{replacement}</p>}
            <button onClick={()=>update({choice:edited?undefined:'fix'})}>{edited?'원문 복원':'수정 적용'}</button></div>
            : <p>구절을 짚고 수첩의 기록과 대조하세요.</p>}
        </> : page==='reject'?<p>이 글을 공개하지 않고 검수를 끝낼까요?</p>:
          <p class="pd-copy">{edited?plan.publish.fix:plan.original}</p>}
        {photoTask && page!=='reject'&&<div class="pd-photo">
          {photo==='selfie'&&<img src={portraitUrl(selfie)} alt="안준희 셀카"/>}
          {edit&&<div><b>{photo==='omit'?'첨부 제외':photo==='selfie'?'공개용 셀카':'비공개 원본 · 대기실에서 잠든 준희'}</b><br/>
            <button onClick={()=>update({photo:photo==='selfie'?undefined:'selfie'})}>{photo==='selfie'?'원본 복원':'셀카로 교체'}</button>
            {photo!=='omit'&&<button onClick={()=>update({photo:'omit'})}>첨부 제외</button>}</div>}
        </div>}
      </div>
      {edit&&<div class="pd-book" ref={book}>
        {source ? <>
          <button onClick={()=>browse()}>‹ 수첩 목록</button>
          <h3>{source.title} · {source.from}</h3>
          <p>{saved?source.memo:'기억할 한 줄을 선택하세요.'}</p>
          {source.quote.map((q,j)=><button class="pd-quote" key={j} disabled={saved}
            aria-pressed={(saved?source.key:line)===j} onClick={()=>{select(j);warn('')}}>{q}</button>)}
          <button class="pd-main" disabled={!saved&&line===undefined} onClick={()=>compare(source)}>
            {saved?'구절과 대조하기':selected?'기록하고 대조하기':'수첩에 기록하기'}</button>
        </> : <>
          <h3>업무수첩</h3>
          {selected&&<p>선택한 구절　<em>{selected.text}</em></p>}
          {['전체','업무','멤버'].map((label,j)=><button aria-pressed={filter===j} key={j} onClick={()=>update({filter:j})}>{label}</button>)}
          {sources.filter(c=>!filter||filter===(c.member?2:1)).map(c=>
            <button class="pd-row" data-source={c.id} key={c.id} onClick={()=>browse(c)}>
              <b>{c.title}</b><span>{c.from} · {recorded(s,c.id)?'기록됨':'원문 보기'} ›</span>
            </button>)}
        </>}
      </div>}
    </div>
    {error&&<div role="alert">{error}</div>}
    <div class="pd-foot">{edit?<><button onClick={()=>finish(true)}>보류</button>
      <button onClick={()=>{update({});show('reject')}}>게시 반려</button>
      <span>{photoTask?'만료 시 미게시':'만료 시 원문 자동 공개'}</span>
      <button class="pd-main" onClick={preview}>공개 미리보기</button></>:
      <><button onClick={()=>show('edit')}>원고 수정</button>
        <button class="pd-main" data-confirm onClick={()=>finish()}>{page==='reject'?'반려하기':'게시하기'}</button></>}
    </div>
  </div>
}

import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { GameState } from '../../core/model';
import { useBack } from '../navigation';
import { cutById } from '../../core/pulsePhotos';
import { approvedRevision, bibleEntry, privateDraft, reviewPlan } from '../../core/feed';
import { expressions, availableSources, holdReview, matches, recorded, recordSource, reviewLines,
  reviewNotice, reviewPhrases, reviewWords, submitReview, type HeldReview, type Source } from '../../core/wordReview';
import feed from '../../../data/feed.json';
import { R } from '../../game';
import { Pfp } from '../Pfp';
import { portraitUrl } from '../Face';
import { personalPath } from './PersonalPulse';
import './proof-desk.css';

type Props = {
  changed:boolean; s: GameState; uid: string; version: string; back: () => void;
  run: (fn: (x: GameState) => unknown) => void; origin?: string;
};
const sessions = new WeakMap<GameState, Map<string,HeldReview>>();
const selfie = personalPath('J14',2);

export function ProofDesk({changed,s,uid,version,run,back,origin='PULSE'}:Props) {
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
  const [photoOpen,setPhotoOpen] = useState(false);
  const [error,warn] = useState(()=>changed?'원고가 바뀌었어요. 새 원문을 확인해 주세요.':reviewNotice(s,uid));
  const sources = availableSources(s);
  const words = reviewWords(plan.original);
  const {photo,proof,index,filter=0} = draft;
  const reason = proof && matches(s,uid,proof) && sources.find(c=>c.id===proof.source);
  const options=expressions(task.item,task.cutId);
  const cut=cutById(plan.cutId);
  const edited = !!(reason||options.length) && draft.choice==='fix';
  const copy = edited ? (draft.alternate ? options[2] : plan.publish.fix) : plan.original;
  const saved = source && recorded(s,source.id);
  const lines = reviewLines(s,uid,plan.original,plan.publish.fix);
  const phrase = (l:typeof lines[number])=>words.slice(l.start,l.end).join(' ');
  // 관련 기록에는 필요한 출처도 포함하되 정답 순서나 강조로 드러내지 않는다.
  const target=cut?bibleEntry(cut.id)?.evidence:feed.drafts[task.item]?.evidence;
  const context=plan.original+' '+(cut?.alt??'');
  const related=sources.filter(c=>c.member===plan.memberId ||
    (c.member && context.includes(c.from.slice(1))) ||
    (/사진|셀카/.test(context) && /사진|숙소/.test(c.memo)) ||
    recorded(s,c.id));
  const shortlist=[...new Set([...related,...sources])].filter(c=>c.id!==target).slice(0,3);
  const required=sources.find(c=>c.id===target);
  if(required)shortlist.splice(task.item%3,1,required);
  const rows=filter===1?sources:shortlist;
  const canContinue=!photoTask || (edited && !!photo && !photoOpen);
  const editingPhoto=photoTask && edited && (!photo || photoOpen);
  function exit(){
    if(page!=='edit'){show('edit');warn('')}
    else if(source)browse();
    else if(photoOpen)setPhotoOpen(false);
    else back();
  }
  useBack(origin==='POST'?'mail':origin==='HOME'?'today':'pulse',exit,3);
  useLayoutEffect(()=>{if(pane.current)pane.current.scrollTop=page==='edit'?draft.scroll:0},[page]);
  useLayoutEffect(()=>{if(book.current)book.current.scrollTop=0},[source,filter,index,edited,reason,editingPhoto]);
  function update(change:Partial<HeldReview>) {
    const next = {...draft,scroll:pane.current?.scrollTop??0,...change};
    if(!sessions.has(s)) sessions.set(s,new Map());
    sessions.get(s)!.set(uid,next);
    setDraft(next);
    warn('');
  }
  function browse(c?:Source) {
    read(c); select(undefined); warn('');
  }
  function compare(c:Source) {
    run(x=>{
      if(!recorded(x,c.id) && (line===undefined || !recordSource(x,c.id,line))){
        warn('공개 범위나 부탁을 짚어 보세요.'); return;
      }
      if(index===undefined){warn('수첩에 기록했어요. 원고에서 대조할 구절을 짚어 주세요.');return}
      const candidate = {source:c.id,index};
      if(!matches(x,uid,candidate)){warn('이 구절을 고칠 근거가 부족해요.');return}
      update({proof:candidate});
      browse();
      requestAnimationFrame(()=>pane.current?.querySelector('.pd-change')?.scrollIntoView({block:'nearest'}));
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
        : submitReview(x,R,uid,version,page==='reject'?'block':edited?'fix':'ok',proof,photo,edited && page==='preview' && draft.alternate);
      if(message){busy.current=false;warn(message);return}
      sessions.get(s)?.delete(uid);
      back();
    });
  }
  const edit=page==='edit';
  const shownCut=cut && (edited?approvedRevision(cut.id)??cut:cut);
  const ready=!!reason&&!edited;
  const advance=<button class="pd-main" data-next onClick={preview}>게시 전 확인　›</button>;
  const notice=<span class="pd-deadline">{photoTask?'마감 시 미게시':'마감 시 원문 공개'}</span>;
  function pick(k:number){
    update({index:k,proof:undefined,choice:undefined});
    if(!source)select(undefined);
  }
  function restore(){
    update({proof:undefined,choice:undefined,alternate:false,index:undefined});
    setPhotoOpen(false);
    browse();
  }
  function attachment(value:HeldReview['photo']){
    update({photo:value});
    setPhotoOpen(false);
  }
  return <div class="wr pd" data-review={uid}>
    <div class="wr-top">
      <button onClick={edit?back:exit}>‹　{edit?origin:'원고'}</button>
      <b>{edit?'1 / 2　원고 검수':page==='reject'?'게시 안 함':'2 / 2　게시 전 확인'}</b>
      <span>{plan.deadlineDay===s.day?'오늘':'DAY '+(plan.deadlineDay+1)} 밤까지</span>
    </div>
    <div class={'pd-grid'+(edit?'':' single')}>
      <div class="pd-paper">
        <div class="pd-row"><Pfp who={plan.memberId} name={plan.member} size={34}/>
          <b>{plan.member}</b><small>개인 PULSE</small><span>{task.heldReview?'보류 중':'공개 전'}</span>
        </div>
        <div class="pd-scroll" ref={pane}>
          {!edit ? <div class="pu-publish pd-copy">{page==='reject'?'이 글은 공개하지 않고 검수를 끝낼까요?':copy}</div>
          : options.length ? <div class="pd-copy" aria-live="polite">{copy}</div>
          : cut ? <div class="pd-copy">{copy}</div>
          : lines.map((l,n)=><div class="pd-line" key={l.start}><span>0{n+1}</span>
            {reason && l.replacement ? <div class="pd-change">
              {!edited&&<><del>{phrase(l)}</del><br/></>}<strong>{l.replacement}</strong></div> :
              <div>{reviewPhrases(task.item,l.start,l.end).map(({index:k,text:word})=>
                <button key={k} data-word={k} aria-pressed={index===k} disabled={!!reason}
                  onClick={()=>pick(k)}>{word}</button>)}</div>}
          </div>)}
          {shownCut && page!=='reject' && <button class="pd-cut" aria-label="사진 대조"
            aria-pressed={index===-2} disabled={!edit||!!reason} onClick={()=>pick(-2)}>
            <img src={shownCut.preview} alt={shownCut.alt}/></button>}
          {photoTask && page!=='reject'&&<div class="pd-photo">
            {photo==='selfie'&&<img src={portraitUrl(selfie)} alt="안준희 셀카"/>}
            {edit && <small>{photo==='omit'?'첨부 제외':photo==='selfie'?'공개용 셀카':'비공개 원본 · 대기실에서 잠든 준희'}</small>}
          </div>}
        </div>
        <div class="pd-foot">{edit?<><button onClick={()=>finish(true)}>보류</button>
          <button onClick={()=>{update({});show('reject')}}>게시 안 함</button>
          {edited&&<button onClick={restore}>원문 복원</button>}{notice}</>:
          <><button onClick={exit}>다시 수정</button>
            <button class="pd-main" data-confirm onClick={()=>finish()}>{page==='reject'?'게시 안 함':'게시하기'}</button></>}
        </div>
      </div>
      {edit&&<div class="pd-book">
        {options.length ? <>
          <div class="pd-row"><b>표현 다듬기</b><small>표현을 골라 보세요</small></div>
          <div class="pd-scroll" ref={book}>{options.map((text,i)=>
            <button key={i} class="pd-quote" aria-pressed={(edited?draft.alternate?2:1:0)===i}
              onClick={()=>update({choice:i?'fix':'ok',alternate:i===2})}>{text}</button>)}</div>
          <div class="pd-foot">{advance}</div>
        </> : editingPhoto ? <>
          <div class="pd-row"><b>첨부 사진</b><small>공개 범위 확인</small></div>
          <div class="pd-scroll" ref={book}><div class="pd-photo"><img src={portraitUrl(selfie)} alt="준희 셀카"/>
            <div>준희 셀카<small>공개 동의를 받은 사진</small></div></div>
            <small>잠든 사진은 팬들에게 공개할 수 없어요.</small></div>
          <div class="pd-foot"><button onClick={()=>attachment('omit')}>첨부 제외</button>
            <button class="pd-action" onClick={()=>attachment('selfie')}>셀카로 교체</button></div>
        </> : reason ? <>
          <div class="pd-row"><b class="pd-success">✓ {edited?'교정 완료':'대조 완료'}</b><small>{reason.from}</small></div>
          <div class="pd-scroll" ref={book}>
            <small>“{reason.quote[reason.key]}”</small><strong>{reason.memo}</strong>
            {ready && cut && <div class="pd-photo"><img src={approvedRevision(cut.id)?.preview} alt="교체할 사진"/>{plan.publish.fix}</div>}
            {edited && photoTask && <small>{photo==='omit'?'첨부 사진을 제외했어요.':'공개용 셀카로 교체했어요.'}</small>}
          </div>
          <div class="pd-foot">{ready?<><button onClick={restore}>원문 유지</button>
            <button class="pd-action" onClick={()=>update({choice:'fix'})}>수정 적용</button></>:
            <>{photoTask&&<button onClick={()=>setPhotoOpen(true)}>사진 다시 선택</button>}{advance}</>}</div>
        </> : source ? <>
          <div class="pd-row"><button onClick={()=>browse()}>‹ 기록 목록</button><b>{source.from}</b></div>
          <div class="pd-scroll" ref={book}>
            {source.quote.map((q,j)=><button class="pd-quote" key={j} disabled={saved}
              aria-pressed={(saved?source.key:line)===j} onClick={()=>{select(j);warn('')}}>{q}</button>)}
          </div>
          <div class="pd-foot"><small role={error?'alert':undefined}>{error||(saved?'수첩에 기록됨':'근거가 될 문장을 골라 주세요.')}</small>
            <button class="pd-action" disabled={(!saved&&line===undefined)||(saved&&index===undefined)} onClick={()=>compare(source)}>
              {index===undefined?'기록하기':saved?'대조하기':'기록하고 대조하기'}</button></div>
        </> : <>
          <div class="pd-row"><b>업무수첩</b>
            <button aria-pressed={filter!==1} onClick={()=>update({filter:0})}>관련 기록</button>
            <button aria-pressed={filter===1} onClick={()=>update({filter:1})}>전체 {sources.length}</button></div>
          <div class="pd-scroll" ref={book}>{rows.map(c=>
            <button class="pd-record" data-source={c.id} key={c.id} onClick={()=>browse(c)}>
              {c.member?<Pfp who={c.member} name={c.from} size={30}/>:<span aria-hidden="true">✉</span>}
              <div>{c.title}<small>{c.from} · {c.member?'LINK':'업무'}{recorded(s,c.id)?' · 기록됨':''}</small></div>›
            </button>)}</div>
          <div class="pd-foot"><small>{index!==undefined?'대조할 기록을 열어 보세요.':cut?'첨부 사진을 눌러 대조하세요.':'원고에서 확인할 구절을 짚어 보세요.'}</small>
            {canContinue && advance}</div>
        </>}
      </div>}
    </div>
    {error&&!source&&<div role="alert">{error}<button aria-label="안내 닫기" onClick={()=>warn('')}>×</button></div>}
  </div>
}

import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { act,R } from '../game';
import { answerCheckIn, elapsed, pendingCheckIn, specialOption, ST } from '../core/studio';
import { runView } from '../core/today';
import { taskDef, taskMinutes } from '../core/tasks';
import { StudioScene } from './Studio';
import { time } from './Shift';
import { completed, pendingWork } from './work-summary';

type Pick='yes'|'no'|'special';
type Line={at:number;who?:string;text:string};
type Run=(f:(s:GameState)=>unknown)=>void;
export function runLines(s:GameState) {
  const r=s.running!, w=s.studio!;
  const lines:Line[]=[];
  for(const c of completed(s))lines.push({at:c.minute,text:c.title+' · 완료'});
  const duration=r.endsAt-r.startedAt;
  const group=['practice_group','train_team4'].includes(r.order.task);
  if(group&&['T01','T02','T03','T20'].every(id=>s.members.some(m=>m.id===id))&&!w.jobs.some(j=>j.task==='care_leave')){
    const exchange=[['진태건','이 정도?'],['표승재','네. 딱 좋아요.'],['안준희','형, 거기 제 자리인데요.'],['남도하','아.'],['표승재','……여긴 넌데.']];
    for(const [i,[who,text]] of exchange.entries()){
      const at=r.startedAt+[5,8,10,12,16][i]!;
      if(at<=s.minute&&at<r.endsAt)lines.push({at,who,text:text!});
    }
  }
  for(let step=0;step<3;step++){
    const at=r.startedAt+Math.ceil(duration*step/3);
    if(at>s.minute)break;
    const text=runView({...s,minute:at},R)?.line;
    if(text&&!lines.some(l=>l.text===text))lines.push({at,text});
  }
  const c=w.checkIn,t=ST.interrupts[w.goal]!;
  if(c?.day===s.day&&s.minute>=c.at){
    lines.push({at:c.at,who:t.who,text:t.line});
    if(c.answer){
      lines.push({at:c.at,who:'나',text:c.special?t.special:c.answer==='yes'?t.yes:t.no});
      lines.push({at:c.at,text:c.answer==='yes'?'오늘 마지막에 '+taskDef(c.job.task)?.name+' 일정을 추가했다.':'오늘은 원래 일정대로 진행한다.'});
    }
  }
  return lines.sort((a,b)=>a.at-b.at);
}
export function RunFeed({s,run,onPick}:{s:GameState;run:Run;onPick:(id:string)=>void}) {
  const w=s.studio!,r=s.running!, c=pendingCheckIn(s);
  const [pick,setPick]=useState<Pick>();
  const [unread,setUnread]=useState(0);
  const log=useRef<HTMLDivElement>(null),tail=useRef(true),count=useRef(0);
  const lines=runLines(s),t=ST.interrupts[w.goal]!, opt=specialOption(s,R);
  const end=r.endsAt+elapsed(s.queue);
  const progress=Math.min(100,100*(s.minute-r.startedAt)/Math.max(1,r.endsAt-r.startedAt));
  const jump=()=>{const el=log.current;if(el){el.scrollTop=el.scrollHeight;tail.current=true;setUnread(0);}};
  useLayoutEffect(()=>{
    const el=log.current!;
    if(tail.current||pick)jump();
    else setUnread(n=>n+Math.max(0,lines.length-count.current));
    count.current=lines.length;
  },[lines.length,!!c,pick,r.order.uid]);
  useLayoutEffect(()=>{
    window.addEventListener('debut:latest',jump);
    return ()=>window.removeEventListener('debut:latest',jump);
  },[]);
  function confirm(){
    if(!pick||!c)return;
    run(x=>{if(pendingCheckIn(x)===c)answerCheckIn(x,R,pick==='special'?'special':pick==='yes');});
    setPick(undefined);
  }
  const done=completed(s).length;
  return <div class={'run-feed'+(c?' waiting':'')}>
    <StudioScene s={s} w={w} j={r.order} onPick={onPick}/>
    <div class="rf-status"><strong>{taskDef(r.order.task)?.name}　<small>{done+1} / {done+1+s.queue.length}</small></strong>
      <b>{c?'응답 대기 Ⅱ':w.paused?'일시 정지':r.endsAt-s.minute+'분 남음'}</b></div>
    <div class="rf-track"><i style={{width:progress+'%'}}/></div>
    <div class="rf-log" ref={log} onScroll={e=>{
      const el=e.currentTarget;
      tail.current=el.scrollHeight-el.scrollTop-el.clientHeight<24;
      if(tail.current)setUnread(0);
    }}>
      {lines.map((l,i)=><div class="rf-line" key={l.at+'-'+i} data-who={l.who}>
        {l.who&&<div><b>{l.who}</b> <time>{time(l.at)}</time></div>}{l.text}
      </div>)}
      {c&&<div class="rf-choices">
        {(['yes','no','special'] as Pick[]).map(k=><button key={k} disabled={k==='special'&&!opt.open} aria-pressed={pick===k} onClick={()=>setPick(k)}>
          <b>{k==='special'&&!opt.open?'잠김　':''}{t[k]}</b>
          <small>{time(end+(k==='no'?0:taskMinutes(c.job)))} 종료　·　{k==='no'?'기존 일정 유지':taskMinutes(c.job)+'분 추가 · '+(k==='special'?t.benefit:t.preview)}</small>
          {k==='special'&&<small>{opt.name} {opt.current}/{opt.required}　{opt.ready?'✓':'○'} {t.condition}{!opt.enough&&(w.goal===2?' · 기력 부족':' · 체력 부족')}{opt.cost?' · 소모 '+opt.cost:''}</small>}
        </button>)}
        {pick&&<div class="shift-actions"><button onClick={()=>setPick(undefined)}>다시 선택</button><button onClick={confirm}>이대로 답하기　›</button></div>}
      </div>}
    </div>
    {unread>0&&<button class="rf-new" onClick={jump}>{c?'선택지로':'새 대화 '+unread} ↓</button>}
    <div class="rf-tools"><button disabled={!!c} onClick={()=>run(x=>{if(x.studio===w)w.paused=!w.paused;})}>{c?'답변 대기 중':w.paused?'▷ 계속하기':'Ⅱ  일시 정지'}</button>
      <button disabled={!!c||w.paused} onClick={()=>run(x=>{if(x.running===r)act.tick(x,r.endsAt-x.minute);})}>{c?'오늘 '+time(end)+' 종료 예정':'이번 일정 건너뛰기 »'}</button></div>
  </div>;
}
export function ReturnBar({s,go}:{s:GameState;go:()=>void}){
  if(s.studio?.started!==s.day||!['running','night'].includes(s.phase))return null;
  const r=s.running,c=pendingCheckIn(s),work=pendingWork(s);
  const status=c?'응답 대기':work?'결과 확인':r?s.studio.paused?'일시 정지':r.endsAt-s.minute+'분 남음':'오늘의 정산';
  return <button class="rf-return" onClick={()=>{go();requestAnimationFrame(()=>window.dispatchEvent(new Event('debut:latest')));}}>
    <span>{c?ST.interrupts[s.studio!.goal]!.who+'의 연락':work?.title??(r?taskDef(r.order.task)?.name:'일정 완료')}</span><b>{status}　›</b></button>;
}

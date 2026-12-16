import {useState} from 'preact/hooks';
import {createPortal} from 'preact/compat';
import type {GameState} from '../core/model';
import {slotStore,saveStore} from './save-store';
import {resumePoint,saveMeta} from '../core/save-slots';
import {closedFlowError} from '../core/opening';
import {FaceCrop} from './DayParts';
import {R} from '../game';

const db=slotStore();
const scenes={reading:'첫 주 대화',oneSong:'곡 제작',meeting:'컴백 회의',pending:'활동 결과',week:'주간 운영',day:'하루 일정'};
function Info({g,time}:{g:GameState;time?:number}){
  const m=saveMeta(g);
  return <><strong>{m.group||'데뷔 준비 중'} · {g.company.name}</strong>
    <span>{g.manager.name} {({manager:'매니저',senior:'선임',chief:'실장'})[g.career?.rank??'manager']}</span>
    <div class="od-row">{g.members.map(x=><FaceCrop key={x.id} id={x.id} size={32} round/>)}</div>
    <span>DAY {g.day+1} · {m.week}주차 · {scenes[resumePoint(g).kind]}</span>
    {time&&<small>{new Date(time).toLocaleString('ko-KR')}</small>}</>;
}
export function SlotDesk({s,dev=false,load}:{s?:GameState;dev?:boolean;load?:(g:GameState,manual?:boolean)=>void}){
  const [open,set]=useState(false),[msg,tell]=useState(''),[rev,refresh]=useState(0);
  const [slots]=useState(()=>db.list().some(x=>x.status!=='empty'));
  if(!s&&!slots)return null;
  const panel=<div class="od od-slots" key={rev}>
    {s&&<article><b>AUTO · 현재 진행</b><Info g={s}/></article>}
    {db.list().map(item=>{
      const i=item.index, saved=item.status==='ok'?db.read(i):null;
      const change=(note:string)=>{tell(note||'저장 목록을 갱신했어요.');refresh(rev+1)};
      return <article key={i}><b>SAVE 0{i}</b>
        {saved?.state?<Info g={saved.state} time={saved.savedAt}/>:<span>{item.status==='empty'?'빈 슬롯':item.status==='newer'?'새 버전에서 열어주세요.':'읽을 수 없는 기록'}</span>}
        {item.status==='ok'&&item.edited&&<small>수정된 기록</small>}
        <div class="od-row">
          {s&&item.status!=='newer'&&<button type="button" onClick={()=>{if(item.status==='empty'||confirm(i+'번 기록을 덮어쓸까요?'))change(db.write(i,s))}}>저장</button>}
          {saved?.state&&<button type="button" onClick={()=>{
            const r=db.read(i);if(!r.state)return tell(r.note||'기록이 없어요.');
            const err=!dev&&closedFlowError(r.state,R);if(err)return tell(err);
            if(!confirm(i+'번 기록에서 이어갈까요? 현재 자동 저장이 바뀝니다.'))return;
            if(load){load(r.state,true);return}
            const store=saveStore();store.read(g=>dev||!closedFlowError(g,R));
            const issue=store.write(r.state);if(issue)return tell(issue);
            location.reload();
          }}>불러오기</button>}
          {s&&item.status!=='newer'&&item.status!=='empty'&&<button type="button" onClick={()=>{if(confirm(i+'번 수동 기록을 삭제할까요?'))change(db.delete(i))}}>삭제</button>}
        </div></article>
    })}<div role="status">{msg}</div></div>;
  if(s)return <details><summary>수동 저장 · 불러오기</summary>{panel}</details>;
  return <><button type="button" class="od-load" onClick={()=>set(true)}>저장 기록 열기</button>
    {open&&createPortal(<dialog ref={d=>{if(d&&!d.open)d.showModal()}} onCancel={()=>set(false)} class="od od-modal"><button type="button" onClick={()=>set(false)}>닫기</button>{panel}</dialog>,document.body)}</>;
}

// DEC-225 「팀 기록」: 업무 기록 · 최근 7일 · 이번 달 목표 · 재화와 능력치 · 회사 통장을 한 화면으로.
import {useEffect,useRef,useState} from 'preact/hooks';
import type {GameState} from '../../core/model';
import {R} from '../../game';
import {grantPosters,pendingPosters} from '../../core/team-record';
import {Posters} from './Posters';
import {Member} from './Member';
import {Day} from './Day';
import {More} from './More';
import {Fans} from './Fans';
import {Money,MoneyFlow,type FlowPick} from './Money';
import type {ShopId} from './money-view';
import {Plan} from './Plan';
import {Done} from './Done';
import {Wall} from './Wall';
import {T,type Run} from './common';
import '@fontsource-variable/noto-sans-kr';
import '@fontsource-variable/space-grotesk';
import './record.css';

export type RecordStart='posters'|'money'|'plan'|'fans';
type View={k:RecordStart|'wall'}|{k:'flow';pick:FlowPick}|{k:'member'|'more';id:string}|{k:'day';id:string;day:number};
export interface RecordLinks{
  close:()=>void;openWeek:()=>void;openPick:(block:number,act:string)=>void;
  openMember:(id:string)=>void;openProfile:(id:string)=>void;openShop:(id:ShopId)=>void;invest:()=>void;openTickets:()=>void;
}
export function TeamRecord({s,run,start,links}:{s:GameState;run:Run;start:RecordStart;links:RecordLinks}){
  const ref=useRef<HTMLDialogElement>(null);
  const [stack,setStack]=useState<View[]>(()=>start==='posters'?[{k:'posters'}]:[{k:start}]);
  // 열 때 기준에 닿은 포스터(한 번만). 받기는 바로 저장하고, 창은 차례로 보여 줌
  const [queue,setQueue]=useState(()=>pendingPosters(s,R));
  useEffect(()=>{if(queue.length)run(x=>{grantPosters(x,R)})},[]);
  useEffect(()=>{const el=ref.current!;if(!el.open)el.showModal();el.focus();return()=>{if(el.open)el.close()}},[]);
  // 차오르는 움직임: 누르면 바로 끝
  const [still,setStill]=useState(false),filling=useRef(false);
  // 차는 중에 포스터를 누르면 채우기만 끝냄(들어가는 건 한 번 더)
  const rising=()=>ref.current!.getAnimations({subtree:true}).some(a=>(a as CSSAnimation).animationName==='tr-rise'&&a.playState==='running');
  const view=stack.at(-1)!;
  const go=(v:View)=>setStack([...stack,v]);
  const swap=(v:View)=>setStack([...stack.slice(0,-1),v]);
  const back=()=>stack.length>1?setStack(stack.slice(0,-1)):links.close();
  const nextMember=(id:string)=>{const i=s.members.findIndex(m=>m.id===id);return s.members[(i+1)%s.members.length]!.id};
  const got=queue[0];
  const page=()=>{
    if(got)return <Done s={s} got={got} more={queue.length>1} next={()=>setQueue(queue.slice(1))} wall={()=>{setQueue([]);go({k:'wall'})}}/>;
    switch(view.k){
      case 'posters':return <Posters s={s} back={back} open={id=>go({k:'member',id})} go={k=>go({k})}/>;
      case 'member':return <Member key={view.id} s={s} id={view.id} back={back} pick={id=>swap({k:'member',id})}
        openDay={day=>go({k:'day',id:view.id,day})} openMore={()=>go({k:'more',id:view.id})} openWeek={links.openWeek} openTeam={()=>links.openMember(view.id)}/>;
      case 'day':return <Day s={s} run={run} day={view.day} id={view.id} back={back} move={day=>swap({k:'day',id:view.id,day})} openMoney={()=>go({k:'money'})} openMember={links.openMember} openProfile={links.openProfile}/>;
      case 'more':return <More key={view.id} s={s} id={view.id} back={back} other={()=>swap({k:'more',id:nextMember(view.id)})} put={links.openPick}/>;
      case 'fans':return <Fans s={s} back={back}/>;
      case 'money':return <Money s={s} back={back} tickets={links.openTickets} open={links.openShop} invest={links.invest} flow={()=>go({k:'flow',pick:{mode:'recent'}})}/>;
      case 'flow':return <MoneyFlow s={s} back={back} pick={view.pick} move={pick=>swap({k:'flow',pick})} open={links.openShop} invest={links.invest}/>;
      case 'plan':return <Plan s={s} back={back} openWeek={links.openWeek} openMember={id=>go({k:'member',id})}/>;
      case 'wall':return <Wall s={s} back={back}/>;
    }
  };
  return <dialog ref={ref} class={'tr'+(still?' is-still':'')} aria-label={T.title} tabIndex={-1}
    onPointerDown={()=>{filling.current=rising();setStill(true)}}
    onClickCapture={e=>{if(filling.current&&(e.target as Element).closest('.tr-poster'))e.stopPropagation();filling.current=false}} onCancel={e=>{e.preventDefault();if(got)setQueue(queue.slice(1));else back()}}>
    {page()}
  </dialog>;
}

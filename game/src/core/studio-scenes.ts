import { note, open, when } from './story-mark';
import {bandPoints} from './gain-band';
import data from '../../data/studio-scenes.json';
import type {GameState} from './model';
import type {Rules} from './config';
import type {Mode,StudioState} from './studio';
import {absNow,ensureChat} from './chat';
import {applyEvent,type Delta} from './events';
import {growthAmount} from './effects';
import {familiarity} from './raising';

export type Request={id:string;day:number;end?:number;answer?:'lesson'|'talk'|'later';reunion?:number};
export function reunionText(request:Request){
  return request.answer&&data.find(x=>x.id===request.id)?.returnScene[request.answer];
}
export function pending(w:StudioState){
  const last=w.requests?.at(-1);
  if(last&&last.end===undefined&&w.day>last.day)return data.find(x=>x.id===last.id);
}
function send(s:GameState,id:string,text:string){
  const ch=ensureChat(s),at=absNow(s),tpl='studio:'+id;
  ch.threads.push({id:`c${s.day}.${ch.seq++}:${tpl}`,kind:'member',room:id,tpl,members:[id],at,
    lines:[{at,from:id,text}],turn:-1,status:'read',read:false,chosen:[],vars:{}});
}
export function settle(s:GameState,w:StudioState,R:Rules){
  const cfg=R.studio;
  const r=w.receipts.at(-1)!;
  const deltas:Delta[]=[];
  const active:Record<string,Mode>={};
  for(const [id,mode] of Object.entries(r.parallel)){
    if(mode==='phone'||w.jobs.some(j=>j.task==='care_leave'&&j.members.includes(id)))continue;
    const spent=w.receipts.slice(0,-1).reduce((n,x)=>x.day===s.day&&x.parallel[id]&&x.parallel[id]!=='phone'?n+x.minutes:n,0);
    const ratio=Math.min(r.minutes,cfg.parallelMinutes-spent)/cfg.parallelMinutes;
    if(ratio<=0)continue;
    active[id]=mode;
    if(mode!=='rest'){
      const by=bandPoints(cfg.pointScale*growthAmount(s,id,mode,cfg.parallelGrowth,R)*familiarity(s,id,'train_solo',R,mode).mult,'side',R)/cfg.pointScale*ratio; // DEC-408: 두 시간치 폭을 쓴 시간만큼
      deltas.push({kind:'skill',member:id,skill:mode,by});
    }
    deltas.push({kind:'state',member:id,stat:'stamina',by:ratio*(mode==='rest'?cfg.parallelRest:-cfg.parallelFatigue)});
  }
  if(deltas.length)applyEvent(s,{id:'studio/'+r.id,day:s.day,minute:s.minute,kind:'studio',deltas,contacts:[],memories:[]},R);
  const early=s.day<cfg.sceneStartDay,asks=(id:string)=>when(s,'STUDIO/'+id,!early)&&open(s,'STUDIO/'+id);
  if(s.day===cfg.recordingDay||early&&!data.some(x=>asks(x.id)))return;
  const list=w.requests??=[],last=list.at(-1);
  // 답장 당일에는 이어 붙이지 않는다. 전원이 실제로 다시 맞춘 날에 한 건만 기록.
  if((r.task==='practice_group'||r.task==='train_team4')&&
    ['T01','T02','T03','T20'].every(id=>s.members.some(m=>m.id===id))&&
    !w.jobs.some(j=>j.task==='care_leave')&&!list.some(x=>x.reunion===s.day)){
    const waiting=list.find(x=>x.end!==undefined&&x.end<s.day&&x.reunion===undefined&&x.answer);
    if(waiting)waiting.reunion=s.day;
  }
  if(last&&last.end===undefined){
    const p=pending(w);
    if(!p)return;
    const today=w.receipts.filter(x=>x.day===s.day&&x.members.includes(p.id));
    const lesson=today.some(x=>x.task==='train_solo'&&x.approach===p.mode);
    const talk=today.some(x=>x.task==='care_talk');
    if(!lesson&&!talk&&s.queue.length)return;
    last.end=s.day;
    last.answer=lesson?'lesson':talk?'talk':'later';
    send(s,p.id,p[last.answer]);
    note(s,R,'STUDIO/'+p.id,last.answer,'ask');note(s,R,'STUDIO/'+p.id);
    return;
  }
  if(last&&s.day-last.end!<cfg.sceneGap)return;
  // 새 부탁만 분산한다. 이미 온 부탁의 답장과 재회는 실제 수행일 그대로 둔다.
  const threshold=cfg.requestWeeks[list.length];
  if(w.mission&&threshold!==undefined&&w.week+1<threshold)return;
  const p=data.find(x=>active[x.id]===x.mode&&!list.some(y=>y.id===x.id)&&asks(x.id));
  if(p){list.push({id:p.id,day:s.day});send(s,p.id,p.ask)}
}

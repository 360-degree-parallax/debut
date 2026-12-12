import data from '../../data/studio-scenes.json';
import settings from '../../config/rules.json';
import type {GameState} from './model';
import type {Rules} from './config';
import type {Mode,StudioState} from './studio';
import {absNow,ensureChat} from './chat';
import {applyEvent,type Delta} from './events';
import {growthAmount} from './effects';
import {familiarity} from './raising';

const cfg=settings.studio.value;
export type Request={id:string;day:number;end?:number;answer?:'lesson'|'talk'|'later'};
export function pending(w:StudioState){
  const last=w.requests?.at(-1);
  if(last&&last.end===undefined&&w.day>last.day)return data.find(x=>x.id===last.id);
}
function send(s:GameState,id:string,text:string){
  const ch=ensureChat(s),at=absNow(s),tpl='studio:'+id;
  ch.threads.push({id:`c${s.day}.${ch.seq++}:${tpl}`,kind:'member',room:id,tpl,members:[id],at,
    lines:[{at,from:id,text}],turn:-1,status:'read',read:false,chosen:[],vars:{}});
}
export function settle(s:GameState,w:StudioState,R:Rules,orderId:string){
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
      const by=growthAmount(s,id,mode,cfg.parallelGrowth*ratio,R)*familiarity(s,id,'train_solo',R,mode).mult;
      deltas.push({kind:'skill',member:id,skill:mode,by});
    }
    deltas.push({kind:'state',member:id,stat:'stamina',by:ratio*(mode==='rest'?cfg.parallelRest:-cfg.parallelFatigue)});
  }
  const c=w.checkIn;
  if(c?.day===s.day&&c.uid===orderId&&c.done&&!c.failed){
    // 실제 추가 업무가 완료된 경우에만 기존 성장식과 동일한 상한을 쓴다.
    const bonus=([{id:'T20',axis:'stage'},{id:'T03',axis:'comm'},null,{id:'T01',axis:'vocal'}] as const)[w.goal];
    if(bonus){
      const by=growthAmount(s,bonus.id,bonus.axis,cfg.eventGrowth,R)*familiarity(s,bonus.id,'train_solo',R,bonus.axis).mult;
      deltas.push({kind:'skill',member:bonus.id,skill:bonus.axis,by});
    }
  }
  if(deltas.length)applyEvent(s,{id:'studio/'+r.id,day:s.day,minute:s.minute,kind:'studio',deltas,contacts:[],memories:[]},R);
  if(s.day<cfg.sceneStartDay||s.day===cfg.recordingDay)return;
  const list=w.requests??=[],last=list.at(-1);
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
    return;
  }
  if(last&&s.day-last.end!<cfg.sceneGap)return;
  const p=data.find(x=>active[x.id]===x.mode&&!list.some(y=>y.id===x.id));
  if(p){list.push({id:p.id,day:s.day});send(s,p.id,p.ask)}
}

import {contacts,requestMail,confirmation} from './contact-book';
import type {GameState} from './model';
import type {ChatThread} from './chat-model';

const speakers:Record<string,string>={승:'T01',태:'T02',도:'T03',준:'T20',나:'manager',_:'system',실:'chief',동:'coworker',행:'planner',관:'rentalDesk',김:'teacher',친:'classFriend',대:'ceo'};
export const contactNames:Record<string,string>={chief:'실장님',coworker:'전 직장 동료',rentalDesk:'대관 담당자',teacher:'김 선생님',classFriend:'영상 속 친구'};
const key=(id:string)=>'side:'+id;
const now=(s:GameState)=>s.day*1440+s.minute;
const mark=(s:GameState,value:string)=>s.chat!.life!.used.push(key(value));
const used=(s:GameState,value:string)=>s.chat?.life?.used.includes(key(value));
export const secondMonth=(s:GameState)=>!!s.firstWeek08?.free && s.day>=28 && s.day<56 &&
  s.company.debutDay==null && ['T01','T02','T03','T20'].every(id=>s.members.some(m=>m.id===id));

export function dueContact(s:GameState,trigger:string){
  if(!secondMonth(s))return;
  const d=s.day;
  const seen=(id:string)=>s.opening?.t4?.flags?.['s:'+id];
  // 기존 본편이 주말에 열리는 회차는 실제 장면을 본 다음에 연락한다.
  if(d>=30&&d<32&&!used(s,'mom'))return 'mom';
  if(d>=32&&d<=34&&!used(s,'card'))return 'card';
  if(d>=35&&d<=38&&!used(s,'school'))return 'school';
  if(d>=40&&d<=41&&seen('d6.visit')&&!used(s,'wedding'))return 'wedding';
  if(d===45&&!used(s,'job'))return 'job';
  if(d>=46&&d<=48&&!used(s,'rent'))return 'rent';
  if(d>=49&&seen('w08')){
    if(!used(s,'pay'))return 'pay';
    if(!used(s,'team')&&(trigger==='night'||d>49))return 'team';
  }
}
export function receiptDue(s:GameState){
  const flag=s.chat?.life?.used.find(x=>x.startsWith('side:dinner:'));
  if(!flag||used(s,'receipt'))return false;
  const at=Number(flag.slice('side:dinner:'.length));
  return s.results.some(r=>r.work?.task==='care_dinner'&&r.day*1440+r.minute>at)||
    !!s.studio?.receipts.some(r=>r.task==='care_dinner'&&r.day>Math.floor(at/1440));
}
export const isContact=(t:ChatThread)=>!!t.life?.startsWith('side:');
const episode=(t:ChatThread)=>contacts[t.life!.slice(5)]!;
function parse(script:string){
  return script.split('\n').flatMap(row=>row.slice(2).split('|').map(text=>({from:speakers[row[0]!]!,text})));
}
function append(t:ChatThread,script:string,at:number){
  for(const {from,text} of parse(script))t.lines.push({from,text,at,...(from==='system'?{kind:'note' as const}:{})});
}
function mail(s:GameState,id:string,text:string){
  s.inbox.push({id:'story:contacts-'+id,day:s.day,minute:s.minute,channel:'mail',from:'system',to:'manager',text,read:false});
}
function advance(t:ChatThread,at:number){
  const parts=episode(t).parts;
  while(parts[t.turn]?.lines){
    append(t,parts[t.turn]!.lines!,at);
    t.turn++;
  }
  if(!parts[t.turn]){
    t.status='done';
    t.turn=-1;
  }
}
export function startContact(s:GameState,id:string,at:number,share?:string){
  const ch=s.chat!,room=contacts[id]!.room;
  if(used(s,id))return;
  const t:ChatThread={id:'life:'+ch.seq++,kind:'life',room,life:key(id),tpl:'life:'+key(id),
    lines:[],members:[],vars:{},chosen:[],turn:0,read:false,status:'wait',at};
  if(share)t.lines.push({at,from:'manager',text:s.feed!.posts.find(p=>p.id===share)!.text,share:{kind:'post',id:share}});
  if(id==='rent')mail(s,'request',requestMail.replaceAll('{나}',()=>s.manager.name||'나'));
  mark(s,id);
  ch.threads.push(t);
  advance(t,at);
  return t;
}
export function contactOptions(t:ChatThread){
  const p=episode(t).parts[t.turn];
  if(!p)return [];
  const opts=p.answers??[{label:p.label!}];
  return opts.map((a,i)=>({id:'side-'+t.turn+'-'+i,label:a.label,line:!p.answers||!!a.vn}));
}
function picked(t:ChatThread,id:string){
  const p=episode(t).parts[t.turn];
  const i=contactOptions(t).findIndex(o=>o.id===id);
  return {p,i,a:p?.answers?.[i]};
}
export function contactView(s:GameState,t:ChatThread,id:string){
  if(!isContact(t))return;
  const {p,i,a}=picked(t,id);
  if(!p||i<0)return;
  const exit=used(s,'sent')?0:used(s,'later')?1:2;
  let script=a?.vn??p.vn??p.variants?.[t.life===key('rent')?exit:Number(t.vars.exit)];
  if(!script)return;
  if(a)script=(t.turn===5?'나 ':'_ ')+a.label+'\n'+script;
  if(t.life===key('rent')&&p.variants)script='_ '+confirmation.replaceAll('\n','|')+'\n'+script;
  if(t.life===key('rent')&&t.turn===1)script='_ '+requestMail.replaceAll('{나}',()=>s.manager.name||'나').split('\n').filter(Boolean).join('|')+'\n'+script;
  return {title:episode(t).title,place:p.label??'사무실',lines:parse(script).map(({from,text})=>({
    who:from==='system'?'':from,text,name:s.members.find(m=>m.id===from)?.name??contactNames[from]??(from==='manager'?'나':from==='ceo'?'대표':'')
  }))};
}
export function answerContact(s:GameState,t:ChatThread,id:string,at:number){
  const {p,i,a}=picked(t,id);
  if(!p||i<0)return false;
  t.read=true;
  t.chosen.push(id);
  if(a?.lines){
    t.lines.push({from:'manager',at,text:a.label});
    append(t,a.lines,at);
  }else t.lines.push({from:'system',kind:'note',at,text:a?.label??p.label!});
  if(t.life===key('job')){
    if(t.turn===9)t.vars.exit=String(i);
    if(p.variants)mark(s,['sent','later','declined'][Number(t.vars.exit)]!);
  }
  if(t.life===key('pay')&&t.turn===5&&i===2)mark(s,'dinner:'+now(s));
  if(t.life===key('rent')&&t.turn===7){
    mark(s,'backup:'+['chief','ceo','T02'][i]);
    mail(s,'registered',confirmation);
  }
  t.turn++;
  if(p.to){
    const ch=s.chat!;
    const next:ChatThread={...t,id:'life:'+ch.seq++,at,room:p.to,lines:[],chosen:[...t.chosen],vars:{...t.vars},read:false};
    t.turn=-1;t.status='done';
    ch.threads.push(next);
    advance(next,at);
  }else advance(t,at);
  return true;
}

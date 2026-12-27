import {notBefore} from './chat-model';
import {debutRooms,debutEpisode,debutStart,debutFinish,dueDebut,debutReady,debutOk,cardReply} from './contact-debut';
import {contacts,requestMail,confirmation} from './contact-book';
import type {GameState} from './model';
import type {ChatThread} from './chat-model';
import {movedAt,open} from './story-mark';

import {monthRooms,monthEpisode,snapshot,dueMonth,monthReady,monthMail,monthFollow,publicFollow} from './contact-month';
const speakers:Record<string,string>={피:'floorDirector',부:'dohaDad',어:'junheeMom',모:'taeMom',상:'hallManager',연:'hallStudent',사:'photographer',곡:'composer',트:'coachVocal',완:'jiwan',승:'T01',태:'T02',도:'T03',준:'T20',나:'manager',_:'system',실:'chief',동:'coworker',행:'planner',관:'rentalDesk',김:'teacher',친:'classFriend',대:'ceo'};
export const contactNames:Record<string,string>={pulseDesk:'PULSE · 첫차전문',floorDirector:'FD',dohaDad:'남도하 아버지',junheeMom:'안준희 어머니',taeMom:'진태건 어머니',hallManager:'토요일 A홀 매니저',hallStudent:'연습생',photographer:'사진가',composer:'작곡가',coachVocal:'보컬 트레이너',jiwan:'지완',chief:'실장님',coworker:'전 직장 동료',rentalDesk:'대관 담당자',teacher:'김 선생님',classFriend:'영상 속 친구'};
const key=(id:string)=>'side:'+id;
const now=(s:GameState)=>s.day*1440+s.minute;
const mark=(s:GameState,value:string)=>s.chat!.life!.used.push(key(value));
const used=(s:GameState,value:string)=>s.chat?.life?.used.includes(key(value));
export const secondMonth=(s:GameState)=>!!s.firstWeek08?.free && s.day>=28 && s.day<56 &&
  s.company.debutDay==null && ['T01','T02','T03','T20'].every(id=>s.members.some(m=>m.id===id));

const seen=(s:GameState,id:string)=>s.opening?.t4?.flags?.['s:'+id];
// 둘째 달 연락에서 날이 아닌 조건. 툴에서 옮기면 날 대신 이것만 본다.
const secondReady:Record<string,(s:GameState)=>unknown>={
  mom:()=>true,card:()=>true,school:()=>true,job:()=>true,rent:()=>true,
  wedding:s=>seen(s,'d6.visit'),pay:s=>seen(s,'w08'),team:s=>seen(s,'w08')&&used(s,'pay'),
};
const team=(s:GameState)=>!!s.firstWeek08?.free&&s.company.debutDay==null&&
  ['T01','T02','T03','T20'].every(id=>s.members.some(m=>m.id===id));
/** 옮긴 연락이 지금 갈 수 있으면 그 방. 날 · 그날 몫은 빼고 본다. 이미 갔으면 'sent'. 배우 글(actor)은 글을 보내야 열려서 여기 없다 */
export function contactRoom(s:GameState,id:string):string|'sent'|undefined{
  if(used(s,id))return 'sent';
  const room=debutRooms[id]??monthRooms[id]??contacts[id]?.room;
  const ok=id==='receipt'?receiptDue(s):secondReady[id]?team(s)&&secondReady[id]!(s)
    :monthRooms[id]?monthReady(s,id):debutRooms[id]?debutOk(s,id):false;
  return ok?room:undefined;
}
function movedContact(s:GameState){
  const due=(id:string,room:string,ready:()=>unknown)=>!!movedAt('CONTACT/'+id)&&!used(s,id)&&
    s.chat?.closed[room]===undefined&&open(s,'CONTACT/'+id)&&!!ready();
  return Object.keys(secondReady).find(id=>due(id,contacts[id]!.room,()=>team(s)&&secondReady[id]!(s)))
    ??Object.keys(monthRooms).find(id=>due(id,monthRooms[id]!,()=>monthReady(s,id)))
    ??Object.keys(debutRooms).find(id=>due(id,debutRooms[id]!,()=>debutReady(s,id)));
}

export function dueContact(s:GameState,trigger:string){
  const early=movedContact(s);
  if(early)return early;
  if(!secondMonth(s))return dueMonth(s)??dueDebut(s);
  const d=s.day;
  const open=(id:string)=>!used(s,id)&&!movedAt('CONTACT/'+id)&&secondReady[id]!(s);
  // 기존 본편이 주말에 열리는 회차는 실제 장면을 본 다음에 연락한다.
  if(d>=30&&d<32&&open('mom'))return 'mom';
  if(d>=32&&d<=34&&open('card'))return 'card';
  if(d>=35&&d<=38&&open('school'))return 'school';
  if(d>=40&&d<=41&&open('wedding'))return 'wedding';
  if(d===45&&open('job'))return 'job';
  if(d>=46&&d<=48&&open('rent'))return 'rent';
  if(d>=49){
    if(open('pay'))return 'pay';
    if(open('team')&&(trigger==='night'||d>49))return 'team';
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
const episode=(t:ChatThread)=>{
  const id=t.life!.slice(5);
  if(debutRooms[id])return debutEpisode(id,t.vars);
  return monthRooms[id]?monthEpisode(id,t.vars):contacts[id]!;
};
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
  const ch=s.chat!,room=debutRooms[id]??monthRooms[id]??contacts[id]!.room;
  if(used(s,id))return;
  const t:ChatThread={id:'life:'+ch.seq++,kind:'life',room,life:key(id),tpl:'life:'+key(id),
    lines:[],members:[],vars:{},chosen:[],turn:0,read:false,status:'wait',at};
  if(debutRooms[id])debutStart(s,t,id);
  if(monthRooms[id]){
    t.vars=snapshot(s);
    const content=monthMail(id,t.vars);
    if(content)mail(s,id,content);
  }
  if(share)t.lines.push({at,from:'manager',text:s.feed!.posts.find(p=>p.id===share)!.text,share:{kind:'post',id:share}});
  if(id==='rent')mail(s,'request',requestMail.replaceAll('{나}',()=>s.manager.name||'나'));
  mark(s,id);
  ch.threads.push(t);
  advance(t,at);
  if(debutRooms[id]&&t.turn===-1)debutFinish(s,t,id);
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
  if(a){
    const sid=t.life!.slice(5);
    const spoken=debutRooms[sid]?sid!=='pinkBag'&&a.label!=='계정을 잠근다.':t.turn===5||monthRooms[sid];
    script=(spoken?'나 ':'_ ')+a.label+'\n'+script;
  }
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
  const sid=t.life!.slice(5);
  if((monthRooms[sid]||debutRooms[sid])&&a){
    const field=t.vars.answer===undefined?'answer':'second';
    t.vars[field]=String(i);
    mark(s,sid+':'+field+':'+i);
  }
  if(sid==='guide'&&t.turn===4)mail(s,'guide-friday',monthEpisode(sid,t.vars).parts[4]!.vn!.split('\n').slice(0,2).map(l=>l.slice(2)).join('\n'));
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
    // 다음 장면이 「_ 23시 16분」처럼 시각으로 열리면 그때 옴
    const clock=/^_ (\d\d)시 (\d\d)분/.exec(episode(t).parts[t.turn]?.lines??'');
    if(clock)at=notBefore(s.day,at,Number(clock[1])*60+Number(clock[2]));
    const next:ChatThread={...t,id:'life:'+ch.seq++,at,room:p.to,lines:[],chosen:[...t.chosen],vars:{...t.vars},read:false};
    t.turn=-1;t.status='done';
    ch.threads.push(next);
    advance(next,at);
    if(debutRooms[sid]&&next.turn===-1)debutFinish(s,next,sid);
    if(monthRooms[sid]&&next.turn===-1)mark(s,sid+':done');
  }else {
    advance(t,at);
    if(debutRooms[sid]&&t.turn===-1){
      debutFinish(s,t,sid);
      if(sid==='sixCards'&&s.chat!.closed.T03===undefined){
        const when=(s.day+1)*1440+540;
        const follow:ChatThread={...t,id:'life:'+s.chat!.seq++,at:when,lines:[],read:false,chosen:[],vars:{...t.vars}};
        append(follow,cardReply(),when);
        s.chat!.threads.push(follow);
      }
    }
    if(monthRooms[sid]&&t.turn===-1){
      mark(s,sid+':done');
      publicFollow(s);
      for(const [room,script] of monthFollow(sid,Number(t.vars.answer))){
        if(!room||!script||s.chat!.closed[room]!==undefined)continue;
        const when=Math.max(at+1,(s.day+(sid==='clip'?1:0))*1440+(sid==='clip'?540:1200));
        const entry:ChatThread={...t,id:'life:'+s.chat!.seq++,at:when,room,lines:[],read:false,chosen:[],vars:{...t.vars}};
        append(entry,script,when);
        s.chat!.threads.push(entry);
      }
    }
  }
  return true;
}

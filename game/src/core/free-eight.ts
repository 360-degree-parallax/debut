import {caption,doorFans} from './door-story';
import {duoTake,pitches} from './first-team-stories';
import type {GameState,Incident,TaskOrder} from './model';
import type {IncidentDef} from './incidents';
import type {Rules} from './config';
import {hashStr} from './rng';
import {carePages,cuts,sets} from './free-eight-copy';
import {open} from './story-mark';

export type Take={door?:import('./door-story').Cut;pair?:string;proposal?:string;key:string;code:string;day:number;source?:string;at?:number;kept?:boolean;version?:string;extra?:string};
export type Thread8={key:string;code:string;take?:string;again?:boolean;short?:boolean;visit?:number;result?:string;returned?:boolean;used?:boolean};
export type FilmBook={lowAtClose?:number;tried:string[];takes:Take[]};
export const inEight=(s:GameState)=>!!s.firstWeek08?.free&&s.day>=0&&s.day<56&&['T01','T02','T03','T20'].every(id=>s.members.some(m=>m.id===id));
export const now8=(s:GameState)=>s.day*1440+s.minute;
export const productionKey=(s:GameState,o:TaskOrder)=>s.day+'/'+o.uid;
const ordersOf=(o:TaskOrder)=>[o,...(o.alongside??[])];
const week=(day:number)=>Math.floor(day/7);
const pages=(s:GameState)=>s.incidents.filter(i=>i.page8);
const training=(task:string)=>['train_solo','train_joint','train_team4','train_open','practice_group','train_drill','song_rehearsal','lesson_ext'].includes(task);
const group=(s:GameState)=>s.members.map(m=>m.id);
const cast=(s:GameState,o:TaskOrder)=>ordersOf(o).flatMap(a=>a.members.length?a.members:group(s));
export const draftCuts=(s:GameState)=>inEight(s)?s.filmBook?.takes.filter(x=>!x.source&&!x.kept&&x.day>=s.day-7)??[]:[];
export function fieldDef(id:string):IncidentDef|undefined{
 if(!id.startsWith('set8_'))return;
 const page=sets[id.slice(5)];
 if(!page)return;
 return {id,channel:'system',title:page.title,side:'현장',text:page.scene,blocking:true,deadline:60,cooldown:56,
   default:{fixed:'hold'},options:[...page.picks.map(([label,result],i)=>({id:String(i),label,reply:null,after:result.split('\n').map(text=>({who:'',text}))})),{id:'hold',label:'이번에는 보류한다.',reply:null}]};
}
export function fieldCode(s:GameState,o:TaskOrder){
 if(o.duoSync?.video)return;
 const ids=cast(s,o),all=group(s).every(id=>ids.includes(id));
 if(o.card&&s.post?.cases[o.card]?.partner)return;
 if((o.task==='train_joint'&&o.members.length===2&&o.approach==='dance')||ordersOf(o).some(a=>a.duoSync&&!a.duoSync.video&&a.approach==='dance'&&ids.includes(a.duoSync.with)))return 'F1';
 if(o.task==='train_team4'&&all)return 'F2';
 if(o.task==='pr_fan'&&o.approach==='letter'&&ids.includes('T01')&&ids.includes('T20'))return 'F3';
 if(o.task==='pr_fan'&&o.approach==='live')return 'F4';
 if(o.task==='song_rehearsal'&&all)return 'F5';
 if(o.task==='ext_meeting'&&all)return 'F6';
 if(o.task==='field_escort'&&o.card)return 'F7';
 if(o.task==='care_dinner'&&all)return 'F8';
 if(o.task==='field_shoot'&&all)return 'F9';
 if(o.task==='train_open'&&all)return 'F10';
}
function busy(s:GameState){
 const active=s.chat?.delivery?.active;
 const waiting=active?.startsWith('link:')?s.chat?.threads.some(t=>'link:'+t.id===active&&t.status==='wait'):active;
 return !!(waiting||s.chat?.call?.status==='live'||s.chat?.call?.status==='ring'||s.pendingScene||
   s.incidents.some(i=>i.status==='open')||s.studio?.checkIn?.day===s.day&&!s.studio.checkIn.answer);
}
function roomFor(s:GameState){
 return s.day>=7&&!busy(s)&&!s.incidents.some(i=>i.day===s.day)&&pages(s).filter(i=>week(i.day)===week(s.day)&&!i.page8?.short).length<2;
}
function eligibleSick(s:GameState,o:TaskOrder){
 const ids=ordersOf(o).filter(a=>training(a.task)).flatMap(a=>a.members.length?a.members:group(s));
 return s.members.filter(m=>ids.includes(m.id)&&m.state.stamina<=22&&carePages[m.id]&&open(s,'CARE/'+m.id)&&
   !s.incidents.some(i=>i.id==='sick'&&i.members[0]===m.id&&i.day===s.day)).sort((a,b)=>a.state.stamina-b.state.stamina)[0];
}
export function clinicOK(s:GameState,who:string,R:Rules){
 const r=s.running;
 if(!r||s.company.balance<R.support.clinic.cost||s.queue.some(o=>o.task==='care_clinic'&&o.members.includes(who)))return false;
 const next=s.queue[0];
 const limit=next?s.studio?.starts?.[next.uid]??r.endsAt:Math.max(r.endsAt,R.dayStartMinute+R.workdayMinutes);
 return r.startedAt+180<=limit;
}
function canTell(s:GameState,who:string){
 return roomFor(s)&&!pages(s).some(i=>i.id==='sick'&&!i.page8?.short&&(i.day>s.day-7||i.members[0]===who&&i.day>s.day-14))&&
 pages(s).filter(i=>i.id==='sick'&&i.members[0]===who&&!i.page8?.short).length<2;
}
type Pitch={id:string;who:string;page:Thread8;text:string};
export function pitch(s:GameState,o:TaskOrder):Pitch|undefined{
 if(!inEight(s)||s.day<7||s.day%7>=5)return;
 const key=productionKey(s,o),book=s.filmBook??={tried:[],takes:[]};
 if(book.tried.includes(key))return;
 book.tried.push(key);
 const m=eligibleSick(s,o);
 if(m&&!busy(s)){
  const who=m.id,copy=carePages[who]!,short=!canTell(s,who),prev=pages(s).find(i=>i.id==='sick'&&i.members[0]===who&&!i.page8?.short);
  let text=short?copy.short:prev?copy.again:copy.first;
  if(who==='T03'&&!short&&!prev)text='오늘 거요?|저 아직 물만 마시고 있어요|아까부터 소리가 잘 안 나서요';
  if(who==='T03'&&!short&&prev)text='지난번에도 제 차례 그냥 넘어갔잖아요|오늘은 맨 뒤로 빼 주시면 안 돼요?|나오면 제가 할게요 목소리요';
  if(who==='T02'&&!short&&!prev&&cast(s,o).includes('T01')&&(s.members.find(x=>x.id==='T01')?.state.stamina??0)>22)
    text='오늘 처음에 순서 정하는 거 승재한테 좀 부탁해 주세요|제가 말을 하면 자꾸 기침이 나서요';
  if(who==='T03'&&prev?.chosen==='endure'&&!short)text='지난번처럼 조그맣게요?|저 오늘은 그것도 잘 안 돼요';
  if(who==='T01'&&prev&&prev.chosen==='endure'&&!short)text='오늘 찍으시는 거 저한테도 주세요|발 디디는 데서 또 걸려요';
  if(who==='T20'&&prev&&prev.chosen==='endure'&&!short)text='저 오늘은 진짜 병원부터 다녀올게요|자리 바뀌면 알려 주세요';
  return {id:'sick',who,page:{code:'care',key,short,again:!!prev},text};
 }
 if(!roomFor(s))return;
 const code=fieldCode(s,o),used=pages(s);
 if(code&&week(s.day)+1>=sets[code]!.week&&open(s,'FIELD/'+code)&&!used.some(i=>i.page8?.code===code||i.id.startsWith('set8_')&&week(i.day)===week(s.day))&&hashStr('field/'+key+'/'+s.group.name)%100<30){
  return {id:'set8_'+code,who:'',page:{key,code},text:sets[code]!.scene};
 }
}
const clipId=(code:string)=>'CLIP/'+code.replace('bonus','bonus-').replace('|','-');
/** 찍은 영상 → 툴의 이벤트와 대목 */
export const clipKey=(t:Take):[ev:string,beat:string]=>t.door?['DOOR/post',t.door]:[clipId(t.pair??t.code),'post'];
export function usable(s:GameState,t:Take){
 return !!t.source&&!!s.feed?.posts.some(p=>p.id===t.source&&p.at<=now8(s)&&!p.rx?.pending);
}
export function newsPitch(s:GameState):Pitch|undefined{
 if(!inEight(s)||!roomFor(s))return;
 const used=pages(s);
 for(const t of s.filmBook?.takes??[]){
  const cut=cuts[t.code];
  if(!cut||!usable(s,t)||t.at===undefined||used.some(i=>i.page8?.code===t.code||i.page8?.take===t.key))continue;
  const live=t.code.startsWith('L'),age=now8(s)-t.at;
  if(live?(s.day!==t.day+1||s.minute>=720):(age<360||age>2880))continue;
  const id=live?'live_slip':'good_review';
  if(!open(s,'INC/'+id))continue; // 툴에서 옮긴 때 · 더한 조건은 이 길에도
  if(used.some(i=>i.page8?.take&&(i.id===id&&i.day>s.day-(live?8:7)||i.members[0]===cut.who&&i.day>s.day-14)))continue;
  const m=s.members.find(x=>x.id===cut.who);
  if(!m||live&&m.skills.comm>=35||!live&&s.group.popularity<6)continue;
  const stamp='DAY '+(Math.floor(t.at/1440)+1)+' · '+(live?'라이브 다시 보기':'공식 영상');
  return {id,who:m.id,page:{code:t.code,key:'press/'+t.key,take:t.key},text:stamp+'\n'+m.name+' · '+cut.title+'\n'+cut.moment};
 }
}
export function fieldAt(s:GameState){
 const r=s.running;
 if(!r||!inEight(s)||s.day<7||s.day%7>=5||s.filmBook?.tried.includes(productionKey(s,r.order)))return Infinity;
 if(eligibleSick(s,r.order))return r.startedAt;
 const code=fieldCode(s,r.order);
 if(r.order.duoSync?.video)return Math.floor((r.startedAt+r.endsAt)/2);
 if(code==='F8')return r.endsAt;
 return code&&['F3','F4','F9','F10'].includes(code)?Math.floor((r.startedAt+r.endsAt)/2):r.startedAt;
}
export function say8(s:GameState,key:string,who:string,text:string,groupChat=false){
 text.split('|').forEach((word,index)=>{
  const id=key+'/line/'+index;
  if(s.inbox.some(m=>m.id===id))return;
  s.inbox.push({id,day:s.day,minute:s.minute,from:who,channel:groupChat?'group':'dm',to:groupChat?'group':'manager',text:word,read:false});
 });
}
export function careChoice(s:GameState,i:Incident,id:string){
 const p=i.page8!,who=i.members[0]!,c=carePages[who]!;
 const reply=id==='clinic'?c.clinic:id==='rest'?c.rest:c.stay;
 p.result=reply.replaceAll('|','\n');
 if(id==='clinic'&&s.running){
  s.running.endsAt=Math.max(s.running.endsAt,s.running.startedAt+180);
 }
 return reply;
}
export function fieldChoice(s:GameState,i:Incident,id:string){
 const p=i.page8!,pick=sets[p.code]!.picks[Number(id)];
 p.result=pick?.[1]??'오늘은 원래 하기로 한 데까지만 했다.';
}
export function cutChoice(s:GameState,i:Incident,id:string){
 const p=i.page8!,c=cuts[p.code]!;
 if(id==='share'){
  say8(s,i.uid,'manager',c.moment,true);
  say8(s,i.uid+'group',c.who,c.room,true);
  p.result=c.room.replaceAll('|','\n');
 }else if(id==='praise'){
  say8(s,i.uid,'manager',['마지막에 네 이름 지나가더라. 다음에는 좀 천천히 올려 줘.','헤드폰 벗고 부른 데가 더 잘 들리더라.','반주 끊기고 나서가 더 잘 들리더라. 좋던데?','뒤에서 한 번 더 해 준 거 좋더라.'][Number(p.code[1])-1]!);
  p.result=c.direct.replaceAll('|','\n');
 }else if(id==='use')p.result='다음 촬영 메모에 적었다.\n'+c.next;
 else if(id==='reveal')p.result=c.next;
 else if(id==='wait')p.result='다시 보기 주소를 복사해 두었다.';
 else if(id==='cover')p.result='매체에 연락했다. 인용한 사람들 글은 아직 남아 있었다.';
 else p.result=p.code==='G3'?'모과가 두 사람 이름을 바꿔 적었다.':'기사를 닫았다.';
 return id==='praise'?c.direct:null;
}
export function missed(s:GameState,o:TaskOrder){
 const i=pages(s).find(x=>x.id==='sick'&&x.page8?.key===productionKey(s,o)&&x.chosen&&x.chosen!=='endure');
 return i;
}
export function trainingOrders(s:GameState,main:TaskOrder,orders:TaskOrder[]){
 const i=missed(s,main);
 if(!i)return orders;
 const who=i.members[0]!;
 const next=orders.flatMap((a):TaskOrder[]=>{
  const ids=a.members.length?a.members:group(s);
  if(!training(a.task))return [a];
  if(!ids.includes(who))return a.duoSync?.with===who?[{...a,duoSync:undefined}]:[a];
  return ids.filter(x=>x!==who).map(x=>({uid:a.uid+'-solo-'+x,task:'train_solo',approach:'dance',members:[x],concurrent:true}));
 });
 if(i.chosen==='clinic')next.push({uid:main.uid+'-visit',task:'care_clinic',approach:'together',members:[who]});
 return next;
}
export function follow8(s:GameState,o:TaskOrder){
 if(!inEight(s)||missed(s,o))return;
 const joined=cast(s,o);
 for(const i of pages(s)){
  const p=i.page8!;
  if(p.returned||i.status!=='done'||i.day>=s.day||s.day-i.day>7)continue;
  if(i.id==='sick'&&i.chosen!=='endure'&&!p.short&&training(o.task)&&joined.includes(i.members[0]!)&&joined.length>1){
    const c=carePages[i.members[0]!]!;
    p.returned=true;
    return p.again?c.later:c.back;
  }
  const line=sets[p.code]?.picks[Number(i.chosen)]?.[2];
  if(!line)continue;
  if(['F3','F6','F8'].includes(p.code)){
    if(busy(s))continue;
    if(p.code==='F6'&&i.chosen==='0'){p.returned=true;return line}
    say8(s,i.uid+'follow',p.code==='F3'?'T01':p.code==='F6'?'T03':'T02',line);
    p.returned=true;
  }else if(fieldCode(s,o)===p.code){
    p.returned=true;
    return line;
  }
 }
}

export function takeAfter(s:GameState,o:TaskOrder,success:boolean):Take|undefined{
 if(!inEight(s)||s.day<7||missed(s,o))return;
 const book=s.filmBook??={tried:[],takes:[]},key=productionKey(s,o);
 if(book.takes.some(t=>t.key===key))return;
 if(o.duoSync?.video){
   const clip=duoTake(s,o,key,success);
   if(clip)book.takes.push(clip);
   return clip;
 }
 const page=pages(s).find(i=>i.page8?.key===key);
 if(page?.chosen==='hold')return;
 const live=o.task==='pr_fan'&&o.approach==='live';
 if(!live&&!success)return;
 const ids=cast(s,o);
 const groupHere=group(s).every(id=>ids.includes(id));
 let codes=live?['L1','L2','L3','L4']:o.task==='train_open'?['G4']:
  o.task==='pr_fan'&&o.approach==='letter'||o.shortform?['G1','G3']:
  ['practice_group','song_rehearsal'].includes(o.task)||o.task==='train_solo'&&o.approach==='vocal'?['G2','G3']:[];
 if(page?.page8?.code==='F3')codes=page.chosen==='0'?['fridge']:page.chosen==='1'?['retake']:[];
 if(page?.page8?.code==='F4')return;
 const next=pages(s).find(i=>i.chosen==='use'&&!i.page8?.used&&s.day-i.day<=7&&ids.includes(i.members[0]!)&&s.day>i.day);
 const bonus=next&&!live&&codes.length&&!codes.includes('fridge')&&!codes.includes('retake')?next.page8?.code:undefined;
 if(bonus)codes=['bonus'+bonus];
 const options=codes.filter(code=>{
   if(book.takes.some(t=>t.code===code&&(t.source||t.kept||t.day>=s.day-7)))return false;
   if(!open(s,clipId(code)))return false;
   if(!cuts[code])return true;
   if(!ids.includes(cuts[code]!.who))return false;
   if(live&&(s.members.find(m=>m.id===cuts[code]!.who)?.skills.comm??35)>=35)return false;
   if(['G3','L2'].includes(code)&&!groupHere)return false;
   return true;
 });
 if(!options.length)return;
 const code=options[hashStr(key+s.group.name)%options.length]!;
 const t:Take={key,code,day:s.day,version:page?.chosen??undefined,extra:bonus};
 book.takes.push(t);
 return t;
}
export function takeText(t:Take){
 if(t.door)return caption[t.door];
 if(t.pair)return pitches[t.pair]!.caption;
 if(t.code==='retake')return '〈휴게실 두 번째〉\n00:32 안준희가 냉장고 문을 연 채로 잠깐 기다린다.\n00:35 안준희 “여기 있던 제 거…… 뭐였죠?”';
 if(t.extra)return ['이번 편 편집 · 표승재 00:12~00:41 / 01:10~끝','한 소절을 따로 듣고, 마지막에 같이 들어 보세요. 먼저 들리는 쪽이 진태건입니다.','이번에는 반주가 끝나고도 카메라를 켜 뒀습니다. 남도하가 마저 부른 두 마디까지.','안준희가 빨간 양말을 신은 쪽이 왼발이에요.'][Number(t.extra[1])-1]!;
 if(t.code==='fridge')return '〈휴게실〉 00:32부터 잠깐 소리가 없어요.\n[자막] 안준희 “여기 있던 제 거 드신 분이요.”';
 const c=cuts[t.code]!;
 return '〈'+c.title+'〉'+(t.code==='G4'?(t.version==='0'?' · 좌우 표시':t.version==='1'?' · 뒤에서 보고 따라 하기':''):'')+'\n'+c.tape;
}
export function takeLines(t:Take){
 if(t.door)return doorFans(t);
 if(t.pair)return [pitches[t.pair]!.fan];
 if(t.extra)return [];
 if(t.code==='retake')return ['문에 비친 입모양 저거 누구야ㅋㅋ 제 거 제 거','승재요 오른쪽에 모자 끝 조금 나옴'];
 if(t.code==='fridge')return ['먀　잠깐만 냉장고 연 데서 저만 소리 안 나요?','모과　저도요 이어폰 바꿔끼고옴'];
 if(t.code==='G4'&&t.version==='1')return ['뒤돌아서 설명하다가 막판에 확인하는 거 보셨어요','먀　저 자꾸 같이 뒤돌아봐서 마지막을 못봄'];
 return cuts[t.code]!.fans;
}

export function allows8(s:GameState,i:Incident,opt:string,R:Rules){
 const p=i.page8;
 if(!p)return true;
 if(opt==='clinic')return clinicOK(s,i.members[0]!,R);
 if(opt==='use')return !!s.filmBook?.takes.some(t=>t.key===p.take&&usable(s,t));
 if(p.code==='F3'&&opt==='1')return (s.running?.endsAt??0)-s.minute>=10;
 if(p.code==='F4'&&opt==='0')return !!s.feed?.posts.some(post=>post.kind==='official'&&post.at<=now8(s)&&post.material==='group'&&!post.rx?.pending);
 return true;
}

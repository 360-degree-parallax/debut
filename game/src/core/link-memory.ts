import type {GameState} from './model';
import type {ChatThread} from './chat-model';
import {dialogue} from './link-copy';
import {movedAt,open as gate,when} from './story-mark';
import {condOk,type Sent} from './moved-due';

export const freeLink=(s:GameState)=>!!s.firstWeek08?.free&&s.day<56;
/** 이 기억 이야기를 보는 때인가. 툴에서 옮긴 것은 56일 뒤에도 */
const live=(s:GameState,page:string)=>freeLink(s)||!!s.firstWeek08?.free&&!!movedAt('MEMORY/'+page);
const now=(s:GameState)=>s.day*1440+s.minute;
function append(t:ChatThread,copy:string,time:number){
  const at=Math.max(time,t.lines.at(-1)?.at??t.at);
  for(const raw of copy.split('|').filter(Boolean)){
    const manager=raw.startsWith('>'), voice=raw.startsWith('~');
    t.lines.push({at,from:manager?'manager':t.room,text:raw.slice(manager?1:voice?7:0),
      ...(voice?{kind:'voice',meta:raw.slice(1,6)}:{})});
  }
}
function open(t:ChatThread,page:string,copy:string){
  t.vars.story=page;t.vars.page=page;t.lines=[];t.turn=0;t.status='wait';append(t,copy,t.at);
}
export function prepareUrgent(s:GameState,t:ChatThread){
  if(!live(s,'tg')||t.room==='ceo')return;
  const used=s.chat!.used,key='again:'+t.room+t.tpl;
  const tg=t.room==='T02'&&t.tpl==='urgent:motivation'&&when(s,'MEMORY/tg',s.day>=7)&&used.tg===undefined&&gate(s,'MEMORY/tg');
  if(!freeLink(s)&&!tg)return;
  const last=used[key];used[key]=s.day;
  if(tg){
    used.tg=s.day;
    open(t,'tg',used.seen20!==undefined?'매니저님 준희가 연습 영상 보내면 봐 주신다던데요|저도 하나 보내 드려도 될까요?':'매니저님|저 연습한 거 영상으로 보내도 돼요?');
    if(used.seen20===undefined)t.vars.noIntro='1';
  }else if(last!==undefined&&t.lines.length>1){
    const old=s.chat!.threads.slice(0,-1).reverse().find(x=>x.room===t.room&&x.tpl===t.tpl);
    const prev=old?.chosen.includes('yes')?'저번처럼 오늘도 잠깐 시간 되세요?':old?.chosen.includes('no')?'오늘은 좀 어떠세요?':'매니저님 지금 바쁘세요?';
    t.lines.unshift({at:t.at,from:t.room,text:prev});
  }
}
export function prepareEve(s:GameState,t:ChatThread,partner?:string,focus?:string){
  if(!live(s,'sj')||t.tpl!=='eve:duo')return;
  const used=s.chat!.used,key='duo:'+t.room+partner+focus;
  const sj=when(s,'MEMORY/sj',s.day>=7)&&t.room==='T01'&&partner==='T02'&&focus==='rap'&&used.sj===undefined&&gate(s,'MEMORY/sj');
  if(!freeLink(s)&&!sj)return;
  const count=used[key]??0;used[key]=count+1;
  if(sj){
    used.sj=s.day;
    open(t,'sj','매니저님 이어폰 있으세요?');
    if(s.chat!.threads.some(x=>x.room===t.room&&x.lines.some(l=>l.kind==='voice')))t.vars.again='1';
  }else if(count){
    t.vars.variant='1';t.lines=[];
    append(t,['오늘은 둘이 자리 바꿔서 해봤어요|다음에도 같이 해요?','저희 둘이 조금만 더 맞춰 보고 싶은데|다음 연습 혹시 정해졌어요?','매니저님|저희 다음엔 다 같이 해요?'][count%3]!,t.at);
  }
}
export function afterPlan(t:ChatThread,act:string,at:number){
  t.vars.page='';t.status='done';t.turn=-1;
  if(act==='duo'){
    append(t,'네|매니저님도 오세요?',at);t.vars.page='visit';t.status='wait';t.turn=0;
  }else if(act==='joint'){
    append(t,'네|그럼 앞에는 누가 해요?'+(t.chosen.includes('second')?'|>너 해 보고 싶지?|네|>그럼 일단 네가 해 봐|네!':t.chosen.includes('first')?'|>일단 오늘 원래 하던 대로 해 보고|시간 남으면 바꿔서도 해봐도 돼요?|>그래':'|>다음에 둘 다 들어 보고 정하자|그럼 저희가 먼저 가서 맞춰놓을게요'),at);
  }else append(t,'네 알겠습니다',at);
}
export const branches=(t:ChatThread)=>(dialogue[t.vars.page!]??[]).filter(([id])=>!(id==='why'&&t.vars.noIntro)&&!(id==='again'&&!t.vars.again));
const table='근데 보시고|저 어디부터 해야 될지 좀 봐주실 수 있어요?|>어디부터?|네|처음엔 여기 고치려고 찍은 건데|보다보면 그 앞에도 이상하고|그 앞에도 좀 그래서|어제는 그냥 처음부터 했어요';
const audio='~00:21 태건의 마지막 음절에 승재 목소리가 겹친다. “됐지?” “어, 형. 잠깐만요.”|~00:23 “아니, 녹음되고 있다고.” “알아요.” 이번엔 승재가 먼저 한 호흡에 쭉 읽는다. 뒤에서 웃음이 샌다. “형, 왜 웃어요.” “아니, 너…….”';
export function advance(s:GameState,t:ChatThread,id:string){
  const row=branches(t).find(x=>x[0]===id);
  if(!row)return false;
  const [,label,reply,next]=row,at=now(s);
  t.read=true;t.chosen.push(id);
  if(t.vars.page==='visit')t.vars.visit=id;
  if(['allow','hide','get'].includes(id))t.vars.forward=id;
  if(label!=='음성메모 두 개 확인')append(t,'>'+label,at);
  append(t,reply,at);
  let page=next??'';
  if(page==='files'||page==='later'){
    if(page==='later')append(t,'매니저님 그냥 미리 보내놓을게요|저 나중에 보내려고 하면 자꾸 이상한 데 보여서 지우거든요',at);
    append(t,dialogue.tg![0]![2],at);page='table';
  }
  if(page==='table')append(t,table,at);
  if(['listen','speaker','again'].includes(page)){
    append(t,'음성메모 00:21|음성메모 00:23|둘 중에 뭐가 더 나아요?',at);page='listen';
  }
  if(page==='rate')append(t,audio,at);
  if(page==='plan'){append(t,'근데 매니저님|저희 다음에 뭐 해요?',at);page='';}
  t.vars.page=page;
  if(!page){t.turn=-1;t.status=next==='plan'?'read':'done';}
  return true;
}
export function memoryTick(s:GameState,force?:string){
  const ch=s.chat;
  if(!ch)return;
  const u=ch.used;
  for(const t of ch.threads)if(t.vars.page&&!t.vars.card&&t.at<s.day*1440){
    t.vars.page='';t.turn=-1;t.status='ignored';
  }
  if(s.phase!=='night'||!['tg','sj','doha','friend'].some(p=>live(s,p)))return;
  const seen=(id:string)=>s.visits?.some(v=>v.day===s.day&&v.done&&v.place==='practice'&&(v.who??v.ids).includes(id));
  if(seen('T20'))u.seen20=s.day;
  const receipts=s.studio?.receipts.filter(r=>r.day===s.day)??[];
  const sj=ch.threads.find(t=>t.vars.story==='sj'),tg=ch.threads.find(t=>t.vars.story==='tg');
  if(sj?.vars.visit&&!sj.vars.result&&s.day>u.sj!&&Math.floor(s.day/7)===Math.floor(u.sj!/7)&&
    ['T01','T02'].every(id=>receipts.some(r=>r.duo&&r.members.includes(id)&&r.duo.with===(id==='T01'?'T02':'T01'))))
    sj.vars.result=seen('T01')?'attended':sj.vars.visit==='promise'?'missed':'alone';
  function send(room:string,page:string,copy:string){
    if(ch!.closed[room]!==undefined||u['sent:'+page]!==undefined||!gate(s,'MEMORY/'+page)||u.extra===s.day&&force!==page||ch!.threads.some(t=>t.room===room&&t.status==='wait'))return false;
    const at=Math.max(now(s),...ch!.threads.filter(t=>t.room===room).map(t=>t.lines.at(-1)?.at??0));
    const tpl='memory:'+page;const seq=ch!.seq++;
    const t:ChatThread={id:'c'+s.day+'.'+seq+':'+tpl,tpl,room,at,members:[room],kind:'member',status:'wait',turn:0,read:false,lines:[],chosen:[],vars:{}};
    open(t,page,copy);ch!.threads.push(t);u.extra=u['sent:'+page]=s.day;return true;
  }
  if(tg?.vars.completed&&live(s,'tg'))send('T02','feetDone','[00:12] 화면 아래쪽으로 운동화 두 켤레가 나란히 들어온다.|매니저님 이번엔 발까지 다 나오죠? ㅎㅎ');
  if(sj?.vars.result&&live(s,'sj')){
    const r=sj.vars.result;
    send('T01',r,r==='attended'?'매니저님|어느게 나아요?|아 저번 거랑 오늘 거요':r==='missed'?'매니저님 저희 끝났어요|~00:31 둘이 맞춰 본 구간.':'~00:31 누군가 숨을 들이마신다. 끝에 작게 “승재야.”|앞에 누구게요?');
  }
  if(live(s,'sj')){
    if(sj?.vars.forward==='get')send('T02','mimic','매니저님 승재가 이거 보내지 말라는데|듣고 싶으시다고요?');
    else if(sj?.vars.forward)send('T02','clip','매니저님|승재가 저한테 이거 보냈는데요|[캡처] 앞에 승재 네가 하는 부분|이 앞에 뭐라고 하셨어요?');
  }
  if(live(s,'tg')&&tg?.chosen.includes('no')&&!tg.chosen.includes('yes')&&s.day>=u.tg!+2&&s.day<=u.tg!+4&&receipts.some(r=>r.members.includes('T02')&&r.task.startsWith('practice')))
    tg.vars.promise?send('T02','front','매니저님 저 앞에 거 이제 해도 돼요?'):send('T02','retry','매니저님 혹시 저번에 보낸 거 보셨어요?');
  if(live(s,'sj')&&sj?.chosen.includes('second')&&s.day>=u.sj!+14&&receipts.some(r=>/studio|record/.test(r.task)&&r.members.includes('T01')))
    send('T01','take','[답장] 앞에 승재 네가 하는 부분|저 이거 해보고 싶어요');
  if(live(s,'friend')&&s.feed?.storyLog?.['free-post:school']!==undefined)send('T20','friend','매니저님!!|저 친구한테 회사 번호 알려줘도 돼요??|>축제 영상 올린 친구?|넹ㅋㅋㅋㅋ|자꾸 자기한테 저희 언제 데뷔하냐고 물어본대요ㅠㅠ');
  if(live(s,'doha')&&s.feed?.posts.some(p=>p.kind==='official'&&p.material==='intro08'&&p.photo==='프로필 4장'&&!p.rx?.pending&&p.at<=now(s)))
    send('T03','doha','매니저님 저희 사진 올린 거요|순서는 누가 정해요?|>내가 했는데?|매니저님이요?|>왜?|엄마가 저부터 보려면 몇 번 넘겨야 되냐고 하셔서요 ㅎㅎ');
}

/** 옮긴 톡을 오늘 꼭 보낸다(하루 한 편 몫은 건너뜀). 밤에 온다. tg · sj는 일이 있을 때 바로 열려서 여기 없다 */
export function memoryForce(s:GameState,ev:string):Sent{
  const page=ev.slice(7),ch=s.chat;
  if(!ch||page!=='friend'&&page!=='doha')return false;
  if(ch.used['sent:'+page]!==undefined)return 'sent';
  const room=page==='friend'?'T20':'T03';
  const ready=page==='friend'?s.feed?.storyLog?.['free-post:school']!==undefined
    :!!s.feed?.posts.some(p=>p.kind==='official'&&p.material==='intro08'&&p.photo==='프로필 4장'&&!p.rx?.pending&&p.at<=now(s));
  if(!s.firstWeek08?.free||!ready||ch.closed[room]!==undefined||!condOk(s,ev))return false;
  if(s.phase!=='night'||ch.threads.some(t=>t.room===room&&t.status==='wait'))return 'wait';
  memoryTick(s,page);
  return ch.used['sent:'+page]!==undefined?'sent':false;
}

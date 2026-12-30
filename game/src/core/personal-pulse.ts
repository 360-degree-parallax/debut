import {followPosts,nextPublication} from './conditional';
import {rush} from './rush';
import {posts,firstTeam} from './series';
import {hashStr} from "./rng";
import {RULES,type Rules} from "./config";
import {note,open,when} from "./story-mark";
import type {FeedPost,GameState} from './model';
import {ensureChat} from './chat';
import first from '../../data/feed.json';
import data from '../../data/personal-pulse.json';
import {checks,choices,media} from './personal-pulse-copy';
export {checks,choices};
type Story={member:string;category:string;text:string};
type Line={name:string;text:string;label?:string};
const exchanges:Record<string,Line[]>=data.exchanges;
const handles:Record<string,string>=data.handles;
export const stories:Record<string,Story>={...data.stories,X01:{member:'T02',category:'일상',text:exchanges.X01![0]!.text}};
// Reuse the original copy for personal posts without a collectible cut.
const originals=new Set(['S01','S03','S04','S05','T01','T02','T04','T05','D01','D03','D04','D05','J03']);
for(const b of first.bible){
  const id=b.id.replace(/^PULSE-V1-/,'');
  if(originals.has(id)){
    stories[id]={text:b.text,category:'일상',member:b.member};
    if(id!=='T02'&&id!=='T05')media[id]=b.media; // 사진을 뺀 글(DEC-346 · DEC-363)은 글만
  }
}
export interface PersonalState {
  archive?:Record<string,FeedPost>;
  day:number; public:Record<string,{at:number;post:string}>;
  private:Record<string,{day:number;answer?:number}>;
  queue:{id:string;at:number}[];
}
export type Publish=(post:Omit<FeedPost,'id'|'comments'|'likes'>)=>FeedPost;
const now=(s:GameState)=>s.day*1440+s.minute;
// Public setup for references which have no original in the first pack.
const setup:Record<string,[string,string,string?]>={
 S29:['shirt','어제 입었던 셔츠 혹시 연습실에 두고 온 거 보신 분 있어요?'],
 D20:['book','오늘은 여기까지만 읽고 자려고요'],
 J32:['recordShop','저 여기 앞에 그냥 지나가려고 했는데요\n두 번째 사진에 저 뒤에 보이는 거 있죠? 저거 사러 다시 들어갔어요','음반 가게 앞에서 찍은 준희 사진 두 장'],
 J19:['poll','다음에 머리 내릴까요 올릴까요?? 저 씻고 와서 투표할게요','앞머리 투표 · 30분'],
 T13:['egg','냉장고에 달걀이 좀 많은데 다들 몇 분씩 삶으세요?'],
 S13:['jacket','이거 정리하다가 주머니에서 영화표가 나왔어요','옷걸이에 걸린 재킷'],
};
const parents:Record<string,string>={
 S21:'S13',S25:'T19',S30:'S22',S36:'S17',S37:'S02',S38:'S16',S39:'S16',S40:'S05',S44:'S27',S51:'S50',S52:'S51',S53:'S51',
 T33:'T13',T34:'T46',T35:'T31',T36:'T23',T37:'T05',T41:'J21',T46:'X01',T47:'T46',T48:'T47',T49:'T48',T50:'T49',
 D14:'D23',D17:'D13',D19:'D18',D29:'D15',D30:'D24',D31:'D40',D32:'D26',D35:'D23',D40:'D26',D41:'D40',D42:'D41',D43:'D42',D44:'D43',
 J14:'J13',J18:'J13',J21:'T20',J24:'J44',J40:'J18',J41:'J15',J42:'J34',J43:'J19',J44:'J01',J45:'J14',J46:'J22',J47:'J33',J48:'J14',J49:'J25',J51:'J15',J52:'J58',J59:'J58',J60:'J58',
};
for(const [child,[key,text,attachment]] of Object.entries(setup)){
  parents[child]=key;
  stories[key]={text,category:'일상',member:stories[child]!.member};
  if(attachment)media[key]=attachment;
}
const memberTalk:Record<string,string>={X01:'X01',S13:'X02',S14:'X03',T14:'X04',D13:'X05',T18:'X06',J47:'X07',J21:'X08',S31:'X09',D27:'X10',T24:'X11',S50:'X12',J38:'X13',D22:'X14',J39:'X15'};
const fanTalk:Record<string,string>={J14:'F01',S20:'F02',D25:'F03',S31:'F04',D18:'F05',T23:'F06',J60:'F07',D31:'F08',D40:'F09',S19:'F10',T33:'F11',J36:'F12',J28:'F13',S52:'F14',J62:'F15',D43:'F16',T36:'F17',J48:'F18',J35:'F19',J39:'F20'};
const prompts:Record<string,string[]>={
 jacket:['승재야 나 그 재킷 입은 거 진짜 좋아하는데 한번만 더 입어주라'],egg:['물 끓고 넣어서 칠분이요 노른자 딱 좋아요'],poll:['저는 내린 거요','저두 내린 거!!'],
 S13:['문 잡아 주는 손 혹시 준희야?','손등에 빨간 거 뭐예요??'],S17:['왼쪽 골목만 잘라서 프사 해도 될까요'],S16:['나 지금 승재랑 눈 마주친 거 같아서 뒤로가기 누름','저 뒤에 벽 원래 저 색이에요?'],
 S02:['저는 1번이요','저두 1이요!!'],S05:['자려고 누웠는데 승재 왔대서 다시 폰켰어'],T05:['태건아 그거 빨면 지워져??'],J01:['귀','엽'],
 T19:['승재 운동화도 젖었다던데 안에 신문지 좀 넣어 줘'],T13:['내일은 팔분 딱 재고 바로 찬물에 넣어봐요'],T14:['요구르트 저거 다 몇개야'],T31:['태건아 너 일곱 다음에 바로 하나 했어ㅋㅋ'],T46:['저 오늘 김치찌개에 참치 넣어보려는데 기름도 다 넣어요?'],T49:['저번에 넷이 밥 먹을 때 쓰던 그릇 아직 있어요?'],
 D15:['저거 수국이에요 도하야'],D24:['이어폰 끼니까 컵 내려놓는 소리까지 다 들려요'],D26:['혹시 예전에 재하로 나오셨던 분 맞나요?'],D27:['처음에 흰 끈이 도하야?'],D22:['소매 안으로 한번 접어서 단추 채워 봐'],D40:['재하 처음 나오는 게 몇 회였죠?'],D23:['유자　도하야 다음엔 역에서 둘이 만나는 그 영화도 봐줘'],D42:['도하 목소리 어디부터예요?'],
 J15:['나도 내일 일찍 나가야 되는데 같이 일어나자'],J18:['나도 밥 아직인데 우리 이번주에 그냥 같이 먹을까요','저 목요일 돼요!! 그때 거기 가요'],J22:['다음에 거기 가면 떡볶이 먹어봐','그거 좀 덜 맵게 해달라구 해'],J25:['준희야 나랑 게임 한판만 같이 하자'],recordShop:['이거 두 장 승재가 찍어줬지'],J29:['하트가 너무 작아서 확대해도 안 보여'],J33:['준희야 저기 거울에 너 손도 나왔다'],J34:['혹시 밥 먹었냐고 한 거야?'],J44:['사과','과자','자기','기쁨'],
};
const immediate:Record<string,string>={recordShop:'J32',poll:'J19',J13:'J14',J18:'J40',J33:'J47',J34:'J42',J25:'J49',T20:'J21',T31:'T35',T23:'T36',S16:'S38',D24:'D30',J19:'J43'};
const delayed=new Set(['F09','F10','F12']);
/** 사진 없이는 뜻이 통하지 않는 글과, 그 글을 받는 글(D19)(DEC-317 · DEC-318 · DEC-346 · DEC-347 · DEC-358 · DEC-363). 새 사진을 정할 때까지 올리지 않는다. 이미 올라온 글은 그대로 둔다. */
export const waiting:ReadonlySet<string>=new Set(['S19','S23','S34','S52','T16','T25','T30','T36','T44','D18','D19','D20','D36','J17','J29']);
/** 뺀 글(DEC-458). 원고 자료에는 남아 있지만 게임과 이벤트 맵에 나오지 않는다. 옛 저장이 예약해 둔 것도 올리지 않는다. */
export const removed:ReadonlySet<string>=new Set(['J27']);
for(const id of removed)delete stories[id];
const pack=(s:GameState,x:string)=>x.replaceAll('{그룹}',s.group.name||'우리 팀').replaceAll('{약칭}',s.group.name.replace(/\s/g,'').slice(0,4)||'team');
function append(p:FeedPost,text:string,at:number){
  p.replyAt??=p.lines.map(()=>p.at);
  p.replyAt.push(at);p.lines.push(text);
}
function remember(s:GameState,id:string,p:FeedPost){
  const state=s.feed!.personal!;
  note(s,RULES,evOf(id));
  state.public[id]={at:p.at,post:p.id};
  if(p.attachment||Object.values(parents).includes(id)||fanTalk[id]) (state.archive??={})[p.id]=p;
}
function publish(s:GameState,id:string,at:number,send:Publish,policy:Rules["feed"]["personal"],text?:string,attachment?:string){
  const state=s.feed!.personal!,story=stories[id]!;
  const prev=state.public[parents[id]??''];
  const early=id==='J41'&&state.archive?.[prev?.post??'']?.lines.includes('일어났다 준희야');
  if(early)text='저도 일어났어요! 지금 씻으러 가세요? 저 십 분만 더 있다가 가려고요';
  const p=send({personalId:id,at,kind:'member',author:story.member,text:text??story.text,photo:null,attachment:attachment??media[id],quote:prev?.post,signal:null,lines:[]});
  remember(s,id,p);
  let t=at;
  const reply=(line:string)=>append(p,line,t+=policy.replyGap);
  for(const l of prompts[id]??[])reply(l);
  if(id==='D14'&&state.private.D35?.answer===0){
    reply('유자　도하야 혹시 저번달에 여기서 추천받은 거 이제 본거야???? 나 그때 같이 보려고 대여했다가 기간 끝났는데');
    reply('도하　다시 빌리시진 말고요. 저 아직 하루 남아서 한번 더 볼 수 있어요');
  }
  if(id==='J41'&&!early){
    append(p,'준희　일어났다고 쓰긴 했는데 발만 내놨어요',at+3);
    append(p,'준희　저 다시 누울 뻔해서 일단 불부터 켰어요',at+17);
  }
  if(id==='J13')reply('먀　'+exchanges.F01![0]!.text);
  const talk=memberTalk[id];
  if(talk){
    if(id==='J39')t=Math.max(t,s.day*1440+1260);
    for(const l of exchanges[talk]!.slice(id==='X01'?1:0))reply(l.name+'　'+l.text);
  }
  if(id==='J60'){
    state.queue.push({id:'notice',at:at+12});
    t=at+12;
  }
  const fan=fanTalk[id];
  if(fan&&!delayed.has(fan)&&(fan!=='F15'||state.public.F07))
    state.queue.push({id:fan,at:t+(fan==='F11'?1440:policy.quoteGap)});
  if(id==='T23')reply('잉　양말 저거 뒤집어 신은 거예요?');
  if(id==='J15')state.queue.push({id:'J51',at:t+1});
  if(id==='J58')state.queue.push({id:'live',at:s.day*1440+1315});
  if(immediate[id])state.queue.push({id:immediate[id]!,at:t+policy.followGap});
  const tomorrow:Record<string,string>={egg:'T13',shirt:'S29',T13:'T33',T19:'S25'};
  if(tomorrow[id])state.queue.push({id:tomorrow[id]!,at:(s.day+1)*1440+480});
}
function fanQuote(s:GameState,id:string,at:number,send:Publish){
  const state=s.feed!.personal!;
  const source=Object.keys(fanTalk).find(key=>fanTalk[key]===id)!;
  const parent=state.public[source];
  if(!parent || (id==='F07'&&!state.public.notice))return;
  const [first,...rest]=exchanges[id]!.slice(id==='F01'?1:0);
  const name=pack(s,first!.name),handle=pack(s,handles[first!.name]!);
  const p=send({personalId:id,byline:{name,handle},at,kind:'fan',author:'personal:'+handle,photo:null,quote:parent.post,signal:null,text:pack(s,first!.text),lines:[]});
  remember(s,id,p);
  rest.forEach((l,i)=>append(p,pack(s,l.name+(l.label??'')+'　'+(id==='F18'&&i===1?'맞아요 그거!!':l.text)),at+4+i*6));
}
function contact(s:GameState,id:string,at:number){
  const state=s.feed!.personal!,story=stories[id]!;
  if(state.private[id])return;
  const key='personal:'+id,room=story.member,day=Math.floor(at/1440);
  state.private[id]={day};
  if(postChecks[id]){
    s.inbox.push({id:key,day,minute:at%1440,from:room,to:'manager',channel:'mail',read:false,text:story.text});
    return;
  }
  const lines=[{from:room,at,text:story.text}];
  if(id==='S41')lines.push({from:room,at,text:'사진 3장 · 정면을 본 사진, 웃으며 돌아본 사진, 두 번째 사진을 정사각형으로 자른 것'});
  ensureChat(s).threads.push({id:key,tpl:key,room,kind:'member',members:[room],at,lines,turn:-1,status:'done',chosen:[],vars:{},read:false});
}
export function pending(s:GameState,id:string){
  const item=s.feed?.personal?.private[id];
  return !!item&&item.answer===undefined&&item.day===s.day&&s.members.some(m=>m.id===stories[id]?.member);
}
/** 툴의 이벤트 id. 데뷔 뒤 글은 SERIES에 있다. */
const evOf=(id:string)=>(/^P(P80|2)-/.test(id)?'SERIES/':'PP/')+id;
export function respond(s:GameState,id:string,index:number){
  const option=choices[id]?.[index],thread=s.chat?.threads.find(t=>t.id==='personal:'+id);
  if(!thread||thread.at>now(s)||!option||!pending(s,id))return;
  const state=s.feed!.personal!,at=now(s);
  state.private[id]!.answer=index;
  thread.lines.push({from:'manager',text:option[0],at},{from:thread.room,text:option[1],at});
  thread.chosen.push(String(index));thread.read=true;
  note(s,RULES,evOf(id),String(index));note(s,RULES,evOf(id));
  if(!index&&(id==='T39'||id==='D33'))thread.lines.push({from:thread.room,at,text:id==='T39'?'사진 · 태건 옆으로 웃다 고개를 숙인 내가 조금 나왔다.':'사진 · 눈을 살짝 감은 도하'});
  if(id==='S41'&&index===0)state.queue.push({id:'portrait',at:at+1});
  if(id==='J51'){
    const p=s.feed!.posts.find(p=>p.personalId==='J15');
    if(!p)return;
    append(p,index?'준희　저 내일 늦게 가도 된대요. 혹시 저 때문에 알람 맞추셨으면 지금 꺼 주세요':'준희　저 다섯 시 반에 일어날게요!!',at);
    if(!index){
      const first=hashStr(s.feed!.salt+'|alarm')%2===0;
      if(first)append(p,'일어났다 준희야',(s.day+1)*1440+317);
      (state.archive??={})[p.id]=p;
      state.queue.push({id:'J41',at:(s.day+1)*1440+321});
    }
  }
}
export function reviewPersonal(s:GameState,R:Rules,id:string,approve:boolean,send:Publish){
  const check=postChecks[id],msg=s.inbox.find(x=>x.id==='personal:'+id);
  if(!pending(s,id)||!check||!msg||msg.day*1440+msg.minute>now(s)||approve&&!check[2])return;
  msg.read=true;
  s.feed!.personal!.private[id]!.answer=approve?1:0;
  note(s,R,evOf(id),approve?'1':'0');
  if(approve)publish(s,id,now(s),send,R.feed.personal,check[3],check[2]);
  else note(s,R,evOf(id));
}


// Keep this pool separate from the legacy ranking and its story priorities.
export const postChecks:typeof checks={...checks};
for(const p of [...posts,...followPosts]){
  stories[p.id]={member:p.member,category:'일상',text:p.text};
  if(p.attachment)media[p.id]=p.attachment;
  if(p.parent)parents[p.id]=p.parent;
  prompts[p.id]=p.comments;
  if(p.review.length)postChecks[p.id]=[p.review[0]!,p.review[1]!,p.attachment,p.text];
}
// Publication windows for independent stories only. Replies follow their actual parent.
export const postMonths=[
  'T09 J01 D03',
  'S13 T01 J03',
  'D05 S02 T05',
  'J09 D02 S08',
  'T03 J13 D09',
  'S01 J05 T13',
  'D13 S10 J04',
  'T19 D08 S05',
  'J02 T06 D12',
  'S09 J14 T04',
  'D01 S03 J07',
  'T12 D10 S14',
  'J11 T14 D07',
  'S18 J08 T07',
  'D14 S12 J12',
  'T10 D17 S15',
  'J15 T08 D11',
  'S11 J17 T15',
  'D15 S07 J16',
  'T11 D04 S16',
  'J20 T16 D16',
  'S17 T17',
  'D19 T20',
  'S20 D20',
];
const postDay=new Map(postMonths.flatMap((row,i)=>row.split(' ').map((key,j)=>[key,28*i+9*j] as const)));
export function planExtra(s:GameState,state:PersonalState){
  const debut=s.company.debutDay,a=s.activity;
  if(debut==null||debut>s.day||!a||!firstTeam(s))return;
  const day=s.day, start=day*1440;
  const history=Object.entries(state.public).filter(([key])=>key.startsWith('PP80-'));
  const recent=s.results.filter(x=>x.day>=day-2).map(x=>x.work?.task??'');
  for(const r of s.studio?.receipts??[])if(r.day>=day-2&&r.day<=day)recent.push(r.task);
  const stage=a.shows>0||recent.some(x=>x==='concert_door'||x==='fan_meeting');
  const candidates=posts.filter(p=>{
    if(state.public[p.id]||state.private[p.id]||state.queue.some(q=>q.id===p.id)||!open(s,evOf(p.id)))return false;
    if(p.parent){
      const prev=state.public[p.parent],source=prev&&state.archive?.[prev.post];
      if(!source||!prev||prev.at>=start||!source.lines.length||
         (source.replyAt?.at(-1)??prev.at)>start)return false;
    }
    const k=p.id.slice(-3),n=Number(k.slice(1));
    if(!p.parent&&!when(s,evOf(p.id),day-debut>=(postDay.get(k)??0)))return false;
    if(n>=13&&n<=16&&a.phase!=='gap')return false;
    if(k==='T01'&&a.phase!=='gap')return false;
    if(['S18','T19','D12','J11'].includes(k)&&!a.fansigns)return false;
    if(['S09','S11','S12','T09','T10','T11','D09','D11','J09','J12'].includes(k)&&!stage)return false;
    if(['S10','T12','D10'].includes(k)&&!s.albumShelf?.some(x=>x.kind!=='member'))return false;
    if(['S01','S03','T05','T06','T07','D05','D08','J05','J08'].includes(k)&&!recent.some(t=>(t.startsWith('train_')||t.startsWith('practice_'))))return false;
    if(['T08','D07','J07'].includes(k)&&!recent.some(t=>t==='song_rehearsal'||(t.startsWith('train_')||t.startsWith('practice_'))))return false;
    const interval=p.parent?1:({T20:3,T01:6,T02:5,T03:10}[p.member]??5);
    return !history.some(([key,h])=>stories[key]?.member===p.member&&day-Math.floor(h.at/1440)<interval);
  });
  const rank=(id:string)=>hashStr(s.feed!.salt+'|extra|'+day+'|'+id);
  candidates.sort((x,y)=>rush(evOf(x.id))-rush(evOf(y.id))||Number(!!y.parent)-Number(!!x.parent)||rank(x.id)-rank(y.id));
  const post=candidates.find(p=>p.review.length);
  // 옮긴 검수 글이 기다리는 동안 같은 멤버의 다른 글을 올리면 간격에 걸려 기간이 지난다
  const direct=candidates.find(p=>!p.review.length&&!(post&&rush(evOf(post.id))<1e9&&p.member===post.member));
  const busy=Object.values(state.private).some(x=>x.day===day);
  // 답글이 검수 글보다 먼저인데, 기간을 정해 옮긴 검수 글은 답글에 밀리지 않는다
  const yieldTo=direct&&post&&(rush(evOf(direct.id))<rush(evOf(post.id))||direct.parent&&rush(evOf(post.id))===1e9);
  if(post&&!busy&&!yieldTo&&(day-debut)%2===0){
    contact(s,post.id,now(s));
  }else if(direct&&(direct.parent||(day-debut)%3===0)){
    const k=direct.id.slice(-3);
    const minute=k==='T20'?390:['D18','T03','J03','T13'].includes(k)?510:
      ['S07','S16','S20','J04','J20','D02','T04'].includes(k)?1290:990;
    state.queue.push({id:direct.id,at:start+minute});
  }
}

const chained=new Set([...Object.values(immediate),'J41','T13','S29','S25','T33','J51','J59','J60']);
const stage=new Set('S20 S34 S35 S53 T26 T32 D25 D43 D44 J34 J35 J39'.split(' '));
function plan(s:GameState,R:Rules,state:PersonalState){
  const {day}=s,start=day*1440,posted=state.public;
  state.day=day;
  const debut=s.company.debutDay!=null&&day>=s.company.debutDay;
  const weekend=((s.calendar?.day0Weekday??0)+day)%7>=5;
  const recent=s.results.filter(r=>r.day>=day-1).map(r=>r.work?.task??'');
  const show=recent.some(x=>['concert_door','fan_meeting'].includes(x))||s.company.debutDay===day;
  const recording=recent.includes('song_rehearsal');
  const policy=R.feed.personal;
  const eligible=(id:string)=>{
    if(id.startsWith('PP80-')||id.startsWith('P2-')||waiting.has(id))return false;
    const parent=parents[id];
    if(posted[id]||state.private[id]||chained.has(id)||!open(s,evOf(id))||parent&&(!posted[parent]||posted[parent]!.at>=start)||stage.has(id)&&!debut)return false;
    switch(id){
      case 'recordShop':return !posted.J32&&!!posted.J26;
      case 'J25':case 'T22':return weekend;
      case 'J15':return !weekend;
      case 'D35':return start-posted.D23!.at>=27*1440;
      case 'T40':return ((s.calendar?.day0Weekday??0)+day)%7===4;
      case 'J35':case 'J39':case 'D25':case 'T32':case 'T26':case 'S20':return show;
      case 'S49':return s.firstWeek08?.draft==='team'&&s.firstWeek08.video&&s.firstWeek08.decision==='posted'&&!posted.S50;
      case 'D14':return state.private.D35?.answer===0&&start-posted.D23!.at>=28*1440;
      case 'D40':return state.private.D32?.answer!==undefined;
      case 'J61':return !!posted.J60||state.private.J52?.answer===0;
      case 'J62':return !!posted.J59||!!posted.J60&&!!posted.notice;
      case 'J38':return recording;
      case 'T30':case 'J36':case 'J37':case 'D27':case 'S31':return recent.some(x=>x.startsWith('train_'));
      case 'D28':return recent.includes('field_shoot');
      default:return true;
    }
  };
  const rank=(id:string)=>hashStr(s.feed!.salt+'|personal|'+day+'|'+id);
  const pool=Object.keys(stories).filter(eligible).sort((a,b)=>rank(a)-rank(b));
  const publicPool=pool.filter(id=>!choices[id]&&!checks[id]);
  const priority=[...pool.filter(x=>rush(evOf(x))<1e9).sort((a,b)=>rush(evOf(a))-rush(evOf(b))),...(day===policy.start?['D13']:[]),...(day===policy.start+1?['J13']:[]),...(recording?['J58']:[]),'J39','T32','D25','S20','J35','T26','J38','D28','S49'];
  const id=priority.find(x=>publicPool.includes(x))??publicPool[0];
  if(id){
    const morning=['T15','T47','J25'].includes(id);
    const evening=['T02','S04','J03','book','D20','D04','J22','S13','S40','T20','T46','T49','T50','X01','T14','S28','J58'].includes(id);
    state.queue.push({id,at:start+(id==='S05'?103:id==='T01'?352:morning?480:evening?1150:day===policy.start?540:720)});
  }
  const available=pool.filter(key=>choices[key]||checks[key]);
  const moved=available.filter(x=>rush(evOf(x))<1e9).sort((a,b)=>rush(evOf(a))-rush(evOf(b)))[0];
  // J15를 올리는 날은 톡을 쉰다(J51이 같은 날 간다). 기간을 정해 옮긴 톡은 쉬지 않는다
  if(day%policy.contactEvery===0&&(id!=='J15'||moved)){
    const key=moved??available.find(x=>day%2===0?!!checks[x]:!!choices[x])??available[0];
    if(key)contact(s,key,now(s));
  }
  if(debut)for(const key of delayed){
    const source=Object.keys(fanTalk).find(k=>fanTalk[k]===key)!;
    if(posted[source]&&!posted[key]&&start-posted[source]!.at>1440)
      state.queue.push({id:key,at:start+900});
  }
}
export function releasePersonal(s:GameState,R:Rules,until:number,send:Publish){
  const fs=s.feed,w=s.firstWeek08;
  if(!fs||!w||s.day<R.feed.personal.start||!['T01','T02','T03','T20'].every(id=>s.members.some(m=>m.id===id)))return;
  if(!fs.personal&&(s.company.debutDay==null||s.company.debutDay>s.day)&&(w.decision!=='posted'||fs.posts.some(p=>p.rx?.pending&&['단체 연습 영상','프로필 4장'].includes(p.photo??''))))return;
  const state:PersonalState=fs.personal??={day:-1,public:{},private:{},queue:[]};
  for(const p of fs.posts){
    const id=p.cutId?.replace(/^PULSE-V1-/,'');
    if(!id||!['J01','S02','T05','S05'].includes(id)||p.at>until||state.public[id]||p.signal==='draft_fix')continue;
    remember(s,id,p);
    for(const [i,l] of prompts[id]!.entries())append(p,l,p.at+10+i*3);
  }
  if(state.day!==s.day){
    plan(s,R,state);planExtra(s,state);
    const p=nextPublication(s);
    if(p){
      if(p.review.length)contact(s,p.id,now(s));
      else state.queue.push({id:p.id,at:s.day*1440+1080});
    }
  }
  while(state.queue.length){
    state.queue.sort((a,b)=>a.at-b.at);
    if(state.queue[0]!.at>until)break;
    let {id,at}=state.queue.shift()!;
    if(state.public[id]||state.private[id]||waiting.has(id)||removed.has(id))continue;
    if(id==='live'){
      const delayed=s.results.some(r=>r.day===s.day&&r.work?.task==='song_rehearsal'&&r.minute>=1260);
      id=delayed?'J60':'J59';
      if(delayed)at+=5;
      if(at>until){state.queue.push({id,at});continue}
    }
    if(id==='portrait'){
      if(state.private.S41?.answer===0)remember(s,id,send({personalId:id,kind:'member',at,author:'T01',text:'아까 찍은 거 한 장 먼저 올려요',attachment:'카메라를 정면으로 본 승재의 단독 사진',photo:null,signal:null,lines:[]}));
    }else if(id==='notice'){
      remember(s,id,send({at,personalId:id,kind:'official',author:'official',photo:null,text:'오늘 준희의 라이브는 밤 10시 30분에 시작합니다.',lines:[],signal:null}));
    }else if(id.startsWith('F'))fanQuote(s,id,at,send);
    else if(choices[id])contact(s,id,at);
    else if(stories[id]&&!postChecks[id])publish(s,id,at,send,R.feed.personal);
  }
}

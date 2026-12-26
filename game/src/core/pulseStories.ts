import {accountAt,biographies,directoryAt} from './fan-archive';
import book from '../../data/pulse-stories.json';
import type {FeedPost, GameState} from './model';
import type {Publish} from './personal-pulse';

// 명부와 실제 활동을 분리한다. 기존 여덟 계정은 이전 회차의 관심 등록을 이어받는다.
const records = [...book.fans,
  {id:'bible:springbreak',nick:'봄방학',handle:'spring_days_03',bio:'드라마 몰아보기'},
  {id:'bible:summer',nick:'여름이었다',handle:'summer_lane',bio:'러너드 / 요즘 야구 / 가끔 드라마 / 남도하 뭐 뜨면 제발 아무나 좀 알려주세요'},
  {id:'bible:print',nick:'오후네시',handle:'four_pm_print',bio:'성인 / 잡덕 / 거래계 겸용 / 현수막·배너·등신대 문의 DM / 연예기획사 아닙니다'},
  {id:'bible:classmate',nick:'안준희동창',handle:'jh_classmate',bio:'본인 허락 맡았습니다'},
  {id:'bible:morningcall',nick:'모닝콜',handle:'call_me_tg',bio:'태건이 영상 모아두는 곳'},
].map((f,i)=>({...f,number:i+1}));
// The original roster remains the alias table for saved quotes, scripted replies and art indices.
const byId = new Map(records.map(f=>[f.id,{...f,...accountBase(f.id)}]));
function accountBase(id:string){
  const {nick,handle,bio}=biographies[id]!;
  return {nick,handle,bio};
}
const byHandle = new Map(records.map(f=>[f.handle,f]));
const byNick=new Map(records.map(f=>[f.nick,f.id]));
for(const f of records){
  const e=biographies[f.id]!;
  byHandle.set(e.handle,f);
  byNick.set(e.nick,f.id);
  byNick.set(e.nextName,f.id);
}
export function fanRecord(id:string){return byId.get(id)}
export function identity(s:GameState,p:FeedPost){
  if(p.kind!=='fan'||!p.byline)return p.author;
  const handle=p.byline.handle.replace(/^@/,'');
  return byHandle.get(handle)?.id ?? (handle==='daily__'+(s.group.name.replace(/\s/g,'').slice(0,4)||'team')?'bible:15':p.author);
}
export function publicName(s:GameState,id:string,at?:number) {
  const f=byId.get(id);
  if(!f)return;
  return {...f,...accountAt(s,id,at)!};
}
export function lineAuthor(s:GameState,text:string,at?:number) {
  const idx=text.indexOf('　');
  if(idx<1)return;
  const who=text.slice(0,idx);
  const id=byNick.get(who)??(who==='오늘의 '+(s.group.name||'우리 팀')?'bible:15':undefined);
  return id ? publicName(s,id,at) : undefined;
}
/** 「이름　글」의 이름을 그때의 계정 이름으로. 팬 계정이 아니면 그대로 둔다. */
export function namedLine(s:GameState,text:string,at?:number) {
  const a=lineAuthor(s,text,at);
  return a?a.nick+text.slice(text.indexOf('　')):text;
}
export function extras(s:GameState) {
  const ids=new Set<string>(s.feed?.storyFaves), now=s.day*1440+s.minute;
  for(const p of s.feed?.posts??[]){
    if(p.at>now||p.rx?.pending)continue;
    if(p.kind==='fan')ids.add(identity(s,p));
    p.lines.forEach((l,i)=>{
      if((p.replyAt?.[i]??Infinity)>now)return;
      const a=lineAuthor(s,l);
      if(a)ids.add(a.id);
    });
  }
  for(const f of records.slice(20,79)){
    if(directoryAt(s,f.id)<=now)ids.add(f.id);
  }
  return [...ids].filter(id=>id.startsWith('bible:')&&byId.has(id));
}
export function toggleScrap(s:GameState,id:string){
  const fs=s.feed;
  if(!fs)return;
  const list=fs.scraps??=[];
  if(list.includes(id)){fs.scraps=list.filter(k=>k!==id);return}
  const p=fs.posts.find(x=>x.id===id)??fs.personal?.archive?.[id];
  if(p&&!p.rx?.pending&&p.at<=s.day*1440+s.minute){
    list.unshift(id);
    if(id===fs.storyLog?.['free-post:banner']&&!p.lines.some(l=>l.startsWith('오후네시　[프로필]'))){
      p.lines.push('오후네시　[프로필] '+publicName(s,'bible:print')!.bio);
      p.replyAt?.push(s.day*1440+s.minute);
    }
  }
}
export const clips=[
  {key:'clip:mirror',label:'단체 비하인드 · 거울에 비친 승재'},
  {key:'clip:solo',label:'단체 비하인드 + 승재 개인 컷'},
  {key:'clip:short',label:'단체 비하인드 · 거울 장면 제외'}
];
export function hasClip(s:GameState){
  return s.day>=7&&['T01','T02','T03','T20'].every(id=>s.members.some(m=>m.id===id))&&
    !s.feed?.storyLog?.camera&&s.results.some(r=>r.day===s.day&&r.work?.task==='train_joint');
}

// 공개된 원문이 있어야 후속 글이 생긴다. 관심 등록이나 피드 열람은 발생 조건에 쓰지 않는다.
export function releaseStories(s:GameState,until:number,send:Publish){
  const fs=s.feed;
  if(!fs?.posts.length)return;
  const posts=fs.posts;
  const log=fs.storyLog??={};
  const find=(test:(p:FeedPost)=>boolean)=>fs.posts.find(p=>p.at<=until&&!p.rx?.pending&&test(p));
  const rows=(key:keyof typeof book.threads)=>book.threads[key] as [number,string][];
  const replies=(lines:[number,string][])=>lines.map(([i,t])=>records[i-1]!.nick+'　'+t);
  function emit(key:string,parent:FeedPost,at:number,lines:[number,string][],cite?:number){
    if(log[key]||at>until||(!posts.includes(parent)&&fs?.personal?.archive?.[parent.id]!==parent))return;
    const [[i,text],...rest]=lines as [[number,string],...[number,string][]];
    const a=records[i-1]!;
    const p=send({kind:'fan',author:a.id,at,byline:{name:a.nick,handle:a.handle},photo:null,
      quote:parent.id,quoteLine: cite,signal:null,text,lines:replies(rest),replyAt:rest.map((_,j)=>at+4+6*j)});
    log[key]=p.id;
  }
  const film=find(p=>p.kind==='official'&&!!p.material?.startsWith('clip:'));
  if(film){
    const a=rows('A'), mirror=film.material==='clip:mirror';
    if(!log.camera){
      log.camera=film.id;
      if(film.material!=='clip:solo'){
        const lines=replies(a.slice(0,mirror?3:2));
        film.lines.push(...lines);
        film.replyAt=film.lines.map((_,i)=>film.at+4+6*i);
      }
    }
    if(mirror){
      const start=film.at+60;
      emit('zip',film,start,a.slice(3,7));
      if(!log.quote)emit('quote',film,start+30,a.slice(7,8),film.lines.length-1);
      if(until>=start+1440&&log.quote&&!log.apology){
        const old=find(p=>p.id===log.quote);
        if(old&&old.quote===film.id&&old.quoteLine!==undefined&&film.lines[old.quoteLine]===replies([a[2]!])[0]){
          fs.posts.splice(fs.posts.indexOf(old),1);
          emit('apology',film,start+1440,rows('L14'),film.lines.length-1);
        }
      }
    }
  }
  // F12로 수빈의 뒤늦은 유입을 확인하고, 오른발 인용은 첫 공식 연습 영상에 붙인다.
  const search=find(p=>p.personalId==='F12');
  const source=search?.quote&&(find(p=>p.id===search.quote)??fs.personal?.archive?.[search.quote]);
  const practice=[...posts,...Object.values(fs.personal?.archive??{})].find(p=>
    p.kind==='official'&&p.photo==='단체 연습 영상'&&!p.rx?.pending&&p.at<=(search?.at??0));
  if(search&&source&&source.at<=search.at&&!source.rx?.pending&&source.personalId==='J36'&&practice){
    emit('correction',practice,search.at+90,rows('L12'));
    const link=find(p=>p.id===log.correction);
    if(link){
      emit('friend',link,search.at+180,rows('E').slice(0,5));
      emit('foot',link,search.at+270,rows('E').slice(5));
    }
  }
  const teaser=find(p=>p.kind==='official'&&p.photo==='콘셉트 티저 사진');
  const jae=find(p=>p.personalId==='D40'&&p.author==='T03')??
    Object.values(fs.personal?.archive??{}).find(p=>p.personalId==='D40'&&p.author==='T03'&&p.at<=until&&!p.rx?.pending);
  if(teaser&&jae)emit('drama',teaser,Math.max(teaser.at,jae.at)+60,rows('B'));
}

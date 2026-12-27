import data from '../../data/fan-life.json';
import type {GameState} from './model';
import {publicName} from './pulseStories';
import publicFans from '../../data/pulse-stories.json';
import {watchActivity} from './fan-watch';
import {RULES,type Rules} from './config';
import {open} from './story-mark';
import {rush} from './rush';

const rows:readonly {fan:number;source:string;text:string;later:string;replyFan?:number;replyText?:string}[]=data;
const DAY=1440;
const prefix='fan-life:';
const week=(at:number)=>Math.floor(at/(DAY*7));

// At most one existing nightly fan slot per week. Never advance RNG or touch
// relationships, even on a favourite account. Do not inspect unpublished drafts.
export function pickFanLife(s:GameState,at:number,R:Rules=RULES){
  const fs=s.feed;
  if(!fs||s.company.debutDay==null||s.company.debutDay*DAY>at||
    !['T01','T02','T03','T20'].every(id=>s.members.some(m=>m.id===id)))return;
  const log=fs.storyLog??{};
  if(Object.entries(log).some(([k,v])=>k.startsWith(prefix)&&week(+v)===week(at)))return;
  const aired=s.afterBroadcast?.aired;
  const posts=fs.posts.filter(p=>p.at<=at&&!p.rx?.pending&&(p.kind==='member'||p.kind==='official'));
  if(fs.posts.some(p=>p.at<=at&&p.at>=Math.floor(at/DAY)*DAY&&
    (p.id===log.apology||p.id===log.correction)))return;
  const latest=(xs:number[])=>Math.max(-Infinity,...xs.filter(n=>n<=at));
  const photoPosts=posts.filter(p=>(p.attachment||p.photo)&&!/영상|생방|오디오|음성/.test([p.photo,p.attachment].join(' ')));
  const source:Record<string,number|undefined>={
    prerec:aired?.prerec,live:aired?.live,radio:aired?.radio,
    stage:aired?.live,
    song:latest((s.albumShelf??[]).filter(x=>x.kind!=='member').map(x=>x.day*DAY)),
    photo:latest(photoPosts.map(p=>p.at)),
    post:latest(posts.filter(p=>p.kind==='official').map(p=>p.at)),
  };
  const options=rows.flatMap(row=>{
    const id=publicFans.fans[row.fan-1]?.id;
    if(!id||log[prefix+row.fan+':2'])return [];
    const fan=publicName(s,id), account=fs.fans.find(a=>a.id===id);
    if(!fan||account&&(account.stage==='away'||account.stage==='quiet')||
      fs.posts.some(p=>p.author===id&&Math.floor(p.at/DAY)===Math.floor(at/DAY)))return [];
    const prev=log[prefix+row.fan+':1'];
    if(!prev&&!open(s,'FANLIFE/'+row.fan))return []; // 둘째 대목은 첫 글을 따라간다
    const when=row.fan===20&&!prev?s.afterBroadcast?.greetingAt:
      row.fan===17?latest(photoPosts.filter(p=>p.author==='T02'||p.rx?.subjects.photo.includes('T02')).map(p=>p.at)):
      row.fan===13?latest(photoPosts.filter(p=>p.rx?.subjects.scope==='group'||p.photo?.includes('단체')).map(p=>p.at)):
      source[row.source];
    if((row.source==='live'||row.source==='stage')&&when!=null&&Math.floor(when/DAY)!==Math.floor(at/DAY))return [];
    if((row.source==='radio'||row.source==='prerec')&&when!=null&&
      (at-when>36*60||Math.floor(at/DAY)-Math.floor(when/DAY)>1))return [];
    if(when===undefined||when>at||at-when>(row.source==='song'?28:2)*DAY||
      prev&&(at-Number(prev)<14*DAY||when<=Number(prev)))return [];
    const otherId=!prev&&row.replyFan&&row.replyFan!==row.fan?publicFans.fans[row.replyFan-1]?.id:undefined;
    const other=otherId&&publicName(s,otherId);
    const stage=fs.fans.find(a=>a.id===otherId)?.stage;
    const lines=other&&row.replyText&&stage!=='quiet'&&stage!=='away'?[publicFans.fans[row.replyFan!-1]!.nick+'　'+row.replyText]:[];
    return [{lines,replyAt:lines.length?[at+6]:undefined,quote:undefined as string|undefined,key:row.fan+(prev?':2':':1'),text:prev?row.later:row.text,author:id,
      byline:{name:fan.nick,handle:fan.handle},priority:['radio','prerec'].includes(row.source)?0:row.source==='live'?1:row.source==='stage'?2:3}];
  });
  // 기간을 정해 옮긴 첫 대목이 있으면 그것부터(주 1회 자리를 놓치면 안 나온다)
  const wait=(key:string)=>key.endsWith(':1')?rush('FANLIFE/'+key.split(':')[0]):1e9;
  options.sort((a,b)=>wait(a.key)-wait(b.key)||a.priority-b.priority);
  if(options[0]&&wait(options[0].key)<1e9)return options[0];
  // F4: 예약된 후속 · 시간이 지나면 놓치는 방송 후기가 먼저, 그다음이 공개 영상으로 하는 팬 활동. 자리는 그대로 주 1회
  return options.find(o=>o.key.endsWith(':2')||o.priority<=1)??watchActivity(s,R,at,key=>!!log[prefix+key])??options[0];
}
export function rememberFanLife(s:GameState,at:number,key:string){
  if(s.feed)(s.feed.storyLog??={})[prefix+key]=String(at);
}

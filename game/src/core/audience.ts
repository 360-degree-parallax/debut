import type { GameState } from './model';
import type { Rules } from './config';
import { followers, pulseReadable, pulseView } from './feed';
import { fansOf } from './activity';

export interface AudienceDay {
  publicStats?:{posts:number;incoming:number;tags:number[]};
  day:number; fandom:number; popularity:number; balance:number; fans:number|null;
  followers:number|null; mentions:Record<string,number>; readable:boolean;
}
export function totalMentions(row:AudienceDay) {
  return Object.values(row.mentions).reduce((a,b)=>a+b,0);
}
export function share(row:AudienceDay|undefined,id:string) {
  if(!row)return null;
  const total=totalMentions(row);
  return total ? Math.round(100*(row.mentions[id]??0)/total) : null;
}

// Same public cut-off as PULSE. Never attribute a group photo to each member.
export function audience(s:GameState,R:Rules) {
  const readable=pulseReadable(s,R);
  const from=s.day*1440, until=from+s.minute;
  const posts=readable?pulseView(s,R,Infinity).filter(p=>!p.scheduled&&p.at<=until):[];
  const byId=new Map(posts.map(p=>[p.id,p]));
  const originals=new Map(s.feed?.posts.map(p=>[p.id,p]));
  const today=posts.filter(p=>p.at>=from);
  const board=readable?(s.feed?.buzz??[]).filter(b=>b.at>=from&&b.at<=until):[];
  const unique=[...new Map(board.map(b=>[b.title,b])).values()];
  const tags=[0,0,0] as [number,number,number];
  const mentions:Record<string,number>={};
  function count(text:string) {
    const words=text.split(/[\s\p{P}\p{S}]+/u);
    for(const m of s.members) {
      const short=m.name.length===3?m.name.slice(1):m.name;
      // '시도하다'처럼 단어 중간에 들어간 두 글자는 제외한다.
      if(!short)continue;
      const named=text.includes(m.name)||words.some(word=>word.startsWith(short));
      if(named)mentions[m.id]=(mentions[m.id]??0)+1;
    }
  }
  for(const b of unique){
    tags[b.tag==='응원'?0:b.tag==='비판'?2:1]++;
    count(b.title);
  }
  const seen=new Set(s.audience?.authors);
  const incoming={member:0,official:0,fan:0};
  for(const p of posts.slice().reverse()){
    if(p.kind!=='fan'||!p.authorId)continue;
    if(p.at>=from){
      count(p.text);
      if(!seen.has(p.authorId)){
        const original=p.quote?byId.get(p.quote.id):undefined;
        incoming[original?.kind??'fan']++;
      }
    }
    seen.add(p.authorId);
  }
  // Count a timed reply on its own day, even if the original is older.
  for(const p of posts) {
    const raw=originals.get(p.id);
    if(raw?.replyAt) raw.lines.forEach((line,i)=>{
      const at=raw.replyAt?.[i]??p.at;
      if(at>=from&&at<=until)count(line);
    });
    else if(p.at>=from)p.lines.forEach(count);
  }
  const top=today.filter(p=>p.kind!=='fan'&&p.likes+p.comments>0)
    .sort((a,b)=>(b.likes+b.comments)-(a.likes+a.comments))[0];
  const f=s.activity&&s.company.debutDay!=null&&s.day>=s.company.debutDay?fansOf(s.activity,s,R):null;
  const row:AudienceDay={day:s.day,readable,mentions,followers:readable?followers(s,R):null,fans:f?f.core+f.light:null,
    popularity:s.group.popularity,fandom:s.group.fandom,balance:s.company.balance};
  return {row,top,tags,incoming,authors:[...seen],posts:today.length,topics:unique.length};
}

// Record at close, including releases after the manager leaves. Never write on render.
export function closeAudience(s:GameState,R:Rules){
  if(s.audience?.days.at(-1)?.day===s.day)return;
  const {row,authors,posts,incoming,tags}=audience({...s,minute:1439},R);
  row.publicStats={posts,incoming:incoming.member+incoming.official+incoming.fan,tags};
  const past=(s.audience?.days??[]).filter(d=>d.day<s.day&&d.day>s.day-7);
  s.audience={days:[...past,row],authors};
}

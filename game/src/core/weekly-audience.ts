import {audience,totalMentions} from './audience';
import {pulseView} from './feed';
import type {GameState} from './model';
import type {Rules} from './config';

export function weeklyAudience(s:GameState,R:Rules){
 const start=s.day-s.day%7, days=s.audience?.days??[];
 const {row,posts,incoming,tags}=audience(s,R);
 const past=days.filter(d=>d.day>=start&&d.day<s.day&&d.readable);
 const base=days.find(d=>d.day===start-1)?.followers;
 const delta=base!=null&&row.followers!=null&&past.length===s.day-start?row.followers-base:null;
 let count=posts, fresh=incoming.member+incoming.official+incoming.fan, mentions=totalMentions(row);
 for(const d of past){
   if(!d.publicStats)continue;
   count+=d.publicStats.posts;
   fresh+=d.publicStats.incoming;
   mentions+=totalMentions(d);
   tags.forEach((v,i)=>tags[i]=v+(d.publicStats!.tags[i]??0));
 }
 const score=(p:{likes:number;comments:number})=>p.likes+p.comments;
 const top=row.readable&&count?pulseView(s,R,Infinity)
   .filter(p=>!p.scheduled&&p.at>=start*1440&&p.at<=s.day*1440+s.minute&&score(p)>0)
   .sort((a,b)=>score(b)-score(a))[0]:undefined;
 return {row,delta,count,fresh,mentions,tags,top,days:past.filter(d=>d.publicStats).length+1};
}

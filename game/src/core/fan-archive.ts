import archive from '../../data/fan-archive.json';
import type {FeedPost, GameState} from './model';

type Entry = typeof archive[keyof typeof archive];
export const biographies: Readonly<Record<string,Entry>> = archive;
const day = 1440;
const key = (source:string) => 'fan-date:'+source;
const firstTeam = (s:GameState) => !!s.firstWeek08?.free && ['T01','T02','T03','T20'].every(id=>s.members.some(m=>m.id===id));

// Persist only the public clock. No feed slots, random draws, badge or opinion effects.
export function rememberPublic(s:GameState,p:FeedPost,story?:string) {
  if (!s.feed || p.rx?.pending || !firstTeam(s)) return;
  const log=s.feed.storyLog??={};
  const remember=(source:string)=>{log[key(source)]??=String(p.at);};
  if(story) remember(story);
  if(p.kind==='official' && p.material==='intro08'){
    remember('intro');
    if(p.photo==='단체 연습 영상') remember('film');
    if(p.photo==='프로필 4장') remember('profile');
  }
}

// Older saves have no clocks. Recover only from a surviving, published original.
function origin(s:GameState,source:string) {
  const log=s.feed?.storyLog;
  const saved=log?.[key(source)];
  if(saved!=null)return Number(saved);
  if(!firstTeam(s))return Infinity;
  if(source==='debut')return (s.company.debutDay??Infinity)*day;
  const intro=['intro','profile','film'].includes(source);
  const id=log?.['free-post:'+source];
  if(!intro&&!id)return Infinity;
  return s.feed?.posts.find(p=>!p.rx?.pending&&(intro ?
    p.kind==='official' && p.material==='intro08' &&
      (source==='intro'||p.photo===(source==='film'?'단체 연습 영상':'프로필 4장'))
    : p.id===id))?.at??Infinity;
}
export function revisionAt(s:GameState,id:string){
  const entry=biographies[id];
  if(!entry)return Infinity;
  const anchor=origin(s,entry.source);
  const at=(Math.floor(anchor/day)+entry.delay)*day+entry.minute;
  return id==='fan_edit'?Math.min(at,origin(s,'debut')):at;
}
export function accountAt(s:GameState,id:string,at=s.day*day+s.minute){
  const e=biographies[id];
  if(!e)return;
  const changed=revisionAt(s,id)<=at;
  return {nick:(changed?e.nextName:e.nick).replaceAll('{그룹}',s.group.name||'우리 팀'),
    handle:e.handle.replace('{약칭}',s.group.name.replace(/\s/g,'').slice(0,4)||'team'),
    bio:changed?e.nextBio:e.bio};
}
export function profileArchive(s:GameState,id:string){
  const e=biographies[id];
  if(!e)return [];
  const rows=[{at:-e.daysAgo*day,nick:e.pastName,text:e.past}];
  const at=revisionAt(s,id);
  if(at<=s.day*day+s.minute)rows.unshift({at,nick:accountAt(s,id,at)!.nick,text:e.post});
  return rows;
}

// Old public search results resurface alongside the corresponding free-month thread.
// This makes the pre-debut name discoverable without inventing replies to that thread.
const resurfaced:Readonly<Record<string,string>>={
  'bible:32':'vote','bible:37':'school','bible:56':'rain',
};
export function directoryAt(s:GameState,id:string){
  const source=resurfaced[id];
  return Math.min(revisionAt(s,id),source?origin(s,source):Infinity);
}

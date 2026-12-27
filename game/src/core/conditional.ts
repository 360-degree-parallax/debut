import { originalMin } from './original-min';
import type {GameState} from './model';
import {open,when} from './story-mark';
import {rush} from './rush';
import pack from '../../data/conditional-276.json';

export const followPosts=pack.posts;
const team=['T01','T02','T03','T20'];
const no=(id:string)=>Number(id.slice(3));
const spent=(s:GameState,id:string)=>s.series?.[id]?.done===true;
const ageOf=(s:GameState)=>s.company.debutDay==null?-1:s.day-s.company.debutDay;
const unlocked=(s:GameState,id:string)=>s.series?.[id]?.unlocked??s.series?.[id]?.day??-1000;

function context(s:GameState){
  const a=s.activity, records=a?.records??[], latest=records.at(-1);
  const live=a?.phase==='live', gap=a?.phase==='gap', prep=a?.phase==='prep';
  const aired=!!a?.shows&&live;
  const show=aired||records.some(r=>r.shows>0);
  const signing=(live&&!!a?.fansigns)||records.some(r=>r.fansigns>0);
  const album=(s.albumShelf??[]).filter(x=>x.kind!=='member');
  const concert=!!s.concert?.history.some(x=>!x.cancelled&&x.day<=s.day);
  const practice=(task:string)=>/^(train_|practice_|song_rehearsal)/.test(task);
  const trained=s.results.some(r=>r.day>=s.day-3&&practice(r.work?.task??''))||
    !!s.studio?.receipts.some(r=>r.day>=s.day-3&&practice(r.task));
  return {a,records,latest,live,gap,prep,aired,show,signing,album,concert,trained};
}

// A public follow-up must wait for the actual publication and visible comment.
function published(s:GameState,id:string){
  const state=s.feed?.personal, src=state?.public[id];
  const p=src&&state?.archive?.[src.post];
  return !!src&&!!p?.lines.length&&(p.replyAt?.at(-1)??src.at)<s.day*1440;
}
export function eligibleStories(s:GameState){
  const age=ageOf(s);
  if(age<0)return [];
  const {records,latest,live,gap,prep,show,signing,album,concert,trained}=context(s);

  const rapport=(i:number)=>s.rel.mgr[team[i]!]?.rapport??0;
  const finished=(i:number)=>s.memberWorks?.works.some(w=>w.member===team[i]&&w.stage==='done');
  const stage=show||concert;
  const recent=records.some(r=>s.day>=r.end&&s.day-r.end<=28);
  return pack.episodes.filter(e=>{
    // 2주년(672일) 끝과 편마다의 날 문턱은 툴에서 옮긴 편에는 옮긴 때로 바뀐다
    if(s.series?.[e.id]||!when(s,'SERIES/'+e.id,age>=e.after&&age<672)||!open(s,'SERIES/'+e.id))return false;
    if(e.ref.startsWith('P')){
      if(!published(s,e.ref))return false;
    }else if(e.ref){
      const prev=s.series?.[e.ref];
      if(!prev?.done||s.day<=prev.day)return false;
      if((e.ref==='F2-03'||e.ref==='Z2-04')&&prev.choice!==0)return false;
    }
    const n=no(e.id),i=(n-1)%4,row=Math.floor((n-1)/4);
    switch(e.id[0]){
      case 'L':
        if(rapport(i)<originalMin(s,'SERIES/'+e.id,team[i]!,'rapport',row>=9?35:12))return false;
        return [n===3||stage,!!s.team?.set,trained,stage,!!album.length||trained,recent,
          gap,signing,finished(i),stage,!!records.length,!!records.length][row];
      case 'R':{
        const pair=Math.floor((n-1)/6),p=(n-1)%6;
        const [one,two]=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]][pair]!;
        if(rapport(one!)+rapport(two!)<30)return false;
        if(e.ref)return true;
        return p===0?trained:p===2?stage:gap;
      }
      case 'A':
        // One scene per production step per cycle, with outcomes and credits checked first.
        const cycleDay=row<4?s.team?.plans.at(-1)?.day:row===7?latest?.end:s.activity?.comeback;
        if(cycleDay==null||cycleDay>s.day)return false;
        for(let j=1;j<=4;j++){
          const peer='A2-'+String(row*4+j).padStart(2,'0');
          if(unlocked(s,peer)>=cycleDay)return false;
        }
        if(n===28)return live&&!!s.activity?.shows&&
          (s.afterBroadcast?.dohaRadioDay??-1)>=(s.activity?.comeback??0)&&
          (s.afterBroadcast?.dohaRadioDay??Infinity)<=s.day;
        if(n===26)return !!s.activity?.ranks.some(rank=>rank.win)&&live;
        if(n===24)return live&&!!album.at(-1)?.tracks?.some(t=>t.kind==='b');
        if(n===32)return recent&&!!latest?.albumPlan;
        if(n===29)return recent&&!!latest?.albumSales;
        if(n===1)return prep&&!!s.team?.plans.at(-1)?.repeat;
        if(n===8&&!s.team?.set)return false;
        if(row<4)return prep&&!!s.team?.plans.some(x=>x.comeback===s.activity?.comeback);
        if(row===4)return live&&album.at(-1)?.day===s.activity?.comeback;
        if(row===5)return live&&show;
        if(row===6)return live&&!!s.activity?.shows;
        return recent&&!!album.length;
      case 'F':
        if(n===5)return show&&(s.afterBroadcast?.aired.prerec??Infinity)<=s.day*1440+s.minute;
        if(i>0)return true;
        return [show,show,show,true,concert,signing][row];
      case 'H':
        if(n===1&&!s.team?.roles.T02?.leader)return false;
        // Prefer the current outing over a backlog of missed holidays.
        if(!when(s,'SERIES/'+e.id,age-e.after<=150))return false;
        if(n===13&&!spent(s,'L2-16'))return false;
        if(n===14&&s.series?.['L2-20']?.choice!==0)return false;
        if(n===15&&s.series?.['L2-20']?.choice!==1)return false;
        if(n===19&&!spent(s,'L2-06'))return false;
        return gap;
      case 'C':return [records.some(r=>r.gain.core>0||r.win),s.company.balance<0||latest?.opinion==='down',
        !!s.reports?.some(x=>x.closed),!!records.length][row];
      case 'Z':return !s.oneSong?.done&&!!records.length&&when(s,'SERIES/'+e.id,age<([644,660,668,672][row]??672));
    }
    return false;
  });
}

// Unlock one scene, retain it in the same save as the original 154. Reading later
// cannot move the unlock date or reveal a mutually exclusive response.
export function nextStory(s:GameState,allowHome=true){
  const age=ageOf(s);
  if(age<0)return;
  const history=Object.keys(s.series??{}).filter(id=>id[2]==='-');
  const last=Math.max(-1000,...history.map(id=>unlocked(s,id)));
  if(s.day-last<(age>=616?2:4))return;
  const groupDay:Record<string,number>={};
  for(const id of history)groupDay[id[0]!]=Math.max(groupDay[id[0]!]??-1000,unlocked(s,id));
  const score=(e:typeof pack.episodes[number])=>{
    const k=e.id[0]!;
    if(k==='Z'){
      const focus=(Math.max(0,team.indexOf(s.albumShelf?.at(-1)?.center??'T01'))+(s.series?.['L2-48']?.choice??0))%4;
      // The final four days allow two scenes. The family branch gets its payoff first.
      if(e.id==='Z2-16'||e.id==='Z2-12')return -3100;
      return -3000+(no(e.id)-1+4-focus)%4;
    }
    if(e.ref)return -2000+e.after;
    if(k==='H'){
      const member=team.indexOf(s.albumShelf?.at(-1)?.center??'T01');
      return (groupDay[k]??-1000)-e.after/9+((no(e.id)+4-member)%4)*12;
    }
    if(k==='A'){
      const center=team.indexOf(s.albumShelf?.at(-1)?.center??'T01');
      return (groupDay[k]??-1000)+((no(e.id)-1-center+4)%4)*18+e.after/10;
    }
    return (groupDay[k]??-1000)+e.after/10;
  };
  return eligibleStories(s).filter(e=>allowHome||e.id[0]!=='H').sort((a,b)=>rush('SERIES/'+a.id)-rush('SERIES/'+b.id)||score(a)-score(b))[0];
}

export function nextPublication(s:GameState){
  const state=s.feed?.personal,age=ageOf(s);
  if(!state||age<0)return;
  const day=s.day;
  // 오늘 다른 글이 있으면 쉰다. 기간을 정해 옮긴 글은 같은 날에도 간다(6일 간격은 그대로)
  const busy=state.queue.some(x=>x.at>=day*1440&&x.at<(day+1)*1440)||
    Object.values(state.private).some(x=>x.day===day);
  const last=Math.max(-1000,...Object.entries(state.public).filter(([key])=>key.startsWith('P2-')).map(([,v])=>Math.floor(v.at/1440)),
    ...Object.entries(state.private).filter(([key])=>key.startsWith('P2-')).map(([,v])=>v.day));
  if(day-last<6)return;
  const {a,live,gap,show,signing,album,concert,trained,records}=context(s);
  return followPosts.filter(p=>{
    if(busy&&rush('SERIES/'+p.id)===1e9)return false;
    if(!when(s,'SERIES/'+p.id,age>=p.after&&age<672)||state.public[p.id]||state.private[p.id]||state.queue.some(q=>q.id===p.id)||!open(s,'SERIES/'+p.id))return false;
    const n=no(p.id), row=Math.floor((n-1)/4);
    if(n===19)return spent(s,'L13')&&show;
    if(n===17)return show;
    if(n===20)return signing;
    if(n===38)return spent(s,'L08');
    if(n===56)return spent(s,'F03')&&show;
    if(n===74)return records.some(r=>r.opinion==='up');
    return [trained||live,gap,live,gap,signing,live&&!!a?.shows,concert,live&&!!a?.shows,
      signing,trained,live,concert||live,album.length>0,spent(s,'F03'),live&&!!a?.fansigns,
      gap,!!records.length,!!album.length,records.some(r=>r.opinion==='up'),!!records.length][row];
  }).sort((a,b)=>rush('SERIES/'+a.id)-rush('SERIES/'+b.id))[0];
}

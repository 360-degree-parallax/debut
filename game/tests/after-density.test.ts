import {expect,it} from 'vitest';
import {newStoryGame,act,enterMain} from '../src/game';
import {RULES as R} from '../src/core/config';
import {ensureActivity} from '../src/core/activity';
import {ensureFeed} from '../src/core/feed';
import {recordAfterBroadcast,dailyAfter,readAfter} from '../src/core/after-broadcast';
import {pickFanLife,rememberFanLife} from '../src/core/fan-life';

// Synthetic work completions stress the real selectors every day. This is not a full campaign bot.
for(const weeks of [12,108])it('bounds optional stories on a '+weeks+' week calendar',()=>{
 const s=newStoryGame(521);
 act.nameCompany(s,'일신기획');
 act.prologue(s,'한결','f','nerve');
 act.t4.done(s,true);
 act.t4.nameGroup(s,'온새미');
 act.t4.done(s,false);
 enterMain(s);
 s.day=84;s.company.debutDay=84;
 const a=ensureActivity(s,R)!;
 ensureFeed(s,R);
 const tasks=['care_dinner','act_live','act_showcase','act_prerec','care_dinner','act_variety','act_live'];
 const total=[0,0,0];
 for(let w=0;w<weeks;w++){
  const counts=[0,0,0];
  s.group.popularity=[10,45,65,85][Math.floor(w/3)%4]!;
  for(let i=0;i<7;i++){
   s.day=84+w*7+i;s.minute=1260;s.phase='night';
   const at=s.day*1440+s.minute;
   const task=tasks[(i+w)%7]!,members=task==='act_variety'?['T20']:[];
   const item={task,approach:'quick',members,time:'21:00',label:'라디오 한밤의 주파수',show:task==='act_variety'?undefined:'chart_now'};
   a.sched[s.day]={pm:item};
   const stamp=[s.day,s.minute,s.phase,s.rng,s.company.balance,s.group.popularity];
   recordAfterBroadcast(s,R,{...item,uid:'density-'+s.day});
   const scene=dailyAfter(s);
   if(scene){
    counts[scene.id.includes(':')?0:1]!++;
    readAfter(s);
   }
   const fan=pickFanLife(s,at);
   if(fan){
    counts[2]!++;
    rememberFanLife(s,at,fan.key);
    expect(pickFanLife(s,at+1)).toBeUndefined();
   }
   expect([s.day,s.minute,s.phase,s.rng,s.company.balance,s.group.popularity]).toEqual(stamp);
  }
  counts.forEach((n,k)=>{expect(n).toBeLessThanOrEqual(1);total[k]!+=n});
 }
 total.forEach(n=>expect(n).toBeGreaterThan(0));
 console.log('work fixture: weeks / growth / broadcast / fan',weeks,...total);
});

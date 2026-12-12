import settings from '../../config/rules.json';
import type {Rules} from './config';
import type {GameState} from './model';
import type {TaskResult} from './tasks';
import {growthAmount} from './effects';
import {familiarity} from './raising';

const cfg=settings.studio.value;
export function boostOpportunity(s:GameState,r:TaskResult,R:Rules){
  const w=s.studio,c=w?.checkIn;
  if(!w||!c||c.day!==s.day||c.answer!=='yes'||c.uid!==r.order.uid||c.done)return;
  const g=w.goal,ds=r.event.deltas;
  const good=r.def.nocheck||['success','great'].includes(r.roll.grade);
  if(g===1&&good){
    const by=growthAmount(s,'T03','comm',cfg.eventGrowth,R)*familiarity(s,'T03','train_solo',R,'comm').mult;
    ds.push({kind:'skill',member:'T03',skill:'comm',by});
  }
  for(const d of ds){
    if(d.kind!=='skill'&&!(d.kind==='state'&&(d.stat==='mental'||d.stat==='stamina')))continue;
    if(d.by<=0||(g===1&&d.member!=='T03')||(g===3&&d.member!=='T01'))continue;
    const focus=g!==0||(d.member==='T20'&&d.kind==='skill'&&d.skill==='stage');
    d.by*=c.special&&focus?cfg.specialRate:cfg.eventRate;
  }
  if(c.special&&g===2)ds.push({kind:'manager',key:'energy',by:-cfg.specialEnergy});
  if(c.special&&g===3)ds.push({kind:'state',member:'T01',stat:'stamina',by:-cfg.specialStamina});
}

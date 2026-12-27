import { describe, expect, it } from 'vitest';
import days from '../data/event-days.json';
import type { GameState } from '../src/core/model';
import { weeklyStill, finishWeeklyStill } from '../src/ui/WeeklyStill';

function state(day:number, pass=true) {
  return {day,phase:'morning',mode:'active',firstWeek08:{free:true},
    members:['T01','T02','T03','T20'].map(id=>({id})),
    opening:{flow:'fixed4',t4:{},evals:[{day:83,seen:true,debut:true,pass}]}} as unknown as GameState;
}
describe('weekly stills',()=>{
  for(const [day,key] of [[49,'w08'],[63,'w10'],[83,'w12']] as const){
    it(key,()=>{
      const s=state(day);
      const scene=weeklyStill(s)!;
      expect(scene.lines[0]!.storyCut).toBeUndefined();
      expect(scene.lines.at(-1)!.storyCut).toBe(key);
      finishWeeklyStill(s,key);
      expect(weeklyStill(JSON.parse(JSON.stringify(s)))).toBeUndefined();
    });
  }
  it('follows the rows the tool moved',()=>{
    const rows=days.scenes as Record<'w08'|'w10',{day:number}>,was=[rows.w08.day,rows.w10.day];
    rows.w08.day=45;rows.w10.day=68;
    try{
      expect([45,68].map(d=>weeklyStill(state(d))?.key)).toEqual(['w08','w10']);
      expect([49,63].map(d=>weeklyStill(state(d))?.key)).toEqual([undefined,undefined]);
      const scripted=state(68);scripted.opening!.t4!.script=true as never;
      expect(weeklyStill(scripted)).toBeUndefined();
    }finally{[rows.w08.day,rows.w10.day]=was as [number,number]}
  });
  it('requires all four for the photo and a confirmed evaluation for the resume',()=>{
    const s=state(63);
    s.members.pop();
    expect(weeklyStill(s)).toBeUndefined();
    const e=state(83,false);
    expect(weeklyStill(e)?.key).toBe('w12');
    e.opening!.evals![0]!.seen=false;
    expect(weeklyStill(e)).toBeUndefined();
    expect(weeklyStill(state(85))).toBeUndefined();
  });
});

describe('debut calendar CG',()=>{
  const debut=111;
  function team(day:number){
    const s=state(day);
    s.company={...s.company,debutDay:debut};
    s.mode='offseason';
    return s;
  }
  for(const week of [13,17,34,54,68,88,96,104]){
    it('W'+week+' follows actual debut and survives reload',()=>{
      const day=debut+(week-13)*7+1;
      const s=team(day);
      const key='w'+week;
      expect(weeklyStill(s)?.lines.at(-1)?.storyCut).toBe(week===96?undefined:key); // 96주는 글만(DEC-361)
      finishWeeklyStill(s,key);
      s.day++;
      expect(weeklyStill(JSON.parse(JSON.stringify(s)))).toBeUndefined();
      expect(weeklyStill(team(day+6))).toBeUndefined();
    });
  }
  it('waits for the concert and any chosen encore',()=>{
    const s=team(debut+672);
    expect(weeklyStill(s)).toBeUndefined();
    s.groupLevel={turns:280,bonus:0,pending:0,closed:s.day,graduation:{day:s.day,level:1,name:'A',venue:'small'}};
    expect(weeklyStill(s)?.key).toBe('w108');
    s.encoreOpen=true;
    expect(weeklyStill(s)).toBeUndefined();
    s.encoreOpen=false;
    s.oneSong={done:false} as NonNullable<GameState['oneSong']>;
    expect(weeklyStill(s)).toBeUndefined();
    s.oneSong.done=true;
    expect(weeklyStill(s)?.key).toBe('w108');
    finishWeeklyStill(s,'w108');
    expect(weeklyStill(s)).toBeUndefined();
  });
});

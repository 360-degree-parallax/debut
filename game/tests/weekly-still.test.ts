import { describe, expect, it } from 'vitest';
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

// 월요일에 목표 두 개 고르기: 한 주에 함께 들어가는지, 저장 · 판정 · 금요일 결과가 둘 다 보는지.
import {describe,expect,it} from 'vitest';
import {act,F,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft,weeklyProgress,type StudioState} from '../src/core/studio';
import {finishIntro,goalIds,goalViews,missionEvidence,missionHint,missionName,prepareMissions} from '../src/core/mission-flow';
import {currentCards,goalPlan,goalsPlan,goTheme,orderGoals,planReaches,prepareThemes,startTheme,themeTitle} from '../src/core/week-theme';
import GOALS_TEXT from '../data/week-goals-ui.json';
import {recordWeekGoal,weekResults} from '../src/core/week-result';
import {previewWeek} from '../src/core/week-preview';
import {dayJobs} from '../src/core/week-grid';
import {reached,missions} from '../src/core/weekly-missions';
import {wallTiles} from '../src/ui/road-wall-items';
import {deserialize,serialize} from '../src/core/save';
import type {GameState} from '../src/core/model';

function monday(day=21,...ids:string[]){
  const s=newStoryGame(3);
  act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
  s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';s.calendar={comebacks:[],day0Weekday:0};s.firstWeek08={personal:[],free:true} as never;
  for(const m of s.members)m.state.stamina=90;
  ensureHand(s,R);prepareMissions(s,R);prepareThemes(s,R,F);
  if(ids.length)s.studio!.mission!.cards=ids.map(id=>({id,why:'plain' as const,title:themeTitle(id)}));
  return s;
}
const plan=(s:GameState,...ids:string[])=>{const w=draft(s,R);return goalsPlan(s,w,R,F,orderGoals(w.mission!.cards!,ids))};

describe('함께 넣기',()=>{
  it('하나만 고르면 지금까지의 추천 그대로다',()=>{
    const s=monday(7),w=draft(s,R);
    for(const c of w.mission!.cards!){const {peaks,...one}=goalsPlan(s,w,R,F,[c]);expect(one).toEqual(goalPlan(s,w,R,F,c));expect(peaks).toEqual([one.peak])}
  });
  it('2주차 네 목표는 어느 둘을 골라도 한 주에 들어가고, 고른 차례와 상관없이 같다',()=>{
    const s=monday(7),before=serialize(s),ids=s.studio!.mission!.cards!.map(c=>c.id),fail:string[]=[];
    for(const a of ids)for(const b of ids)if(a<b){
      const p=plan(s,a,b);
      if(!p.ok){fail.push(a+'+'+b);continue}
      // 제안이 와야 하는 「외부 일정」만 날이 비어 있을 수 있다
      for(const id of [a,b])if(goalPlan(s,draft(s,R),R,F,{id}).ok)expect(planReaches(id,p.next,R),id).toBe(true);
      expect(plan(s,b,a)).toEqual(p);
      expect(Math.min(...previewWeek(s,p.next,R,F).blocks.flatMap(x=>x?.after.members.map(m=>m.stamina)??[]))).toBeGreaterThanOrEqual(R.studio.lowStamina);
    }
    expect(fail).toEqual([]);expect(serialize(s)).toBe(before);
  });
  it('「합동 영상」은 언제나 대표 목표다(촬영 판정이 대표를 본다)',()=>{
    const s=monday(21,'song','group-video');
    expect(orderGoals(s.studio!.mission!.cards!,['song','group-video']).map(c=>c.id)).toEqual(['group-video','song']);
  });
  it('레슨이 겹치면 한 주 한도를 넘기지 않는다',()=>{
    const s=monday(21,'vocal','dance');s.company.balance=50_000_000;const p=plan(s,'vocal','dance');
    expect(p.ok).toBe(true);expect([0,1,2,3,4].flatMap(d=>dayJobs(p.next,d)).filter(j=>j.task==='lesson_ext').length).toBeLessThanOrEqual(R.support.lesson.perWeek);
  });
});

describe('고른 뒤',()=>{
  const begin=(s:GameState,...ids:string[])=>{expect(startTheme(s,R,F,ids,true)).toBe('');return s};
  it('둘 다 저장되고, 없는 목표 · 세 개는 받지 않는다',()=>{
    const s=begin(monday(21,'group-video','song','rest'),'song','group-video');
    expect(goalIds(s.studio!.mission)).toEqual(['group-video','song']);expect(currentCards(s.studio).map(c=>c.id)).toEqual(['group-video','song']);
    const back=deserialize(serialize(s));expect(back.studio!.mission!.also).toBe('song');
    expect(startTheme(monday(21,'group-video','song'),R,F,['song','field'],true)).not.toBe('');
    expect(startTheme(monday(21,'group-video','song','rest'),R,F,['group-video','song','rest'],true)).toBe(GOALS_TEXT.clash);
  });
  it('하나를 고른 주의 저장에는 새 칸이 생기지 않는다',()=>{
    const s=begin(monday(21,'group-video','song'),'song');expect('also' in s.studio!.mission!).toBe(false);expect(goalViews(s.studio!)[0]).toBe(s.studio);
  });
  it('2주차에는 두 목표의 이야기를 이어서 보고 나서 시작한다',()=>{
    const s=begin(monday(7),'song','field'),m=s.studio!.mission!,first=m.intro!;
    expect(goTheme(s,R)).toBe(false);finishIntro(s.studio!);expect(m.intro).toBeTruthy();expect(m.intro).not.toBe(first);expect(goTheme(s,R)).toBe(false);
    finishIntro(s.studio!);expect(m.intro).toBeUndefined();expect(goTheme(s,R)).toBe(true);
  });
  it('계획한 대로 한 주를 보내면 둘 다 달성으로 남고, 하나만 이루면 따로 적힌다',()=>{
    const s=begin(monday(21,'group-video','song'),'group-video','song');expect(goTheme(s,R)).toBe(true);
    const w=s.studio!,row=(day:number,task:string,approach:string,members:string[],note='')=>({parallel:{},minutes:0,id:day+task+members,day,title:task,approach,grade:'success',task,members,note}) as StudioState['receipts'][number];
    w.receipts=[row(21,'train_solo','vocal',['T01']),row(22,'train_solo','vocal',['T02'])];
    expect(weeklyProgress(w).reached).toBe(false);
    w.receipts.push(row(25,'practice_group','routine',['T01','T02','T03','T20']));s.day=25;
    expect(weekResults(s).map(r=>[r.id,r.state])).toEqual([['group-video','part'],['song','done']]);expect(weeklyProgress(w).reached).toBe(false);
    expect(missionName(w)).toBe('합동 영상 · 데뷔곡 준비');expect(missionHint(w)).not.toContain(' / ');expect(missionEvidence(w)).toContain(' / ');
    w.receipts[2]!.note='네 명 합동 촬영 완료';expect(weeklyProgress(w).reached).toBe(true);expect(missionHint(w)).toBe('달성 완료');
    for(const id of ['group-video','song'])expect(reached(missions.find(m=>m.id===id)!,w)).toBe(true);
    recordWeekGoal(s,R);recordWeekGoal(s,R);
    expect(s.goalLog!.map(g=>[g.week,g.id,g.state])).toEqual([[3,'group-video','done'],[3,'song','done']]);
    const keys=wallTiles(s).map(t=>(t as {key?:string}).key).filter(k=>k?.startsWith('goal:'));expect(new Set(keys).size).toBe(keys.length);
  });
});

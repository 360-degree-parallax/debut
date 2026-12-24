// DEC-238 「일정과 보고」 값 · 주말 약속(LINK 대화에서 답함).
import {describe,expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {CORE_SKILLS,type GameState} from '../src/core/model';
import {ensureHand} from '../src/core/hand';
import {draft} from '../src/core/studio';
import {saveEdit} from '../src/core/week-plan';
import {points} from '../src/core/points';
import {todayGoal} from '../src/core/today';
import {groupDots,planView} from '../src/core/plan-view';
import {scoreOf} from '../src/core/team-record';
import {answerWeekend,inviteConflict,weekendInvite} from '../src/core/weekend';
import {labelled} from '../src/ui/record/Plan';
import TALK from '../data/invite-talk.json';

function setup(day=4,seed=3){
  const s=newStoryGame(seed);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
  s.studio=undefined;s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';ensureHand(s,R);
  s.calendar??={comebacks:[],day0Weekday:0} as never;s.firstWeek08??={personal:[]} as never;
  return s;
}
const skills=(s:GameState,score:number)=>{for(const m of s.members)for(const k of CORE_SKILLS)m.skills[k]=score/R.studio.pointScale};
const C=R.opening.checkpoints;
const record=(s:GameState,step:number,day:number,pass:boolean,debut=false)=>{(s.opening!.evals??=[]).push({step,name:C[step]!.name,day,pass,avg:1,target:C[step]!.target,debut,extension:null,seen:true,...(debut?{stage:{value:8,target:18,pass:false}}:{})} as never)};

describe('일정과 보고: 포스터와 선',()=>{
  it('1주차: 통과선 = 첫 월말 기준, 평균은 HOME 목표와 같은 값, 길은 84일 · 마디 셋',()=>{
    const s=setup();skills(s,2000);
    const v=planView(s,R);
    expect(v.mode).toBe('pre');
    expect(v.line).toBe(points(C[0]!.target,R));
    expect(v.scale).toBe(v.line);
    expect(v.avg).toBe(points(todayGoal(s,R).avg!,R));
    expect(v.members.map(m=>m.score)).toEqual(s.members.map(m=>scoreOf(s,m.id,R)));
    expect([v.start,v.length]).toEqual([0,84]);
    expect(v.nodes.map(n=>n.day)).toEqual(C.map(c=>c.day));
    expect(v.nodes.every(n=>!n.done&&!n.report)).toBe(true);
    expect(v.debutLeft).toBe(C[2]!.day-4);
  });
  it('지난 평가: 통과와 미달이 남고, 보고가 없으면 누를 것이 없음',()=>{
    const s=setup(31);record(s,0,27,false);s.opening!.step=1;s.checkpoint={day:C[1]!.day,name:C[1]!.name,done:false,result:null};
    const v=planView(s,R);
    expect(v.nodes[0]).toMatchObject({done:true,pass:false,report:null});
    expect(v.nodes[1]).toMatchObject({done:false,next:true});
    expect(v.line).toBe(points(C[1]!.target,R));
  });
  it('연장: 길 끝이 늘고 지난 데뷔 평가는 마디로 남음, 인기 기준이 0이면 별 없음',()=>{
    const s=setup(90);record(s,0,27,true);record(s,1,55,true);record(s,2,83,false,true);
    s.opening!.step=2;s.opening!.extensions=1;s.checkpoint={day:111,name:'데뷔 평가(연장 1)',done:false,result:null};
    let v=planView(s,R);
    expect(v.length).toBe(112);
    expect(v.nodes.filter(n=>n.type==='debut').map(n=>[n.day,n.done])).toEqual([[83,true],[111,false]]);
    expect(v.debutLeft).toBeNull();
    s.opening!.extensions=5;s.checkpoint.day=223;s.day=200;
    v=planView(s,R);
    expect(v.length).toBe(224);
    expect(v.pop===null||v.pop.target>0).toBe(true);
  });
  it('데뷔 뒤: 통과선 없이 본업 최고 눈금, 길은 이번 달 28일',()=>{
    const s=setup(95);s.company.debutDay=84;s.checkpoint.done=true;skills(s,5600);
    const v=planView(s,R);
    expect(v.mode).toBe('post');
    expect(v.line).toBeNull();
    expect(v.scale).toBe(points(100,R));
    expect([v.start,v.length]).toEqual([84,R.idol.monthDays]);
    expect(v.monthLeft).toBe(84+R.idol.monthDays-1-95);
    expect(v.nodes.map(n=>n.type)).toEqual(['start','end']);
  });
  it('가까운 점은 묶고 개수가 남음',()=>{
    const g=groupDots([10,12,60,11,200],x=>x,20);
    expect(g.map(x=>x.items.length)).toEqual([3,1,1]);
    expect(g[0]!.x).toBeCloseTo(11);
  });
  it('겹치는 마디 이름은 덜어내고 다음 평가 이름은 남음',()=>{
    const nodes=[0,1,2,3,4].map(i=>({key:'d'+i,day:i,type:'debut',ext:i,name:'데뷔 평가',next:i===4}));
    const shown=labelled(nodes as never,n=>100+n.day*20);
    expect(shown.has('d4')).toBe(true);
    expect(shown.size).toBeLessThan(nodes.length);
    expect(labelled(nodes.slice(0,3) as never,n=>100+n.day*200).size).toBe(3);
  });
});

describe('금요일 주말 약속(LINK 대화)',()=>{
  const at=(day:number)=>{const s=setup(day);s.processed=s.processed.filter(x=>!x.startsWith('weekend-invite:'));return s};
  for(const [week,day] of [[1,4],[2,11],[6,39]] as const){
    it(week+'주차: 거절하면 끝나고, 수락하면 토요일 칸에 들어감',()=>{
      const no=at(day),p=weekendInvite(no,R)!;
      expect(p).toBeDefined();
      expect(answerWeekend(no,R,day,false)).toBe(true);
      expect(weekendInvite(no,R)).toBeUndefined();
      expect(Object.values(draft(no,R).personal??{})).not.toContain(p.name);
      const yes=at(day);
      expect(answerWeekend(yes,R,day,true)).toBe(true);
      expect(Object.values(draft(yes,R).personal??{})).toContain(p.name);
      expect(weekendInvite(yes,R)).toBeUndefined();
    });
  }
  it('이미 잡은 활동이 있으면 바꾸기로만 들어감(2주차 · 6주차)',()=>{
    for(const day of [11,39]){
      const s=at(day),w=draft(s,R);
      expect(saveEdit(s,w,{...w,personal:{...w.personal,'5-am':'음반점'}},R)).toBeFalsy();
      expect(inviteConflict(s,R)).toBe('음반점');
      expect(answerWeekend(s,R,day,true)).toBe(false);
      expect(weekendInvite(s,R)).toBeDefined();
      expect(answerWeekend(s,R,day,true,true)).toBe(true);
      expect(draft(s,R).personal?.['5-am']).not.toBe('음반점');
    }
  });
  it('약속 카드 그림은 사람마다 하나, 글에는 오르는 능력이 없음',()=>{
    expect(TALK.card).toHaveLength(4);
    expect(JSON.stringify(TALK)).not.toMatch(/보컬|댄스|랩|\+\d/);
  });
});

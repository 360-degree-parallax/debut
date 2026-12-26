// DEC-382 「일정과 보고」 값 · 주말 약속(LINK 대화에서 답함).
import {crowdPoints} from '../src/core/crowd';
import {describe,expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {CORE_SKILLS,type GameState} from '../src/core/model';
import {ensureHand} from '../src/core/hand';
import {draft} from '../src/core/studio';
import {saveEdit} from '../src/core/week-plan';
import {points} from '../src/core/points';
import {todayGoal} from '../src/core/today';
import {goalProgress,planView} from '../src/core/plan-view';
import {GOALS} from '../src/core/notebook';
import ART from '../data/goal-art.json';
import {scoreOf} from '../src/core/team-record';
import {answerWeekend,inviteConflict,weekendInvite} from '../src/core/weekend';
import {goalArt,monthGain} from '../src/ui/record/Plan';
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

const debutedAt=(day:number)=>{const s=setup(day);s.company.debutDay=84;s.checkpoint.done=true;s.group.popularity=23;s.group.fandom=13;return s};

describe('일정과 보고: 다음 목표와 지표',()=>{
  it('데뷔 전: 다음 평가가 목표, 통과선과 HOME과 같은 평균, 그다음은 다음 평가',()=>{
    const s=setup();skills(s,2000);
    const v=planView(s,R);
    expect(v.mode).toBe('pre');
    expect(v.line).toBe(points(C[0]!.target,R));
    expect(v.next).toEqual({kind:'eval',name:C[0]!.name,progress:{value:points(todayGoal(s,R).avg!,R),target:v.line}});
    expect(v.after).toBe(C[1]!.name);
    expect(v.members.map(m=>m.score)).toEqual(s.members.map(m=>scoreOf(s,m.id,R)));
    expect(v.debutLeft).toBe(C[2]!.day-4);
    expect(v.done).toEqual([]);
    expect(v.report).toBeNull();
    // 달 첫 기준이 아직 없는 첫 화면(오른 만큼 없음)
    s.opening!.baseline=undefined;
    expect(v.members.map(m=>monthGain(s,m.id))).toEqual(s.members.map(()=>null));
  });
  it('데뷔 평가가 다음이면 인기 이름이 이어지고 데뷔까지 남은 날은 없음',()=>{
    const s=setup(60);s.opening!.step=2;s.checkpoint={day:C[2]!.day,name:C[2]!.name,done:false,result:null};
    const v=planView(s,R);
    expect(v.linked).toBe('popularity');
    expect(v.debutLeft).toBeNull();
  });
  it('데뷔 뒤: 아직 못 이룬 첫 목표. 첫 사건 해결은 그다음에만, 되고 안 되는 목표는 막대 없음',()=>{
    const s=debutedAt(95);
    const v=planView(s,R);
    expect(v.mode).toBe('post');
    expect(v.line).toBeNull();
    expect(v.next).toEqual({kind:'goal',id:'music_show',name:'첫 음방 출연',progress:null});
    expect(v.after).toBe('첫 사건 해결');
    expect(v.done.map(g=>g.id)).toEqual(['debut']);
    expect(v.monthLeft).toBe(84+R.idol.monthDays-1-95);
  });
  it('셀 수 있는 목표는 지금 값과 문턱(rules)을 냄',()=>{
    const s=debutedAt(120);
    s.goals={debut:84,first_incident:90,music_show:91};
    const v=planView(s,R);
    expect(v.next).toEqual({kind:'goal',id:'fans_1',name:'팬덤이 생김',progress:{value:crowdPoints(s.group.fandom,'fandom',R),target:crowdPoints(R.company.goalNeeds.fans_1!.fandom!,'fandom',R)}});
    expect(v.linked).toBe('fandom');
    expect(v.after).toBe('회사 첫 월 흑자');
    expect(v.done.find(g=>g.id==='music_show')!.day).toBe(91);
    expect(goalProgress(s,R,'first_plus')).toBeNull();
    expect(goalProgress(s,R,'plus_3')).toEqual({value:0,target:3});
    expect(goalProgress(s,R,'no_breakdown')).toEqual({value:36,target:R.company.goalNeeds.no_breakdown!.days});
    expect(goalProgress(s,R,'tier_2')).toBeNull();
  });
  it('모두 이루면 done, 옛 목표 id는 무시',()=>{
    const s=debutedAt(200);
    s.goals=Object.fromEntries([...GOALS.map(g=>[g.id,100]),['trainees',0]]);
    const v=planView(s,R);
    expect(v.next).toEqual({kind:'done'});
    expect(v.after).toBeNull();
    expect(v.done).toHaveLength(GOALS.length);
  });
  it('지난 대표 보고를 고르고, 화면 값을 읽어도 상태는 그대로',()=>{
    const s=debutedAt(120);
    s.reports=[{month:4,day:111,recap:{popularity:17,fandom:9},ceo:{reply:'좋아요'}} as never];
    const before=JSON.stringify(s);
    const v=planView(s,R);
    expect(v.report!.month).toBe(4);
    s.members.forEach(m=>monthGain(s,m.id));
    expect(JSON.stringify(s)).toBe(before);
  });
  it('이번 달 오른 점수는 멤버 화면의 월 성장 기준과 같은 단위',()=>{
    const s=debutedAt(120);skills(s,6000);
    s.growthMarks=[{day:111,members:Object.fromEntries(s.members.map(m=>[m.id,Object.fromEntries(CORE_SKILLS.map(k=>[k,m.skills[k]-500/R.studio.pointScale]))]))} as never];
    expect(monthGain(s,s.members[0]!.id)).toBe(500);
  });
  it('모든 목표 그림은 실제로 있는 파일',async()=>{
    const fs='node:fs'; // tsconfig에 node 형식이 없어 이름을 변수로
    const {existsSync}=await import(/* @vite-ignore */ fs) as {existsSync:(p:string)=>boolean};
    for(const k of [...GOALS.map(g=>g.id),'eval','done']){
      expect(Object.keys(ART)).toContain(k);
      expect(existsSync('public/'+goalArt(k).src)).toBe(true);
    }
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

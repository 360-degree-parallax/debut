// DEC-338 월요일에 고르는 「집중해서 키울 멤버」와 목표를 이루는 날.
import {describe,expect,it} from 'vitest';
import {act,F,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft,type StudioState} from '../src/core/studio';
import {bundle,dayJobs} from '../src/core/week-grid';
import {chooseMission,finishIntro,prepareMissions} from '../src/core/mission-flow';
import {goalPlan,goTheme,planPeak,planReaches,prepareThemes,startTheme,themeTitle} from '../src/core/week-theme';
import {rememberRec,swapOptions,swapToday} from '../src/core/today-swap';
import {soloHalf,withLead} from '../src/core/week-lead';
import {assignBlock} from '../src/core/week-blocks';
import {previewWeek} from '../src/core/week-preview';
import {shootDay} from '../src/core/day-flow';
import {serialize,deserialize} from '../src/core/save';
import type {GameState} from '../src/core/model';

function monday(day=21,seed=3,stamina=90){
  const s=newStoryGame(seed);
  act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
  s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';s.calendar={comebacks:[],day0Weekday:0};s.firstWeek08={personal:[],free:true} as never;
  for(const m of s.members)m.state.stamina=stamina;
  ensureHand(s,R);prepareMissions(s,R);prepareThemes(s,R,F);
  return s;
}
const only=(s:GameState,...ids:string[])=>{s.studio!.mission!.cards=ids.map(id=>({id,why:'plain' as const,title:themeTitle(id)}));return s};
/** 이번 주 개인 연습 반나절의 몫 */
const shares=(s:GameState,w:StudioState)=>[0,1,2,3,4].flatMap(d=>dayJobs(w,d)).filter(j=>soloHalf(s,j)).map(j=>Object.fromEntries(bundle(j).filter(x=>x.task==='train_solo').map(x=>[x.members[0],x.share])));
const plan=(s:GameState,...ids:string[])=>{let w=draft(s,R);ids.forEach((id,d)=>{const r=assignBlock(s,w,R,d,id);expect(r.error,id).toBe('');w=r.next});return w};

describe('집중해서 키울 멤버',()=>{
  it('그 주의 개인 연습 반나절마다 그 사람은 집중, 나머지는 조금씩. 고르지 않으면 모두 같다',()=>{
    const s=monday(),who=s.members[2]!.id,w=plan(s,'practice','practice','letter','joint','practice'),rows=shares(s,withLead(s,w,who));
    expect(rows.length).toBeGreaterThan(3);
    for(const r of rows)for(const m of s.members)expect(r[m.id]).toBe(m.id===who?'lead':'rest');
    for(const r of shares(s,withLead(s,withLead(s,w,who),undefined)))for(const m of s.members)expect(r[m.id]).toBeUndefined();
    expect(withLead(s,w,'없는 사람').lead).toBeUndefined();
  });
  it('고른 사람은 고르게보다 더, 나머지는 덜 오른다. 단체 · 둘이 연습 칸은 그대로다',()=>{
    const s=monday(),who=s.members[1]!.id,w=plan(s,'practice','practice','letter','joint','duo');
    const sum=(x:StudioState)=>previewWeek(s,x,R,F).after.members.map(m=>m.skills.vocal+m.skills.dance+m.skills.rap);
    const even=sum(withLead(s,w)),lead=sum(withLead(s,w,who));
    s.members.forEach((m,i)=>m.id===who?expect(lead[i]!).toBeGreaterThan(even[i]!):expect(lead[i]!).toBeLessThanOrEqual(even[i]!));
    const team=(x:StudioState)=>JSON.stringify([3,4].map(d=>dayJobs(x,d)));
    expect(team(withLead(s,w,who))).toBe(team(withLead(s,w)));
  });
  it('목표와 함께 정하면 확정 · 저장 뒤에도, 아침에 활동을 바꿔도 이어진다',()=>{
    let s=only(monday(),'vocal','camera');const who=s.members[3]!.id;
    expect(startTheme(s,R,F,'vocal',true,who)).toBe('');
    if(s.studio!.mission!.intro)finishIntro(s.studio!);
    expect(goTheme(s,R)).toBe(true);rememberRec(s,R);
    s=deserialize(serialize(s)) as GameState;
    expect(s.studio!.lead).toBe(who);
    expect(shares(s,s.studio!).every(r=>r[who]==='lead')).toBe(true);
    for(const half of ['am','pm'] as const)for(const o of swapOptions(s,R,half).filter(o=>!o.on)){
      const x=structuredClone(s);
      expect(swapToday(x,R,o.id,undefined,undefined,o.whole?{}:{half}),o.id).toBe('');
      expect(x.studio!.lead).toBe(who);
      expect(shares(x,x.studio!).every(r=>r[who]==='lead'),o.id).toBe(true);
    }
  });
});

describe('목표를 이루는 날',()=>{
  it('합동 영상은 수요일이나 금요일 오후 라이브 연습에 찍고, 그날이 표시된다',()=>{
    for(const day of [7,21,49]){
      const s=only(monday(day),'group-video'),p=goalPlan(s,draft(s,R),R,F,{id:'group-video'});
      expect(p.ok,String(day)).toBe(true);
      expect([2,4]).toContain(p.peak);
      expect(planPeak('group-video',p.next,R)).toBe(p.peak);
    }
  });
  it('촬영은 한 주에 하루. 수요일에 찍으면 금요일에는 찍지 않는다',()=>{
    const s=only(monday(),'group-video');expect(chooseMission(s,'group-video',R)).toBe(true); // PR #411 시작 값에서는 이 시드의 후보에 합동 영상이 없어 후보를 넣어 줌
    const on=(w:StudioState,d:number)=>shootDay(s,w,21+d,R);
    const both=plan(s,'practice','practice','live','practice','live'),fri=plan(s,'practice','practice','practice','practice','live');
    expect([!!on(both,2),!!on(both,4)]).toEqual([true,false]);
    expect([!!on(fri,2),!!on(fri,4)]).toEqual([false,true]);
  });
  it('이룰 수 없는 편성은 -1',()=>{
    const s=monday(),w=plan(s,'practice','practice','practice','practice','practice');
    expect(planPeak('group-video',w,R)).toBe(-1);expect(planReaches('group-video',w,R)).toBe(false);
  });
  it('체력이 낮은 주에도 고른 목표는 이룰 수 있는 편성으로 채워진다',()=>{
    for(const stamina of [90,60,35])for(const id of ['group-video','song','rest','joint','camera','vocal']){
      const s=only(monday(21,3,stamina),id),p=goalPlan(s,draft(s,R),R,F,{id});
      expect(p.ok,id+stamina).toBe(true);
    }
  });
});

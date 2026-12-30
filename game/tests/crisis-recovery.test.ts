// 위기 → 아침 근거 → 면담 · 휴식 → 후속 반응. 불참 재발(#436)과 실패 뒤 회복(#511)이 한 판에서 이어지는지.
import {describe,expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {exitNight} from '../src/core/exit';
import {completeOrder} from '../src/core/day';
import {absenceCase,absenceSafe,absenceTask,previous,remember} from '../src/core/absence';
import {currentSigns,newSigns} from '../src/core/exit-watch';
import {checkIncidents,chooseIncident,forceIncident} from '../src/core/incidents';
import {FIXED_TEAM} from '../src/core/opening';
import {openRift} from '../src/core/team-care';
import {adjustment,recoveryStep} from '../src/core/recovery';
import {recordTask} from '../src/core/followup';
import {resolveOrder,stageChance} from '../src/core/activity';
import {taskChance} from '../src/core/tasks';
import {deserialize,serialize} from '../src/core/save';
import {Rng} from '../src/core/rng';
import type {GameState,Grade} from '../src/core/model';
import care from '../data/team-care.json';
import rules from '../config/recovery.json';

function game(day=64){
  const s=newStoryGame(7);
  act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'OVERTIME');act.t4.done(s,false);
  s.day=day;s.minute=R.dayStartMinute;s.phase='morning';s.mode='active';s.firstWeek08={personal:[],free:true};
  s.incidents=[];s.cooldown={};s.company.balance=9_000_000;
  for(const m of s.members){m.state.motivation=70;m.state.mental=70;m.state.stamina=80;}
  return s;
}
const who=(s:GameState,id:string)=>s.members.find(m=>m.id===id)!;
const again=(s:GameState)=>deserialize(serialize(s));
/** 의욕이 바닥인 멤버의 불참 메일을 실제 추첨 경로로 받는다 */
function mail(s:GameState,id:string,tries=60){
  who(s,id).state.motivation=20;
  for(let i=0;i<tries;i++){
    const t=structuredClone(s);checkIncidents(t,new Rng(i+1),3,R);
    const x=t.incidents.find(v=>v.id==='skip_practice'&&v.day===t.day&&v.members[0]===id);
    if(x)return {t,x,text:t.inbox.find(v=>v.incident===x.uid)!.text};
  }
  return null;
}
const answer=(s:GameState,uid:string,opt:string)=>chooseIncident(s,uid,opt,new Rng(5),R);
const work=(s:GameState,task:string,members:string[],approach='listen')=>completeOrder(s,{uid:task+s.day+members.join(''),task,approach,members,minutes:60} as never,R);

describe('연습 불참',()=>{
  it('승재가 빠지고 7일 안에 태건이 빠져도 두 사람 모두 메일이 온다',()=>{
    const s=game(),a=mail(s,'T01')!;answer(a.t,a.x.uid,'ask');
    who(a.t,'T01').state.motivation=70;a.t.day+=5;
    const b=mail(a.t,'T02');
    expect(b?.x.members).toEqual(['T02']);
    expect(b!.text).not.toContain(care.absence.previous.ask); // 다른 사람의 지난 면담을 끌어오지 않는다
  });
  for(const [gap,seen] of [[21,true],[22,false]] as const)it(`같은 사람이 ${gap}일 뒤 다시 빠지면 지난 대응을 ${seen?'말한다':'말하지 않는다'}`,()=>{
    const s=game(),a=mail(s,'T02')!;answer(a.t,a.x.uid,'penalty');
    const t=again(a.t);t.day+=gap;
    const b=mail(t,'T02')!;
    expect(b.text.includes(care.absence.previous.penalty)).toBe(seen);
    answer(b.t,b.x.uid,'ask');
    expect(!!absenceCase(b.t,'T02')).toBe(seen);
    if(seen)expect(b.t.teamOps!.text.caseIdT02).toBe(b.x.uid);
  });
  for(const [task,approach] of [['care_talk','listen'],['rest_one','one']] as const)it(`되풀이된 뒤 ${task}를 끝내면 28일 동안 쉬고, 그다음 날부터 다시 온다`,()=>{
    let s=game();remember(s,'T02','penalty','u1');s.day+=7;remember(s,'T02','ask','u2');
    s=again(s);const before=s.day;
    const res=work(s,task,['T02'],approach);
    expect(res.note).toContain('트레이너');
    expect(absenceTask(s,task,['T02'])).toEqual([]); // 두 번 풀리지 않는다
    s=again(s);s.day=before+27;expect(absenceSafe(s,'T02')).toBe(true);expect(mail(s,'T02',40)).toBeNull();
    s.day=before+28;expect(absenceSafe(s,'T02')).toBe(false);expect(mail(s,'T02')).not.toBeNull();
    expect(previous(s,'T02')).toBe('');
  });
  it('처음 빠진 것만으로는 28일이 생기지 않고, 기록이 없는 옛 저장은 아무 말도 덧붙이지 않는다',()=>{
    const s=game();delete s.teamOps;expect(previous(s,'T01')).toBe('');
    remember(s,'T01','ask','u1');work(s,'care_talk',['T01']);
    expect(absenceSafe(s,'T01')).toBe(false);
  });
  it('밤 신호와 같은 불참을 같은 날 두 번 알리지 않는다. 신호 자체는 남는다',()=>{
    const s=game();who(s,'T02').state.motivation=20;s.rel.mgr.T02!.rapport=20;
    while((s.life?.signals.T02??0)<1){exitNight(s,R);s.day++;}
    while((s.life?.signals.T02??0)<2){s.cooldown={};for(const i of s.incidents)i.status='done';s.incidents.push({uid:'a'+s.day,id:'skip_practice',status:'open',members:['T02'],day:s.day} as never);s.life!.brief=[];exitNight(s,R);s.day++;}
    expect(s.life!.brief.join()).not.toMatch(/빠/);
    expect(currentSigns(s)[0]!.signs.map(x=>x.kind)).toContain('practice');
    s.incidents=[];expect(mail(s,'T02',40)).toBeNull();
    s.day++;expect(mail(s,'T02')).not.toBeNull();
  });
});

describe('실패의 부담과 회복',()=>{
  const play=(s:GameState,task:string,approach:string,members:string[],grade:Grade,extra={})=>{
    const r=resolveOrder(s,{uid:task+grade+s.day+members.join(''),task,approach,members,...extra} as never,0,new Rng(1),R,grade);
    return {r,lines:recoveryStep(s,r),f:recordTask(s,r,R)};
  };
  it('무대가 어긋나면 가장 지친 멤버가 기억하고, 쉰 뒤 준비되고, 다음 성공에서 풀린다',()=>{
    let s=game();who(s,'T03').state.mental=5;const base=stageChance(s,R);
    const {r,f}=play(s,'act_live','quick',[],'fail');
    expect([f?.target,who(s,'T03').recovery?.stage?.source,who(s,'T03').recovery?.stage?.style]).toEqual(['T03',r.event.id,'quiet']);
    expect(stageChance(s,R)).toBeLessThanOrEqual(base);
    s=again(s);play(s,'rest_dorm','dorm',[],'success');
    expect(who(s,'T03').recovery!.stage!.ready).toBe(true);expect(adjustment(s,'act_live',[]).personal).toBe(rules.ready/4);
    play(s,'act_live','quick',[],'success');expect(who(s,'T03').recovery!.stage).toBeUndefined();
  });
  it('둘 사이 마찰은 다른 사람과 연습해서는 풀리지 않는다',()=>{
    const s=game();play(s,'train_joint','free',['T01','T02'],'fail');
    play(s,'train_joint','free',['T01','T03'],'success');expect(who(s,'T01').recovery!.conflict!.partner).toBe('T02');
    expect(adjustment(s,'train_joint',['T01','T03'])).toEqual({team:0,personal:0});
    play(s,'train_joint','free',['T01','T02'],'success');expect(who(s,'T01').recovery!.conflict).toBeUndefined();
  });
  it('연습 실패는 화면 성공 가능성에 그대로 보이고 기간이 지나면 사라진다',()=>{
    const s=game(),o={task:'train_solo',approach:'vocal',members:['T01']},base=taskChance(s,o,R);
    play(s,'train_solo','vocal',['T01'],'fail');expect(taskChance(s,o,R)).toBe(Math.max(R.judge.min,base-rules.pressure));
    s.day+=rules.days+1;expect(taskChance(s,o,R)).toBe(base);
  });
});

it('넷이 오래 바닥이어도 아무도 떠나지 않고, 돈이 빠지지 않고, 신호와 풀지 못한 일이 남는다',()=>{
  let s=game(130);s.company.debutDay=84;s.opening!.stage='done';
  const money=s.company.balance;let signs=0;
  for(let d=0;d<120;d++){
    for(const m of s.members){m.state.motivation=5;m.state.mental=5;s.rel.mgr[m.id]!.rapport=5;}
    exitNight(s,R);s.day++;signs+=newSigns(s).length?1:0;
    if(s.life!.exit){act.life.talk(s,'endure');if(s.life!.exit?.step==='money')act.life.money(s,'let');act.life.closeExit(s);}
    if(d%30===7)s=again(s);
  }
  expect(s.members.map(m=>m.id)).toEqual(FIXED_TEAM);
  expect([s.life!.left,s.life!.refill,s.company.balance]).toEqual([[],false,money]);
  expect(signs).toBeGreaterThan(0);expect(s.members.some(m=>openRift(s,m.id))).toBe(true);
});
it('상담 도중 저장한 옛 판(38)도 떠나는 결말 없이 이어진다',()=>{
  const s=game(130);s.company.debutDay=84;s.opening!.stage='done';
  for(const m of s.members){m.state.motivation=5;m.state.mental=5;s.rel.mgr[m.id]!.rapport=5;}
  while(!s.life?.exit){exitNight(s,R);s.day++;}
  const old=JSON.parse(serialize(s));old.version=38;const back=deserialize(JSON.stringify(old));
  act.life.talk(back,'endure');if(back.life!.exit!.step==='money')act.life.money(back,'let');
  expect(back.life!.exit!.result).not.toBe('leave');expect(back.members).toHaveLength(4);
});

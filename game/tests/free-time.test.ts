import {expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft,launch} from '../src/core/studio';
import {saveEdit,confirmWeek} from '../src/core/week-plan';
import {serialize,deserialize} from '../src/core/save';
import {board} from '../src/core/week-ac';
import {individualWeek} from '../src/core/individual-week';
import {autoMember,freeChoices,FREE} from '../src/core/free-time';
import {advance,startRun} from '../src/core/day';
import {previewWeek} from '../src/core/week-preview';
import {TEST_FIXTURE as F} from '../src/core/config';
function setup(seed=3){
  const s=newStoryGame(seed);
  act.nameCompany(s,'일신기획');
  act.prologue(s,'한결','f','nerve');
  act.t4.done(s,true);
  act.t4.nameGroup(s,'테스트');
  act.t4.done(s,false);
  s.day=7;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';ensureHand(s,R);
  s.calendar??={comebacks:[],day0Weekday:0} as never;
  s.firstWeek08??={personal:[]} as never;
  return s;
}

it('한 칸에 매니저 학습과 서로 다른 개인 활동을 편성하고 빈칸만 채운다',()=>{
 const s=setup(),w=draft(s,R),[a,b]=s.members;
 const p=individualWeek(s,w,R,{0:{manager:'press',members:{[a!.id]:'vocal',[b!.id]:'rest'}}});
 expect(p.error).toBe('');
 expect(board(s,p.next,R).every(x=>x.fixed||x.job)).toBe(true);
 expect(w.jobs[0]?.task).not.toBe(FREE);
 const snap=serialize(s);
 previewWeek(s,p.next,R,F);
 expect(serialize(s)).toBe(snap);
 expect(saveEdit(s,w,p.next,R)).toBe('');
 const state=deserialize(serialize(s));
 const plan=draft(state,R);
 expect(plan.jobs[0]?.individual?.manager).toBe('press');
 expect(launch(state,plan,R)).toBe(true);
 startRun(state);
 const result=advance(state,480,R).find(r=>r.def.id===FREE)!;
 expect(result.note).toContain(a!.name+' · 보컬');
 expect(result.note).toContain(b!.name+' · 휴식');
 expect(result.event.deltas).toContainEqual(expect.objectContaining({kind:'xp',skill:'press'}));
 expect(result.event.deltas).toContainEqual(expect.objectContaining({kind:'state',member:b!.id,stat:'stamina',by:12}));
});

it('자율 결정은 실행 시점의 체력과 최근 기억을 우선한다',()=>{
 const s=setup(),m=s.members[0]!;
 Object.assign(m.state,{stamina:80,mental:80});
 Object.assign(m.temper,{grit:95,talk:10,swing:30});
 expect(autoMember(m,s.day).action).toBe('dance');
 m.broadcast={phase:'quiet',source:'x',until:s.day};
 expect(autoMember(m,s.day).action).toBe('rest');
 expect(freeChoices(s,{members:{}}).manager).toBe('press');
 expect(autoMember(m,s.day+1).action).toBe('dance');
 m.recovery={stage:{source:'y',day:s.day,until:s.day+2,style:'talk',ready:false}};
 expect(autoMember(m,s.day+1).action).toBe('comm');
 m.state.stamina=0;
 expect(freeChoices(s,{members:{[m.id]:'dance'}}).members[0]?.action).toBe('rest');
});

it('고정 칸 거절 · 주간 확정과 다음 날 별도 편성 보존',()=>{
 const s=setup(),w=draft(s,R);
 w.pinned=['0-am'];
 expect(individualWeek(s,w,R,{0:{members:{}}}).error).toContain('고정');
 const original=draft(s,R);
 const p=individualWeek(s,original,R,{1:{manager:'route',members:{}}});
 expect(p.error).toBe('');
 expect(saveEdit(s,original,p.next,R)).toBe('');
 expect(confirmWeek(s,s.studio!,R)).toBe(true);
 s.day++;
 expect(draft(s,R).jobs[0]?.individual?.manager).toBe('route');
});

it('면담을 희망하는 멤버가 있으면 빈 시간에 함께 면담하고 다른 멤버의 지정은 유지한다',()=>{
 const s=setup(),w=draft(s,R),[a,b]=s.members;
 a!.broadcast={phase:'talk',source:'a',until:12};
 a!.state.stamina=80;
 const result=individualWeek(s,w,R,{0:{members:{[b!.id]:'dance'}}});
 expect(result.error).toBe('');
 expect(launch(s,result.next,R)).toBe(true);
 startRun(s);
 const [r]=advance(s,120,R);
 expect(r?.meeting).toBe(a!.id);
 expect(r?.event.deltas.some(d=>d.kind==='xp')).toBe(false);
 expect(r?.note).toContain(b!.name+' · 댄스');
 expect(a!.broadcast.phase).toBe('ready');
});

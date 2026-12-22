// 장면 · 결과를 잃지 않기: 효과는 한 번만, 확인 전 창 · 장면은 저장에 남는다. 「하루를 마칠까요?」 목록 · 역할 회의에서 막는 것.
import {describe,expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {deserialize,serialize} from '../src/core/save';
import {activities,doActivity,pendingWeekendScene,selectActivity,weekendInfo,finishWeekendStory} from '../src/core/weekend';
import {closeFee,closeResult,closeScene,holdFees,holdResult} from '../src/core/pending';
import {endDayItems} from '../src/core/end-day';
import {roleMissing} from '../src/core/team';
import {ensureFeed} from '../src/core/feed';
import type {GameState} from '../src/core/model';
import data from '../data/feed.json';
import app from '../src/ui/App.tsx?raw';

function weekend():GameState{
  const s=newStoryGame(3);
  act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'OVERTIME');act.t4.done(s,false);
  s.day=12;s.minute=R.dayStartMinute;s.phase='morning';s.mode='active';s.queue=[];s.running=null;
  s.calendar={comebacks:[],day0Weekday:0};s.firstWeek08={personal:[]};
  return s;
}

describe('주말 장면', () => {
  it('저장하고 불러와도 다시 나오고, 효과는 한 번만 반영된다', () => {
    const s=weekend();
    const a=activities(s).find(x=>x.tab===0)!;
    selectActivity(s,s.day,'am',a.id);
    expect(doActivity(s,R,s.day,'am',a.id)).toBe(true);
    const xp=JSON.stringify(s.manager),log=s.log.length;
    const t=deserialize(serialize(s));
    expect(pendingWeekendScene(t)).toEqual(pendingWeekendScene(s));
    expect(pendingWeekendScene(t)?.a.id).toBe(a.id);
    expect(doActivity(t,R,t.day,'am',a.id)).toBe(false); // 같은 시간대는 다시 반영되지 않음
    expect(JSON.stringify(t.manager)).toBe(xp);
    expect(t.log.length).toBe(log);
    closeScene(t);
    expect(pendingWeekendScene(deserialize(serialize(t)))).toBeUndefined();
    expect(weekendInfo(t).pm).toBeTruthy();
  });
});

describe('결과 창', () => {
  it('확인할 때까지 저장에 남는다', () => {
    const s=weekend();
    holdResult(s,'e1',true);holdFees(s,['f1','f2']);holdFees(s,['f2']);
    const t=deserialize(serialize(s));
    expect(t.pendingResult).toEqual({id:'e1',urgent:true});
    expect(t.pendingFees).toEqual(['f1','f2']);
    closeResult(t);closeFee(t,'f1');
    expect(t.pendingResult).toBeUndefined();
    expect(t.pendingFees).toEqual(['f2']);
    closeFee(t,'f2');
    expect(t.pendingFees).toBeUndefined();
  });
});

describe('하루를 마칠까요?', () => {
  it('남은 것이 없으면 비고, 있으면 답장 · 검수 · 카드 · 사건을 한 줄씩', () => {
    const s=weekend();
    s.phase='night';s.chat=null;s.incidents=[];s.hand=null;ensureFeed(s,R).tasks=[];
    expect(endDayItems(s,true)).toEqual([]);
    ensureFeed(s,R).tasks=[{uid:'draft:d12:T03',member:'T03',item:data.drafts.findIndex(d=>d.topic==='word:2'),day:12,kind:'draft',status:'open',chosen:null}];
    s.chat={threads:[{id:'x',room:'T01',status:'wait',at:0,lines:[],read:false}]} as never;
    const items=endDayItems(s,true);
    expect(items.map(i=>[i.kind,i.action,!!i.must])).toEqual([['link','답장',false],['review','검수',true]]);
    expect(items[1]!.note).toBe('검수해야 하루를 마칠 수 있어요');
    expect(endDayItems(s,false)[1]!.note).toBe('그대로 두면 원문으로 공개돼요');
    expect(endDayItems(s,false)[1]!.must).toBe(false);
  });
});

describe('역할 회의', () => {
  it('확정을 막는 것만 알려 주고 정할수록 줄어든다', () => {
    const axes=[{key:'vocal',label:'보컬'},{key:'rap',label:'랩'}];
    const d={leader:null as string|null,center:null as string|null,parts:{vocal:{a:'서브'},rap:{a:'리드'}} as Record<string,Record<string,string>>};
    expect(roleMissing(d,axes)).toEqual(['리더','센터','보컬 메인','랩 메인']);
    d.leader='a';d.parts.vocal!.a='메인';
    expect(roleMissing(d,axes)).toEqual(['센터','랩 메인']);
    d.center='a';d.parts.rap!.a='메인';
    expect(roleMissing(d,axes)).toEqual([]);
  });
});

describe('첫 주말(DAY 6 · 7) 장면', () => {
  it('그날 안에만 닫을 수 있어서, 화면은 첫 주말 화면보다 먼저 보여 준다', () => {
    const s=weekend();s.day=5;
    const a=activities(s).find(x=>x.tab===0)!;
    selectActivity(s,s.day,'am',a.id);
    expect(doActivity(s,R,s.day,'am',a.id)).toBe(true);
    expect(pendingWeekendScene(s)?.a.id).toBe(a.id);
    const late=deserialize(serialize(s));late.day=7;
    expect(finishWeekendStory(late,a.id,late.day)).toBe(false); // 날이 넘어가면 「주말 일정으로」가 안 먹음
    expect(finishWeekendStory(s,a.id,s.day)).toBe(true);
    expect(s.pendingScene).toBeUndefined();
    expect(app.indexOf('if (s.pendingScene)')).toBeLessThan(app.indexOf('if(firstWeekend(s)){'));
  });
});

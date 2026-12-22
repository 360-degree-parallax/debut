import {describe,expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {pairKey} from '../src/core/model';
import {resolveTask} from '../src/core/tasks';
import {burstToday,duoDone,duoJob,duoOrder,duoSplits,recommendDuo,syncOf,videoJob} from '../src/core/duo-practice';
import {actFor,assignBlock,blocksFilled,blockView,blockOptions,practiceFocus,WEEKDAYS} from '../src/core/week-blocks';
import {draft,issue,launch} from '../src/core/studio';
import {advance} from '../src/core/day';
import {firstDuoOpen,firstDuoPlaced,putFirstDuo} from '../src/core/first-duo';
import {ensureHand} from '../src/core/hand';
import {bundle} from '../src/core/week-grid';
import {previewWeek} from '../src/core/week-preview';
import {TEST_FIXTURE} from '../src/core/config';

function game(day=14){
  const s=newStoryGame(7);
  act.nameCompany(s,'회사');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'팀');act.t4.done(s,false);
  s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';
  s.calendar={comebacks:[],day0Weekday:0};s.firstWeek08={personal:[]} as never;
  ensureHand(s,R);
  return s;
}
const orders=(s:ReturnType<typeof game>)=>bundle(duoJob(s,{split:0,focus:['vocal','dance']})!)
  .map((j,i)=>({uid:'t'+i,task:j.task,approach:j.approach,members:j.members,duoSync:duoOrder(s,j)}));
const gain=(s:ReturnType<typeof game>,o:ReturnType<typeof orders>[number])=>resolveTask(s,o,s.minute,null as never,R,'success')
  .event.deltas.reduce((n,d)=>n+(d.kind==='skill'?d.by:0),0);

describe('둘이 연습(DEC-210)',()=>{
  it('네 명을 두 짝으로 나누는 방법은 3가지',()=>{
    const s=game();
    expect(new Set(duoSplits(s).map(x=>JSON.stringify(x))).size).toBe(3);
  });
  it('종목이 더 낮은 사람만 끌어 주기, 가득 차는 날은 1.5배, 체력은 중간',()=>{
    const s=game(),list=orders(s);
    const low=list.filter(o=>o.duoSync!.low);
    expect(low.length).toBe(2);
    const o=low[0]!,solo={...o,duoSync:undefined};
    expect(gain(s,o)/gain(s,solo)).toBeCloseTo(R.duoPractice.growMult*(1+R.duoPractice.lowBonus));
    s.duoSync={[pairKey(o.members[0]!,o.duoSync!.with)]:{n:R.duoPractice.max-1,day:s.day-1}};
    expect(gain(s,o)/gain(s,solo)).toBeCloseTo(R.duoPractice.growMult*(1+R.duoPractice.lowBonus)*R.duoPractice.burstMult);
    const st=(x:typeof o|typeof solo)=>resolveTask(s,x,s.minute,null as never,R,'success').event.deltas.find(d=>d.kind==='state'&&d.stat==='stamina')!;
    expect((st(o) as {by:number}).by).toBeCloseTo((st(solo) as {by:number}).by); // 지금 값으로는 개인 −16 · 합동 −16
  });
  it('호흡은 하루에 한 번, 5번째에 가득 차고 다음은 1부터. 영상은 짝마다 한 번',()=>{
    const s=game(),o=orders(s)[0]!,[a,b]=[o.members[0]!,o.duoSync!.with];
    for(let i=0;i<5;i++){
      s.day=14+i;
      expect(burstToday(s,R,a,b)).toBe(i===4);
      duoDone(s,R,o);duoDone(s,R,o);
      expect(syncOf(s,R,a,b)).toBe(i+1);
    }
    s.day++;expect(syncOf(s,R,a,b)).toBe(0);
    const video=bundle(videoJob(s)!).filter(j=>j.duoSync);
    expect(video.map(j=>j.members[0]).sort()).toEqual([a,b].sort());
    for(const j of video)duoDone(s,R,{uid:'v',task:j.task,approach:j.approach,members:j.members,duoSync:j.duoSync});
    expect(videoJob(s)).toBeNull();
  });
  it('요일 블록에 넣고, 아픈 멤버가 있으면 이유와 함께 잠긴다. 예상은 저장 상태를 안 바꾼다',()=>{
    const s=game(),w=draft(s,R),before=JSON.stringify(s);
    const r=assignBlock(s,w,R,0,'duo',WEEKDAYS);
    expect(r.error).toBe('');
    const day=r.next.calendar[0]??r.next.jobs[0];
    expect(actFor(s,R,day)).toBe('duo');
    previewWeek(s,r.next,R,TEST_FIXTURE);
    expect(JSON.stringify(s)).toBe(before);
    expect(recommendDuo(s,R)).not.toBeNull();
    s.members[0]!.state.stamina=1;
    expect(blockOptions(s,w,R,0,WEEKDAYS).find(x=>x.act.id==='duo')!.error).toContain(s.members[0]!.name);
  });
});

describe('DEC-210 추천',()=>{
  it('추천으로 채우기는 빈 날만 채우고 저장 상태를 바꾸지 않으며, 종목은 평가에 드는 셋에서 고른다',async()=>{
    const {recommendWeek,recommendDay}=await import('../src/core/week-recommend');
    const s=game(),w=draft(s,R),before=JSON.stringify(s);
    const mine=assignBlock(s,w,R,1,'dorm');
    const out=recommendWeek(s,mine.next,R,TEST_FIXTURE);
    expect(out.error).toBe('');
    expect(blocksFilled(s,out.next,R)).toBe(true);
    expect(blockView(s,out.next,R,1).act).toBe('dorm');
    const day=recommendDay(s,w,R,TEST_FIXTURE,0).pick!;
    expect(Object.values(day.focus).every(f=>f!=='charm')).toBe(true);
    expect(JSON.stringify(s)).toBe(before);
  });
});

describe('첫 주 수요일 둘이 연습(DEC-214)',()=>{
  const wed=()=>{const s=game(R.duoPractice.firstWeekDay);s.firstWeek08={personal:[],day3:'plan'} as never;return s};
  it('그 하루만 열리고, 오전은 두고 오후에 넣으며, 하루를 돌리면 호흡이 1칸',()=>{
    const s=wed();
    expect(firstDuoOpen(s,R)).toBe(true);
    expect(firstDuoOpen({...s,day:1},R)).toBe(false);
    expect(firstDuoOpen({...s,day:3},R)).toBe(false);
    const r=putFirstDuo(s,R);
    expect(r.error).toBe('');
    expect(r.next.jobs.map(j=>j.half)).toEqual(['am','pm']);
    s.studio=r.next;
    expect(firstDuoPlaced(s)).toBe(true);
    expect(launch(s,draft(s,R),R)).toBe(true);
    act.start(s);
    for(let i=0;i<40&&s.phase==='running';i++)advance(s,60,R);
    expect(Object.values(s.duoSync??{}).map(x=>x.n)).toEqual([1,1]);
  });
  it('다른 첫 주 날에는 묶음을 받지 않음',()=>{
    const s=wed(),r=putFirstDuo(s,R);
    s.day=3;
    expect(issue(s,{...r.next,day:3},R)).not.toBe('');
  });
});

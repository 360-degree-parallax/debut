// DEC-318 칸별 편집을 없애고 옮긴 규칙: 챙기기 · 오전/오후 · 비우기 · 레슨 받을 멤버 · 사무실에 남기.
import {describe,expect,it} from 'vitest';
import {act,newStoryGame,R,F} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft,issue,launch,rest,solo,weeklyBasics,type Job,type StudioState} from '../src/core/studio';
import {assignBlock,blockOptions,blockView,clearBlock,halfViews,practiceFocus,FOCUS_SKILL} from '../src/core/week-blocks';
import {bundle,dayJobs} from '../src/core/week-grid';
import {confirmWeek,deskNow,deskOptions,editCost,saveEdit,stayAtDesk} from '../src/core/week-plan';
import {previewWeek} from '../src/core/week-preview';
import {fitMinutes} from '../src/core/care';
import {board} from '../src/core/week-ac';
import {taskMinutes} from '../src/core/tasks';
import {missionHint} from '../src/core/mission-flow';
import {weeklyProgress} from '../src/core/studio';
import {serialize,deserialize} from '../src/core/save';
import type {GameState} from '../src/core/model';

function setup(day=14,seed=3){
  const s=newStoryGame(seed);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');
  act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
  s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';ensureHand(s,R);
  s.company.balance=5_000_000;
  return s;
}
const put=(s:GameState,w:StudioState,b:number,id:string,o:{half?:'am'|'pm';who?:string[]}={})=>{
  const r=assignBlock(s,w,R,b,id,undefined,undefined,undefined,o);
  expect(r.error).toBe('');return r.next;
};
const idsOf=(j?:Job)=>j?bundle(j).flatMap(x=>x.members):[];
const half=(s:GameState,w:StudioState,b:number,h:'am'|'pm')=>halfViews(s,w,R,b).find(x=>x.half===h)!;
/** 급한 사건이 끼면 넘기고 하루를 끝까지 */
function finish(s:GameState){act.start(s);for(let i=0;i<9&&s.phase==='running';i++){s.incidents=[] as never;act.finishAll(s)}}
/** 저장하고 하루를 끝까지 돌림 */
function play(s:GameState,w:StudioState){
  s.studio=w;expect(launch(s,w,R)).toBe(true);
  const x=deserialize(serialize(s));finish(x);return x;
}

describe('챙기기',()=>{
  for(const [id,task,n] of [['talk','care_talk',1],['clinic','care_clinic',1],['meal','rel_meal',2]] as const){
    it(task+': 오후 한 칸에 들어가고 나머지는 저장된 종목으로 함께 연습한다',()=>{
      const s=setup(),who=s.members.slice(0,n).map(m=>m.id),others=s.members.filter(m=>!who.includes(m.id));
      const w=put(s,draft(s,R),0,id,{who}),pm=half(s,w,0,'pm');
      expect(pm.act).toBe(id);
      expect(pm.job).toMatchObject({task,members:who});
      expect(pm.job!.alongside!.map(x=>x.members[0])).toEqual(others.map(m=>m.id));
      expect(taskMinutes(pm.job!)).toBeGreaterThanOrEqual(120);
      const am=half(s,w,0,'am');
      expect(am.job).toBeTruthy();
      const before=structuredClone(s.members),focus=practiceFocus(s,R),x=play(s,w);
      const done=x.studio!.receipts.filter(r=>r.day===14);
      expect(done.filter(r=>r.task===task)).toHaveLength(1);
      expect(done.filter(r=>r.task==='train_solo').flatMap(r=>r.members)).toEqual(expect.arrayContaining(others.map(m=>m.id)));
      for(const m of others){
        const axis=FOCUS_SKILL[focus[m.id]!];
        expect(x.members.find(v=>v.id===m.id)!.skills[axis]).toBeGreaterThan(before.find(v=>v.id===m.id)!.skills[axis]);
      }
    });
  }
  it('비용은 챙기기 값 그대로이고 나머지의 연습에는 붙지 않는다',()=>{
    const s=setup(),empty=clearBlock(s,draft(s,R),R,0).next;
    const cost=(id:string)=>{const w=put(s,empty,0,id),x=play(structuredClone(s),w);return s.company.balance-x.company.balance};
    expect(cost('clinic')).toBe(100_000);
    expect(cost('meal')).toBe(180_000);
    expect(cost('talk')).toBe(0);
    expect(cost('leave')).toBe(50_000);
  });
  it('처음에는 체력이 가장 낮은 멤버를 고른다',()=>{
    const s=setup();s.members[2]!.state.stamina=12;
    expect(half(s,put(s,draft(s,R),0,'clinic'),0,'pm').job!.members).toEqual([s.members[2]!.id]);
  });
  it('하루에 한 번: 다른 칸에 있던 챙기기는 각자 연습으로 바뀐다',()=>{
    const s=setup();
    let w=put(s,draft(s,R),1,'talk');
    w=put(s,w,1,'clinic',{half:'am'});
    expect(halfViews(s,w,R,1).map(x=>x.act)).toEqual(['clinic','practice']);
    expect(new Set(idsOf(half(s,w,1,'pm').job)).size).toBe(s.members.length);
  });
  it('오전에 넣어 둔 다른 일은 그대로 두고, 둘이 연습만 각자 연습으로 바꾼다',()=>{
    const s=setup();
    let w=put(s,draft(s,R),2,'joint');w=put(s,w,2,'clinic');
    expect(halfViews(s,w,R,2).map(x=>x.act)).toEqual(['joint','clinic']);
    w=put(s,draft(s,R),2,'duo');w=put(s,w,2,'clinic');
    expect(halfViews(s,w,R,2).map(x=>x.act)).toEqual(['practice','clinic']);
  });
  it('짧은 휴가는 하루 전체다. 쉬는 멤버는 같은 날 어느 칸에도 남지 않는다',()=>{
    const s=setup(),id=s.members[1]!.id;
    for(const before of ['joint','duo','practice','dorm']){
      let w=put(s,draft(s,R),3,before);w=put(s,w,3,'leave',{who:[id]});
      const jobs=dayJobs(w,3);
      expect(jobs).toHaveLength(2);
      expect(jobs.flatMap(idsOf).filter(x=>x===id)).toHaveLength(1);
      expect(blockView(s,w,R,3)).toMatchObject({act:'leave',mixed:false,empty:0,fixed:false});
    }
  });
  it('휴가인 날도 다른 일로 다시 바꿀 수 있고, 네 명이 모두 돌아온다',()=>{
    const s=setup(),w=put(s,draft(s,R),3,'leave');
    for(const id of ['practice','joint','duo','dorm','letter']){
      const next=put(s,w,3,id);
      expect(dayJobs(next,3).some(j=>j.task==='care_leave')).toBe(false);
      expect(blockView(s,next,R,3)).toMatchObject({act:id,mixed:false,empty:0});
    }
    const one=put(s,w,3,'joint',{half:'am'});
    expect(halfViews(s,one,R,3).map(x=>x.act)).toEqual(['joint','practice']);
    expect(idsOf(half(s,one,3,'pm').job)).toHaveLength(s.members.length);
  });
  it('휴가를 쓴 멤버는 체력이 오르고 나머지 셋만 연습한다',()=>{
    const s=setup(),id=s.members[1]!.id;s.members[1]!.state.stamina=20;
    const w=put(s,draft(s,R),0,'leave',{who:[id]}),old=structuredClone(s.members[1]!),x=play(s,w);
    const m=x.members.find(v=>v.id===id)!;
    expect(m.state.stamina).toBeGreaterThan(old.state.stamina+30);
    expect(m.skills).toEqual(old.skills);
    expect(x.studio!.receipts.filter(r=>r.task==='train_solo')).toHaveLength(6);
  });
  it('묶음에 같은 멤버가 두 번 들어가거나 시간이 어긋나면 막는다',()=>{
    const s=setup(),w=put(s,draft(s,R),0,'talk'),jobs=dayJobs(w,0),pm=jobs[1]!;
    expect(issue(s,w,R)).toBe('');
    expect(issue(s,{...w,jobs:[jobs[0]!,{...pm,alongside:[...pm.alongside!,solo(pm.members[0]!)]}]},R)).toBeTruthy();
    expect(issue(s,{...w,jobs:[jobs[0]!,{...pm,minutes:30}]},R)).toBeTruthy();
    expect(issue(s,{...w,jobs:[jobs[0]!,{...solo(pm.members[0]!),half:'pm',minutes:30}]},R)).toBeTruthy();
  });
  it('이번 주에 열리지 않는 카드는 보이지 않는다(DEC-178)',()=>{
    const s=setup(),shown=(x:GameState)=>blockOptions(x,draft(x,R),R,0).map(o=>o.act.id);
    expect(shown(s)).toEqual(expect.arrayContaining(['talk','clinic','meal','leave']));
    expect(shown(s)).not.toContain('mediate');
  });
  it('갈등 중재는 두 사람의 카드가 들어온 날에만 나오고 카드의 두 사람과 방식을 쓴다',()=>{
    const s=setup(),[a,b]=s.members.map(m=>m.id) as [string,string];
    s.hand!.cards.push({uid:'fix.1',kind:'grow',task:'rel_mediate',approach:'apart',members:[a,b],reason:'',need:null,day:s.day,expires:s.day+1} as never);
    const w=put(s,draft(s,R),0,'mediate',{who:[s.members[2]!.id,s.members[3]!.id]});
    const pm=half(s,w,0,'pm').job!;
    expect(pm).toMatchObject({task:'rel_mediate',members:[a,b],card:'fix.1'});
    expect(blockView(s,w,R,0).fixed).toBe(false);
    const done=play(s,w).studio!;
    expect(done.receipts.some(r=>r.task==='rel_mediate')).toBe(true);
    expect(weeklyProgress({...done,mission:{...(done.mission??{}),selected:'mediate',blocked:[],slate:{ids:['mediate']}} as never}).reached).toBe(true); // 이번 주 목표 「갈등 중재」
  });
});

describe('하루 · 오전 · 오후 · 비우기',()=>{
  it('한 칸만 바꾸면 다른 칸은 남고, 요일 카드에 두 가지 일로 알린다',()=>{
    const s=setup();let w=put(s,draft(s,R),1,'joint');
    w=put(s,w,1,'letter',{half:'am'});
    expect(halfViews(s,w,R,1).map(x=>x.name)).toEqual(['자체 콘텐츠','합동 연습']);
    expect(blockView(s,w,R,1).mixed).toBe(true);
  });
  it('빈 날에 한 칸만 넣으면 다른 칸은 각자 연습으로 찬다',()=>{
    const s=setup(),w=put(s,clearBlock(s,draft(s,R),R,1).next,1,'joint',{half:'pm'});
    expect(halfViews(s,w,R,1).map(x=>x.act)).toEqual(['practice','joint']);
  });
  it('둘이 연습은 한 칸에 넣을 수 없다',()=>{
    const s=setup();
    expect(assignBlock(s,draft(s,R),R,1,'duo',undefined,undefined,undefined,{half:'am'}).error).toContain('하루');
  });
  it('비우기는 하루나 한 칸을 비우고, 휴가인 날은 하루를 비운다',()=>{
    const s=setup();let w=put(s,draft(s,R),1,'joint');
    expect(halfViews(s,clearBlock(s,w,R,1,'pm').next,R,1).map(x=>x.act)).toEqual(['joint','']);
    expect(dayJobs(clearBlock(s,w,R,1).next,1)).toEqual([]);
    w=put(s,w,1,'leave');
    expect(dayJobs(clearBlock(s,w,R,1,'am').next,1)).toEqual([]);
  });
  it('목록에 없는 일이 섞인 날도 나뉜 날로 알린다',()=>{
    const s=setup(),w=draft(s,R);
    w.calendar[2]=solo(s.members[0]!.id);
    w.afternoons={...(w.afternoons??{}),2:{task:'co_report',approach:'plain',members:[]}};
    expect(blockView(s,w,R,2).mixed).toBe(true);
    expect(halfViews(s,w,R,2)[1]!.name).toBe('보고서 작성');
  });
  it('집중 레슨은 받을 멤버를 고른다. 고르지 않으면 전과 같은 순서',()=>{
    const s=setup();
    for(const m of s.members){
      const am=half(s,put(s,draft(s,R),1,'lesson',{who:[m.id]}),1,'am').job!;
      expect(am).toMatchObject({task:'lesson_ext',members:[m.id]});
      expect(new Set(idsOf(am)).size).toBe(s.members.length);
    }
    expect(half(s,put(s,draft(s,R),1,'lesson'),1,'am').job!.task).toBe('lesson_ext');
  });
});

describe('사무실에 남기',()=>{
  const sealed=(id:string,seed=3)=>{
    const s=setup(14,seed);let w=draft(s,R);
    for(let b=0;b<5;b++)w=put(s,w,b,b?'practice':id);
    s.studio=w;expect(confirmWeek(s,w,R,{daily:true})).toBe(true);
    return s;
  };
  it('확정한 주를 풀지 않고, 바꾼 횟수와 지킨 칸도 그대로다',()=>{
    const s=sealed('duo');
    expect(deskOptions(s,draft(s,R),R)).toEqual(['co_report','pr_monitor']);
    expect(stayAtDesk(s,R,'pr_monitor')).toBe('');
    expect(deskNow(draft(s,R))).toBe('pr_monitor');
    expect(s.studio!.plan!.edits).toEqual([]);
    const w=draft(s,R);
    expect(editCost(s,w,clearBlock(s,{...w,plan:undefined} as StudioState,R,0).next,R).error).toBeTruthy(); // 잠금은 그대로
    expect(launch(s,w,R)).toBe(true);finish(s);
    expect(s.studio!.plan!.completed.sort()).toEqual(['0-am','0-pm']);
    expect(s.studio!.receipts.filter(r=>r.task==='pr_monitor')).toHaveLength(1);
  });
  it('둘이 연습 날에 남아도 연습의 예상과 호흡이 남지 않은 날과 같다',()=>{
    const a=sealed('duo'),b=sealed('duo');
    expect(stayAtDesk(b,R,'co_report')).toBe('');
    const view=(s:GameState)=>previewWeek(s,draft(s,R),R,F).after.members.map(m=>m.skills);
    expect(view(b)).toEqual(view(a));
    expect(bundle(draft(b,R).jobs[0]!).filter(x=>x.duoSync)).toHaveLength(4);
    for(const s of [a,b]){expect(launch(s,draft(s,R),R)).toBe(true);finish(s)}
    expect(b.duoSync).toEqual(a.duoSync);
  });
  it('다시 누르면 그만두고, 둘을 함께 할 수는 없다',()=>{
    const s=sealed('joint');
    stayAtDesk(s,R,'co_report');stayAtDesk(s,R,'pr_monitor');
    expect(draft(s,R).jobs.flatMap(j=>j.alongside??[]).filter(x=>!x.members.length)).toHaveLength(1);
    expect(stayAtDesk(s,R,null)).toBe('');
    expect(deskNow(draft(s,R))).toBeUndefined();
    expect(draft(s,R).jobs.some(j=>j.minutes!==undefined)).toBe(false);
  });
  it('매니저가 따로 가는 날에는 없고, 휴가인 날에는 있다',()=>{
    for(const id of ['talk','clinic','meal','dinner','trip'])expect(deskOptions(sealed(id),draft(sealed(id),R),R)).toEqual([]);
    expect(deskOptions(sealed('leave'),draft(sealed('leave'),R),R)).toHaveLength(2);
  });
  it('모든 활동에 붙일 수 있고 끝까지 돈다(짧은 일은 보고서 시간에 맞춤)',()=>{
    for(const id of ['practice','lesson','specialty','joint','choreo','live','letter','camera','fanlive','dorm','free','leave']){
      const s=sealed(id);
      expect([id,stayAtDesk(s,R,'co_report')]).toEqual([id,'']);
      expect(launch(s,draft(s,R),R)).toBe(true);finish(s);
      expect([id,s.studio!.receipts.filter(r=>r.task==='co_report').length]).toEqual([id,1]);
    }
  });
  it('첫 주에는 나오지 않는다',()=>{
    const s=setup(4);
    expect(deskOptions(s,draft(s,R),R)).toEqual([]);
  });
});

describe('이번 주 목표를 요일 고르기와 사무실만으로 채운다',()=>{
  const week=(mission:string,day:(b:number)=>[string,{who?:string[]}?],desk?:boolean)=>{
    const s=setup();s.studio=draft(s,R);
    s.studio.mission={...(s.studio.mission??{}),selected:mission,blocked:[],slate:{ids:[mission]}} as never;
    let w=draft(s,R);
    for(let b=0;b<5;b++){const [id,o]=day(b);w=put(s,w,b,id,o)}
    s.studio=w;expect(confirmWeek(s,w,R,{daily:true})).toBe(true);
    for(let b=0;b<5;b++){
      if(b){s.day=14+b;s.phase='morning';s.minute=R.dayStartMinute;s.queue=[];s.running=null as never;s.hand=null;s.incidents=[] as never;ensureHand(s,R)}
      if(desk)expect(stayAtDesk(s,R,'pr_monitor')).toBe('');
      expect([b,issue(s,draft(s,R),R)]).toEqual([b,'']);
      expect(launch(s,draft(s,R),R)).toBe(true);finish(s);
    }
    return s;
  };
  it('개인 면담(서로 다른 두 명)',()=>{
    const ids=setup().members.map(m=>m.id);
    const s=week('listen',b=>b===1||b===3?['talk',{who:[ids[b]!]}]:['practice']);
    expect(weeklyProgress(s.studio!).reached).toBe(true);
    expect(missionHint(s.studio!)).toBe('달성 완료');
  });
  it('같이 먹는 한 끼',()=>{expect(weeklyProgress(week('meal',b=>[b===2?'meal':'practice']).studio!).reached).toBe(true)});
  it('반응 살피기',()=>{expect(weeklyProgress(week('monitor',()=>['practice'],true).studio!).reached).toBe(true)});
});

describe('옛 저장',()=>{
  it('참관이 들어간 칸은 끝까지 돌고, 능력을 더하지 않는다(DEC-318)',()=>{
    const run=(watch:boolean)=>{const s=setup(),id=s.members[0]!.id;return play(s,{...draft(s,R),jobs:[{...solo(id),approach:'dance',...(watch?{watch:true}:{})}]}).members[0]!.skills.dance};
    expect(run(true)).toBeCloseTo(run(false));
  });
  it('칸별 편집으로 짠 한 명짜리 병원 · 휴가 · 보고서 주를 끝까지 진행한다',()=>{
    const s=setup(),[a,b,c]=s.members.map(m=>m.id) as [string,string,string],w=draft(s,R);
    w.jobs=[{...solo(a),alongside:[solo(b),{task:'co_report',approach:'plain',members:[]}]},{task:'care_clinic',approach:'together',members:[c],half:'pm'}];
    w.calendar={1:{task:'care_leave',approach:'short',members:[a]},2:{task:'care_talk',approach:'solve',members:[b]},3:rest(),4:solo(b)};
    w.afternoons={1:{task:'pr_monitor',approach:'quick',members:[]},2:rest(),3:{...solo(a),watch:true},4:rest()};
    s.studio=w;expect(confirmWeek(s,w,R)).toBe(true);
    let x=deserialize(serialize(s));
    for(let d=0;d<5;d++){
      if(d){x.day=14+d;x.phase='morning';x.minute=R.dayStartMinute;x.queue=[];x.running=null as never;x.hand=null;x.incidents=[] as never;ensureHand(x,R)}
      expect([d,issue(x,draft(x,R),R)]).toEqual([d,'']);
      expect(launch(x,draft(x,R),R)).toBe(true);finish(x);
      x=deserialize(serialize(x));
    }
    expect(x.studio!.receipts.map(r=>r.task)).toEqual(expect.arrayContaining(['care_clinic','care_leave','care_talk','co_report','pr_monitor']));
  });
  it('요일 고르기에서 목록에 없는 방식(면담 · 해결책부터 주기)도 면담으로 보인다',()=>{
    const s=setup(),w=draft(s,R);w.calendar[2]={task:'care_talk',approach:'solve',members:[s.members[0]!.id]};
    expect(halfViews(s,w,R,2)[0]!.act).toBe('talk');
    expect(board(s,w,R)[2]!.fixed).toBe(false);
  });
});

it('묶음 시간은 가장 긴 일에 맞추고, 필요 없으면 붙이지 않는다',()=>{
  const j:Job={task:'care_talk',approach:'listen',members:['T01'],alongside:[solo('T02')]};
  expect(fitMinutes(j).minutes).toBe(120);
  expect(fitMinutes({...j,alongside:[]}).minutes).toBeUndefined();
  expect(fitMinutes({...j,task:'care_clinic',approach:'together'}).minutes).toBeUndefined();
  expect(weeklyBasics.some(b=>b.task==='pr_monitor'&&b.approach==='quick')).toBe(true);
});
it('저장 검사: 챙기기 주를 저장했다가 열어도 같은 일정이다',()=>{
  const s=setup(),w=put(s,put(s,draft(s,R),1,'talk'),3,'leave');
  expect(saveEdit(s,draft(s,R),w,R)).toBe('');
  expect(deserialize(serialize(s)).studio).toEqual(s.studio);
});

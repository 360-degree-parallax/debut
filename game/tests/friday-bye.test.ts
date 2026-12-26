// DEC-226 금요일 퇴근길: 언제 나오나 · 고르기 · 저장 · 글 형식.
import {expect,it} from 'vitest';
import ART from '../data/member-art.json';
import {hasArt} from '../src/art';
import {byeArt} from '../src/ui/FridayBye';
import {act,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft} from '../src/core/studio';
import {assignBlock} from '../src/core/week-blocks';
import {confirmWeek} from '../src/core/week-plan';
import {needsChoice} from '../src/core/week-auto';
import {serialize,deserialize} from '../src/core/save';
import {SAVE_VERSION,SKILLS,type GameState} from '../src/core/model';
import {advanceBye,answerStay,byeActive,byeDue,byeScenes,finishBye,nextWeekMemo,pickLine,startBye,weekSummary,weekTags,BYE_DATA,STAGE_ART} from '../src/core/friday-bye';

/** 하루씩 확정한 주(11주차)의 금요일 밤. 뒤의 주는 같은 상태의 날짜만 옮김 */
const BASE=10,dayOf=(week:number,d=0)=>(BASE+week)*7+d;
function friday(week=1,acts=['live','live'],s?:GameState){
  if(s){ // 다음 주 금요일
    s.day=dayOf(week,4);s.phase='night';s.studio!.week=BASE+week;s.dayFlow!.week=BASE+week;s.dayFlow!.day=s.day;
    return s;
  }
  s=newStoryGame(3);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
  s.day=dayOf(week);s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';
  s.calendar??={comebacks:[],day0Weekday:0} as never;
  s.firstWeek08??={personal:[],free:true} as never;
  ensureHand(s,R);
  let w=draft(s,R);
  acts.forEach((id,b)=>{const r=assignBlock(s!,w,R,b,id);expect(r.error,id).toBe('');w=r.next});
  s.studio=w;
  expect(confirmWeek(s,draft(s,R),R,{daily:true})).toBe(true);
  // 월요일을 실제로 돌려 업무 기록 · 실력 변화를 남기고, 날짜를 금요일 밤으로 옮김(화면 흐름은 tests/friday-bye.mjs)
  if(needsChoice(s,R)){act.chat.decline(s);s.incidents=[];s.chat=null}
  act.week.run(s);
  expect([s.day,s.phase]).toEqual([dayOf(week),'night']);
  s.day=dayOf(week,4);s.dayFlow!.day=s.day;
  return s;
}
const scenes=(s:GameState)=>byeScenes(s.fridayBye!).map(x=>x.kind);
const walk=(s:GameState)=>{for(;;){const b=s.fridayBye!,k=byeScenes(b)[b.at]!.kind;if(k==='memo')break;if(k==='stay')answerStay(s,R,0);advanceBye(s,b.at)}finishBye(s)};

it('첫 주 금요일 · 금요일이 아닌 날 · 하루씩이 아닌 주에는 안 나옴',()=>{
  const s=friday();
  expect(byeDue(s)).toBe(true);
  expect(byeDue({...s,day:4})).toBe(false);
  expect(byeDue({...s,day:dayOf(1,3)})).toBe(false);
  expect(byeDue({...s,studio:{...s.studio!,plan:{...s.studio!.plan!,daily:false}}})).toBe(false);
});

it('네 명이 한 번씩 인사하고 불 끄기 · 메모. 새로고침해도 그 자리, 연타는 한 칸, 끝까지 본 주는 다시 안 나옴',()=>{
  const s=friday();
  expect(startBye(s,R)).toBe(true);
  expect(startBye(s,R)).toBe(false);
  expect(scenes(s)).toEqual(['bye','bye','bye','bye','lights','memo']);
  advanceBye(s,0);advanceBye(s,0);
  expect(s.fridayBye!.at).toBe(1);
  const back=deserialize(serialize(s));
  expect([byeActive(back),back.fridayBye]).toEqual([true,s.fridayBye]);
  walk(back);
  expect([byeActive(back),byeDue(back),startBye(back,R)]).toEqual([false,false,false]);
  const day=back.day;
  back.incidents=[];back.chat=null;for(const e of back.opening?.evals??[])e.seen=true;
  expect(act.week.next(back,day)).not.toBeNull();
  expect(back.day).toBeGreaterThan(day); // 토요일로
  expect(act.week.next(back,day)).toBeNull();
});

it('3주에 한 번 한 명이 남고, 돌아가며 남음. 남는 사람은 인사에서 빠지고 순서는 주마다 바뀜',()=>{
  let s=friday();
  const stayed:(string|undefined)[]=[],orders:string[]=[];
  for(let week=1;week<=12;week++){
    if(week>1)s=friday(week,undefined,s);
    expect(startBye(s,R)).toBe(true);
    const b=s.fridayBye!;
    stayed.push(b.stay?.id);orders.push(b.byes[0]!.id);
    expect(b.byes.length).toBe(b.stay?3:4);
    expect(b.byes.map(x=>x.id)).not.toContain(b.stay?.id);
    walk(s);
  }
  expect(stayed.map(Boolean)).toEqual([0,0,1,0,0,1,0,0,1,0,0,1].map(Boolean));
  expect(new Set(stayed.filter(Boolean)).size).toBe(4);
  expect(new Set(orders).size).toBeGreaterThan(2);
});

it('남는 장면: 고른 답의 호감도 · 신뢰도만 한 번 오르고 시간 · 체력 · 돈은 그대로',()=>{
  const s=friday();
  s.fridayBye={week:BASE,day:0,at:0,byes:[],first:BASE-1,used:[],stories:[],done:true};
  expect(startBye(s,R)).toBe(true);
  const b=s.fridayBye!;
  while(byeScenes(b)[b.at]!.kind==='bye')advanceBye(s,b.at);
  const id=b.stay!.id,at=b.at;
  advanceBye(s,at);expect(b.at).toBe(at); // 고르기 전에는 안 넘어감
  const before={rel:{...s.rel.mgr[id]!},minute:s.minute,balance:s.company.balance,stamina:s.members.map(m=>m.state.stamina)};
  const opt=BYE_DATA.stay[id]![0]!.options[0]!;
  expect(answerStay(s,R,0)).toBeTruthy();
  const once={...s.rel.mgr[id]!};
  expect(once[opt.rel]).toBeGreaterThan(before.rel[opt.rel]);
  expect(once.guard).toBe(before.rel.guard);
  expect(answerStay(s,R,1)).toBeUndefined();
  expect(s.rel.mgr[id]).toEqual(once);
  expect([s.minute,s.company.balance,s.members.map(m=>m.state.stamina)]).toEqual([before.minute,before.balance,before.stamina]);
});

it('그 주에 하지 않은 일의 대사는 안 나옴',()=>{
  const s=friday();
  for(const m of s.members){
    const reset=()=>{s.dayFlow!.start.members[m.id]={skills:{...m.skills},stamina:90,mental:90};m.state.stamina=90;s.studio!.receipts=[]};
    reset();
    expect(weekTags(s,R,m.id)).toEqual([]);
    for(let week=0;week<200;week++){
      const line=pickLine({...s,day:week*7+4,studio:{...s.studio!,receipts:[]}},R,m.id,[]);
      expect(line?.when).toBe('any');
    }
    const row=(task:string,approach:string,day=s.day)=>({parallel:{},minutes:240,id:task+day,day,title:'',grade:'success' as const,task,approach,members:[m.id],note:''});
    // 보컬 연습만 한 주: 댄스가 올라 있어도(연습 기록 없음) 댄스 대사는 안 됨
    m.skills.vocal+=1;m.skills.dance+=2;s.studio!.receipts=[row('train_solo','vocal')];
    expect(weekTags(s,R,m.id)).toEqual(['vocal']);
    s.studio!.receipts.push(row('field_escort','route',s.day-1),row('rest_one','one',s.day-2));m.state.stamina=1;
    expect(weekTags(s,R,m.id)).toEqual(['vocal','work','tired','rest']);
  }
});

it('최근 4주에 나온 대사는 다시 고르지 않고, 맞는 것이 없으면 any',()=>{
  const s=friday();
  const id=s.members[0]!.id,used:{w:number;k:string}[]=[];
  s.studio!.receipts=[];s.members[0]!.state.stamina=90;s.dayFlow!.start.members[id]!.skills={...s.members[0]!.skills};
  const a=pickLine(s,R,id,used)!;
  const b=s.fridayBye;expect(b).toBeUndefined();
  startBye(s,R);
  const mine=s.fridayBye!.used.filter(u=>u.k.startsWith(id));
  expect(a.when).toBe('any');
  const next=pickLine(s,R,id,mine)!;
  expect([next.when,next.text]).not.toEqual(['any',s.fridayBye!.byes.find(x=>x.id===id)!.line!.text]);
});

it('한 주 합계 · 다음 주 메모: 정해진 것만, 빈 줄은 확정된 날짜, 멤버가 늘 크게 나옴', ()=>{
  const s=friday();
  expect(weekSummary(s,R).skill).toBeGreaterThan(0);
  s.opening=undefined;
  s.checkpoint={day:s.day+20,name:'월말 평가',done:false,result:null};
  const far=nextWeekMemo(s,R);
  expect([far.day,far.title,far.rows]).toEqual(['월말 평가','20일 남음',[]]);
  expect(far.art).toBe(STAGE_ART[far.member!]);
  s.checkpoint.day=s.day+5; // 다음 주 수요일
  const near=nextWeekMemo(s,R);
  expect([near.day,near.title,near.rows]).toEqual(['수요일','월말 평가',[]]);
  // 넷이 함께인 일정: 이번 주 가장 많이 큰 사람
  const top=s.members[2]!;top.skills.dance+=20;
  expect(nextWeekMemo(s,R).member).toBe(top.id);
  s.checkpoint.done=true;
  expect(nextWeekMemo(s,R)).toMatchObject({day:'다음 주',rows:[],member:top.id});
});

it('무대 그림은 저장소에 있음',()=>{
  const files=Object.keys(import.meta.glob('../public/activity-cards/*.webp'));
  for(const p of Object.values(STAGE_ART))expect(files.some(f=>f.endsWith(p)),p).toBe(true);
});

it('옛 저장(31판)은 번호만 올려 이어 씀',()=>{
  const s=friday();
  const old=JSON.parse(serialize(s));old.version=31;delete old.fridayBye;
  const back=deserialize(JSON.stringify(old));
  expect([back.version,SAVE_VERSION,byeDue(back)]).toEqual([SAVE_VERSION,37,true]);
});

it('글 형식: 네 명 · 두 줄 · 있는 표정 그림 · 선택 셋 · 숨김 값 이름 없음',()=>{
  const whens=[...SKILLS,'work','tired','rest','any'] as string[];
  // 정해 둔 표정 칸이고(승재 C3은 없음), 새 그림이 아직 없어도 있는 파일을 가리킴
  const face=(id:string,f:string)=>{expect(Object.keys(ART.slots).includes(f)&&id+f!=='T01C3',id+f).toBe(true);expect(hasArt(byeArt(id,f)),id+f).toBe(true)};
  for(const id of ['T01','T02','T03','T20']){
    expect(BYE_DATA.bye[id]!.some(l=>l.when==='any')).toBe(true);
    for(const l of BYE_DATA.bye[id]!){expect(whens).toContain(l.when);face(id,l.face);expect(l.text.length).toBe(2);for(const t of l.text)expect(t.length).toBeLessThanOrEqual(30)}
    for(const st of BYE_DATA.stay[id]!){
      face(id,st.face);expect(st.id&&st.title).toBeTruthy();expect(st.text.length).toBe(2);expect(st.options.length).toBe(3);
      for(const o of st.options){face(id,o.face);expect(['stay','car','moon']).toContain(o.icon);expect(['chemi','rapport']).toContain(o.rel);expect(o.label&&o.reply.length).toBeTruthy()}
    }
  }
  expect(JSON.stringify(BYE_DATA.bye)+JSON.stringify(BYE_DATA.stay)).not.toMatch(/케미|라포|가드|포텐|크랙|콤비|충성|기질/);
});

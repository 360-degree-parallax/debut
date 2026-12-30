// DEC-343 금요일 사진과 첫 월말 평가의 마지막 장면: 후보 · 한 주 한 장 · 사진 0~4장 · 미리보기 · 월말 밤 연락.
import { note } from '../src/core/story-mark';
import {describe,expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {defaultShot,keepShot,photos,shotCut,shotDay,shotName,weekShots,type AlbumPhoto} from '../src/core/album';
import {advanceBye,byeScenes,keptShot,pickShot,startBye} from '../src/core/friday-bye';
import {closeEval,openEval} from '../src/core/opening';
import {cutOf} from '../src/core/month-eval';
import {monthEvalRecord} from '../src/core/month-eval';
import {deserialize,serialize} from '../src/core/save';
import {endSenders,seenNight} from '../src/core/seen-night';
import {freshSeen,isSeenThread,SEEN,seenOptions,TEAM} from '../src/core/seen';
import type {GameState} from '../src/core/model';

const ALL=[...TEAM];
type V=[day:number,ids:string[],task?:string,place?:string,focus?:string];
/** 날짜와 방문 기록만 정해 둔 판 */
function game(day:number,visits:V[]=[]):GameState{
  const s=newStoryGame(3);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
  s.day=day;s.phase='night';s.incidents=[];
  s.calendar??={comebacks:[],day0Weekday:0} as never;
  s.firstWeek08={...(s.firstWeek08??{personal:[]}),free:true} as never;
  s.visits=visits.map(([d,ids,task='train_solo',place='practice',focus='rap'])=>({day:d,half:'day',place,ids,task,source:'chosen',focus,done:true})) as never;
  return s;
}
const shot=(s:GameState,key:string,day:number,member:string,mate:string)=>{(s.seen??=freshSeen()).shots.push({key,day,member,with:mate,ids:[member,mate]})};
const photo=(day:number,key:string,who?:string,mate?:string):AlbumPhoto=>({day,key,...(who?{who}:{}),...(mate?{with:mate}:{}),ids:who?[who,...(mate?[mate]:[])]:ALL});
/** 첫 월말 평가가 열린 판 */
function evalDay(visits:V[]=[],kept:AlbumPhoto[]=[]):GameState{
  const s=game(27,visits);
  s.opening!.step=0;s.opening!.evals=[];
  if(kept.length)for(const p of kept)keepShot(s,p);
  s.opening!.evals=[{step:0,name:'첫 월말 평가',day:27,pass:true,avg:50,target:41,debut:false,extension:null,month:monthEvalRecord(s)}] as never;
  return s;
}
/** 하루씩 확정한 주의 금요일 밤 */
const friday=(visits:V[])=>{const s=game(18,visits);s.studio={...(s.studio??{}),week:2,jobs:[],calendar:[],plan:{...(s.studio?.plan??{}),daily:true}} as never;return s};
const finish=(s:GameState,first='T01',day:number|null=null)=>{act.evalStart(s);act.evalFirst(s,first);act.evalPhoto(s,day);act.evalGo(s);act.evalSkip(s);closeEval(s)};
const sent=(s:GameState)=>s.chat?.threads.filter(t=>t.life?.startsWith('seen:end.')).map(t=>t.life!.slice(9))??[];

describe('금요일 후보',()=>{
  it('연습 · 촬영에서 직접 본 것만, 날짜순. 돌봄 · 사무실 · 간 적 없는 날은 흔적도 없다',()=>{
    const s=game(18,[[14,['T01','T02']],[15,['T03'],'','care'],[16,ALL,'train_team4'],[17,ALL,'','office'],[18,['T03','T20'],'field_shoot','field']]);
    expect(weekShots(s,R).map(p=>[p.day,p.key,p.who])).toEqual([[14,'solo','T01'],[16,'team',undefined],[18,'shoot','T03']]);
    s.visits!.push({day:17,half:'day',place:'practice',ids:['T02'],task:'train_solo',source:'chosen',focus:'rap',done:false} as never);
    expect(weekShots(s,R)).toHaveLength(3); // 끝나지 않은 방문
  });
  it('같은 사람 · 같은 행동은 가장 최근 한 장, 직접 본 장면을 먼저 골라 둔다',()=>{
    const s=game(18,[[14,['T01']],[15,['T01']],[16,['T02','T20']],[17,['T01']]]);
    shot(s,'t02.timer',16,'T02','T20');
    const list=weekShots(s,R);
    expect(list.map(p=>[p.day,p.key])).toEqual([[16,'t02.timer'],[17,'solo']]);
    expect(defaultShot(list)).toBe(16);
  });
  it('오전 · 오후에 다른 사람을 보고 와도 하루에 한 장이라, 고른 사진이 그대로 남는다(DEC-338)',()=>{
    const s=friday([]),put=(day:number,half:string,ids:string[],who=ids,task='train_solo')=>s.visits!.push({day,half,place:'practice',ids,who,task,source:'chosen',focus:'rap',done:true} as never);
    put(14,'am',['T02']);put(14,'pm',['T01']);         // 둘 다 처음 → 나중에 본 사람
    put(15,'am',['T03']);put(15,'pm',['T01']);         // 덜 찍힌 사람
    put(16,'am',['T20']);put(16,'pm',['T02','T20']);   // 직접 본 장면이 먼저
    shot(s,'t02.timer',16,'T02','T20');
    put(17,'am',ALL,['T01','T03'],'practice_group');put(17,'pm',ALL,['T02','T20'],'practice_group'); // 넷이 함께한 날은 넷의 사진
    const list=weekShots(s,R);
    expect(list.map(p=>[p.day,p.key,p.who])).toEqual([[14,'solo','T01'],[15,'solo','T03'],[16,'t02.timer','T02'],[17,'team',undefined]]);
    expect(new Set(list.map(p=>p.day)).size).toBe(list.length);
    startBye(s,R);
    while(byeScenes(s.fridayBye!)[s.fridayBye!.at]?.kind!=='album')advanceBye(s,s.fridayBye!.at);
    pickShot(s,15);expect(keptShot(s.fridayBye!)?.who).toBe('T03');
    advanceBye(s,s.fridayBye!.at);expect(s.seen!.album!.map(p=>[p.day,p.who])).toEqual([[15,'T03']]);
  });
  it('첫 주 · 다섯째 주부터 · 데뷔 뒤에는 묻지 않는다',()=>{
    for(const day of [4,32])expect(weekShots(game(day,[[day,['T01']],[day-1,['T02']]]),R)).toEqual([]);
    const s=game(18,[[14,['T01']]]);s.company.debutDay=10;expect(weekShots(s,R)).toEqual([]);
  });
  it('둘 이상이면 고르고, 넘어가기 전까지 바꿀 수 있고, 새로고침해도 그대로. 다른 주 사진은 덮지 않는다',()=>{
    let s=friday([[14,['T01']],[16,ALL,'train_team4']]);
    keepShot(s,photo(9,'solo','T20'));
    expect(startBye(s,R)).toBe(true);
    const at=byeScenes(s.fridayBye!).findIndex(x=>x.kind==='album');
    expect(at).toBeGreaterThan(0);
    s.fridayBye!.at=at;delete s.fridayBye!.stay;s.fridayBye!.at=byeScenes(s.fridayBye!).findIndex(x=>x.kind==='album');
    pickShot(s,14);pickShot(s,99);
    s=deserialize(serialize(s));
    expect([keptShot(s.fridayBye!)!.day,s.seen!.album!.length]).toEqual([14,1]);
    pickShot(s,16);pickShot(s,14);
    const from=s.fridayBye!.at;advanceBye(s,from);advanceBye(s,from);pickShot(s,16);
    expect(s.seen!.album!.map(p=>[p.day,p.key])).toEqual([[9,'solo'],[14,'solo']]);
  });
  it('하나면 묻지 않고 남고, 없으면 아무것도 묻지 않는다',()=>{
    const one=friday([[14,['T01']]]),none=friday([[14,['T03'],'','care']]);
    for(const s of [one,none]){startBye(s,R);expect(byeScenes(s.fridayBye!).some(x=>x.kind==='album')).toBe(false)}
    expect([one.seen!.album!.length,none.seen?.album]).toEqual([1,undefined]);
  });
  it('고르지 않은 장면의 이야기는 그대로 남는다',()=>{
    const s=game(18,[[14,['T01']],[16,['T02','T20']]]);
    shot(s,'t02.timer',16,'T02','T20');s.seen!.stories.T02={day:16,with:'T20',pick:0};
    const before=JSON.stringify([s.seen!.stories,s.seen!.shots]);
    startBye(s,R);keepShot(s,weekShots(s,R)[0]!);
    expect(JSON.stringify([s.seen!.stories,s.seen!.shots])).toBe(before);
  });
});

describe('마지막 장면',()=>{
  const four=[photo(9,'t02.timer','T02','T20'),photo(16,'team'),photo(22,'t20.look','T20','T01')];
  it.each([0,1,2,3,4])('사진 %i장: 고르지 않아도 시작되고, 고르면 그 장면이 굳는다',(n)=>{
    const s=evalDay([],four.slice(0,Math.min(3,n)));
    if(n===4)s.lights={...(s.lights??{}),claimed:true} as never;
    const list=photos(s);expect(list).toHaveLength(n);
    act.evalStart(s);
    const m=openEval(s)!.month!;
    expect(cutOf(s,m).key).toBe('default');
    expect(act.evalPhoto(s,99)).toBe(false);
    for(const p of list){
      expect(act.evalPhoto(s,p.day)).toBe(true);
      expect([cutOf(s,m).key,shotDay(cutOf(s,m))]).toEqual([p.key,shotDay(p)]);
      expect([shotName(s,p),shotCut(s,p)].join()).not.toMatch(/[{}]/);
    }
    act.evalFirst(s,'T03');act.evalGo(s);
    expect(openEval(deserialize(serialize(s)))!.month!.cut!.key).toBe(list.at(-1)?.key??'default');
  });
  it('사진과 네 명 컷은 선택 효과를 제외하고 같은 평가를 남긴다',()=>{
    const run=(day:number|null)=>{const s=evalDay([],four);finish(s,'T01',day);
      note(s,R,'EVAL/month1',day===null?'photo':'four','cut');
      return [s.members,s.opening!.evals!.map(e=>[e.avg,e.pass]),{...s,opening:0,members:0}]};
    const base=run(null);
    for(const day of [9,16,22])expect(run(day)).toEqual(base);
  });
  it('모든 사진에 이름과 장면 글이 있다',()=>{
    const keys=new Set(['first','team','solo','shoot']);
    const walk=(x:unknown)=>{if(x&&typeof x==='object')for(const [k,v] of Object.entries(x))if(k==='shot'&&typeof v==='string')keys.add(v);else walk(v)};
    walk(SEEN.stories);
    expect(Object.keys(SEEN.shots).filter(k=>k!=='default').sort()).toEqual([...keys].sort());
    for(const k of keys)expect(SEEN.shots[k]!.name&&SEEN.shots[k]!.cut,k).toBeTruthy();
  });
});

describe('월말 밤 연락',()=>{
  const even:V[]=[[7,['T01','T02']],[8,['T03','T20']]];
  it('고루 만났으면 고른 장면의 주인공, 넷의 장면이면 첫 순서',()=>{
    const cut=photo(9,'t02.timer','T02','T20');
    expect(endSenders(game(27,even),'T03',cut)[0]).toBe('T02');
    expect(endSenders(game(27,even),'T01',photo(16,'team'))[0]).toBe('T01');
  });
  it('차이가 크면 사진에 없는 사람 가운데 가장 덜 만난 사람. 돌봄도 만난 날, 같으면 오래 못 본 사람부터',()=>{
    const s=game(27,[[7,['T01','T02']],[8,['T01','T02']],[9,['T01','T02']],[10,['T20'],'','care'],[11,['T03']]]);
    expect(endSenders(s,'T01',undefined)[0]).toBe('T20');
    keepShot(s,photo(10,'solo','T20'));
    expect(endSenders(s,'T01',undefined)[0]).toBe('T03');
  });
  it('평가를 본 날 밤에 한 통만 오고, 그 밤이 지나면 내일 이야기는 답할 수 없다',()=>{
    const s=evalDay(even);
    seenNight(s,R);expect(sent(s)).toEqual([]); // 평가를 보기 전
    finish(s,'T02');
    seenNight(s,R);seenNight(s,R);
    expect(sent(s)).toEqual(['T02']);
    const t=s.chat!.threads.find(isSeenThread)!;
    expect(seenOptions(s,t).map(o=>o.label)).toEqual(SEEN.ends.T02!.choices.map(c=>c.text));
    s.day=28;s.phase='morning';
    expect(seenOptions(s,t)).toEqual([]);
    s.phase='night';seenNight(s,R);
    expect([sent(s),t.status]).toEqual([['T02'],'done']);
  });
  it('남도하의 말은 넷이 나온 사진이 있을 때만',()=>{
    const no=evalDay(even);finish(no,'T03');seenNight(no,R);
    expect(sent(no)).toHaveLength(1);expect(sent(no)).not.toContain('T03');
    const yes=evalDay(even,[photo(16,'team')]);finish(yes,'T03');seenNight(yes,R);
    expect(sent(yes)).toEqual(['T03']);
  });
  it('표승재는 함께 끊은 컷이 있으면 그 이야기, 그 사람을 부르는 말로',()=>{
    const s=evalDay(even,[photo(9,'t01.cut','T01','T02')]);finish(s,'T03',9);seenNight(s,R);
    expect(sent(s)).toEqual(['T01.pair']);
    expect(JSON.stringify(s.chat!.threads.find(isSeenThread))).toContain('태건이 형이 저 보고');
  });
  it('평가를 보던 옛 저장 · 둘째 평가 · 데뷔 뒤에는 오지 않는다',()=>{
    for(const f of [(s:GameState)=>{delete s.opening!.evals![0]!.month!.staged},(s:GameState)=>{s.company.debutDay=20}]){
      const s=evalDay(even);f(s);act.evalStart(s);act.evalFirst(s,'T02');act.evalSkip(s);closeEval(s);seenNight(s,R);expect(sent(s)).toEqual([]);
    }
  });
});

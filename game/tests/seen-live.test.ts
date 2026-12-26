// DEC-372 직접 본 장면을 연습실 라이브 안에서 먼저: 고르는 규칙 · 저장은 그대로이고, 그 사람의 칸이 끝난 자리에서만 열리는지.
import {describe,expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft,type Job} from '../src/core/studio';
import {assignBlock} from '../src/core/week-blocks';
import {confirmWeek} from '../src/core/week-plan';
import {needsChoice} from '../src/core/week-auto';
import {tutPick} from '../src/core/tutscene';
import {confirmMorning,visitRooms} from '../src/core/morning-detail';
import {seenNight} from '../src/core/seen-night';
import {pendingSeen,seenView} from '../src/core/seen';
import {pendingLife} from '../src/core/life-night';
import {lineMs,liveParts,sceneSpot,type LivePart} from '../src/ui/practice-live';
import type {GameState} from '../src/core/model';

const pass=(s:GameState,at:'morning'|'night')=>{for(let i=0;i<40;i++){const t=tutPick(s,R,at);if(!t)break;if(t.choice&&!t.choice.picked)act.tut.choose(s,t.id,t.choice.options[0]!.id);if(!act.tut.done(s,t.id))break}};
const quiet=(s:GameState)=>{
  s.incidents=s.incidents.filter(i=>i.status!=='open');
  const was=s.phase;pass(s,'morning');s.phase='night';pass(s,'night');s.phase=was;
  if(needsChoice(s,R)==='morning'||s.chat)act.chat.decline(s);
};
/** 준희 · 태건은 보컬, 다른 방은 랩. 준희의 방을 찾아간 날의 밤 */
function night(day=14){
  const s=newStoryGame(3);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
  s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';
  s.calendar??={comebacks:[],day0Weekday:0} as never;s.firstWeek08={...(s.firstWeek08??{personal:[]}),free:true} as never;
  ensureHand(s,R);quiet(s);
  let w=draft(s,R);for(let b=0;b<4;b++)w=assignBlock(s,w,R,b,'duo').next;s.studio=w;
  expect(confirmWeek(s,draft(s,R),R,{daily:true})).toBe(true);
  s.studio=draft(s,R);
  const pair:Record<string,string>={T20:'T02',T02:'T20',T01:'T03',T03:'T01'};
  for(const j of [s.studio!.calendar![day%7],s.studio!.afternoons?.[day%7],...s.studio!.jobs])for(const x of j?[j,...(j.alongside??[])] as Job[]:[]){const id=x.members[0]!;x.approach=id==='T20'||id==='T02'?'vocal':'rap';if(x.duoSync)x.duoSync={...x.duoSync,with:pair[id]!}}
  quiet(s);const room=visitRooms(s,draft(s,R),R).findIndex(r=>r.ids.includes('T20'));
  expect(confirmMorning(s,R,room)).toBe('');
  for(let i=0;i<10&&(s.phase as string)!=='night';i++){quiet(s);act.week.run(s,()=>true,{morning:true})}
  quiet(s);seenNight(s,R);
  return s;
}
const part=(...people:string[])=>({people} as unknown as LivePart);

describe('직접 본 장면이 열리는 자리',()=>{
  it('두 사람이 함께 나온 마지막 칸 → 그 사람이 나온 마지막 칸 → 없으면 밤에',()=>{
    expect(sceneSpot([part('T20','T02'),part('T20')],{member:'T20',with:'T02'})).toBe(0);
    expect(sceneSpot([part('T20'),part('T20'),part('T01')],{member:'T20',with:'T02'})).toBe(1);
    expect(sceneSpot([part('T01')],{member:'T20',with:'T02'})).toBe(-1);
    expect(sceneSpot([],{member:'T20',with:'T02'})).toBe(-1);
  });
  it('짧은 줄도 읽을 시간이 있다',()=>{expect(lineMs('네.')).toBeGreaterThanOrEqual(1800);expect(lineMs('가'.repeat(80))).toBeGreaterThan(5000)});
  it('하루가 끝나면 밤의 규칙으로 고른 장면이 이미 있고, 라이브의 칸에서 열 수 있다',()=>{
    const s=night(),n=pendingSeen(s)!,parts=liveParts(s,new Set(),()=>true);
    expect(n).toBeTruthy();expect(sceneSpot(parts,n)).toBeGreaterThanOrEqual(0);
  });
  it('라이브에서 답하고 닫으면 밤에 다시 나오지 않고, 능력 · 관계는 바뀌지 않는다',()=>{
    const s=night(),was=JSON.stringify([s.members,s.company]),v=seenView(s)!;
    if(v.choices.length)expect(act.life.seenPick(s,0)).toBe(true);
    expect(act.life.seenClose(s)).toBe(true);seenNight(s,R);
    expect(pendingSeen(s)).toBeNull();expect(pendingLife(s)?.kind).not.toBe('seen');
    expect(JSON.stringify([s.members,s.company])).toBe(was);
    expect(s.seen!.days.filter(d=>d===s.day)).toHaveLength(1);
  });
  it('건너뛰면 아무것도 남지 않고 밤에 그대로 한 번',()=>{
    const s=night(),n=JSON.stringify(pendingSeen(s));seenNight(s,R);
    expect(JSON.stringify(pendingSeen(s))).toBe(n);expect(pendingLife(s)?.kind).toBe('seen');
  });
});

import { assigned, bookedDate, castingPlan, dates } from '../src/core/project-casting';
import { assignmentAt } from '../src/core/personal-settlement';
import { pairKey } from '../src/core/model';
import { expect,it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { buildMonthReport, chooseSettle, closeNotebook, chargeDaily } from '../src/core/notebook';
import { autoSubmit } from '../src/core/month-report';
import { depositStories } from '../src/core/review';
import { serialize, deserialize } from '../src/core/save';
import { bookProject } from '../src/core/personal-settlement';
import text from '../data/settlement-scenes.json';
import type { GameState } from '../src/core/model';

const ids=['T01','T02','T03','T20'];
function start(){
  const s=newGame(9,ids,R,F);
  s.company.debutDay=0;
  s.manager.xp.negotiate=99;
  return s;
}
function settle(s:GameState,month:number,paid:string[]){
  s.day=month*R.idol.monthDays-1;
  const rep=buildMonthReport(s,R,[])!;
  autoSubmit(s,R);
  for (const row of [...rep.sheets!].reverse()){
    row.share=paid.includes(row.member)?10000000:0;
    expect(depositStories(s,rep)).toEqual([]);
    expect(chooseSettle(s,row.member,'fix',R)).toBe(true);
  }
  return rep;
}
it('같은 달 첫 입금 6쌍 · 4개 트리오 · 전원, 역순 처리와 저장 후에도 동일',()=>{
  const titles=new Set();
  for(let i=1;i<16;i++){
    const who=ids.filter((_,n)=>i&(1<<n));
    if(who.length<2)continue;
    const s=start(),rep=settle(s,1,who);
    const stories=depositStories(s,rep);
    expect(stories).toHaveLength(1);
    expect(stories[0]?.lines).toEqual(text.together[who.join('+') as keyof typeof text.together]);
    titles.add(stories[0]?.lines[0]);
    const loaded=deserialize(serialize(s));
    expect(depositStories(loaded,loaded.reports![0]!)).toEqual(stories);
    closeNotebook(s,R);
    expect(depositStories(s,settle(s,2,who))).toEqual([]);
  }
  expect(titles.size).toBe(11);
});
it.each(ids)('나중에 받은 한 명의 대사와 마지막 한 명 대사를 구분한다 · %s',id=>{
  const s=start(),others=ids.filter(k=>k!==id);
  settle(s,1,others);
  closeNotebook(s,R);
  const rep=settle(s,2,ids);
  expect(depositStories(s,rep)[0]?.lines).toEqual(text.last[id as keyof typeof text.last]);
  const b=start();
  settle(b,1,others.slice(0,1));
  closeNotebook(b,R);
  expect(depositStories(b,settle(b,2,[id]))[0]?.lines).toEqual(text.next[id as keyof typeof text.next]);
});
it('한 명이 먼저 받고 다음 달 셋이 함께 받으면 트리오와 전원 마감 장면이 모두 열린다',()=>{
  const s=start();
  settle(s,1,['T01']);
  closeNotebook(s,R);
  const rep=settle(s,2,ids);
  expect(depositStories(s,rep).map(t=>t.lines)).toEqual([text.together['T02+T03+T20'],text.complete]);
});

it('희망 멤버 연속 배정 → 지원자 개인 톡 → 바로 다음 기회에 두 사람의 관계 회복',()=>{
  const s=start();
  settle(s,1,ids);
  expect(bookProject(s,1,'T03')).toBe(true);
  closeNotebook(s,R);
  settle(s,2,ids);
  const key=pairKey('T03','T20');
  const pair=s.rel.pairs[key]!;
  const initial=pair.crack;
  const before=s.rel.mgr.T20!.rapport;
  expect(castingPlan(s,2,'acting','T03')).toMatchObject({action:'repeat',peer:'T20'});
  expect(bookProject(s,2,'T03')).toBe(true);
  expect(pair.crack).toBeGreaterThan(initial);
  expect(s.rel.mgr.T20!.rapport).toBeLessThan(before);
  expect(s.inbox.at(-1)).toMatchObject({channel:'dm',from:'T20'});
  expect(bookProject(s,2,'T20')).toBe(false);
  closeNotebook(s,R);
  settle(s,3,ids);
  expect(assigned(s,3,'T03')).toBe(2);
  expect(castingPlan(s,3,'editing','T20').action).toBe('return');
  const combi=pair.combi;
  expect(bookProject(s,3,'T20')).toBe(true);
  expect(pair.crack).toBe(initial);
  expect(pair.combi).toBeGreaterThan(combi);
  expect(s.inbox.at(-1)).toMatchObject({channel:'dm',from:'T20',text:expect.stringContaining('직접')});
});
it('건너뛴 달은 연속 배정이나 기회 박탈로 세지 않는다',()=>{
  const s=start();
  settle(s,1,ids);
  bookProject(s,1,'T03');
  closeNotebook(s,R);
  settle(s,2,ids);
  closeNotebook(s,R);
  settle(s,3,ids);
  expect(castingPlan(s,3,'editing','T03').action).toBe('regular');
  expect(assigned(s,3,'T03')).toBe(1);
});
it.each(dates)('참여일 %i일 저장 복원, 완료 메시지는 한 번뿐이며 당일 이중 지급 없음',day=>{
  const s=start();
  settle(s,1,ids);
  const count=s.processed.length;
  expect(bookProject(s,1,'T03',-1)).toBe(false);
  expect(s.processed.length).toBe(count);
  expect(bookProject(s,1,'T01',day)).toBe(true);
  closeNotebook(s,R);
  const loaded=deserialize(serialize(s));
  expect(bookedDate(loaded,1)).toBe(day);
  loaded.day=R.idol.monthDays+day-1;
  expect(assignmentAt(loaded,loaded.day-1)).toBeUndefined();
  expect(assignmentAt(loaded,loaded.day)).toMatchObject({id:'advert',member:'T01'});
  chargeDaily(loaded,R);
  chargeDaily(loaded,R);
  expect(loaded.inbox.filter(x=>x.id.startsWith('personal:work:'))).toHaveLength(1);
  expect(Object.keys(loaded.ledger!.in).filter(k=>k.includes('개인 활동'))).toHaveLength(0);
  const rep=settle(loaded,2,ids);
  expect(rep.book.in['개인 활동 · 개인 광고 · 룩북 모델']).toBe(600000);
});

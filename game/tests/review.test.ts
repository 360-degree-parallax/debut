import { expect, it } from 'vitest';
import { cashSummary, movePick, recordReview, reviewScenes } from '../src/core/review';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { buildMonthReport, chooseSettle } from '../src/core/notebook';
import { deserialize, serialize } from '../src/core/save';
import type { ReportPick, SettleSheet } from '../src/core/model';

it('포장한 문장은 순서를 바꿔도 그대로 따라간다', () => {
  const list:ReportPick[] = [{kind:'money',way:'plain'},{kind:'member',way:'spin'}];
  expect(movePick(list,1,-1)).toEqual([list[1],list[0]]);
  expect(movePick(list,0,1)[0]?.way).toBe('spin');
  expect(movePick(list,0,-1)).toBe(list);
  expect(list[0]?.kind).toBe('money');
});

it('장부의 입출금은 같은 눈금으로 표시하고 빈 달도 처리한다', () => {
  const book = {in:{},out:{},start:0,end:0,days:1};
  expect(cashSummary(book)).toEqual({income:0,expense:0,max:1,net:0});
  expect(cashSummary({...book,in:{a:8,b:2},out:{a:12}})).toEqual({income:10,expense:12,max:12,net:-2});
});

const row = (member:string, result:number, done=true): SettleSheet => ({
  member,done,result,paid:done?Math.max(0,result):0,choice:null,notes:[],deductions:[],share:0,carried:0,revenue:0
});
it('데뷔 전에는 정산 장면이 없고 첫 적자와 첫 입금은 서로 다른 달에 가능하다', () => {
  const s = {processed:[] as string[]};
  recordReview(s,{month:1,sheets:null});
  expect(s.processed).toHaveLength(0);
  recordReview(s,{month:2,sheets:[row('a',-10)]});
  recordReview(s,{month:3,sheets:[row('a',20)]});
  recordReview(s,{month:4,sheets:[row('a',5)]});
  expect(reviewScenes(s,2).map(e=>e.key)).toEqual(['first','minus']);
  expect(reviewScenes(s,3).map(e=>e.key)).toEqual(['paid']);
  expect(reviewScenes(s,4)).toEqual([]);
});

it.each([0,10])('미결 상태에서 선행 흑자를 단정하지 않는다 · 두 번째 지급액 %i', amount=>{
  const s = {processed:[] as string[]};
  const rep = {month:1,sheets:[row('a',10),row('b',amount,false)]};
  recordReview(s,rep);
  expect(reviewScenes(s,1).map(e=>e.key)).not.toContain('ahead');
  rep.sheets[1]=row('b',amount);
  recordReview(s,rep);
  expect(reviewScenes(s,1).some(e=>e.key==='ahead')).toBe(!amount);
});

it('공제 수정으로 첫 입금이 생기면 불러온 뒤에도 장면과 잔고가 중복되지 않는다',()=>{
  const s=newGame(9,F.memberIds,R,F);
  s.day=R.idol.monthDays-1;
  s.company.debutDay=0;
  s.manager.xp.negotiate=99;
  const rep=buildMonthReport(s,R,[])!;
  const sh=rep.sheets![0]!;
  sh.share=sh.deductions.reduce((sum,d)=>sum+d.amount,0);
  expect(chooseSettle(s,sh.member,'fix',R)).toBe(true);
  expect(sh.paid).toBeGreaterThan(0);
  const loaded=deserialize(serialize(s));
  expect(chooseSettle(loaded,sh.member,'fix',R)).toBe(false);
  expect(loaded.company.balance).toBe(s.company.balance);
  expect(reviewScenes(loaded,rep.month).map(e=>e.key)).toEqual(expect.arrayContaining(['first','fix','paid']));
});

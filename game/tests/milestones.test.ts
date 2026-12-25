import { expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { buildMonthReport, chooseSettle, closeNotebook } from '../src/core/notebook';
import { autoSubmit } from '../src/core/month-report';
import { ensureLedger } from '../src/core/ledger';
import { ensureActivity, fansOf } from '../src/core/activity';
import { serialize, deserialize } from '../src/core/save';
import { fanNotice, fanTotal, firstDepositScene, rookieWin } from '../src/ui/milestones';

const ids=['T01','T02','T03','T20'];
it('팬 합계 첫 돌파만 알림. 저장 복원과 재돌파 제외',()=>{
  const s=newGame(9,ids,R,F);
  s.company.debutDay=0;
  const a=ensureActivity(s,R,F)!;
  const {core,light}=fansOf(a,s,R);
  expect(fanTotal(s,R)).toBe(core+light);
  expect(fanNotice(s,9999,10000)).toBe(true);
  expect(fanNotice(deserialize(serialize(s)),9990,10019)).toBe(false);
  const old=newGame(7,ids,R,F);
  expect(fanNotice(old,10019,10019)).toBe(false);
  expect(fanNotice(old,9999,10019)).toBe(false);
});

it('V 어워즈 신인상은 실제 수상만. 구 저장과 복수 수상 지원',()=>{
  const a={year:1,day:360,award:'V 어워즈',prize:'신인상',seen:false,lines:[]};
  expect(rookieWin([a])?.prize).toBe('신인상');
  expect(rookieWin([{...a,prizes:['인기상','신인상']}])?.award).toBe(a.award);
  expect(rookieWin([{...a,prize:null},{...a,seen:true},{...a,award:'한빛 가요제'},{...a,prize:'인기상'}])).toBeUndefined();
});

it('정산 확정 후만 개인을 보여주고 마지막 달은 전원과 기존 LINK 한 건만 표시',()=>{
  const s=newGame(9,ids,R,F);
  s.company.debutDay=0;
  s.manager.xp.negotiate=99;
  const scenes=[];
  for(let n=1;n<=9;n++){
    s.day=n*R.idol.monthDays-1;
    ensureLedger(s).in['앨범']=3300000;
    const rep=buildMonthReport(s,R,[])!;
    autoSubmit(s,R);
    for(const id of ids){
      expect(firstDepositScene(s,rep)).toBeUndefined();
      chooseSettle(s,id,'fix',R);
    }
    const before=serialize(s);
    const scene=firstDepositScene(s,rep);
    if(scene) scenes.push(scene);
    expect(firstDepositScene(s,rep)).toEqual(scene);
    expect(serialize(s)).toBe(before);
    closeNotebook(s,R);
  }
  expect(scenes.map(x=>x.cast.map(m=>m.id))).toEqual([['T03'],['T01'],['T20'],ids]);
  expect(scenes.filter(x=>x.message).map(x=>x.message)).toEqual(s.inbox.filter(m=>m.id.endsWith(':settle:team')).map(m=>m.text));
  for (const x of scenes.slice(0,3)) expect(x.cast[0]?.dm).toBeTruthy();
  expect(scenes[3]?.cast.every(m=>!m.dm)).toBe(true);
  expect(scenes[3]?.message).toBeTruthy();
  // DEC-322: 금액은 그달에 처음 받은 사람만, 각자의 장에 쓸 톡과 단체 톡의 보낸 사람이 있음
  for (const x of scenes.slice(0,3)) expect(x.cast[0]?.amount).toBeGreaterThan(0);
  expect(scenes[3]?.cast.filter(m=>m.amount!==undefined).length).toBeGreaterThan(0);
  expect(scenes.every(x=>x.cast.every(m=>m.chat))).toBe(true);
  expect(ids).toContain(scenes[3]?.from);
});

import { describe, it, expect, afterEach } from 'vitest';
import { ACT_DATA, ensureActivity, replyAward, awardAnswer, type AwardResult } from '../src/core/activity';
import { LIFE_TEXT } from '../src/core/life';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { deserialize, serialize } from '../src/core/save';
import { DB } from '../src/core/stat';
import { nextLook } from '../src/core/stage-day';
import { dates } from '../src/core/project-casting';
import { bookProject, castingMail, skipConflict, expireConflicts } from '../src/core/personal-settlement';
import { buildMonthReport, chooseSettle } from '../src/core/notebook';
import { autoSubmit } from '../src/core/month-report';

const ids = ['T01','T02','T03','T20'];
const game = () => {
  const s = newGame(7, ids, R, F);
  s.company.debutDay = 0;
  s.calendar = { comebacks: [200], day0Weekday: 0 };
  return s;
};
const marks = DB.marks;
afterEach(() => { DB.marks = marks; });
function reward(key: string, ans: string) {
  DB.marks = { ...DB.marks, [key]: { fx: { [ans]: [{ who:'team', stat:'popularity', op:'+', a:1 }] } } };
}

describe('실제 선택만 한 번 반영', () => {
  it('첫 방송 재생 타이머 중복과 연타는 답을 추가하지 않는다', () => {
    const s = game();
    ensureActivity(s,R)!.today = {day:s.day,step:'lookAsk'} as never;
    const start = s.group.popularity;
    reward('END/last-look#main', 'again');
    reward('END/last-look#later', 'home');
    for (const step of ['lookAsk','lookReplay','lookLater'] as const) {
      nextLook(s,step); nextLook(s,step);
      expect(s.group.popularity).toBe(start + (step === 'lookLater' ? 2 : 1));
    }
  });
  for (const festival of ACT_DATA.awards) for (const [i,beat] of ['rookie','popular','main','none'].entries()) {
    it.each([0,1])(festival.id+' '+beat+' %i 재접속·다른 답 중복 방지', answer => {
      const s = game();
      const prize = LIFE_TEXT.awards.kinds[i] ?? null;
      const row: AwardResult = {award:festival.name,day:351,year:0,seen:false,prize,nominee:true};
      ensureActivity(s,R)!.awards.push(row);
      const key = 'PRIZE/'+festival.id+'#'+beat;
      reward(key,String(answer));
      const start = s.group.popularity;
      expect(replyAward(s,R,row,prize,answer)).toBe(true);
      expect(s.story?.seen[key+'='+answer]).toBe(s.day);
      const next = deserialize(serialize(s));
      expect(awardAnswer(next,row,prize)).toBe(answer);
      expect(replyAward(next,R,row,prize,1-answer)).toBe(false);
      expect(next.group.popularity).toBe(start+1);
    });
  }
  it('복수 수상은 상마다 한 번, 짧은 미후보 화면은 답이 없다', () => {
    const s=game();
    const prizes=LIFE_TEXT.awards.kinds.slice(0,2);
    const row: AwardResult = {award:ACT_DATA.awards[0]!.name,day:351,year:0,seen:false,prize:prizes[0]!,prizes};
    ensureActivity(s,R)!.awards.push(row);
    expect(prizes.map(p=>replyAward(s,R,row,p,1))).toEqual([true,true]);
    expect(replyAward(s,R,row,null,1)).toBe(false);
    const none={...row,year:1,prize:null,prizes:[],nominee:false};
    s.activity!.awards.push(none);
    expect(replyAward(s,R,none,null,1)).toBe(false);
  });
});
function inbox(practice:boolean) {
  const s=game();
  s.day=R.idol.monthDays-1;
  buildMonthReport(s,R,[]);
  autoSubmit(s,R);
  for(const id of ids) chooseSettle(s,id,'fix',R);
  expect(castingMail(s)?.open).toBe(true);
  s.hand={day:R.idol.monthDays+dates[0]!-1,seq:0,cards:[],rerolls:0,played:{},slots:{am:practice?{type:'practice'}:{type:'fixed',task:'x',approach:'a',members:[],time:'',label:''},pm:null}};
  return s;
}
describe('개인 활동 충돌',()=>{
  for(const practice of [true,false]) {
    const beat=practice?'free':'hard';
    const skip=practice?'keep':'cancel';
    const take=practice?'swap':'move';
    const key='SOLO/conflict#'+beat;
    it(skip+'는 취소할 때가 아닌 제안 만료 때 한 번',()=>{
      const s=inbox(practice);
      reward(key,skip);
      const start=s.group.popularity;
      for(let i=0;i<2;i++) expect(skipConflict(s,1,'T01',dates[0]!,false)).toBe(true);
      expireConflicts(s,R);
      expect(s.group.popularity).toBe(start);
      s.day=castingMail(s)!.until;
      expireConflicts(s,R); expireConflicts(s,R);
      expect(s.group.popularity).toBe(start+1);
      expect(s.story?.seen[key+'='+skip]).toBe(s.day);
    });
    it(take+' 확정하면 취소했던 답은 만료 때도 지급하지 않는다',()=>{
      const s=inbox(practice);
      reward(key,take);
      const start=s.group.popularity;
      expect(skipConflict(s,1,'T01',dates[0]!,false)).toBe(true);
      const book=()=>bookProject(s,1,'T01',dates[practice?0:1]!,false,false,practice?undefined:dates[0]);
      expect(book()).toBe(true);
      expect(book()).toBe(false);
      expect(s.story?.seen[key+'='+take]).toBe(s.day);
      s.day=castingMail(s)!.until;
      expireConflicts(s,R);
      expect(s.story?.seen[key+'='+skip]).toBeUndefined();
      expect(s.group.popularity).toBe(start+1);
    });
  }
});

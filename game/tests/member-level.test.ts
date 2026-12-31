import { expect,it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { castRoute, finishPrologue, newOpeningGame, signCandidate, skipTips } from '../src/core/opening';
import { catchUp, contractBlock, levelOf, prepareCandidate, rivalLevel, settleLevels, teamLevel } from '../src/core/member-level';
import { joinMember, newGame, removeMember } from '../src/core/setup';
import { serialize,deserialize } from '../src/core/save';
import { SKILLS } from '../src/core/model';

const fresh=()=>newGame(108,['T01','T02','T03','T20','T04','T08'],R,F);
it('첫 팀 1, 모든 성장 상한 100, 상위 네 명 평균과 라이벌 반올림',()=>{
  const s=fresh();
  expect(s.members.every(m=>levelOf(m)===1 && SKILLS.every(k=>m.potential.ceiling[k]===100))).toBe(true);
  s.members.forEach((m,i)=>m.progress!.level=[42,40,39,39,30,28][i]!);
  expect(teamLevel(s)).toBe(40);
  expect(rivalLevel(s,5)).toBe(42);
  expect([4,5,10,15,20].map(catchUp)).toEqual([1,1.2,1.5,1.8,2]);
});
it('실력 상승 정산, 재정산 및 복구 중복 방지, 재합류와 이전 저장',()=>{
  const s=fresh(),m=s.members[0]!;
  m.skills.vocal+=5;
  settleLevels(s);
  expect(levelOf(m)).toBe(2);
  m.skills.vocal-=5; settleLevels(s);
  m.skills.vocal+=5; settleLevels(s);
  expect(levelOf(m)).toBe(2);
  removeMember(s,m.id);
  const copy=deserialize(serialize(s));
  joinMember(copy,fresh().members[0]!,R,F);
  expect(copy.members.at(-1)!.progress).toEqual(m.progress);
  // 기존 저장의 첫 담당팀 원래 실력표(총 127)에 5점 성장한 경우
  Object.assign(m.skills,R.opening.fixed4Start.T01);
  m.skills.vocal+=5;
  delete m.progress;
  m.potential.ceiling.vocal=65;
  const legacy=deserialize(serialize({...s,members:[m]})).members[0]!;
  expect(legacy.skills).toEqual(m.skills);
  expect(legacy.potential.ceiling.vocal).toBe(100);
  expect(levelOf(legacy)).toBe(2);
});
it('첫 등장 견적 고정, 잔고가 모자라면 보존, 한 번만 청구',()=>{
  const s=newOpeningGame(20,R,F,'fixed4');
  finishPrologue(s,'한결','f','nerve',R,F);
  skipTips(s);
  delete s.opening!.flow; // 보충 캐스팅은 다섯 자리 판에만 있다
  removeMember(s,'T20');
  for(const m of s.members)m.progress!.level=50;
  const c=castRoute(s,'street',R,F)[0]!.member;
  const x=deserialize(serialize(s));
  expect(x.opening!.offers[0]!.member).toEqual(c);
  const q=c.quote!;
  expect(q.reference).toBe(50);
  expect(levelOf(c)).toBe(Math.round(50*(100+q.career+q.roll)/100));
  x.company.trust=100;
  x.company.balance=q.fee-1;
  expect(signCandidate(x,c.id,R,F)).toBe('잔고');
  x.company.balance++;
  expect(signCandidate(x,c.id,R,F)).toBeNull();
  expect(signCandidate(x,c.id,R,F)).toBe('없는 후보');
  expect(x.company.balance).toBe(0);
  expect(teamLevel(x,true)).toBeLessThanOrEqual(50);
});
it('고레벨 계약 신임, 100 상한, 능력치 범위',()=>{
  const s=fresh(),m=s.members.pop()!;
  for(const a of s.members)a.progress!.level=40;
  for(let i=0;i<100;i++){
    const n=structuredClone(m);
    prepareCandidate(s,n,i);
    if(n.quote!.trust){
      expect(contractBlock(s,n)).toBe('신임');
      s.members.forEach(x=>x.progress!.level=100);
      prepareCandidate(s,m,1);
      expect(levelOf(m)).toBe(100);
      expect(SKILLS.every(k=>m.skills[k]<=100)).toBe(true);
      return;
    }
  }
  throw Error('고레벨 계약 누락');
});

it('이벤트 조건만 읽기 가능하고 멤버 이탈 후에는 값 없음',async()=>{
  const {read,write}=await import('../src/core/stat');
  const s=fresh();
  expect(read(s,'team','teamLevel')).toBe(1);
  expect(read(s,'T01','memberXp')).toBe(0);
  expect(write(s,R,'T01','memberLevel',99)).toBe(0);
  expect(read(s,'T01','memberLevel')).toBe(1);
  removeMember(s,'T01');
  expect(read(s,'T01','memberLevel')).toBeUndefined();
});

it('후발 합류 경험치 두 배, 상한 도달 시 잔여 경험치 없음',()=>{
  const s=fresh();
  for(const x of s.members)x.progress!.level=60;
  const m=s.members[0]!;
  m.progress!.level=40;
  m.skills.vocal+=5;
  settleLevels(s);
  expect(m.progress!.level).toBe(42);
  m.progress!.level=99;
  m.skills.dance+=7;
  settleLevels(s);
  expect(m.progress).toMatchObject({level:100,xp:0});
});

it('24명 × 5개 기준 레벨 × 11개 시드에서 후보 재현성과 경력 범위를 지킨다',async()=>{
  const {castMember,ROSTER}=await import('../src/core/setup');
  const {Rng}=await import('../src/core/rng');
  const {careerPercent}=await import('../src/core/member-level');
  expect(new Set(Object.keys(careerPercent))).toEqual(new Set(ROSTER.map(x=>x.id)));
  const s=fresh();
  for(const ref of [1,10,30,50,100]){
    for(const m of s.members)m.progress!.level=ref;
    for(const row of ROSTER)for(let seed=1;seed<=11;seed++){
      const m=castMember(row,new Rng(seed),R,F);
      const copy=structuredClone(m);
      expect(levelOf(m)).toBe(1);
      prepareCandidate(s,m,seed);
      prepareCandidate(s,copy,seed);
      expect(copy).toEqual(m);
      expect(Math.abs(m.quote!.roll)).toBeLessThanOrEqual(5);
      expect(levelOf(m)).toBe(Math.min(100,Math.max(1,Math.round(ref*(100+careerPercent[row.id]!+m.quote!.roll)/100))));
      expect(SKILLS.every(k=>m.skills[k]>=0 && m.skills[k]<=100)).toBe(true);
    }
  }
});

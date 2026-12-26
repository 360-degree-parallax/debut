// DEC-196 주간 일정 예상(성공 가정 · 순서대로 · 밤 회복) · 인기 눈금 제안 · 숏폼 촬영 인기.
import {crowdBand} from '../src/core/crowd';
import {expect,it} from 'vitest';
import {act,newStoryGame,R,F} from '../src/game';
import {ensureHand,reroll,blockOfferTask} from '../src/core/hand';
import {SKILLS} from '../src/core/model';
import {draft,proposals} from '../src/core/studio';
import {previewWeek,evalAverage} from '../src/core/week-preview';
import {assignBlock,blockOptions} from '../src/core/week-blocks';
import {resolveTask} from '../src/core/tasks';
import {Rng} from '../src/core/rng';
import {serialize,deserialize} from '../src/core/save';

function setup(seed=3){
  const s=newStoryGame(seed);
  act.nameCompany(s,'일신기획');
  act.prologue(s,'한결','f','nerve');
  act.t4.done(s,true);
  act.t4.nameGroup(s,'테스트');
  act.t4.done(s,false);
  s.day=14;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';
  s.calendar??={comebacks:[],day0Weekday:0} as never;
  s.firstWeek08??={personal:[],free:true} as never;
  ensureHand(s,R);
  return s;
}
const fill=(s:ReturnType<typeof setup>,acts:string[])=>{
  let w=draft(s,R);
  acts.forEach((id,b)=>{const r=assignBlock(s,w,R,b,id);expect(r.error,id).toBe('');w=r.next});
  return w;
};

it('새 판의 인기는 첫 눈금보다 낮다',()=>{
  expect(newStoryGame(1).group.popularity).toBeLessThan(R.weekBlocks.milestones[0]!.at);
 for(let seed=1;seed<=30;seed++)expect(setup(seed).group.popularity).toBeLessThan(R.weekBlocks.milestones[0]!.at);
});

it('예상은 저장 상태와 편집본을 바꾸지 않고 난수를 쓰지 않는다',()=>{
  const s=setup(),w=fill(s,['live','letter','practice']);
  const before=JSON.stringify(s),plan=JSON.stringify(w);
  const a=previewWeek(s,w,R,F),b=previewWeek(s,w,R,F);
  expect(JSON.stringify(s)).toBe(before);
  expect(JSON.stringify(w)).toBe(plan);
  expect(a).toEqual(b);
});

it('앞 블록의 결과가 뒤 블록에 이어지고 평가가 쓰는 평균으로 낸다',()=>{
  const s=setup(),w=fill(s,['live','live','live']),p=previewWeek(s,w,R,F);
  expect(p.now.average).toBe(evalAverage(s,R));
  const [a,b,c]=p.blocks;
  expect(a!.after.average).toBeGreaterThan(a!.before.average);
  expect(b!.before.average).toBe(a!.after.average);
  expect(c!.after.average).toBe(p.after.average);
  // 앞 칸이 지치게 한 만큼 뒤 블록의 시작 체력은 낮아지되 밤 회복이 들어감
  expect(b!.before.members[0]!.stamina).toBeGreaterThanOrEqual(a!.after.members[0]!.stamina);
});

it('예상 결과에는 성장 한계 · 확률이 없다',()=>{
  const s=setup(),p=previewWeek(s,fill(s,['practice','joint','letter']),R,F);
  expect(JSON.stringify(p)).not.toMatch(/ceiling|potential|chance|target/);
});

it('숏폼 블록은 성공하면 데뷔 전 인기를 멤버 · 칸마다 올리고, 다른 길의 카메라 연습은 올리지 않는다',()=>{
  const s=setup(),w=fill(s,['camera','dorm','dorm']);
  const p=previewWeek(s,w,R,F);
  // 멤버마다 한 업무로 찍지만 넷을 합친 반나절이 활동 한 번의 폭(DEC-411). 오전 · 오후 두 번
  const half=crowdBand(R.weekBlocks.shortformPopularity*s.members.length,R),rise=p.blocks[0]!.after.popularity-p.blocks[0]!.before.popularity;
  expect(rise).toBeCloseTo(half*2,5);
  const order={uid:'x',task:'train_variety',approach:'camera',members:[s.members[0]!.id]};
  const pop=(x:object)=>resolveTask(structuredClone(s),{...order,...x},600,new Rng(1),R,'success').event.deltas.filter(d=>d.kind==='group'&&d.key==='popularity');
  expect(pop({})).toEqual([]);
  expect(pop({shortform:true})).toHaveLength(1);
  const d=structuredClone(s);d.company.debutDay=1;
  expect(resolveTask(d,{...order,shortform:true},600,new Rng(1),R,'success').event.deltas.some(x=>x.kind==='group'&&x.key==='popularity')).toBe(false);
});

it('인기 6 · 12를 처음 넘기면 제안이 한 번씩 들어오고, 다시 뽑기에 안 밀리며, 지나가면 다시 주지 않는다',()=>{
  const s=setup();
  const offers=(task:string)=>s.hand!.cards.filter(c=>c.task===task&&c.milestone);
  expect(offers('field_shoot')).toHaveLength(0);
  s.group.popularity=6;s.day++;ensureHand(s,R);
  expect(offers('field_shoot')).toHaveLength(1);
  expect(offers('field_escort')).toHaveLength(0);
  expect(proposals(s,R).some(o=>o.job.task==='field_shoot'&&!!o.job.approach)).toBe(true);
  expect(blockOfferTask(R,'field_shoot')).toBe(true);
  // 눈금 제안이 있으면 열리는 날 전이라도 카드가 보이고 넣을 수 있음
  expect(blockOptions(s,draft(s,R),R,2).some(o=>o.act.id==='photo'&&!o.error)).toBe(true);
  reroll(s,R);
  expect(offers('field_shoot')).toHaveLength(1);
  s.group.popularity=12.5;s.day++;ensureHand(s,R);
  expect(offers('field_escort')).toHaveLength(1);
  expect(offers('field_escort')[0]!.members).toHaveLength(1);
  expect(s.hand!.milestones).toEqual([6,12]);
  const back=deserialize(serialize(s));
  expect(back.hand!.milestones).toEqual([6,12]);
  s.day+=30;ensureHand(s,R);s.day++;ensureHand(s,R);
  expect(offers('field_shoot')).toHaveLength(0);
});

it('데뷔 뒤에는 눈금 제안이 없고 인기 데뷔 기준도 없다',()=>{
  const s=setup();s.company.debutDay=10;s.group.popularity=40;s.day++;ensureHand(s,R);
  expect(s.hand!.cards.some(c=>c.milestone)).toBe(false);
});

it('예상은 성장 한계에서 끊지 않아, 한계가 드러나지 않는다(실제 반영은 한계를 지킴)',()=>{
 const s=setup();
 const w=draft(s,R);
 const job={task:'train_solo',approach:'dance',members:[s.members[0]!.id]};
 // 참관 +40이 없어진 뒤(DEC-340)로 보통 연습 한 번은 한계를 넘지 못한다. 성장 속도를 키워 끊지 않는지만 본다.
 const fast={...R,growth:{...R.growth,basePerSlot:R.growth.basePerSlot*1000}} as typeof R;
 w.calendar={0:job};w.afternoons={};w.jobs=[job];
 for(const m of s.members)for(const k of SKILLS)m.potential.ceiling[k]=m.skills[k]+0.01;
 const p=previewWeek(s,w,fast,F);
 const over=p.after.members.some((m,i)=>SKILLS.some(k=>m.skills[k]>s.members[i]!.potential.ceiling[k]));
 expect(over).toBe(true);
});

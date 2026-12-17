import {addMemory} from '../src/core/memory';
import type {Line} from '../src/ui/home-room';
import {expect,it} from 'vitest';
import {act,newStoryGame,F,R} from '../src/game';
import {beginWeek08} from '../src/core/first-week08';
import {draft,launch} from '../src/core/studio';
import {saveEdit} from '../src/core/week-plan';
import {preflight} from '../src/core/preflight';
import {ensureHand} from '../src/core/hand';
import {pairKey} from '../src/core/model';
import {conversation,firstPlan,solo,exchange,cast,readiness,yesterday} from '../src/ui/home-room';

function story(){
 const s=newStoryGame(12345);
 act.tut.gender(s,'f');act.tut.choose(s,'d1.pro-b','nerve');act.tut.finishPrologue(s);
 beginWeek08(s,F,'B');
 act.t4.next(s);act.tut.nameManager(s,'한결');act.t4.done(s,false);act.t4.nameGroup(s,'온새미');
 act.tut.done(s,'d1.named');act.tut.choose(s,'d1.greet','B');act.t4.done(s,false);
 ensureHand(s,R);
 return s;
}
it('추천만 열어서는 편성되지 않고, 저장과 시작은 한 번씩만 가능하다',()=>{
 const s=story(),w=draft(s,R),next=firstPlan(s,R)!;
 expect(next.jobs.map(j=>j.half)).toEqual(['am','pm']);
 expect(draft(s,R).jobs).toEqual([]);
 expect(saveEdit(s,w,next,R)).toBeFalsy();
 expect(firstPlan(s,R)).toBeUndefined();
 const saved=draft(s,R);
 expect(preflight(s,saved,R).reason).toBeFalsy();
 expect(launch(s,saved,R,true)).toBe(true);
 expect(firstPlan(s,R)).toBeUndefined();
});
it('세 단계에서 네 사람이 각각 매니저에게 다르게 말을 건다',()=>{
 const s=story();
 for(const id of cast){
   const variants=[0,1,2].map(level=>{
     const v=[40,50,60][level]!; // 점수 40 · 50 · 60 → 관계 단계 0 · 1 · 2(DEC-176 식, 경계 45 · 55 · 65)
     Object.assign(s.rel.mgr[id]!,{chemi:v,rapport:v,guard:100-v});
     delete s.rel.mgr[id]!.stage;
     return solo(s,id,R)[1];
   });
   expect(new Set(variants).size).toBe(3);
 }
});
it('여섯 조합에서 같은 두 사람이 관계에 따라 다른 대화를 한다',()=>{
 const s=story(),pairs=new Set<string>();
 for(let i=0;i<6;i++){
   const turns=exchange(s,i,R);
   const key=pairKey(turns[0]![0],turns[1]![0]);pairs.add(key);
   const rel=s.rel.pairs[key]!;
   const variants=[[false,false],[false,true],[true,true]].map(([combi,battle])=>{
     rel.high={combi:!!combi,battle:!!battle};
     const next=exchange(s,i,R);
     expect(next.map(x=>x[0])).toEqual(turns.map(x=>x[0]));
     return next.map(x=>x[1]).join('/');
   });
   expect(new Set(variants).size).toBe(3);
 }
 expect(pairs.size).toBe(6);
});
it('준희의 촬영, 관찰과 미선택, 다음날 자료 선택을 구분한다',()=>{
 const s=story();s.day=1;
 expect(yesterday(s)).toEqual([]);
 s.firstWeek08!.practiceAnswer='yes';
 expect(conversation(s,R)[0]![1]).toContain('영상');
 s.firstWeek08!.practiceAnswer='no';
 expect(yesterday(s)[0]![1]).not.toContain('영상');
 s.day=2;expect(yesterday(s)).toEqual([]);
 s.firstWeek08!.reference='full';expect(yesterday(s)[0]![1]).toContain('발');
 s.firstWeek08!.reference='face';expect(yesterday(s)[0]![1]).toContain('얼굴');
 s.day=3;s.firstWeek08!.video=false;expect(yesterday(s)).toEqual([]);
 s.firstWeek08!.video=true;expect(yesterday(s)[0]![1]).toContain('넷');
 s.day++;expect(yesterday(s)).toEqual([]);
});
it('실제 이행한 사진 약속만 하루 동안 기억한다',()=>{
 const s=story();s.day=9;
 const link='fandom:link:test:T02:photo',key='appointment:8:photo:'+link;
 s.processed.push('answered:'+link,key,'cancel:'+key);
 expect(yesterday(s)).toEqual([]);
 s.processed.pop();s.processed.push('keep:'+key);
 expect(yesterday(s)[0]?.[0]).toBe('T02');
 s.day++;expect(yesterday(s)).toEqual([]);
});
it('대사와 준비도는 저장 상태를 바꾸지 않고 참여 실적을 중복 계산하지 않는다',()=>{
 const s=story();s.studio=draft(s,R);
 const receipt={parallel:{},minutes:180,id:'1',day:0,title:'합동',grade:'success' as const,task:'train_team4',members:[...cast],note:''};
 s.studio.receipts.push(receipt,receipt);
 const before=structuredClone(s);
 conversation(s,R);expect(readiness(s,R)[3]?.value).toBe('1일');
 expect(s).toEqual(before);
 s.day=7;expect(readiness(s,R)[3]?.value).toBe('0일');
});

it('소울메이트 대화는 실제로 두 사람이 서로 도운 기록이 있을 때만 연다',()=>{
 const s=story();
 s.day=R.soulmate.mutualDays;
 for(let i=0;i<6;i++){
   const [[a],[b]]=exchange(s,i,R) as [Line,Line];
   const rel=s.rel.pairs[pairKey(a,b)]!;
   rel.high={combi:true,battle:false};
   rel.combi=R.soulmate.combiMin;
   const initial=exchange(s,i,R);
   for(let day=0;day<s.day;day++){
     for(const owner of [a,b])addMemory(s,'help-'+i+'-'+day,day,{owner,targets:[owner===a?b:a],targetType:'pair',tag:'상호_도움',importance:1});
   }
   expect(exchange(s,i,R)).not.toEqual(initial);
 }
});

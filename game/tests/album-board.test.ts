import {expect,it} from 'vitest';
import {newTestGame,R} from '../src/game';
import {openConceptMeeting,decideConcept,pickTitle} from '../src/core/concept';
import {editAlbum,approvedAlbum,visuals,sounds,themes,matches} from '../src/core/album-board';
import {deserialize,serialize} from '../src/core/save';

function setup(){
  const s=newTestGame(518);
  const m=openConceptMeeting(s,R,s.day+42,true)!;
  m.step='concept';
  const b=m.board!;
  const id=m.ceoPick;
  const original=b.originals[id]!;
  return {s,m,b,id,original};
}
it('기획안 세 장과 예산 추가안의 접근 범위',()=>{
  const {s,m,b}=setup();
  expect(m.cards).toHaveLength(3);
  expect(editAlbum(s,m.extra!)).toBeTruthy();
  expect(new Set(m.cards.map(id=>b.originals[id]!.visual)).size).toBe(3);
  expect(setup().b).toEqual(b);
  expect([themes.length,visuals.length,Object.keys(sounds).length]).toEqual([24,12,10]);
  for(const v of visuals)expect(matches(v)).toBe(true);
});
it('저장 후 앨범명과 하나의 변경만 채택하고 재확정은 무효',()=>{
  const {s,id,original}=setup();
  const a={...original,name:'파란 여름',theme:'불안'};
  expect(editAlbum(s,id,a)).toBeNull();
  const r=deserialize(serialize(s));
  expect(r.team!.meeting!.board!.active).toBe(id);
  expect(decideConcept(r,'push',id,R)).toBeNull();
  expect(approvedAlbum(r.team!.meeting!)).toEqual(a);
  expect(editAlbum(r,id,original)).toBeTruthy();
  expect(pickTitle(r,'mass',R)).toBeNull();
  expect(r.team!.plans.at(-1)?.album).toEqual(a);
  expect(pickTitle(r,'fan',R)).toBeTruthy();
  expect(r.team!.plans).toHaveLength(1);
});
it('수정 제한은 원안과 대조하고 잘못된 입력은 보존하지 않음',()=>{
  const {s,id,original}=setup();
  const old=serialize(s);
  for(const bad of [{name:' '},{name:'가'.repeat(25)},{sound:'toString'},{theme:'없음'},{visual:'없음'},{theme:'불안',sound:'발라드'}]){
    expect(editAlbum(s,id,{...original,...bad})).toBeTruthy();
    expect(serialize(s)).toEqual(old);
  }
});
for(const how of ['ceo','members'] as const)it(how+'에 위임하면 원안으로 결정',()=>{
  const {s,m,b}=setup();
  for(const id of m.cards)editAlbum(s,id,{...b.originals[id]!,name:'수정안'});
  decideConcept(s,how,null,R);
  expect(approvedAlbum(m)).toEqual(b.originals[m.chosen!]);
});
it('대표 선호안의 이미지 변경도 반려 가능하고 원안을 복구',()=>{
  const {s,m,id,original}=setup();
  editAlbum(s,id,{...original,name:'수정안',visual:original.visual==='청량'?'느와르':'청량'});
  const rules=structuredClone(R);
  for(const a of Object.values(rules.team.concept.accept))a.push=-5;
  decideConcept(s,'push',id,rules);
  expect(m.board?.rejected).toBe(true);
  expect(approvedAlbum(m)).toEqual(original);
});
it('기존 저장은 기존 콘셉트로 회의 완료',()=>{
  const {s,m,id}=setup();
  delete m.board;
  decideConcept(s,'push',id,R);
  expect(pickTitle(s,'mass',R)).toBeNull();
  expect(s.team!.plans[0]?.album).toBeUndefined();
});

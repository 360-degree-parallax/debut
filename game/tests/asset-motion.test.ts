import { expect, it } from 'vitest';
import { roomEffects } from '../src/ui/AssetMotion';
import { actions, eligiblePairs, fitting } from '../src/ui/StudioActions';
import { chooseCut, cuts } from '../src/core/pulsePhotos';
import { bibleEntry, ensureFeed, feedNight, reviewDraft, tasksView, pulseView } from '../src/core/feed';
import { newTestGame, R } from '../src/game';
const files=import.meta.glob('../public/{scene,first-takes,art/pulse,roster/pixel/fullbody}/**/*.webp');
const hasArt=(src:string)=>('../public/'+src) in files;

it('배경 12개 효과와 4명의 전신 행동 16개가 실제 원화를 쓴다',()=>{
  expect(Object.values(roomEffects).flat()).toHaveLength(12);
  for(const room of Object.keys(roomEffects))
    expect(hasArt('scene/'+(room==='cafe'?'ceo':'portrait')+'/'+room+'.webp')).toBe(true);
  expect(new Set(Object.values(actions).flat()).size).toBe(16);
  for(const id of Object.keys(actions)){
    expect(hasArt('roster/pixel/fullbody/'+id+'.webp')).toBe(true);
    expect(hasArt('first-takes/'+id+'.webp')).toBe(true);
  }
});
it('무료 연속 사진 8장이 원고·작성자와 일치하고 무료만 있는 동안 순서가 막히지 않는다',()=>{
  const live=cuts.filter(c=>c.frames);
  expect(live.flatMap(c=>c.frames)).toHaveLength(8);
  const history:string[]=[];
  for(const c of live){
    expect(c.paid).toBe(false);
    expect(bibleEntry(c.id)).toMatchObject({member:c.member,text:c.caption});
    for(const src of c.frames!)expect(hasArt(src),src).toBe(true);
    const shelf={count:9,history};
    expect(chooseCut(shelf,c.member,live,10)).toBe(c);
    history.push(c.id);
    expect(chooseCut(shelf,c.member,live,10)).toBeUndefined();
  }
});
it('첫 주 뒤 검수한 PULSE 사진만 발행 기록과 사진첩에 남긴다',()=>{
  const s=newTestGame(8);
  s.day=9;
  const fs=ensureFeed(s,R);
  fs.photoShelf={count:9,history:[]};
  feedNight(s,R);
  const draft=tasksView(s).find(t=>t.kind==='draft')!;
  expect(draft.cutId).toBeTruthy();
  expect(fs.photoShelf.history).toEqual([]);
  reviewDraft(s,R,draft.uid,'ok');
  expect(fs.photoShelf.history).toEqual([draft.cutId]);
  expect(pulseView(s,R).some(p=>p.cutId===draft.cutId)).toBe(true);
});

it('숙소에 실제로 쉬는 두 사람만 짝지으며 네 명이면 여섯 조합이다',()=>{
  const all=Object.keys(actions);
  expect(eligiblePairs([])).toHaveLength(0);
  expect(eligiblePairs(['T01','T04'])).toHaveLength(0);
  expect(eligiblePairs(['T20','T02'])).toEqual([['T02','T20','stretch','copy']]);
  const pairs=eligiblePairs(all);
  expect(new Set(pairs.map(([a,b])=>[a,b].sort().join())).size).toBe(6);
  expect(pairs.every(([a,b])=>String(a)!==String(b))).toBe(true);
  expect(Object.keys(fitting)).toEqual(all);
  expect(new Set(Object.values(fitting)).size).toBe(4);
  expect(hasArt('scene/portrait/monthly-stage.webp')).toBe(true);
});

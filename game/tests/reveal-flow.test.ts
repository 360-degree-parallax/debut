import {expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {applyEvent} from '../src/core/events';
import {IDOL_TYPES,GROWTH_TYPES} from '../src/core/idol';
import {RECORD_PHOTO} from '../src/core/first-takes';
import {toggleHeart} from '../src/core/gallery';
import {serialize,deserialize} from '../src/core/save';
import {reviewBadge,type Review} from '../src/ui/reveal-flow';
import {galleryItems} from '../src/ui/gallery-defs';

const empty={main:null,sub:null,growth:null};
const main=IDOL_TYPES[0]!.id;
const row:Review={member:'T20',before:empty,after:{...empty,main},note:null};
it('신규와 교체만 공개하며 유지와 순서 변경은 건너뛴다',()=>{
  expect(reviewBadge(row)?.name).toBe(IDOL_TYPES[0]!.name);
  expect(reviewBadge({...row,before:row.after})).toBeUndefined();
  expect(reviewBadge({...row,before:{...empty,sub:main}})).toBeUndefined();
  expect(reviewBadge({...row,before:row.after,after:{...empty,main:IDOL_TYPES[1]!.id}})?.name).toBe(IDOL_TYPES[1]!.name);
});
it('성장 배지와 최상위 유형을 구분한다',()=>{
  const growth=GROWTH_TYPES.find(t=>t.badge)!.id;
  expect(reviewBadge({...row,before:row.after,after:{main,sub:null,growth}})?.family).toBe('성장');
  expect(reviewBadge({...row,after:{...empty,main:IDOL_TYPES.find(t=>t.top)!.id}})?.top).toBe(true);
});
it('첫 녹음 시각과 사진첩 하트가 다음 녹음과 불러오기 뒤에도 유지된다',()=>{
  const s=newStoryGame(8);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');
  act.t4.done(s,true);act.t4.nameGroup(s,'연습');act.t4.done(s,false);
  const event={id:'take1',kind:'act_prep_record',day:3,minute:700,contacts:[],memories:[],deltas:[]};
  expect(s.gallery?.[RECORD_PHOTO]).toBeUndefined();
  applyEvent(s,event,R);
  toggleHeart(s,RECORD_PHOTO);
  applyEvent(s,{...event,id:'take2',day:5},R);
  const loaded=deserialize(serialize(s));
  expect(galleryItems(loaded,{kind:'heart'})).toMatchObject([{id:RECORD_PHOTO,title:'첫 녹음',at:5020,heart:true}]);
  loaded.members=loaded.members.filter(m=>m.id!=='T01');
  loaded.gallery={};
  applyEvent(loaded,{...event,id:'take3'},R);
  expect(loaded.gallery).toEqual({});
});

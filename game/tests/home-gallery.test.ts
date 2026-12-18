import {expect,it} from 'vitest';
import {act,newStoryGame} from '../src/game';
import {serialize,deserialize} from '../src/core/save';

function team() {
  const s=newStoryGame(8);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');
  act.t4.done(s,true);act.t4.nameGroup(s,'연습');act.t4.done(s,false);
  return s;
}
import {acquire,collectPractice,GROUP_SHOT,toggleHeart,restorePractice} from '../src/core/gallery';
import {setHomePhoto,homePhoto,galleryItems} from '../src/ui/gallery-defs';

it('네 명 합동 연습부터 단체 사진을 한 번 소장하고, 선택은 저장별로 유지',()=>{
  const s=team();
  expect(collectPractice(s,'train_solo',1)).toBe(false);
  expect(galleryItems(s)).toEqual([]);
  expect(setHomePhoto(s,'record:T01')).toBe(false);
  expect(collectPractice(s,'train_team4',2)).toBe(true);
  expect(collectPractice(s,'practice_group',3)).toBe(false);
  expect(galleryItems(s,{kind:'group'})[0]).toMatchObject({id:GROUP_SHOT,at:2,image:'art/story/w1-10-vn.webp'});
  expect(setHomePhoto(s,GROUP_SHOT)).toBe(true);
  expect(homePhoto(s).image).toBe('art/story/w1-10-vn.webp');
  acquire(s,'record:T01',4);
  toggleHeart(s,GROUP_SHOT);
  expect(setHomePhoto(s,'record:T01')).toBe(true);
  const back=deserialize(serialize(s));
  acquire(back,'live:T20',5);
  expect(homePhoto(back).id).toBe('record:T01');
  expect(back.gallery?.[GROUP_SHOT]?.heart).toBe(true);
  expect(homePhoto(team())).toMatchObject({id:GROUP_SHOT,image:'art/story/w1-10-vn.webp'});
});
it('기존 첫 연습 기록이 있을 때만 복구',()=>{
  const s=team();
  expect(restorePractice(s)).toBe(false);
  s.firstTakes={T01:{practice:{event:'a',task:'train_team4',day:0,minute:530},promotions:[]}};
  expect(restorePractice(s)).toBe(true);
  expect(restorePractice(s)).toBe(false);
});

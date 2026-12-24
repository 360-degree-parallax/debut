// DEC-238 HOME 「사진 변경」: 사진 고르기와 걸기.
import {describe,expect,it} from 'vitest';
import {act,newStoryGame} from '../src/game';
import {acquire,GROUP_SHOT} from '../src/core/gallery';
import {homePhoto,nextPictures,setHomePhoto} from '../src/ui/gallery-defs';
import PICK from '../data/photo-pick.json';

function setup(){
  const s=newStoryGame(3);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
  return s;
}

describe('HOME 사진 고르기와 걸기',()=>{
  it('못 받은 사진은 다섯 장까지, 아직 안 만난 인물은 나오지 않음',()=>{
    const s=setup();s.gallery={};
    const next=nextPictures(s,PICK.next);
    expect(next.length).toBeGreaterThan(0);
    expect(next.length).toBeLessThanOrEqual(5);
    const team=s.members.map(m=>m.id);
    expect(next.every(d=>d.group||team.includes(d.who))).toBe(true);
  });
  it('받은 것만 걸 수 있고, 걸면 HOME 사진이 바뀜',()=>{
    const s=setup();s.gallery={};
    expect(homePhoto(s).id).toBe(GROUP_SHOT);
    expect(setHomePhoto(s,'firstweek:photo')).toBe(false);
    acquire(s,'firstweek:photo',100);
    expect(setHomePhoto(s,'firstweek:photo')).toBe(true);
    expect(homePhoto(s).id).toBe('firstweek:photo');
    expect(nextPictures(s,PICK.next).map(d=>d.id)).not.toContain('firstweek:photo');
  });
});

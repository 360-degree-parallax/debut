import { expect,it } from 'vitest';
import { linkBig,linkGroup,linkSelfie,linkKeepsake,linkFocus } from '../src/ui/link-portraits';
import { linkHeader } from '../src/ui/StoryArt';
import { weekendLines } from '../src/ui/first-night';
import { saturday } from '../src/core/day6';
import { sunday } from '../src/core/day7';

const files=import.meta.glob(['../public/art/{link-live,link-pfp,link-team,pulse,pulse/personal}/*.webp','../public/art/story/*.webp']);
it('첫 팀은 본인 사진와 취미 사진을 사용하고 별도 사건의 표지를 덮지 않는다',()=>{
  const faces = {
    T01:'art/link-pfp/ma-seungjae-shot-by-other', T02:'art/link-live/T02',
    T03:'art/link-live/T03', T20:'art/link-live/T20',
  };
  for(const [id,face] of Object.entries(faces)){
    expect(linkSelfie(id)).toBe(face+'.webp');
    for(const path of [linkSelfie(id),linkBig(id)!.src,linkKeepsake(id),linkHeader(id,'plain-sky')]){
      expect(files['../public/'+path]).toBeDefined();
    }
    expect(linkKeepsake(id)).toContain('/'+id+'-');
    expect(linkHeader(id,'ma-taegun-empty-desk')).toBeUndefined();
  }
  expect(linkFocus('T03')).toBe('50% 50%');
  expect(linkFocus('T20')).toBe('50% 50%');
  // 단톡 사진은 첫 팀 네 명일 때만, 나머지는 네 얼굴을 나눠 그림(DEC-360)
  expect(files['../public/'+linkGroup(Object.keys(faces))]).toBeDefined();
  expect(linkGroup(['T01','T02','T03'])).toBeUndefined();
  expect(linkGroup(['T01','T02','T03','T11'])).toBeUndefined();
  expect(linkBig('T11')).toBeUndefined();
  for(const id of ['ceo','group','T11','manager'])expect(linkSelfie(id)).toBeUndefined();
});

it('토요일 투표와 일요일 정기권 앞뒤 지문도 한 번에 한 줄씩 순서에 포함한다',()=>{
  const lunch=[...saturday.before,{text:saturday.question},saturday.after];
  const poll=weekendLines(lunch,new Map([[lunch.length-1,saturday.inner]]));
  expect(poll.text.slice(lunch.length).map(l=>l.text)).toEqual(saturday.inner);
  const dm=[{text:sunday.question},...sunday.intro,{text:sunday.photo}];
  const ticket=weekendLines(dm,new Map([[0,[sunday.thought]],[dm.length-1,sunday.after]]));
  expect(ticket.text.map(l=>l.text)).toEqual([sunday.question,sunday.thought,...sunday.intro.map(l=>l.text),sunday.photo,...sunday.after]);
  expect(ticket.positions.at(-1)).toBe(dm.length);
});

import { expect,it } from 'vitest';
import { linkSelfie,linkKeepsake,linkFocus } from '../src/ui/link-portraits';
import { linkHeader } from '../src/ui/StoryArt';
import { weekendLines } from '../src/ui/first-night';
import { saturday } from '../src/core/day6';
import { sunday } from '../src/core/day7';

const files=import.meta.glob(['../public/first-takes/*.sm.webp','../public/art/{link-live,link-pfp}/*.webp','../public/art/story/*.webp']);
it('첫 팀은 본인 사진와 취미 사진을 사용하고 별도 사건의 표지를 덮지 않는다',()=>{
  const faces = {
    T01:'art/link-pfp/ma-seungjae-shot-by-other', T02:'art/link-live/T02',
    T03:'first-takes/T03.sm', T20:'first-takes/T20.sm',
  };
  for(const [id,face] of Object.entries(faces)){
    expect(linkSelfie(id)).toBe(face+'.webp');
    for(const path of [linkSelfie(id),linkKeepsake(id),linkHeader(id,'plain-sky')]){
      expect(files['../public/'+path]).toBeDefined();
    }
    expect(linkKeepsake(id)).toContain('/'+id+'-');
    expect(linkHeader(id,'ma-taegun-eggroll')).toBeUndefined();
  }
  expect(linkFocus('T03')).toBe('76% 50%');
  expect(linkFocus('T20')).toBe('45% 50%');
  for(const id of ['ceo','group','T11','manager'])expect(linkSelfie(id)).toBeUndefined();
});

it('토요일 투표와 일요일 정기권 앞뒤 지문도 한 번에 한 줄씩 순서에 포함한다',()=>{
  const lunch=[...saturday.before,{text:saturday.question},saturday.after];
  const poll=weekendLines(lunch,new Map([[lunch.length-1,saturday.inner]]));
  expect(poll.text.slice(lunch.length)).toEqual(saturday.inner);
  const dm=[{text:sunday.question},...sunday.intro,{text:sunday.photo}];
  const ticket=weekendLines(dm,new Map([[0,[sunday.thought]],[dm.length-1,sunday.after]]));
  expect(ticket.text).toEqual([sunday.question,sunday.thought,...sunday.intro.map(l=>l.text),sunday.photo,...sunday.after]);
  expect(ticket.positions.at(-1)).toBe(dm.length);
});

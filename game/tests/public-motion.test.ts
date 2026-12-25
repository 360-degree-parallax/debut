import { expect, it } from 'vitest';
import { newTestGame, R } from '../src/game';
import { addSignal, ensureFeed } from '../src/core/feed';
import { openRoleMeeting } from '../src/core/team';
import { debutIds, flashArticle, publicClip, seasonOf } from '../src/ui/PublicMotion';

it('공개 기사 키와 계절의 경계',()=>{
  expect(flashArticle('feed:news:mv_open:d15')).toBe(true);
  expect(flashArticle('feed:news:practice_light:d3')).toBe(false);
  expect(flashArticle('incident:mv_open:d15')).toBe(false);
  expect([2,3,5,6,8,9,11,12].map(seasonOf)).toEqual(['winter','spring','spring','summer','summer','autumn','autumn','winter']);
});
it('데뷔가 확정된 역할 회의에서만 현재 명단으로 등장',()=>{
  const s=newTestGame();
  expect(debutIds(s)).toEqual([]);
  openRoleMeeting(s);
  s.company.debutDay=s.day;
  expect(debutIds(s)).toEqual(s.members.map(m=>m.id));
  s.company.debutDay=null;
  expect(debutIds(s)).toEqual([]);
});
it('공개 현장 신호와 실제 업무 출처가 모두 필요하다',()=>{
  const s=newTestGame();
  const sig=addSignal(s,R,'stage',['T03'],null,{}, {kind:'task',id:'event',label:'무대'})!;
  const b=s.feed!.buzz.find(x=>x.signal===sig.id)!;
  expect(publicClip(s,b.id)).toEqual({kind:'stage',ids:['T03']});
  delete sig.src;
  expect(publicClip(s,b.id)).toBeUndefined();
});
it('예약·작성자 불일치·원글 소실·48시간 경과 시 연속 사진을 노출하지 않는다',()=>{
  const s=newTestGame();
  const fs=ensureFeed(s,R);
  const sig=addSignal(s,R,'draft_ok',['T20'])!;
  const b=fs.buzz.find(x=>x.signal===sig.id)!;
  expect(publicClip(s,b.id)).toBeUndefined();
  fs.posts.push({id:'p',kind:'member',author:'T20',at:b.at,text:'',photo:null,likes:0,comments:0,lines:[],signal:sig.kind,sigId:sig.id,cutId:'PULSE-V1-J01'});
  const p=fs.posts[fs.posts.length-1]!;
  expect(publicClip(s,b.id)?.kind).toBe('burst');
  p.author='T02';
  expect(publicClip(s,b.id)).toBeUndefined();
  p.author='T20';
  p.rx={pending:true,kind:'draft_ok',who:[],mult:1,subjects:{photo:[],pointed:[],author:'T20',scope:'member'}};
  expect(publicClip(s,b.id)).toBeUndefined();
  delete p.rx;
  s.day+=2;
  expect(publicClip(s,b.id)).toBeUndefined();
});

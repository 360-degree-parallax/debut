import {followerChange,cashToday} from '../src/ui/work-summary';
import {contrastPairs,risingMembers} from '../src/core/audience-casting';
import {serialize,deserialize} from '../src/core/save';
import {describe,it,expect} from 'vitest';
import {newTestGame,R} from '../src/game';
import {audience,closeAudience,share,totalMentions} from '../src/core/audience';
import {ensureFeed,followers} from '../src/core/feed';
import type {FeedPost} from '../src/core/model';

function sample(){
 const s=newTestGame();
 const feed=ensureFeed(s,R);
 feed.posts=[];feed.buzz=[];
 const post:FeedPost={at:s.minute-1,id:'one',author:'official',text:'연습',kind:'official',lines:[],likes:200,comments:0,signal:null,photo:null};
 return {s,feed,post};
}
describe('일일 정산 공개 통계',()=>{
 it('읽기만으로 저장과 난수를 바꾸지 않고 첫날 비교를 비워 둔다',()=>{
  const {s}=sample(),snapshot=JSON.stringify(s);
  const a=audience(s,R);
  expect(a.row.followers).toBe(followers(s,R));
  expect(share(a.row,s.members[0]!.id)).toBeNull();
  expect(JSON.stringify(s)).toBe(snapshot);
 });
 it('예약, 검수 대기, 미래 댓글 제외 · 같은 멤버는 글마다 한 번',()=>{
  const {s,feed,post}=sample(),m=s.members[0]!,text=m.name+' '+m.name;
  feed.posts.push({...post,id:'a',kind:'fan',author:'aa',text},
    {...post,id:'b',kind:'fan',author:'bb',text,at:s.minute+1},
    {...post,id:'c',kind:'fan',author:'cc',text,rx:{pending:true,kind:'test',who:[],mult:1,subjects:{photo:[],pointed:[],author:null,scope:'group'}}},
    {...post,replyAt:[s.minute,s.minute+1],lines:[text,text]});
  const a=audience(s,R);
  expect(totalMentions(a.row)).toBe(2);
  expect(share(a.row,m.id)).toBe(100);
  expect(a.authors).toEqual(['aa']);
  expect(a.posts).toBe(2);
 });
 it('같은 제목의 게시판 글과 같은 팬의 재등장을 중복 집계하지 않는다',()=>{
  const {s,feed,post}=sample();
  const b={at:s.minute,title:'응원',up:1,signal:null,tag:'응원' as const};
  feed.buzz.push({...b,id:'1'},{...b,id:'2'},{...b,id:'3',title:'비판',tag:'비판'});
  feed.posts.push(post,{...post,at:s.minute,id:'a',kind:'fan',author:'aa',quote:post.id});
  const a=audience(s,R);
  expect(a.tags).toEqual([1,0,1]);expect(a.incoming.official).toBe(1);
  closeAudience(s,R);closeAudience(s,R);expect(s.audience?.days).toHaveLength(1);
  s.day++;feed.posts=[{...post,at:1441,id:'d',kind:'fan',author:'aa'}];
  expect(audience(s,R).incoming.fan).toBe(0);
  for(;s.day<10;s.day++)closeAudience(s,R);
  expect(s.audience?.days.map(x=>x.day)).toEqual([3,4,5,6,7,8,9]);
 });
});

it('기존 대상 안에서 섭외는 언급 증가, 파트 갈등은 격차를 본다',()=>{
 const {s}=sample();
 expect(risingMembers(s)).toEqual(s.members);
 const a=s.members[0]!.id,b=s.members[1]!.id,c=s.members[2]!.id;
 const base=audience(s,R).row;
 s.day=2;
 s.audience={authors:[],days:[
  {...base,day:0,readable:true,mentions:{[a]:7,[b]:1}},
  {...base,day:1,readable:true,mentions:{[a]:8,[b]:5}},
 ]};
 expect(risingMembers(s).map(m=>m.id)).toEqual([b]);
 expect(contrastPairs(s,[{a,b},{a,b:c}])).toEqual([{a,b:c}]);
 expect(contrastPairs(s,[{a,b}])).toEqual([{a,b}]);
});

it('과거 저장과 재개, 이름과 같은 부분 문자열을 구분한다',()=>{
 const {s,feed,post}=sample();
 s.members[0]!.name='남도하';
 const id=s.members[0]!.id;
 feed.posts.push({...post,kind:'fan',author:'aa',text:'시도하다'},
   {...post,id:'two',kind:'fan',author:'bb',text:'도하가 도하한테'});
 const old=deserialize(serialize(s));
 expect(old.audience).toBeUndefined();
 expect(audience(old,R).row.mentions[id]).toBe(1);
 closeAudience(old,R);
 const loaded=deserialize(serialize(old));
 expect(loaded.audience).toEqual(old.audience);
});

it('오늘 팔로워와 자금 증감을 분리하고 비교 기록이 없는 날을 0과 구별한다',()=>{
 const {s}=sample();
 expect(followerChange(s,R)).toBeNull();
 closeAudience(s,R);
 s.day++;
 expect(followerChange(s,R)).toBe(0);
 const prev=s.audience!.days[0]!;
 prev.followers=followers(s,R)-88;
 s.dailyCash={day:s.day,entries:[{label:'식비',by:-42000}]};
 expect(followerChange(s,R)).toBe(88);
 expect(cashToday(s).total).toBe(-42000);
 prev.followers=followers(s,R)+12;
 expect(followerChange(s,R)).toBe(-12);
 s.day++;
 expect(followerChange(s,R)).toBeNull();
 expect(cashToday(s).total).toBe(0);
});

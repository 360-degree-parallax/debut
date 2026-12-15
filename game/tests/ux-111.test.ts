import {it,expect} from 'vitest';
import {newTestGame,R} from '../src/game';
import {ensureFeed} from '../src/core/feed';
import {closeAudience} from '../src/core/audience';
import {weeklyAudience} from '../src/core/weekly-audience';

it('주간 표본과 공개 글은 주 경계와 공개 시각을 따른다',()=>{
 const s=newTestGame(),feed=ensureFeed(s,R);
 feed.posts=[];feed.buzz=[];
 s.day=6;closeAudience(s,R);s.day++;
 expect(weeklyAudience(s,R).delta).toBe(0);
 const post={at:7*1440,id:'one',author:'official',text:'연습',kind:'official' as const,lines:[],likes:200,comments:0,signal:null,photo:null};
 feed.posts.push(post,{...post,id:'next',at:10*1440});
 closeAudience(s,R);s.day++;
 expect(weeklyAudience(s,R)).toMatchObject({count:1,top:{id:'one'},days:2});
 s.day=14;
 expect(weeklyAudience(s,R)).toMatchObject({count:0,delta:null,top:undefined});
});

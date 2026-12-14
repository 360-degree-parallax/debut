import { it, expect } from 'vitest';
import { act, newTestGame, R } from '../src/game';
import { ensureFeed, fanProfile } from '../src/core/feed';
import { fanDirectory, publicFanPost } from '../src/ui/pulse/fan-profile';

it('관심을 해제해도 지난 변화는 남고 읽음 처리는 배지만 지운다', () => {
  const s = newTestGame(5);
  const fs = ensureFeed(s,R);
  const id = fs.fans[0]!.id;
  act.feed.interest(s,id,true);
  fs.notes.push({fan:id,day:0,text:'첫 기록'},{fan:id,day:1,text:'다음 기록'});
  fs.badge = 2;
  expect(fanDirectory(s,R).favorites.map(f=>f.id)).toEqual([id]);
  expect(fs.badge).toBe(2);
  act.feed.seen(s);
  expect(fs.badge).toBe(0);
  act.feed.interest(s,id,false);
  expect(fanDirectory(s,R).favorites).toHaveLength(0);
  expect(fanDirectory(s,R).changes.map(n=>n.text)).toEqual(['다음 기록','첫 기록']);
});

it('개별 팬 원문 상세는 공개 시각을 지키고 다른 계정 글과 섞이지 않는다', () => {
  const s = newTestGame(5);
  const fs = ensureFeed(s,R);
  const author = fs.fans[0]!.id;
  const post = {id:'one',at:0,kind:'fan' as const,author,photo:null,text:'첫 글',likes:1,comments:0,lines:[],signal:null};
  fs.posts = [post,{...post,id:'later',at:999999},{...post,id:'other',author:fs.fans[1]!.id}];
  expect(fanProfile(s,R,author)?.posts.map(p=>p.id)).toEqual(['one']);
  expect(publicFanPost(s,R,'one')?.authorId).toBe(author);
  expect(publicFanPost(s,R,'later')).toBeUndefined();
});

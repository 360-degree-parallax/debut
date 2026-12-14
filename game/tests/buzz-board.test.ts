import { expect, it } from 'vitest';
import { newTestGame, R } from '../src/game';
import { addSignal, buzzBoard, ensureFeed, feedUnread, hotView, readBuzz, trendsView } from '../src/core/feed';
import { serialize, deserialize } from '../src/core/save';
import feed from '../data/feed.json';
import threads from '../data/buzz-threads.json';

it('기본 제목마다 본문과 댓글 원고가 있다', () => {
  for (const {title} of feed.buzz) {
    const copy = threads[title as keyof typeof threads];
    expect(copy?.replies.length, title).toBeGreaterThan(0);
    expect([copy.body,...copy.replies].every(line => line.trim())).toBe(true);
  }
});

it('같은 업무는 인기 순위 한 자리만 차지하고 나머지 해석도 각각 읽을 수 있다', () => {
  const s = newTestGame(9);
  const src = {kind:'task' as const,id:'ev:test',label:'무대'};
  for (const type of ['great','stage','variety']) addSignal(s,R,type,['T01'],null,{},src);
  const posts = buzzBoard(s,R);
  expect(posts.length).toBeGreaterThan(1);
  expect(hotView(s,R)).toHaveLength(1);
  expect(posts.every(p => p.body && p.replies.length)).toBe(true);
  expect(posts.some(p => p.keywords.includes(trendsView(s,R)[0]!.word))).toBe(true);
  expect(feedUnread(s).buzz).toBe(posts.length);
  readBuzz(s, posts[0]!.id);
  readBuzz(s, posts[0]!.id);
  const loaded = deserialize(serialize(s));
  expect(feedUnread(loaded).buzz).toBe(posts.length-1);
  expect(buzzBoard(loaded,R)[0]!.unread).toBe(false);
  expect(hotView(loaded,R)[0]!.unread).toBe(false);
});

it('같은 제목을 한 번만 세고 미공개·만료 글에는 읽음을 남기지 않는다', () => {
  const s = newTestGame(11);
  const fs = ensureFeed(s,R);
  const now = s.day*1440+s.minute;
  fs.buzz = [now-2880,now-1,now,now+1].map((at,i)=>({at,id:String(i),title:'같은 글',up:i,signal:null,tag:'정보'}));
  expect(buzzBoard(s,R)).toHaveLength(1);
  readBuzz(s,'3');
  expect(feedUnread(s).buzz).toBe(1);
  readBuzz(s,'1');
  expect(feedUnread(s).buzz).toBe(0);
  expect(fs.buzz.filter(b=>b.read).map(b=>b.id)).toEqual(['1','2']);
  s.minute++;
  expect(feedUnread(s).buzz).toBe(1);
});

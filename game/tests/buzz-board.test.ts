import { buzzLines, buzzRecords, saveBuzzLine } from '../src/core/buzzNotes';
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


it('밑줄은 같은 위치의 출처만 갱신하고 수첩에는 선택한 한 문장만 저장한다',()=>{
  const s=newTestGame(9);
  addSignal(s,R,'stage',['T01'],null,{},{kind:'task',id:'ev:note',label:'방송'});
  const post=buzzBoard(s,R)[0]!;
  const original=serialize(s);
  saveBuzzLine(s,R,post.id,0,'burst');
  saveBuzzLine(s,R,post.id,99,'text');
  expect(serialize(s)).toBe(original);
  saveBuzzLine(s,R,post.id,0,'text');
  saveBuzzLine(s,R,post.id,0,'stage');
  const loaded=deserialize(serialize(s));
  const notes=buzzRecords(loaded,R);
  expect(notes).toHaveLength(1);
  expect(notes[0]?.clip?.kind).toBe('stage');
  expect(notes[0]?.note.quote).toBe(buzzLines(post)[0]);
  expect(buzzBoard(loaded,R)).toEqual(buzzBoard(s,R));
  loaded.day+=2;
  expect(buzzRecords(loaded,R)[0]).toMatchObject({expired:true,post:undefined,clip:undefined});
  saveBuzzLine(loaded,R,post.id,0,'text');
  expect(loaded.feed?.buzzNotes).toEqual(s.feed?.buzzNotes);
});

it('삭제된 원문은 다시 열리지 않고 같은 제목의 다른 글로 대체되지 않는다',()=>{
  const s=newTestGame(9),fs=ensureFeed(s,R);
  fs.buzz=[{at:s.day*1440+s.minute,id:'b1',tag:'정보',title:'기사',signal:null,up:1,excerpt:['하나. 둘? 셋!']}];
  saveBuzzLine(s,R,'b1',1,'text');
  expect(fs.buzzNotes?.[0]?.quote).toBe('둘?');
  fs.buzz[0]!.id='b2';
  expect(buzzRecords(s,R)[0]?.post).toBeUndefined();
});

import { expect, it } from 'vitest';
import { newTestGame, R } from '../src/game';
import { ensureFeed, followers } from '../src/core/feed';
import { groupProfile } from '../src/ui/pulse/group-profile';

it('공식 프로필은 공개된 팀 글만 집계하고 작성자별로 분리한다', () => {
  const s = newTestGame(5);
  const fs = ensureFeed(s, R);
  const [a, b] = s.members;
  const post = {id:'a', at:0, kind:'member' as const, author:a!.id, photo:null, text:'글', likes:1, comments:0, lines:[], signal:null};
  fs.posts = [
    post,
    {...post, id:'b', author:b!.id, photo:b!.name+' 사진'},
    {...post, id:'team', kind:'official', author:'official', photo:'단체 연습 영상'},
    {...post, id:'label', kind:'official', author:'official', photo:'사진 설명만'},
    {...post, id:'fan', kind:'fan', author:'fan'},
    {...post, id:'later', kind:'official', author:'official', at:999999, photo:'프로필 4장'},
  ];
  expect(groupProfile(s,R,'전체').count).toBe(4);
  expect(groupProfile(s,R,'공식').list.map(p=>p.id)).toEqual(['team','label']);
  expect(groupProfile(s,R,'멤버').list).toHaveLength(2);
  expect(groupProfile(s,R,'멤버',a!.id).list.map(p=>p.id)).toEqual(['a']);
  expect(groupProfile(s,R,'미디어').list.map(p=>p.id)).toEqual(['b','team']);
});

it('빈 프로필도 현재 팬덤에 맞는 팔로워를 표시한다', () => {
  const s = newTestGame(5);
  ensureFeed(s,R).posts = [];
  const empty = groupProfile(s,R,'전체');
  expect(empty.list).toEqual([]);
  s.group.fandom += 50;
  const updated = groupProfile(s,R,'멤버');
  expect(updated.followers).toBe(followers(s,R));
  expect(updated.followers).toBeGreaterThan(empty.followers);
});

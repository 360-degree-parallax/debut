import {expect,it} from 'vitest';
import {act,monday,R} from './week1';
import {editIntro} from '../src/core/tutscene';
import {fanProfile,fansView,feedRelease,pulseView,setFav} from '../src/core/feed';
import {accountAt,biographies,profileArchive,revisionAt} from '../src/core/fan-archive';
import {identity,lineAuthor,namedLine,publicName} from '../src/core/pulseStories';
import {serialize,deserialize} from '../src/core/save';
import book from '../data/pulse-stories.json';

it('84명 모두 원고와 고유한 계정이 있다. 이전 아이디와 닉네임도 연결된다',()=>{
  const s=monday();
  const rows=Object.entries(biographies);
  expect(rows).toHaveLength(84);
  for(const key of ['handle','past','post'] as const)expect(new Set(rows.map(([,row])=>row[key])).size).toBe(84);
  for(const [id,row] of rows){
    for(const nick of [row.nick,row.nextName]){
      expect(lineAuthor(s,nick+'　예전 답글')?.id).toBe(id);
    }
    expect(profileArchive(s,id)[0]?.at).toBeLessThan(0);
    expect(row.handle.length).toBeLessThanOrEqual(15);
  }
  for(const f of book.fans){
    expect(lineAuthor(s,f.nick+'　예전 답글')?.id).toBe(f.id);
    const post={...s.feed!.posts[0]!,kind:'fan' as const,author:'personal:'+f.handle,byline:{name:f.nick,handle:f.handle}};
    expect(identity(s,post)).toBe(f.id);
  }
});

it('생일 글 이후 한시가 이름을 바꿔도 예전 답글과 관심은 남는다',()=>{
  const s=monday(),fs=s.feed!;
  setFav(s,R,'fan_edit',true);
  expect(publicName(s,'fan_edit')?.nick).toBe('한시');
  fs.storyLog!['free-post:birthday']=fs.posts[0]!.id;
  const at=revisionAt(s,'fan_edit');
  expect(accountAt(s,'fan_edit',at-1)?.nick).toBe('한시');
  s.day=Math.floor(at/1440);s.minute=at%1440;
  const back=deserialize(serialize(s));
  expect(fanProfile(back,R,'fan_edit')).toMatchObject({nick:'새벽한시',interest:true});
  expect(lineAuthor(back,'새벽한시　언니',at-1)?.nick).toBe('한시');
  expect(lineAuthor(back,'한시　언니',at)?.nick).toBe('새벽한시');
});

it.each(['team','profile'] as const)('첫 인사 %s 공개 후 해당 경로만 열린다. 원글이 밀려나도 유지',kind=>{
  const s=monday();
  s.day=32;s.minute=540;s.phase='morning';s.firstWeek08!.video=true;
  editIntro(s,kind);editIntro(s,'ask');editIntro(s,'group');
  expect(act.feed.post(s,'intro08','plain','evening')).toBeNull();
  const at=s.feed!.posts.find(p=>p.material==='intro08')!.at;
  feedRelease(s,R,at-1);
  const id=kind==='team'?'bible:56':'bible:47';
  expect(revisionAt(s,id)).toBe(Infinity);
  feedRelease(s,R,at);
  s.feed!.posts=[];
  const back=deserialize(serialize(s));
  const change=revisionAt(back,id);
  expect(Number.isFinite(change)).toBe(true);
  back.day=Math.floor(change/1440);back.minute=change%1440-1;
  expect(fanProfile(back,R,id)).toBeNull();
  back.minute++;
  expect(fanProfile(back,R,id)?.archive).toHaveLength(2);
  expect(revisionAt(back,kind==='team'?'bible:47':'bible:56')).toBe(Infinity);
});

it('진태건데뷔함은 실제 데뷔 다음날 13:10에 열린다. 열람이 피드에 글을 쓰지 않는다',()=>{
  const s=monday();
  s.day=90;s.minute=800;
  expect(fanProfile(s,R,'bible:32')).toBeNull();
  s.company.debutDay=89;s.minute=789;
  expect(fanProfile(s,R,'bible:32')).toBeNull();
  s.minute++;
  const before=serialize(s);
  expect(fanProfile(s,R,'bible:32')).toMatchObject({nick:'진태건데뷔함',archive:[{text:'아 닉네임'},{nick:'진태건데뷔해'}]});
  expect(new Set(fansView(s,R).map(f=>f.id)).size).toBe(fansView(s,R).length);
  expect(serialize(s)).toEqual(before);
});

it('문자 투표가 재발견된 판에서는 태건의 옛 팬을 데뷔 전부터 등록할 수 있다',()=>{
  const s=monday();
  const fs=s.feed!;
  fs.storyLog!['free-post:vote']=fs.posts[0]!.id;
  s.day=10;
  const id='bible:32';
  expect(fanProfile(s,R,id)?.nick).toBe('진태건데뷔해');
  setFav(s,R,id,true);
  const back=deserialize(serialize(s));
  back.company.debutDay=50;back.day=51;back.minute=790;
  expect(fanProfile(back,R,id)).toMatchObject({nick:'진태건데뷔함',interest:true});
});

it('예전 저장에 옛 이름으로 적힌 글도 지금 계정 이름으로 보이고 저장은 그대로다',()=>{
  const s=monday(),old=book.fans.find(f=>f.id==='bible:32')!;
  const now=s.day*1440+s.minute,byline={name:old.nick,handle:old.handle};
  const post={...s.feed!.posts[0]!,id:'old-post',kind:'fan' as const,author:'bible:32',at:now,byline,rx:undefined};
  s.feed!.posts=[post,{...post,id:'old-quote',quote:'old-post',quoteLine:undefined}];
  const rows=pulseView(s,R),name=biographies['bible:32']!.nick;
  expect(name).not.toBe(old.nick);
  expect(rows.find(p=>p.id==='old-post')).toMatchObject({author:name,handle:biographies['bible:32']!.handle});
  expect(rows.find(p=>p.id==='old-quote')?.quote?.author).toBe(name);
  expect(post.byline).toEqual(byline);
  // 옛 이름으로 적힌 댓글도 84계정 모두 새 이름으로
  for(const f of book.fans)expect(namedLine(s,f.nick+'　글',now)).toBe(accountAt(s,f.id,now)!.nick+'　글');
  expect(namedLine(s,'익명　글')).toBe('익명　글');
});

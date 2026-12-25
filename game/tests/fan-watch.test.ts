// F0~F5 팬 관찰(09-handoff/weekly-ux/fandom-f1-f4.md)
import {expect,it} from 'vitest';
import {act,R} from '../src/game';
import {feedRelease,moments,officialPreview,visibleLines} from '../src/core/feed';
import {watchOf,withdraw} from '../src/core/fan-watch';
import {serialize,deserialize} from '../src/core/save';
import {SAVE_VERSION} from '../src/core/model';
import {debuted,shoot} from './fan-watch-fixture';

const DAY=1440;
type S=ReturnType<typeof debuted>;
const films=(s:S)=>moments(s,R).filter(m=>m.key.startsWith('film:')).map(m=>m.key);
/** 올리고 밤까지 시간이 흐른 것으로 */
const publish=(s:S,ver:'full'|'close')=>{
  expect(act.feed.post(s,'film:'+ver,'plain','night')).toBeNull();
  const p=s.feed!.posts.at(-1)!;
  feedRelease(s,R,(s.day+1)*DAY-1);
  return p;
};

it('F0 합동 촬영 영수증이 있어야 전신 · 가까이 두 공개본이 나온다',()=>{
  const s=debuted();
  expect(films(s)).toEqual([]);
  shoot(s,s.day,'x','준희가 잘린 영상');
  expect(films(s)).toEqual([]);
  shoot(s);
  expect(films(s)).toEqual(['film:full','film:close']);
  expect(officialPreview(s,R,'film:full','plain')).toContain('네 명 합동 영상 · 전신');
  const before=debuted();before.company.debutDay=null;shoot(before);
  expect(films(before)).toEqual([]);
});

it('F0 올리지 않으면 반응이 없고, 예약만 · 예약이 빠진 글은 관찰이 없다',()=>{
  const s=debuted();shoot(s);
  feedRelease(s,R,(s.day+1)*DAY-1);
  expect(watchOf(s).obs).toEqual([]);
  expect(act.feed.post(s,'film:full','plain','night')).toBeNull();
  expect(watchOf(s).obs).toEqual([]);
  s.feed!.posts.pop();
  feedRelease(s,R,(s.day+1)*DAY-1);
  expect(watchOf(s).obs).toEqual([]);
});

it('F0 전신과 가까이는 알 수 있는 것이 다르고, 화면에 보인 시각에 한 번만 남는다',()=>{
  const a=debuted(),b=debuted();shoot(a);shoot(b);
  expect(act.feed.post(a,'film:full','plain','night')).toBeNull();
  const p=a.feed!.posts.at(-1)!;
  feedRelease(a,R,p.at);
  expect(visibleLines(p,p.at,R)).toEqual([]);
  expect(watchOf(a).obs).toEqual([]);
  feedRelease(a,R,p.at+4);
  expect(watchOf(a).obs.map(o=>[o.account,o.target.kind])).toEqual([['fan_light','unknown']]);
  expect(visibleLines(p,p.at+4,R)).toHaveLength(1);
  feedRelease(a,R,(a.day+1)*DAY-1);feedRelease(a,R,(a.day+1)*DAY-1);
  // 이름을 묻는 글 + 공개 답글 = 정정한 한 건(두 건 아님)
  expect(watchOf(a).obs.map(o=>[o.account,o.target.id,o.act])).toEqual([['fan_light','T20','move'],['fan_edit','T20','feet']]);
  publish(b,'close');
  expect(watchOf(b).obs.map(o=>[o.account,o.target.id,o.act])).toEqual([['fan_pair','T03|T20','look'],['fan_core','T20','part']]);
});

it('F0 휴식 · 이탈 · 바쁨 계정의 댓글은 없고 다른 계정이 대신하지 않는다',()=>{
  for(const off of ['quiet','away','busy'] as const){
    const s=debuted();shoot(s);
    const a=s.feed!.fans.find(f=>f.id==='fan_light')!;
    if(off==='busy')a.busyUntil=s.day+2;else a.stage=off;
    const p=publish(s,'full');
    expect(p.lines).toHaveLength(1);
    expect(p.lines.join()).not.toContain('안준희예요');
    expect(watchOf(s).obs.map(o=>o.account)).toEqual(['fan_edit']);
  }
});

it('F0 답하는 계정이 쉬면 질문은 대상 미확인으로 남는다',()=>{
  const s=debuted();shoot(s);
  s.feed!.fans.find(f=>f.id==='fan_all')!.stage='quiet';
  publish(s,'full');
  expect(watchOf(s).obs.find(o=>o.account==='fan_light')!.target).toEqual({kind:'unknown',id:''});
});

it('F0 저장 직전 · 직후에 같은 반응을 다시 넣지 않고, 옛 저장은 빈 기록이다',()=>{
  const s=debuted();shoot(s);
  expect(act.feed.post(s,'film:full','plain','night')).toBeNull();
  const p=s.feed!.posts.at(-1)!;
  const waiting=deserialize(serialize(s));
  feedRelease(waiting,R,p.at+4);
  const mid=deserialize(serialize(waiting));
  feedRelease(mid,R,(s.day+1)*DAY-1);
  const done=deserialize(serialize(mid));
  feedRelease(done,R,(s.day+1)*DAY-1);
  expect(watchOf(done).obs).toHaveLength(2);
  const old=debuted();
  expect(old.fanWatch).toBeUndefined();
  expect(watchOf(deserialize(serialize(old))).obs).toEqual([]);
  expect(old.version).toBe(SAVE_VERSION);
});

it('F0 같은 영수증의 두 버전은 한 원본, 다른 촬영은 새 원본. 삭제 · 비공개와 피드 밀림은 다르다',()=>{
  const s=debuted();shoot(s);
  publish(s,'full');
  s.day++;publish(s,'close');
  expect(watchOf(s).sources).toHaveLength(1);
  expect(watchOf(s).sources[0]!.posts.map(p=>p.ver)).toEqual(['full','close']);
  s.day++;shoot(s);publish(s,'full');
  expect(watchOf(s).sources).toHaveLength(2);
  const n=watchOf(s).obs.length;
  s.feed!.posts=[];
  feedRelease(s,R,(s.day+1)*DAY-1);
  expect(watchOf(s).obs).toHaveLength(n);
  withdraw(s,watchOf(s).sources[0]!.id,'private');
  expect(watchOf(s).sources[0]!.gone).toBe('private');
});

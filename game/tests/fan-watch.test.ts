// F0~F5 팬 관찰(09-handoff/weekly-ux/fandom-f1-f4.md)
import {expect,it} from 'vitest';
import {act,R} from '../src/game';
import {feedRelease,feedNight,moments,officialPreview,visibleLines} from '../src/core/feed';
import {watchOf,withdraw,emptyWatch,record,correct,fresh,tally,levelOf,groups,moves,watchLines,originals,compareLine,repeats,pairWorn,activities} from '../src/core/fan-watch';
import {pickFanLife,rememberFanLife} from '../src/core/fan-life';
import rows from '../data/fan-life.json';
import {serialize,deserialize} from '../src/core/save';
import {SAVE_VERSION,type FanObs,type FanReason} from '../src/core/model';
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
  // 영상에 「사진으로 남겨요」 · 「한 장」이 붙지 않는다
  for(let day=s.day;day<s.day+12;day++)for(const tone of ['bright','plain','update'] as const)
    expect(officialPreview({...s,day},R,'film:close',tone)??'').not.toMatch(/사진|한 장/);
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

const obs=(account:string|null,src:string,day:number,target='T20',reason:FanReason='skill',n=''):FanObs=>({id:src+account+target+reason+day+n,src,seg:'swap-doha-junhee',ver:'full',post:src,line:0,account,
  target:target?{kind:'member',id:target}:{kind:'unknown',id:''},reason,act:'feet',kind:'positive',text:'',at:day*DAY});

it('F1 판정 예시 다섯 날: 원본 수 / 작성자 수 / 유효 건수',()=>{
  const fw=emptyWatch();
  const at=(day:number)=>{const x=groups(fresh(fw,R,day))[0]??[];const t=tally(x);return [t.sources,t.accounts,t.count,levelOf(x,R)]};
  fw.sources.push({id:'X',day:1,seg:'swap-doha-junhee',posts:[]},{id:'Y',day:8,seg:'swap-doha-junhee',posts:[]});
  expect(record(fw,obs('A','X',1))).toBe(true);
  expect(at(1)).toEqual([1,1,1,'first']);
  expect(record(fw,obs('A','X',2))).toBe(false); // 잘라 재인용
  expect(at(2)).toEqual([1,1,1,'first']);
  record(fw,obs('B','X',3));
  expect(at(3)).toEqual([1,2,2,'two']);
  record(fw,obs('A','Y',8));
  expect(at(8)).toEqual([2,2,3,'repeat']);
  fw.sources[0]!.gone='private';
  expect(at(9)).toEqual([1,1,1,'first']);
});

it('F1 28일 창은 오늘과 지난 27일. 익명은 계정 수에 넣지 않고, 한 계정 반복은 「다시 찾음」까지다',()=>{
  const fw=emptyWatch();
  record(fw,obs('A','X',1));
  expect(fresh(fw,R,28)).toHaveLength(1);
  expect(fresh(fw,R,29)).toHaveLength(0);
  expect(fw.obs).toHaveLength(1);
  record(fw,obs('A','Y',2));record(fw,obs(null,'Y',2,'T20','skill','anon'));
  expect(tally(fresh(fw,R,3))).toEqual({sources:2,accounts:1,count:3});
  expect(levelOf(fresh(fw,R,3),R)).toBe('again');
});

it('F1 이유 8종이 같은 규칙을 탄다. 대상이나 이유가 다르면 합치지 않는다',()=>{
  const reasons:FanReason[]=['visual','skill','growth','character','relation','talk','create','group'];
  for(const reason of reasons){
    const fw=emptyWatch();
    record(fw,obs('A','X',1,'T03',reason));record(fw,obs('B','X',1,'T03',reason));record(fw,obs('A','Y',2,'T03',reason));
    expect(levelOf(groups(fw.obs)[0]!,R)).toBe('repeat');
  }
  const fw=emptyWatch();
  record(fw,obs('A','X',1,'T03','skill'));record(fw,obs('B','X',1,'T03','visual'));record(fw,obs('C','X',1,'T20','skill'));
  expect(groups(fw.obs)).toHaveLength(3);
});

it('F1 이름 미상은 대상에 넣지 않고, 정정하면 한 건 그대로 옮긴다',()=>{
  const fw=emptyWatch();
  record(fw,obs('A','X',1,''));
  expect(groups(fw.obs)).toEqual([]);
  correct(fw,fw.obs[0]!.id,{kind:'member',id:'T20'},2*DAY);
  expect(fw.obs).toHaveLength(1);
  expect(groups(fw.obs)[0]![0]!.fixedAt).toBe(2*DAY);
});

it('F1 다른 멤버로 이어짐은 같은 계정의 앞선 기록이 있을 때만. 앞 관심은 남는다',()=>{
  const fw=emptyWatch();
  record(fw,obs('A','X',1,'T03'));record(fw,obs('B','Y',2,'T20'));
  expect(moves(fw.obs)).toEqual([]);
  record(fw,obs('A','Y',2,'T20'));
  expect(moves(fw.obs).map(x=>[x.account,x.from,x.to])).toEqual([['A','T03','T20']]);
  expect(fw.obs.filter(o=>o.account==='A')).toHaveLength(2);
});

it('F1 실제 두 번의 전신 공개: 같은 두 계정이 다시 짚으면 반복이 되고, 「이번에도」를 말한다',()=>{
  const s=debuted();shoot(s);publish(s,'full');
  s.day+=2;shoot(s);
  const p=publish(s,'full');
  expect(p.lines.join(' ')).toContain('이번에도 준희 발이 먼저예요');
  const g=groups(fresh(watchOf(s),R,s.day)).find(x=>x[0]!.target.id==='T20')!;
  expect([tally(g),levelOf(g,R)]).toEqual([{sources:2,accounts:2,count:4},'repeat']);
});

it('F1 팬덤 · 인기 · 여론은 단체 사진을 올렸을 때와 같다(팬 수를 더하지 않음)',()=>{
  const a=debuted(),b=debuted();shoot(a);shoot(b);
  expect(act.feed.post(a,'group','plain','night')).toBeNull();
  feedRelease(a,R,(a.day+1)*DAY-1);
  publish(b,'full');
  expect([b.group,b.company,b.members,b.rng]).toEqual([a.group,a.company,a.members,a.rng]);
  expect(b.feed!.posts.at(-1)!.likes).toBe(a.feed!.posts.at(-1)!.likes);
});

it('F2 수첩은 근거가 있을 때만 최대 두 줄. 이름을 묻는 글 하나는 이름을 넣지 않는다',()=>{
  const s=debuted();shoot(s);
  expect(watchLines(s,R)).toEqual([]);
  s.feed!.fans.find(f=>f.id==='fan_all')!.stage='quiet';
  s.feed!.fans.find(f=>f.id==='fan_edit')!.stage='quiet';
  publish(s,'full');
  expect(watchLines(s,R).map(l=>l.text)).toEqual(['이 구간에서 빠지는 사람을 묻는 글이 있어요.']);
});

it('F2 두 계정 → 여러 공개물 반복. 한 계정의 반복은 전체 여론으로 넓히지 않는다',()=>{
  const s=debuted();shoot(s);publish(s,'full');
  expect(watchLines(s,R).map(l=>l.text)).toEqual(['DAY '+(s.day+1)+' 영상에서 준희가 자리를 비키는 부분을 두 계정이 짚었어요.']);
  s.day+=2;shoot(s);publish(s,'full');
  const lines=watchLines(s,R);
  expect(lines.map(l=>l.text)).toEqual(['영상 2개에서 준희가 자리를 비키는 부분을 다시 찾았어요.']);
  expect(originals(s,lines[0]!.srcs).map(o=>o.ver)).toEqual(['full','full']);
  expect(compareLine(originals(s,lines[0]!.srcs))).toBe('두 번 다 전신 공개본이에요.');

  const one=debuted();
  one.feed!.fans.find(f=>f.id==='fan_light')!.stage='quiet';
  shoot(one);publish(one,'full');one.day+=2;shoot(one);publish(one,'full');
  expect(watchLines(one,R).map(l=>l.text)).toEqual(['새벽한시가 영상 2개에서 준희가 자리를 비키는 부분을 짚었어요.']);
});

it('F2 비공개로 바뀌면 그 원본의 줄은 빠지고, 밀려난 글의 원문은 남긴 댓글로 보인다',()=>{
  const s=debuted();shoot(s);publish(s,'full');
  s.feed!.posts=[];
  const srcs=watchLines(s,R)[0]!.srcs;
  expect(originals(s,srcs)[0]).toMatchObject({lost:true});
  expect(originals(s,srcs)[0]!.lines).toHaveLength(2);
  withdraw(s,srcs[0]!,'private');
  expect(watchLines(s,R)).toEqual([]);
  expect(originals(s,srcs)).toEqual([]);
});

it('F3 같은 화면에 선 것만으로는 조합이 없고, 둘 사이 행동을 짚은 방향을 남긴다',()=>{
  const full=debuted();shoot(full);publish(full,'full');
  expect(watchOf(full).obs.filter(o=>o.target.kind==='pair')).toEqual([]);
  const close=debuted();shoot(close);publish(close,'close');
  const pair=watchOf(close).obs.filter(o=>o.target.kind==='pair');
  expect(pair.map(o=>[o.target.id,o.from,o.to,o.reason])).toEqual([['T03|T20','T03','T20','relation']]);
  // 조합 관심이 생겨도 호흡 · 관계 값은 단체 사진을 올린 판과 같다
  const plain=debuted();shoot(plain);
  expect(act.feed.post(plain,'group','plain','night')).toBeNull();
  feedRelease(plain,R,(plain.day+1)*DAY-1);
  expect([close.duoSync,close.rel]).toEqual([plain.duoSync,plain.rel]);
});

it('F3 여섯 짝 모두 같은 집계를 탄다',()=>{
  const ids=['T01','T02','T03','T20'];
  const pairs=ids.flatMap((a,i)=>ids.slice(i+1).map(b=>a+'|'+b));
  expect(pairs).toHaveLength(6);
  for(const id of pairs){
    const fw=emptyWatch(),o=(who:string,src:string,day:number):FanObs=>({...obs(who,src,day),id:who+src+id,target:{kind:'pair',id},reason:'relation'});
    record(fw,o('A','X',1));record(fw,o('B','X',1));record(fw,o('A','Y',2));
    expect(repeats(fw.obs,R).map(x=>x[0]!.target.id)).toEqual([id]);
  }
});

it('F3 같은 짝을 두 번 연달아 제안했으면 쉬고, 다른 짝이 끼면 다시 본다',()=>{
  const fw=emptyWatch(),a=(pair:string)=>({sig:pair,week:1,answer:'keep' as const,pair,sources:[]});
  fw.answers.push(a('T03|T20'));
  expect(pairWorn(fw,'T03|T20')).toBe(false);
  fw.answers.push(a('T03|T20'));
  expect(pairWorn(fw,'T03|T20')).toBe(true);
  fw.answers.push(a('T01|T02'));
  expect(pairWorn(fw,'T03|T20')).toBe(false);
});

/** 다른 팬 후일담이 자리를 쓰지 않게 */
const onlyWatch=(s:S)=>{s.feed!.storyLog=Object.fromEntries(rows.map(f=>['fan-life:'+f.fan+':2','0']));return s};
const night=(s:S,day=s.day)=>day*DAY+1290;

it('F4 네 종류의 자격: 구간 · 성장 비교 · 두 사람 모음. 무대 분석은 자료가 없어 생기지 않는다',()=>{
  const s=debuted();shoot(s);publish(s,'full');
  expect(activities(s,R,s.day).map(c=>c.type)).toEqual(['part','part']);
  s.day+=2;shoot(s);publish(s,'full');
  expect(new Set(activities(s,R,s.day).map(c=>c.type))).toEqual(new Set(['part','grow']));
  const close=debuted();shoot(close);publish(close,'close');close.day+=2;shoot(close);publish(close,'close');
  expect(activities(close,R,close.day).some(c=>c.type==='pair'&&c.account==='fan_pair')).toBe(true);
  expect([...activities(s,R,s.day),...activities(close,R,close.day)].some(c=>c.type==='stage')).toBe(false);
});

it('F4 주 1회 자리를 같이 쓰고, 같은 계정 · 종류 · 원본은 다시 쓰지 않으며, 난수를 부르지 않는다',()=>{
  const s=onlyWatch(debuted());shoot(s);publish(s,'full');
  const rng=s.rng,a=pickFanLife(s,night(s),R)!;
  expect(a.author).toBe('fan_edit');
  expect(a.text).toContain('준희 구간');
  expect(pickFanLife(s,night(s),R)).toEqual(a);
  rememberFanLife(s,night(s),a.key);
  expect(pickFanLife(s,night(s,s.day+1),R)).toBeUndefined(); // 같은 주
  expect(pickFanLife(deserialize(serialize(s)),night(s,s.day+7),R)?.key).not.toBe(a.key);
  expect(s.rng).toBe(rng);
});

it('F4 후보는 14일 뒤 만료. 휴식 · 바쁨 계정, 정정 · 사과가 있는 날, 삭제한 원본은 글이 없다',()=>{
  const s=onlyWatch(debuted());shoot(s);publish(s,'full');
  expect(pickFanLife(s,night(s,s.day+13),R)).toBeDefined();
  expect(pickFanLife(s,night(s,s.day+14),R)).toBeUndefined();
  const edit=s.feed!.fans.find(f=>f.id==='fan_edit')!;
  edit.busyUntil=s.day+3;expect(pickFanLife(s,night(s),R)).toBeUndefined();
  edit.busyUntil=null;edit.stage='quiet';expect(pickFanLife(s,night(s),R)).toBeUndefined();
  edit.stage='steady';
  const id=s.feed!.posts[0]!.id;s.feed!.storyLog!.apology=id;
  expect(pickFanLife(s,s.day*DAY+1439,R)).toBeUndefined();
  delete s.feed!.storyLog!.apology;
  withdraw(s,watchOf(s).sources[0]!.id,'deleted');
  expect(pickFanLife(s,night(s),R)).toBeUndefined();
});

it('F4 밤에 실제로 올라간 팬 글은 원글을 인용하고, 새 관찰의 원본이 되지 않는다',()=>{
  const s=onlyWatch(debuted());shoot(s);const p=publish(s,'full');
  const n=watchOf(s).obs.length;
  feedNight(s,R);
  const post=s.feed!.posts.find(x=>x.kind==='fan'&&x.quote===p.id)!;
  expect(post.byline?.name).toBe('새벽한시');
  feedRelease(s,R,(s.day+2)*DAY);
  expect(watchOf(s).obs).toHaveLength(n);
});

it('F4 기능을 끄면 자리는 예전 그대로다',()=>{
  const s=onlyWatch(debuted());shoot(s);publish(s,'full');
  expect(pickFanLife(s,night(s),{...R,fanWatch:{...R.fanWatch,on:false}})).toBeUndefined();
});

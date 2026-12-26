import {expect,it} from 'vitest';
import {F,R} from '../src/game';
import {newGame} from '../src/core/setup';
import {serialize,deserialize} from '../src/core/save';
import {ensureFeed,feedRelease,feedView,fansView,fanProfile,postOfficial,setFav,moments,feedTeaser} from '../src/core/feed';
import {toggleScrap} from '../src/core/pulseStories';
import {scraps,fanArt} from '../src/ui/pulse/Stories';
import book from '../data/pulse-stories.json';

function game(){
  const s=newGame(8,['T01','T02','T03','T20'],R,F);
  s.day=10;s.minute=490;
  ensureFeed(s,R);
  return s;
}
it('팬 명부는 79명, 20명 커버와 아이콘. 공개 전에는 8명만 보인다',()=>{
  expect(new Set(book.fans.map(f=>f.id)).size).toBe(79);
  expect(new Set(book.fans.map(f=>f.handle)).size).toBe(79);
  for(const f of book.fans.slice(0,20)){
    expect(fanArt(f.id,'icon')).toBeTruthy();
    expect(fanArt(f.id,'cover')).toBeTruthy();
  }
  expect(fansView(game(),R)).toHaveLength(8);
});
it('새로 그린 팬 프사는 제 계정에 붙고, 없는 계정은 예전 그림이나 첫 글자로 남는다',()=>{
  const files=Object.keys(import.meta.glob('../../04-scenario/pulse-art/*-icon.webp',{query:'?url'})).map(p=>Number(p.match(/(\d\d)-icon/)![1]));
  expect(files).toHaveLength(68);
  const all=[...book.fans.map(f=>f.id),'bible:springbreak','bible:summer','bible:print','bible:classmate','bible:morningcall'];
  all.forEach((id,i)=>{
    const icon=fanArt(id,'icon');
    if(files.includes(i+1))expect(icon,id).toMatch(new RegExp(`${String(i+1).padStart(2,'0')}-icon.*webp`));
    else if(i<20)expect(icon,id).toMatch(/svg/);
    else expect(icon,id).toBeUndefined();
  });
});
it('기존 관심 팬이 개인 계정으로 인용한 글과 공개 시각이 지난 답글만 연결한다',()=>{
  const s=game(),f=s.feed!,at=s.day*1440+s.minute;
  setFav(s,R,'fan_all',true);
  f.posts.push({id:'q',kind:'fan',author:'personal:moguamogu',byline:{name:'모과',handle:'moguamogu'},text:'사진',at,likes:1,comments:1,photo:null,signal:null,lines:['푸　답글'],replyAt:[at+5]});
  expect(feedView(s,R,'fav')[0]?.authorId).toBe('fan_all');
  expect(fanProfile(s,R,'fan_all')!.posts[0]!.id).toBe('q');
  expect(fanProfile(s,R,'bible:14')).toBeNull();
  s.minute+=5;
  setFav(s,R,'bible:14',true);
  toggleScrap(s,'q');
  const back=deserialize(serialize(s));
  expect(fanProfile(back,R,'bible:14')?.interest).toBe(true);
  expect(scraps(back)[0]?.text).toBe('사진');
  back.feed!.posts=[];
  expect(scraps(back)).toEqual([]);
});
for(const key of ['clip:mirror','clip:short','clip:solo'])it(key+' 합동 연습 후 예약과 공개, 보이는 장면에 따른 인용과 삭제',()=>{
  const s=game();
  expect(moments(s).some(m=>m.key===key)).toBe(false);
  s.results.push({day:s.day,title:'합동',work:{task:'train_joint'}} as typeof s.results[number]);
  expect(postOfficial(s,R,key,'plain','evening')).toBeNull();
  const id=s.feed!.posts[0]!.id;
  toggleScrap(s,id);
  expect(s.feed!.scraps).toEqual([]);
  feedRelease(s,R);
  expect(feedView(s,R)).toEqual([]);
  const back=deserialize(serialize(s));
  back.minute=1260;
  feedRelease(back,R);feedRelease(back,R);
  const list=feedView(back,R);
  expect(list.filter(p=>p.kind==='official')).toHaveLength(1);
  const mirror=key==='clip:mirror';
  expect(list.filter(p=>p.authorId==='bible:14')).toHaveLength(mirror?1:0);
  if(mirror){
    const p=list.find(p=>p.authorId==='bible:14')!;
    expect(p.quote?.author).toBe('모과');
    toggleScrap(back,p.id);
    back.day++;
    feedRelease(back,R);feedRelease(back,R);
    expect(scraps(back)).toEqual([]);
    expect(feedView(back,R).filter(p=>p.text.includes('인용 지웠어요'))).toHaveLength(1);
  }
});
it('도하 배역과 실제 티저가 함께 공개되어야 미아의 인용이 생긴다',()=>{
  const s=game(),at=s.day*1440+s.minute;
  s.feed!.posts.push({id:'jae',kind:'member',author:'T03',personalId:'D40',text:'재하',at,likes:1,comments:0,photo:null,signal:null,lines:[]});
  feedRelease(s,R);
  expect(fanProfile(s,R,'bible:9')).toBeNull();
  feedTeaser(s,R,'티저',[],1,null);
  s.minute+=61;feedRelease(s,R);
  expect(fanProfile(s,R,'bible:9')?.posts[0]?.quote?.text).toBe('티저');
});
it('수빈이 찾은 J36과 히히가 다시 올린 공식 연습 영상을 구분한다',()=>{
  const s=game(),f=s.feed!,at=s.day*1440;
  const base={photo:null,likes:1,comments:0,signal:null,lines:[],text:'공개 글'};
  f.posts.push({...base,id:'self',at,author:'T20',kind:'member',personalId:'J36'},
    {...base,id:'late',at:at+10,author:'personal:h22h22_',kind:'fan',personalId:'F12',quote:'self'});
  feedRelease(s,R);
  expect(f.storyLog?.correction).toBeUndefined();
  f.posts.unshift({...base,id:'first',at:at-1,author:'official',kind:'official',photo:'단체 연습 영상'});
  feedRelease(s,R);
  const correction=feedView(s,R).find(p=>p.id===f.storyLog?.correction);
  expect(correction?.quote?.id).toBe('first');
  expect(feedView(s,R).find(p=>p.id===f.storyLog?.friend)?.quote?.id).toBe(correction!.id);
  const back=deserialize(serialize(s));feedRelease(back,R);
  expect(back.feed!.posts).toHaveLength(f.posts.length);
});

import {expect,it} from 'vitest';
import {act,newStoryGame,F,R} from '../src/game';
import {beginWeek08} from '../src/core/first-week08';
import {ensureHand} from '../src/core/hand';
import {ensureFeed} from '../src/core/feed';
import {ensureActivity} from '../src/core/activity';
import {serialize,deserialize} from '../src/core/save';
import {libraryFor} from '../src/core/series';
import {pickFanLife,rememberFanLife} from '../src/core/fan-life';
import accounts from '../data/pulse-stories.json';
import fans from '../data/fan-life.json';

const day=1440;
function ready(){
 const s=newStoryGame(12345);
 act.tut.gender(s,'f');act.tut.choose(s,'d1.pro-b','nerve');act.tut.finishPrologue(s);
 beginWeek08(s,F);
 act.t4.next(s);act.tut.nameManager(s,'한결');act.t4.done(s,false);act.t4.nameGroup(s,'온새미');
 act.tut.done(s,'d1.named');act.tut.choose(s,'d1.greet','B');act.t4.done(s,false);
 ensureHand(s,R);
 s.company.debutDay=15;s.day=220;s.minute=540;
 ensureFeed(s,R);ensureActivity(s,R);
 s.afterBroadcast={aired:{},seen:{},visits:{}};
 return s;
}
it('팬 스무 명의 공개 계기별 원고 및 후속',()=>{
 expect(fans.map(x=>x.fan).sort((a,b)=>a-b)).toEqual(Array.from({length:20},(_,i)=>i+1));
 for(const f of fans){
   expect(f.text.trim()).not.toBe('');
   expect(f.later.trim()).not.toBe('');
   expect(f.later).not.toBe(f.text);
 }
});
it('사녹 인사를 확인한 뒤에만 계피가 쓰며 같은 주 재발행하지 않는다',()=>{
 const s=ready(),at=s.day*day+540;
 const fs=s.feed!;
 fs.posts=[];fs.storyLog=Object.fromEntries(fans.filter(f=>f.fan!==20).map(f=>['fan-life:'+f.fan+':2','0']));
 s.afterBroadcast!.aired.prerec=at;
 expect(pickFanLife(s,at)).toBeUndefined();
 s.afterBroadcast!.greetingAt=at;
 expect(pickFanLife(s,at-1)).toBeUndefined();
 expect(pickFanLife(s,at)?.key).toBe('20:1');
 rememberFanLife(s,at,'20:1');
 const back=deserialize(serialize(s));
 expect(pickFanLife(back,at)).toBeUndefined();
 expect(pickFanLife(back,at+15*day)).toBeUndefined();
 back.day+=15;
 back.afterBroadcast!.aired.prerec=at+15*day;
 expect(pickFanLife(back,at+15*day)?.key).toBe('20:2');
});
it('방송 횟수와 생방송만으로 사전 녹화 장면을 열지 않는다',()=>{
 const s=ready(),at=s.day*day+540;
 s.activity!.phase='live';s.activity!.shows=2;
 s.afterBroadcast!.aired.live=at;
 const ids=()=>libraryFor(s).map(e=>e.id);
 expect(ids()).not.toContain('A17');
 expect(ids()).not.toContain('F05');
 s.afterBroadcast!.aired.prerec=at+1;
 expect(ids()).not.toContain('A17');
 s.minute++;
 expect(ids()).toContain('A17');
 expect(ids()).toContain('F05');
 expect(ids()).not.toContain('F06');
});
it('늦게 마친 라디오와 사녹 인사는 다음 날까지 유효하다',()=>{
 for(const fan of [1,20]){
  const s=ready(),at=s.day*day+1330;
  const fs=s.feed!;
  fs.posts=[];fs.storyLog=Object.fromEntries(fans.filter(f=>f.fan!==fan).map(f=>['fan-life:'+f.fan+':2','0']));
  if(fan===20)s.afterBroadcast!.greetingAt=at;
  else s.afterBroadcast!.aired.radio=at;
  expect(pickFanLife(s,at-1)).toBeUndefined();
  expect(pickFanLife(s,at+day)?.key).toBe(fan+':1');
  expect(pickFanLife(s,at+36*60+1)).toBeUndefined();
 }
});
it('A19는 당일 사녹, A20은 당일 음방이며 해금 이력은 유지된다',()=>{
 const s=ready();
 s.day=500;
 const at=s.day*day+540;
 s.activity!.phase='live';s.activity!.shows=2;
 const ids=()=>libraryFor(s).map(e=>e.id);
 s.afterBroadcast!.aired.live=at;
 expect(ids()).not.toContain('A19');
 expect(ids()).toContain('A20');
 s.afterBroadcast!.aired.prerec=at;
 expect(ids()).toContain('A19');
 s.day++;
 expect(ids()).not.toContain('A19');
 expect(ids()).not.toContain('A20');
 s.series={A19:{day:500},A20:{day:500}};
 expect(ids()).toContain('A19');
 expect(ids()).toContain('A20');
});
it('단체 영상은 단체 사진으로 분류하지 않는다',()=>{
 const s=ready(),at=s.day*day+540,fs=s.feed!;
 fs.storyLog=Object.fromEntries(fans.filter(f=>f.fan!==13).map(f=>['fan-life:'+f.fan+':2','0']));
 fs.posts=[{kind:'official',author:'official',at,id:'official',photo:'단체 연습 영상',likes:0,comments:0,lines:[],text:'자료',signal:null}];
 expect(pickFanLife(s,at)).toBeUndefined();
 fs.posts[0]!.photo='단체 사진';
 expect(pickFanLife(s,at)?.key).toBe('13:1');
});
it.each(fans)('팬 $fan 공개 $source 첫 글과 다음 공개일의 후속',row=>{
 const s=ready(), fs=s.feed!;
 fs.posts=[];
 fs.storyLog=Object.fromEntries(fans.filter(f=>f.fan!==row.fan).map(f=>['fan-life:'+f.fan+':2','0']));
 for(const turn of [1,2]){
  const at=s.day*day+1290;
  expect(pickFanLife(s,at)).toBeUndefined();
  const history=s.afterBroadcast!;
  switch(row.source){
   case 'radio':history.aired.radio=at-1;break;
   case 'prerec':history.aired.prerec=at-1;if(turn===1)history.greetingAt=at-1;break;
   case 'stage':history.aired.prerec=at-1;expect(pickFanLife(s,at)).toBeUndefined();
     history.aired.live=at-1;break;
   case 'live':history.aired.live=at-1;break;
   case 'song':(s.albumShelf??=[]).push({day:s.day,cycle:turn,title:null,name:'팀 음원',theme:'우정',visual:'야외',sound:'팝'});break;
   case 'post':
   case 'photo':{
    const member=row.fan===17;
    fs.posts.push({id:'post'+turn,at:at-1,author:member?'T02':'official',kind:member?'member':'official',
      text:'공식 일정',photo:row.source==='photo'?'단체 사진':null,likes:0,comments:0,lines:[],signal:null});
    break;
   }
  }
  const key=row.fan+':'+turn;
  expect(pickFanLife(s,at)).toMatchObject({key,text:turn===1?row.text:row.later});
  const picked=pickFanLife(s,at)!;
  if(turn===1&&row.replyFan&&row.replyText){
   const responder=accounts.fans[row.replyFan-1]!;
   expect(picked.lines).toEqual([responder.nick+'　'+row.replyText]);
   expect(picked.replyAt).toEqual([at+6]);
   const other=fs.fans.find(a=>a.id===responder.id);
   if(other){
    const old=other.stage;
    for(const stage of ['away','quiet'] as const){
     other.stage=stage;
     expect(pickFanLife(s,at)?.lines).toEqual([]);
    }
    other.stage=old;
   }
  }else{
   expect(picked.lines).toEqual([]);
   expect(picked.replyAt).toBeUndefined();
  }
  rememberFanLife(s,at,key);
  expect(pickFanLife(s,at)).toBeUndefined();
  s.day+=14;
 }
});

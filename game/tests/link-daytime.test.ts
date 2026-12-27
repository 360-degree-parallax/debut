// 글 속 때(저녁 · 밤)와 도착 시각이 맞는지: 12주 모의 플레이에서 낮에 온 다섯 건
import {expect,it} from 'vitest';
import {act,enterMain,newStoryGame,R} from '../src/game';
import {ensureChat} from '../src/core/chat';
import {maTick} from '../src/core/link-status';
import {followDraw} from '../src/core/followup';
import casual from '../data/link-casual.json';
import {pulseCasual} from '../src/core/link-casual';
import {offerScene,stories} from '../src/core/link-scenes';
import {answerContact,contactOptions,startContact} from '../src/core/contact-flow';
import type {ChatThread} from '../src/core/chat-model';

function story(day=19,minute=480){
 const s=newStoryGame(7);
 act.nameCompany(s,'온결엔터');act.prologue(s,'한결','f','nerve');
 act.t4.done(s,true);act.t4.nameGroup(s,'온새미');act.t4.done(s,true);enterMain(s);
 s.day=day;s.minute=minute;s.phase='morning';
 const ch=ensureChat(s);ch.day=day;ch.threads=[];s.incidents=[];s.inbox=[];s.hand=null;
 return s;
}
const clock=(t:ChatThread)=>t.at%1440;

const H=(h:number)=>h*60;

it('「저녁은 드셨어요?」 선톡은 저녁에 온다',()=>{
 const s=story(R.linkStory.arc.startDay),ch=ensureChat(s);
 maTick(s,R);
 const t=ch.threads.find(x=>x.tpl==='ma:push:1'&&x.room==='T03')!;
 expect(clock(t)).toBeGreaterThanOrEqual(H(18));
 expect(t.lines.every(l=>l.at>=t.at)).toBe(true);
});
it('「오늘 연습」 실패 톡은 다음 날 아침에 뽑혀도 저녁에 온다',()=>{
 const s=story(3),ch=ensureChat(s);
 ch.quota=5;ch.maxReply=3;ch.per={};ch.count=0;ch.replyable=0;
 s.followups={list:[{sourceEventId:'d2:practice_group.small:T02:x',day:2,minute:H(15),task:'practice_group',approach:'small',members:['T02'],target:'T02',
  actualGrade:'fail',publicOutcomeTag:'practice_fail',tier:'option',causes:['luck'],eligibleChannel:'link',report:null,dm:null,reply:null,card:null,resolved:false,expiry:6}],mustDay:-1,optionDay:-1};
 const [t]=followDraw(s,ch,R,3,'morning',()=>0);
 expect(t!.lines[0]!.text).toMatch(/^오늘/);
 expect(clock(t!)).toBeGreaterThanOrEqual(H(20));
});
it('양치 · 야식 안부는 낮 창에서 뽑혀도 저녁에 온다',()=>{
 const s=story(10,H(11)),ch=ensureChat(s);
 s.firstWeek08!.free=true;s.phase='running';
 for(const r of casual)if(r.id!=='g31')ch.used['casual:'+r.id]=1;
 pulseCasual(s);
 const t=ch.threads.find(x=>x.tpl==='casual:g31')!;
 expect(clock(t)).toBeGreaterThanOrEqual(H(19));
});
it('「23시 16분」 장면은 그 시각에 온다',()=>{
 const s=story(45),ch=ensureChat(s),at=s.day*1440+H(8);
 ch.life??={used:[]} as never;
 let t=startContact(s,'job',at)!;
 while(t.status==='wait'&&t.room!=='T20'){
  expect(answerContact(s,t,contactOptions(t)[0]!.id,at)).toBe(true);
  t=ch.threads.at(-1)!;
 }
 expect(t.room).toBe('T20');
 expect(t.at).toBe(s.day*1440+H(23)+16);
 expect(t.lines[0]!.at).toBe(t.at);
});
it('「저녁 못 먹었는데」 밥솥 장면은 저녁에 온다',()=>{
 const s=story(19,H(12)),ch=ensureChat(s);
 s.phase='running';
 for(const x of stories)if(x[0]!=='ricebox')ch.used['scene:'+x[0]]=15;
 const row=stories.find(x=>x[0]==='ricebox')!;
 s.processed.push('d19:'+row[1].split(' ')[0]+'.small:T01+T02+T03+T20:x');
 const out=offerScene(s,ch,s.day*1440+s.minute);
 expect(out.map(x=>x.tpl)).toEqual(['scene:ricebox','scene:ricebox:aside']);
 for(const t of out)expect(clock(t)).toBeGreaterThanOrEqual(H(18));
});

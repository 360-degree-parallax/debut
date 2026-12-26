import {it,expect} from 'vitest';
import {act,F,R} from '../src/game';
import {newGame} from '../src/core/setup';
import {advance} from '../src/core/day';
import {duoDone,videoJob} from '../src/core/duo-practice';
import {doorFanPost,publishEight} from '../src/core/feed';
import {forceIncident,openEight} from '../src/core/incidents';
import {shareLink} from '../src/core/link-life';
import {takeAfter,fieldAt} from '../src/core/free-eight';
import {doorState,doorShare,DOOR_PAIR} from '../src/core/door-story';
import type {GameState} from '../src/core/model';

function setup(){
 for(let seed=1;seed<60;seed++){
  const s=newGame(seed,['T01','T02','T03','T20'],R,F);
  s.firstWeek08={...s.firstWeek08,free:true} as GameState['firstWeek08'];
  s.manager.xp.plan=R.skillLevels.at(-1)!;
  s.day=21;s.minute=540;
  const i=forceIncident(s,'duo_request',['T01','T03'])!;
  act.choose(s,i.uid,'plan');
  if(!i.story?.prepared)continue;
  s.duoSync={[DOOR_PAIR]:{day:19,n:0,opened:true}};
  const o={...videoJob(s)!,uid:'door'};
  s.running={order:o,startedAt:540,endsAt:660};s.phase='running';
  expect(fieldAt(s)).toBe(600);
  advance(s,100,R);
  expect(s.minute).toBe(600);
  const scene=s.incidents.at(-1)!;
  expect(scene.id).toBe('door_shoot');
  return {s,scene,o};
 }
 throw Error('no accepted plan');
}
function filmed(choice:string){
 const {s,scene,o}=setup();
 act.choose(s,scene.uid,choice);
 duoDone(s,R,o);duoDone(s,R,{...o.alongside![0]!,uid:'other'});
 return {s,t:takeAfter(s,o,true)};
}
it.each(['lock','again','bag','trim','edit'])('촬영 결과와 답글 시각 %s',id=>{
 const {s,t}=filmed(id);
 expect(t?.door).toBe(id);
 expect(publishEight(s,R,t!.key,'post')).toBe(true);
 const p=s.feed!.posts.find(p=>p.id===t!.source)!;
 expect(p.replyAt?.[0]).toBe(t!.at!+3);
 if(id==='trim'||id==='edit')expect(p.text).not.toContain('“남도하.”');
 expect(publishEight(s,R,t!.key,'post')).toBe(false);
});
it.each(['private','trim'])('원본을 보관하면 개인 연락만 온다 %s',id=>{
 const {s,t}=filmed(id);
 if(id==='private')expect(t).toBeUndefined();
 else expect(publishEight(s,R,t!.key,'keep')).toBe(true);
 s.day++;const reply=openEight(s)!;
 expect(reply.id).toBe('door_private');
 act.choose(s,reply.uid,'send');s.day++;
 expect(openEight(s)).toBeUndefined();
 expect(doorState(s)?.post).toBeUndefined();
});
function promised(){
 const {s,t}=filmed('again');
 publishEight(s,R,t!.key,'post');s.day++;
 const talk=openEight(s)!;
 expect(talk.id).toBe('door_message');
 act.choose(s,talk.uid,'look');
 return JSON.parse(JSON.stringify(s)) as GameState;
}
it('다시 불러온 약속 · 팬 글과 도하의 방이 모두 맞을 때만 한 번',()=>{
 const s=promised(),d=doorState(s)!;
 doorFanPost(s,R);expect(d.post).toBeUndefined();
 s.minute+=360;doorFanPost(s,R);doorFanPost(s,R);
 expect(d.post).toBeTruthy();
 const share={kind:'post' as const,id:d.post!};
 expect(doorShare(s,'wrong')).toBeUndefined();
 expect(shareLink(s,R,'T01',share)).toBe(true);
 expect(d.shared).toBeFalsy();
 expect(shareLink(s,R,'T03',share)).toBe(true);
 expect(d.shared).toBe(true);
 expect(s.chat?.threads.at(-1)?.lines.some(l=>l.text==='도하야 찾았다')).toBe(true);
 expect(shareLink(s,R,'T03',share)).toBe(false);
});
it('활동 계정이 없거나 48시간이 지나면 약속을 강제하지 않는다',()=>{
 const s=promised();
 s.minute+=360;
 for(const a of s.feed!.fans)a.stage='away';
 doorFanPost(s,R);expect(doorState(s)?.post).toBeUndefined();
 for(const a of s.feed!.fans)a.stage='steady';
 s.day+=2;doorFanPost(s,R);expect(doorState(s)?.post).toBeUndefined();
});

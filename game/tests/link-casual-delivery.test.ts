import {expect,it} from 'vitest';
import {act,newTestGame,R} from '../src/game';
import {arrived,chatPulse,ensureChat,paceCasualChat,readRoom,replyChat,roomTail,threadOptions,unreadCount,type ChatThread} from '../src/core/chat';
import {deserialize,serialize} from '../src/core/save';

const row=(id:string,tpl:string,room:string,at:number,wait=false):ChatThread=>({
 id,tpl,room,at,kind:'member',members:[room],lines:[{at,from:room,text:id}],turn:wait?0:-1,status:wait?'wait':'read',read:false,chosen:[],vars:{상대:'표승재'},
});
function sample(){
 const s=newTestGame(13);s.phase='running';s.minute=720;
 const h=ensureChat(s);h.day=s.day;h.draws=['morning','slot','night'];h.threads=[
  row('duet','pr_combi_duet','T02',720,true),
  row('lunch','lf_lunch','T02',728),
  row('old','lf_lunch','T02',710),
  row('other','lf_lunch','T01',728),
  row('real-offer','wp:vocal','T02',728),
 ];
 return s;
}
it('미리 잡힌 점심 톡은 화음에 답할 때까지 미수신이며 같은 방의 이력을 숨기지 않는다',()=>{
 let s=sample();
 paceCasualChat(s);
 expect(s.chat!.threads.find(x=>x.id==='lunch')?.heldForReply).toBe(true);
 s.minute=728;
 const ids=()=>s.chat!.threads.filter(t=>arrived(s,t)).map(t=>t.id);
 expect(ids()).toEqual(['duet','old','other','real-offer']);
 expect(unreadCount(s,'T02')).toBe(3);
 readRoom(s,'T02');
 expect(s.chat!.threads.find(x=>x.id==='lunch')?.read).toBe(false);
 s=deserialize(serialize(s));
 expect(ids()).not.toContain('lunch');
 const duet=s.chat!.threads.find(x=>x.id==='duet')!,opt=threadOptions(s,duet)[0]!.id;
 expect(replyChat(s,duet.id,opt,R)).toBe(true);
 const lunch=s.chat!.threads.find(x=>x.id==='lunch')!;
 expect(lunch.heldForReply).toBeUndefined();
 expect(lunch.at).toBeGreaterThan(roomTail(s,'T02'));
 expect(ids()).not.toContain(lunch.id);
 const saved=deserialize(serialize(s));
 saved.minute=lunch.at;
 chatPulse(saved,R);
 const arrivedLunch=saved.chat!.threads.filter(t=>t.id==='lunch'&&arrived(saved,t));
 expect(arrivedLunch).toHaveLength(1);
 expect(arrivedLunch[0]!.at).toBe(lunch.at);
 expect(act.chat.reply(saved,'duet',opt)).toBe(false);
});
it('이미 받은 메시지는 소급 보류하지 않지만 새로 생성된 같은 시각의 일상 톡은 대기한다',()=>{
 const s=sample();s.minute=728;const h=s.chat!;
 const old=h.threads.find(x=>x.id==='lunch')!;
 const fresh=row('new-log','lf_lunch','T02',728);
 h.threads.push(fresh);paceCasualChat(s,[fresh]);
 expect(arrived(s,old)).toBe(true);
 expect(arrived(s,fresh)).toBe(false);
});

it('다음 날로 넘어가면 어제 보류한 점심은 새 연락으로 다시 보내지 않는다',()=>{
 const s=sample();paceCasualChat(s);
 const lunch=s.chat!.threads.find(x=>x.id==='lunch')!;
 s.chat!.threads.find(x=>x.id==='duet')!.status='ignored';
 s.day=1;s.minute=480;paceCasualChat(s);
 expect(lunch.at).toBe(728);
 expect(arrived(s,lunch)).toBe(false);
});

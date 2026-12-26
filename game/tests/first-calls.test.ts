import {it,expect} from 'vitest';
import {act,enterMain,newStoryGame,R} from '../src/game';
import {answerCall,callOptions,chooseCall,declineCall,ensureChat,returnCall,ringing} from '../src/core/chat';
import {deserialize,serialize} from '../src/core/save';
import {ensureLink,lkDraw} from '../src/core/link-events';
import {firstCalls} from '../src/core/first-calls';

function setup(){
  const s=newStoryGame(5);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');
  act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,true);enterMain(s);
  s.day=30;s.minute=1320;s.phase='night';s.incidents=[];s.firstWeek08!.free=true;
  ensureChat(s).threads=[];
  return s;
}
it('첫 팀 20통의 답마다 해당하는 후속만 한 번 온다',()=>{
  expect(new Set(firstCalls.map(e=>e.id)).size).toBe(20);
  for(const e of firstCalls){
    const i=e.beats.findIndex(b=>b.ch==='call'),beat=e.beats[i]!;
    for(const opt of beat.opts!){
      let s=setup();
      ensureLink(s).ev[e.id]={start:s.day,i,due:s.day,wait:null,picks:{},done:false};
      lkDraw(s,R,'night');
      expect(ringing(s)?.script).toBe('lk:'+e.id+':talk');
      expect(answerCall(s,R)).toBe(true);
      if(e.id==='phone01'){
        expect(chooseCall(s,'eye',R)).toBe(false);
        expect(chooseCall(s,'natural',R)).toBe(true);
        s=deserialize(serialize(s))!;
        expect(chooseCall(s,'natural',R)).toBe(false);
      }
      expect(callOptions(s,R).map(o=>o.id)).toContain(opt.id);
      expect(chooseCall(s,opt.id,R)).toBe(true);
      expect(chooseCall(s,opt.id,R)).toBe(false);
      s.day+=2;s.phase='morning';s.minute=600;
      s.processed.push('d32:practice_group.dance:T01+T02+T03+T20:a');
      lkDraw(s,R,'morning');lkDraw(s,R,'morning');
      const after=s.chat!.threads.filter(t=>t.kind!=='call'&&t.tpl.startsWith('lk:'+e.id+':'));
      expect(after.map(t=>t.tpl)).toEqual(['lk:'+e.id+':'+e.beats.find(b=>b.if?.includes('pick:talk='+opt.id))!.id]);
    }
  }
});
it('부재중에서 다시 걸어 답한 후에만 후속이 열린다',()=>{
  const s=setup();
  ensureLink(s).ev.phone11={start:30,i:0,due:30,wait:null,picks:{},done:false};
  lkDraw(s,R,'night');
  const id=ringing(s)!.id;
  expect(declineCall(s,R)).toBe(true);
  expect(returnCall(s,id,R)).toBe(true);
  expect(chooseCall(s,'2',R)).toBe(true);
  expect(s.link!.ev.phone11!.picks.talk).toBe('2');
  expect(returnCall(s,id,R)).toBe(false);
});

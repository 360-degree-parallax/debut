import {callCue} from '../src/ui/call-cue';
import {it,expect} from 'vitest';
import {act,enterMain,newStoryGame,R} from '../src/game';
import {drawChat,answerCall,callOptions,chooseCall,declineCall,ensureChat,returnCall,ringing} from '../src/core/chat';
import {deserialize,serialize} from '../src/core/save';
import {LINK,ensureLink,lkDraw,test as gate} from '../src/core/link-events';
import {firstCalls} from '../src/core/first-calls';

function setup(){
  const s=newStoryGame(5);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');
  act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,true);enterMain(s);
  s.day=30;s.minute=1320;s.phase='night';s.incidents=[];s.firstWeek08!.free=true;
  ensureChat(s).threads=[];
  return s;
}
const messages=new Set(['phone03','phone05','phone07','phone09','phone10','phone11','phone15','phone18','phone19']);
it('첫 팀 20편의 답마다 해당하는 후속만 한 번 온다',()=>{
  expect(new Set(firstCalls.map(e=>e.id)).size).toBe(20);
  for(const e of firstCalls){
    const i=e.beats.findIndex(b=>b.ch==='call'),beat=e.beats[i]!;
    for(const opt of beat.opts!){
      let s=setup();
      ensureLink(s).ev[e.id]={start:s.day,i,due:s.day,wait:null,picks:{},done:false};
      lkDraw(s,R,'night');
      if(messages.has(e.id)){
        expect(ringing(s)).toBeFalsy();
        s=deserialize(serialize(s))!;
        const t=s.chat!.threads.find(t=>t.tpl==='lk:'+e.id+':talk')!;
        expect(t.room).toBe(beat.who);
        expect(t.kind).toBe('member');
        expect(t.lines.length).toBeGreaterThan(beat.lines.length);
        expect(t.lines.filter(l=>l.kind!=='note').map(l=>l.text).join(' ')).toBe(beat.lines.map(l=>l[1]).join(' '));
        act.chat.reply(s,t.id,opt.id);
        expect(t.chosen).toEqual([opt.id]);
        expect(s.link!.ev[e.id]!.picks.talk).toBe(opt.id);
      }else{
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
      }
      s.day+=2;s.phase='morning';s.minute=600;
      s.processed.push('d32:practice_group.dance:T01+T02+T03+T20:a');
      lkDraw(s,R,'morning');lkDraw(s,R,'morning');
      const after=s.chat!.threads.filter(t=>t.kind!=='call'&&t.tpl!=='lk:'+e.id+':talk'&&t.tpl.startsWith('lk:'+e.id+':'));
      expect(after.map(t=>t.tpl)).toEqual(['lk:'+e.id+':'+e.beats.find(b=>b.if?.includes('pick:talk='+opt.id))!.id]);
    }
  }
});
it('부재중에서 다시 걸어 답한 후에만 후속이 열린다',()=>{
  const s=setup();
  ensureLink(s).ev.phone12={start:30,i:0,due:30,wait:null,picks:{},done:false};
  lkDraw(s,R,'night');
  const id=ringing(s)!.id;
  expect(declineCall(s,R)).toBe(true);
  expect(returnCall(s,id,R)).toBe(true);
  expect(chooseCall(s,'2',R)).toBe(true);
  expect(s.link!.ev.phone12!.picks.talk).toBe('2');
  expect(returnCall(s,id,R)).toBe(false);
});

it('108주 여섯 구간에 2·3·4·4·3·4편, 시작 가능 기간은 서로 겹치지 않는다',()=>{
  const s=setup();
  const periods=[8,24,44,64,84,108].map(end=>({end,ids:new Set<string>()}));
  for(s.day=0;s.day<=108*7;s.day++){
    const possible=firstCalls.filter(e=>e.gate.filter(g=>g.includes('day:')).every(g=>gate(s,R,g)));
    expect(possible.length).toBeLessThanOrEqual(1);
    if(s.day===108*7)expect(possible).toHaveLength(0);
    for(const e of possible)periods.find(p=>s.day<7*p.end)!.ids.add(e.id);
  }
  expect(periods.map(p=>p.ids.size)).toEqual([2,3,4,4,3,4]);
  expect([...periods[0]!.ids]).toEqual(['phone02','phone01']);
});
it('9주 이후에도 그 주의 연락가 실제 밤 뽑기에서 열리고, 다시 불러와도 중복되지 않는다',()=>{
  for(const e of firstCalls.slice(2)){
    const s=setup();
    s.day=Number(e.gate[0]!.split(':')[1]);
    s.processed.push('d1:ext_meeting.small:T02','d2:train_solo.dance:T20');
    if(e.id==='phone04') (s as any).feed={...s.feed,posts:[{author:'official',at:0}]};
    drawChat(s,'night',R);
    if(messages.has(e.id)){
      const t=s.chat!.threads.find(t=>t.tpl==='lk:'+e.id+':talk')!;
      expect(t.status,e.id).toBe('wait');
      act.chat.reply(s,t.id,'1');
    }else{
      expect(ringing(s)?.script,e.id).toBe('lk:'+e.id+':talk');
      expect(answerCall(s,R)).toBe(true);
      expect(chooseCall(s,'1',R)).toBe(true);
    }
    const x=deserialize(serialize(s))!;
    x.day++;x.phase='morning';lkDraw(x,R,'morning');
    expect(x.chat!.threads.some(t=>t.tpl==='lk:'+e.id+':after0')).toBe(true);
    x.phase='night';drawChat(x,'night',R);
    if(messages.has(e.id))expect(x.chat!.threads.filter(t=>t.tpl==='lk:'+e.id+':talk')).toHaveLength(1);
    expect(ringing(x)?.script).not.toBe('lk:'+e.id+':talk');
  }
});

it('편집본 두 장면은 승재 개인방에서 양쪽 답을 보존한다',()=>{
  for(const eid of ['a','b']){
    const e=LINK.events.find(x=>x.id===eid)!;
    const i=e.beats.findIndex(b=>b.id===eid+'2');
    for(const opt of e.beats[i]!.opts!){
      const s=setup();
      s.day=90;
      s.processed.push('d89:field_shoot.small:T03');
      ensureLink(s).ev[eid]={start:88,i,due:90,wait:null,picks:{},done:false};
      lkDraw(s,R,'night');
      const t=s.chat!.threads.find(t=>t.tpl==='lk:'+eid+':'+eid+'2')!;
      expect(t.room).toBe('T01');
      expect(t.kind).toBe('member');
      expect(t.lines.some(l=>l.kind==='note')).toBe(true);
      expect(ringing(s)).toBeFalsy();
      act.chat.reply(s,t.id,opt.id);
      expect(s.link!.ev[eid]!.picks[eid+'2']).toBe(opt.id);
    }
  }
});

it('이전 저장에 이미 울린 메뉴판 전화는 다시 걸어 마칠 수 있다',()=>{
  const s=setup(),id='call30:T02:lkphone11';
  ensureLink(s).ev.phone11={start:30,i:0,due:30,wait:id,picks:{},done:false};
  ensureChat(s).call={id,member:'T02',script:'lk:phone11:talk',at:30*1440+1320,status:'ring',urgent:false,thread:null};
  const x=deserialize(serialize(s))!;
  expect(declineCall(x,R)).toBe(true);
  expect(returnCall(x,id,R)).toBe(true);
  expect(chooseCall(x,'2',R)).toBe(true);
  expect(x.link!.ev.phone11!.picks.talk).toBe('2');
  expect(returnCall(x,id,R)).toBe(false);
});

it('전화 힌트는 먼저 답을 드러내지 않고 별도 각색 대상은 건드리지 않는다',()=>{
  expect(callCue('lk:ep06:b3a',0,false)).toBe('');
  expect(callCue('lk:ep06:b3a',5,true)).toContain('형들');
  expect(callCue('tut:call:d2:favor',0,false)).not.toContain('스피커');
  expect(callCue('call_urgent',0,false)).toContain('화장실');
  for(const id of ['call_good_news','call_cant_sleep','call_after_fight','lk:l01:c','lk:phone01:talk'])
    expect(callCue(id,0,true)).toBe('');
});

import {describe,it,expect} from 'vitest';
import {newGame} from '../src/core/setup';
import {RULES as R,TEST_FIXTURE as F} from '../src/core/config';
import {ensureChat} from '../src/core/chat';
import {startContact,contactOptions,contactView,answerContact,dueContact} from '../src/core/contact-flow';
import {monthRooms,publicFollow,snapshot} from '../src/core/contact-month';
import type {GameState} from '../src/core/model';

function state(day=58){
  const s=newGame(521,['T01','T02','T03','T20'],R,F);
  s.day=day;
  s.minute=940;
  s.company.debutDay=null;
  s.firstWeek08={personal:[],free:true};
  ensureChat(s).life={used:[],invitation:'accepted'};
  return s;
}
function play(s:GameState,id:string,a:number,b:number){
  let t=startContact(s,id,s.day*1440+s.minute)!;
  let decisions=0;
  for(let count=0;t.turn>=0&&count<20;count++){
    const opts=contactOptions(t);
    const opt=opts[opts.length===1?0:decisions++===0?a:b]!;
    expect(opt.label).toBeTruthy();
    const view=contactView(s,t,opt.id);
    if(view)expect(view.lines.every(l=>!!l.text&&l.who!==undefined)).toBe(true);
    expect(answerContact(s,t,opt.id,t.at)).toBe(true);
    expect(answerContact(s,t,opt.id,t.at)).toBe(false);
    t=s.chat!.threads.at(-1)!;
  }
  expect(t.turn).toBe(-1);
  expect(s.chat!.life!.used).toContain('side:'+id+':done');
  expect(startContact(s,id,0)).toBeUndefined();
  return s.chat!.threads;
}
describe('9~12주차 확정 연락',()=>{
  for(const id of Object.keys(monthRooms)){
    const count=id==='pick'?6:id==='passed'?1:id==='extended'?2:3;
    for(let a=0;a<count;a++)for(let b=0;b<(id==='hall'?3:id==='follow'?2:1);b++){
      it(id+' '+a+' / '+b,()=>{
        const s=state();
        const threads=play(s,id,a,b);
        if(id==='pick')expect(threads.slice(-4).map(t=>t.room)).toEqual(['T20','T01','T03','T02']);
        if(id==='clip')expect(threads.at(-1)!.at).toBeGreaterThanOrEqual((s.day+1)*1440);
        if(id==='hall'){
          expect(s.chat!.life!.used).toContain('side:hall:answer:'+a);
          expect(s.chat!.life!.used).toContain('side:hall:second:'+b);
        }
        if(id==='follow')expect(threads.some(t=>t.lines.some(l=>l.text.includes('환기 때문에')))).toBe(b===0);
      });
    }
  }
  it('초안 첫 문구 대신 실제 두 번째 답장과 영상 열람을 사용한다',()=>{
    const s=state();
    const t=startContact(s,'card',32*1440)!;
    t.read=true;
    t.lines.push({from:'T01',text:'걔가 진짜 저희 회사에 오디션 보고 싶다고 해서요',at:t.at});
    expect(snapshot(s)).toMatchObject({clip:'',apply:'1'});
    t.status='done';
    expect(snapshot(s).clip).toBe('1');
    const letter={...t,room:'T02',life:'free-letter',chosen:['r1','close']};
    s.chat!.threads.push(letter);
    expect(snapshot(s).draft).toBe('');
    for(const [i,value] of ['a','b','c'].entries()){
      letter.chosen=['r'+i,'follow'];
      expect(snapshot(s).draft).toBe(value);
    }
  });
  it('평가 카드 확인, 발표 및 연장 분리',()=>{
    const s=state(77);
    play(s,'draft',2,0);
    s.day=84;
    const result={day:83,debut:true,pass:true,seen:false,extension:null};
    s.opening={evals:[result]} as unknown as GameState['opening'];
    expect(dueContact(s,'night')).toBeUndefined();
    result.seen=true;
    expect(dueContact(s,'night')).toBeUndefined();
    s.company.debutDay=84;
    expect(dueContact(s,'night')).toBe('passed');
    Object.assign(result,{pass:false,extension:{days:28}});
    expect(dueContact(s,'night')).toBe('extended');
    play(s,'extended',1,0);
    publicFollow(s);
    expect(s.chat!.life!.used).not.toContain('side:debutLetter');
  });
});

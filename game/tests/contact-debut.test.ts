import {describe,it,expect} from 'vitest';
import {newGame} from '../src/core/setup';
import {RULES as R,TEST_FIXTURE as F} from '../src/core/config';
import {ensureChat} from '../src/core/chat';
import {startContact,contactOptions,contactView,answerContact,dueContact} from '../src/core/contact-flow';
import {debutRooms,debutEpisode,dueDebut,syncDebut} from '../src/core/contact-debut';
import type {GameState} from '../src/core/model';

function state(day=84){
  const s=newGame(521,['T01','T02','T03','T20'],R,F);
  s.day=day;
  s.minute=940;
  s.company.debutDay=84;
  s.incidents=[];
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
    s.chat=structuredClone(s.chat!);
    t=s.chat.threads.at(-1)!;
  }
  expect(t.turn).toBe(-1);
  expect(s.chat!.life!.used).toContain('side:'+id+':done');
  expect(startContact(s,id,0)).toBeUndefined();
  return s.chat!.threads;
}

describe('첫 무대부터 4주',()=>{
  for(const id of Object.keys(debutRooms))for(const pub of [false,true])for(const n of [0,1,2]){
    it(id+' '+pub+' '+n,()=>{
      const s=state();
      s.chat!.life!.used.push('side:practiceFile','side:sawPrerec');
      if(pub){
        s.feed={posts:[{kind:'official',at:84*1440,text:'단체 풀캠'}]} as unknown as GameState['feed'];
      }
      const threads=play(s,id,n,0);
      expect(s.chat!.life!.used).toContain('side:'+id+':answer:'+n);
      if(id==='secondLeft')expect(s.chat!.life!.used).toContain('side:secondLeft:'+(pub?'p':'i')+n);
      if(id==='sixCards')expect(threads.at(-1)!.at).toBe(85*1440+540);
      if(id==='hallway')expect(threads.at(-1)!.room).toBe('T03');
    });
  }
  it('연장 중에는 열지 않고 실제 데뷔일에 맞춘다',()=>{
    const s=state(98);
    s.company.debutDay=null;
    s.chat!.life!.used.push('side:practiceFile');
    expect(dueContact(s,'night')).toBeUndefined();
    s.company.debutDay=91;
    expect(dueDebut(s)).toBeUndefined();
    s.day=105;
    expect(dueDebut(s)).toBe('secondLeft');
    s.chat!.life!.pushDay=s.day;
    expect(dueDebut(s)).toBeUndefined();
  });
  it('게시 보류와 원본 소실, C 약속의 재접속 회수',()=>{
    const s=state(106);
    s.feed={posts:[{kind:'official',at:84*1440,text:'무대 풀캠',rx:{pending:true}}]} as unknown as GameState['feed'];
    s.chat!.life!.used.push('side:secondLeft:p2');
    expect(dueDebut(s)).toBe('resolution');
    const paused=startContact(s,'resolution',s.day*1440)!;
    expect(paused.lines.some(l=>l.text.includes('샴푸'))).toBe(true);
    expect(dueDebut(s)).toBeUndefined();
    s.chat!.life!.used.push('side:practiceFile');
    const again=startContact(s,'resolution',s.day*1440)!;
    expect(again.lines.some(l=>l.text.includes('샴푸'))).toBe(false);
    expect(again.lines.some(l=>l.text.includes('전체 연습'))).toBe(true);
  });
  it('공개판과 사내판을 섞지 않는다',()=>{
    for(const h of ['p0','p1','p2','i0','i1','i2','']){
      const msg=(full:string)=>debutEpisode('resolution',{history:h,full,local:'1'}).parts[0]!.lines!;
      expect(msg('').includes('@토요일에비')).toBe(false);
      expect(msg('1').includes('샴푸')).toBe(h==='p2');
    }
    expect(debutEpisode('pinkBag',{replay:'1'}).parts[1]!.answers).toHaveLength(3);
    expect(debutEpisode('pinkBag',{}).parts).toHaveLength(1);
  });
  it('공개 허락 없는 내부 기념사진과 미발매 앨범은 건너뛴다',()=>{
    const s=state(101);
    s.chat!.life!.used.push('side:hallway:done');
    syncDebut(s);
    expect(s.inbox.some(x=>x.id.startsWith('story:debut-'))).toBe(false);
  });
});

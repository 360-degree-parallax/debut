import { describe, expect, it } from 'vitest';
import { newTestGame, R } from '../src/game';
import { ensureChat } from '../src/core/chat';
import { ensureFeed } from '../src/core/feed';
import { arrivals, alertGate, newAlert } from '../src/ui/channel-alerts';
import { snapOf, sfxForChange } from '../src/ui/sfx-watch';

function setup() {
  const s = newTestGame();
  s.day = 14;
  s.inbox = [];
  ensureChat(s).threads = [];
  return s;
}

describe('업무폰 수신음', () => {
  it('단톡, 개인톡, 메일, 시스템, 기사에 맞는 소리가 나고 읽으면 조용하다', () => {
    const s = setup();
    for (const channel of ['group','dm','mail','system','news'] as const) {
      const before = snapOf(s);
      s.inbox.push({id:channel, day:s.day, minute:s.minute, channel, from:s.members[0]!.id, to:'manager', text:'', read:false});
      const after = snapOf(s);
      expect(sfxForChange(before,after),channel).toBe(channel==='news'?'pulseAlert':channel==='group'||channel==='dm'?'receive':'postAlert');
      s.inbox.at(-1)!.read = true;
      expect(sfxForChange(after,snapOf(s))).toBeNull();
    }
  });
  it('예약된 LINK는 도착한 뒤에만 울리고 전화와 내 발신은 따로 처리한다', () => {
    const s = setup(), at = s.day*1440+s.minute+1;
    const before = arrivals(s);
    const chat = ensureChat(s);
    const room = s.members[0]!.id;
    chat.threads.push({id:'scheduled',room,kind:'member',tpl:'test',at,members:[room],lines:[{from:room,text:'',at}],turn:0,status:'wait',read:false,chosen:[],vars:{}});
    expect(newAlert(before,arrivals(s))).toBeNull();
    s.minute++;
    expect(newAlert(before,arrivals(s))).toBe('receive');
    chat.threads[0]!.kind='call';
    expect(newAlert(before,arrivals(s))).toBeNull();
    chat.threads[0]!.kind='first';
    chat.threads[0]!.lines[0]!.from='manager';
    expect(newAlert(before,arrivals(s))).toBeNull();
  });
  it('예약 글, 공식 글은 조용하고 같은 개수의 다른 새 글은 감지한다', () => {
    const s = setup(), f = ensureFeed(s,R);
    const before = arrivals(s);
    f.posts.push({id:'post1',at:s.day*1440+s.minute+1,kind:'fan',author:'fan',photo:null,text:'',likes:0,comments:0,lines:[],signal:null});
    expect(newAlert(before,arrivals(s))).toBeNull();
    s.minute++;
    const after = arrivals(s);
    expect(newAlert(before,after)).toBe('pulseAlert');
    f.posts.at(-1)!.id='post2';
    expect(newAlert(after,arrivals(s))).toBe('pulseAlert');
    f.posts.at(-1)!.kind='official';
    expect(newAlert(before,arrivals(s))).toBeNull();
  });
  it('같은 순간은 LINK 우선, 연속 수신은 한 번, 다른 채널은 독립', () => {
    const a = {receive:[],pulseAlert:[],postAlert:[]};
    expect(newAlert(a,{receive:['l'],pulseAlert:['p'],postAlert:['m']})).toBe('receive');
    expect(newAlert(a,{...a,pulseAlert:['p'],postAlert:['m']})).toBe('postAlert');
    const pass=alertGate();
    expect([pass('receive',0),pass('receive',100),pass('receive',1800),pass('postAlert',1900),pass('receive',4500)]).toEqual([true,false,false,true,true]);
  });
});

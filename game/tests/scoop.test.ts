import { expect, it } from 'vitest';
import { act, newTestGame, R } from '../src/game';
import { forceIncident } from '../src/core/incidents';
import { drawCards } from '../src/core/hand';
import { postRows } from '../src/core/post';
import { readScoop, scoopList } from '../src/core/scoop';
import { serialize, deserialize } from '../src/core/save';
import { openIncidentCount, unreadMail } from '../src/ui/badges';
import feed from '../data/feed.json';
import copy from '../data/scoop.json';

it('섭외를 놓친 기록은 POST에서만 열 수 있다',()=>{
  const s = newTestGame(5);
  s.hand!.cards = [];
  drawCards(s,4,R,{allowUrgent:false});
  s.day += Math.max(R.hand.expireDays.grow,R.hand.expireDays.chance);
  s.mode = 'active';
  act.hand.ensure(s);
  const m = s.inbox.find(m=>m.id.startsWith('d'+s.day+':lost'))!;
  expect(m.channel).toBe('system');
  expect(postRows(s,R).some(row=>row.id==='msg:'+m.id)).toBe(true);
  expect(scoopList(s).some(a=>a.message.id===m.id)).toBe(false);
});

it('기사 읽음은 대응 완료와 독립적이며 오래된 사건도 놓치지 않는다',()=>{
  const s = newTestGame(6);
  const inc = forceIncident(s,'live_slip',[s.members[0]!.id])!;
  for (let i=0;i<45;i++) s.inbox.push({id:'n'+i,day:s.day,minute:s.minute+i,channel:'news',text:'속보',from:'system',to:'manager',read:false});
  const lead = scoopList(s)[0]!;
  expect(lead.title).toContain(s.members[0]!.name);
  expect(lead.incident?.uid).toBe(inc.uid);
  readScoop(s,lead.message.id);
  expect(unreadMail(s,['news'])).toBe(45);
  readScoop(s);
  const back = deserialize(serialize(s));
  expect(unreadMail(back,['news'])).toBe(0);
  expect(openIncidentCount(back,['news'])).toBe(1);
  expect(scoopList(back)[0]!.pending).toBe(true);
  act.choose(back,inc.uid,'wait');
  expect(openIncidentCount(back,['news'])).toBe(0);
  expect(scoopList(back).find(a=>a.incident?.uid===inc.uid)?.incident?.status).toBe('done');
});

it('모든 기본 기사와 모니터링 원고가 연결되고 기자명은 제목과 분리된다',()=>{
  const s = newTestGame(1);
  for (const key of Object.keys(copy.incidents)) forceIncident(s,key,[s.members[0]!.id]);
  expect(scoopList(s).filter(a=>a.body && !a.title.includes('{'))).toHaveLength(Object.keys(copy.incidents).length);
  for (const key of Object.keys(feed.news)) s.inbox.push({id:'feed:news:'+key+':d1',day:1,minute:0,channel:'news',from:'system',to:'manager',read:false,text:'[연예부 한 기자] 기사 제목'});
  for (const a of scoopList(s).filter(a=>a.message.id.startsWith('feed:news:'))) {
    expect(a.title).toBe('기사 제목');
    expect(a.byline).toBe('연예부 한 기자');
    expect(a.body).toBeTruthy();
  }
});

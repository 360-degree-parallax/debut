import { expect, it } from 'vitest';
import scripts from '../data/fandom-followup.json';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { ensureActivity } from '../src/core/activity';
import { advanceDays } from '../src/core/day';
import { actions, currentResponse, dismissResponse, respond } from '../src/core/fandom-response';
import { deliverFollowups } from '../src/core/fandom-followup';
import { publishFandom } from '../src/core/project-fandom';
import { deserialize, serialize } from '../src/core/save';
import { openWeek, startWeek, continueWeek } from '../src/core/week';
import type { GameState } from '../src/core/model';

const members = ['T01','T02','T03','T20'] as const;
const jobs = ['advert','acting','editing','lyrics','music'] as const;
const mail = (s: GameState) => s.inbox.filter(m=>m.id.startsWith('fandom:link:'));
function scene(id:string,job:string,day=33) {
  const s = newGame(9,[...members],R,F);
  s.calendar={day0Weekday:0,comebacks:[]};
  s.company.debutDay=0;
  s.day=day;
  ensureActivity(s,R,F);
  s.processed.push(`personal:fandom:${day}:${job}:${id}:split`);
  publishFandom(s);
  s.day++;
  return s;
}

for(const id of members) for(const job of jobs) it.each(actions)(id+' '+job+' %s · 선택과 전달을 각각 한 번만',action=>{
  const s=scene(id,job);
  const key=currentResponse(s)!.key;
  expect(respond(s,key,action)).toBe(true);
  const back=deserialize(serialize(s));
  expect(respond(back,key,action)).toBe(false);
  expect(dismissResponse(back,key)).toBe(true);
  const delay=id==='T03'?3:1;
  advanceDays(back,delay-1,R,F);
  expect(mail(back)).toHaveLength(0);
  advanceDays(back,1,R,F);
  const lines=action==='wait'?scripts[id].wait[job]:scripts[id][action];
  expect(mail(back).map(m=>m.text)).toEqual(lines);
  for(const m of mail(back)) expect(m).toMatchObject({
    day:34+delay,minute:R.dayStartMinute,channel:'dm',from:id,to:'manager',read:false,
  });
  const saved=deserialize(serialize(back));
  deliverFollowups(saved);
  expect(mail(saved)).toEqual(mail(back));
  expect(saved.processed.filter(k=>k.startsWith('sent:fandom:link:'))).toHaveLength(1);
  for(const line of lines) expect(JSON.stringify(saved.feed)).not.toContain(line);
});
it('대응하지 않은 사건은 무대응 선택과 구분',()=>{
  const s=scene('T01','advert');
  advanceDays(s,3,R,F);
  expect(mail(s)).toHaveLength(0);
});
it('주간 결산까지 진행해도 도하가 사흘째 보낸 순서와 날짜를 유지',()=>{
  const s=scene('T03','editing',27);
  const key=currentResponse(s)!.key;
  respond(s,key,'wait');
  dismissResponse(s,key);
  s.mode='offseason';
  const quiet={...R,offseason:{...R.offseason,incidents:{...R.offseason.incidents,rateScale:0}}};
  openWeek(s,quiet,F);
  startWeek(s,quiet,true);
  continueWeek(s,quiet,F);
  expect(s.week?.phase).toBe('summary');
  expect(mail(s).map(m=>m.text)).toEqual(scripts.T03.wait.editing);
  expect(mail(s).every(m=>m.day===31)).toBe(true);
});
it('같은 날 두 사건의 후일담이 겹쳐도 각각 개인방으로 전달하고 관계는 그대로 유지',()=>{
  const s=scene('T03','music');
  respond(s,currentResponse(s)!.key,'protect');
  advanceDays(s,1,R,F);
  s.processed.push('personal:fandom:35:lyrics:T20:split');
  publishFandom(s);
  advanceDays(s,1,R,F);
  respond(s,currentResponse(s)!.key,'wait');
  s.day++;
  const before=serialize(s);
  deliverFollowups(s);
  expect(s.rel).toEqual(deserialize(before).rel);
  expect(mail(s).map(m=>m.text)).toEqual([...scripts.T03.protect,...scripts.T20.wait.lyrics]);
  expect(new Set(mail(s).map(m=>m.id)).size).toBe(mail(s).length);
});
it('팀을 떠난 멤버 이름으로 보내지 않는다',()=>{
  const s=scene('T02','advert');
  respond(s,currentResponse(s)!.key,'team');
  s.members=s.members.filter(m=>m.id!=='T02');
  s.day++;
  deliverFollowups(s);
  expect(mail(s)).toHaveLength(0);
});

// DEC-197 하루씩 진행: 하루 진행 중에 답할 기회 없이 만료되던 사건. 오늘 첫 사건에서 멈추고(「일이 있는 날」),
// 둘째부터는 그날이 끝날 때까지 열어 두며, 답하지 않고 넘기면 지금 규칙대로 처리한다. 사건 값(기한 · 효과)은 그대로.
import {answerStories} from './answer-stories';
import {describe,expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft,launch} from '../src/core/studio';
import {assignBlock} from '../src/core/week-blocks';
import {confirmWeek} from '../src/core/week-plan';
import {needsChoice} from '../src/core/week-auto';
import {dayStop,dueOf,forceIncident,incidentDef} from '../src/core/incidents';
import {dueLink} from '../src/core/link-follow';

function confirmed(daily:boolean){
  const s=newStoryGame(3);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
  s.day=70;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';
  s.calendar??={comebacks:[],day0Weekday:0} as never;
  s.firstWeek08??={personal:[],free:true} as never;
  ensureHand(s,R);
  let w=draft(s,R);
  ['live','live'].forEach((id,b)=>{w=assignBlock(s,w,R,b,id).next});
  s.studio=w;
  expect(confirmWeek(s,draft(s,R),R,{daily})).toBe(true);
  s.cooldown={};
  return s;
}
const run=(s:ReturnType<typeof confirmed>)=>{let r=act.week.run(s);if(s.chat?.call?.status==='ring'){act.chat.decline(s);r=act.week.run(s)}return r};
const answer=(s:ReturnType<typeof confirmed>,uid:string)=>{
  const def=incidentDef(s.incidents.find(i=>i.uid===uid)!.id)!;
  expect(act.choose(s,uid,def.options.find(o=>!o.need)!.id)).not.toBeNull();
};
const begin=(s:ReturnType<typeof confirmed>)=>{expect(launch(s,draft(s,R),R,true)).toBe(true);act.start(s);expect(s.phase).toBe('running')};
const family=(s:ReturnType<typeof confirmed>)=>forceIncident(s,'family_call',[s.members[0]!.id])!;

describe('일이 있는 날', () => {
  it('아침에 온 일에서 하루 진행을 멈추고, 고르면 남은 시간을 이어 감', () => {
    const s=confirmed(true),inc=family(s);
    const r=act.week.run(s);
    expect([r.stop,s.phase,inc.status]).toEqual(['choice','morning','open']);
    expect(needsChoice(s,R)).toBe('incident');
    expect(dayStop(s)?.uid).toBe(inc.uid);
    answer(s,inc.uid);
    expect(inc.status).toBe('done');
    run(s);
    expect([s.day,s.phase]).toEqual([70,'night']);
  });
  it('진행 중에 온 일은 기한(3시간)이 업무 도중이어도 만료되지 않고 거기서 멈춤', () => {
    const s=confirmed(true);
    begin(s);
    const inc=family(s),at=s.minute;
    act.finishAll(s);
    expect([s.phase,s.minute,inc.status]).toEqual(['running',at,'open']);
    answer(s,inc.uid);
    act.finishAll(s);
    expect(s.minute).toBeGreaterThan(inc.deadline-s.day*1440);
  });
  it('한 날에 하나만 멈춤. 둘째는 하루가 끝날 때까지 열려 있고, 넘기면 기본값으로 처리', () => {
    const s=confirmed(true),first=family(s);
    run(s);answer(s,first.uid);
    s.cooldown={};
    const second=forceIncident(s,'duo_request',[s.members[1]!.id])!;
    expect(dayStop(s)).toBeUndefined();
    run(s);
    expect([s.phase,second.status]).toEqual(['night','open']);
    expect(dueOf(s,second)).toBe(s.day*1440+1439);
    expect(dueLink(s)).toBeUndefined(); // 창으로 막지 않고 하루 화면에서 답함
    expect(needsChoice(s,R)).toBe('');
    answerStories(s); // 이야기 LINK는 답해야 넘어간다
    expect(act.week.next(s,70)).not.toBeNull();
    expect(second.status).toBe('expired');
  });
  it('하루씩이 아닌 진행은 지금 그대로(기한이 지나면 처리)', () => {
    const s=confirmed(false),inc=family(s);
    begin(s);act.finishAll(s);
    expect(inc.status).toBe('expired');
    expect(dayStop(s)).toBeUndefined();
  });
});

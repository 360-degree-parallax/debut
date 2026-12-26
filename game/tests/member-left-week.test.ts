import {describe,expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft,issue} from '../src/core/studio';
import {assignBlock,WEEKDAYS} from '../src/core/week-blocks';
import {removeMember} from '../src/core/setup';
import {bundle} from '../src/core/week-grid';
import type {GameState} from '../src/core/model';

function morning(s:GameState,day:number){s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';s.queue=[];ensureHand(s,R)}
/** 2주차 월요일에 월~금을 짠 뒤 멤버 한 명이 빠짐 */
function planned(acts:string[],gone?:string){
  const s=newStoryGame(7);
  act.nameCompany(s,'회사');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'팀');act.t4.done(s,false);
  s.calendar={comebacks:[],day0Weekday:0};s.firstWeek08={personal:[]} as never;
  morning(s,14);
  let w=draft(s,R);
  acts.forEach((id,d)=>{const r=assignBlock(s,w,R,d,id,WEEKDAYS);expect(r.error).toBe('');w=r.next});
  s.studio=w;
  if(gone)removeMember(s,gone);
  return s;
}

describe('주 중간에 멤버가 빠진 뒤에도 평일이 이어짐',()=>{
  const acts=['practice','letter','free','joint','camera'];
  for(const gone of ['T01','T20'])it(gone+' 탈퇴: 모든 요일이 막히지 않고, 못 하는 칸만 비고 이유가 남음',()=>{
    const s=planned(acts,gone);
    for(let d=0;d<5;d++){
      morning(s,14+d);
      const w=draft(s,R);
      expect([d,issue(s,w,R)]).toEqual([d,'']);
      expect(w.jobs.flatMap(bundle).flatMap(j=>j.members)).not.toContain(gone);
      s.studio=w;
    }
    // 개인 일은 남은 세 명이 그대로, 네 명 합동 칸만 비움
    expect(bundle(s.studio!.calendar[1]!).map(j=>j.members[0]).sort()).toEqual(s.members.map(m=>m.id).sort());
    expect(s.studio!.calendar[3]).toBeUndefined();
    expect(s.studio!.left?.length).toBe(1);
  });
  it('오늘 아침에 빠져 오늘 일이 모두 비면 기본 일정으로 채워 하루가 시작된다(멈춘 저장도 풀림)',()=>{
    const t=planned(acts);
    morning(t,17);t.studio=draft(t,R);
    expect(t.studio!.jobs.length).toBeGreaterThan(0);
    t.studio!.plan??={} as never;
    removeMember(t,'T01');
    const now=draft(t,R);
    expect(now.left?.length).toBe(1);expect(now.jobs.length).toBeGreaterThan(0);expect(issue(t,now,R)).toBe('');
    // 고치기 전에 저장된 빈 오늘
    t.studio={...now,jobs:[]};
    expect(draft(t,R).jobs.length).toBeGreaterThan(0);
  });
});

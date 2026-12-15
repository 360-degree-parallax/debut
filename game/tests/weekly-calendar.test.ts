import {expect,it} from 'vitest';
import {act,F,newTestGame,R} from '../src/game';
import {careerCalendar,dayLabel} from '../src/core/calendar';
import {clockLabel} from '../src/core/homeview';
import {CORE_SKILLS} from '../src/core/model';
import {newGame} from '../src/core/setup';
import {newOpeningGame,finishPrologue,togglePick,confirmTeam,openingNight} from '../src/core/opening';
import {openReport} from '../src/core/notebook';
import {openWeek} from '../src/core/week';
import {availableSong} from '../src/core/one-song';
import {serialize,deserialize} from '../src/core/save';

it('첫 7일은 DAY, 다음 날은 준비 2주차, day 83은 DAY 84다',()=>{
  const s={company:{debutDay:null},opening:{extensions:0},day:0};
  for (;s.day<7;s.day++) expect(careerCalendar(s,R).label).toBe('DAY 0'+(s.day+1));
  expect(careerCalendar(s,R).label).toBe('준비 2주차');
  s.day=83;
  expect(dayLabel(s.day)).toBe('DAY 84');
  expect(careerCalendar(s,R)).toMatchObject({label:'준비 12주차',daysToDebut:0,graduation:null});
});

it.each([0,1,2])('실제 데뷔 평가와 연장 %i회 이후의 주차·기념일',extensions=>{
  const s=newOpeningGame(5,R,F);
  finishPrologue(s,'한결','f','nerve',R);
  for(const c of s.opening!.select!.cands.slice(0,R.opening.debutTeamSize)) togglePick(s,c.member.id,R);
  expect(confirmTeam(s,R,F).error).toBeNull();
  for(const cp of R.opening.checkpoints.filter(c=>!c.debut)) {
    s.day=cp.day;
    openingNight(s,R,F);
  }
  for(let i=0;i<=extensions;i++){
    s.day=s.checkpoint.day;
    expect(s.day).toBe(83+28*i);
    for(const m of s.members) for(const k of CORE_SKILLS) m.skills[k]=i===extensions?100:0;
    openingNight(s,R,F);
    if(i<extensions){
      expect(s.company.debutDay).toBeNull();
      expect(clockLabel(s,R)).toEqual({kind:'debut',n:28});
      expect(careerCalendar(s,R).graduation).toBeNull();
    }
  }
  const debut=83+28*extensions;
  expect(s.company.debutDay).toBe(debut);
  expect(careerCalendar(s,R)).toMatchObject({label:'데뷔일',graduation:debut+672});
  for(let d=1;d<=672;d++){
    s.day=debut+d;
    const clock=careerCalendar(s,R);
    expect(clock.week).toBe(Math.ceil(d/7));
    expect(clockLabel(s,R)).toEqual({kind:'year',year:Math.floor(d/336)+1});
  }
  expect(careerCalendar(s,R).label).toBe('데뷔 후 96주차');
  expect((s.day+1-7)/7).toBe(107+4*extensions);
});

it('수첩의 공연은 연장 이전 기념일에 열리지 않는다',()=>{
  const s=newGame(7,['T02','T01','T03','T20'],R,F);
  s.company.debutDay=111;
  for(const day of [755,782,783,784]){
    s.day=day;
    expect(availableSong(s,R)).toBe(day>=783);
  }
});

it('주중 월말에 멈추고 저장 후 결재를 닫으면 남은 일정만 한 번 처리한다',()=>{
  const s=newTestGame(7);
  s.calendar={comebacks:[],day0Weekday:2};
  s.day=26;
  s.mode='offseason';
  openWeek(s,R,F);
  const w=s.week!;
  w.drawn=[...w.days];
  expect(act.weekRun(s,true)).toBeFalsy();
  expect(s.day).toBe(27);
  expect(w.phase).toBe('running');
  expect(openReport(s)?.day).toBe(27);
  const resumed=deserialize(serialize(s));
  act.closeNotebook(resumed);
  expect(resumed.day).toBe(w.days.at(-1)!+1);
  expect(resumed.week?.phase).toBe('summary');
  expect(openReport(resumed)).toBeUndefined();
  expect(resumed.reports?.filter(r=>r.day===27)).toHaveLength(1);
  const done=serialize(resumed);
  act.closeNotebook(resumed);
  expect(serialize(resumed)).toBe(done);
});

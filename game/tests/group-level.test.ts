import { describe, expect, it } from 'vitest';
import { act, newStoryGame, newTestGame, R, F } from '../src/game';
import { closeLevelDay, concert, confirmGraduation, graduationDue, levelView, recordPerformance } from '../src/core/group-level';
import { deserialize, serialize } from '../src/core/save';
import { endDay } from '../src/core/day';
import { openWeek } from '../src/core/week';

const span = R.groupLevel.months*R.idol.monthDays;

function team(day=0,debut:number|null=83) {
  const s = newTestGame(7);
  s.company.debutDay=debut;
  s.day=day;
  return s;
}

describe('그룹 레벨과 1부 졸업',()=>{
  it('첫 주는 무료이며 데뷔가 밀리면 준비 경험치까지만 인정한다',()=>{
    const s=team(0,null);
    for (;s.day<7;s.day++) { recordPerformance(s,R,'great'); closeLevelDay(s,R); }
    expect(levelView(s,R)).toMatchObject({xp:0, level:1});
    s.day=137;
    closeLevelDay(s,R);
    expect(levelView(s,R).level).toBe(3);
    expect(concert(s,R)).toBeUndefined();
    s.company.debutDay=138;
    s.day++;
    closeLevelDay(s,R);
    expect(levelView(s,R)).toMatchObject({level:4,anniversary:138+span});
  });
  it('하루 마감 경로에서 지급하며 중복 정산과 저장 복구에 안전하다',()=>{
    const s=team(85);
    s.phase='night';
    recordPerformance(s,R,'great');
    recordPerformance(s,R,'success');
    const loaded=deserialize(serialize(s));
    endDay(loaded,R,F);
    expect(loaded.groupLevel).toMatchObject({turns:25,bonus:Math.floor(R.groupLevel.base*R.groupLevel.bonusPercent/100),closed:85});
    const g=serialize(loaded);
    loaded.day--;
    closeLevelDay(loaded,R);
    loaded.day++;
    expect(serialize(loaded)).toBe(g);
  });
  it('직접 연 팬 행사의 실제 성과를 반영하고 재승인 실패로 중복 지급하지 않는다',()=>{
    const s=newStoryGame(7);
    act.nameCompany(s,'온결엔터');
    act.prologue(s,'한결','f','nerve');
    s.day=85;
    s.company.debutDay=83;
    s.company.balance=30_000_000;
    s.group.popularity=45;
    for(const m of s.members) Object.assign(m.state,{stamina:95,motivation:95,mental:95});
    expect(act.dorm.fan(s,'host_small').ok).toBe(true);
    expect(s.groupLevel?.pending).toBe(30);
    expect(act.dorm.fan(s,'host_small').ok).toBe(false);
    closeLevelDay(s,R);
    expect(s.groupLevel?.bonus).toBe(Math.floor(R.groupLevel.base*R.groupLevel.bonusPercent/100));
  });
  it.each(['great','fail'] as const)('%s 성적으로 280턴을 환산하며 졸업 날짜는 같다',grade=>{
    const s=team(0,null);
    let early=false;
    for (;s.day<83+span;s.day++) {
      if (s.day===83) s.company.debutDay=83;
      recordPerformance(s,R,grade);
      closeLevelDay(s,R);
      if (s.day<82+span && levelView(s,R).level===30) early=true;
      expect(graduationDue(s,R)).toBe(false);
    }
    expect(early).toBe(grade==='great');
    expect(s.groupLevel?.turns).toBe(280);
    expect(s.groupLevel!.bonus).toBeLessThanOrEqual(280*30);
    expect(concert(s,R)?.venue).toBe(grade==='great'?'large':'small');
  });
  it('구버전 저장은 날짜로 기본치만 복구하고 졸업 결과는 한 번만 기록한다',()=>{
    const s=team(83+span+5);
    const before=serialize(s);
    expect(concert(s,R)).toMatchObject({day:83+span,venue:'small'});
    expect(serialize(s)).toBe(before);
    expect(confirmGraduation(s,R)).toBe(true);
    const restored=deserialize(serialize(s));
    expect(confirmGraduation(restored,R)).toBe(false);
    expect(restored.groupLevel?.graduation?.day).toBe(83+span);
    delete restored.groupLevel;
    expect(serialize(restored)).toBe(before);
  });
  it('월 길이와 레벨 상한을 설정에서 읽으며 자금·기력·계약과 분리한다',()=>{
    const rules={...R,idol:{...R.idol,monthDays:30},groupLevel:{...R.groupLevel,thresholds:[0,100]}};
    const s=team(83+719);
    expect(concert(s,rules)).toBeUndefined();
    s.day++;
    expect(concert(s,rules)).toMatchObject({level:2,venue:'large'});
  });
  it('공백기 주중에는 공연일에 멈추고 저장 후 확인하면 남은 날만 이어 간다',()=>{
    const s=team(span+1,3);
    s.calendar={comebacks:[],day0Weekday:0};
    s.mode='offseason';
    openWeek(s,R,F);
    s.week!.drawn=[...s.week!.days];
    expect(act.weekRun(s,true)).toBeFalsy();
    expect(s.day).toBe(span+3);
    expect(s.week?.phase).toBe('running');
    const resumed=deserialize(serialize(s));
    act.graduate(resumed);
    expect(resumed.day).toBe(span+7);
    expect(resumed.week?.phase).toBe('summary');
    expect(resumed.groupLevel?.graduation?.day).toBe(span+3);
    const done=serialize(resumed);
    act.graduate(resumed);
    expect(serialize(resumed)).toBe(done);
  });
});

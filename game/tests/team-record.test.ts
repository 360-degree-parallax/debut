// DEC-225 팀 기록 「색이 차는 포스터」: 기준 · 지난주 선 · 이번 주에 칠한 날 · 팬 0건 · 포스터 한 번만 · 옛 저장 · 새로고침.
import {describe,expect,it} from 'vitest';
import {act,newStoryGame,R,F} from '../src/game';
import {serialize,deserialize} from '../src/core/save';
import {SAVE_VERSION,CORE_SKILLS,type GameState} from '../src/core/model';
import {ensureHand} from '../src/core/hand';
import {draft} from '../src/core/studio';
import {points} from '../src/core/points';
import {totalMentions,audience} from '../src/core/audience';
import {targets} from '../src/core/week-goal';
import {recordMorning} from '../src/core/weekly-record';
import {basisOf,dayCard,dayTalk,grantPosters,lastWeekScore,litHeight,moreOptions,pendingPosters,percent,posterId,posters,scoreOf,weekPaint} from '../src/core/team-record';
import {GALLERY,homePhoto,setHomePhoto} from '../src/ui/gallery-defs';

function setup(seed=3,day=7){
  const s=newStoryGame(seed);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
  s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';ensureHand(s,R);
  s.calendar??={comebacks:[],day0Weekday:0} as never;s.firstWeek08??={personal:[]} as never;
  return s;
}
const raise=(s:GameState,id:string,score:number)=>{const m=s.members.find(x=>x.id===id)!;for(const k of CORE_SKILLS)m.skills[k]=score/R.studio.pointScale};

describe('포스터 높이', ()=>{
  it('데뷔 전 = 본업 실력 / 다음 평가 기준, 0%라도 아래는 보임',()=>{
    const s=setup();
    const limit=targets(s,R)!.limit;
    expect(basisOf(s,R,0)).toMatchObject({kind:'eval',low:0,high:limit});
    raise(s,'T01',0);
    const p=posters(s,R).find(x=>x.id==='T01')!;
    expect(p.ratio).toBe(0);
    expect(percent(p.ratio)).toBe(0);
    expect(litHeight(p.ratio,R)).toBe(R.teamRecord.floor);
    expect(percent(0.999)).toBe(99);
  });
  it('데뷔 뒤 = 지금 등급에서 다음 등급까지',()=>{
    const s=setup();s.company.debutDay=0;
    const g=R.notebook.skillGrade;
    expect(basisOf(s,R,g.C+10)).toEqual({kind:'grade',low:g.C,high:g.B});
  });
  it('지난주 기록이 없는 첫 주에는 지난주 선이 없음',()=>{
    const s=setup(3,2);
    expect(lastWeekScore(s,R,'T01')).toBeNull();
    expect(posters(s,R).every(p=>p.lastRatio===null&&p.gain===null)).toBe(true);
  });
  it('이번 주 늘어난 만큼 = 지금 - 월요일 아침',()=>{
    const s=setup();
    recordMorning(s,R);
    const before=scoreOf(s,'T01',R);
    s.day=8;raise(s,'T01',before+300);recordMorning(s,R);
    const p=posters(s,R).find(x=>x.id==='T01')!;
    expect(p.gain).toBe(scoreOf(s,'T01',R)-before);
    const painted=weekPaint(s,R);
    expect(painted[0]!.day).toBe(7);
    expect(painted[0]!.gains.T01).toBe(p.gain);
  });
});

describe('쉬는 날 · 팬 0건 · 대화', ()=>{
  it('일이 없던 날은 쉬는 날',()=>{
    const s=setup();
    expect(dayCard(s,R,7).title).toBe('쉬는 날');
    expect(weekPaint(s,R)).toEqual([]);
  });
  it('팬 이야기 0건이어도 셀 수 있음',()=>{
    const s=setup();if(s.feed)s.feed.posts=[];
    expect(totalMentions(audience(s,R).row)).toBe(0);
  });
  it('남은 기록이 없으면 다시 보기도 없음',()=>{
    const s=setup();
    expect(dayTalk(s,R,1)).toBeNull();
    s.firstWeek08!.practiceAnswer='yes';
    expect(dayTalk(s,R,0)!.length).toBeGreaterThan(0);
  });
  it('연습 하나 더: 빈 날에 세 장까지, 고르기만으로는 아무것도 바뀌지 않음',()=>{
    const s=setup();draft(s,R);s.studio=draft(s,R);
    const before=JSON.stringify([s.studio,s.members,s.company.balance]);
    const more=moreOptions(s,R,F,'T01');
    expect(more!.cards.length).toBeGreaterThan(0);
    expect(more!.cards.length).toBeLessThanOrEqual(3);
    expect(JSON.stringify([s.studio,s.members,s.company.balance])).toBe(before);
  });
});

describe('포스터 완성(꾸미기 전용)', ()=>{
  it('기준에 닿으면 한 번만 받고, 실력이 떨어져도 남음. 능력치 · 돈 · 관계는 그대로',()=>{
    const s=setup();
    expect(pendingPosters(s,R)).toEqual([]);
    raise(s,'T01',points(R.opening.checkpoints[0]!.target,R));
    const keep=JSON.stringify([s.members,s.company,s.rel]);
    expect(grantPosters(s,R).map(e=>e.id)).toEqual([posterId('T01','eval1')]);
    expect(JSON.stringify([s.members,s.company,s.rel])).toBe(keep);
    expect(grantPosters(s,R)).toEqual([]);
    raise(s,'T01',0);
    const back=deserialize(serialize(s));
    expect(back.gallery?.[posterId('T01','eval1')]).toBeTruthy();
    raise(back,'T01',points(R.opening.checkpoints[0]!.target,R));
    expect(pendingPosters(back,R)).toEqual([]);
  });
  it('받은 포스터는 사진첩에서 홈 사진으로 걸 수 있음',()=>{
    const s=setup();raise(s,'T01',points(R.opening.checkpoints[0]!.target,R));grantPosters(s,R);
    const id=posterId('T01','eval1');
    expect(GALLERY.some(d=>d.id===id)).toBe(true);
    setHomePhoto(s,id);
    expect(homePhoto(s)?.id).toBe(id);
  });
  it('옛 저장(30): 이미 넘은 단계는 창 없이 받은 것으로',()=>{
    const s=setup();raise(s,'T02',points(R.opening.checkpoints[0]!.target,R));
    const raw=serialize(s).replace('"version":'+SAVE_VERSION,'"version":30');
    const back=deserialize(raw);
    expect(back.version).toBe(SAVE_VERSION);
    expect(back.gallery?.[posterId('T02','eval1')]).toBeTruthy();
    expect(pendingPosters(back,R)).toEqual([]);
  });
});

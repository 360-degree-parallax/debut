import {describe,it,expect} from 'vitest';
import {act,R,F} from '../src/game';
import {newGame} from '../src/core/setup';
import {serialize,deserialize} from '../src/core/save';
import {concert} from '../src/core/group-level';
import {careerCalendar,gameYearDays} from '../src/core/calendar';
import {bookmark,songLines} from '../src/core/one-song';
import {timeline} from '../src/core/career-history';
import {compareRows,dateBubbles,dateSeen,FINALE,fullTeam,gradStep,roadEvents,stayBlank,takePhoto,toPhoto,toStage,yearShown,yearView} from '../src/core/finale';
import {takeArt} from '../src/ui/new-art';
import bye from '../data/friday-bye.json';
import day from '../data/home-day.json';

const files=Object.keys(import.meta.glob('../public/{activity-cards,art,first-takes,scene,weekend}/**/*.webp'));
const exists=(p:string)=>files.includes('../public/'+p);
const cast=(ids=['T01','T02','T03','T20'])=>{const s=newGame(12345,ids,R,F);s.company.debutDay=0;s.day=2*gameYearDays(R);return s};
/** 화면에서 누르는 것과 같은 차례로 끝까지. */
function walk(s:ReturnType<typeof cast>,seat:'seat'|'wing'='seat',read=true){
  const seenSteps:string[]=[];
  for(let i=0;i<10;i++){
    const at=gradStep(s,R);
    if(!at)return seenSteps;
    seenSteps.push(at);
    if(at==='road')toStage(s,R);
    else if(at==='song'){
      if(read){const b={...s.oneSong!,seat,page:0};s.oneSong={...b,page:songLines(b).length-1,done:true}}
      act.leaveEncore(s);
    }else if(at==='stage')toPhoto(s,R);
    else if(at==='photo')takePhoto(s,R,'shoot');
    else stayBlank(s,R);
    s=Object.assign(s,deserialize(serialize(s))); // 화면마다 저장 후 다시 열어도 같은 자리
    if(!s.encoreOpen)delete s.encoreOpen;
  }
  throw new Error('끝나지 않음');
}

describe('마무리 화면 순서',()=>{
  it('2주년 날짜는 달력과 같다',()=>{const s=cast();s.calendar={comebacks:[],day0Weekday:2};expect(concert(s,R)?.day).toBe(careerCalendar(s,R).graduation)});
  for(const venue of ['small','large'] as const)for(const seat of ['seat','wing'] as const){
    it(`4인 · ${venue} · ${seat}: 길 → 표 → 사진 → 퇴사 예정일`,()=>{
      const s=cast();if(venue==='large')s.groupLevel={turns:280,closed:s.day-1,bonus:999999,pending:0};
      expect(walk(s,seat)).toEqual(['road','song','photo','date']);
      expect(s.groupLevel?.graduation).toMatchObject({venue,day:2*gameYearDays(R)});
      expect(s.oneSong).toMatchObject({venue,seat,done:true});
      expect(s.finale).toEqual({photo:'shoot'});
      expect(concert(s,R)).toBeUndefined();
      expect(timeline(s).at(-1)!.label).toContain(FINALE.photo.record.shoot);
    });
  }
  it('읽다가 닫으면 객석 화면을 지나 이어지고 책갈피는 남는다',()=>{
    const s=cast();expect(walk(s,'seat',false)).toEqual(['road','song','stage','photo','date']);
    expect(bookmark(s)?.done).toBeUndefined();expect(s.groupLevel?.graduation).toBeDefined();
  });
  it('이미 읽었으면 표 화면 없이 마지막 무대로',()=>{
    const s=cast();s.oneSong={venue:'small',memory:'no',seat:'wing',page:0,done:true};
    expect(walk(s)).toEqual(['road','stage','photo','date']);
    expect(s.oneSong.seat).toBe('wing');
  });
  it('멤버가 빠졌으면 〈한 곡만요〉 없이',()=>{
    const s=cast(['T01','T02','T03']);
    expect(fullTeam(s)).toBe(false);
    expect(walk(s)).toEqual(['road','stage','photo','date']);
    expect(s.oneSong).toBeUndefined();
  });
  it('차례를 건너뛰는 호출은 아무것도 바꾸지 않는다',()=>{
    const s=cast(),before=serialize(s);
    toPhoto(s,R);takePhoto(s,R,'together');stayBlank(s,R);expect(serialize(s)).toBe(before);
    s.day-=1;toStage(s,R);expect(s.finale).toBeUndefined();
  });
  it('수치는 그룹 기록 말고 바뀌지 않는다(같은 씨앗)',()=>{
    const a=cast(),b=cast();walk(a);act.graduate(b);
    const keys=(s:ReturnType<typeof cast>)=>JSON.stringify([s.members,s.company,s.group,s.manager,s.day,s.minute,s.rng,s.groupLevel]);
    expect(keys(a)).toBe(keys(b));
  });
  it('옛 저장: 이미 졸업한 판에는 새 화면이 뜨지 않는다',()=>{
    const s=cast();act.graduate(s);expect(gradStep(deserialize(serialize(s)),R)).toBeUndefined();
  });
});

describe('1주년 화면',()=>{
  const year=(net:number|null,best:number|null=null)=>{const s=cast();s.day=gameYearDays(R);s.annual={day:s.day,name:'팀',net,best,firsts:[],prizes:[],read:false};return s};
  it('팬 수에 따라 자리가 달라지고 없는 값은 비운다',()=>{
    const {street,poster}=R.finale.screenFans;
    expect(yearView(year(street,1),R)).toMatchObject({place:'street',fans:street,best:1});
    expect(yearView(year(poster),R).place).toBe('poster');
    expect(yearView(year(poster-1),R).place).toBe('cup');
    expect(yearView(year(null),R)).toMatchObject({place:'cup',fans:null,best:null});
    expect(yearView(year(-5),R).fans).toBeNull();
  });
  it('첫날과 오늘은 남은 멤버 · 결산 전 날짜만',()=>{
    const s=year(100);
    s.firstTakes={T01:{promotions:[],practice:{day:3} as never,stage:{day:s.annual!.day+1} as never}};
    expect(compareRows(s)).toHaveLength(4);
    expect(compareRows(s)[0]).toMatchObject({practice:3,stage:undefined,rise:undefined});
    s.members=s.members.filter(m=>m.id!=='T02');
    expect(compareRows(s).map(r=>r.id)).not.toContain('T02');
  });
  it('본 화면 표시는 결산을 닫기 전에만',()=>{
    const s=year(1);yearShown(s);expect(s.finale?.year).toBe('days');
    act.finishYear(s);expect(s.annual!.read).toBe(true);
  });
});

describe('기록 · 말풍선 · 그림',()=>{
  it('겪지 않은 일은 길에 없다',()=>{
    const s=cast();expect(roadEvents(s).map(e=>e.key)).toEqual(['debut']);
    s.processed.push('d30:care_dinner.routine::1');expect(roadEvents(s).map(e=>e.key)).toEqual(['debut','dinner']);
    s.company.debutDay=null;s.processed=[];expect(roadEvents(s)).toEqual([]);
  });
  it('퇴사 예정일 글은 본 장면까지만',()=>{
    const s=cast();const f:Record<string,string>={};s.opening={t4:{flags:f}} as never;
    expect(dateSeen(s)).toBe('none');
    f['resume:seen']='1';expect(dateSeen(s)).toBe('opened');
    f['main:w12']='1';expect(dateSeen(s)).toBe('opened');
    f['answer:seat']='0';expect(dateSeen(s)).toBe('broadcast');
  });
  it('말풍선은 원고에 있는 줄 · 남은 멤버만',()=>{
    const s=cast(['T01','T02','T03']);
    const rows=dateBubbles(s);
    expect(rows.map(r=>r.id)).toEqual(['T03','T01','T02']);
    for(const r of rows)expect(JSON.stringify(bye.bye[r.id as 'T01'])).toContain(r.line);
  });
  it('그림 표의 파일이 있고 사람이 맞다',()=>{
    for(const p of Object.values(FINALE.art))expect(exists(p),p).toBe(true);
    const people=day.cards.people as Record<string,string>,who=day.cards.cast as Record<string,string>;
    for(const [id,a] of Object.entries(FINALE.compare)){
      expect(exists(takeArt(id)),id).toBe(true);
      const card=/activity-cards\/(\w+)/.exec(a.today)![1]!;
      expect(people[card]!.split(' '),card).toContain(who[id]);
    }
    for(const k of ['stage','dinner'] as const)expect(people[/(\w+)\.webp/.exec(FINALE.art[k])![1]!]!.split(' ')).toHaveLength(4);
  });
});

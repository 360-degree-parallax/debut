// F5 월요일 제안과 「값은 그대로」(09-handoff/weekly-ux/fandom-f1-f4.md)
import {expect,it} from 'vitest';
import {act,R} from '../src/game';
import {feedRelease} from '../src/core/feed';
import {mondayOffer,answerOffer} from '../src/core/fan-plan';
import {watchOf,watchLines,withdraw} from '../src/core/fan-watch';
import {draft} from '../src/core/studio';
import {board} from '../src/core/week-ac';
import {bundle} from '../src/core/week-grid';
import {serialize,deserialize} from '../src/core/save';
import {debuted,shoot} from './fan-watch-fixture';

const DAY=1440;
type S=ReturnType<typeof debuted>;
const publish=(s:S,ver:'full'|'close'='full')=>{
  expect(act.feed.post(s,'film:'+ver,'plain','night')).toBeNull();
  feedRelease(s,R,(s.day+1)*DAY-1);
};
/** 이번 주에 공개하고 다음 월요일 아침 */
const monday=(s:S)=>{s.day=(Math.floor(s.day/7)+1)*7;s.minute=R.dayStartMinute;s.phase='morning';s.studio=draft(s,R);return s};
const week=(ver:'full'|'close'='full',seed=12345)=>{const s=debuted(seed);shoot(s,s.day+2);s.day+=2;s.studio!.receipts[0]!.day=s.day;publish(s,ver);return monday(s)};
const offer=(s:S)=>mondayOffer(s,draft(s,R),R);

it('두 거리 모두 다음 월요일에 한 줄과 두 가지 편성을 낸다',()=>{
  const full=offer(week('full'))!;
  expect(full.text).toBe('지난 영상에서 준희가 자리를 비키는 부분을 두 계정이 짚었어요.');
  expect(full.frontLabel).toBe('준희를 앞에 세워 보기');
  expect(full.front!.rows[0]).toEqual({who:'안준희',what:expect.any(String)});
  expect(full.swap!.rows.map(r=>r.who)).toEqual(expect.arrayContaining(['남도하 × 안준희','표승재 × 진태건']));
  expect(offer(week('close'))!.text).toBe('지난 영상에서 도하가 준희를 먼저 보는 부분을 두 계정이 짚었어요.');
});

it('미리보기를 만들기만 해서는 편성 · 돈 · 시간이 바뀌지 않는다',()=>{
  const s=week(),snap=serialize(s);
  offer(s);
  expect(serialize(s)).toBe(snap);
});

it('앞에 세워 보기 = 빈 칸에 준희 숏폼 촬영. 휴식 · 고정 칸과 확정은 그대로',()=>{
  const s=week();
  const w=draft(s,R);w.pinned=['0-pm'];s.studio=w;
  const move=offer(s)!.front!;
  expect([move.day,move.half]).not.toEqual([0,'pm']);
  const money=s.company.balance;
  expect(answerOffer(s,R,'front')).toBe('');
  const cell=board(s,s.studio!,R).find(c=>c.day===move.day&&c.half===move.half)!;
  expect(bundle(cell.job!).find(j=>j.task==='train_variety')).toMatchObject({approach:'camera',members:['T20'],shortform:true});
  expect(s.studio!.plan).toBeUndefined();
  expect(s.company.balance).toBe(money);
  expect(offer(s)).toBeNull(); // 같은 주 중복 없음
});

it('순서 바꿔 보기 = 둘이 연습 하루(도하 × 준희는 안무)',()=>{
  const s=week();
  const move=offer(s)!.swap!;
  expect(answerOffer(s,R,'swap')).toBe('');
  const cells=board(s,s.studio!,R).filter(c=>c.day===move.day&&c.half!=='eve');
  for(const c of cells){
    const j=bundle(c.job!).find(x=>x.members[0]==='T20')!;
    expect([j.approach,j.duoSync?.with]).toEqual(['dance','T03']);
  }
});

it('그대로를 고르면 저장 뒤에도 같은 근거로 다시 묻지 않고, 새 원본이 생기면 다시 본다',()=>{
  const s=week();
  expect(answerOffer(s,R,'keep')).toBe('');
  const back=deserialize(serialize(s));
  expect(offer(back)).toBeNull();
  back.day+=7;back.studio=draft(back,R);
  expect(offer(back)).toBeNull();
  shoot(back);publish(back);monday(back);
  expect(offer(back)!.kind).toBe('repeat');
});

it('한 주만 제안한다. 답하지 않아도 그다음 월요일에는 같은 근거를 띄우지 않는다',()=>{
  const s=week();
  expect(offer(s)).not.toBeNull();
  s.day+=1;s.studio=draft(s,R);expect(offer(s)).toBeNull();
  s.day+=6;s.studio=draft(s,R);expect(offer(s)).toBeNull();
  expect(watchLines(s,R).length).toBeGreaterThan(0);
});

it('비공개 · 삭제, 확정한 주, 멤버 부탁, 확정 일정뿐인 주는 제안하지 않고 수첩에만 남긴다',()=>{
  const gone=week();withdraw(gone,watchOf(gone).sources[0]!.id,'private');
  expect(offer(gone)).toBeNull();

  const sealed=week();sealed.studio!.plan={slots:{},excluded:{},edits:[],kept:{}} as never;
  expect(mondayOffer(sealed,sealed.studio!,R)).toBeNull();

  const asked=week();asked.studio!.requests=[{id:'T01',day:asked.day-1}];
  expect(offer(asked)).toBeNull();
  expect(watchLines(asked,R).length).toBeGreaterThan(0);

  const full=week();
  const w=draft(full,R);w.pinned=[0,1,2,3,4].flatMap(d=>[d+'-am',d+'-pm']);full.studio=w;
  expect(offer(full)).toBeNull();
  expect(watchLines(full,R).length).toBeGreaterThan(0);

  const rest=week();
  const r=draft(rest,R);for(let d=0;d<5;d++){r.calendar[d]={task:'rest_dorm',approach:'rest',members:[]};(r.afternoons??={})[d]={task:'rest_dorm',approach:'rest',members:[],half:'pm'}}
  r.jobs=[r.calendar[0]!,r.afternoons![0]!];rest.studio=r;
  expect(offer(rest)).toBeNull();
});

it('지친 준희는 앞에 세우지 않고, 아픈 멤버가 있으면 둘이 연습을 내지 않는다',()=>{
  const s=week();
  s.members.find(m=>m.id==='T20')!.state.stamina=1;
  expect(offer(s)).toBeNull();
});

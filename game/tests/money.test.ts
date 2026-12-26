// DEC-239 · 376 회사 통장: 거래를 모두 저장 · 달마다 돈의 흐름 한 장.
import {describe,it,expect} from 'vitest';
import {newTestGame,R} from '../src/game';
import {F} from '../src/game';
import {advanceDays} from '../src/core/day';
import {cashRows,closeMonths,noteMoney} from '../src/core/ledger';
import {serialize,deserialize,importSave,exportSave} from '../src/core/save';
import {SAVE_VERSION,type GameState} from '../src/core/model';
import {daySpent} from '../src/core/team-record';
import {cashFlow} from '../src/core/cash-flow';
import {bankView,bars,canConcert,firstMonth,flowParts,flowShape,lines,man,monthFlow,netOf,nextGoal,runway} from '../src/ui/record/money-view';
import {ensureOps,fixedPerMonth,nextTier,tierUpCheck,tierUpConditions} from '../src/core/company';
import {buyFacility} from '../src/core/company-growth';
import ART from '../data/bank-art.json';
import TEXT from '../data/team-record.json';
import rules from '../config/rules.json';

const DAYS=R.idol.monthDays;
const CARDS=import.meta.glob('../public/activity-cards/*.webp');
/** 거래 한 건(잔고도 같이) */
function money(s:GameState,day:number,by:number,cat?:string){s.day=day;closeMonths(s);noteMoney(s,by,cat,'test');s.company.balance+=by;}
/** 108주: 날마다 들어온 돈 둘 · 나간 돈 둘 */
function twoYears(){
  const s=newTestGame(),opening=s.company.balance=50_000_000;
  for(let d=0;d<108*7;d++){money(s,d,300_000);money(s,d,200_000);money(s,d,-100_000,'대출 상환');money(s,d,-50_000-d,'활동비');}
  return {s,opening};
}

describe('달마다 닫는 거래 저장',()=>{
  it('2년이 지나도 첫 달이 남고, 닫힌 달은 시작 + 들어온 − 나간 = 말, 다음 달 시작 = 앞 달 말, 마지막은 실제 잔고',()=>{
    const {s,opening}=twoYears();
    const last=Math.floor(s.day/DAYS);
    expect(s.cashMonths).toHaveLength(last);
    expect(s.cashMonths![0]!.rows.filter(r=>r[0]===0)).toHaveLength(3); // 같은 날 같은 분류의 들어온 돈 둘은 한 줄
    expect(firstMonth(s,R)).toBe(0);
    let before=opening;
    for(let m=0;m<=last;m++){
      const f=monthFlow(s,R,m);
      expect(f.start).toBe(before);
      expect(f.start+f.income-f.spent).toBe(f.end);
      expect(f.since).toBeNull();
      before=f.end;
    }
    expect(before).toBe(s.company.balance);
    expect(s.cashHistory!.length).toBeLessThanOrEqual(28*4);
  });
  it('28일 마지막 날의 거래는 그달 묶음에, 날 넘김에서 닫고 두 번 닫지 않음',()=>{
    const s=newTestGame();
    money(s,DAYS-1,-700,'활동비');
    const balance=s.company.balance;
    s.day=DAYS;closeMonths(s);closeMonths(s);
    expect(s.cashMonths).toHaveLength(1);
    expect(s.cashMonths![0]).toMatchObject({m:0,end:balance,start:balance+700,rows:[[DAYS-1,0,-700]]});
    money(s,DAYS,50,'음원');
    expect(monthFlow(s,R,0).end).toBe(balance);
    expect(monthFlow(s,R,1).start).toBe(balance);
  });
  it('여러 날(여러 달)을 건너뛰어도 빠지지 않음',()=>{
    const s=newTestGame();
    money(s,3,1000,'음원');
    money(s,DAYS*3+2,-400,'활동비');
    expect(s.cashMonths!.map(m=>m.m)).toEqual([0,1,2]);
    expect(s.cashMonths![1]).toMatchObject({rows:[],start:s.cashMonths![0]!.end,end:s.cashMonths![0]!.end});
    expect(monthFlow(s,R,0).income).toBe(1000);
    expect(monthFlow(s,R,3).spent).toBe(400);
  });
  it('실제 날 넘김(endDay)으로 고정비까지 들어간 잔고가 말 잔액',()=>{
    const s=newTestGame();
    for(let i=0;i<DAYS+2;i++)advanceDays(s,1,R,F);
    const m=s.cashMonths![0]!;
    expect(m.start+m.in.reduce((n,x)=>n+x[1],0)-m.out.reduce((n,x)=>n+x[1],0)).toBe(m.end);
  });
  it('들어온 돈과 나간 돈은 상쇄하지 않음',()=>{
    const s=newTestGame();
    money(s,1,500,'행사 · 출연');money(s,1,-500,'행사 · 출연');
    expect(cashRows(s).map(r=>r.by)).toEqual([500,-500]);
    expect(daySpent(s,1)).toBe(500);
    expect(cashFlow(s,R).weeks[0]!.spent).toBe(500);
  });
  it('32판 저장: 남은 4주에서 지난 달을 닫고 기록이 시작된 날을 남김',()=>{
    const s=newTestGame();
    s.version=32;s.day=200;
    s.cashHistory=[{day:178,label:'활동비',by:-10},{day:199,label:'음원',by:30},{day:199,label:'음원',by:20}];
    const open=importSave(JSON.stringify(s));
    expect(open.ok).toBe(true);
    if(!open.ok)return;
    const t=open.state;
    expect(t.version).toBe(SAVE_VERSION);
    expect(t.cashFrom).toBe(178);
    expect(cashRows(t)).toEqual(s.cashHistory);
    expect(firstMonth(t,R)).toBe(6); // 지워진 앞 달로는 가지 않음
    expect(monthFlow(t,R,6)).toMatchObject({since:Math.floor(178/7)+1,spent:10});
    expect(monthFlow(t,R,7).since).toBeNull();
    expect(monthFlow(t,R,7).income).toBe(50);
    expect(deserialize(serialize(t))).toEqual(t);
    expect(importSave(exportSave(t)).ok).toBe(true);
  });
  it('32판: 첫 달 안이고 첫날부터 있으면 처음부터, cashHistory가 없으면 오늘 거래',()=>{
    const s=newTestGame();
    s.version=32;s.day=3;s.dailyCash={day:3,entries:[{label:'회식',by:-7}]};
    expect(cashRows(deserialize(JSON.stringify(s)))).toEqual([{day:3,label:'회식',by:-7}]);
    const u=newTestGame();u.version=32;u.day=10;u.cashHistory=[{day:1,label:'기타',by:-1}];
    expect(deserialize(JSON.stringify(u)).cashFrom).toBe(0);
  });
});

const sum=(l:{value:number}[])=>l.reduce((n,x)=>n+x.value,0);
const near=(a:number,b:number)=>expect(Math.abs(a-b)).toBeLessThan(1e-6);
/** 화면 한 장이 그리는 모양: 두 합이 같고, 줄이 안 겹치고, 그림 안에 듦 */
function check(s:GameState,month:number|null=null){
  const before=JSON.stringify(s),v=bankView(s,R,month);
  expect(JSON.stringify(s)).toBe(before);
  expect(sum(v.sources)).toBe(sum(v.sinks));
  const shape=flowShape(v.sources,v.sinks);
  const t=(l:{t:number}[])=>l.reduce((n,x)=>n+x.t,0);
  near(t(shape.left),shape.pillar.h);near(t(shape.right),shape.pillar.h);
  for(const side of [shape.left,shape.right]){
    for(let i=1;i<side.length;i++)expect(side[i]!.top).toBeGreaterThanOrEqual(side[i-1]!.top+side[i-1]!.slot-1e-6);
    for(const r of side){expect(r.top).toBeGreaterThanOrEqual(56);expect(r.top+r.slot).toBeLessThanOrEqual(341);expect(r.t).toBeGreaterThanOrEqual(0);}
  }
  for(const r of shape.left){
    if(r.art)expect(r.slot).toBeGreaterThanOrEqual(48);
    // 720×406(세로 0.884배)에서 두 줄 · 한 줄 글이 겹치지 않는 사이
    expect(r.slot).toBeGreaterThanOrEqual(34);
  }
  return {v,shape};
}

describe('돈의 흐름 한 장(DEC-376)',()=>{
  it('분류별 합 = 장부, 한쪽 네 줄까지(나머지는 그 밖에), 고정비 · 개인 활동은 한 줄',()=>{
    const s=newTestGame();
    ['a','b','c','d','e','f'].forEach((c,i)=>money(s,2,-(i+1)*1000,c));
    money(s,2,9000,'행사 · 출연');
    const f=monthFlow(s,R);
    expect(f.outs.map(x=>x.label)).toEqual(['f','e','d','그 밖에']);
    expect(sum(f.outs)).toBe(f.spent);
    expect(sum(f.ins)).toBe(f.income);
    expect(lines([])).toEqual([]);
    const u=newTestGame();
    money(u,2,-10,'연습실');money(u,2,-20,'숙소');money(u,2,-30,'사무실 · 차량');
    money(u,2,100,'개인 활동 · 예능');money(u,2,100,'개인 활동 · 화보');
    expect(monthFlow(u,R).outs).toEqual([{label:TEXT.money.fixed,value:60}]);
    expect(monthFlow(u,R).ins).toEqual([{label:TEXT.money.personalIn,value:200}]);
  });
  it('첫 달: 입사 때 받은 돈에서 시작, 수입 없는 달도 나간 돈 + 남은 돈 = 가진 돈',()=>{
    const s=newTestGame(),had=s.company.balance=3_000_000;
    money(s,2,-445_000,'연습실');money(s,9,-150_000,'레슨');
    const {v}=check(s);
    expect(v.sources).toEqual([{kind:'prev',label:TEXT.money.seed,value:had}]);
    expect(v.sinks.at(-1)).toEqual({kind:'left',label:TEXT.money.left,value:had-595_000});
    expect(v.prevNet).toBeNull();
  });
  it('거래가 하나도 없는 날 · 잔고 0에서도 그려짐',()=>{
    const s=newTestGame();
    const {v}=check(s);
    expect(v.sinks.map(x=>x.kind)).toEqual(['left']);
    s.company.balance=0;
    expect(check(s).shape.pillar.h).toBe(0);
  });
  it('적자 · 잔고가 0 아래인 달: 모자란 돈 · 지난달 빚으로 두 합을 맞춤',()=>{
    const s=newTestGame();s.company.balance=1_000_000;
    money(s,2,-3_000_000,'활동비');money(s,2,500_000,'음원');
    let {v}=check(s);
    expect(v.sources.map(x=>x.kind)).toEqual(['prev','in','lack']);
    expect(v.sinks.map(x=>x.kind)).toEqual(['out']);
    money(s,DAYS+1,-100_000,'활동비');
    v=check(s).v;
    expect(v.sources.map(x=>x.kind)).toEqual(['lack']);
    expect(v.sinks.map(x=>x.kind)).toEqual(['debt','out']);
    money(s,DAYS+2,9_000_000,'음원');
    v=check(s).v;
    expect(v.sinks.map(x=>x.kind)).toEqual(['debt','out','left']);
  });
  it('대출 · 투자가 들어온 달: 흐름에는 있고 손익에서는 뺌',()=>{
    const s=newTestGame();s.company.balance=1_000_000;
    money(s,2,5_000_000,'투자');money(s,3,2_000_000,'대출');money(s,4,-100_000,'대출 상환');money(s,4,300_000,'음원');
    const {v}=check(s);
    expect(v.sources.map(x=>x.label)).toEqual([TEXT.money.seed,'투자','대출','음원']);
    expect(v.net).toBe(200_000);
    expect(netOf(v.flow.rows)).toBe(200_000);
  });
  it('줄이 많고 금액이 크게 달라도 안 겹치고 그림 안',()=>{
    const s=newTestGame();s.company.balance=10;
    ['음원','행사 · 출연','굿즈','앨범','멤버 음원'].forEach((c,i)=>money(s,2,i?1:1e9,c));
    ['a','b','c','d','e'].forEach(c=>money(s,3,-1,c));
    check(s);
    money(s,4,-3e9,'f');
    const {v}=check(s);
    expect(v.sources).toHaveLength(6);
  });
  it('달 바꾸기: 기록이 있는 달 안에서만, 지난 달은 그 달 끝 잔고 · 목표 없음',()=>{
    const s=newTestGame();s.company.balance=1_000_000;
    for(let m=0;m<7;m++)money(s,m*DAYS+1,1000*(m+1),'음원');
    expect(check(s,-5).v.month).toBe(0);
    expect(check(s,99).v.month).toBe(6);
    const {v}=check(s,2);
    expect(v.current).toBe(false);
    expect(v.goal).toBeNull();
    expect(v.flow.end).toBe(s.cashMonths![2]!.end);
    expect(v.net).toBe(3000);
    expect(v.prevNet).toBe(2000);
    expect(bars(s,R,6).map(b=>b.month)).toEqual([2,3,4,5,6]);
    expect(bars(s,R,1).map(b=>b.month)).toEqual([1,2,3,4,5]);
    expect(bars(s,R,1).filter(b=>b.on).map(b=>b.month)).toEqual([1]);
  });
  it('닫힌 달이 없는 첫 달은 주 막대',()=>{
    const s=newTestGame();
    money(s,1,-295,'활동비');money(s,8,-150,'활동비');s.day=15;
    expect(bars(s,R,0).map(b=>[b.label,b.value,b.month])).toEqual([['1주',-295,null],['2주',-150,null],['이번 주',0,null]]);
  });
  it('목표 차례: 녹음 부스 → 전용 연습실 → 다음 회사 → 없음',()=>{
    const s=newTestGame();
    const booth=rules.companyGrowth.facilities.value.booth.price,left=rules.companyGrowth.buyMinBalance.value;
    s.company.balance=(booth+left)/2;
    expect(nextGoal(s,R)).toMatchObject({id:'booth',price:booth,short:(booth+left)/2,ratio:.5});
    s.company.balance=1e11;
    expect(nextGoal(s,R)).toMatchObject({id:'booth',short:0,ratio:1});
    buyFacility(s,'booth',R);
    expect(nextGoal(s,R).id).toBe('practice');
    buyFacility(s,'practice',R);
    const need=fixedPerMonth(s.company.tier,R,s.ops?.cuts)*R.company.tierUp.find(x=>x.to===nextTier(s.company.tier,R.company))!.fixedMonths;
    expect(nextGoal(s,R)).toMatchObject({id:'company',price:need,short:0});
    s.company.tier=R.company.tiers.at(-1)!;
    expect(nextGoal(s,R)).toMatchObject({id:'top',price:null});
    expect(bankView(s,R,null).company).toBeNull();
  });
  it('버틸 기간 = 잔고 ÷ 주 고정비, 고정비가 없으면 숨김',()=>{
    const s=newTestGame();
    const week=7*Object.values(R.notebook.fixedCostPerDay[s.company.tier]!).reduce((a,b)=>a+b,0);
    s.company.balance=week*16+1;
    expect(runway(s,R)).toBe(16);
    s.company.balance=-1;
    expect(runway(s,R)).toBe(0);
    expect(runway(s,{...R,notebook:{...R.notebook,fixedCostPerDay:{}}})).toBeNull();
  });
  it('활동 그림은 있는 새 화풍 카드만, 숨김 값 이름 없음',()=>{
    const old='A02 A04 A05 A07 A09 H03 H07 H10 S05 S06 S09 M05 M12 T11 T14'.split(' ');
    for(const [card] of Object.values(ART.labels as Record<string,string[]>)){
      expect(old).not.toContain(card);
      expect(`../public/activity-cards/${card}.webp` in CARDS).toBe(true);
    }
    expect(JSON.stringify(TEXT.money)).not.toMatch(/여론|신임|성공 ?확률|케미|라포|가드/);
    expect(man(12_345_000)).toBe('1,234.5');
    expect(flowParts({month:3,ins:[{label:'그 밖에',value:1}],outs:[],start:0,end:1}).sources).toEqual([{kind:'in',label:'그 밖에',value:1}]);
  });
});

describe('다음 체급 조건',()=>{
  it('다음 체급 조건 전체 = 채운 것 + 남은 것, 남은 것은 판정의 missing과 같은 집합. 목표가 맨 위',()=>{
    const s=newTestGame(),ops=ensureOps(s);
    const done=new Set<string>();
    const rule=R.company.tierUp.find(x=>x.to===nextTier(s.company.tier,R.company))!;
    const check=()=>{
      const up=tierUpCheck(s,ops,done,R),all=tierUpConditions(s,ops,done,R);
      expect(all.filter(c=>!c.ok).map(c=>c.key).sort()).toEqual([...up.missing].sort());
      expect(all.slice(0,rule.goals.length).map(c=>c.key)).toEqual(rule.goals);
      return all;
    };
    s.company.balance=0;
    const first=check();
    expect(first.length).toBeGreaterThan(1);
    s.company.balance=1e12;rule.goals.forEach(g=>done.add(g));
    ops.history=Array.from({length:12},(_,i)=>({month:i+1,day:i,income:{},spend:{},net:1,tier:s.company.tier,opinion:100}));
    const all=check();
    expect(all).toHaveLength(first.length);
    expect(all.every(c=>c.ok)).toBe(true);
    s.company.tier=R.company.tiers.at(-1)!;
    expect(tierUpConditions(s,ops,done,R)).toEqual([]);
  });
});

describe('공연 준비로 가는 길(DEC-240)',()=>{
  it('첫날에는 없고, 준비 중인 공연이 있으면 통장에서 갈 수 있음',()=>{
    const s=newTestGame();
    expect(canConcert(s,R)).toBe(false);
    s.concert={...s.concert,plan:{tier:1}} as never;
    expect(canConcert(s,R)).toBe(true);
    expect(TEXT.money.concert).toBeTruthy();
  });
});

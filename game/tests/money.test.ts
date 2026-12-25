// DEC-239 회사 통장: 거래를 모두 저장 · 달마다 흐름 · 칸(살 수 있는 것).
import {describe,it,expect} from 'vitest';
import {newTestGame,R} from '../src/game';
import {F} from '../src/game';
import {advanceDays} from '../src/core/day';
import {cashRows,closeMonths,noteMoney} from '../src/core/ledger';
import {serialize,deserialize,importSave,exportSave} from '../src/core/save';
import {SAVE_VERSION,type GameState} from '../src/core/model';
import {daySpent} from '../src/core/team-record';
import {cashFlow} from '../src/core/cash-flow';
import {firstMonth,lines,monthFlow,recentFlow,shopCandidates,shopCards} from '../src/ui/record/money-view';
import {ensureOps,fixedPerMonth,nextTier,tierUpCheck,tierUpConditions} from '../src/core/company';
import {barScale} from '../src/ui/record/Books';
import {buyFacility} from '../src/core/company-growth';
import {bands} from '../src/ui/record/Money';
import rules from '../config/rules.json';

const DAYS=R.idol.monthDays;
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
  it('최근 4주가 달 경계를 걸쳐도 한 번만 셈',()=>{
    const s=newTestGame();
    for(const d of [DAYS-8,DAYS-1,DAYS,DAYS+9])money(s,d,-100,'활동비');
    const f=recentFlow(s);
    expect(f.spent).toBe(400);
    expect(f.rows).toHaveLength(4);
    expect(f.end).toBe(s.company.balance);
    expect(f.start).toBe(s.company.balance+400);
    expect(monthFlow(s,R,0).spent+monthFlow(s,R,1).spent).toBe(400);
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

describe('돈의 흐름',()=>{
  it('분류별 합 = 장부, 한쪽 네 줄까지(나머지는 그 밖에)',()=>{
    const s=newTestGame();
    ['a','b','c','d','e','f'].forEach((c,i)=>money(s,2,-(i+1)*1000,c));
    money(s,2,9000,'행사 · 출연');
    const f=recentFlow(s);
    expect(f.outs.map(x=>x.label)).toEqual(['f','e','d','그 밖에']);
    expect(f.outs.reduce((n,x)=>n+x.value,0)).toBe(f.spent);
    expect(f.ins.reduce((n,x)=>n+x.value,0)).toBe(f.income);
    expect(lines([])).toEqual([]);
  });
  it('거래가 없으면 줄 없음, 한쪽만 있어도 줄이 안 겹침',()=>{
    const f=recentFlow(newTestGame());
    expect([...f.ins,...f.outs]).toEqual([]);
    const b=bands([],[{label:'a',value:1e9},{label:'b',value:1},{label:'c',value:1},{label:'d',value:1}]);
    expect(b).toHaveLength(4);
    for(let i=1;i<b.length;i++)expect(b[i]!.y-b[i-1]!.y).toBeGreaterThanOrEqual(46);
    for(const x of b){expect(x.y).toBeGreaterThan(70);expect(x.y).toBeLessThan(390);}
  });
});

describe('통장 칸',()=>{
  const booth=rules.companyGrowth.facilities.value.booth,left=rules.companyGrowth.buyMinBalance.value;
  const get=(s:GameState,id:string)=>shopCandidates(s,R).find(c=>c.id===id)!;
  it('찬 비율 · 모자란 돈 · 쓰는 중 (남겨야 하는 돈까지 셈)',()=>{
    const s=newTestGame();
    s.company.balance=(booth.price+left)/2;
    expect(get(s,'booth')).toMatchObject({state:'short',ratio:.5,short:(booth.price+left)/2,price:booth.price});
    s.company.balance=booth.price+left;
    expect(get(s,'booth')).toMatchObject({state:'open',ratio:1,short:0});
    expect(buyFacility(s,'booth',R)).toBe(true);
    s.company.balance=-1;
    expect(get(s,'booth')).toMatchObject({state:'owned',ratio:1});
  });
  it('다음 회사 크기는 잔고 조건 — 다 차도 산 것이 아님',()=>{
    const s=newTestGame();
    const to=nextTier(s.company.tier,R.company)!,rule=R.company.tierUp.find(x=>x.to===to)!;
    const need=fixedPerMonth(s.company.tier,R,s.ops?.cuts)*rule.fixedMonths;
    s.company.balance=need/2;
    expect(get(s,'company')).toMatchObject({state:'short',need,ratio:.5});
    s.company.balance=need*2;
    expect(get(s,'company')).toMatchObject({state:'met',ratio:1});
  });
  it('최대 네 칸, 살 수 있는 것 먼저, 회사 크기는 끝',()=>{
    const s=newTestGame();
    for(const balance of [0,6_000_000,1e11]){
      s.company.balance=balance;
      const cards=shopCards(s,R),all=shopCandidates(s,R);
      expect(cards.length).toBeLessThanOrEqual(4);
      const open=all.filter(c=>c.state==='open').length;
      expect(cards.filter(c=>c.state==='open').length).toBe(Math.min(open,all.some(c=>c.id==='company')?3:4));
      const i=cards.findIndex(c=>c.id==='company');
      if(i>=0)expect(i).toBe(cards.length-1);
    }
  });
});

describe('회사 장부',()=>{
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
  it('막대: 흑자 · 적자 · 모두 적자에서도 칸 안에 듦',()=>{
    for(const nets of [[-420,1560],[-900,100],[-5,-9],[7],[0]]){
      const months=nets.map(net=>({net})),{base,per}=barScale(months);
      for(const n of nets){
        expect(n*per).toBeLessThanOrEqual(base+1e-9);
        expect(-n*per).toBeLessThanOrEqual(1-base+1e-9);
      }
    }
  });
});

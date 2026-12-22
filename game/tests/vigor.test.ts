import {describe,it,expect} from 'vitest';
import {RULES} from '../src/core/config';
import {newVigor,parseVigor,vigorState,settle,isTutorialDay,spendWeek,startsWeek,addVigor,grantSplit} from '../src/core/vigor';
import {checkIn,newWallet} from '../src/core/wallet';

const R=RULES.vigor;
const at=(day:number,hour:number)=>new Date(2026,11,day,hour).getTime();
const start=at(15,5);
const MEASURED={free:26,pass:15};
const empty=()=>({...newVigor(start,R),value:0});
describe('활력 · 주 경계',()=>{
  it('첫 주 무료 · 다음 주 시작 시 한 번',()=>{
    const v=newVigor(start,R);
    expect(v.value).toBe(3);
    for(let day=0;day<21;day++){
      expect(isTutorialDay(day,R)).toBe(day<7);
      expect(startsWeek(day,R)).toBe(day===7||day===14);
      expect(spendWeek(v,start,R,false,day)).toBe(true);
    }
    expect(v.value).toBe(1);
  });
  it('활력이 없어도 남은 일정은 재개할 수 있다',()=>{
    const v=empty();
    expect(spendWeek(v,start,R,false,13)).toBe(true);
    expect(spendWeek(v,start,R,false,14)).toBe(false);
    expect(v.value).toBe(0);
    expect(spendWeek(v,at(15,6),R,false,14)).toBe(true);
    expect(v.value).toBe(1);
  });
  it('하루 두 번 지급은 자연수: 기본 2 + 1, 골드 3 + 3',()=>{
    expect(R.cap).toBe(3);expect(R.passCap).toBe(6);
    expect(grantSplit(R.cap)).toEqual({morning:2,evening:1});
    expect(grantSplit(R.passCap)).toEqual({morning:3,evening:3});
    for(const pass of [false,true]){
      const max=pass?6:3,g=grantSplit(max);
      const v=empty();
      expect(vigorState(v,start,R,pass)).toEqual({cap:max,value:0,nextInMs:3600000,fullInMs:13*3600000});
      expect(settle(v,at(15,6)-1,R,pass).value).toBe(0);
      expect(settle(v,at(15,6),R,pass).value).toBe(g.morning);
      expect(settle(v,at(15,6),R,pass).value).toBe(g.morning);
      expect(vigorState(v,at(15,6),R,pass).fullInMs).toBe(12*3600000);
      expect(settle(v,at(15,18)-1,R,pass).value).toBe(g.morning);
      expect(settle(v,at(15,18),R,pass).value).toBe(max);
      expect(Number.isInteger(v.value)).toBe(true);
    }
  });
  for(const pass of [false,true]){
    const max=pass?6:3;
    it('06·18시 자동 지급, 미접속 이월 상한 '+max,()=>{
      const v=empty();
      expect(settle(v,at(28,17),R,pass).value).toBe(max);
      expect(spendWeek(v,at(28,17),R,pass,7)).toBe(true);
      expect(settle(v,at(28,17),R,pass).value).toBe(max-1);
    });
  }
  it('상한을 넘긴 잔액은 지켜지고, 상한 이상일 때는 자동 지급이 없다',()=>{
    for(const pass of [false,true]){
      const max=pass?6:3;
      const v={...newVigor(start,R),value:max+2};
      expect(vigorState(v,start,R,pass)).toMatchObject({value:max+2,cap:max,nextInMs:null,fullInMs:0});
      expect(settle(v,at(15,6),R,pass).value).toBe(max+2);
      expect(settle(v,at(20,19),R,pass).value).toBe(max+2);
      expect(spendWeek(v,at(20,19),R,pass,7)).toBe(true);
      expect(v.value).toBe(max+1);
      // 상한 바로 아래에서는 상한까지만 채움
      const w={...newVigor(start,R),value:max-1};
      expect(settle(w,at(15,6),R,pass).value).toBe(max);
    }
  });
  it('addVigor: 먼저 정리한 뒤 상한 없이 더한다',()=>{
    const v=empty();
    expect(addVigor(v,at(15,6),3,R)).toBe(2+3); // 06시 지급 2 + 출석 3
    expect(addVigor(v,at(15,6),1,R)).toBe(6);
    expect(settle(v,at(15,18),R).value).toBe(6); // 상한 이상이라 18시에 더 안 늘고 줄지도 않음
    expect(addVigor(v,at(15,18),0,R)).toBe(6);
    expect(addVigor(v,at(15,18),-2,R)).toBe(6);
  });
  it('107주 소요 기간(출석 없음): 무료 36일 · 패스 18일',()=>{
    for(const [pass,days] of [[false,36],[true,18]] as const){
      const v=empty();let week=1,took=0;
      for(let d=0;d<60&&week<=107;d++){
        for(const h of [6,18])while(week<=107&&spendWeek(v,at(15+d,h),R,pass,7*week))week++;
        if(week===108)took=d+1;
      }
      expect(took).toBe(days);
    }
  });
  it('107주 소요 기간(매일 출석): 무료 · 패스',()=>{
    const out:Record<string,number>={};
    for(const pass of [false,true]){
      const v=empty(),w=newWallet();let week=1,took=0;
      for(let d=0;d<60&&week<=107;d++){
        const date=new Date(2026,11,15+d);
        const iso=date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
        for(const h of [6,18]){
          if(h===6){const c=checkIn(w,iso,RULES.wallet);if(c.ok)addVigor(v,at(15+d,6),c.reward.vigor,R,pass);}
          while(week<=107&&spendWeek(v,at(15+d,h),R,pass,7*week))week++;
        }
        if(week===108)took=d+1;
      }
      out[pass?'pass':'free']=took;
    }
    expect(out).toEqual(MEASURED);
  });
  it('시계 역행과 동일 시각 중복 수령 방지',()=>{
    const v=empty();settle(v,at(15,6),R);
    settle(v,start,R);expect(settle(v,at(15,6),R).value).toBe(2);
  });
  it('패스 만료 전에 받은 잔액은 보존한다',()=>{
    const v=empty();const gold=(t:number)=>t<at(16,0);
    expect(settle(v,at(26,8),R,gold)).toMatchObject({value:6,cap:3,nextInMs:null});
    expect(spendWeek(v,at(26,9),R,false,7)).toBe(true);
    expect(v.value).toBe(5);
  });
  it('구 잔액 비율 한 번만 올림 변환',()=>{
    for(const [old,n] of [[0,0],[3,2],[7,3],[12,6],[14,6]] as const){
      const v=parseVigor(JSON.stringify({version:1,value:old,at:start}),start,R);
      expect(v.value).toBe(n);
      expect(parseVigor(JSON.stringify(v),at(17,9),R)).toEqual(v);
    }
  });
  it('누락·손상된 계정 복구',()=>{
    for(const raw of [null,'{','{}'])expect(parseVigor(raw,start,R)).toEqual(newVigor(start,R));
  });
});

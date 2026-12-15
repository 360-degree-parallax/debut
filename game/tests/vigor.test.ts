import {describe,it,expect} from 'vitest';
import {RULES} from '../src/core/config';
import {newVigor,parseVigor,vigorState,settle,isTutorialDay,spendWeek,startsWeek} from '../src/core/vigor';

const R=RULES.vigor;
const at=(day:number,hour:number)=>new Date(2026,11,day,hour).getTime();
const start=at(15,5);
const empty=()=>({...newVigor(start,R),value:0});
describe('활력 · 주 경계',()=>{
  it('첫 주 무료 · 다음 주 시작 시 한 번',()=>{
    const v=newVigor(start,R);
    expect(v.value).toBe(8);
    for(let day=0;day<21;day++){
      expect(isTutorialDay(day,R)).toBe(day<7);
      expect(startsWeek(day,R)).toBe(day===7||day===14);
      expect(spendWeek(v,start,R,false,day)).toBe(true);
    }
    expect(v.value).toBe(6);
  });
  it('활력이 없어도 남은 일정은 재개할 수 있다',()=>{
    const v=empty();
    expect(spendWeek(v,start,R,false,13)).toBe(true);
    expect(spendWeek(v,start,R,false,14)).toBe(false);
    expect(v.value).toBe(0);
    expect(spendWeek(v,at(15,6),R,false,14)).toBe(true);
    expect(v.value).toBe(3);
  });
  for(const pass of [false,true]){
    const max=pass?16:8;
    it('06·18시 자동 지급, 미접속 이월 상한 '+max,()=>{
      const v=empty();
      expect(vigorState(v,start,R,pass)).toEqual({cap:max,value:0,nextInMs:3600000,fullInMs:13*3600000});
      expect(settle(v,at(15,6)-1,R,pass).value).toBe(0);
      expect(settle(v,at(15,6),R,pass).value).toBe(max/2);
      expect(settle(v,at(15,6),R,pass).value).toBe(max/2);
      expect(settle(v,at(15,18)-1,R,pass).value).toBe(max/2);
      expect(settle(v,at(15,18),R,pass).value).toBe(max);
      expect(settle(v,at(28,17),R,pass).value).toBe(max);
      expect(spendWeek(v,at(28,17),R,pass,7)).toBe(true);
      expect(settle(v,at(28,17),R,pass).value).toBe(max-1);
    });
    it('107주 소요 기간 '+max,()=>{
      const v=empty();let week=1;
      for(let d=0;d<14;d++){
        for(const h of [6,18])while(week<=107&&spendWeek(v,at(15+d,h),R,pass,7*week))week++;
        if(week===108){expect(d+1).toBe(pass?7:14);break}
      }
      expect(week).toBe(108);
    });
  }
  it('시계 역행과 동일 시각 중복 수령 방지',()=>{
    const v=empty();settle(v,at(15,6),R);
    settle(v,start,R);expect(settle(v,at(15,6),R).value).toBe(4);
  });
  it('패스 만료 전에 받은 잔액은 보존한다',()=>{
    const v=empty();const gold=(t:number)=>t<at(16,0);
    expect(settle(v,at(26,8),R,gold)).toMatchObject({value:16,cap:8,nextInMs:null});
    expect(spendWeek(v,at(26,9),R,false,7)).toBe(true);
    expect(v.value).toBe(15);
  });
  it('구 잔액 비율 한 번만 올림 변환',()=>{
    for(const [old,n] of [[0,0],[3,4],[7,8],[12,14],[14,16]] as const){
      const v=parseVigor(JSON.stringify({version:1,value:old,at:start}),start,R);
      expect(v.value).toBe(n);
      expect(parseVigor(JSON.stringify(v),at(17,9),R)).toEqual(v);
    }
  });
  it('누락·손상된 계정 복구',()=>{
    for(const raw of [null,'{','{}'])expect(parseVigor(raw,start,R)).toEqual(newVigor(start,R));
  });
});

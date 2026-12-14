import {describe,it,expect} from 'vitest';
import {practiceLog} from '../src/core/day1-practice';
import {readingPage,readingMs,bindReader,readableMinutes} from '../src/ui/practice-reading';
import type {GameState} from '../src/core/model';

describe('연습 대사 속도',()=>{
  it('짧은 말도 충분히 두고 긴 묘사에는 더 오래 머문다',()=>{
    expect(readingMs('응.')).toBe(1800);
    expect(readingMs('가'.repeat(30))).toBe(3500);
    expect(readingMs('가'.repeat(200))).toBe(6500);
  });
  it('같은 시각의 대사와 나레이션을 한 줄씩 보여 주고 응답은 가리지 않는다',()=>{
    const rows=[{at:0,kind:'break',text:'시작'},{at:0,text:'하나'},{at:0,text:'둘'},{at:3,text:'셋'}];
    expect(readingPage(rows,0,0,true)).toEqual({shown:rows.slice(0,2),more:true,nextAt:3});
    expect(readingPage(rows,0,1,true).shown).toEqual(rows.slice(0,3));
    expect(readingPage(rows,0,0,false).shown).toEqual(rows.slice(0,3));
  });
  it.each(['yes','no'] as const)('첫날 %s 선택 이후까지 모든 문장을 원래 순서로 한 번씩 표시',answer=>{
    const rows=practiceLog(480,'매니저',answer);
    const seen:string[]=[];
    for(const at of new Set(rows.map(r=>r.at))){
      for(let n=0;;n++){
        const page=readingPage(rows,at,n,true);
        const added=page.shown.slice(seen.length);
        expect(added.filter(l=>!l.kind).length).toBeLessThanOrEqual(1);
        seen.push(...added.map(l=>l.text));
        if(!page.more)break;
      }
    }
    expect(seen).toEqual(rows.map(r=>r.text));
  });
  it('연습 중 다른 탭에 가면 멈추고 평소 일정에는 간섭하지 않는다',()=>{
    const s={day:0,running:{},studio:{started:0,checkIn:{day:0,practiceV2:true}}} as GameState;
    expect(readableMinutes(s,5)).toBe(0);
    const unbind=bindReader(s,n=>Math.min(n,2));
    expect(readableMinutes(s,10)).toBe(2);
    unbind();
    expect(readableMinutes(s,10)).toBe(0);
    s.day=1;s.studio!.started=1;s.firstWeek08={day2:"training"} as GameState["firstWeek08"];
    expect(readableMinutes(s,5)).toBe(0);
    s.firstWeek08!.day2="afternoon";
    expect(readableMinutes(s,5)).toBe(5);
    s.day=4;
    expect(readableMinutes(s,10)).toBe(10);
  });
});

// DEC-421 이후 첫 8주 비교. LATE_MEASURE=1 npx vitest run tests/late-measure.test.ts --silent=false
import {expect,it} from 'vitest';
import {simulateYear} from './year-balance-sim';
import {crowdPoints} from '../src/core/crowd';
import {points} from '../src/core/points';
import {R} from '../src/game';

const env=(globalThis as {process?:{env:Record<string,string>}}).process?.env;
// 12주 비교는 같은 다섯 전략에 시드 11~20도 포함한다.
const full=env?.LATE_MEASURE==='12';
it.skipIf(!full&&env?.LATE_MEASURE!=='1')('같은 시드에서 전략별 월말 점수와 실제 통과선을 기록한다',()=>{
  const start=full?Number(env?.FIRST_SEED??1):1;
  expect(Number.isSafeInteger(start)&&start>=1).toBe(true);
  for(const style of ['balanced','train','care','goal','random'] as const){
    for(let seed=start;seed<start+(full?20:10);seed++){
      const run=simulateYear(style,seed,full?84:56);
      expect(run.crash||run.softlock).toBeFalsy();
      expect(run.evals.map(e=>e.day)).toEqual(full?[27,55,83]:[27,55]);
      const rows=run.evals.map(e=>[e.day,points(e.avg,R),points(e.target,R),e.pass]);
      if(full){
        const e=run.evals[2]!,pop=e.stageNeed!;
        // 결과 기록의 본업 평균은 소수 첫째 자리로 반올림된다. 통과 여부는 실제 판정을 쓴다.
        console.log('DEBUT',JSON.stringify({style,seed,score:points(e.avg,R),target:points(e.target,R),
          popularity:crowdPoints(pop.value,'popularity',R),required:crowdPoints(pop.target,'popularity',R),
          popular:pop.pass,short:e.short,pass:e.pass}));
      }
      console.log(full?'RUN12':'RUN8',JSON.stringify([style,seed,rows]));
    }
  }
},600000);

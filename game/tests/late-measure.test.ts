// DEC-421 이후 첫 8주 비교. LATE_MEASURE=1 npx vitest run tests/late-measure.test.ts --silent=false
import {expect,it} from 'vitest';
import {simulateYear} from './year-balance-sim';
import {points} from '../src/core/points';
import {R} from '../src/game';

const env=(globalThis as {process?:{env:Record<string,string>}}).process?.env;
it.skipIf(env?.LATE_MEASURE!=='1')('같은 시드에서 전략별 월말 점수와 실제 통과선을 기록한다',()=>{
  for(const style of ['balanced','train','care','goal','random'] as const){
    for(let seed=1;seed<=10;seed++){
      const run=simulateYear(style,seed,56);
      expect(run.crash||run.softlock).toBeFalsy();
      expect(run.evals.map(e=>e.day)).toEqual([27,55]);
      const rows=run.evals.map(e=>[e.day,points(e.avg,R),points(e.target,R),e.pass]);
      console.log('RUN8',JSON.stringify([style,seed,rows]));
    }
  }
},600000);

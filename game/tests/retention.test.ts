import {R} from '../src/game';
import {expect,it} from 'vitest';
import {LIFE_TEXT} from '../src/core/life';
import {moneyBlock} from '../src/core/exit';
import {simulateYear} from './year-balance-sim';

const env=(globalThis as {process?:{env:Record<string,string>}}).process?.env;
const mode=env?.EXIT_POLICY;
it.skipIf(!mode)('첫 데뷔 평가까지 이탈 상담 대응별 결과',()=>{
  expect(['rest','fit','contract']).toContain(mode);
  const start=Number(env?.FIRST_SEED??1);
  expect(Number.isSafeInteger(start)&&start>=1).toBe(true);
  for(const style of ['train','goal','balanced'] as const){
    for(let seed=start;seed<start+20;seed++){
      let talks=0,secondRest=0,offers=0;
      const run=simulateYear(style,seed,84,{sameStart:false,observe:()=>false,retention:{
        talk:reasons=>{
          talks++;
          const fits=reasons.map(k=>LIFE_TEXT.exit.reasons[k]!.fit);
          if(fits[0]!=='rest'&&fits[1]==='rest')secondRest++;
          return mode==='rest'?'rest':fits[0]!;
        },
        money:s=>{
          if(mode!=='contract'||moneyBlock(s,'solo',R))return 'let';
          offers++;
          return 'solo';
        }
      }});
      expect(run.softlock||run.crash).toBeFalsy();
      const e=run.evals[2]!;
      expect(e.day).toBe(83);
      console.log('RET',JSON.stringify({style,seed,mode,talks,secondRest,offers,left:run.left,short:e.short,pass:e.pass,balance:run.endBalance}));
    }
  }
},600000);

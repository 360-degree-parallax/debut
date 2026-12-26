// P1 누적 비교(평소엔 건너뜀). WORLD_SIM=시드 수 · WORLD_SIM_FROM=첫 시드 · WORLD_SIM_DAYS=날 수 · WORLD_SIM_STYLES=연습,혼합 · WORLD_SIM_OUT=파일
import {it,expect} from 'vitest'
import {csv,MODES,simulateWorld,STYLES,type Mode,type Row} from './world-sim'
const ENV=(globalThis as {process?:{env:Record<string,string|undefined>}}).process?.env??{}
it.skipIf(!ENV.WORLD_SIM)('P1 누적 비교',async()=>{
 const n=Number(ENV.WORLD_SIM)||10,from=Number(ENV.WORLD_SIM_FROM)||1,days=Number(ENV.WORLD_SIM_DAYS)||91
 const styles=(ENV.WORLD_SIM_STYLES?.split(',')??Object.keys(STYLES)) as (keyof typeof STYLES)[]
 const modes=(ENV.WORLD_SIM_MODES?.split(',')??MODES) as Mode[],rows:Row[]=[],errors:string[]=[]
 for(const mode of modes)for(const style of styles)for(let i=0;i<n;i++){
  const run=simulateWorld(STYLES[style],mode,from+i,days)
  rows.push(...run.rows);errors.push(...run.errors.map(e=>mode+' '+style+' '+(from+i)+' '+e))
  expect(run.state.day,mode+style+(from+i)).toBeGreaterThanOrEqual(days)
 }
 const fs=(await import(/* @vite-ignore */['node','fs'].join(':'))) as {writeFileSync:(f:string,d:string)=>void}
 fs.writeFileSync(ENV.WORLD_SIM_OUT??'/tmp/world-sim.csv',csv(rows))
 fs.writeFileSync((ENV.WORLD_SIM_OUT??'/tmp/world-sim.csv')+'.errors.txt',errors.join('\n'))
},3600000)

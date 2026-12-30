// game/에서 node tests/exchange-108.mjs 101 303 404. 실게임 비교 도구의 선택지만 바꾼다.
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {bundle,MODULES} from '../tools/event-compare/long/bundle.mjs';

const dir=mkdtempSync(join(tmpdir(),'exchange108-'));
Object.assign(MODULES,{X:'core/exchange',DAILY:'core/link-daily'});
await bundle(process.cwd(),dir+'/game.mjs');
let source=readFileSync('tools/event-compare/long/play.mjs','utf8');
function change(key,value){
  if(source.split(key).length!==2) throw Error('비교 도구 확인 필요 '+key);
  source=source.replace(key,value);
}
change('cells: cells(M, s)','cells: {}');
// 옛 lean은 현행 예산에 없다. 진행이 멈추지 않도록 기본 예산으로 통일한다.
change("`${s.day}:${mt.step}`","`${s.day}:${mt.step}:${mt.extraNo?1:0}`");
change("pick(d, ['lean', 'basic', 'big'])","pick(d, ['basic', 'basic', 'basic'])");
change('const m = pick(d, s.members);','const alt=pick(d,s.members),m=s.members.find(m=>m.id===d.target)??alt;');
change('const t = act.chat.first(s, m.id, kind);','const t = act.chat.first(s, m.id, M.DAILY.dailyChoices(s,m.id)[0]?.id??kind);');
change('if (s.day > 7 && chance(d, 0.4))', "if (s.day>7 && s.day%21===5) M.BOOK.chooseLife(s,m.id,'visit',R); if (s.day > 7 && chance(d, 0.4))");
writeFileSync(dir+'/pilot.mjs',source);
const M=await import(dir+'/game.mjs');
const {newGame,play}=await import(dir+'/pilot.mjs');
const ids=['T01','T02','T03','T20','ceo','trainer'];
for(const seed of process.argv.length>2?process.argv.slice(2).map(Number):[101,303,404]){
  const run=newGame(M,seed,'rand');
  run.d.target='T01';
  const weeks={};
  function observe(s){
    const w=s.day/7;
    if([4,12,24,52,108].includes(w)&&!weeks[w])
      weeks[w]=Object.fromEntries(ids.map(id=>[id,M.X.exchangeScore(s,id)]));
  }
  const result=play(M,run,756,{observe});
  observe(run.s);
  if(result.problems.length||run.s.day!==756) throw Error(JSON.stringify(result.problems));
  console.log(JSON.stringify({seed,weeks}));
}

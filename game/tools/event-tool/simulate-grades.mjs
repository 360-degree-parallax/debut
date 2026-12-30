import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { mkdirSync, existsSync, readdirSync, mkdtempSync, readFileSync, writeFileSync, renameSync, rmSync } from 'node:fs';
import { tmpdir, availableParallelism } from 'node:os';
import { resolve } from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { bundle, MODULES } from '../event-compare/long/bundle.mjs';
import { members, metrics, summarize } from './grades.mjs';

const game = resolve(import.meta.dirname, '../..');
const output = resolve(game,'src/core/reach.json');
const seeds = [101,303,404,505,606,707,809,907,1009,1103,1201,1301];
const styles = ['first','last','rand','lazy',...members];

async function simulate({dir,index,count,part}) {
  const M = await import(pathToFileURL(dir+'/game.mjs').href);
  const {newGame,play} = await import(pathToFileURL(dir+'/pilot.mjs').href);
  for (let i=index; i<96; i+=count) {
    if (part && Math.floor(i/12)+1 !== part) continue;
    const style = styles[i%8], target = members.includes(style);
    const run = newGame(M,seeds[Math.floor(i/8)],target ? 'rand' : style);
    if (target) run.d.target = style;
    const weeks = [];
    const result = play(M,run,168,{observe(s) {
      M.SER.retainSeries(s);
      weeks[Math.floor(s.day/7)] = members.map(id => !s.members.some(m => m.id===id) ? null :
        metrics.map(k => Math.round(M.ST.read(s,id,k)*1000)/1000));
    }});
    if (result.problems.length || run.s.day < 168) throw Error('시뮬레이션 중단 '+i+JSON.stringify(result.problems.slice(0,2)));
    parentPort.postMessage({i,weeks});
  }
}

async function build(dir,part) {
  Object.assign(MODULES,{SER:'core/series',ST:'core/stat'});
  await bundle(game,dir+'/game.mjs');
  // 기존 비교 도구의 원본은 유지하고, 분석용 복사본에서만 특정 멤버 우선 선택을 적용한다.
  const source = readFileSync(resolve(game,'tools/event-compare/long/play.mjs'),'utf8');
  const pick = 'const m = pick(d, s.members);';
  if (source.split(pick).length !== 2) throw Error('멤버 선택 방식 확인 필요');
  writeFileSync(dir+'/pilot.mjs',source.replace(pick,
    'const alt = pick(d,s.members), m = s.members.find(x => x.id === d.target) ?? alt;')
    .replace('cells: cells(M, s)','cells: {}'));
  const count = Math.min(4,availableParallelism()), runs = [];
  await Promise.all(Array.from({length:count},(_,index) => new Promise((ok,fail) => {
    const w = new Worker(new URL(import.meta.url),{workerData:{dir,index,count,part}});
    w.on('message',row => { runs.push(row); console.log(runs.length+(part?'/12':'/96')); });
    w.once('error',fail);
    w.once('exit',code => code ? fail(Error('worker '+code)) : ok());
  })));
  return runs.sort((a,b)=>a.i-b.i);
}

function writeTable(dir,runs) {
  const table = summarize(runs.map(row=>row.weeks));
  writeFileSync(dir+'/reach.json',JSON.stringify(table)+'\n');
}
// 로컬 툴 실행 때 입력 또는 표가 달라졌을 때만 다시 계산한다.
function fingerprint() {
  const hash = createHash('sha256');
  const files = ['package-lock.json','tools/event-tool/grades.mjs','tools/event-tool/simulate-grades.mjs'];
  for (const dir of ['config','data','src','tools/event-compare/long']) {
    for (const f of readdirSync(resolve(game,dir),{recursive:true,withFileTypes:true}))
      if (f.isFile()) files.push(resolve(f.parentPath,f.name).slice(game.length+1));
  }
  for (const f of files.sort()) hash.update(f).update('\0').update(readFileSync(resolve(game,f)));
  return hash.digest('hex');
}

const cache = resolve(game,'node_modules/.grades');
const file = part => resolve(cache,part+'.json');
function validate(data,part,input) {
  if (data.input!==input || data.part!==part || !Array.isArray(data.runs) || data.runs.length!==12 ||
      !data.runs.every(({i,weeks},j)=> i===(part-1)*12+j &&
        Array.isArray(weeks) && weeks.length===24 && weeks.every(row=>
          Array.isArray(row) && row.length===members.length && row.every(v=>
            v===null || Array.isArray(v) && v.length===metrics.length && v.every(Number.isFinite)))))
    throw Error('잘못된 12판 결과 '+part);
  return data.runs;
}
async function main() {
  if (process.argv[2]==='--key') return console.log(fingerprint());
  const part = process.argv[2]==='--part' ? Number(process.argv[3]) : 0;
  if (process.argv[2]==='--part' && (!Number.isInteger(part)||part<1||part>8)) throw Error('묶음 1~8');
  const merge = process.argv[2]==='--merge';
  const read = (n,key)=>validate(JSON.parse(readFileSync(file(n),'utf8')),n,key);
  const stamp = resolve(game,'node_modules/.debut-reach');
  if (process.argv.includes('--if-changed') && existsSync(stamp) && readFileSync(stamp,'utf8') === fingerprint()) {
    console.log('지난 96판과 입력이 같아 기존 기준을 사용합니다.');
    return;
  }
  const dir = mkdtempSync(tmpdir()+'/debut-');
  try {
    const start = fingerprint();
    if (part && existsSync(file(part))) {
      try {
        read(part,start);
        return console.log('재사용',part,'12/12');
      } catch { console.warn('다시 계산',part); }
    }
    const runs = merge ? Array.from({length:8},(_,i)=>read(i+1,start)).flat() : await build(dir,part);
    if (part) {
      const data = {input:start,part,runs};
      validate(data,part,start);
      if (start!==fingerprint()) throw Error('시뮬레이션 입력 변경');
      mkdirSync(cache,{recursive:true});
      writeFileSync(file(part)+'.tmp',JSON.stringify(data));
      renameSync(file(part)+'.tmp',file(part));
      return;
    }
    writeTable(dir,runs);
    if (fingerprint() !== start) throw Error('입력이 달라졌어요. 다시 실행해 주세요.');
    writeFileSync(output+'.tmp',readFileSync(dir+'/reach.json'));
    renameSync(output+'.tmp',output);
    writeFileSync(stamp,fingerprint());
  } finally { rmSync(dir,{recursive:true,force:true}); }
}
if (isMainThread) await main();
else await simulate(workerData);

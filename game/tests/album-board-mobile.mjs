// npm run build && CHROMIUM_PATH=... node tests/one-song-mobile.mjs
import {createRequire} from 'node:module';
import {execSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {createServer,preview} from 'vite';

const require=createRequire(import.meta.url);
function playwright(){
  try{return require('playwright')}catch{return require(execSync('npm root -g').toString().trim()+'/playwright')}
}
const seedServer=await createServer({optimizeDeps:{noDiscovery:true},server:{middlewareMode:true,hmr:false},appType:'custom'});
let seed;
try{
  const {newGame}=await seedServer.ssrLoadModule('/src/core/setup.ts');
  const {RULES:R,TEST_FIXTURE:F}=await seedServer.ssrLoadModule('/src/core/config.ts');
  seed=newGame(12345,['T01','T02','T03','T20'],R,F);
  const {openConceptMeeting}=await seedServer.ssrLoadModule('/src/core/concept.ts');
  const mt=openConceptMeeting(seed,R,seed.day+42);
  mt.step='concept';
}finally{await seedServer.close()}
const browser=await playwright().chromium.launch({executablePath:process.env.CHROMIUM_PATH});
const server=await preview({preview:{host:'127.0.0.1',port:5536}});
try{
 for(const [width,height] of [[320,568],[375,667],[390,844],[430,932],[768,1024],[1363,800]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(12000);
  await p.addInitScript(s=>{if(!localStorage.getItem('debut-save'))localStorage.setItem('debut-save',JSON.stringify(s))},seed);
  await p.goto(server.resolvedUrls.local[0]+'?dev');
  const tap=s=>p.locator(s).first().tap();

  const board=p.locator('.ab');
  await board.waitFor();
  await p.evaluate(()=>document.fonts.ready);
  await p.waitForTimeout(350);
  const check=async()=>{
    const ok=await board.evaluate(b=>{
      const r=b.querySelector('footer .primary').getBoundingClientRect();
      return r.bottom<=innerHeight+1&&r.height>=44&&r.right<=innerWidth&&b.scrollWidth<=b.clientWidth+1&&b.querySelector('.ab-scroll').scrollWidth<=b.querySelector('.ab-scroll').clientWidth+1;
    });
    assert(ok,'layout '+width);
  };
  if(process.env.CAPTURE)await p.screenshot({path:'/tmp/board'+width+'.png'});
  await check();
  await board.locator('nav button').nth(1).tap();
  await tap('.ab footer button');
  await board.locator('input').fill('파란 여름');
  await board.locator('select').first().selectOption('불안');
  assert(await board.locator('select').nth(1).isDisabled());
  await check();
  await tap('.ab footer .primary');
  await p.reload();
  await board.waitFor();
  assert.equal(await board.locator('strong').innerText(),'파란 여름');
  await tap('.ab footer .primary');
  await tap('.tm-title');
  await p.locator('.tm-ok').waitFor();
  assert.deepEqual(errors,[]);
  console.log(width,'편집 · 복귀 · 결재 통과');
  await p.close();
 }
}finally{await browser.close();await server.close()}

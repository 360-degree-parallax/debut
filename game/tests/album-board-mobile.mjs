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
 for(const [width,height] of [[568,320],[667,375],[844,390],[932,430],[1024,768],[1363,800]]){
  const p=await browser.newPage({viewport:{width,height}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(12000);
  await p.addInitScript(s=>{if(!localStorage.getItem('debut-save'))localStorage.setItem('debut-save',JSON.stringify(s))},seed);
  await p.goto(server.resolvedUrls.local[0]+'?dev&layoutProbe');
  const tap=s=>p.locator(s).first().click();

  const board=p.locator('[data-step="concept"]');
  await board.waitFor();
  await p.evaluate(()=>document.fonts.ready);
  await p.waitForTimeout(350);
  const check=async()=>{
    const ok=await board.evaluate(b=>{
      const r=b.querySelector('[data-go]').getBoundingClientRect();
      const head=b.querySelector('.cc-head').getBoundingClientRect();
      const cards=Array.from(b.querySelectorAll('.cc-thumb'),c=>c.getBoundingClientRect());
      return cards.every(c=>c.top>=head.bottom-1) && r.bottom<=innerHeight+1&&r.right<=innerWidth+1&&b.scrollWidth<=b.clientWidth+1;
    });
    assert(ok,'layout '+width);
  };
  if(process.env.CAPTURE)await p.screenshot({path:'/tmp/board'+width+'.png'});
  await check();
  await board.locator('.cc-thumb').nth(1).click();
  await tap('[data-menu]');
  await tap('[data-edit]');
  await board.locator('input').fill('파란 여름');
  await board.locator('select').first().selectOption('불안');
  assert(await board.locator('select').nth(1).isDisabled());
  await tap('[data-save]');
  await p.reload();
  await board.waitFor();
  assert.match(await board.locator('.cc-kicker').innerText(),/파란 여름/);
  await check();
  await tap('[data-go]');
  if(await p.locator('[data-step="conflict"]').count()){await tap(await p.locator('[data-how="push"]').count()?'[data-how="push"]':'[data-how="members"]');await tap('[data-next]');}
  if(await p.locator('[data-step="budget"]').count())await tap('[data-step="budget"] [data-go]');
  await tap('[data-title]');
  await p.locator('[data-close-meeting]').waitFor();
  assert.deepEqual(errors,[]);
  console.log(width,'편집 · 복귀 · 결재 통과');
  await p.close();
 }
}finally{await browser.close();await server.close()}

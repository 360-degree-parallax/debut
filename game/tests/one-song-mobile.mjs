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
  seed.day=24*R.idol.monthDays;
  seed.firstWeek08={personal:[],practiceAnswer:'no'};
}finally{await seedServer.close()}
const browser=await playwright().chromium.launch({executablePath:process.env.CHROMIUM_PATH});
const server=await preview({preview:{host:'127.0.0.1',port:5499}});
try{
 for(const [width,height] of [[568,320],[667,375],[844,390],[932,430],[1024,768],[1363,800]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(12000);
  await p.addInitScript(s=>{if(!localStorage.getItem('debut-save'))localStorage.setItem('debut-save',JSON.stringify(s))},seed);
  await p.goto(server.resolvedUrls.local[0]+'?dev');
  // 터치 기기는 게임이 안쪽 화면(iframe)에서 돎(가로 전용 DEC-193). 새로고침 뒤에도 같은 선택자로 잡음.
  const g=p.frameLocator('iframe[title=DEBUT]');
  const tap=s=>g.locator(s).first().tap();

  const save=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('debut-save')).oneSong);
  const line=()=>g.locator('.one-song .sl-text').innerText();
  const resume=async()=>{
    const text=await line();
    await p.reload();
    assert.equal(await line(),text);
  };
  await g.locator('.fn-road .fn-cta').waitFor();await p.waitForTimeout(450);
  await tap('.fn-road .fn-cta');
  await tap('.one-song .sl-text');
  await resume();
  await tap('.one-song .vn-skip');
  await g.locator('[data-position=seat]').waitFor();
  await p.waitForTimeout(450); // 선택지 진입 애니메이션 종료 후 실제 터치 위치 검사
  const safe=await g.locator('[data-position]').evaluateAll(bs=>bs.length===2&&bs.every(b=>{
    const r=b.getBoundingClientRect();
    return r.height>=44&&r.x>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b;
  }));
  assert(safe,'선택 영역 '+width);
  await tap('[data-position=seat]');
  await g.locator('[data-song=seat]').first().waitFor(); // 고른 자리의 장면으로 바뀐 뒤에 다음 터치
  await tap('.one-song .sl-text');
  await resume();
  assert.equal((await save()).seat,'seat');
  await tap('.one-song .vn-skip');
  assert.equal(await line(),'거기 한 번만 더 해 주면 안 돼?');
  await tap('.one-song .sl-text');
  const finished=await save();
  assert.equal(finished.done,true);
  await g.locator('[data-photo=shoot]').waitFor();await p.waitForTimeout(450);
  await tap('[data-photo=shoot]');
  await g.locator('[data-finale=date] .fn-cta').waitFor();await p.waitForTimeout(450);
  await tap('[data-finale=date] .fn-cta');
  await g.locator('[data-finale]').waitFor({state:'detached'});
  await tap('.mtabs button:has-text("TEAM")');
  await g.locator('.pane-me .nb-tabs').getByRole('tab',{name:'지나온 길'}).tap();
  await tap('[data-team-records]');
  await g.locator('[data-song=open]').waitFor();
  await g.locator('[data-scroll=records] button',{hasText:'우리의 2년'}).first().tap();
  await tap('.career-line summary');
  await g.locator('.career-point').filter({hasText:'2주년 졸업 공연'}).first().waitFor();
  assert.equal(await g.locator('.career-point').filter({hasText:'2주년 졸업 공연'}).count(),1);
  await tap('.pane-me .t1-back');await tap('[data-team-scripts]');
  await tap('[data-song=open]');await tap('.one-song .vn-skip');await tap('[data-position=wing]');
  await g.locator('[data-song=wing]').waitFor();
  await tap('.one-song .vn-skip');await tap('.one-song .sl-text');
  assert.deepEqual(await save(),finished);
  assert.deepEqual(errors,[]);
  console.log(width,'저장 · 두 관람 위치 · 재독 통과');
  await p.close();
 }
}finally{await browser.close();await server.close()}

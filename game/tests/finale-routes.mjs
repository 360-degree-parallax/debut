// 게임 루트에서 npm run build 후 CHROMIUM_PATH=... node tests/finale-routes.mjs
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {createServer,preview} from 'vite';
const {chromium}=createRequire(import.meta.url)('playwright');
const ssr=await createServer({optimizeDeps:{noDiscovery:true},server:{middlewareMode:true,hmr:false},appType:'custom'});
const cases=[];
try {
  const {newGame}=await ssr.ssrLoadModule('/src/core/setup.ts');
  const {RULES:R,TEST_FIXTURE:F}=await ssr.ssrLoadModule('/src/core/config.ts');
  const {concert,closeLevelDay,recordPerformance}=await ssr.ssrLoadModule('/src/core/group-level.ts');
  for(const venue of ['small','large'])for(const memory of ['yes','no','unknown']){
    const s=newGame(12345,['T01','T02','T03','T20'],R,F);
    s.firstWeek08={personal:[],...(memory==='unknown'?{}:{practiceAnswer:memory})};
    for(s.day=0;s.day<24*R.idol.monthDays;s.day++){
      if(venue==='large')recordPerformance(s,R,'great');
      closeLevelDay(s,R);
    }
    assert.equal(concert(s,R)?.venue,venue);
    for(const seat of ['seat','wing'])cases.push({s,venue,memory,seat});
  }
}finally{await ssr.close()}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
const server=await preview({preview:{host:'127.0.0.1',port:5499}});
try {
  for(const [width,height] of [[568,320],[667,375],[844,390],[1363,800]]) for(const {s,venue,memory,seat} of cases){
    const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
    p.setDefaultTimeout(8500);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(seed=>{if(window===top&&!localStorage.getItem('debut-save'))localStorage.setItem('debut-save',JSON.stringify(seed))},s);
    await p.goto(server.resolvedUrls.local[0]+'?dev');
    const f=p.frameLocator('iframe');
    const tap=sel=>f.locator(sel).first().tap();
    const save=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('debut-save')));
    try{
      await f.locator('.fn-road .fn-cta').waitFor();await p.waitForTimeout(450); // 마무리 화면은 뜬 직후 터치를 받지 않음
      await tap('.fn-road .fn-cta');
      await tap('.one-song .vn-skip');
      await tap('[data-position='+seat+']');
      await tap('.one-song .sl-text');
      const line=()=>f.locator('.one-song .sl-text').innerText();
      const before=await line();
      await p.reload();
      assert.equal(await line(),before);
      await tap('.one-song .vn-skip');
      await tap('.one-song .sl-text');
      await p.waitForFunction(()=>JSON.parse(localStorage.getItem('debut-save')).oneSong?.done);
      // 읽은 뒤: 사진 → 퇴사 예정일. 졸업 기록은 「아직 비워 두기」에서 남는다(DEC-222)
      await f.locator('[data-photo=together]').waitFor();await p.waitForTimeout(450); // 마무리 화면은 뜬 직후 터치를 받지 않음
      await tap('[data-photo=together]');
      await f.locator('[data-finale=date] .fn-cta').waitFor();await p.waitForTimeout(450); // 마무리 화면은 뜬 직후 터치를 받지 않음
      await tap('[data-finale=date] .fn-cta');
      await p.waitForFunction(()=>JSON.parse(localStorage.getItem('debut-save')).groupLevel?.graduation);
      const done=await save();
      assert.equal(done.groupLevel.graduation.venue,venue);
      assert.equal(done.groupLevel.graduation.day,s.day);
      assert.deepEqual([done.oneSong.venue,done.oneSong.memory,done.oneSong.seat],[venue,memory,seat]);
      await p.reload();
      await f.locator('#app').waitFor();
      const back=await save();
      assert.equal(back.day,s.day);
      assert.deepEqual(back.oneSong,done.oneSong);
      assert.deepEqual(back.groupLevel.graduation,done.groupLevel.graduation);
      assert.equal(await f.locator('[data-finale]').count(),0);
      assert.deepEqual(errors,[]);
      console.log(width,height,venue,memory,seat,'OK');
    }catch(e){console.error((await f.locator('body').innerText()).slice(-220));throw e}
    finally{await p.close()}
  }
}finally{await browser.close();await server.close()}

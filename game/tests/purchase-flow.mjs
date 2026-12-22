// 구매 흐름(DEC-189 · #329): 정산과 사진·예고를 마치면 한 번 안내 → 나중에 → 하루 마칠 때 다시 → 시험판 → 다음 날 → 새로고침 뒤에도 소유.
// 판매처가 연결된 경우(window.debutStoryStore): 가격 표시 · 구매 전 확인 · 복원.
import {createRequire} from 'node:module';
import {execSync} from 'node:child_process';
import {createServer} from 'vite';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),execSync('npm root -g').toString().trim()+'/..']}));
const server=await createServer({server:{host:'127.0.0.1',port:5233}});
await server.listen();
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const url=new URL('?dev&layoutProbe&freeze&seed=12345&editiongate',server.resolvedUrls.local[0]).href;
  async function open(store,withEval=false){
    const p=await browser.newPage({viewport:{width:844,height:390},reducedMotion:'reduce'});
    p.setDefaultTimeout(10000);
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    if(store)await p.addInitScript(()=>{
      let owned=false;
      window.debutStoryStore={status:async()=>({owned,price:'₩9,800'}),purchase:async()=>{},restore:async()=>{owned=true}};
    });
    await p.goto(url,{timeout:60000});
    await p.locator('.start-photo').waitFor({timeout:60000});
    await p.evaluate(async(withEval)=>{
      localStorage.clear();
      const {act,newStoryGame,enterMain,R}=await import('/src/game.ts');
      const {serialize}=await import('/src/core/save.ts');
      const {buildMonthReport}=await import('/src/core/notebook.ts');
      const s=newStoryGame(123);
      act.prologue(s,'영원','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
      enterMain(s);
      s.day=27;s.phase='night';s.minute=1260;s.studio=null;
      if(buildMonthReport(s,R,[])?.month!==1)throw new Error('첫 달 정산 없음');
      if(withEval){ // DEC-205: 첫 월말 평가를 실제 판정 길로 만든 뒤 구매 화면까지 이어지는지
        const {openingNight,openEval}=await import('/src/core/opening.ts');
        const {TEST_FIXTURE}=await import('/src/core/config.ts');
        const cp=R.opening.checkpoints[0];
        s.opening.stage='play';s.opening.step=0;s.checkpoint={day:cp.day,name:cp.name,done:false,result:null};
        openingNight(s,R,TEST_FIXTURE);
        if(!openEval(s)?.month)throw new Error('첫 월말 평가 화면 기록 없음');
      }
      localStorage.setItem('debut-save',serialize(s));
    },withEval);
    await p.goto(url,{timeout:60000});
    await p.addStyleTag({content:'.devdock{display:none!important}'});
    return {p,errors};
  }
  const day=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('debut-save')).state?.day??JSON.parse(localStorage.getItem('debut-save')).day);
  // 정산 노트북을 끝까지 넘겨 닫음
  async function closeReport(p){
    await p.locator('.mbook').waitFor();
    for(let i=0;i<20&&await p.locator('.mbook').count();i++){
      const card=p.locator('.mr-card-btn[aria-pressed=false]:enabled');
      await (await card.count()?card.first():p.locator('.mr-act button:enabled')).click();
      await p.waitForTimeout(120);
    }
    for(const [label,last] of [
      ['WEEK 04 · 한 달','표승재가 눈을 감은 사진도 저장했다.'],
      ['다음 이야기 · 태건아 너 벌써 팬 생겼다','자기 얼굴은 절대 나오지 않게 해 달라고.']
    ]){
      const scene=p.getByRole('dialog',{name:label,exact:true});
      await scene.waitFor();
      assert.equal(await p.locator('[data-purchase]').count(),0);
      await scene.locator('.vn-skip').click();
      await scene.locator('[data-vn-end]').waitFor();
      assert.ok((await scene.locator('.sl-text').innerText()).includes(last));
      assert.equal(await p.locator('[data-purchase]').count(),0);
      await scene.locator('[data-vn-end]').click();
    }
  }
  {
    const {p,errors}=await open(false);
    await p.waitForTimeout(500);
    if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/flow-report.png'});
    assert.equal(await p.locator('[data-purchase]').count(),0,'정산을 닫기 전에는 구매 화면이 없어야 함');
    await closeReport(p);
    await p.locator('[data-purchase]').waitFor();
    if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/flow-buy.png'});
    await p.locator('[data-buy-later]').click();
    assert.equal(await p.locator('[data-purchase]').count(),0);
    assert.equal(await day(p),27);
    console.log('안내 → 나중에 OK');
    assert.deepEqual(errors,[]);
    await p.evaluate(async()=>{const {tryStartDay}=await import('/src/ui/vigor-store.ts');if(tryStartDay(28))throw new Error('사지 않았는데 28일이 열림')});
    await p.locator('[data-buy]').click();
    await p.locator('[data-buy-trial]').click();
    await p.reload();
    assert.equal(await p.evaluate(async()=>(await import('/src/ui/vigor-store.ts')).tryStartDay(28)),true);
    console.log('막힘 → 시험판 → 새로고침 뒤 소유 OK');
    await p.close();
  }
  {
    const {p,errors}=await open(true);
    await closeReport(p);
    await p.locator('[data-buy]:enabled').waitFor();
    assert.match(await p.locator('.buy-price').innerText(),/₩9,800/);
    assert.equal(await p.locator('[data-buy-trial]').count(),0);
    if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/flow-store.png'});
    await p.locator('[data-buy]').click();
    await p.locator('.buy-pending').waitFor();
    assert.equal(await p.locator('[data-purchase]').count(),1,'확인되지 않은 구매로 열리면 안 됨');
    await p.locator('[data-buy-restore]').click();
    await p.locator('[data-purchase]').waitFor({state:'detached'});
    assert.deepEqual(errors,[]);
    console.log('판매처 연결 · 미확인 구매 거절 · 복원 OK');
  }
  { // 첫 월말 평가(새 화면) → 다음 달로 → 정산 → 구매
    const {p,errors}=await open(false,true);
    await p.locator('.mev-root, .mbook').first().waitFor();
    const playEval=async()=>{
      await p.waitForTimeout(400); // 화면 바뀐 직후 300ms는 입력을 받지 않음
      await p.locator('.mev-day.is-now').click();
      await p.waitForTimeout(400);
      await p.locator('.mev-card').first().click();
      await p.waitForTimeout(400);
      await p.locator('.mev-frame button.is-skip').click();
      await p.waitForTimeout(400);
      assert.equal(await p.locator('[data-purchase]').count(),0,'평가를 닫기 전에는 구매 화면이 없어야 함');
      if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/flow-eval.png'});
      await p.getByRole('button',{name:'다음 달로'}).click();
      await p.locator('.mev-root').waitFor({state:'detached'});
    };
    const evalFirst=await p.locator('.mev-root').count()>0;
    if(evalFirst)await playEval();
    await closeReport(p);
    if(!evalFirst){await p.locator('.mev-root').waitFor();await playEval();}
    await p.locator('[data-purchase]').waitFor();
    assert.equal(await day(p),27);
    assert.deepEqual(errors,[]);
    console.log('첫 월말 평가('+(evalFirst?'정산 앞':'정산 뒤')+') → 구매 화면 OK');
    await p.close();
  }
}finally{await browser?.close();await server.close()}

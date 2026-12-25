// 신곡이 공개되는 날(DEC-351): 두 번 읽기 → 공개 → 쇼케이스 결과. 중간 새로고침 · 연타 · 누르는 크기 · 움직임 줄이기.
// 실행(game/에서): node tests/newsong.mjs  (SHOT=폴더 를 주면 그림을 남김)
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {execSync} from 'node:child_process';
import {createServer} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),execSync('npm root -g').toString().trim()+'/..']}));
const server=await createServer({cacheDir:process.env.VITE_CACHE,server:{host:'127.0.0.1',port:Number(process.env.PORT??5197),hmr:false,watch:null},logLevel:'error'});
await server.listen();
const url=server.resolvedUrls.local[0]+'?dev&layoutProbe&freeze&seed=12345';
const SHOT=process.env.SHOT;
const SIZES=(process.env.SIZES??'993x459,720x406,568x320,844x390,1363x768').split(',');
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  // 쇼케이스 판정이 끝난 저장을 실제 규칙으로 만듦
  const make=await browser.newPage();
  await make.goto(url,{timeout:120000});await make.locator('.start-photo').first().waitFor({timeout:120000});
  const save=await make.evaluate(async()=>{
    const {act,newStoryGame,enterMain,R,F}=await import('/src/game.ts');
    const {ensureHand}=await import('/src/core/hand.ts');
    const {ensureActivity,resolveOrder}=await import('/src/core/activity.ts');
    const {Rng}=await import('/src/core/rng.ts');
    const {serialize}=await import('/src/core/save.ts');
    const s=newStoryGame(7);
    act.nameCompany(s,'온결엔터');act.prologue(s,'한결','f','nerve');act.t4.next(s);act.t4.done(s,false);act.t4.nameGroup(s,'온새미');act.t4.done(s,false);
    enterMain(s);
    s.day=100;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';s.studio=null;s.opening=undefined;ensureHand(s,R);
    s.company.debutDay=99;s.group.fandom=28;
    const a=ensureActivity(s,R);
    s.calendar={...(s.calendar??F.calendar),comebacks:[100]};
    a.phase='live';a.cycle=1;a.comeback=100;a.started=100;a.sched={100:{pm:{task:'act_showcase',label:'쇼케이스',time:'18:00',approach:'go',members:[]}}};
    resolveOrder(s,{uid:'sc',task:'act_showcase',members:[],approach:'go'},900,new Rng(4),R);
    return serialize(s);
  });
  await make.close();
  for(const size of SIZES){
    const [width,height]=size.split('x').map(Number);
    for(const reduced of size===SIZES[0]?[false,true]:[false]){
      const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:width<1000?2:1,reducedMotion:reduced?'reduce':'no-preference'});
      const p=await ctx.newPage();p.setDefaultTimeout(30000);
      const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()===404)errors.push('404 '+r.url());});
      await p.addInitScript(v=>{if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.setItem('debut-save',v);}},save);
      await p.goto(url,{timeout:120000});
      const at=step=>p.locator(`[data-newsong="${step}"]`);
      await at('pick').waitFor({timeout:120000});
      const check=async name=>{
        await p.waitForTimeout(reduced?700:2200); // 새 자리의 단추는 0.35초 동안 누름을 받지 않음
        if(SHOT&&!reduced)await p.screenshot({path:`${SHOT}/${name}-${width}.png`});
        const bad=await p.evaluate(()=>{
          const out=[];
          for(const b of document.querySelectorAll('.ns button')){const r=b.getBoundingClientRect();if(r.width<43.5||r.height<43.5||r.left<-3||r.right>innerWidth+3||r.bottom>innerHeight+3)out.push('button '+b.textContent+' '+[r.left,r.top,r.right,r.bottom].map(Math.round));}
          for(const e of document.querySelectorAll('.ns :is(.ns-card,.ns-say,.ns-chat,.ns-song,.ns-top,.ns-go)')){const r=e.getBoundingClientRect();if(e.scrollHeight>e.clientHeight+2||e.scrollWidth>e.clientWidth+2||r.right>innerWidth+3||r.bottom>innerHeight+3)out.push('cut '+e.className+' '+e.textContent.slice(0,20));}
          return out;
        });
        assert.deepEqual(bad,[],`${size} ${name}`);
      };
      await check('1pick');
      assert.equal(await p.locator('.ns-hand .ns-card').count(),4);
      await p.locator('.ns-hand .ns-card').nth(2).click();
      await check('2sel');
      await p.locator('[data-read]').dblclick();
      await at('answer').waitFor();
      await check('3answer');
      await p.reload();await at('answer').waitFor({timeout:120000});
      await p.waitForTimeout(500);
      await p.locator('[data-next]').dblclick();
      await at('pick').waitFor();
      assert.equal(await p.locator('.ns-hand .ns-card').count(),3,'읽은 카드는 빠짐');
      await p.reload();await at('pick').waitFor({timeout:120000});
      await p.waitForTimeout(500);
      await p.locator('.ns-hand .ns-card').nth(0).click();
      await check('4pick');
      await p.locator('[data-read]').click();
      await at('answer').waitFor();
      await check('5answer');
      await p.locator('[data-next]').dblclick();
      await at('open').waitFor();
      await check('6open');
      await p.reload();await at('open').waitFor({timeout:120000});
      await p.waitForTimeout(500);
      await p.locator('[data-ok]').dblclick();
      await p.locator('[data-showcase]').waitFor();
      await p.waitForTimeout(800);
      assert.equal(await p.locator('[data-showcase]').count(),1,'연타로 결과 화면이 넘어가지 않음');
      if(SHOT&&!reduced)await p.screenshot({path:`${SHOT}/7showcase-${width}.png`});
      await p.reload();await p.locator('[data-showcase]').waitFor({timeout:120000});
      assert.equal(await p.locator('[data-newsong]').count(),0,'다시 열어도 라이브는 안 뜸');
      assert.deepEqual(errors,[],size);
      console.log(size,reduced?'움직임 줄이기':'','통과');
      await ctx.close();
    }
  }
  console.log('newsong 통과');
} finally {
  await browser?.close();
  await server.close();
}

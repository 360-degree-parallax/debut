// CHROMIUM_PATH=... node tests/first-link-resume.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', {
  paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'],
}));
const server = await createServer({ server: { host: '127.0.0.1', port: 5194 } });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  for (const [width, height] of [[568,320],[667,375],[844,390],[1363,800]]) {
    const p = await browser.newPage({ viewport: {width,height}, reducedMotion:'reduce' });
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(new URL('?dev&layoutProbe&freeze&seed=31',server.resolvedUrls.local[0]).href,{timeout:60000});
    await p.locator('.start-photo').waitFor({timeout:60000});
    await p.evaluate(async () => {
      const {act,enterMain,newStoryGame,R}=await import('/src/game.ts');
      const {draft}=await import('/src/core/studio.ts');
      const {assignBlock}=await import('/src/core/week-blocks.ts');
      const {saveEdit,confirmWeek}=await import('/src/core/week-plan.ts');
      const {serialize}=await import('/src/core/save.ts');
      const {declineCall}=await import('/src/core/chat.ts');
      const s=newStoryGame(3);
      act.nameCompany(s,'일신기획');
      act.prologue(s,'한결매니저','f','nerve');
      act.t4.done(s,true);
      act.t4.nameGroup(s,'테스트');
      act.t4.done(s,true);
      enterMain(s);
      let plan=draft(s,R);
      for(const [block,activity] of [[0,'live'],[1,'practice'],[2,'practice']]){
        const result=assignBlock(s,plan,R,block,activity);
        if(result.error)throw Error(result.error);
        plan=result.next;
      }
      if(saveEdit(s,draft(s,R),plan,R)||!confirmWeek(s,s.studio,R))throw Error('첫 주 편성');
      act.week.run(s);
      if(s.chat?.call)declineCall(s,R);
      if(!act.tut.done(s,'d1.leave'))throw Error('첫날 대화');
      localStorage.setItem('debut-save',serialize(s));
    });
    await p.reload();
    p.setDefaultTimeout(8000);
    const click=async name=>p.getByRole('button',{name}).first().click();
    const log=p.locator('.chat-in[data-scene] .chat-log').first();
    const tap=()=>log.click({position:{x:30,y:30},timeout:1500}).catch(()=>{}); // 대화를 누르면 바로 다음 줄
    const mark=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('debut-save')).opening.t4.reading);
    try {
      await log.waitFor();
      for(let i=0;i<4;i++) await tap();
      const before=await mark();
      assert.equal(before.scene,'d1.dm');
      const prefix=await log.innerText();
      await p.reload();
      await log.waitFor();
      assert.ok((await log.innerText()).startsWith(prefix));
      assert.ok((await mark()).page>=before.page);
      const lastChoice=p.locator('.lk-chips button').last();
      await lastChoice.waitFor({timeout:30000});
      const reply=(await lastChoice.innerText()).trim();
      const box=await lastChoice.boundingBox();
      assert.ok(box && box.y>=0 && box.y+box.height<=height+1 && box.x>=0 && box.x+box.width<=width+1);
      await lastChoice.click(); // 누르면 바로 보냄(DEC-198)
      await p.reload();
      const group=p.getByRole('button',{name:/단체 톡 열기/});
      await group.waitFor({timeout:30000});
      assert.equal((await log.innerText()).split(reply).length,2);
      await group.click();
      await p.waitForTimeout(300);await tap();
      const text=await log.innerText();
      assert.equal((await mark()).scene,'d1.group');
      await p.reload();
      await log.waitFor();
      assert.ok((await log.innerText()).startsWith(text)); // 새로고침한 뒤에도 저절로 이어짐(DEC-354)
      const end=p.getByRole('button',{name:/휴대폰 내려놓기/});
      for(let i=0;i<40&&!(await end.count());i++){await tap();await p.waitForTimeout(100)}
      await click(/휴대폰 내려놓기/);
      assert.deepEqual(errors,[]);
      console.log(width,height,'첫 LINK 복원 통과');
    }catch(e){console.error((await p.locator('body').innerText()).slice(-320));throw e}
    await p.close();
  }
} finally {
  await browser?.close();
  await server.close();
}

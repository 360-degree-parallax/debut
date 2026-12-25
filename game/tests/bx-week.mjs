import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', {
  paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'],
}));
const server = await createServer({ server: { host: '127.0.0.1', port: 5217 } });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  for (const [width, height] of [[1024,480],[844,390]]) {
    const p = await browser.newPage({ viewport: {width,height}, reducedMotion:'reduce' });
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(new URL('?dev&layoutProbe&freeze&seed=3',server.resolvedUrls.local[0]).href,{timeout:60000});
    p.setDefaultTimeout(15000);
    await p.locator('.start-photo').waitFor({timeout:60000});
    await p.evaluate(async()=>{
      const {act,newStoryGame,R}=await import('/src/game.ts');
      const {serialize}=await import('/src/core/save.ts');
      const {ensureHand}=await import('/src/core/hand.ts');
      const {prepareMissions,chooseMission}=await import('/src/core/mission-flow.ts');
      const s=newStoryGame(3);
      act.nameCompany(s,'일신기획');
      act.prologue(s,'매니저','f','nerve');
      act.t4.done(s,true);
      act.t4.nameGroup(s,'OVERTIME');
      act.t4.done(s,false);
      s.day=7;
      s.hand=null;
      s.minute=R.dayStartMinute;
      s.phase='morning';
      ensureHand(s,R);
      prepareMissions(s,R);
      chooseMission(s,s.studio.mission.slate.ids[0],R);
      s.studio.mission.intro=null;
      s.calendar={day0Weekday:0,comebacks:[]};
      s.studio.jobs.push({task:'train_solo',approach:'dance',members:['T01'],half:'pm'});
      const {INCIDENTS}=await import('/src/core/incidents.ts');
      s.incidents.push({uid:'weekly-test',id:INCIDENTS[0].id,members:['T01'],day:s.day,minute:s.minute,deadline:s.day*1440+s.minute+70,blocking:false,status:'open',chosen:null});
      localStorage.setItem('debut-save',serialize(s));
    });
    const open=async()=>{
      await p.reload({timeout:60000});
      await p.addStyleTag({content:'.devdock{display:none!important}'});
      await p.locator('[data-home-weekly]').click();
    };
    const click=name=>p.getByRole('button',{name,exact:true}).click();
    const check=async()=>{
      await p.locator('.mw-post').first().waitFor();
      assert.equal(await p.locator('.mw-post').count(),1);
      assert.match(await p.locator('.mw-post').innerText(),/승재.*현장 동행/);
      assert.equal(await p.locator('.mw-letter,.mw-adjust').count(),0);
      assert.ok(await p.locator('.wb-cta').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight+1));
    };
    await open();
    await p.locator('.wb-overview').waitFor();

    await p.locator('.wb-event').click();
    assert.match(await p.locator('.wb-events').innerText(),/표승재.*70분/);
    await p.locator('.wb-events button').click();
    await p.emulateMedia({reducedMotion:'no-preference'});
    assert.equal(await p.locator('.mw-post,.mw-adjust').count(),0);
    await p.getByRole('button',{name:/^POST/}).last().click();
    await p.locator('.po-row').filter({hasText:'표승재'}).first().click();
    await p.locator('[data-mx-slot]').first().click();
    await p.locator('[data-mx-draft]').first().click();
    await p.locator('[data-mx-confirm]').waitFor();
    await open();
    await check();
    await p.locator('.mw-post').click();
    await p.locator('.po-row[data-state=booked][aria-current=true]').waitFor();
    await open();
    await check();
    await p.locator('.week-art[data-block="1"]').click();
    // DEC-210: 「혼자 · 둘이 · 넷이」는 불빛 화면이고 활동 카드(.wb-row)는 콘텐츠 · 밖에서 · 쉬기 탭
    await p.getByRole('tab',{name:'콘텐츠'}).click();
    await p.locator('.wb-row:not(.is-locked)').first().click();
    assert.equal(await p.locator('.wb-art').evaluate(e=>getComputedStyle(e).animationName),'debut-week-art');
    await p.locator('.wb-pick .wb-cta').click();
    await p.locator('[data-gain=yes] span').first().waitFor();
    await p.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await p.locator('[data-gain=yes] span').first().evaluate(e=>getComputedStyle(e).animationName),'none');
    await p.locator('.wkd-menu summary').click();
    await click('예상 성적표');
    await p.locator('.wk-growth-report .team-scores button').nth(3).waitFor();
    await click('편성으로');
    await p.locator('.wb-overview').waitFor();
    assert.deepEqual(errors,[]);
    console.log(width,height,'POST 충돌 조정, 취소, 수락, 저장 복원, 예상 성적표 통과');
    await p.close();
  }
} finally {
  await browser?.close();
  await server.close();
}

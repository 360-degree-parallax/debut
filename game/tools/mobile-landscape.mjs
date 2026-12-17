import assert from 'node:assert/strict';
import {throughIntro} from './intro-check.mjs';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', {
  paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'],
}));
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
try {
  for (const [width,height] of [[390,844],[320,568],[375,667],[430,932],[768,1024],[844,390]]) {
    const page = await browser.newPage({ viewport:{width,height}, hasTouch:true, isMobile:true });
    if (width === 390) {
      await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', {value:true}));
    }
    page.setDefaultTimeout(9000);
    const errors = [];
    page.on('pageerror', err=>errors.push(err.message));
    await page.goto(new URL('?dev&seed=12345',process.argv[2]).href);
    const game = page.frameLocator('iframe[title=DEBUT]');
    const input = game.locator('#hire-name');
    await input.waitFor();
    const check = async () => {
      await page.waitForFunction(()=> {
        const el = document.querySelector('iframe');
        if (!el) return false;
        const r=el.getBoundingClientRect();
        return Math.abs(r.width-innerWidth)<2 && Math.abs(r.height-innerHeight)<2;
      });
      assert.ok(await input.evaluate(el=>{
        const title=document.querySelector('.hire-mark').getBoundingClientRect();
        return innerWidth>innerHeight && title.right < el.getBoundingClientRect().left &&
          document.querySelector('.start-go').getBoundingClientRect().bottom <= innerHeight+1;
      }));
    };
    await check();
    await input.tap();
    await page.keyboard.type('Test');
    await game.locator('.pro-gender button').first().tap();
    await page.setViewportSize({width:height,height:width});
    await check();
    assert.equal(await input.inputValue(),'Test');
    await game.locator('.start-go').tap();
    await throughIntro(game);
    await game.getByPlaceholder('그룹 이름').waitFor();
    await input.fill('여름소년');
    await game.locator('.start-go').tap();
    await game.locator('.photo-home').waitFor();
    if (width === 390) {
      await page.setViewportSize({width:393,height:795});
      await page.evaluate(()=>{
        document.querySelector('#app').style.padding='59px 0 34px';
        dispatchEvent(new Event('resize'));
      });
      await page.waitForFunction(()=>document.querySelector('iframe').contentWindow.innerWidth>900);
    }
    assert.ok(await game.locator('.photo-home').evaluate((el,notch)=>{
      const box=s=>document.querySelector(s).getBoundingClientRect();
      const home=el.getBoundingClientRect(), top=box('.ph-top'), goal=box('.ph-task');
      const bubble=box('.ph-stamina'), dock=box('.ph-dock'), nav=box('.mtabs');
      return home.x===0 && home.y===0 && Math.abs(home.right-innerWidth)<1 &&
        Math.abs(nav.bottom-innerHeight)<1 && top.bottom<=goal.top &&
        goal.bottom<=bubble.top && bubble.bottom<=dock.top && dock.bottom<=nav.top &&
        (!notch || (top.left>=59/.85 && top.right<=innerWidth-34/.85));
    },width===390), 'HOME safe area '+width);
    if (width === 390) {
      const tab=name=>game.locator('.mtabs button',{hasText:name}).tap();
      await tab('PULSE');
      await game.locator('.pl-summary').first().waitFor();
      await game.locator('button.t-buzz').tap();
      await game.locator('.bz-post').first().waitFor();
      const toggle=game.locator('.read-toggle');
      const checkExpand=async list=>{
        await toggle.tap();
        assert.ok(await game.locator(list).first().isHidden());
        await toggle.tap();
        assert.ok(await game.locator(list).first().isVisible());
      };
      const second=game.locator('.bz-post').nth(1);
      await second.tap();
      await checkExpand('.bz-post');
      assert.equal(await game.locator('#bz-title').textContent(),await second.locator('strong').textContent());
      await game.locator('button.t-scoop').tap();
      const lead=game.locator('.sc-detail');
      await lead.waitFor();
      assert.equal(await lead.locator('.sc-lineup picture').count(),4);
      assert.ok(await lead.evaluate(el=>el.closest('.read-body').getBoundingClientRect().bottom<=document.querySelector('.mtabs').getBoundingClientRect().top+1));
      await game.locator('.sc-story').first().tap();
      await checkExpand('.sc-story');
      await tab('POST');
      await game.locator('.mail-body .po-scroll').waitFor();
      await checkExpand('.po-row');
      await tab('TEAM');
      await game.locator(".tm-cast button").nth(2).tap();
      assert.equal(await game.locator(".compare-detail .compare-head b").textContent(),"남도하");
      await game.locator(".compare-modes button",{hasText:"댄스"}).tap();
      assert.equal(await game.locator(".compare-chart>div").count(),4);
      await game.locator(".team-apply").tap();
      await game.locator(".compare-slots button").first().tap();
      await game.locator(".team-apply").tap();
      await game.locator(".compare-growth [role=status]",{hasText:"편성 완료"}).waitFor();
      assert.equal(await game.locator('.tm-roster .tm-member').count(),4);
      assert.ok(await game.locator('.tm .nb-body').evaluate(el=>el.scrollHeight<=el.clientHeight+1));
      const office=name=>game.locator('.tm .nb-tabs button',{hasText:name}).tap();
      const fits=async selector=>assert.ok(await game.locator(selector).evaluate(el=>
        el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1),selector);
      await office('회사');
      await fits('.company-all .funds-overview');
      await fits('.company-all>section:last-child');
      await game.locator('.company-all .office-menu button').first().tap();
      await game.locator('.fund-back').tap();
      await fits('.funds-overview');
      await office('매니저');
      for(const area of await game.locator('.me-area').all()){
        await area.tap();
        assert.equal(await game.locator('.me-skill').count(),3);
        await fits('.skill-info');
      }
      await tab('HOME');
      await page.evaluate(()=>document.querySelector('#app').style.padding='');
      await page.setViewportSize({width:height,height:width});
    }
    await game.locator('.ph-switch').tap();
    await game.locator('.ph-cast').waitFor();
    assert.equal(await game.locator('.ph-cast button').count(),4);
    await game.locator('[data-home-weekly]').tap();
    // 주간 A+B(DEC-173): 블록 화면이 먼저 뜨고 확정 버튼이 한 화면 안. 칸별 표는 「칸별 편집」 뒤.
    await game.locator('.wb-overview').waitFor();
    assert.ok(await game.locator('.wb-overview .wb-cta').evaluate(el=>innerWidth<=innerHeight||el.getBoundingClientRect().bottom<=innerHeight+1));
    await game.locator('.wb-overview .wb-link').tap();
    await game.locator('.wa-grid').waitFor();
    await page.setViewportSize({width,height});
    await game.locator('.devdock > summary').tap();
    await game.getByRole('button',{name:'빠른 시작(시험 멤버)'}).first().tap();
    await game.locator('.devdock > summary').tap();
    await game.locator('.mtabs button').first().waitFor();
    for (const tab of ['HOME','LINK','PULSE','POST','TEAM','STORE']) {
      await game.locator('.mtabs button',{hasText:tab}).tap();
      await game.locator('main.tabbed .pane:visible').first().waitFor();
      assert.ok(await game.locator('main.tabbed').evaluate(el=>innerWidth>innerHeight && Math.abs(el.getBoundingClientRect().width-innerWidth)<1));
    }
    assert.deepEqual(errors,[]);
    console.log(width+'×'+height+' OK');
    await page.close();
  }
} finally { await browser.close(); }

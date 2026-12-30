// From game/: node tests/feedback-routes.mjs. Uses isolated storage and never sends feedback.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';
import { locatePage } from '../infra/feedback/admin/map.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', {
  paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'],
}));
// Exercise the launcher locally without using a production intake.
process.env.VITE_FEEDBACK_ENDPOINT = "https://example.invalid/report";
const server = await createServer({ server: { host: '127.0.0.1', port: 5188 } });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  // Touch keeps the outer shell even in layoutProbe. Test actual frame and button bounds.
  const phone = await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  await phone.goto(new URL('?dev&freeze&seed=42',server.resolvedUrls.local[0]).href,{timeout:60000});
  const trigger = phone.locator('.feedback-trigger');
  const dialog = phone.frameLocator('iframe').locator('.feedback-sheet[open]');
  await phone.locator('#app[data-turn] .turn-note').waitFor();
  // 세로로 들면 돌리기 안내뿐이고 「제보」도 숨음. 가로로 돌리면 다시 나옴(DEC-406)
  for (const [width,height] of [[844,390],[568,320]]) {
    await phone.setViewportSize({width:height,height:width});
    await phone.locator('#app[data-turn] .turn-note').waitFor();
    assert.ok(!await trigger.isVisible());
    await phone.setViewportSize({width,height});
    await phone.waitForFunction(() => {
      const r = document.querySelector('iframe').getBoundingClientRect();
      return Math.abs(r.width-innerWidth)<1 && Math.abs(r.height-innerHeight)<1;
    });
    const box = await trigger.boundingBox();
    assert.deepEqual([box.width,box.height],[52,18]);
    assert.ok(box.x>=0 && box.y>=0 && box.x+box.width<=width && box.y+box.height<=height);
    // 처음 자리는 게임 화면 위 가운데 가장자리. 끌면 옮겨 감
    await phone.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await phone.mouse.down();
    await phone.mouse.move(width/2,height/3,{steps:5});
    await phone.mouse.up();
    const moved = await trigger.boundingBox();
    assert.ok(Math.abs(moved.x+moved.width/2-width/2)<12);
    assert.equal(await dialog.count(),0);
    await trigger.tap();
    await dialog.waitFor();
    assert.ok(!await trigger.isVisible());
    await dialog.locator('.feedback-close').click();
    await trigger.waitFor();
  }
  // 큰 폰의 내부 뷰포트까지 PC와 일치해야 CSS 분기와 입력 위치가 같다.
  await phone.setViewportSize({width:932,height:430});
  await phone.waitForFunction(()=>Math.abs(document.querySelector('iframe').getBoundingClientRect().width-932)<1);
  const gameSize = page => page.locator('iframe[title=DEBUT]').evaluate(el =>
    [el.contentWindow.innerWidth, el.contentWindow.innerHeight]);
  const reference = await gameSize(phone);
  const desktop = await browser.newPage({viewport:{width:1440,height:900}});
  await desktop.goto(new URL('?dev&freeze&seed=42',server.resolvedUrls.local[0]).href);
  await desktop.frameLocator('iframe').locator('.start-photo').waitFor();
  const reportButton = desktop.locator('.feedback-trigger');
  await reportButton.waitFor();
  for (const [width,height] of [[1440,900],[800,600],[1280,360],[932,430]]) {
    await desktop.setViewportSize({width,height});
    await desktop.waitForFunction(()=>{
      const r = document.querySelector('iframe').getBoundingClientRect();
      const scale = Math.min(1,innerWidth/932,innerHeight/430);
      return Math.abs(r.width-932*scale)<1 && Math.abs(r.height-430*scale)<1 &&
        Math.abs(r.left+r.right-innerWidth)<1 && Math.abs(r.top+r.bottom-innerHeight)<1;
    });
    assert.deepEqual(await gameSize(desktop),reference);
    assert.equal(await desktop.locator('#app').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(36, 23, 71)');
    const bounds = await desktop.locator('iframe').boundingBox();
    const launcher = await reportButton.boundingBox();
    assert.ok(launcher.x>=bounds.x && launcher.y>=bounds.y &&
      launcher.x+launcher.width<=bounds.x+bounds.width && launcher.y+launcher.height<=bounds.y+bounds.height);
  }
  await desktop.locator('iframe').evaluate(frame => {
    if (getComputedStyle(frame.parentElement).borderTopLeftRadius === '0px') throw new Error('PC 게임창 모서리 누락');
  });
  const title = desktop.frameLocator('iframe');
  assert.equal(await title.locator('.pro-gender').count(),0);
  await title.locator('.start-go').click();
  await title.locator('[data-scene="d1.pro-a"]').waitFor();
  await desktop.waitForFunction(() => localStorage.getItem('debut-save')?.includes('"d1.gender":"f"'));
  await desktop.close();
  await phone.close();
  for (const [width, height] of [[1024,480],[844,390]]) {
    const p = await browser.newPage({ viewport: {width,height}, reducedMotion:'reduce' });
    const errors = [];
    const dir = process.env.LAYOUT_SHOTS && join(process.env.LAYOUT_SHOTS,'routes',width+'x'+height);
    const shots = new Map();
    if (dir) mkdirSync(dir,{recursive:true});
    p.on('pageerror', e => errors.push(e.message));
    p.setDefaultTimeout(10000);
    const url = new URL('?dev&layoutProbe&freeze&seed=12345',server.resolvedUrls.local[0]);
    await p.goto(url.href, {timeout:60000});
    await p.locator('.start-photo').waitFor({timeout:60000});
    const button = label => p.locator('button:visible').filter({hasText:label}).first().click();
    const tab = name => p.locator('.mtabs button').filter({hasText:name}).click();
    async function check(id) {
      const read = () => p.evaluate(async () => {
        const {page,scene} = (await import('/src/feedback.ts')).readReportContext();
        return {page,scene};
      });
      let actual;
      for (let attempt=0; attempt<40; attempt++) {
        actual = await read();
        if (locatePage(actual.page,actual.scene)?.id === id) break;
        await p.waitForTimeout(50);
      }
      assert.equal(locatePage(actual.page,actual.scene)?.id,id,JSON.stringify({width,id,actual}));
      if (dir && !shots.has(id)) {
        const file = id+'.png';
        await p.evaluate(() => document.fonts.ready.then(() => true));
        await p.screenshot({path:join(dir,file), animations:'disabled'});
        shots.set(id,{id,...actual,file});
      }
      console.log(width, id, actual.page, actual.scene);
    }
    async function start(mode) {
      await p.evaluate(async mode => {
        localStorage.clear();
        const {act,newStoryGame,R} = await import('/src/game.ts');
        const {serialize} = await import('/src/core/save.ts');
        const {ensureHand} = await import('/src/core/hand.ts');
        const {prepareMissions,chooseMission} = await import('/src/core/mission-flow.ts');
        const {ensureFeed} = await import('/src/core/feed.ts');
        const {default:data} = await import('/data/feed.json');
        const s = newStoryGame(3);
        act.nameCompany(s,'일신기획');
        act.prologue(s,'매니저','f','nerve');
        act.t4.done(s,true);
        act.t4.nameGroup(s,'OVERTIME');
        act.t4.done(s,false);
        s.day=7; s.hand=null; s.minute=R.dayStartMinute; s.phase='morning';
        ensureHand(s,R);
        prepareMissions(s,R);
        chooseMission(s,s.studio.mission.slate.ids[0],R);
        s.studio.mission.intro=null;
        s.calendar={comebacks:[],day0Weekday:0};
        s.firstWeek08={personal:[]};
        s.mode='active';
        if (mode==='weekend') s.day=12;
        if (mode==='night') { s.phase='night'; s.minute=1260; }
        const uid='draft:d7:T03';
        ensureFeed(s,R).tasks=[{uid,member:'T03',item:data.drafts.findIndex(d=>d.topic==='word:2'),
          day:7,kind:'draft',status:'open',chosen:null}];
        s.inbox.push({id:'feed:'+uid,day:7,minute:480,channel:'mail',from:'T03',to:'manager',text:'PULSE에서 검수',read:false});
        localStorage.setItem('debut-save',serialize(s));
      },mode);
      await p.reload({timeout:30000});
      await p.addStyleTag({content:'.devdock{display:none!important}'});
      await p.locator('.mtabs:visible, .wf4, .trip-board .wb-cta').first().waitFor();
    }
    async function compare(origin) {
      await check(origin+'-review');
      // 메모를 고르고 구절을 눌러 맞는 짝을 찾는다(DEC-199 카드 검수).
      const cards=p.locator('.rc-card[data-source]'), phrases=p.locator('[data-phrase]');
      for(let c=0;c<await cards.count()&&!await p.locator('.rc-fixed').count();c++)
        for(let i=0;i<await phrases.count()&&!await p.locator('.rc-fixed').count();i++){ await cards.nth(c).click(); await phrases.nth(i).click(); }
      await p.locator('.rc-fixed').waitFor();
      // 아래 버튼 줄이 탭 바에 가리면 안 된다(2026-12-21 HOME에서 가렸던 일).
      const covered=await p.locator('.rc-foot button').evaluateAll(list=>list.filter(b=>{
        const r=b.getBoundingClientRect();
        return !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      }).map(b=>b.textContent));
      if(covered.length)throw new Error(origin+' 검수 버튼이 가림: '+covered.join(', '));
      await check(origin+'-review');
    }
    await start('day');
    // 유료판(기본, DEC-202)은 STORE 탭이 없음
    assert.equal(await p.locator('.mtabs button').filter({hasText:'STORE'}).count(), 0);
    // STORE(코스튬 상점) 위치는 무료판(개발용 ?edition=free)에서 확인
    await p.goto(url.href+'&edition=free', {timeout:60000});
    await start('day');
    await tab('PULSE');
    await check('pulse-feed');
    await tab('STORE');
    await check('store-costume');
    await p.locator('.wr-back').click();
    await p.goto(url.href, {timeout:60000});
    await start('day');
    await tab('POST');
    // DEC-200: 검수 요청은 POST에 없음(PULSE에만)
    assert.equal(await p.locator('[data-case^="rv:"]').count(), 0);
    await check('post-inbox');
    await start('day');
    await tab('PULSE');
    await p.locator('.pu-strip.review').click();
    await compare('pulse');
    await start('night');
    // 누르기 전부터 까닭이 보이고, 다음 날 단추가 그 검수를 엶(DEC-403)
    await p.locator('.nm-item[data-must]').filter({hasText:'검수해야 하루를 마칠 수 있어요'}).first().waitFor();
    await check('home');
    assert.match(await p.locator('.df-go').innerText(),/게시물 검수하기/);
    await p.locator('.df-go').click();
    await compare('home');
    await start('weekend');
    // DEC-465: 네 칸에서 혼자 쉬면 DEC-273의 그 일이 VN 창으로 열림
    await p.locator('.wf4').waitFor();
    await check('weekend-activity');
    await p.locator('.wf4 [data-join="solo"]').click();
    await p.locator('.trip-board .wb-cta, .wk-vn').first().waitFor(); // 혼자 쉬는 날 갈 곳을 고르는 주도 있음
    if (await p.locator('.trip-board .wb-cta').isVisible()) await p.locator('.trip-board .wb-cta').click();
    await p.locator('.wk-vn').waitFor();
    await check('weekend-activity');
    while(await p.locator('.wk-vn .vn-next:visible').count()&&!(await p.locator('.wkr-answer:visible, .wkr-go:visible').count()))await p.locator('.wk-vn .vn-next').click({force:true});
    await p.locator('.wkr-answer:visible, .wkr-go:visible').first().click({force:true});
    await check('weekend-activity');
    // Existing feedback sheet, real preview and branch selection. Never submit a report.
    await p.evaluate(()=>window.dispatchEvent(new Event('debut:feedback-open')));
    const sheet=p.locator('.feedback-sheet');
    await sheet.locator('.sr-pick').first().click();
    const library=p.locator('.sr-sheet');
    assert.equal(await library.locator('.sr-items button').count(),510);
    await library.locator('input').fill('Z2-12');
    await library.locator('.sr-items button').filter({hasText:'제가 먼저 해도 돼요?'}).click();
    await library.locator('.sr-options button').nth(1).click();
    assert.match(await library.locator('.sr-line').last().innerText(),/약도/);
    await library.locator('header button').first().click();
    await library.locator('input').fill('L13');
    await library.locator('.sr-items button').filter({hasText:'스포일러'}).click();
    await library.locator('.sr-options button').nth(1).click();
    await library.locator('.sr-line').last().click();
    await library.locator('.sr-target').click();
    await library.waitFor({state:'hidden'});
    assert.equal(await sheet.locator('select').inputValue(),'writing');
    assert.match(await sheet.locator('.sr-tag').innerText(),/L13.*선택 2.*행/);
    await sheet.locator('textarea').fill('검수 미리보기');
    await sheet.locator('.feedback-close').click();
    await sheet.waitFor({state:'hidden'});
    assert.deepEqual(errors,[]);
    if (dir) writeFileSync(join(dir,'index.json'),JSON.stringify({
      revision:process.env.GITHUB_SHA ?? null,width,height,screens:[...shots.values()]
    },null,2)+'\n');
    await p.close();
  }
} finally {
  await browser?.close();
  await server.close();
}

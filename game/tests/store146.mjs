// Run against the dev server: node tests/store146.mjs http://localhost:5173 (개발용 「빠른 시작」 · edition=free가 필요해 미리보기 빌드로는 못 돌림)
// 게임은 안쪽 화면(iframe)에서 돎(가로 전용 DEC-193, src/mobile-landscape.ts). 대화권은 무료판에만 있음(DEC-189).
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
try {
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(10000);
  await page.setViewportSize({width:844,height:390});
  await page.goto((process.argv[2] || 'http://localhost:5173').replace(/\/$/,'')+'/?dev&edition=free&seed=12345',{timeout:90000});
  const game=await (await page.waitForSelector('iframe[title=DEBUT]')).contentFrame();
  await game.waitForLoadState('load',{timeout:90000});
  const click=selector=>game.locator(selector).click();
  const back=async()=>{ await game.waitForFunction(()=>history.state?.debutLayer===true); await game.evaluate(()=>history.back()); }; // 안쪽 화면의 기록
  await click('.devdock > summary');
  await game.getByRole('button',{name:'빠른 시작(시험 멤버)'}).first().click();
  await click('.devdock > summary');
  // 6탭 명세(UX 인계 02-shell): STORE는 마지막 탭, 윗줄 스토어 입구는 없음
  assert.deepEqual((await game.locator('.mtabs button').allInnerTexts()).map(t=>t.split('\n')[0].trim()),['HOME','LINK','PULSE','POST','TEAM','STORE']);
  assert.equal(await game.locator('[data-home-shop]').count(),0);
  const clock=()=>game.evaluate(()=>{const s=JSON.parse(localStorage.getItem('debut-save')||'{}');const g=s.state??s;return [g.day,g.minute]});
  const timeBefore=await clock();
  await game.locator('.mtabs button',{hasText:'STORE'}).click();
  await game.locator('.pane-store').waitFor();
  const shot=async name=>{
    if(process.env.STORE_SHOTS) await page.screenshot({path:process.env.STORE_SHOTS+'/'+page.viewportSize().width+name+'.png'});
    const overflow=await game.locator('.store146,.store146 nav,.catalog,.store146 button,.product-confirm[open]').evaluateAll(ns=>ns.filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>n.className));
    assert.deepEqual(overflow,[]);
  };
  for(const [width,height] of [[844,390],[568,320],[667,375],[932,430],[1024,768],[1363,800]]){
    await page.setViewportSize({width,height});
    const tabs=game.locator('.store146 nav .sh-sec button');
    await tabs.nth(0).click();
    await shot('packs');
    await tabs.nth(1).click();
    // DEC-234: 의상은 전체 화면 — 옷 칸 셋과 큰 상반신, ‹ 로 상점에 돌아옴
    assert.equal(await game.locator('[data-wr-outfit]').count(),3);
    await game.locator('[data-wr-big]').waitFor();
    await shot('look');
    await click('.wr-back');
    console.log('PASS',width);
  }
  await click('.office-store .sh-back');
  await game.locator('.pane-store').waitFor({state:'hidden'});
  assert.deepEqual(await clock(),timeBefore); // STORE에 다녀와도 게임 시각은 그대로
  // 상품 확인창: 첫 뒤로 가기는 확인창만, 두 번째는 원래 서비스로
  await game.locator('.mtabs button',{hasText:'STORE'}).click();
  await game.locator('.store146 nav .sh-sec button').nth(0).click();
  await game.locator('.pack').first().click();
  await game.locator('.product-confirm[open]').waitFor();
  await back();
  await game.locator('.product-confirm').waitFor({state:'detached'});
  assert.ok(await game.locator('.pane-store').isVisible());
  await back();
  await game.locator('.pane-store').waitFor({state:'hidden'});
  // 전체 메뉴: 직접 이동 · 윗줄 중복 입구 없음
  await click('[data-home-menu]');
  for(const id of ['weekly','pulse']) await game.locator('[data-full-menu] [data-menu='+id+']').waitFor();
  await page.keyboard.press('Escape');
  await game.locator('[data-full-menu]').waitFor({state:'detached'});
  await game.locator('.mtabs button',{hasText:'LINK'}).click();
  await click('.link-tickets');
  await game.locator('.office-store .packs').waitFor();
  const before=await game.evaluate(()=>localStorage.getItem('debut-wallet'));
  await game.locator('.pack').nth(1).click();
  await game.locator('.ticket-detail[open]').waitFor();
  await page.keyboard.press('Escape');
  await game.locator('.ticket-detail').waitFor({state:'detached'});
  assert.equal(await game.evaluate(()=>localStorage.getItem('debut-wallet')),before);
  await click('.office-store .sh-back');
  await game.locator('.link-tickets').waitFor();
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }

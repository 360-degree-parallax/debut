// Run against vite preview with node tests/store146.mjs http://localhost:4173
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
try {
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(6000);
  await page.goto((process.argv[2] || 'http://localhost:4173')+'/?dev&seed=12345');
  const click=selector=>page.locator(selector).click();
  await click('.devdock > summary');
  await page.getByRole('button',{name:'빠른 시작(시험 멤버)'}).first().click();
  await click('.devdock > summary');
  // 6탭 명세(UX 인계 02-shell): STORE는 마지막 탭, 윗줄 스토어 입구는 없음
  assert.deepEqual((await page.locator('.mtabs button').allInnerTexts()).map(t=>t.split('\n')[0].trim()),['HOME','LINK','PULSE','POST','TEAM','STORE']);
  assert.equal(await page.locator('[data-home-shop]').count(),0);
  const clock=()=>page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('debut-save')||'{}');const g=s.state??s;return [g.day,g.minute]});
  const timeBefore=await clock();
  // 오늘 받을 보상: 첫 접속 자동 창 없이 STORE 점과 HOME 안내로만(둘은 같이 보이거나 같이 없음)
  assert.equal(await page.locator('.modal .sh-cal').count(),0);
  const storeDot=page.locator('.mtabs button',{hasText:'STORE'}).locator('.bd');
  assert.equal(await storeDot.count()>0,await page.locator('[data-home-reward]').count()>0);
  const hadReward=await storeDot.count()>0;
  await page.locator('.mtabs button',{hasText:'STORE'}).click();
  await page.locator('.pane-store').waitFor();
  const shot=async name=>{
    if(process.env.STORE_SHOTS) await page.screenshot({path:process.env.STORE_SHOTS+'/'+page.viewportSize().width+name+'.png'});
    const overflow=await page.locator('.store146,.store146 nav,.catalog,.look-card,.look-info,.store146 button,.product-confirm[open]').evaluateAll(ns=>ns.filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>n.className));
    assert.deepEqual(overflow,[]);
  };
  for(const [width,height] of [[844,390],[320,568],[375,667],[390,844],[430,932],[667,375],[768,1024],[1363,800]]){
    await page.setViewportSize({width,height});
    const tabs=page.locator('.store146 nav .sh-sec button');
    await tabs.nth(0).click();
    await shot('pass');
    await click('.sh-buy.gold');
    await page.locator('.product-confirm[open] .sh-pend').waitFor();
    await shot('confirm');
    await page.keyboard.press('Escape');
    await page.locator('.product-confirm').waitFor({state:'detached'});
    await tabs.nth(1).click();
    await shot('packs');
    await tabs.nth(2).click();
    for(let i=0;i<4;i++){
      await page.locator('.look-room > .look-tabs button').nth(i).click();
      await page.locator('.look-info button').nth(i%3).click();
      await page.locator('.look-motion img').evaluate(img=>img.decode());
      await page.locator('.look-zoom .look-art').evaluate(el=>{const img=new Image();img.src=getComputedStyle(el).backgroundImage.split('"')[1];return img.decode()});
      await shot('look'+i);
      await click('.look-zoom');
      await page.locator('.look-large[open]').waitFor();
      await page.keyboard.press('Escape');
      await page.locator('.look-large[open]').waitFor({state:'detached'});
      assert.equal(await page.locator('.look-info button[aria-pressed=true]').innerText(),['기본','연습','포즈'][i%3]);
    }
    console.log('PASS',width);
  }
  // 출석 달력에 다녀와도 보던 멤버 · 동작이 그대로(상세와 복귀)
  await page.locator('.look-room > .look-tabs button').nth(2).click();
  await page.locator('.look-info button').nth(1).click();
  await click('.store146 .scene');
  await page.locator('.sh-att').waitFor();
  await click('.office-store .sh-back');
  await page.locator('.look-room').waitFor();
  assert.equal(await page.locator('.look-room > .look-tabs button[aria-pressed=true]').innerText(),await page.locator('.look-room > .look-tabs button').nth(2).innerText());
  assert.equal(await page.locator('.look-info button[aria-pressed=true]').innerText(),'연습');
  await click('.office-store .sh-back');
  await page.locator('.pane-store').waitFor({state:'hidden'});
  assert.deepEqual(await clock(),timeBefore); // STORE에 다녀와도 게임 시각은 그대로
  // 수령 직후 잔액 동기화 · 한 번만 지급 · 점과 안내 사라짐
  console.log('보상 안내 흐름',hadReward?'검사함':'오늘 보상 없음(생략)');
  if(hadReward){
    await click('[data-home-reward]');
    await page.locator('.sh-att').waitFor();
    const wallet=()=>page.evaluate(()=>{const w=JSON.parse(localStorage.getItem('debut-wallet'))||{chat:0,chatFree:0};return w.chat+w.chatFree});
    const was=await wallet();
    await click('.sh-go');
    const ad=page.locator('.sh-ad .sh-ad-btn.primary');
    if(await ad.count()){ await ad.click(); await ad.click(); }
    await page.locator('.sh-got').waitFor();
    await click(".op-ok"); await page.locator(".op-ok").waitFor({state:"detached"});
    const now=await wallet();
    await click('.op-replay'); await page.locator('.op-ok').waitFor();
    await page.keyboard.press('Escape'); await page.locator('.op-ok').waitFor({state:'detached'});
    assert.equal(await wallet(),now);
    assert.ok(now>was);
    assert.equal(Number((await page.locator('.atthead .wallet strong').innerText()).replace(/,/g,'')),now); // 화면 잔액 = 저장 잔액
    assert.equal(await page.locator('.sh-go').isDisabled(),true);
    await click('.office-store .sh-back');
    await page.locator('.pane-store').waitFor({state:'hidden'});
    assert.equal(await storeDot.count(),0);
    assert.equal(await page.locator('[data-home-reward]').count(),0);
    assert.equal(await wallet(),now); // 다시 열어도 추가 지급 없음
  }
  // 패스 설명은 공통 확인창: 첫 뒤로 가기는 확인창만, 두 번째는 원래 서비스로
  await page.locator('.mtabs button',{hasText:'STORE'}).click();
  await page.locator('.store146 nav .sh-sec button').nth(0).click();
  await click('.sh-buy.gold');
  await page.locator('.product-confirm[open]').waitFor();
  await page.goBack();
  await page.locator('.product-confirm').waitFor({state:'detached'});
  assert.ok(await page.locator('.pane-store').isVisible());
  await page.goBack();
  await page.locator('.pane-store').waitFor({state:'hidden'});
  // 전체 메뉴: 직접 이동 · 윗줄 중복 입구 없음
  await click('[data-home-menu]');
  for(const id of ['weekly','note','buzz','scoop','attend']) await page.locator('[data-full-menu] [data-menu='+id+']').waitFor();
  await click('[data-full-menu] [data-menu=attend]');
  await page.locator('.sh-att').waitFor();
  await click('.office-store .sh-back');
  await page.locator('.pane-store').waitFor({state:'hidden'});
  await page.locator('.mtabs button',{hasText:'LINK'}).click();
  await click('.link-tickets');
  await page.locator('.office-store .packs').waitFor();
  const before=await page.evaluate(()=>localStorage.getItem('debut-wallet'));
  await page.locator('.pack').nth(1).click();
  await page.locator('.ticket-detail[open]').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('.ticket-detail').waitFor({state:'detached'});
  assert.equal(await page.evaluate(()=>localStorage.getItem('debut-wallet')),before);
  await click('.office-store .sh-back');
  await page.locator('.link-tickets').waitFor();
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }

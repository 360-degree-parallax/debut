// Run against the dev server: node tests/store146.mjs http://localhost:5173 (개발용 「빠른 시작」 · edition=free가 필요해 미리보기 빌드로는 못 돌림)
// 게임은 안쪽 화면(iframe)에서 돎(가로 전용 DEC-193, src/mobile-landscape.ts). 패스 · 대화권 · 출석은 무료판에만 있음(DEC-189).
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
  // 오늘 받을 보상: 첫 접속 자동 창 없이 STORE 점과 HOME 안내로만(둘은 같이 보이거나 같이 없음)
  assert.equal(await game.locator('.modal .sh-cal').count(),0);
  const storeDot=game.locator('.mtabs button',{hasText:'STORE'}).locator('.bd');
  assert.equal(await storeDot.count()>0,await game.locator('[data-home-reward]').count()>0);
  const hadReward=await storeDot.count()>0;
  await game.locator('.mtabs button',{hasText:'STORE'}).click();
  await game.locator('.pane-store').waitFor();
  const shot=async name=>{
    if(process.env.STORE_SHOTS) await page.screenshot({path:process.env.STORE_SHOTS+'/'+page.viewportSize().width+name+'.png'});
    const overflow=await game.locator('.store146,.store146 nav,.catalog,.look-card,.look-info,.store146 button,.product-confirm[open]').evaluateAll(ns=>ns.filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>n.className));
    assert.deepEqual(overflow,[]);
  };
  for(const [width,height] of [[844,390],[568,320],[667,375],[932,430],[1024,768],[1363,800]]){
    await page.setViewportSize({width,height});
    const tabs=game.locator('.store146 nav .sh-sec button');
    await tabs.nth(0).click();
    await shot('pass');
    await click('.sh-buy.gold');
    await game.locator('.product-confirm[open] .sh-pend').waitFor();
    await shot('confirm');
    await page.keyboard.press('Escape');
    await game.locator('.product-confirm').waitFor({state:'detached'});
    await tabs.nth(1).click();
    await shot('packs');
    await tabs.nth(2).click();
    for(let i=0;i<4;i++){
      await game.locator('.look-room > .look-tabs button').nth(i).click();
      await game.locator('.look-info button').nth(i%3).click();
      await game.locator('.look-motion img').evaluate(img=>img.decode());
      await game.locator('.look-zoom .look-art').evaluate(el=>{const img=new Image();img.src=getComputedStyle(el).backgroundImage.split('"')[1];return img.decode()});
      await shot('look'+i);
      await click('.look-zoom');
      await game.locator('.look-large[open]').waitFor();
      await page.keyboard.press('Escape');
      await game.locator('.look-large[open]').waitFor({state:'detached'});
      assert.equal(await game.locator('.look-info button[aria-pressed=true]').innerText(),['기본','연습','포즈'][i%3]);
    }
    console.log('PASS',width);
  }
  // 출석 달력에 다녀와도 보던 멤버 · 동작이 그대로(상세와 복귀)
  await game.locator('.look-room > .look-tabs button').nth(2).click();
  await game.locator('.look-info button').nth(1).click();
  await click('.store146 .scene');
  await game.locator('.sh-att').waitFor();
  await click('.office-store .sh-back');
  await game.locator('.look-room').waitFor();
  assert.equal(await game.locator('.look-room > .look-tabs button[aria-pressed=true]').innerText(),await game.locator('.look-room > .look-tabs button').nth(2).innerText());
  assert.equal(await game.locator('.look-info button[aria-pressed=true]').innerText(),'연습');
  await click('.office-store .sh-back');
  await game.locator('.pane-store').waitFor({state:'hidden'});
  assert.deepEqual(await clock(),timeBefore); // STORE에 다녀와도 게임 시각은 그대로
  // 수령 직후 잔액 동기화 · 한 번만 지급 · 점과 안내 사라짐
  console.log('보상 안내 흐름',hadReward?'검사함':'오늘 보상 없음(생략)');
  if(hadReward){
    await click('[data-home-reward]');
    await game.locator('.sh-att').waitFor();
    // 출석 보상은 활력(DEC-187 · rules.json wallet.stampVigor). 도장은 debut-wallet, 활력은 debut-vigor에 따로 저장
    const vigor=()=>game.evaluate(()=>JSON.parse(localStorage.getItem('debut-vigor')||'{"value":0}').value);
    const chats=()=>game.evaluate(()=>{const w=JSON.parse(localStorage.getItem('debut-wallet'))||{chat:0,chatFree:0};return w.chat+w.chatFree});
    const chatWas=await chats();
    await click('.sh-go');
    const ad=game.locator('.sh-ad .sh-ad-btn.primary');
    if(await ad.count()){ await ad.click(); await ad.click(); }
    await game.locator('.op-receipt[open]').waitFor();
    const reward=Number((await game.locator('.op-receipt h2 b').innerText()).replace('+',''));
    const [was,now]=(await game.locator('.op-receipt p b').innerText()).split('→').map(Number);
    assert.ok(reward>0);
    assert.equal(now,was+reward); // 받은 만큼만 늘어남
    assert.equal(await vigor(),now);
    assert.equal(await chats(),chatWas); // 대화권은 그대로
    await click('.op-ok'); await game.locator('.op-ok').waitFor({state:'detached'});
    await game.locator('.sh-got').waitFor();
    assert.equal(await game.locator('.op-replay,.atthead .wallet,.sh-go').count(),0);
    assert.equal(await vigor(),now);
    assert.equal(await game.locator('.sh-day.on').count(),1); // 도장 한 칸
    await click('.office-store .sh-back');
    await game.locator('.pane-store').waitFor({state:'hidden'});
    assert.equal(await storeDot.count(),0);
    assert.equal(await game.locator('[data-home-reward]').count(),0);
    assert.equal(Number((await game.locator('.sb-vg:visible b').first().innerText()).split('/')[0]),now); // 화면 활력 = 저장 활력
    assert.equal(await vigor(),now); // 다시 열어도 추가 지급 없음
  }
  // 패스 설명은 공통 확인창: 첫 뒤로 가기는 확인창만, 두 번째는 원래 서비스로
  await game.locator('.mtabs button',{hasText:'STORE'}).click();
  await game.locator('.store146 nav .sh-sec button').nth(0).click();
  await click('.sh-buy.gold');
  await game.locator('.product-confirm[open]').waitFor();
  await back();
  await game.locator('.product-confirm').waitFor({state:'detached'});
  assert.ok(await game.locator('.pane-store').isVisible());
  await back();
  await game.locator('.pane-store').waitFor({state:'hidden'});
  // 전체 메뉴: 직접 이동 · 윗줄 중복 입구 없음
  await click('[data-home-menu]');
  for(const id of ['weekly','buzz','scoop','attend']) await game.locator('[data-full-menu] [data-menu='+id+']').waitFor();
  await click('[data-full-menu] [data-menu=attend]');
  await game.locator('.sh-att').waitFor();
  await click('.office-store .sh-back');
  await game.locator('.pane-store').waitFor({state:'hidden'});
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

// Run against the dev server: node tests/store146.mjs http://localhost:5173 (개발용 「빠른 시작」 · edition=free가 필요해 미리보기 빌드로는 못 돌림)
// 게임은 안쪽 화면(iframe)에서 돎(가로 전용 DEC-193, src/mobile-landscape.ts). STORE(코스튬 상점)는 무료판에만 있음(DEC-189).
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),execSync('npm root -g').toString().trim()+'/..']}));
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
  if(await game.locator('.devdock[open]').count()) await click('.devdock > summary');
  // 6탭 명세(UX 인계 02-shell): STORE는 마지막 탭, 윗줄 스토어 입구는 없음
  assert.deepEqual((await game.locator('.mtabs button').allInnerTexts()).map(t=>t.split('\n')[0].trim()),['HOME','LINK','PULSE','POST','TEAM','STORE']);
  assert.equal(await game.locator('[data-home-shop]').count(),0);
  const clock=()=>game.evaluate(()=>{const s=JSON.parse(localStorage.getItem('debut-save')||'{}');const g=s.state??s;return [g.day,g.minute]});
  const timeBefore=await clock();
  const shot=async name=>{
    if(process.env.STORE_SHOTS) await page.screenshot({path:process.env.STORE_SHOTS+'/'+page.viewportSize().width+name+'.png'});
  };
  for(const [width,height] of [[844,390],[568,320],[667,375],[932,430],[1024,768],[1363,800]]){
    await page.setViewportSize({width,height});
    if(!await game.locator('.wr-back').count()) await game.locator('.mtabs button',{hasText:'STORE'}).click();
    // DEC-234: 의상은 전체 화면 — 옷 칸 셋과 큰 상반신, ‹ 로 원래 서비스에 돌아옴
    await game.locator('[data-wr-big]').waitFor();
    assert.equal(await game.locator('[data-wr-outfit]').count(),3);
    await shot('look');
    await click('.wr-back');
    await game.locator('.pane-store').waitFor({state:'detached'});
    console.log('PASS',width);
  }
  assert.deepEqual(await clock(),timeBefore); // STORE에 다녀와도 게임 시각은 그대로
  // 뒤로 가기 한 번이면 원래 서비스로
  await game.locator('.mtabs button',{hasText:'STORE'}).click();
  await game.locator('.wr-back').waitFor();
  await back();
  await game.locator('.pane-store').waitFor({state:'detached'});
  // 전체 메뉴: 직접 이동 · 윗줄 중복 입구 없음
  await game.locator('[data-home-menu]:visible').first().click();
  for(const id of ['weekly','save','record']) await game.locator('[data-full-menu] [data-menu='+id+']').waitFor();
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }

// Run against the preview build. CHROMIUM_PATH allows a system browser.
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
function playwright(){
  try {return require('playwright')}
  catch {return require(execFileSync('npm',['root','-g'],{encoding:'utf8'}).trim()+'/playwright')}
}
const {chromium}=playwright();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const url=process.argv[2]||'http://localhost:4173/';
async function verify(width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<1024});
  page.setDefaultTimeout(10000);
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  // 터치 기기는 게임이 안쪽 화면(iframe)에서 돎(가로 전용 DEC-193, src/mobile-landscape.ts). 화면 조작은 안쪽에서.
  let game;
  const el=s=>game.locator(s).first();
  const tap=async s=>el(s).tap();
  const visible=s=>el(s).waitFor();
  const gone=s=>el(s).waitFor({state:'hidden'});
  const back=async()=>{
    await game.waitForFunction(()=>history.state?.debutLayer===true);
    await game.evaluate(()=>history.back()); // 안쪽 화면의 기록(page.goBack은 load를 기다려 멈춤)
  };
  const tab=name=>game.locator('.mtabs button',{hasText:name}).tap();
  // 대화권 · 출석 · 활력은 무료판에만 있어(DEC-189 유료판에는 없음) 개발 전용 &edition=free 로 봄.
  const shelf='.sh-shop nav .sh-sec button';
  const noRing=async s=>assert(await el(s).evaluate(e=>getComputedStyle(e).outlineStyle==='none'), '스토어 터치 잔상 '+s);
  const store=()=>game.locator('.mtabs button',{hasText:'STORE'}).tap();
  try {
    await page.goto(url+'?dev&seed=12345&edition=free');
    game=await (await page.waitForSelector('iframe[title=DEBUT]')).contentFrame();
    await game.waitForLoadState();
    await tap('.devdock > summary');
    await game.getByRole('button',{name:'빠른 시작(시험 멤버)'}).first().click();
    await tap('.devdock > summary');
    await tab('HOME');
    await store();
    await visible(shelf);
    await noRing(shelf);
    await game.waitForFunction(()=>document.activeElement?.matches('[data-store-title]'));
    await page.keyboard.press('Tab');
    assert(await el(shelf).evaluate(e=>e===document.activeElement && getComputedStyle(e).outlineStyle!=='none'), '키보드 초점 고리');
    await game.locator(shelf,{hasText:'LINK 대화권'}).tap();
    await noRing(shelf+'[aria-pressed=true]');
    await tap(shelf);
    await tap('.sh-buy.gold');
    await visible('.sh-shop .ds-info[open]');
    assert.equal(await game.locator('.sh-shop .ds-info').count(),1);
    await page.keyboard.press('Escape');
    await gone('.sh-shop .ds-info');
    await game.locator(shelf,{hasText:'코스튬 상점'}).tap();
    await visible('.look-room');
    assert.equal(await game.locator('.sh-shop .ds-info').count(),0);
    assert(await el('.sh-shop .sh-back').evaluate(e=>e.getBoundingClientRect().top>=0));
    await tap('.sh-shop .scene');
    await tap('.attgo');
    await visible('.sh-ad');
    await page.keyboard.press('Escape');
    await gone('.sh-ad');
    await visible('.sh-att');
    await tap('.attgo');
    await visible('.sh-ad');
    await back();
    await gone('.sh-ad');
    await visible('.sh-att');
    await back();
    await visible('.look-room');
    await back();
    await gone('.office-store');
    await visible('.tab-today');
    await tap('[data-home-res]');
    await tap('[data-view=resources] .sb-vg');
    await visible('.vg-card');
    await back();
    await gone('.vg-card');
    await visible('[data-view=resources]');
    await tap('[data-view=resources] .sb-ct');
    await visible(shelf);
    assert.equal(await game.locator('.office-store:visible').count(),1); // STORE는 창이 아니라 화면 하나
    assert.equal(await game.locator('dialog[open]').count(),0);
    await tap('.sh-back');
    await gone('.office-store');
    await tab('LINK');
    await tap('[data-lk-tab=friends]');
    await tap('.lk-friend');
    await tap('[data-lk-act=talk]');
    await visible('.chat-back');
    await tap('.chat-title-btn');
    await visible('.lkc-x');
    await back();
    await gone('.lkc-x');
    await visible('.chat-back');
    await back();
    await visible('.lk-tabs');
    await tab('PULSE');
    await tap('[data-pulse-saved]');
    await visible('.pu-layer');
    await store();
    await visible(shelf);
    await page.keyboard.press('Escape');
    await gone('.office-store');
    await visible('.pu-layer');
    await back();
    await gone('.pu-layer');
    await tab('POST');
    // 가로 화면의 POST(DEC-193): 검색 칸은 늘 보이고, 뒤로 가기 층은 「본문 확대」.
    await el('.po-search input').fill('없는메일검색');
    await visible('.po-empty');
    await el('.po-search input').fill('');
    await tap('.po-row');
    await visible('.mail-body');
    await tap('.read-toggle');
    await visible('.reading-full');
    await back();
    await gone('.reading-full');
    await visible('.po-list');
    await tab('TEAM');
    await tap('.tm-gear');
    await visible('.st-settings');
    await game.locator('.st-tabs button',{hasText:'저장과 구매'}).tap(); // 나이 확인 · 데이터 · 처음부터 다시
    await tap('.me-entry');
    await visible('.sh-age-go');
    await back();
    await visible('.st-settings');
    await back();
    await visible('.tm .nb-tabs');
    await game.locator('.tm .nb-tabs button',{hasText:'멤버'}).tap(); // HOME의 자원 칸으로 들어왔던 TEAM을 멤버 첫 화면으로
    await tap('.t1-card');
    await visible('.t1-big');
    await tap('.t1-name');
    await visible('.nb-detail');
    await back();
    await visible('.t1-big');
    await back();
    await visible('.t1-cards');
    await visible('.tab-me');
    await back(); // TEAM 첫 화면에서 뒤로 가면 HOME, 그 뒤에는 남은 층이 없음
    await visible('.tab-today');
    await game.waitForFunction(()=>!history.state?.debutLayer);
    assert.deepEqual(errors,[]);
    console.log(width,'OK');
  } finally {await page.close()}
}
try {
  for (const [w,h] of [[844,390],[568,320],[1363,800],[667,375],[932,430],[1024,768]]) await verify(w,h);
} finally {await browser.close()}

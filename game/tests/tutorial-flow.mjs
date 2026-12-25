// CHROMIUM_PATH=... node tests/tutorial-flow.mjs http://127.0.0.1:4173/
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage({ viewport: {width:844,height:390}, isMobile:true, hasTouch:true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(7000);
  await page.goto(process.argv[2] ?? 'http://127.0.0.1:4173/',{waitUntil:'domcontentloaded',timeout:60000});
  const game=page.frameLocator("iframe");
  const tap = selector => game.locator(selector).first().tap();
  const line = () => game.locator('.sl-text').innerText();
  const scene = id => game.locator('[data-scene="' + id + '"] .sl-text').waitFor();
  const resume = async id => {
    await scene(id);
    const before = await line();
    await page.reload({waitUntil:'domcontentloaded',timeout:60000});
    await scene(id);
    assert.equal(await line(), before, id);
    console.log('이어 읽기', id, before.slice(0,16));
  };
  await game.locator('.start-photo').waitFor({timeout:60000});
  assert.equal(await game.locator('#hire-name').count(),0);
  assert.equal(await game.locator('.pro-gender').count(),0);
  await tap('.start-go');
  await scene('d1.pro-a');
  const first = await line();
  for(let i=0;i<3;i++) await tap('.sl-text');
  assert.notEqual(await line(), first);
  await resume('d1.pro-a');
  await tap('.vn-prev');
  await resume('d1.pro-a');
  await tap('.vn-log');
  await game.locator('.sl-quote').first().waitFor();
  assert.equal(await game.locator('.sl-quote').count(),4);
  await tap('.sl-quote');
  assert.equal(await line(),first);
  await resume('d1.pro-a');
  await tap('.sl-controls [aria-pressed]');
  await game.locator('.sl-controls [aria-pressed=true]').waitFor();
  await game.locator('body').evaluate(node=>node.ownerDocument.defaultView.dispatchEvent(new Event('pagehide')));
  await game.locator('.sl-controls [aria-pressed=false]').waitFor();
  await tap('.vn-skip');
  await tap('.vn-end');
  await resume('d1.pro-b');
  await tap('.vn-skip');
  await resume('d1.pro-b');
  await tap('.fw-acts .choice');
  await game.locator('.fw-acts .choice').first().waitFor({state:'hidden'});
  await game.locator('.vn-prev:enabled').waitFor();
  await resume('d1.pro-b');
  assert.equal(await game.locator('.fw-acts .choice').count(),0);
  const end = async () => {
    if(await game.locator('.vn-skip:enabled').count()) await tap('.vn-skip');
    await tap('.fw-go:visible, .vn-end:visible');
  };
  await end();
  await scene('d1.door');
  await tap('.vn-skip');
  await tap('.vn-end');
  await resume('d1.call');
  await tap('.vn-skip');
  await game.locator('.t4-name input').fill('시연');
  await tap('.t4-name button');
  await resume('d1.call-b');
  await end();
  await scene('d1.meet');
  await tap('.vn-skip');
  await tap('.t4-intro .choice');
  await resume('d1.name');
  await tap('.vn-skip');
  await game.locator('.t4-name input').fill('온새미');
  await tap('.t4-name button');
  await resume('d1.named');
  assert.ok((await line()).includes('온새미'));
  await end();
  await resume('d1.first-practice');
  await tap('.vn-skip');
  await tap('.fw-acts .choice');
  // DEC-194: 고른 답은 응원봉 불이 켜진 뒤 적용됨 — 선택지가 사라진 다음에 넘김
  await game.locator('.fw-acts .choice').first().waitFor({state:'hidden'});
  await game.locator('.vn-prev:enabled').waitFor();
  await end();
  await scene('d1.night');
  await end();
  await game.locator('[data-scene="d1.night"]').waitFor({state:'hidden'});
  // DEC-237: 첫 주 월요일은 해 화면 없이 바로 주간 일정. 첫 주 배우기 창(DEC-214)이 떠 있으면 안내 단추로 닫는다.
  await game.locator('.wb-overview').waitFor();
  if(await game.locator('dialog.fw1[open] .fw1-go').count())await tap('dialog.fw1[open] .fw1-go');
  const overview=game.locator('.wb-overview');
  const confirmWeek=overview.locator('.wb-cta');
  await confirmWeek.waitFor();
  // DEC-196: 빈칸이 있으면 주 버튼은 시작이 아니라 「○요일 고르기」
  assert.equal(await confirmWeek.getAttribute('data-state'),'pick');
  assert.match(await confirmWeek.innerText(),/고르기/);
  assert.equal(await game.locator('.wb-overview [data-state=start]').count(),0);
  await tap('.wkd-menu summary');
  await game.getByRole('button',{name:'예상 성적표'}).tap();
  assert.equal(await game.getByRole('button',{name:/이대로 확정/}).count(),0);
  await game.getByRole('button',{name:'편성으로',exact:true}).tap();
  await confirmWeek.waitFor();
  assert.equal(await confirmWeek.getAttribute('data-state'),'pick');
  await tap('.wkd-menu summary');
  await tap('.wb-fill');
  // DEC-210: 「추천으로 채우기」는 월~금 다섯 날을 모두 채워 시작 버튼이 됨
  await game.locator('.wb-overview .wb-cta[data-state=start]').waitFor();
  // 다른 탭에 다녀와도 짠 주가 그대로
  await game.locator('.mtabs button',{hasText:'TEAM'}).tap();
  await game.locator('.mtabs button',{hasText:'HOME'}).tap();
  await game.locator('.wb-overview .wb-cta[data-state=start]').waitFor();
  // DEC-210: 평일은 요일 카드 다섯 장
  assert.deepEqual(await game.locator('.week-art .wkd-day').allTextContents(),['월','화','수','목','금']);
  assert.equal(await game.locator('.week-art[data-day]').count(),5);
  const titles=()=>game.locator('.week-art').evaluateAll(cards=>cards.map(c=>c.querySelector('strong:not(.wkd-pickme)')?.textContent??''));
  for(const block of [1,3]){
    const before=await titles();
    await tap('.week-art[data-block="'+block+'"]');
    await tap('.wb-pick .wb-cta:enabled');
    await confirmWeek.waitFor();
    const after=await titles();
    assert.equal(after.length,5);
    assert.deepEqual(after.filter((_,i)=>i!==block),before.filter((_,i)=>i!==block));
  }
  // 첫 블록에 남은 빈칸까지 채우면 시작 버튼이 됨
  if(await confirmWeek.getAttribute('data-state')==='pick'){
    await confirmWeek.tap();
    await tap('.wb-pick .wb-cta:enabled');
  }
  assert.equal(await confirmWeek.getAttribute('data-state'),'start');
  assert.ok(await confirmWeek.isEnabled());
  // DEC-318: 한 칸(금요일 오후)만 비워도 확정이 막히고, 그 칸만 다시 넣으면 열림
  const friday=async()=>{await tap('.week-art[data-block="4"]');await game.locator('.wkd-span button').filter({hasText:/^오후/}).tap()};
  await friday();
  await tap('.wkd-clear');
  if(await game.locator('.wb-pick').count())await tap('.wb-pick .wb-back');
  await game.locator('.wb-overview .wb-cta[data-state=pick]').waitFor();
  await friday();
  await tap('.wb-pick .wb-cta:enabled');
  await game.locator('.wb-overview .wb-cta[data-state=start]:enabled').waitFor();
  await confirmWeek.tap();
  // DEC-237: 확정하면 태건에게 불이 켜지고 해 화면으로. 확정한 주는 다음 월요일까지 잠겨 요일 카드도 ☰도 없다.
  const homeStart=game.locator('[data-sun-go]');
  await homeStart.waitFor();
  await game.locator('dialog.fw1').waitFor({state:'hidden'});
  assert.equal((await homeStart.innerText()).trim(),'오늘 일정 시작');
  await game.locator('[data-home-weekly]').first().tap();
  await confirmWeek.waitFor();
  assert.match(await confirmWeek.innerText(),/오늘 일정 시작/);
  assert.equal(await game.locator('.week-art[data-day]').count(),5);
  assert.equal(await game.locator('button.week-art[data-day]:enabled').count(),0);
  assert.equal(await game.getByRole('button',{name:'편성 수정',exact:true}).count(),0);
  const morning=await game.locator('body').evaluate(body=>{
    const saved=JSON.parse(body.ownerDocument.defaultView.localStorage.getItem('debut-save')||'{}');
    const x=saved.state??saved;
    return [x.day,x.phase,!!x.studio?.plan,x.studio?.started===0];
  });
  assert.deepEqual(morning,[0,'morning',true,false]);
  await confirmWeek.tap();
  const go=game.locator('.pf-start:visible');
  if(await go.count())await go.tap();
  await game.locator('body').evaluate(async body=>{
    const deadline=Date.now()+6000;
    while(Date.now()<deadline){
      const saved=JSON.parse(body.ownerDocument.defaultView.localStorage.getItem('debut-save')||'{}');
      const state=saved.state??saved;
      if(state.studio?.plan&&(state.day>0||state.studio.started===0))return;
      await new Promise(resolve=>setTimeout(resolve,100));
    }
    throw Error('첫 주 편성 확정 뒤 첫날 일정이 시작되지 않았어요.');
  });
  assert.deepEqual(errors,[]);
  console.log('두 이름 등록, 초안 복귀, 첫 주 편성 확정과 첫날 일정 시작 완료');
} finally { await browser.close(); }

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
  const end2=async id=>{await scene(id);await end();await game.locator('[data-scene="'+id+'"]').waitFor({state:'hidden'})};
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
  // DEC-393: 첫 만남 뒤 바로 첫 주 목표 카드. 안내는 목표 → 요일 → 바꾸기 → 확정 차례로 하나씩
  await game.locator('.gw[data-page=cards]').waitFor();
  const guide=id=>game.locator('.coach[data-guide="'+id+'"]').waitFor();
  await guide('goal');
  const tiles=await game.locator('.gw-tile').count();
  assert.ok(tiles===3||tiles===4,'목표 카드 '+tiles);
  // 다른 목표를 함께 켰다가 끔
  const goal=()=>game.locator('.gw-text').getAttribute('data-on');
  const firstGoal=await goal();
  assert.equal(firstGoal,'group-video');
  await tap('.gw-tile[data-goal=song]');
  assert.equal(await goal(),'group-video,song');
  await tap('.gw-tile[data-goal=song]');
  assert.equal(await goal(),firstGoal);
  await guide('day');
  const acts=()=>game.locator('.gw-days > li').evaluateAll(l=>l.map(x=>x.dataset.act));
  assert.deepEqual(await game.locator('.gw-cell b').allTextContents(),['월','화','수','목','금']);
  const planned=await acts();
  assert.equal(planned.length,5);
  await tap('[data-day="1"] button.gw-cell');
  await guide('swap');
  await tap('[data-day-act][aria-pressed=false]');
  const changed=await acts();
  assert.notEqual(changed[1],planned[1]);
  assert.deepEqual(changed.filter((_,i)=>i!==1),planned.filter((_,i)=>i!==1));
  await tap('[data-day-done]');
  await guide('go');
  // 다른 탭에 다녀와도 짠 주가 그대로
  await game.locator('.mtabs button',{hasText:'TEAM'}).tap();
  await game.locator('.mtabs button',{hasText:'HOME'}).tap();
  await game.locator('.gw[data-page=cards]').waitFor();
  assert.deepEqual(await acts(),changed);
  // 다음 화면: 집중해서 키울 멤버 네 명
  await tap('[data-pick-go]');
  await game.locator('.gw[data-page=lead]').waitFor();
  assert.equal(await game.locator('[data-lead]').count(),4);
  await tap('[data-lead="T20"]');
  assert.equal(await game.locator('[data-lead="T20"]').getAttribute('aria-pressed'),'true');
  await tap('[data-start]');
  // DEC-319: 확정하면 불이 켜지는 장면 뒤에 오늘 아침이 바로 열린다. 첫 주 월요일은 연습(DEC-394).
  await game.locator('[data-morning="cards"] [data-card]').first().waitFor();
  await game.locator('dialog.fw1').waitFor({state:'hidden'});
  assert.equal(await game.locator('[data-card]').count(),6);
  assert.equal(await game.locator('[data-card][aria-checked=true]').count(),2);
  const morning=await game.locator('body').evaluate(body=>{
    const saved=JSON.parse(body.ownerDocument.defaultView.localStorage.getItem('debut-save')||'{}');
    const x=saved.state??saved;
    return [x.day,x.phase,!!x.studio?.plan,x.studio?.started===0];
  });
  assert.deepEqual(morning,[0,'morning',true,false]);
  await game.locator('[data-morning-start]').tap();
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
  // DEC-393: 오전 연습을 먼저 하고 오후에 팀 이름을 짓는다. 이름 화면에서 새로 고쳐도 그 자리로 돌아온다
  await end2('w1.first');
  await tap('.plive button:has-text("건너뛰기")');
  await scene('d1.first-practice');
  await end(); // 답 고르기
  await game.locator('.vn-skip:enabled').waitFor();
  await end();
  await scene('d1.name');
  assert.match(await line(),/점심을 먹고 돌아왔더니/);
  await tap('.sl-text');
  assert.match(await line(),/밥은 먹었지/);
  await page.reload({waitUntil:'domcontentloaded',timeout:60000});
  await scene('d1.name');
  await tap('.vn-skip');
  await game.locator('.t4-name input').fill('온새미');
  await tap('.t4-name button');
  await scene('d1.named');
  assert.ok((await line()).includes('온새미'));
  await end2('d1.named');
  // DEC-394: 새로 고쳐도 오후 연습 라이브를 보고 나서 저녁 이야기로 넘어간다
  await game.locator('.plive button:has-text("건너뛰기")').first().waitFor();
  assert.equal(await game.locator('[data-scene="d1.night"]').count(),0);
  await tap('.plive button:has-text("건너뛰기")');
  await scene('d1.night');
  assert.deepEqual(errors,[]);
  console.log('내 이름, 첫 주 목표와 일정 확정, 오전 연습 뒤 팀 이름까지 완료');
} finally { await browser.close(); }

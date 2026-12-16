// Run against build-play with node tests/day1-mobile.mjs http://localhost:5311/play/
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {chromium} = createRequire(import.meta.url)('playwright');
const {scenes} = JSON.parse(readFileSync(new URL('../data/tutorial-scenes.json', import.meta.url)));
const lines = [];
function collect(item) {
  if (!item || typeof item !== 'object') return;
  if (item.text) lines.push(item.text.replaceAll('{이름}', '가나다라마바사아자차카타').replaceAll('{그룹}', '일신기획'));
  Object.values(item).forEach(collect);
}
scenes.filter(s => s.id.startsWith('d1.') && !['d1.dm','d1.group'].includes(s.id)).forEach(collect);
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN});
try {
  const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await page.goto(process.argv[2]);
  await page.fill('#hire-name','시연');
  await page.getByText('여성',{exact:true}).click();
  await page.click('.start-go');
  await page.waitForSelector('.sl-reading');
  await page.evaluate(() => document.fonts.ready);
  for (const [width,height] of [[320,568],[375,667],[390,740],[390,844],[430,932]]) {
    await page.setViewportSize({width,height});
    const failures = await page.evaluate(texts => {
      const read = document.querySelector('.sl-reading');
      const body = read.querySelector('.sl-text');
      const saved = body.textContent;
      const failed = texts.filter(text => {
        body.textContent = text;
        const box = read.getBoundingClientRect();
        return read.scrollHeight > read.clientHeight + 1 || read.scrollWidth > read.clientWidth + 1 ||
          box.top < document.querySelector('.sl-bar').getBoundingClientRect().bottom ||
          box.bottom > document.querySelector('.sl-leaf').getBoundingClientRect().top;
      });
      body.textContent = saved;
      return failed.length;
    }, lines);
    console.log(width,height,failures, '/', lines.length);
    assert.equal(failures,0);
  }
  await page.click('.sl-controls .vn-skip');
  assert.equal(await page.locator('.sl-controls button').count(),4);
  assert.ok(await page.locator('.sl-controls [aria-pressed]').isDisabled());
  const buttons = page.locator('.sl-controls button');
  const positions = () => buttons.evaluateAll(items => items.map(el => el.getBoundingClientRect().x));
  const start = await positions();
  // 첫 만남 직후에는 주간표와 합동 연습을 거친다. 그룹명 입력은 퇴근 장면 뒤에 열린다.
  const action = page.locator('.vn-end, .vn-chwrap .choice, .vn-skip:enabled, .vn-chwrap input, [data-home-weekly]:visible').first();
  const advance = async () => {
    for (let i = 0; i < 24; i++) {
      await action.waitFor({timeout:7000});
      if (await page.locator('.vn-chwrap input, [data-home-weekly]:visible').count()) return;
      assert.deepEqual(await positions(), start);
      await action.click();
    }
    assert.fail('장면 진행 한도 초과');
  };
  await advance();
  await page.click('[data-home-weekly]');
  for (let i=0; i<2; i++) {
    await page.locator('.wg-row.current button[data-half]:enabled',{hasText:'＋'}).first().click();
    await page.locator('.wg-cards button:enabled').first().click();
    await page.locator('.wg-cta:enabled',{hasText:'시간표에 넣기'}).click();
  }
  await page.click('.studio .st-go');
  await page.click('.pf-start');
  // A-03에서 플레이어용 건너뛰기·확정 버튼이 없어졌다. 시험판 시계만 진전시켜 응답을 확인한다.
  const tick=()=>page.evaluate(()=>window.__debutClock.step(1440));
  await page.locator('.a2').waitFor();
  await tick();
  const answer=page.locator('.st-call .formation-answer').first();
  await answer.waitFor();
  assert.equal(await page.locator('.a2-confirm,.a2-next').count(),0);
  await answer.click(); // 한 번 누르면 반영되고 대화가 이어진다.
  await page.locator('.a2-choices').waitFor({state:'detached'});
  await tick();
  // 연습 대사는 먼저 끝나고 남은 업무와 정산은 각각 따로 열린다.
  const night = page.locator('[data-scene="d1.night"]');
  const running = page.locator('.a2:visible');
  const result = page.locator('.ws-go:visible:not(.mainbtn)');
  for (let i=0; i<8; i++) {
    const current = night.or(running).or(result).first();
    await current.waitFor({timeout:8000});
    if (await night.isVisible()) break;
    if(await running.isVisible())await tick();
    else await result.first().click();
  }
  await page.locator('[data-scene="d1.night"]').waitFor();
  await advance();
  const input = page.locator('[data-scene="d1.name"] input');
  await input.fill('일신');
  assert.deepEqual(await positions(), start);
  assert.ok(await page.locator('.sl-controls [aria-pressed="false"]').isDisabled());
  for (const event of [{isComposing:true}, {keyCode:229}, {repeat:true}]) {
    await input.dispatchEvent('keydown', {key:'Enter', ...event});
    assert.ok(await input.isVisible());
  }
  await input.press('Enter');
  await page.waitForSelector('[data-scene="d1.named"]');
  console.log('그룹명 입력 · 조합 중과 반복 Enter 무시 · 확정 1회');
} finally { await browser.close(); }

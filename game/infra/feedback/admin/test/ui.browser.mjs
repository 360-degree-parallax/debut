// Optional isolated browser acceptance; uses an existing local Playwright install.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { handleFeedbackAdmin } from '../worker.mjs';
import { createDB, fakeIntakeRequest, feedback, intakeHandler,
  issueToken, mockedJWKS, ownerEnv, testOrigin } from './fixtures.mjs';

const {chromium}=await import(process.env.PLAYWRIGHT_ENTRY
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_ENTRY)).href
  : 'playwright');
const s=await createDB();
const raw=await intakeHandler();
const report=(a,b)=>raw(fakeIntakeRequest(feedback(a,b)),{FEEDBACK_DB:s.binding,FEEDBACK_ORIGINS:testOrigin});
const title='가로 모드에서 확인 버튼이 잘려요.';
const text=title+' <mark id="should-not-render">태그를 문자로 보는 테스트</mark>';
assert.equal((await report(1,{message:text})).status,201);
assert.equal((await report(2,{page:'link',scene:'room',message:'안준희 대화에서 예시 안내가 겹쳐요.'})).status,201);
const token=await issueToken();
const server=createServer(async(req,res)=>{
  try {
    const chunks=[];for await (const part of req) chunks.push(part);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const headers={...req.headers,'Cf-Access-Jwt-Assertion':token};
    const r=await handleFeedbackAdmin(new Request('http://'+req.headers.host+req.url,
      {method:req.method,headers,body}),ownerEnv(s.binding),mockedJWKS);
    res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));
  } catch {res.writeHead(500);res.end();}
});
server.listen(0,'127.0.0.1');await once(server,'listening');

let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROME_EXECUTABLE||undefined,headless:true,args:['--no-sandbox']});
  const page=await browser.newPage();
  page.setDefaultTimeout(4_500);
  const crashes=[];
  page.on('pageerror',error=>crashes.push(error.message));
  const clip=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), 'horizontal canvas overflow');
  const loaded=()=>page.locator('#app[aria-busy="false"]').waitFor();
  for(const [width,height] of [[1366,768],[844,390],[390,844]]){
    await page.setViewportSize({width,height});
    await page.goto('http://127.0.0.1:'+server.address().port+'/');
    await loaded();await clip();
    const map=page.getByRole('region',{name:'페이지맵'});
    await map.getByRole('button',{name:/예상 성적표/}).click();await loaded();
    assert.match(await page.locator('#statusbar').textContent(),/제보 1건/);
    await page.getByRole('button',{name:new RegExp(title)}).click();
    await page.getByText('기기 화면',{exact:true}).waitFor();await clip();
    assert.equal(await page.locator('#should-not-render').count(),0);
    assert.equal(await page.locator('.description').textContent(),text);
    assert.match(await page.locator('#detail-body').textContent(),/iPhone 테스트/);
    assert.equal(await page.locator('#edit-duplicate').isVisible(),false);
    if(width===390){
      const back=page.getByRole('button',{name:/목록으로/});
      assert.equal(await back.isVisible(),true);
      await back.click();
      await page.getByRole('button',{name:new RegExp(title)}).waitFor();
    }
  }
  await page.setViewportSize({width:1366,height:768});
  await page.getByRole('button',{name:new RegExp(title)}).click();
  const info=page.locator('#detail-body');await info.getByText('접수 ID').waitFor();
  await info.locator('#edit-status').selectOption('fixed');
  await info.locator('#edit-category').selectOption('interaction');
  await info.locator('#edit-detail').selectOption('tap');
  await info.getByRole('button',{name:'변경 저장'}).click();
  await page.getByRole('dialog').getByRole('button',{name:'저장',exact:true}).click();
  await info.getByText('처리 상태를 저장했어요.',{exact:true}).waitFor();
  await page.getByRole('navigation',{name:'해결 여부'}).getByRole('button',{name:/^해결\s*1$/}).click();
  await page.getByRole('button',{name:new RegExp(title)}).waitFor();
  assert.deepEqual(crashes,[]);
  if(process.env.ADMIN_TEST_SCREENSHOT){
    await report(3,{page:'weekly-planner',scene:'grid',message:'주간표에서 금요일 칸의 편집 버튼이 하단 메뉴에 가려져요. 가로 화면에서 마지막 줄을 눌렀을 때 확인했어요.'});
    await page.reload();await loaded();
    await page.getByRole('button',{name:/^주간표에서 금요일 칸/}).click();
    await page.locator('#detail-body').getByText('접수 ID').waitFor();
    await page.locator('#map-body').evaluate(el=>{el.scrollTop=0});
    await page.screenshot({path:process.env.ADMIN_TEST_SCREENSHOT,fullPage:true});
  }
  console.log('1366×768, 844×390, 390×844: route filtering, report/device detail, safe text, no horizontal clipping; resolve + confirmation verified.');
} finally {
  await browser?.close();server.close();s.db.close();
}

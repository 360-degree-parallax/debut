// 비주얼노벨 답(DEC-194 응원봉): 누르면 불이 켜지고 250ms 뒤 한 번만 적용 · 움직임 줄이기면 바로 · 답 하나는 오른쪽 아래 진행 버튼 · 답이 많아도 화면 안.
// 실행(game/에서): node tests/vn-answer.mjs  (SHOT=폴더 를 주면 그림을 남김)
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {execSync} from 'node:child_process';
import {createServer} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),execSync('npm root -g').toString().trim()+'/..']}));
const server=await createServer({server:{host:'127.0.0.1',port:5197}});
await server.listen();
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const open=async (width,height,query='',reducedMotion='no-preference')=>{
    const p=await browser.newPage({viewport:{width,height},reducedMotion});
    p.setDefaultTimeout(15000);
    p.on('pageerror',e=>{throw e;});
    await p.goto(new URL('tests/fixtures/vn-answer.html'+query,server.resolvedUrls.local[0]).href,{timeout:60000});
    await p.locator('.vn').waitFor({timeout:60000});
    return p;
  };
  const toChoices=async p=>{ // 마지막 줄까지 넘겨 답을 띄움
    for(let i=0;i<60&&!(await p.locator('.vn-chwrap').count());i++)await p.locator('.vn-next').click();
    await p.locator('.vn-chwrap .choice').first().waitFor();
  };
  const box=(p,sel)=>p.locator(sel).first().boundingBox();
  const apart=(a,b)=>a.x+a.width<=b.x+1||b.x+b.width<=a.x+1||a.y+a.height<=b.y+1||b.y+b.height<=a.y+1;

  // ① 실제 대본(DAY 1 프롤로그): 누른 뒤 250ms, 연타해도 한 번
  {
    const p=await open(844,390);
    await toChoices(p);
    const label=await p.locator('.vn-chwrap .c-label').first().innerText();
    await p.evaluate(()=>{window.clicks=[];const [a,b]=document.querySelectorAll('.vn-chwrap .choice');
      window.t0=performance.now();
      new MutationObserver((_,o)=>{if(!a.isConnected){window.t1=performance.now();o.disconnect();}}).observe(document.body,{childList:true,subtree:true});
      a.click();a.click();b.click();document.querySelector('.vn-prev')?.click();});
    assert.equal(await p.locator('.choice[data-lit]').count(),1,'누른 줄 하나에만 불');
    assert.equal(await p.locator('.vn-chwrap .choice').count(),2,'불이 켜진 동안은 아직 안 넘어감');
    await p.waitForFunction(()=>window.t1);
    const ms=await p.evaluate(()=>window.t1-window.t0);
    assert.ok(ms>=240&&ms<900,'250ms 뒤 넘어감: '+ms);
    await p.waitForTimeout(350);
    for(let i=0;i<120&&!(await p.locator('.vn-solo').count());i++)await p.locator('.vn-next').click();
    // ② 답 하나 = 오른쪽 아래 글자 있는 진행 버튼, 대사와 겹치지 않음
    const go=await box(p,'.vn-solo .vn-chwrap button'), read=await box(p,'.sl-reading');
    assert.equal(await p.locator('.vn-solo .vn-chwrap button').innerText(),'연습실로 가기');
    assert.ok(go.x>844/2&&go.y>390/2&&go.x+go.width<=844&&go.y+go.height<=390&&go.height>=44,'진행 버튼 자리 '+JSON.stringify(go));
    assert.ok(apart(go,read),'진행 버튼과 대사가 겹침');
    await p.locator('.vn-log').click();
    await p.locator('.sl-drawer .sl-quote').first().waitFor();
    const quotes=await p.locator('.sl-drawer .sl-quote').allInnerTexts();
    assert.equal(quotes.filter(q=>q.includes(label)).length,1,'고른 답은 기록에 한 번: '+quotes.join(' | '));
    // 줄을 누르면 지난 대사가 닫히고 그 줄로 감
    await p.locator('.sl-drawer .sl-quote').first().click();
    await p.locator('.sl-drawer').waitFor({state:'detached'});
    assert.equal(await p.locator('.vn-chwrap').count(),0,'지난 줄로 돌아감');
    await p.close();
  }
  // ③ 움직임 줄이기면 바로, 키보드로도 같은 불
  {
    const p=await open(844,390,'?many','reduce');
    await p.locator('.vn-chwrap .choice').nth(1).click();
    assert.deepEqual(await p.evaluate(()=>window.picked),[1],'움직임 줄이기: 바로 적용');
    await p.close();
    const k=await open(844,390,'?many');
    await k.locator('.vn-chwrap .choice').nth(2).focus();
    await k.keyboard.press('Enter');
    await k.keyboard.press('Enter');
    assert.equal(await k.locator('.choice[data-lit]').count(),1);
    assert.deepEqual(await k.evaluate(()=>window.picked),[]);
    await k.waitForTimeout(450);
    assert.deepEqual(await k.evaluate(()=>window.picked),[2],'한 번만 적용');
    assert.equal(await k.locator('.choice[data-lit]').count(),0);
    await k.close();
  }
  // ④ 답 5개(긴 글 포함): 앞의 4개는 화면 안, 나머지는 답 영역 안에서 스크롤해 전부 누를 수 있음
  for(const [width,height] of [[667,375],[720,406],[844,390],[932,430],[1024,768],[1363,800]]){
    const p=await open(width,height,'?many','reduce');
    const wrap=await box(p,'.vn-chwrap'), read=await box(p,'.sl-reading'), ctl=await box(p,'.sl-controls .vn-log');
    assert.ok(apart(read,wrap),width+' 대사와 답 영역이 겹침');
    assert.ok(wrap.y+wrap.height<=ctl.y+1,width+' 답 영역이 아래 조작과 겹침');
    const rows=p.locator('.vn-chwrap .choice');
    for(let i=0;i<await rows.count();i++){
      if(i>=4)await rows.nth(i).scrollIntoViewIfNeeded();
      const r=await rows.nth(i).boundingBox();
      assert.ok(r.height>=43.5&&r.y>=wrap.y-1&&r.y+r.height<=wrap.y+wrap.height+1,width+' '+(i+1)+'번째 답이 잘림 '+JSON.stringify([r,wrap]));
    }
    if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/many-'+width+'.png'});
    await p.close();
  }
  // ⑤ 568×320: 답 5개도 답 영역이 넘치지 않고 줄은 44px 이상
  {const p=await open(568,320,'?many','reduce');await toChoices(p);
    const over=await p.locator('.vn-chwrap').evaluate(w=>w.scrollHeight-w.clientHeight);
    for(const r of await p.locator('.vn-chwrap .choice').all())assert.ok((await r.boundingBox()).height>=43.5,'568 답 줄이 낮음');
    assert.ok(over<=1,'568×320 답 5개가 넘침 '+over);
    assert.ok(apart(await box(p,'.sl-reading'),await box(p,'.vn-chwrap')),'568 대사와 답이 겹침');
    await p.close();}
  // ⑥ 부제(요일 제목)가 있는 선택 화면: 부제와 화자 이름 사이가 떨어지고 답 4개가 넘치지 않음
  for(const [width,height] of [[993,459],[667,375],[568,320]]){
    const p=await open(width,height,'?many=4&week','reduce');
    const sub=await box(p,'.sl-subtitle'), name=await box(p,'.sl-reading .sl-name'), read=await box(p,'.sl-reading'), wrap=await box(p,'.vn-chwrap');
    const over=await p.locator('.vn-chwrap').evaluate(w=>w.scrollHeight-w.clientHeight);
    console.log(`부제 ${width}×${height}: 부제~이름 ${Math.round(name.y-sub.y-sub.height)}px, 답 4개 넘침 ${over}px`);
    assert.ok(name.y-(sub.y+sub.height)>=6,width+' 부제와 이름이 빽빽함');
    assert.ok(apart(read,wrap),width+' 대사와 답이 겹침');
    assert.ok(apart(wrap,await box(p,'.sl-controls')),width+' 답 영역이 조작과 겹침');
    assert.ok(over<=1,width+' 답 4개가 넘침 '+over);
    if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/choice4-'+width+'.png'});
    await p.close();
  }
  // ⑦ 답 줄(DEC-263): 누른 채 옮기면 불이 따라가고 뗀 줄이 골라짐, 줄 밖에서 떼면 취소, 화살표로 옮김
  for(const reduce of ['no-preference','reduce']){
    const p=await open(993,459,'?many=3',reduce);
    await p.locator('.vn-pick .vn-chwrap .choice').first().waitFor();
    const mid=async i=>{const r=await p.locator('.vn-chwrap .choice').nth(i).boundingBox();return [r.x+60,r.y+r.height/2];};
    const pressed=()=>p.evaluate(()=>[...document.querySelectorAll('.vn-chwrap .choice')].findIndex(b=>b.hasAttribute('data-press')));
    const picked=()=>p.evaluate(()=>window.picked);
    await p.mouse.move(...await mid(0));await p.mouse.down();
    assert.equal(await pressed(),0,'누른 줄에 불');
    await p.mouse.move(...await mid(2));
    assert.equal(await pressed(),2,'옮긴 줄로 불이 따라감');
    await p.mouse.move(900,100);await p.mouse.up();
    await p.waitForTimeout(450);
    assert.deepEqual(await picked(),[],'줄 밖에서 떼면 취소');
    await p.mouse.move(...await mid(0));await p.mouse.down();await p.mouse.move(...await mid(1));await p.mouse.up();
    await p.waitForTimeout(500);
    assert.deepEqual(await picked(),[1],'뗀 줄이 한 번만 골라짐');
    await p.locator('.vn-chwrap .choice').nth(2).click();
    await p.waitForTimeout(450);
    assert.deepEqual(await picked(),[1,2],'그냥 누르기는 그대로');
    await p.locator('.vn').focus();
    for(const k of ['ArrowDown','ArrowDown','ArrowUp','Enter'])await p.keyboard.press(k);
    await p.waitForTimeout(450);
    assert.deepEqual(await picked(),[1,2,0],'화살표 · Enter');
    await p.close();
  }
  // ⑤ 고르기 전에는 무엇이 오르내리는지 보이지 않음(화살표 · 값 이름 · 화면 읽기 글)
  {
    const p=await open(844,390,'?scene=d2.doha');
    await toChoices(p);
    assert.equal(await p.locator('.vn-chwrap .choice').count(),3);
    const seen=await p.locator('.vn-chwrap').evaluate(w=>[w.innerText,...[...w.querySelectorAll('*')].flatMap(e=>['aria-label','aria-description','title'].map(a=>e.getAttribute(a)??''))].join(' '));
    assert.doesNotMatch(seen,/[↑↓]|상승|하락|호감도|신뢰도|경계심|감지|관찰/,'고르기 전 효과 표시: '+seen);
    assert.match(seen,/지금이라도 사실대로 말한다/,'답 설명은 그대로');
    if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/nofx-d2.png'});
    await p.close();
  }
  console.log('VN 답 검사 통과');
} finally { await browser?.close(); await server.close(); }

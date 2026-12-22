// 관계 변화 연출 「이어지는 두 불빛」(DEC-195): 좋음 · 나쁨 · 섞임 · 단계 오름 · 내림 · 두 명 · 이전 · 기록 · 새로고침 · 설정 끔 · 움직임 줄이기 · 연속 누르기.
// 실행(game/에서): node tests/rel-fx.mjs  (SHOT=폴더 를 주면 그림을 남김)
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {execSync} from 'node:child_process';
import {createServer} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),execSync('npm root -g').toString().trim()+'/..']}));
const server=await createServer({server:{host:'127.0.0.1',port:5198}});
await server.listen();
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const open=async (query='',{width=993,height=459,reducedMotion='no-preference',off=false}={})=>{
    const p=await browser.newPage({viewport:{width,height},reducedMotion});
    p.setDefaultTimeout(15000);
    p.on('pageerror',e=>{throw e;});
    if(off) await p.addInitScript(()=>localStorage.setItem('debut-result-lines','off'));
    await p.goto(new URL('tests/fixtures/rel-fx.html'+query,server.resolvedUrls.local[0]).href,{timeout:60000});
    await p.locator('.vn').waitFor({timeout:60000});
    return p;
  };
  const pick=async p=>{
    for(let i=0;i<60&&!(await p.locator('.vn-chwrap .choice').count());i++)await p.locator('.vn-next').click();
    await p.locator('.vn-chwrap .choice').first().click();
    await p.locator('.vn-chwrap').waitFor({state:'detached'});
    await p.waitForTimeout(60);
  };
  const fx=p=>p.locator('.vn-relfx');
  const text=p=>p.locator('.sl-reading .sl-text').textContent();
  const inside=async (p,sel,width,height)=>{
    for(const b of await p.locator(sel).evaluateAll(els=>els.map(e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];})))
      assert.ok(b[0]>=-1&&b[1]>=-1&&b[2]<=width+1&&b[3]<=height+1,sel+' 화면 밖 '+JSON.stringify(b)+` (${width}×${height})`);
  };

  // ① 작은 오름: 약 1초, 누르기를 막지 않고 다음 누르면 바로 사라짐. 결과 줄은 그동안 겹치지 않게 감춤
  {
    const p=await open('?r=2&from=1&to=1'); await pick(p);
    assert.equal(await p.locator('.vn-relfx.small.up h3').innerText(),'한 걸음 가까워졌어요');
    assert.equal(await p.locator('.rf-five i.on').count(),2);
    assert.equal(await fx(p).evaluate(e=>getComputedStyle(e).pointerEvents),'none');
    assert.equal(await p.locator('.sl-result').evaluate(e=>getComputedStyle(e).opacity),'0');
    await p.locator('.vn-next').click();
    assert.equal(await fx(p).count(),0,'다음을 누르면 바로 사라짐');
    assert.equal(await text(p),'어디가 그렇게 좋아요?');
    await p.locator('.vn-prev').click(); // 이전으로
    assert.equal(await fx(p).count(),0,'이전으로 돌아가면 다시 안 함');
    assert.equal(await p.locator('.sl-result').innerText(),'도하 · 신뢰도 +2');
    assert.equal(await p.locator('.sl-result').evaluate(e=>getComputedStyle(e).opacity),'1');
    await p.locator('.vn-log').click(); // 기록
    await p.locator('.sl-drawer').waitFor();
    assert.equal(await fx(p).count(),0,'기록에서 다시 안 함');
    await p.close();
    const q=await open('?r=2&from=1&to=1'); await pick(q);
    await q.waitForTimeout(1600);
    assert.equal(await fx(q).count(),0,'1초 남짓 뒤 저절로 사라짐');
    assert.equal(await q.locator('.sl-result').count(),1);
    await q.close();
  }
  // ①-2 작은 변화의 글은 화면 안이고 대사 이름과 겹치지 않음
  for(const [width,height] of [[993,459],[667,375],[568,320]]){
    const p=await open('?r=2&from=1&to=1',{width,height,reducedMotion:'reduce'}); await pick(p);
    await inside(p,'.rf-msg h3, .rf-msg .rf-row',width,height);
    const gap=await p.evaluate(()=>document.querySelector('.sl-reading .sl-name').getBoundingClientRect().top-document.querySelector('.rf-msg').getBoundingClientRect().bottom);
    assert.ok(gap>=0,width+' 연출 글이 화자 이름과 겹침 '+gap);
    await p.close();
  }
  // ①-3 고른 답이 두 줄 이상이면 왼쪽 위(얼굴 · 대사와 안 겹침)
  for(const [width,height] of [[993,459],[568,320]]){
    const p=await open('?long&r=2&from=1&to=1',{width,height,reducedMotion:'reduce'}); await pick(p);
    await p.locator('.rf-msg.aside').waitFor();
    await inside(p,'.rf-msg, .rf-msg h3, .rf-msg .rf-five',width,height);
    const b=await p.locator('.rf-msg').boundingBox(), read=await p.locator('.sl-reading').boundingBox();
    assert.ok(b.x+b.width<=width*.4,width+' 연출 글이 얼굴 쪽으로 넘어감 '+JSON.stringify(b));
    assert.ok(b.y+b.height<=read.y,width+' 연출 글이 대사와 겹침');
    const hit=await p.evaluate(m=>[...document.querySelectorAll('button')].filter(e=>e.checkVisibility()).filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.x<m.x+m.width&&r.right>m.x&&r.y<m.y+m.height&&r.bottom>m.y}).map(e=>e.textContent||e.ariaLabel),b);
    assert.deepEqual(hit,[],width+' 연출 글이 단추를 가림');
    await p.close();
  }
  // ② 작은 내림 · 경계심만 내림 · 섞임(큰 쪽 / 같음) · 두 명
  {
    let p=await open('?g=2&from=1&to=1'); await pick(p);
    assert.equal(await p.locator('.vn-relfx.small.down h3').innerText(),'한 걸음 멀어졌어요');
    await p.close();
    p=await open('?g=-2&from=1&to=1'); await pick(p);
    assert.equal(await p.locator('.vn-relfx.up .rf-v.good b').innerText(),'-2');
    await p.close();
    p=await open('?c=2&g=1&from=1&to=1'); await pick(p);
    assert.equal(await p.locator('.vn-relfx.up .rf-v').count(),2);
    assert.equal(await p.locator('.vn-relfx .rf-v.bad').count(),1);
    await p.close();
    for(const q of ['?c=1&g=1&from=1&to=1','?two&r=2&from=0&to=1']){
      p=await open(q); await pick(p);
      assert.equal(await fx(p).count(),0,'연출 없이 숫자만 '+q);
      assert.equal(await p.locator('.sl-result').count(),q.includes('two')?2:1);
      assert.equal(await p.locator('.sl-result').first().evaluate(e=>getComputedStyle(e).opacity),'1');
      await p.close();
    }
  }
  // ③ 단계 오름 · 내림: 화면 전체, 연속 누르기는 버리고, 그 뒤 누르면 끝남(대사는 넘어가지 않음). 2.5초 안에 저절로 끝
  for(const [width,height] of [[993,459],[568,320],[667,375],[844,390],[1363,720]]){
    for(const [q,dir,was,now] of [['?r=2&from=0&to=1&was=새 매니저님&now=매니저님','up','새 매니저님','매니저님'],['?g=2&from=1&to=0&was=매니저님&now=새 매니저님','down','매니저님','새 매니저님']]){
      const p=await open(q,{width,height}); await pick(p);
      assert.equal(await p.locator(`.vn-relfx.big.${dir} h1`).innerText(),now);
      assert.equal(await p.locator('.rf-tx s').innerText(),was);
      assert.equal(await p.locator('.rf-tx p').innerText(),'도하가 나를 저장한 이름');
      assert.equal(await p.locator('.vn-relfx button').count(),0,'닫기 버튼 없음');
      assert.equal(await p.locator('.rf-five i.lost').count(),dir==='down'?1:0);
      await p.waitForTimeout(1500);
      await inside(p,'.rf-tx h1, .rf-tx s, .rf-tx p, .rf-bt .rf-row, .rf-bt .rf-five',width,height);
      const gap=await p.evaluate(()=>document.querySelector('.rf-bt').getBoundingClientRect().top-document.querySelector('.rf-tx').getBoundingClientRect().bottom);
      assert.ok(gap>=0,'위아래 글이 겹침 '+gap);
      if(process.env.SHOT) await p.screenshot({path:`${process.env.SHOT}/${dir}-${width}.png`});
      const before=await text(p);
      await p.mouse.click(width/2,height/2);
      assert.equal(await fx(p).count(),0,'누르면 끝');
      assert.equal(await text(p),before,'끝내는 누름은 대사를 넘기지 않음');
      assert.equal(await p.locator('.sl-result').evaluate(e=>getComputedStyle(e).opacity),'1');
      await p.close();
    }
  }
  {
    const p=await open('?r=2&from=0&to=1&was=a&now=b'); await pick(p);
    const before=await text(p);
    await p.evaluate(()=>{const e=document.querySelector('.vn-relfx');e.click();e.click();});
    await p.mouse.click(400,200); await p.keyboard.press('Enter');
    const still=await text(p);
    assert.equal(still,before,'연달아 눌러도 넘어가지 않음');
    await p.waitForTimeout(2500);
    assert.equal(await fx(p).count(),0,'2.5초 안에 끝');
    await p.close();
  }
  // ④ 결과 표시 끔 · 움직임 줄이기
  {
    let p=await open('?r=2&from=0&to=1',{off:true}); await pick(p);
    assert.equal(await fx(p).count(),0); assert.equal(await p.locator('.sl-result').count(),0);
    await p.close();
    p=await open('?r=2&from=0&to=1&was=a&now=b',{reducedMotion:'reduce'}); await pick(p);
    assert.equal(await p.locator('.vn-relfx.big').count(),1);
    assert.equal(await p.evaluate(()=>document.getAnimations().filter(a=>a.effect.target?.closest('.vn-relfx')).length),0,'움직임 없음');
    assert.equal(await p.locator('.rf-bits').first().evaluate(e=>getComputedStyle(e).display),'none');
    await p.close();
  }
  // ⑤ 실제 대본(DAY 2 도하): 고른 자리에서 한 번, 새로고침 뒤 이어 보면 다시 안 함. 숨김 값 이름은 DOM에 없음
  {
    const p=await open('?tut');
    for(let i=0;i<80&&!(await p.locator('.vn-chwrap .choice').count());i++)await p.locator('.vn-next').click();
    await p.locator('.vn-chwrap .choice').first().click();
    await fx(p).waitFor();
    assert.doesNotMatch(await p.locator('.vn').evaluate(e=>e.outerHTML),/chemi|rapport|guard|케미|라포|가드/);
    await p.reload(); await p.locator('.vn').waitFor({timeout:60000});
    await p.locator('.sl-result').waitFor();
    await p.waitForTimeout(200);
    assert.equal(await fx(p).count(),0,'새로고침 뒤 다시 안 나옴');
    await p.close();
  }
  console.log('rel-fx 통과');
} finally {
  await browser?.close();
  await server.close();
}

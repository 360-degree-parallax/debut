// npm run build + vite preview 후 node tests/link-landscape.mjs http://localhost:4173
// LINK 「멤버의 방」(DEC-198): 첫 화면 · 방 · 답장 줄 · 사진첩을 가로 여섯 크기에서 확인.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const SIZES=[[568,320],[667,375],[844,390],[932,430],[1024,768],[1363,800]];
try {
  const page=await browser.newPage({viewport:{width:844,height:390}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(8000);
  const url=new URL('?dev&layoutProbe&edition=free&seed=12345',process.argv[2]||'http://localhost:4173/').href;
  await page.goto(url);
  const click=sel=>page.locator(sel).first().click();
  await click('.devdock > summary');
  await page.getByRole('button',{name:'빠른 시작(시험 멤버)'}).first().click();
  await page.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('debut-save'));
    s.gallery=Object.fromEntries(['live:T01','live:T02','live:T03','live:T20','party:T01','live:cat:T03'].map((id,i)=>[id,{at:(14+i)*1440,heart:false}]));
    s.day=19;
    for(const room of ['ceo','trainer']) s.chat.threads.push({id:'probe-'+room,kind:'outsider',room,tpl:'probe',members:[],at:18*1440,lines:[{at:18*1440,from:room,text:'…'}],turn:-1,status:'read',read:false,chosen:[],vars:{}});
    localStorage.setItem('debut-save',JSON.stringify(s));
  });
  await page.reload();
  await page.locator('.mtabs button',{hasText:'LINK'}).click();
  const inside=async(sel)=>{
    const {width,height}=page.viewportSize();
    for(const el of await page.locator(sel).all()){
      const b=await el.boundingBox();
      if(!b)continue;
      assert.ok(b.x>=-1&&b.y>=-1&&b.x+b.width<=width+1&&b.y+b.height<=height+1,sel+' '+width+'x'+height+' '+JSON.stringify(b));
    }
  };
  const checkGauges=async()=>{
    assert.deepEqual(await page.locator('.lkx-gauges li span').allTextContents(),['호감도','신뢰도','경계심','교류도']);
    await inside('.lkx-gauges li');
    assert.equal(await page.locator('.lkx-info h2 small').count(),1);
  };
  const tall=async(sel)=>{
    for(const el of await page.locator(sel).all()){
      const b=await el.boundingBox();
      if(b)assert.ok(b.height>=43.5&&b.width>=43.5,sel+' '+JSON.stringify(b));
    }
  };
  for(const [width,height] of SIZES){
    await page.setViewportSize({width,height});
    await inside('.lkx-facecard');await inside('[data-lk-album]');await tall('[data-lk-album], .lkx-row');
    assert.equal(await page.locator('.lkx-facecard').count(),await page.evaluate(()=>JSON.parse(localStorage.getItem('debut-save')).members.length));
    for(const room of ['ceo','trainer']){
      await click('.lkx-row[data-room="'+room+'"]');
      await checkGauges();
      await click('.lkx-back');
    }
    // 방: 머리 단추 · 게이지가 화면 안, 옛 「보내기」 칸 없음, 고르기 전 효과 표시 없음
    await click('.lkx-facecard:not([disabled])');
    await checkGauges();
    await inside('.lkx-bar button');await inside('.lkx-gauges li');await tall('.lkx-bar button, .lkx-name, .lkx-answer-row .lk-chip');
    assert.equal(await page.locator('[data-lk-send], .lk-compose, .chat-opts .fx, .chat-skill').count(),0);
    // 답장 줄: 긴 글(게임에서 가장 긴 33자)도 잘리지 않고 안 들어가면 위아래로
    await page.evaluate(()=>{
      if(!document.querySelector('.lkx-answer-row')){
        const main=document.querySelector('.lkx-main');
        main.insertAdjacentHTML('beforeend','<div class="chat-opts lk-chips lkx-answers" data-probe><div class="lkx-answer-row"><button class="chat-opt lk-chip">가</button><button class="chat-opt lk-chip">나</button></div></div>');
      }
      document.querySelectorAll('.lkx-answer-row .lk-chip').forEach(b=>{b.textContent='가나다라마바사 아자차카타파하 가나다라마바사 아자차카타파하 가'});
    });
    await inside('.lkx-answer-row .lk-chip');
    assert.ok(await page.locator('.lkx-answer-row .lk-chip').evaluateAll(xs=>xs.every(x=>x.scrollWidth<=x.clientWidth+1&&x.scrollHeight<=x.clientHeight+1)));
    await page.evaluate(()=>document.querySelector('[data-probe]')?.remove());
    // 프로필 카드: 이름 왼쪽에 지금 프로필 사진(DEC-356)
    await click('[data-lk-open-card]');
    await inside('.lkp-cap .pfp');
    const photo=page.locator('.lkp-cap .pfp > img');
    await photo.evaluate(img=>img.decode());
    const want=await page.evaluate(id=>JSON.parse(localStorage.getItem('debut-save')).chat.profiles[id].photo,await page.locator('[data-lk-card]').getAttribute('data-lk-card'));
    if(want)assert.ok((await photo.getAttribute('src')).includes('link-pfp/'+want),'프로필 사진 '+want);
    await click('.lkc-x');
    await click('.lkx-back');
    // 사진첩: 줄에 걸린 사진, 크게 보기는 원본 비율, 하트 · 멤버 거르기
    await click('[data-lk-album]');
    assert.ok(await page.locator('.gl-hang').count()>=1);
    await inside('.gl-line');await inside('.gl-filters button');await tall('.gl-filters button');
    await click('.gl-tile');
    const raw=page.locator('dialog.gl-view[open] .gl-view-shot img');
    await raw.evaluate(img=>img.decode());
    assert.equal(await raw.evaluate(img=>getComputedStyle(img).objectFit),'contain');
    await inside('.gl-view header button, [data-gl-heart]');
    await page.keyboard.press('ArrowRight');
    await click('[data-gl-heart]');
    await click('.gl-view header button');
    await click('[data-gl-filter=heart]');
    assert.equal(await page.locator('.gl-tile').count(),1);
    await click('.gl-tile');await click('[data-gl-heart]');
    await page.locator('[data-gl-empty]').waitFor();
    await click('[data-gl-filter=heart]');
    await click('[data-gl-filter=all]');
    await click('.lkx-back');
    console.log('통과',width,height);
  }
  assert.deepEqual(errors,[]);
} finally {await browser.close()}

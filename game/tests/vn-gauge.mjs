// 비주얼노벨에서 답을 고르면 바뀐 지표가 LINK처럼 이름 · 숫자 · 막대로 보인다: 고르기 전에는 없음 · 전 값에서 움직임 · 적은 만큼 한 번 · 대사와 단추를 가리지 않음 · 다음 줄에서 사라짐
// 실행(game/에서): node tests/vn-gauge.mjs  (SHOT=폴더 를 주면 그림을 남김)
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {execSync} from 'node:child_process';
import {createServer} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),execSync('npm root -g').toString().trim()+'/..']}));
const server=await createServer({server:{host:'127.0.0.1',port:5231}});
await server.listen();
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const open=async (query,width,height)=>{
    const p=await browser.newPage({viewport:{width,height}});
    p.setDefaultTimeout(15000);
    p.on('pageerror',e=>{throw e;});
    await p.goto(new URL('tests/fixtures/rel-fx.html?tut'+query,server.resolvedUrls.local[0]).href,{timeout:60000});
    await p.locator('.vn').waitFor({timeout:60000});
    for(let i=0;i<160&&!(await p.locator('.vn-chwrap .choice').count());i++)await p.locator('.vn-next').click();
    return p;
  };
  const values=p=>p.evaluate(()=>({...window.game.rel.mgr.T03,stamina:window.game.members.find(m=>m.id==='T03').state.stamina,fandom:window.game.group.fandom}));
  const fx=s=>'&fx='+encodeURIComponent(s),all=fx(['T01','T02','T03','T20'].map(x=>`${x}.chemi+2,${x}.guard-3`).join());
  // 대본의 신뢰도+2에 툴의 -4가 더해져 한 번에 -2로 보인다
  const many=fx(['T01','T02','T03','T20'].map(x=>`${x}.chemi+2,${x}.guard-3,${x}.stamina-4`).join());
  const rise=fx('manager.mind+6');
  const cases=[[rise,720,406],[fx('T03.chemi+2'),1024,768],[many,720,406],[many,667,375],[fx('T03.chemi+3,T03.rapport-4,T03.stamina+4,team.fandom+5'),844,390],[all,720,406],['',932,430],[all,1363,800]];
  for(const [query,width,height] of cases){
    const p=await open(query,width,height);
    assert.equal(await p.locator('.vn-gauge').count(),0,'고르기 전에는 알리지 않음');
    const was=await values(p);
    await p.locator('.vn-chwrap .choice').first().click();
    const g=p.locator('.vn-gauge'),doha=g.locator('.vg-who',{hasText:'도하'}),me=p.locator('.sl-name .vg-me');await g.waitFor();
    const first=await doha.locator('li b').first().innerText();
    await p.waitForTimeout(1500);
    if(process.env.SHOT)await p.screenshot({path:`${process.env.SHOT}/vn-gauge-${width}${query===rise?'-rise':query?'':'-own'}.png`});
    const now=await values(p);
    if(query.includes('fandom')){
      assert.equal(now.chemi-was.chemi,3);assert.equal(now.rapport-was.rapport,-2);assert.equal(now.fandom-was.fandom,5);
      assert.deepEqual(await doha.locator('li').evaluateAll(els=>els.map(e=>[e.dataset.label,e.className.split(' ')[0]])),now.stamina>was.stamina?[['호감도','up'],['신뢰도','down'],['체력','up']]:[['호감도','up'],['신뢰도','down']]);
      assert.equal(first,String(was.chemi),'고르기 전 값에서 시작');
      assert.equal(await doha.locator('li b').first().innerText(),String(now.chemi));
    }else if(query===rise)assert.match(await me.innerText(),/마음 2단계/,'단계가 오르면 별과 단계');
    else if(width===1024)assert.equal(now.chemi-was.chemi,2);
    else if(query){assert.equal(await g.locator('.vg-who').count(),4,'네 사람');assert.match(await me.innerText(),/마음/,'내 능력치는 이름 옆');}
    else {assert.match(await g.innerText(),/신뢰도/,'대본 효과표의 지표도 같은 그림');assert.match(await me.innerText(),/마음/);}
    const box=await g.boundingBox(),clip=await g.evaluate(e=>e.scrollHeight-e.clientHeight);
    assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height&&clip<=1,'화면 안 '+JSON.stringify([box,clip]));
    for(const sel of ['.sl-reading .sl-text','.vn-next','.sl-bar button','.sl-controls button','.rf-msg'])for(const b of await p.locator(sel).evaluateAll(els=>els.filter(e=>e.checkVisibility()).map(e=>{const r=document.createRange();r.selectNodeContents(e);const q=e.matches('.sl-text')?r.getBoundingClientRect():e.getBoundingClientRect();return {x:q.x,y:q.y,w:q.width,h:q.height};})))
      assert.ok(b.x+b.w<=box.x+1||box.x+box.width<=b.x+1||b.y+b.h<=box.y+1||box.y+box.height<=b.y+1,`${sel}와 겹침 ${width} `+JSON.stringify([b,box]));
    assert.ok(box.x>=width*.62,'얼굴을 가리지 않음 '+JSON.stringify(box));
    const kept=await values(p);
    await p.locator('.vn-next').click();
    assert.equal(await g.count(),0,'다음 줄에서 사라짐');
    await p.reload();await p.locator('.vn').waitFor();
    assert.deepEqual(await values(p),kept,'다시 열어도 한 번만');
    assert.equal(await p.locator('.vn-gauge').count(),0);
    await p.close();
  }
  console.log('vn-gauge OK');
} finally { await browser?.close(); await server.close(); }

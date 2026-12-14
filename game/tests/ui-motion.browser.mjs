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
// Exercise the game's compiled stylesheet with fixed markup and state transitions.
try {
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.goto(url);
  await page.evaluate(async()=>document.fonts.ready);
  const inspect=async reduced=>{
    await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
    return page.evaluate(async()=>{
      const host=document.createElement('div');
      document.body.append(host);
      host.innerHTML=`
        <div class="sh-page ds-store sh-shop"><div class="gold"><span class="code"></span></div></div>
        <div class="sh-page ds-store sh-att">
          <header class="atthead"><span class="wallet"><strong>5</strong></span></header>
          <div class="silverhead"><span class="code"></span></div>
          <div class="attreward"><b class="amount">+5장</b></div>
        </div>
        <div class="po-sheet"><span class="po-stamp" data-on="no">확정</span></div>
        <div class="mr-box"><span class="mr-stamp st-ok">승인</span></div>
        <div class="tm"><span class="tm-rail"><i style="width:30%"></i></span></div>
        <div class="pu"><div class="pu-subtabs"><button>BUZZ</button></div></div>
        <dialog class="ds-sheet hm-sheet"><button>닫기</button></dialog>`;
      const get=s=>host.querySelector(s);
      const animations=()=>host.getAnimations({subtree:true});
      const name=(s,p)=>getComputedStyle(get(s),p).animationName;
      const before=name('.sh-att .code');
      get('.attreward').classList.add('sh-got');
      get('.po-stamp').dataset.on='yes';
      get('.tm-rail i').style.width='70%';
      get('.pu button').className='on';
      get('dialog').showModal();
      const names=[name('.sh-shop .code'),name('.sh-att .code'),name('.wallet strong'),
        name('.amount'),name('.po-stamp'),name('.mr-stamp'),name('.pu button','::after'),name('dialog')];
      const width=animations().some(a=>a.transitionProperty==='width');
      await Promise.all(animations().map(a=>a.finished));
      const final=[...host.querySelectorAll('*')].map(el=>{
        const {x,y,width,height}=el.getBoundingClientRect();
        const {opacity,transform,color}=getComputedStyle(el);
        return [x,y,width,height,opacity,transform,color];
      });
      get('dialog').close();
      host.remove();
      return {before,names,width,final};
    });
  };
  const on=await inspect(false),off=await inspect(true);
  assert.equal(on.before,'none');
  assert.deepEqual(on.names,['none','deb-read','deb-rise','deb-rise','deb-soft','deb-soft','deb-line','deb-sheet']);
  assert.deepEqual(off.names,Array(8).fill('none'));
  assert.equal(on.width,true);
  assert.equal(off.width,false);
  assert.deepEqual(on.final,off.final);
  console.log('Motion OK: shop unchanged, claim only, no stamp zoom, reduced motion and final frames agree.');
} finally { await browser.close() }

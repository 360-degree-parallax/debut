// DEC-249 사진 벽: 네 화면 크기에서 첫 화면(장면 1~2) · 여러 주 · 한 장 크게를 열어 못 본 장면 · 작은 누름 영역 · 화면 밖을 검사.
// 실행(game/에서): node tests/road-wall.mjs
import {createRequire} from 'node:module';
import {execSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {createServer} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),execSync('npm root -g').toString().trim()+'/..']}));

const ssr=await createServer({optimizeDeps:{noDiscovery:true},server:{middlewareMode:true,hmr:false},appType:'custom'});
let saves,scripts;
try{
  const {newStoryGame,act,R,F}=await ssr.ssrLoadModule('/src/game.ts');
  const {serialize}=await ssr.ssrLoadModule('/src/core/save.ts');
  const {beginWeek08}=await ssr.ssrLoadModule('/src/core/first-week08.ts');
  const {ensureHand}=await ssr.ssrLoadModule('/src/core/hand.ts');
  const {TS}=await ssr.ssrLoadModule('/src/core/tutscene.ts');
  scripts=TS.scenes.map(x=>x.id);
  const make=(seen,day)=>{
    const s=newStoryGame(12345);
    act.tut.gender(s,'f');act.tut.choose(s,'d1.pro-b','nerve');act.tut.finishPrologue(s);
    beginWeek08(s,F);
    act.t4.next(s);act.tut.nameManager(s,'한결');act.t4.done(s,false);act.t4.nameGroup(s,'루멘');
    act.tut.done(s,'d1.named');act.tut.choose(s,'d1.greet','B');act.t4.done(s,false);ensureHand(s,R);
    s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';s.mode='active';s.calendar={comebacks:[],day0Weekday:0};
    s.book.seen=seen;
    return s;
  };
  const many=['d1.pro-a','d1.door','d1.call','d1.meet','d2.office','d2.practice','d3.files','d4.pulse','d5.fan'].map((id,i)=>({id,day:i*3}));
  // 첫 주 초반: 두 장면의 새 그림이 똑같고(넷 연습) 첫 연습 칸까지 셋. 폭이 넘쳐 첫 칸이 조각으로 남던 상태
  const early=make([{id:'d1.pro-a',day:0},{id:'d3.none',day:1}],1);
  early.firstTakes=Object.fromEntries(early.members.map(m=>[m.id,{promotions:[],practice:{day:1,minute:600,task:'train_vocal',event:'x'}}]));
  saves={early:serialize(early),first:serialize(make([{id:'d1.pro-a',day:0},{id:'d1.pro-b',day:0}],3)),weeks:serialize(make(many,32))};
}finally{await ssr.close()}

const server=await createServer({server:{host:'127.0.0.1',port:5197}});
await server.listen();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
try{
  for(const [width,height] of [[568,320],[844,390],[852,393],[1363,768]]){
    for(const [name,save] of Object.entries(saves)){
      const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      p.setDefaultTimeout(20000);
      if(width===852){const c=await p.context().newCDPSession(p);await c.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:59,right:59,bottom:21,top:0}})}
      await p.addInitScript(s=>{if(window===top&&!sessionStorage.getItem('seeded')){localStorage.clear();localStorage.setItem('debut-save',s);sessionStorage.setItem('seeded','1')}},save);
      await p.goto(server.resolvedUrls.local[0],{timeout:90000});
      const g=p.frameLocator('iframe[title=DEBUT]');
      await g.locator('.mtabs').waitFor({timeout:90000});
      // 시험용 날짜라 첫 주 안내 창이 뜨면 치움
      await g.locator('body').evaluate(b=>b.querySelectorAll('dialog[open]').forEach(d=>{d.close();d.remove()}));
      await g.locator('.mtabs button',{hasText:'TEAM'}).tap();
      await g.locator('.pane-me .nb-tabs').getByRole('tab',{name:'지나온 길'}).tap();
      await g.locator('.rw-tile').first().waitFor();
      const check=()=>g.locator('.pane-me').evaluate(pane=>{
        const out=[],box=pane.getBoundingClientRect();
        for(const b of pane.querySelectorAll('.rw button, .nb-tabs button, .tm-gear')){
          if(!b.checkVisibility({visibilityProperty:true})||b.closest('[inert]'))continue;
          const r=b.getBoundingClientRect();
          if(r.width<43.5&&!b.closest('.rw-dots')||r.height<43.5)out.push('작음 '+(b.getAttribute('aria-label')||b.textContent)+' '+Math.round(r.width)+'x'+Math.round(r.height));
          if(!b.closest('.rw-scroll, .rw-sheetbody, .rw-side')&&(r.right>box.right+1||r.left<box.left-1))out.push('밖 '+b.textContent);
        }
        for(const e of pane.querySelectorAll('.rw-head h2, .rw-head button, .rw-label, .rw-side h3'))if(e.scrollWidth>e.clientWidth+1)out.push('잘림 '+e.textContent);
        const tabs=pane.querySelector('.nb-tabs').getBoundingClientRect();
        for(const e of pane.querySelectorAll('.rw-head>*')){const r=e.getBoundingClientRect();if(r.right>tabs.left&&r.top<tabs.bottom)out.push('겹침 '+e.textContent)}
        return out;
      });
      assert.deepEqual(await check(),[],width+' '+name+' 벽');
      if(name==='early'){
        const wall=await g.locator('.rw-scroll').evaluate(e=>({over:e.scrollWidth-e.clientWidth,n:e.querySelectorAll('.rw-col:not(.rw-tail) .rw-tile').length,art:[...e.querySelectorAll('.rw-tile>img')].map(i=>i.getAttribute('src'))}));
        assert.equal(wall.n,3);assert(wall.over<=1,width+' 셋 이하인데 옆으로 넘침 '+wall.over);
        assert.equal(new Set(wall.art).size,wall.art.length,width+' 같은 그림이 두 번 '+wall.art);
      }
      // 못 본 장면: 화면 글 · DOM에 id가 없음
      const seen=new Set(JSON.parse(await p.evaluate(()=>localStorage.getItem('debut-save'))).book.seen.map(x=>x.id));
      assert(seen.size>0);
      const html=await g.locator('.pane-me').innerHTML();
      for(const id of scripts)if(!seen.has(id))assert(!new RegExp('(?<![\\w.-])'+id.replaceAll('.','\\.')+'(?![\\w.-])').test(html),'못 본 장면 '+id);
      await g.locator('.rw-tile[data-kind=scene]').first().tap();
      await g.locator('.rw-play').waitFor();
      assert.deepEqual(await check(),[],width+' '+name+' 크게');
      // 다시 보기 장면은 아래 메뉴까지 덮음
      await g.locator('.rw-play').tap();
      await g.locator('.vn').waitFor();
      assert(await g.locator('.vn').evaluate(v=>v.contains(document.elementFromPoint(innerWidth/2,innerHeight-12))),width+' 장면이 메뉴에 가림');
      await g.locator('.vn').evaluate(()=>history.back());
      await g.locator('.vn').waitFor({state:'detached'});
      if(!await g.locator('.rw-back').count())await g.locator('.rw-tile[data-kind=scene]').first().tap();
      await g.locator('.rw-back').tap();
      await g.locator('.rw-big').waitFor({state:'detached'});
      assert.deepEqual(errors,[]);
      console.log(width,height,name,'OK');
      await p.close();
    }
  }
}finally{await browser.close();await server.close()}

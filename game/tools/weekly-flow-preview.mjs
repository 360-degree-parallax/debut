// From game/ with Playwright installed. No test data in the shipping entry point.
import {createServer} from 'vite';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const server=await createServer({server:{port:5623,strictPort:true},plugins:[{
  name:'week-preview',
  resolveId(id){if(id==='/mock-app.js')return id},
  load(id){if(id==='/mock-app.js')return "export {h,render} from 'preact'"},
  configureServer(v){v.middlewares.use('/sample',(_,res)=>{
    res.setHeader('Content-Type','text/html');
    res.end('<meta name="viewport" content="width=device-width"><div id="app"></div>');
  })}
}]});
await server.listen();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try {
  const page=await browser.newPage({viewport:{width:390,height:844}});
  page.on('pageerror',e=>{throw e});
  await page.goto('http://localhost:5623/sample');
  await page.evaluate(async()=>{
    const {h,render}=await import('/mock-app.js');
    await import('/src/ui/css-order.ts');
    await import('/src/ui/style.css');
    await import('/src/ui/tokens.css');
    await import('/src/ui/uxui.css');
    await import('/src/ui/ux-small.css');
    const {newStoryGame,act,R}=await import('/src/game.ts');
    const {ensureFeed}=await import('/src/core/feed.ts');
    const {ensureHand}=await import('/src/core/hand.ts');
    const {draft,routine,solo,rest}=await import('/src/core/studio.ts');
    const {WeekSheet,WeekStrip,FocusChoice}=await import('/src/ui/WeeklyFlow.tsx');
    const {scheduleFocus}=await import('/src/core/week-choice.ts');
    const s=newStoryGame(3);
    act.nameCompany(s,'시험');act.prologue(s,'시험','f','nerve');act.t4.done(s,true);
    act.t4.nameGroup(s,'시험');act.t4.done(s,false);
    s.firstWeek08={personal:[]};s.day=44;s.hand=null;s.phase='morning';s.minute=480;
    s.calendar={comebacks:[],day0Weekday:0};
    ensureHand(s,R);
    s.studio=draft(s,R);
    const job={task:'train_joint',approach:'order',members:['T01','T02']};
    s.studio.jobs=[job,{...solo('T01'),half:'pm'}];
    s.studio.calendar={0:routine(),1:solo('T03'),3:routine(),4:rest()};
    s.studio.afternoons={0:solo('T20'),1:rest(),3:solo('T02')};
    s.hand.cards=[{uid:'demo',task:'field_shoot',kind:'chance',expires:s.day,members:[],reason:'',day:s.day,approach:null}];
    ensureFeed(s,R).tasks=[{uid:'demo-review',member:'T01',kind:'draft',status:'open',item:40,day:s.day,chosen:null}];
    const root=document.getElementById('app');
    const show=(which)=>{
      window.scene=which;
      const attrs={s,run:fn=>{fn(s);show('strip')},open:()=>show('week'),close:()=>show('strip'),review:()=>show('review')};
      render(which==='focus'?h(FocusChoice,attrs):h('div',{style:'padding:14px;background:#f5f5f7;height:100%'},[
        h(WeekStrip,attrs),which==='week'&&h(WeekSheet,attrs)
      ]),root);
    };
    window.testFocus=()=>{
      s.feed.tasks=[];s.incidents=[];s.phase='running';s.studio.started=s.day;
      s.running={startedAt:480,endsAt:660,order:{...job,uid:'test'}};
      scheduleFocus(s,R);s.minute=510;
      show('focus');
    };
    show('strip');
  });
  await page.locator('.wf-strip').click();
  for(const width of [320,375,390,430,768,1363]){
    await page.setViewportSize({width,height:width===320?568:844});
    assert.equal(await page.locator('.wf-line').count(),2);
    assert(await page.locator('.wf-sheet').evaluate(el=>el.scrollWidth<=el.clientWidth&&el.getBoundingClientRect().bottom<=innerHeight+1));
    if(width===390)await page.screenshot({path:'/tmp/week-preview.png'});
  }
  await page.locator('button.wf-line').click();
  assert.equal(await page.evaluate(()=>window.scene),'review');
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>window.testFocus());
  await page.locator('.wf-focus').waitFor({timeout:3000});
  await page.locator('.wf-focus button').last().click();
  assert.equal(await page.evaluate(()=>window.scene),'strip');
  console.log('6 widths, review link, focus OK');
}finally{await browser.close();await server.close()}

// DEC-226 금요일 퇴근길: 「퇴근」 → 네 장면 → 「주말로」. 새로고침 · 연타 · 작은 화면. 실행(game/에서): node tests/friday-bye.mjs  (화면 저장: SHOT_DIR=폴더)
import {createRequire} from 'node:module';
import {execSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createServer} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),execSync('npm root -g').toString().trim()+'/..']}));
const dir=process.env.SHOT_DIR;
if(dir)mkdirSync(dir,{recursive:true});
const server=await createServer({server:{host:'127.0.0.1',port:Number(process.env.PORT||5281)}});
await server.listen();
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const p=await browser.newPage({viewport:{width:993,height:459},reducedMotion:process.env.MOTION?'no-preference':'reduce'});
  const errors=[],missing=[];p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)missing.push(r.url())});
  p.setDefaultTimeout(15000);
  const url=new URL('?dev&layoutProbe&freeze&seed=12345',server.resolvedUrls.local[0]).href;
  await p.addInitScript(()=>{const v=sessionStorage.getItem('seed-save');if(v){sessionStorage.removeItem('seed-save');localStorage.setItem('debut-save',v)}});
  await p.goto(url,{timeout:90000});
  await p.locator('.start-photo').waitFor({timeout:90000});
  const hide=()=>p.addStyleTag({content:'html body .devdock.devdock.devdock,html body .devdock.devdock.devdock *{display:none!important;visibility:hidden!important}'});
  const reload=async()=>{await p.reload({timeout:90000});await hide();await p.locator('.mtabs').waitFor({state:'attached'})};
  // 11주차 월요일을 실제로 돌린 뒤 금요일 밤으로. stay = 이번 주에 남는 장면이 나옴
  async function start(stay){
    await p.evaluate(async stay=>{
      const {act,newStoryGame,R}=await import('/src/game.ts');
      const {serialize}=await import('/src/core/save.ts');
      const {ensureHand}=await import('/src/core/hand.ts');
      const {ensureFeed}=await import('/src/core/feed.ts');
      const {draft}=await import('/src/core/studio.ts');
      const {assignBlock}=await import('/src/core/week-blocks.ts');
      const {confirmWeek}=await import('/src/core/week-plan.ts');
      const s=newStoryGame(3);
      act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'OVERTIME');act.t4.done(s,false);
      s.day=77;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';
      s.calendar={comebacks:[],day0Weekday:0};s.firstWeek08={personal:[],free:true};
      ensureHand(s,R);
      let w=draft(s,R);
      for(const [b,id] of ['live','live'].entries())w=assignBlock(s,w,R,b,id).next;
      s.studio=w;confirmWeek(s,draft(s,R),R,{daily:true});
      s.chat=null;s.incidents=[];
      act.week.run(s);
      s.day=81;s.dayFlow.day=81;s.phase='night';s.minute=1260;
      ensureFeed(s,R).tasks=[];s.chat=null;s.incidents=[];s.results=[];
      for(const e of s.opening?.evals??[])e.seen=true;
      if(s.team){s.team.roleOpen=false;s.team.meeting=null}
      s.checkpoint={day:86,name:'월말 평가',done:false,result:null};
      if(stay)s.fridayBye={week:10,day:74,at:0,byes:[],first:9,used:[],stories:[],done:true};
      localStorage.clear();
      sessionStorage.setItem('seed-save',serialize(s));
    },stay);
    await reload();
  }
  const saved=()=>p.evaluate(()=>{window.dispatchEvent(new Event('pagehide'));return JSON.parse(localStorage.getItem('debut-save'))});
  const shot=async name=>{if(!dir)return;await p.evaluate(async()=>{await document.fonts.ready});await p.waitForTimeout(700);await p.screenshot({path:`${dir}/${name}.png`,animations:'disabled'})};
  const size=async(w,h,safe=0)=>{await p.setViewportSize({width:w,height:h});await p.evaluate(v=>{for(const k of ['--game-left','--game-right'])document.documentElement.style.setProperty(k,v)},safe?safe+'px':'');await p.waitForTimeout(250)};
  // 글자 16px · 누름 44px · 화면 밖 · 겹침
  const sane=async label=>{
    const bad=await p.locator('.fb').evaluate(el=>{
      const out=[],W=innerWidth,H=innerHeight;
      const texts=[...el.querySelectorAll('.fb-safe :is(p,b,h2,small,em,dt,dd,button)')].filter(x=>[...x.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||x.querySelector(':scope>span'));
      for(const x of texts){const r=x.getBoundingClientRect(),f=parseFloat(getComputedStyle(x).fontSize);
        if(!r.width)continue;
        if(f<16)out.push('작은 글자 '+x.textContent+' '+f);
        if(r.left<-.5||r.right>W+.5||r.top<-.5||r.bottom>H+.5)out.push('화면 밖 '+x.textContent)}
      for(const b of el.querySelectorAll('button')){const r=b.getBoundingClientRect();if(r.height<43.5||r.width<43.5||r.right>W+.5||r.bottom>H+.5)out.push('단추 '+b.textContent+' '+Math.round(r.width)+'x'+Math.round(r.height))}
      const box=q=>[...el.querySelectorAll(q)].map(x=>[x.textContent,x.getBoundingClientRect()]).filter(x=>x[1].width&&x[1].height);
      const groups=[['.fb-name','.fb-when','.fb-lines','.fb-gain','.fb-next'],['.fb-title','.fb-lines','.fb-options'],['.fb-done','.fb-label','.fb-num','.fb-mission','.fb-slide'],['.fb-note','.fb-go']];
      for(const g of groups){const all=g.flatMap(q=>box(q).map(x=>[q,...x]));
        for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){const [qa,a,r]=all[i],[qb,c,t]=all[j];if(qa===qb)continue;
          const w=Math.min(r.right,t.right)-Math.max(r.left,t.left),h=Math.min(r.bottom,t.bottom)-Math.max(r.top,t.top);
          if(w>2&&h>2)out.push(`겹침 ${qa}(${a}) / ${qb}(${c}) ${Math.round(w)}x${Math.round(h)}`)}}
      const bar=el.querySelector('.fb-bar.bottom')?.getBoundingClientRect();
      const next=el.querySelector('.fb-next')?.getBoundingClientRect();
      if(bar&&next&&next.bottom>bar.top+1)out.push('다음 차례가 아래 띠에 가림');
      return out;
    });
    assert.deepEqual(bad,[],label);
  };
  const SIZES=[[993,459],[568,320],[844,390,62],[720,406]];
  async function look(name){
    for(const [w,h,safe] of SIZES){await size(w,h,safe);await shot(`${name}-${w}x${h}`);await sane(`${name} ${w}x${h}`)}
    await size(993,459);
  }
  const fb=p.locator('.fb');
  const scene=()=>fb.getAttribute('data-scene');

  for(const stay of [false,true]){
    await start(stay);
    assert.equal((await p.locator('.df-go').innerText()).replace(/\s*→/,''),'퇴근');
    assert.equal(await p.locator('.df-cuts').count(),0);
    assert.equal(await p.locator('.df-lights,.df-foot>*').count()>0,true);
    if(!stay)await shot('friday-day-993x459');
    await p.locator('.df-go').click();
    if(await p.locator('.end-day').count())await p.locator('.end-day button').last().click();
    await fb.waitFor();
    const n=stay?3:4;
    for(let i=0;i<n;i++){
      await p.waitForTimeout(350);
      assert.equal(await scene(),'bye');
      const member=await p.locator('.fb-one').getAttribute('data-member');
      if(i===0)await look(stay?'bye-s':'bye');
      else{await shot(`${stay?'bye-s':'bye'}${i}-993x459`);await size(568,320);await shot(`${stay?'bye-s':'bye'}${i}-568x320`);await sane('bye '+i+' 568');await size(993,459)}
      if(i===1){
        const before=(await saved()).fridayBye;
        await reload();await fb.waitFor();await p.waitForTimeout(350);
        assert.deepEqual((await saved()).fridayBye,before,'새로고침해도 같은 자리');
        assert.equal(await p.locator('.fb-one').getAttribute('data-member'),member);
      }
      // 연타: 한 칸만
      await p.locator('.fb-one').click({position:{x:300,y:200}});
      await p.mouse.click(300,200);await p.mouse.click(300,200);
      await p.waitForTimeout(500);
      assert.equal((await saved()).fridayBye.at,i+1,'연타는 한 칸');
    }
    if(stay){
      await p.waitForTimeout(400);
      assert.equal(await scene(),'stay');
      await look('stay');
      await p.locator('.fb-option').nth(1).hover();await shot('stay-hover-993x459');
      const before=(await saved()).rel.mgr;
      await p.waitForTimeout(400);
      await p.locator('.fb-option').first().dblclick();
      // 관계 연출(DEC-195 부품)이 퇴근길 위에 보임
      await p.locator('.result-rel').waitFor();
      await p.waitForTimeout(500);
      if(dir)await p.screenshot({path:`${dir}/stay-fx-993x459.png`});
      assert.ok(await p.evaluate(()=>!!document.elementFromPoint(500,230)?.closest('.result-rel')),'연출이 위에 있음');
      await p.locator('.result-rel').waitFor({state:'detached'});
      const after=(await saved()).rel.mgr;
      assert.notDeepEqual(after,before);
      await look('stay-answer');
      await p.waitForTimeout(500);
      await p.locator('.fb-stay').click({position:{x:300,y:200}});
    }
    await p.waitForTimeout(500);
    assert.equal(await scene(),'lights');
    await p.waitForTimeout(600);
    await look(stay?'lights-s':'lights');
    const knob=await p.locator('.fb-knob').boundingBox(),track=await p.locator('.fb-slide').boundingBox();
    // 덜 밀고 놓으면 되돌아옴
    await p.mouse.move(knob.x+knob.width/2,knob.y+knob.height/2);await p.mouse.down();
    await p.mouse.move(knob.x+track.width*.45,knob.y+knob.height/2,{steps:6});
    await shot('lights-drag-993x459');
    await p.mouse.up();await p.waitForTimeout(600);
    assert.equal(await p.locator('.fb-slide').getAttribute('aria-valuenow'),'0');
    assert.equal(await scene(),'lights');
    if(stay){await p.locator('.fb-slide').focus();await p.keyboard.press('ArrowRight');assert.equal(await p.locator('.fb-slide').getAttribute('aria-valuenow'),'25');await p.keyboard.press('ArrowLeft');await p.keyboard.press('Enter')}
    else await p.locator('.fb-knob').click({force:true});
    await p.locator('.fb-memo').waitFor();
    await p.waitForTimeout(400);
    await look(stay?'memo-s':'memo');
    await p.locator('.fb-go').dblclick();
    await p.waitForTimeout(1500);
    const end=await saved();
    assert.equal(end.fridayBye.done,true);
    assert.ok(end.day>81,'토요일로 넘어감: '+end.day);
    assert.equal(await fb.count(),0);
  }
  assert.deepEqual(errors,[],'화면 오류');
  assert.deepEqual(missing,[],'못 받은 파일');
  console.log('friday-bye 화면 검사 통과');
} finally {
  await browser?.close();
  await server.close();
}

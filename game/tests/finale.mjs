// DEC-222 마무리 화면: 1주년 → 졸업 날 → 마지막 무대 → 끝을 갈래마다 눌러 끝까지. 화면 밖 · 겹친 단추 · 그림 404 · 자리글 검사.
// 게임 루트에서 npm run build 후 CHROMIUM_PATH=... node tests/finale.mjs   (SHOTS=폴더면 993×459 · 568×320 그림)
import {createRequire} from 'node:module';
import {execSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {createServer,preview} from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),execSync('npm root -g').toString().trim()+'/..']}));

const SHOTS=process.env.SHOTS;
const ssr=await createServer({optimizeDeps:{noDiscovery:true},server:{middlewareMode:true,hmr:false},appType:'custom'});
let cases;
try{
  const {newGame}=await ssr.ssrLoadModule('/src/core/setup.ts');
  const {RULES:R,TEST_FIXTURE:F}=await ssr.ssrLoadModule('/src/core/config.ts');
  const {closeLevelDay,recordPerformance}=await ssr.ssrLoadModule('/src/core/group-level.ts');
  const make=(ids=['T01','T02','T03','T20'])=>{const s=newGame(12345,ids,R,F);s.company.debutDay=0;s.firstWeek08={personal:[],practiceAnswer:'no'};return s};
  const year=(rich,ids)=>{const s=make(ids);s.day=12*R.idol.monthDays;
    s.annual={day:s.day,name:s.group.name,net:rich?48200:null,best:rich?1:null,firsts:[],prizes:rich?['연말 시상식 · 신인상']:[],read:false};
    if(rich)s.firstTakes=Object.fromEntries(s.members.map(m=>[m.id,{practice:{day:8,event:'p',minute:600,task:'train_solo'},stage:{day:120,event:'s',minute:700,task:'act_showcase'},promotions:[{day:150,skill:'vocal',before:19,after:21}]}]));
    return s};
  const grad=(venue,{rich=true,ids}={})=>{const s=make(ids);
    for(s.day=0;s.day<24*R.idol.monthDays;s.day++){if(venue==='large')recordPerformance(s,R,'great');closeLevelDay(s,R)}
    if(rich){
      s.book={todos:[],notes:[],seen:[{id:'d1.door',day:0},{id:'d1.call',day:0}]};
      s.opening={stage:'done',step:0,extensions:0,pools:{},offers:[],checkpoints:[],...(s.opening??{}),evals:[],t4:{flags:{'main:w12':'1','answer:seat':'0'}}};
      s.annual={day:336,name:s.group.name,net:100,best:1,firsts:[],prizes:[],read:true};
      s.activity={...(s.activity??{}),records:[],ranks:[{day:200,rank:1,win:true,nominee:true}],awards:[]};
      s.processed.push('d90:care_dinner.routine::1');
    }
    return s};
  cases={year:{rich:year(true),empty:year(false),left:year(true,['T01','T03','T20'])},
    grad:{'small-seat':grad('small'),'large-wing':grad('large'),few:grad('small',{rich:false}),left:grad('small',{ids:['T01','T02','T03']})}};
  // 저장을 손으로 만든 칸(activity 등)이 게임을 깨지 않도록 실제 모양을 빌림
  const {ensureActivity}=await ssr.ssrLoadModule('/src/core/activity.ts');
  for(const s of Object.values(cases.grad))if(s.activity){const ranks=s.activity.ranks;delete s.activity;ensureActivity(s,R).ranks=ranks}
}finally{await ssr.close()}

const server=await preview({preview:{host:'127.0.0.1',port:5499,strictPort:false}});
const url=server.resolvedUrls.local[0]+'?dev';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const bad=[];
let shot=0;
async function open(s,width,height){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:SHOTS&&width<1000?2:1});
  p.setDefaultTimeout(12000);
  p.on('pageerror',e=>bad.push(e.message+' '+(e.stack??'').slice(0,600)));
  p.on('response',r=>{if(r.status()>=400)bad.push(r.status()+' '+r.url())});
  await p.addInitScript(seed=>{if(window===top&&!localStorage.getItem('debut-save'))localStorage.setItem('debut-save',JSON.stringify(seed))},s);
  await p.goto(url);
  return p;
}
function tools(p,name,width){
  const f=p.frameLocator('iframe');
  const see=async id=>{
    await f.locator(`[data-finale=${id}]`).waitFor();
    await p.waitForTimeout(350); // 그림 · 연타 잠금
    const errs=await f.locator(`[data-finale=${id}]`).evaluate(root=>{
      const out=[];
      for(const b of root.querySelectorAll('button')){
        const r=b.getBoundingClientRect();
        if(!r.width)continue;
        const name=(b.textContent||b.getAttribute('aria-label')||'').trim().slice(0,20);
        if(r.x<-1||r.y<-1||r.right>innerWidth+1||r.bottom>innerHeight+1)out.push('화면 밖 단추 '+name);
        const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
        if(!root.querySelector('.fn-detail')&&hit!==b&&!b.contains(hit))out.push('가려진 단추 '+name);
      }
      for(const e of root.querySelectorAll('p,h2,b,span')){
        if(e.children.length||!e.textContent.trim())continue;
        const r=e.getBoundingClientRect();
        if(r.width&&(r.right>innerWidth+1||r.bottom>innerHeight+1||r.x<-1||r.y<-1))out.push('화면 밖 글 '+e.textContent.slice(0,20));
      }
      if(root.textContent.includes('자리글'))out.push('자리글');
      return out;
    });
    assert.deepEqual(errs,[],name+' '+id+' '+width);
    if(SHOTS){mkdirSync(SHOTS,{recursive:true});await p.screenshot({path:`${SHOTS}/${name}-${id}-${width}.png`});shot++}
  };
  return {f,see,tap:sel=>f.locator(sel).first().tap(),save:()=>p.evaluate(()=>JSON.parse(localStorage.getItem('debut-save')))};
}
const SIZES=(process.env.SIZES??'993x459,568x320').split(',').map(x=>x.split('x').map(Number));
try{
  for(const [width,height] of SIZES){
    for(const [name,s] of Object.entries(cases.year)){
      const p=await open(s,width,height),{f,see,tap,save}=tools(p,'year-'+name,width);
      await see('street');
      assert.equal(await f.locator('[data-place]').getAttribute('data-place'),name==='empty'?'cup':'street');
      if(name==='empty')assert.equal(await f.locator('.fn-yearlines p').count(),1,'없는 값의 줄');
      await tap('[data-finale=street] .fn-cta');
      await see('days');
      await p.reload();
      await see('days');
      const ids=s.members.map(m=>m.id);
      assert.equal(await f.locator('[data-face]').count(),ids.length);
      await tap(`[data-face=${ids[0]}]`);
      assert.equal(await f.locator('.fn-half.today img').count(),1,'한 명만 크게');
      if(SHOTS){await p.waitForTimeout(300);await p.screenshot({path:`${SHOTS}/year-${name}-one-${width}.png`})}
      const handle=f.locator('.fn-handle'),value=async()=>Number(await handle.getAttribute('aria-valuenow'));
      await handle.focus();await handle.press('ArrowRight');assert.equal(await value(),60);
      await handle.press('Enter');assert.equal(await value(),15);
      await handle.press('Enter');assert.equal(await value(),50);
      await f.locator('.fn-compare').tap({position:{x:(await f.locator('.fn-compare').boundingBox()).width*.3,y:40}});
      assert.ok(Math.abs(await value()-30)<4,'누른 자리로 '+await value());
      await handle.press('Enter');await handle.press('Enter');
      await tap('[data-finale=days] [data-all]');
      assert.equal(await f.locator('.fn-half.today img').count(),ids.length,'다 같이');
      await tap('[data-finale=days] .fn-cta');
      await p.waitForFunction(()=>JSON.parse(localStorage.getItem('debut-save')).annual.read);
      assert.equal(await f.locator('[data-finale]').count(),0);
      await p.close();
      console.log(width,height,'year',name,'OK');
    }
    for(const [name,s] of Object.entries(cases.grad)){
      const p=await open(s,width,height),{f,see,tap,save}=tools(p,'grad-'+name,width);
      const four=s.members.length===4,seat=name==='large-wing'?'wing':'seat';
      await see('road');
      const cards=await f.locator('[data-road]').evaluateAll(a=>a.map(x=>x.dataset.road));
      if(name==='few')assert.deepEqual(cards,['debut','today']);
      else assert.ok(cards.length===5&&cards.at(-1)==='today'&&cards.includes('scene')&&cards.includes('win'),cards.join());
      await tap('[data-road=debut]');
      await f.locator('.fn-detail').waitFor();
      await tap('.fn-detail .fn-ghost');
      if(cards.includes('scene')){
        await tap('[data-road=scene]');
        await f.locator('.fn-road .vn').waitFor();
        await f.locator('.fn-road .vn button',{hasText:'닫기'}).tap();
        await f.locator('.fn-road .vn').waitFor({state:'detached'});
      }
      await tap('[data-finale=road] .fn-cta');
      if(four){
        await f.locator('.one-song .vn-skip').tap();
        await see('ticket');
        await p.reload();
        await see('ticket');
        await tap(`[data-position=${seat}]`);
        await f.locator(`.one-song[data-song=${seat}]`).waitFor();
        await p.waitForTimeout(400);
        // 객석: 「객석 안으로 들어가고 나서야」부터 객석 화면(그 전은 아직 무대 옆)
        assert.equal(await f.locator('.one-song .fn-scenery').count(),0);
        if(seat==='seat'){
          for(let i=0;i<5;i++){await f.locator('.one-song .sl-text').tap();await p.waitForTimeout(250)}
          assert.equal(await f.locator('.one-song .fn-scenery').count(),1);
        }
        if(SHOTS){await p.screenshot({path:`${SHOTS}/grad-${name}-body-${width}.png`});}
        await f.locator('.one-song .vn-skip').tap();
        await f.locator('.one-song .sl-text').tap();
      }else{
        await see('stage');
        await tap('[data-finale=stage] .fn-cta');
      }
      await see('photo');
      assert.equal(await f.locator('[data-finale=photo] .fn-print img[data-member]').count(),s.members.length);
      await p.reload();
      const pick=name==='few'?'shoot':'together';
      await see('photo');
      await tap(`[data-photo=${pick}]`);
      await see('date');
      assert.equal(await f.locator('[data-seen]').getAttribute('data-seen'),name==='few'?'none':'broadcast');
      assert.ok(await f.locator('.fn-bubble').count()===3);
      assert.equal((await save()).groupLevel.graduation,undefined,'아직 비워 두기 전');
      await tap('[data-finale=date] .fn-cta');
      await p.waitForFunction(()=>JSON.parse(localStorage.getItem('debut-save')).groupLevel?.graduation);
      const done=await save();
      assert.equal(done.groupLevel.graduation.venue,name==='large-wing'?'large':'small');
      assert.equal(done.finale.photo,pick);
      assert.equal(done.day,s.day);
      if(four)assert.equal(done.oneSong.seat,seat);else assert.equal(done.oneSong,undefined);
      await p.reload();
      await f.locator('#app').waitFor();
      await p.waitForTimeout(500);
      assert.equal(await f.locator('.fn').count(),0);
      await p.close();
      console.log(width,height,'grad',name,'OK');
    }
  }
  assert.deepEqual(bad,[]);
  console.log('finale OK',shot?shot+' shots':'');
}finally{await browser.close();await server.close()}

// DEC-233 빈 화면 세 곳: 비었을 때 · 하나 있을 때 · 단추가 가는 곳. 사용: node tests/empty-preview.mjs
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {execSync} from 'node:child_process';
const root=new URL('..',import.meta.url).pathname;
const rq=createRequire(root+'package.json');
const {createServer}=await import(rq.resolve('vite'));
const {chromium}=rq(rq.resolve('playwright',{paths:[root,execSync('npm root -g').toString().trim()+'/..']}));
const server=await createServer({root,server:{host:'127.0.0.1',port:0,hmr:false}});await server.listen();
const url=new URL('?dev&layoutProbe&freeze&seed=12345',server.resolvedUrls.local[0]).href;
const browser=await chromium.launch();
const errors=[];
async function open(filled,[width,height]){
  const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
  const p=await ctx.newPage();p.setDefaultTimeout(15000);
  p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()===404)errors.push('404 '+r.url())});
  await p.goto(url,{timeout:90000});await p.waitForTimeout(600);
  await p.evaluate(async(filled)=>{
    localStorage.clear();
    const {act,newStoryGame,enterMain}=await import('/src/game.ts');
    const {serialize}=await import('/src/core/save.ts');
    const s=newStoryGame(123);
    act.prologue(s,'하늘','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'루멘');act.t4.done(s,false);
    enterMain(s);s.day=8;s.phase='plan';s.minute=600;s.studio=null;
    s.book={seen:filled?[{id:'d1.door',day:0}]:[],done:[],notes:[]};
    localStorage.setItem('debut-save',serialize(s));
  },filled);
  await p.goto(url,{timeout:90000});await p.waitForTimeout(1500);
  await p.addStyleTag({content:'.devdock{display:none!important}'});
  return {p,ctx};
}
const tab=(p,name)=>p.locator('.mtabs button',{hasText:name});
const current=(p)=>p.locator('.mtabs button[aria-current]').innerText();
const toSaved=async p=>{await tab(p,'PULSE').click();await p.locator('[data-pulse-saved]').click()};
const toRoad=async p=>{await tab(p,'TEAM').click();await p.locator('.pane-me [role=tab]',{hasText:'지나온 길'}).click()};
const toScene=async p=>{await toRoad(p);await p.locator('[data-team-scripts]').click()};
/** 표시 글이 보이고, 예시는 누를 수 없으며, 누르는 자리는 44px 이상 */
async function preview(p,kind){
  const e=p.locator(`[data-empty=${kind}]`);await e.waitFor();
  assert.equal(await e.locator('.ep-tag').isVisible(),true,kind+' 표시 글');
  assert.equal(await e.locator('.ep-art').getAttribute('aria-hidden'),'true');
  assert.equal(await e.locator('.ep-art button, .ep-art a, .ep-art [tabindex]').count(),0);
  for(const b of await e.locator('button:visible').all()){const r=await b.boundingBox();assert.ok(r.width>=44&&r.height>=44,kind+' 누르는 자리 '+JSON.stringify(r))}
  return e;
}
try{
  for(const size of [[568,320],[993,459]]){
    {const {p,ctx}=await open(false,size);await toSaved(p);const e=await preview(p,'saved');
      // 관심 팬은 비어 있어도 갈 수 있고, 「모두」로 돌아오면 다시 미리 보기
      await e.locator('[data-empty-fans]').click();await p.locator('.pd-tabs').waitFor();
      await p.locator('.pd-tabs button',{hasText:'모두'}).click();await preview(p,'saved');
      await p.locator('[data-empty=saved] [data-empty-go]').click();
      await p.locator('.newspane .pu-layer').waitFor({state:'detached'});assert.match(await current(p),/PULSE/);
      // 책갈피 하나를 누르면 원래 화면
      await p.locator('.pu-stream .pu-mark').first().click();await p.locator('[data-pulse-saved]').click();
      await p.locator('.pd-wall').waitFor();assert.equal(await p.locator('[data-empty]').count(),0);await ctx.close()}
    for(const [kind,go] of [['road',toRoad],['scene',toScene]]){
      {const {p,ctx}=await open(false,size);await go(p);await preview(p,kind);
        if(kind==='road')for(const q of ['records','scripts','works'])assert.equal(await p.locator(`[data-team-${q}]`).isVisible(),true,q);
        await p.locator(`[data-empty=${kind}] [data-empty-go]`).click();
        await p.locator('.mtabs button[aria-current]',{hasText:'HOME'}).waitFor();await ctx.close()}
      {const {p,ctx}=await open(true,size);await go(p);await p.locator(kind==='road'?'[data-road="d1.door"]':'[data-replay="d1.door"]').first().waitFor();
        assert.equal(await p.locator('[data-empty]').count(),0);await ctx.close()}
    }
    console.log(size.join('x')+' 통과');
  }
  assert.deepEqual(errors,[]);
  console.log('빈 화면 통과');
}finally{await browser.close();await server.close()}

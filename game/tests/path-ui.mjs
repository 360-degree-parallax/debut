// 결말 화면: 마지막 질문 → 팀 결과 → 네 사람 → 나의 후일담 → 도감. 여섯 결말을 가로 여섯 크기에서 눌러 끝까지. 기록은 판정 함수에 값을 넣어 만든다(실제 플레이로 가는 길은 tests/endings.test.ts).
// 게임 루트에서 npm run build 후 node tests/path-ui.mjs   (SHOTS=폴더면 그림 · SIZES=568x320,1363x800 · ONLY=A2,X6)
import {createRequire} from 'node:module';
import {execSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {createServer,preview} from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),execSync('npm root -g').toString().trim()+'/..']}));
const {SHOTS}=process.env,cases={};
const ssr=await createServer({optimizeDeps:{noDiscovery:true},server:{middlewareMode:true,hmr:false},appType:'custom'});
let PATH;
try{
  const {debuted}=await ssr.ssrLoadModule('/src/dev/saves.ts'),{R,act}=await ssr.ssrLoadModule('/src/game.ts');
  const {gradStep,toStage,toPhoto,takePhoto}=await ssr.ssrLoadModule('/src/core/finale.ts'),P=await ssr.ssrLoadModule('/src/core/path.ts'),{END}=await ssr.ssrLoadModule('/src/core/path-judge.ts');
  const {judge,resolve}=await ssr.ssrLoadModule('/src/core/path-judge.ts'),{serialize}=await ssr.ssrLoadModule('/src/core/save.ts');
  PATH=END;
  const works=r=>r.need.flatMap(n=>n.work?[n.work]:n.tag?Object.keys(PATH.works).filter(w=>PATH.works[w].tag===n.tag).slice(0,n.min):[]);
  // 여섯 결말과, 갈래가 가장 많은 판(현장 · 제작 · 공연 기록)
  for(const r of [...PATH.results,{...PATH.results.find(x=>x.id==='X6'),many:['A2','B3']}]){
    const s=debuted(),p=P.pathOf(s);p.from=1;
    [...new Set([r,...(r.many??[]).map(id=>PATH.results.find(x=>x.id===id))].flatMap(works))].forEach((w,i)=>{const [ev,ans]=PATH.works[w].from[0].split('=');P.recordEvent(s,ev,ans);assert.ok(p.works[w],w);p.works[w].week=30+i*6});
    // 고를 것이 가장 많은 때를 본다: 네 분야를 모두 채운다
    for(const f of PATH.fields)for(let i=0;i<4;i++)p.sum[f.id+'.'+i]=f.need;
    s.company.debutDay=s.day-672;s.inbox=[];
    for(let i=0;i<9&&gradStep(s,R)!=='path';i++){const g=gradStep(s,R);if(g==='road')toStage(s,R);else if(g==='song')s.encoreOpen=false;else if(g==='stage')toPhoto(s,R);else if(g==='photo')takePhoto(s,R,'together');else throw Error(r.id+' '+g)}
    const key=r.group==='X'?r.id:r.group;assert.equal(resolve(s,key)?.id,r.id,r.id+' '+JSON.stringify(judge(s).out));
    cases[r.many?'many':r.id]={r,key,save:JSON.parse(serialize(s))};
  }
}finally{await ssr.close()}

const server=await preview({preview:{host:'127.0.0.1',port:5517,strictPort:false}}),url=server.resolvedUrls.local[0]+'?dev';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined}),bad=[];
const SIZES=(process.env.SIZES??'568x320,667x375,844x390,932x430,1024x768,1363x800').split(',').map(x=>x.split('x').map(Number)),ONLY=process.env.ONLY?.split(',');
async function play(id,width,height){
  const {r,key,save}=cases[id],ctx=await browser.newContext({viewport:{width,height},hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:SHOTS?2:1}),p=await ctx.newPage(),name=`${id} ${width}`;
  p.setDefaultTimeout(15000);p.on('pageerror',e=>bad.push(name+' '+e.message));p.on('response',x=>{if(x.status()>=400)bad.push(x.status()+' '+x.url())});
  await p.addInitScript(x=>{if(window===top&&!localStorage.getItem('debut-save'))localStorage.setItem('debut-save',JSON.stringify(x))},save);
  await p.goto(url);
  const f=p.frameLocator('iframe'),got=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('debut-save')));
  const shot=async n=>{if(SHOTS){mkdirSync(SHOTS,{recursive:true});await p.screenshot({path:`${SHOTS}/${id}-${n}-${width}.png`})}};
  /** 화면 밖 · 가려진 단추 · 상자 밖으로 넘친 글 · 바뀌지 않은 자리글 */
  const see=async(step,box=`[data-finale=${step}]`)=>{
    await f.locator(box).waitFor();await p.waitForTimeout(350);
    const errs=await f.locator(box).evaluate(root=>{const out=[],seen=e=>{for(let x=e.parentElement;x;x=x.parentElement){const o=getComputedStyle(x).overflowY;if(o==='auto'||o==='scroll')return x}};
      for(const b of root.querySelectorAll('button,p,h2,h3,b,small,li')){if(!b.textContent.trim())continue;const q=b.getBoundingClientRect(),roll=seen(b);if(!q.width)continue;
        const lim=roll?roll.getBoundingClientRect():{left:0,top:0,right:innerWidth,bottom:innerHeight},n=b.textContent.trim().slice(0,24);
        if(q.left<lim.left-1||q.right>lim.right+1||!roll&&(q.top<-1||q.bottom>innerHeight+1))out.push('화면 밖 '+n);
        if(b.matches('button')&&q.top>=lim.top&&q.bottom<=lim.bottom){const hit=document.elementFromPoint(q.x+q.width/2,q.y+q.height/2);if(hit!==b&&!b.contains(hit))out.push('가려진 단추 '+n);if(q.height<28)out.push('작은 단추 '+n+' '+q.height)}}
      if(/\{@?[\w가-힣:.]+\}|undefined|NaN|\[object/.test(root.textContent))out.push('자리글 '+root.textContent.match(/.{0,12}(\{@?[\w가-힣:.]+\}|undefined|NaN|\[object).{0,12}/)?.[0]);return out});
    assert.deepEqual(errs,[],name+' '+step);await shot(step);
  };
  await see('path');const all=await f.locator('[data-way]').evaluateAll(l=>l.map(x=>x.dataset.way));assert.ok(all.length>=2&&all.at(-1)==='-',name+' '+all);
  // 칸을 하나씩 넓혀 본다. 넓힌 칸은 하나뿐이고 보기만 해서는 굳지 않는다
  for(const w of [...all].reverse()){if(!await f.locator(`[data-way="${w}"].on`).count())await f.locator(`[data-way="${w}"] .pq-n`).tap();await f.locator(`[data-way="${w}"].on [data-fix]`).waitFor();assert.equal(await f.locator('.pq-p.on').count(),1);await see('path');if(w!==key&&w!=='-')continue;await shot('path'+(w==='-'?'-none':''))}
  assert.equal((await got()).path.end,undefined);
  if(!await f.locator(`[data-way="${key}"].on`).count())await f.locator(`[data-way="${key}"] .pq-n`).tap();await f.getByText(r.preview).waitFor();
  await p.reload();await see('path');assert.equal((await got()).path.end,undefined,'보기만 하면 굳지 않는다');
  if(!await f.locator(`[data-way="${key}"].on`).count())await f.locator(`[data-way="${key}"] .pq-n`).tap();await f.locator(`[data-way="${key}"].on`).waitFor();await p.waitForTimeout(350);await f.locator('[data-fix]').dblclick();
  await see('path-team');await f.locator('h2',{hasText:r.title}).waitFor();assert.equal((await got()).path.end.id,r.id);assert.equal((await got()).path.end.step,'team','두 번 눌러도 한 화면만');
  for(const next of ['path-four','path-mine','date']){await p.reload();await f.locator('[data-next]').waitFor();await p.waitForTimeout(350);await f.locator('[data-next]').dblclick();await see(next);if(next==='path-four'){const t=await f.locator('.pe-four p').allTextContents();assert.equal(t.length,4);assert.equal(new Set(t).size,4)}}
  await f.locator('.pe-open').tap();await see('album','.pe-album');assert.equal(await f.locator('[data-end].on').count(),1);assert.equal(await f.locator(`[data-end=${r.id}].on b`).textContent(),r.title);
  for(const li of await f.locator('[data-end] p').allTextContents())assert.ok(li.trim(),'빈 칸');
  await ctx.close();
}
try{
  const jobs=Object.keys(cases).filter(x=>!ONLY||ONLY.includes(x)).flatMap(id=>SIZES.map(z=>[id,...z])),errs=[];
  await Promise.all([...Array(3)].map(async()=>{for(let j;j=jobs.shift();)try{await play(...j);console.log(j.join(' '),'OK')}catch(e){errs.push(j.join(' ')+' '+String(e.message).slice(0,700))}}));
  assert.deepEqual([...errs,...bad],[]);console.log('path OK');
}finally{await browser.close();await server.close()}

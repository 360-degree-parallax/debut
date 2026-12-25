// 밤 HOME: 앞에 선 멤버의 말(한 줄 · 두 줄)이 바로 아래 활동 이름과 겹치지 않는지. 가로 여섯 크기 × PC · 터치.
// 얼굴 위에 자란 칸이 있는 밤과 없는 밤은 글 자리가 달라 둘 다 본다.
// 실행(game/에서): node tests/night-bubble.mjs [캡처 폴더]
import {createRequire} from 'node:module';
import {execSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {createServer} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),execSync('npm root -g').toString().trim()+'/..']}));
const shots=process.argv[2];
const SIZES=[[568,320],[667,375],[844,390],[932,430],[1024,768],[1363,800]];
// 안쪽이 1040인 화면은 말풍선이 넓어 두 줄이 되려면 더 길어야 함
const LINES=[[1,()=>'이제 갈게요'],[2,wide=>wide?'아 그렇구나... 알겠어요, 매니저님':'아 그렇구나... 알겠어요']];
const server=await createServer({server:{host:'127.0.0.1',port:5249}});
await server.listen();
const base=server.resolvedUrls.local[0];
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const make=await browser.newPage();
  await make.goto(base+'?layoutProbe&freeze&seed=3',{timeout:90000});
  await make.locator('iframe, .start-photo').first().waitFor({timeout:90000});
  // 첫 주 화요일 밤까지 진행한 저장
  const save=await make.evaluate(async()=>{
    const {act,newStoryGame,enterMain,R}=await import('/src/game.ts');
    const {serialize}=await import('/src/core/save.ts');
    const {draft}=await import('/src/core/studio.ts');
    const {assignBlock}=await import('/src/core/week-blocks.ts');
    const {confirmWeek,saveEdit}=await import('/src/core/week-plan.ts');
    const {declineCall}=await import('/src/core/chat.ts');
    const {tutPick}=await import('/src/core/tutscene.ts');
    const {incidentDef}=await import('/src/core/incidents.ts');
    const {answerWeekend,weekendInvite}=await import('/src/core/weekend.ts');
    const {dismissLightsCoach}=await import('/src/core/first-week-lights.ts');
    const s=newStoryGame(3);
    act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'OVERTIME');act.t4.done(s,true);enterMain(s);
    let plan=draft(s,R);
    for(const [b,a] of [[0,'live'],[1,'practice'],[2,'practice']])plan=assignBlock(s,plan,R,b,a).next;
    saveEdit(s,draft(s,R),plan,R);confirmWeek(s,s.studio,R,{daily:true});
    for(let i=0;i<300;i++){
      if(weekendInvite(s,R))answerWeekend(s,R,s.day,false);
      if(s.chat?.call)declineCall(s,R);
      for(const id of ['d1.leave','d1.dm','d1.group']){if(id==='d1.dm')act.tut.choose(s,id,'heart');act.tut.done(s,id);}
      for(let k=0;k<10;k++){const v=tutPick(s,R,s.phase==='night'?'night':'morning');if(!v)break;if(v.choice&&!v.choice.picked)act.tut.choose(s,v.id,v.choice.options[0].id);if(!act.tut.done(s,v.id))break;}
      for(const inc of s.incidents.filter(x=>x.status==='open'&&(x.blocking||s.phase==='running'||s.phase==='morning')))for(const o of incidentDef(inc.id).options)if(act.choose(s,inc.uid,o.id))break;
      if(s.chat?.call)declineCall(s,R);
      if(s.day===1&&s.phase==='night'){dismissLightsCoach(s);return serialize(s);} // 첫 주 강조가 화면을 끌어 움직이지 않게
      const day=s.day;
      act.week.run(s,d=>d<=1);
      if(s.day===day&&s.phase==='night'&&day<1)act.week.next(s,day);
    }
    throw Error('화요일 밤에 닿지 못함');
  });
  await make.close();
  // 실제 톡 하나가 말풍선에 뜨게 하고, 활동 이름은 짧은 것(글자가 가장 큼)으로. grow=false면 오늘 자란 실력을 지움
  const saveWith=(text,grow)=>{
    const json=JSON.parse(save),s=json.state??json,who=s.members[0].id;
    s.homeFront=who;s.chat.threads=[];
    s.inbox=[{id:'t:night-bubble',day:s.day,minute:1439,from:who,text,channel:'dm',read:true}];
    for(const c of s.results)if(c.day===s.day&&(c.work||c.slot)){c.title='그룹 연습';if(!grow)c.changes=[];}
    return JSON.stringify(json);
  };
  const bad=[];let seen=0;
  // 화면 크기마다 컨텍스트 하나를 두고 탭만 새로 열어 받은 파일을 다시 씀. 세 크기씩 함께 봄
  const queue=SIZES.flatMap(([w,h])=>[false,true].map(touch=>({w,h,touch})));
  const view=async({w,h,touch})=>{
  const ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
  for(const grow of [true,false])for(const [rows,say] of LINES){
    const text=say(!touch||w===932);
    const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(x=>{if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.setItem('debut-save',x)}},saveWith(text,grow));
    await p.goto(base+'?freeze',{timeout:90000});
    const outer=p.locator('iframe[title="DEBUT"]');await outer.waitFor({timeout:60000});
    const g=await (await outer.elementHandle()).contentFrame();
    await g.locator('.sun-night .sun-seq').first().waitFor({timeout:60000});
    await g.locator('dialog.fw1').waitFor({state:'detached',timeout:20000}); // 첫 주 「불이 켜졌어요」
    await g.evaluate(()=>document.fonts.ready);
    const r=await g.evaluate(()=>{
      const night=document.querySelector('.sun-night'),q=x=>[...night.querySelectorAll(x)];
      const box=e=>{const x=e.getBoundingClientRect();return {l:x.left,t:x.top,r:x.right,b:x.bottom}};
      const bubble=q('[data-sun-say]')[0],range=document.createRange();
      if(bubble)range.selectNodeContents(bubble.querySelector('span'));
      return {inner:innerWidth+'×'+innerHeight,grow:q('.day-grow').length>0,
        text:bubble?.querySelector('span').textContent,lines:new Set([...range.getClientRects()].map(x=>Math.round(x.top))).size,
        bubble:bubble&&box(bubble),seqs:q('.sun-seq').map(e=>({name:e.querySelector('b').textContent,...box(e)})),
        head:q('.sun-head,.sun-top>*').map(box),below:q('.sun-faces,.df-foot button,.sun-todo button').map(box)};
    });
    const at=`${w}×${h}${touch?' 터치':''}(안쪽 ${r.inner}) ${grow?'자란 밤':'자라지 않은 밤'} ${rows}줄`;
    const hit=(a,b)=>a.l<b.r-.5&&b.l<a.r-.5&&a.t<b.b-.5&&b.t<a.b-.5;
    if(shots)await p.screenshot({path:`${shots}/${w}x${h}${touch?'-touch':''}-${grow?'grow':'flat'}-${rows}.png`});
    if(process.env.DEBUG)console.log(at,'말풍선 아래',r.bubble?.b.toFixed(1),'활동 이름 위',r.seqs.map(q=>q.t.toFixed(1)).join(' '));
    seen++;
    if(errors.length)bad.push(`${at}: ${errors.join(' / ')}`);
    if(r.grow!==grow)bad.push(`${at}: 자란 칸 표시가 다름`);
    if(r.text!==text||r.lines!==rows)bad.push(`${at}: 말이 「${r.text}」 ${r.lines}줄로 보임`);
    if(r.seqs.length!==2)bad.push(`${at}: 활동 이름이 ${r.seqs.length}개`);
    if(r.bubble)for(const q of r.seqs)if(hit(r.bubble,q))bad.push(`${at}: 말풍선이 「${q.name}」과 ${(r.bubble.b-q.t).toFixed(1)}px 겹침`);
    if(r.bubble&&r.head.some(x=>hit(r.bubble,x)))bad.push(`${at}: 말풍선이 윗줄과 겹침`);
    for(const q of r.seqs)if(r.below.some(x=>hit(q,x)))bad.push(`${at}: 「${q.name}」이 아래 얼굴 · 단추와 겹침`);
    await p.close();
  }
  await ctx.close();
  };
  await Promise.all([0,1,2].map(async()=>{for(let v;(v=queue.shift());)await view(v);}));
  assert.equal(seen,SIZES.length*2*2*LINES.length,'본 화면 수');
  assert.deepEqual(bad,[],'밤 HOME 말풍선');
  console.log('night-bubble ok: '+seen);
} finally {await browser?.close();await server.close();}

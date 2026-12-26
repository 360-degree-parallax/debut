// 밤 HOME(DEC-378): 앞에 선 멤버의 말(한 줄 · 두 줄)이 왼쪽 네 줄 · 오른쪽 목록 · 윗줄 · 다음 날 단추와 겹치지 않는지. 가로 여섯 크기 × PC · 터치.
// 자란 값이 있는 밤과 없는 밤은 왼쪽 줄이 달라 둘 다 본다.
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
const LINES=[[1,'이제 갈게요'],[2,'아 그렇구나... 알겠어요, 매니저님. 내일 연습 끝나고 다시 올게요']];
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
    for(const c of s.results)if(c.day===s.day&&!grow)c.changes=[];
    if(grow)s.results.push({id:'night-grow',day:s.day,minute:s.minute,slot:'pm',title:'그룹 연습',approach:null,text:'',roll:null,relationNotes:[],changes:s.members.map((m,i)=>({label:m.name+' 댄스',by:9+i}))});
    return JSON.stringify(json);
  };
  const bad=[];let seen=0;
  // 화면 크기마다 컨텍스트 하나를 두고 탭만 새로 열어 받은 파일을 다시 씀. 세 크기씩 함께 봄
  const queue=SIZES.flatMap(([w,h])=>[false,true].map(touch=>({w,h,touch})));
  const view=async({w,h,touch})=>{
  const ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
  for(const grow of [true,false])for(const [rows,text] of LINES){
    const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(x=>{if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.setItem('debut-save',x)}},saveWith(text,grow));
    await p.goto(base+'?freeze',{timeout:90000});
    const outer=p.locator('iframe[title="DEBUT"]');await outer.waitFor({timeout:60000});
    const g=await (await outer.elementHandle()).contentFrame();
    await g.locator('.night-moon .nm-say').waitFor({timeout:60000});
    await g.locator('dialog.fw1').waitFor({state:'detached',timeout:20000}); // 첫 주 「불이 켜졌어요」
    await g.evaluate(()=>document.fonts.ready);
    const r=await g.evaluate(()=>{
      const night=document.querySelector('.night-moon'),q=x=>[...night.querySelectorAll(x)];
      const box=e=>{const x=e.getBoundingClientRect();return {l:x.left,t:x.top,r:x.right,b:x.bottom}};
      const line=night.querySelector('[data-sun-say] span, p[data-sun-say]'),range=document.createRange();
      if(line)range.selectNodeContents(line);
      const rects=line?[...range.getClientRects()]:[];
      return {inner:innerWidth+'×'+innerHeight,grow:q('[data-night-member][data-up]').length>0,members:q('[data-night-member]').length,
        text:line?.firstChild?.textContent,lines:new Set(rects.filter(x=>x.width>1&&x.height>12).map(x=>Math.round(x.top/8))).size,
        say:box(night.querySelector('.nm-say')),
        parts:q('.nm-head,.nm-top,.nm-left,.nm-todo,.df-foot button').map(e=>({name:e.className,...box(e)})),
        small:q('.nm-todo button,.df-foot button,.nm-say button,button.nm-bust-hit,.nm-top button').filter(e=>{const x=e.getBoundingClientRect();return x.width<43.5||x.height<43.5}).map(e=>e.className)};
    });
    const at=`${w}×${h}${touch?' 터치':''}(안쪽 ${r.inner}) ${grow?'자란 밤':'자라지 않은 밤'} ${rows}줄`;
    const hit=(a,b)=>a.l<b.r-.5&&b.l<a.r-.5&&a.t<b.b-.5&&b.t<a.b-.5;
    if(shots)await p.screenshot({path:`${shots}/${w}x${h}${touch?'-touch':''}-${grow?'grow':'flat'}-${rows}.png`});
    seen++;
    if(errors.length)bad.push(`${at}: ${errors.join(' / ')}`);
    if(r.members!==4||r.grow!==grow)bad.push(`${at}: 네 사람 줄 · 자란 값 표시가 다름`);
    if(r.text!==text||r.lines!==rows)bad.push(`${at}: 말이 「${r.text}」 ${r.lines}줄로 보임`);
    if(r.small.length)bad.push(`${at}: 누르는 자리가 44px보다 작음 ${r.small}`);
    for(const x of r.parts)if(hit(r.say,x))bad.push(`${at}: 말이 ${x.name}와 겹침`);
    for(let i=0;i<r.parts.length;i++)for(let j=i+1;j<r.parts.length;j++)if(hit(r.parts[i],r.parts[j]))bad.push(`${at}: ${r.parts[i].name} · ${r.parts[j].name} 겹침`);
    await p.close();
  }
  await ctx.close();
  };
  await Promise.all([0,1,2].map(async()=>{for(let v;(v=queue.shift());)await view(v);}));
  assert.equal(seen,SIZES.length*2*2*LINES.length,'본 화면 수');
  assert.deepEqual(bad,[],'밤 HOME 말 · 겹침');
  console.log('night-bubble ok: '+seen);
} finally {await browser?.close();await server.close();}

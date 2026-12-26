// LINK 말이 한 줄씩 저절로 나오는지(DEC-354 · 355). node tests/link-auto.mjs  (SHOTS=폴더 를 주면 화면도 남김)
// ① 8일째 준희 톡 · 단체 톡은 따로 창 없이 LINK 안에서 ② 안 읽은 대화와 답장도 누르지 않아도 한 줄씩 ③ 11일째 밤 단톡은 퇴근 장면 끝에서 LINK 단톡방으로
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {execSync} from 'node:child_process';
import {createServer} from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),execSync('npm root -g').toString().trim()+'/..']}));
const [W,H]=(process.env.SIZE||'993x459').split('x').map(Number),SHOTS=process.env.SHOTS;
const server=await createServer({server:{host:'127.0.0.1',port:Number(process.env.PORT||5196)},logLevel:'error'});
await server.listen();
const base=server.resolvedUrls.local[0];
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const make=await browser.newPage();
  await make.goto(base+'?layoutProbe&freeze&seed=3',{timeout:90000});
  await make.locator('iframe, .start-photo').first().waitFor({timeout:90000});
  const saves=await make.evaluate(async()=>{
    const {act,newStoryGame,enterMain,R}=await import('/src/game.ts');
    const {serialize}=await import('/src/core/save.ts');
    const {chatPulse,ensureChat}=await import('/src/core/chat.ts');
    const {tutPick}=await import('/src/core/tutscene.ts');
    const {ensureHand}=await import('/src/core/hand.ts');
    const hand=(await import('/data/hand.json')).default;
    const fresh=()=>{const s=newStoryGame(3);
      act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'OVERTIME');act.t4.done(s,true);enterMain(s);return s;};
    const s=fresh();
    act.tut.choose(s,'d1.first-practice','yes');act.tut.done(s,'d1.first-practice');act.tut.done(s,'d1.night');
    s.day=7;s.phase='morning';s.minute=R.dayStartMinute;s.hand=null;ensureHand(s,R);
    if(!act.tut.done(s,'d1.leave'))throw Error('퇴근 장면');
    if(tutPick(s,R,'morning')?.id!=='d1.dm')throw Error('준희 톡이 아님 '+tutPick(s,R,'morning')?.id);
    const day8=serialize(s);
    const q=fresh();q.day=1;if(q.hand)q.hand.day=1;
    const u=hand.urgent.find(x=>x.id==='stamina');
    q.hand.cards.push({uid:'t-stamina',kind:'urgent',task:u.task,approach:u.approach,members:['T01'],need:'stamina',reason:'',day:1,expires:2});
    chatPulse(q,R);
    // 안 읽은 대화를 세 줄로 늘려 한 줄씩 나오는지 봄
    const t=ensureChat(q).threads.find(x=>x.room==='T01'&&!x.read);
    if(!t)throw Error('승재 톡 없음');
    const first=t.lines[0];t.lines.unshift({...first,text:'시험 첫 줄'},{...first,text:'시험 둘째 줄'});
    const n=fresh();
    for(const id of ['d1.first-practice','d1.night'])if(tutPick(n,R,'morning')||1)n.opening.t4.flags['s:'+id]='1';
    n.day=10;n.phase='night';n.minute=R.dayEndMinute??1320;n.hand=null;
    for(const id of ['d1.leave','d1.dm','d1.group','d2.morning','d2.office'])n.opening.t4.flags['s:'+id]='1';
    n.opening.t4.flags['s:w02.monitor']='1'; // 점심 이야기는 먼저 읽은 밤(DEC-395)
    if(tutPick(n,R,'night')?.id!=='w02.office')throw Error('11일째 밤 장면이 아님 '+tutPick(n,R,'night')?.id);
    return {day8,unread:serialize(q),night:serialize(n)};
  });
  await make.close();
  const open=async save=>{
    const ctx=await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:SHOTS?2:1});
    await ctx.addInitScript(x=>{if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.setItem('debut-save',x)}},save);
    const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.goto(base+'?layoutProbe&freeze',{timeout:90000});
    await p.locator('iframe, .wrap.app').first().waitFor({timeout:60000});await p.waitForTimeout(1500);
    const g=p.frames().find(f=>f.url().includes('gameViewport'))??p.mainFrame();
    return {p,g,shot:async n=>{if(SHOTS)await p.screenshot({path:`${SHOTS}/link-${n}-${W}.png`})},close:async()=>{assert.deepEqual(errors,[]);await ctx.close()}};
  };
  /** 아무것도 누르지 않고 말풍선 수가 늘어난 때를 잼 */
  const watch=async(g,done,limit)=>{const times=[],t0=Date.now();let n=await g.locator('.chat-log .brow:not(:has(.night-dots)):not(:has(.typing)), .chat-log .chat-note').count();
    while(Date.now()-t0<limit&&!(await done())){
      const m=await g.locator('.chat-log .brow:not(:has(.night-dots)):not(:has(.typing)), .chat-log .chat-note').count();
      if(m!==n){times.push([Date.now()-t0,m-n]);n=m}
      await g.page().waitForTimeout(40);
    }
    assert.ok(await done(),'시간 안에 저절로 끝나지 않음 '+JSON.stringify(times));return times};
  const slow=(times,name)=>{
    const gaps=times.slice(1).map((t,i)=>t[0]-times[i][0]);
    assert.ok(times.every(t=>t[1]===1),name+' 한꺼번에 나옴 '+JSON.stringify(times));
    assert.ok(gaps.every(x=>x>450&&x<3200),name+' 빠르기 '+gaps);
    console.log(name,'줄',times.length,'간격',Math.min(...gaps),'~',Math.max(...gaps),'ms');
  };
  await Promise.all([(async()=>{
    const t=await open(saves.day8),{g}=t;
    const finish=g.getByRole('button',{name:'보고 마치기'});if(await finish.waitFor({timeout:3000}).then(()=>true,()=>false))await finish.click();
    await g.locator('.pane-chat[data-scene="d1.dm"]').waitFor({timeout:15000});
    assert.equal(await g.locator('dialog.fw8-night').count(),0,'따로 뜨는 창 없음');
    assert.ok(await g.locator('.mtabs').isVisible(),'아래 메뉴가 보임');
    const chips=g.locator('.lk-chips button');
    setTimeout(()=>t.shot('0-dm-start').catch(()=>{}),1000);setTimeout(()=>t.shot('1-dm').catch(()=>{}),9000);
    slow(await watch(g,async()=>await chips.count()===2,60000),'준희 톡');
    await t.shot('2-dm-answers');
    await chips.first().click();
    const next=g.getByRole('button',{name:/단체 톡 열기/});
    slow(await watch(g,async()=>await next.count()===1,20000),'준희 답장');
    await next.click();
    await g.locator('.pane-chat[data-scene="d1.group"]').waitFor();
    const end=g.getByRole('button',{name:/휴대폰 내려놓기/});
    
    slow(await watch(g,async()=>await end.count()===1,30000),'단체 톡');
    await t.shot('3-group');
    await end.click();
    await g.locator('[data-scene="d2.morning"]').waitFor({timeout:10000});
    await t.shot('4-next');
    await t.close();
  })(),(async()=>{
    const t=await open(saves.unread),{g}=t;
    await g.locator('[data-chip=talk]').first().click();
    const log=g.locator('.chat-log');await log.waitFor();
    assert.ok(!(await log.innerText()).includes('시험 둘째 줄'),'처음부터 다 보이지 않음');
    await t.shot('5-unread-start');
    const yes=g.locator('.chat-opts button',{hasText:'쉬었다가 들어와'});
    slow(await watch(g,async()=>await yes.count()>0,20000),'안 읽은 톡');
    await t.shot('6-unread-done');
    await yes.first().click();
    await watch(g,async()=>await g.locator('.chat-note',{hasText:'30분 보기로 했어요'}).count()>0,20000);
    await t.shot('7-reply');
    await t.close();
  })(),(async()=>{
    const t=await open(saves.night),{g}=t;
    await g.locator('[data-scene="w02.office"]').waitFor({timeout:15000});
    const phone=g.getByRole('button',{name:'LINK 열기'});
    for(let i=0;i<90&&!(await phone.count());i++){await g.locator('[data-scene="w02.office"]').click({position:{x:300,y:200},timeout:1500}).catch(()=>{});await t.p.waitForTimeout(150)}
    await t.shot('8-office');
    await phone.click();await t.p.waitForTimeout(1500);await t.shot('8b-after');
    await g.locator('[data-lk-room=group] .chat-log').waitFor({timeout:4000});
    assert.equal(await g.locator('[data-scene="w02.link"]').count(),0,'이야기 화면으로 뜨지 않음');
    slow(await watch(g,async()=>await g.locator('.chat-log',{hasText:'진짜 일어나기'}).count()===1,40000),'11일째 단톡');
    await t.p.waitForTimeout(400);await t.shot('9-group-night');
    await g.getByRole('button',{name:'방 목록으로'}).click();await t.p.waitForTimeout(500);await t.shot('A-list');
    await t.close();
  })()]);
  console.log('LINK 자동 읽기 통과',W+'x'+H);
}finally{await browser?.close();await server.close()}

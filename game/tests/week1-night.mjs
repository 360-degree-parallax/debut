// DEC-213 · 237: 첫 주 월~금 밤은 모두 하루 화면(DayScreen). 옛 「오늘의 정산」 화면이 다시 나오지 않는지.
// 실행(game/에서): node tests/week1-night.mjs
import {createRequire} from 'node:module';
import {execSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {createServer} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),execSync('npm root -g').toString().trim()+'/..']}));
const server=await createServer({server:{host:'127.0.0.1',port:5247}});
await server.listen();
const base=server.resolvedUrls.local[0];
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const make=await browser.newPage();
  await make.goto(base+'?layoutProbe&freeze&seed=3',{timeout:90000});
  await make.locator('iframe, .start-photo').first().waitFor({timeout:90000});
  const saves=await make.evaluate(async()=>{
    const {act,newStoryGame,enterMain,R}=await import('/src/game.ts');
    const {serialize}=await import('/src/core/save.ts');
    const {draft,launch}=await import('/src/core/studio.ts');
    const {assignBlock}=await import('/src/core/week-blocks.ts');
    const {confirmWeek,saveEdit}=await import('/src/core/week-plan.ts');
    const {declineCall}=await import('/src/core/chat.ts');
    const {tutPick}=await import('/src/core/tutscene.ts');
    const {incidentDef}=await import('/src/core/incidents.ts');
    const {answerWeekend,weekendInvite}=await import('/src/core/weekend.ts');
    const s=newStoryGame(3);
    act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'OVERTIME');act.t4.done(s,true);enterMain(s);
    let plan=draft(s,R);
    for(const [b,a] of [[0,'live'],[1,'practice'],[2,'practice']])plan=assignBlock(s,plan,R,b,a).next;
    saveEdit(s,draft(s,R),plan,R);confirmWeek(s,s.studio,R,{daily:true});
    const out=[];
    for(let i=0;i<300&&out.length<5;i++){
      const want=out.length;
      if(weekendInvite(s,R))answerWeekend(s,R,s.day,false);
      if(s.chat?.call)declineCall(s,R);
      for(const id of ['d1.leave','d1.dm','d1.group']){if(id==='d1.dm')act.tut.choose(s,id,'heart');act.tut.done(s,id);}
      for(let k=0;k<10;k++){const v=tutPick(s,R,s.phase==='night'?'night':'morning');if(!v)break;if(v.choice&&!v.choice.picked)act.tut.choose(s,v.id,v.choice.options[0].id);if(!act.tut.done(s,v.id))break;}
      for(const inc of s.incidents.filter(x=>x.status==='open'&&(x.blocking||s.phase==='running'||s.phase==='morning')))for(const o of incidentDef(inc.id).options)if(act.choose(s,inc.uid,o.id))break;
      if(s.chat?.call)declineCall(s,R);
      if(s.day===want&&s.phase==='night'){out.push(serialize(s));if(want<4)act.week.next(s,want);continue;}
      const day=s.day;
      // DEC-237: 1주차도 하루씩. 밤이면 「○요일로」, 아니면 그날 밤까지
      act.week.run(s,d=>d<=want);
      if(s.day>want)throw Error('밤을 건너뜀: '+want);
      if(s.day===day&&s.phase==='night'&&day<want)act.week.next(s,day);
    }
    return out;
  });
  assert.equal(saves.length,5,'첫 주 밤 다섯 번');
  for(const [day,save] of saves.entries()){
    const ctx=await browser.newContext({viewport:{width:993,height:459},reducedMotion:'reduce'});
    await ctx.addInitScript(x=>{if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.setItem('debut-save',x)}},save);
    const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.goto(base+'?layoutProbe&freeze',{timeout:90000});
    await p.waitForTimeout(3000);
    const g=p.frames().find(f=>f.url().includes('gameViewport'))??p.mainFrame();
    await g.locator(`.df-day[data-day="${day}"]`).waitFor({timeout:30000});
    assert.equal(await g.locator('.ws-night,.ws-night-a').count(),0,'옛 정산 화면 DAY '+(day+1));
    assert.equal(await g.getByText('이번 주 평일 결과').count(),0,'옛 평일 결과 DAY '+(day+1));
    assert.equal(await g.locator('.fw1[data-kind="day"]').count(),0,'옛 배우기 아침 화면 DAY '+(day+1));
    assert.deepEqual(errors,[],'DAY '+(day+1));
    await ctx.close();
  }
  console.log('week1-night ok: 5');
} finally {await browser?.close();await server.close();}

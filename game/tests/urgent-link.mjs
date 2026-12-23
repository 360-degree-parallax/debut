// DEC-227: 첫 주 HOME 「답할 일」 칩 → 그 방 → yes → 일정, no 뒤, 대표 방, 2주차 하루 화면 칩, 카드 확인 시트, 제안 칩 → POST.
// 실행(game/에서): node tests/urgent-link.mjs  (SHOTS=폴더 를 주면 844×390 배율 2 캡처)
import {createRequire} from 'node:module';
import {execSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {createServer} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),execSync('npm root -g').toString().trim()+'/..']}));
const SHOTS=process.env.SHOTS;
const server=await createServer({server:{host:'127.0.0.1',port:5293,strictPort:false}});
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
    const {draft,launch,pendingCheckIn,answerCheckIn}=await import('/src/core/studio.ts');
    const {assignBlock}=await import('/src/core/week-blocks.ts');
    const {confirmWeek,saveEdit}=await import('/src/core/week-plan.ts');
    const {declineCall,chatPulse}=await import('/src/core/chat.ts');
    const {tutPick}=await import('/src/core/tutscene.ts');
    const {incidentDef}=await import('/src/core/incidents.ts');
    const hand=(await import('/data/hand.json')).default;
    const {syncLights,markDayShown}=await import('/src/core/first-week-lights.ts');
    const fresh=()=>{const s=newStoryGame(3);
      act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'OVERTIME');act.t4.done(s,true);enterMain(s);
      syncLights(s,R);markDayShown(s);return s;}; // 첫 주 하루 시작 화면은 본 것으로
    const card=(s,need,members)=>{const u=hand.urgent.find(x=>x.id===need);
      s.hand.cards.push({uid:'t-'+need,kind:'urgent',task:u.task,approach:u.approach,members,need,reason:'',day:s.day,expires:s.day+1});};
    const out={};
    for(const [key,need,members] of [['talk','stamina',['T01']],['ceo','opinion',[]]]){
      const s=fresh();card(s,need,members);chatPulse(s,R);out[key]=serialize(s);
    }
    // 남는 카드(키우기)만: HOME 카드 → 확인 시트. 제안(기회) 카드는 POST가 열리는 날부터
    const grow=fresh();
    grow.hand.cards=[{uid:'t-grow',kind:'grow',task:'train_solo',approach:'vocal',members:['T01'],need:null,reason:'',day:0,expires:2}];
    out.grow=serialize(grow);
    // 첫 주를 지나 2주차
    const s=fresh();
    let plan=draft(s,R);
    for(const [b,a] of [[0,'live'],[1,'practice'],[2,'practice']])plan=assignBlock(s,plan,R,b,a).next;
    saveEdit(s,draft(s,R),plan,R);confirmWeek(s,s.studio,R);
    const settle=()=>{
      if(s.chat?.call)declineCall(s,R);
      for(const id of ['d1.leave','d1.dm','d1.group']){if(id==='d1.dm')act.tut.choose(s,id,'heart');act.tut.done(s,id);}
      for(let k=0;k<10;k++){const v=tutPick(s,R,s.phase==='night'?'night':'morning');if(!v)break;if(v.choice&&!v.choice.picked)act.tut.choose(s,v.id,v.choice.options[0].id);if(!act.tut.done(s,v.id))break;}
      for(const inc of s.incidents.filter(x=>x.status==='open'&&x.blocking))for(const o of incidentDef(inc.id).options)if(act.choose(s,inc.uid,o.id))break;
      if(s.chat?.call)declineCall(s,R);
    };
    for(let i=0;i<300&&s.day<7;i++){
      settle();
      if(s.phase==='night'){act.endDay(s);continue;}
      if(s.day%7>=5){act.endDay(s);continue;} // 첫 주말
      if(s.day%7>=4&&s.phase==='morning'){if(launch(s,draft(s,R),R))act.start(s);}
      act.week.run(s,d=>d<=s.day);
      if(s.phase!=='night')act.week.seen?.(s);
    }
    if(s.day<7)throw Error('2주차에 못 감: '+s.day);
    settle();act.hand.ensure(s);
    s.incidents.forEach(i=>i.status='done');
    let w=draft(s,R);
    for(const [b,a] of [[0,'practice'],[1,'practice']])w=assignBlock(s,w,R,b,a).next;
    saveEdit(s,draft(s,R),w,R);
    if(!confirmWeek(s,s.studio??draft(s,R),R,{daily:true}))throw Error('2주차 확정 실패');
    const stops=[];for(let i=0;i<40&&s.phase!=='night';i++){settle();if(s.phase==='morning'&&launch(s,draft(s,R),R,true))act.start(s);if(s.phase==='running')act.finishAll(s);for(const inc of s.incidents.filter(x=>x.status==='open'))for(const o of incidentDef(inc.id).options)if(act.choose(s,inc.uid,o.id))break;const c=pendingCheckIn(s);if(c)answerCheckIn(s,R,false);if(s.phase==='running')act.finishAll(s);stops.push(s.phase);}
    if(s.phase!=='night')throw Error('2주차 밤에 못 감 '+s.phase+' '+s.day+' '+stops.slice(-3)+' '+(await import('/src/core/week-auto.ts')).needsChoice(s,R)+' '+JSON.stringify(s.studio?.plan?.daily));
    settle();
    s.incidents.forEach(i=>i.status='done');
    s.hand.cards=s.hand.cards.filter(c=>c.kind!=='urgent');
    card(s,'mental',['T02']);chatPulse(s,R);
    out.week2=serialize(s);
    // POST 제안 칩: 2주차의 기회 카드
    s.hand.cards.push({uid:'t-post',kind:'chance',task:'field_shoot',approach:'breaks',members:[],need:null,reason:'화보 촬영 스튜디오가 하루 비었다.',day:s.day,expires:s.day+2});
    out.post=serialize(s);
    return out;
  });

  const open=async save=>{
    const ctx=await browser.newContext({viewport:{width:844,height:390},deviceScaleFactor:2,reducedMotion:'reduce'});
    await ctx.addInitScript(x=>{if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.setItem('debut-save',x)}},save);
    const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.goto(base+'?layoutProbe&freeze',{timeout:90000});
    await p.waitForTimeout(2500);
    const g=p.frames().find(f=>f.url().includes('gameViewport'))??p.mainFrame();
    const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('debut-save')));
    const shot=async name=>{if(SHOTS){await p.waitForTimeout(900);await p.screenshot({path:SHOTS+'/'+name+'.png'})}};
    return {p,g,errors,read,shot,close:async()=>{assert.deepEqual(errors,[]);await ctx.close()}};
  };
  const state=json=>json.state??json;
  // 2주차 첫날에 먼저 뜨는 대표 보고 창
  const dismissReport=async g=>{const b=g.getByRole('button',{name:'보고 마치기'});if(await b.waitFor({timeout:8000}).then(()=>true,()=>false))await b.click()};
  // 방의 답은 한 줄씩 옴: 다 나올 때까지 대화를 눌러 넘김
  const until=async(t,loc)=>{for(let i=0;i<30&&!(await loc.count());i++){await t.g.locator('.chat-log[data-step=manual]').first().click({position:{x:40,y:40},timeout:1000}).catch(()=>{});await t.p.waitForTimeout(500)}await loc.first().waitFor({timeout:5000})};
  const planned=(st,uid)=>JSON.stringify([st.studio?.jobs,st.studio?.calendar,st.studio?.afternoons]).includes('"'+uid+'"');

  // 칩은 720 · 844에서 한 줄, 톡 칩 2개 · 제안 칩 1개까지
  const oneLine=async(t,box)=>{
    for(const width of [720,844]){
      await t.p.setViewportSize({width,height:width===720?406:390});await t.p.waitForTimeout(400);
      const r=await t.g.locator(box).first().evaluate(e=>{const b=[...e.querySelectorAll('button')].map(x=>x.getBoundingClientRect());
        return {tops:new Set(b.map(x=>Math.round(x.top))).size,right:Math.max(...b.map(x=>x.right)),max:innerWidth}});
      assert.equal(r.tops,1,width+' 칩 한 줄');assert.ok(r.right<=r.max,width+' 칩이 화면 밖');
      assert.ok(await t.g.locator('[data-chip=talk]').count()<=2,'톡 칩 2개까지');
      assert.ok(await t.g.locator('[data-chip=post]').count()<=1,'제안 칩 하나');
    }
  };

  // ① 첫 주 HOME 칩 → 승재 방 → yes → 일정 한 줄
  {
    const t=await open(saves.talk),{g}=t;
    const chip=g.locator('[data-chip=talk]');
    await chip.waitFor({timeout:30000});
    assert.equal(await chip.count(),1,'칩은 하나');
    assert.match(await chip.innerText(),/답할 일 · 승재에게 온 톡/);
    await oneLine(t,'.ph-chips');
    await t.shot('1-home-chip');
    await chip.click();
    const yes=g.locator('.chat-opts button',{hasText:'쉬었다가 들어와'}),no=g.locator('.chat-opts button',{hasText:'오늘은 바로 들어가자'});
    await yes.waitFor({timeout:30000});await no.waitFor();
    await t.shot('2-room-ask');
    // 누르는 동안(hover)에도 글이 보임: 바탕이 밝게 바뀌지 않음
    await yes.hover();await t.p.waitForTimeout(400);
    const bg=await yes.evaluate(e=>getComputedStyle(e).backgroundColor.match(/\d+/g).slice(0,3).map(Number));
    assert.ok(Math.max(...bg)<180,'답 단추 바탕이 밝아짐 '+bg);
    await yes.click();
    await until(t,g.locator('.chat-note',{hasText:/(오전|오후)에 30분 넣었어요/}));
    assert.equal(await g.locator('.chat-opts button',{hasText:'쉬었다가 들어와'}).count(),0);
    await t.shot('3-after-yes');
    await t.p.waitForTimeout(1800);
    assert.ok(planned(state(await t.read()),'t-stamina'),'일정에 들어감');
    await g.locator('.mtabs button',{hasText:'HOME'}).click();
    await t.p.waitForTimeout(500);
    assert.equal(await g.locator('[data-chip=talk]').count(),0,'답한 뒤 칩 없음');
    await t.close();
  }
  // ② no 뒤: yes 하나만
  {
    const t=await open(saves.talk),{g}=t;
    await g.locator('[data-chip=talk]').click();
    await g.locator('.chat-opts button',{hasText:'오늘은 바로 들어가자'}).click();
    await until(t,g.locator('.chat-log').getByText('물만 하나 들고 들어갈게요'));
    await until(t,g.locator('.lkx-answer-row button',{hasText:'쉬었다가 들어와'}));
    assert.equal(await g.locator('.lkx-answer-row button',{hasText:'오늘은 바로 들어가자'}).count(),0);
    await t.shot('4-after-no');
    await t.close();
  }
  // ③ 대표 방
  {
    const t=await open(saves.ceo),{g}=t;
    const chip=g.locator('[data-chip=talk]');
    await chip.waitFor({timeout:30000});
    assert.match(await chip.innerText(),/대표에게 온 톡/);
    await chip.click();
    await g.locator('.lkx-answer-row button').first().waitFor({timeout:30000});
    assert.equal(await g.locator('.lkx-answer-row button').count(),2);
    await t.shot('5-ceo-room');
    await t.close();
  }
  // ④ 2주차 하루 화면 칩 → 화면 안의 방
  {
    const t=await open(saves.week2),{g}=t;
    await g.locator('.df-day').waitFor({timeout:30000});
    await dismissReport(g);
    const chip=g.locator('.df-todo [data-chip=talk]');
    await chip.waitFor({timeout:30000});
    await oneLine(t,'.df-todo');
    await t.shot('6-week2-day-chip');
    assert.equal(await g.locator('.df-faces button[aria-label^="강태건"]').count(),0,'칩과 얼굴 알림이 겹치지 않음');
    await chip.click();
    await g.locator('.df-talk .lkx-answer-row button').first().waitFor({timeout:30000});
    await t.close();
  }
  // ⑤ 남는 카드: 상세 화면 없이 확인 시트
  {
    const t=await open(saves.grow),{g}=t;
    const hero=g.locator('[data-chip=card], .hm-hero[data-hero=offer]').first();
    await hero.waitFor({timeout:30000});
    assert.match(await hero.innerText(),/시간|분/,'걸리는 시간');
    assert.match(await hero.innerText(),/↑/,'오르는 능력');
    await hero.click();
    await g.locator('.hm-sheet [data-confirm-put]').waitFor({timeout:15000});
    assert.equal(await g.locator('.hm-detail').count(),0,'상세 화면 없음');
    assert.equal(await g.getByText('들어온 제안').count(),0);
    await t.shot('7-grow-confirm');
    await g.locator('.hm-confirm-acts .btn-primary').click();
    await t.p.waitForTimeout(1800);
    assert.ok(planned(state(await t.read()),'t-grow'),'카드가 일정에');
    await t.close();
  }
  // ⑥ 제안 칩 → POST 그 메일
  {
    const t=await open(saves.post),{g}=t;
    await dismissReport(g);
    const chip=g.locator('[data-chip=post]');
    await chip.waitFor({timeout:30000});
    assert.equal(await chip.count(),1,'바깥 제안은 칩 하나');
    assert.match(await chip.innerText(),/^제안 \d+건/);
    await chip.click();
    await g.locator('[data-mx-slot]').first().waitFor({timeout:30000});
    await g.getByText('화보 촬영 스튜디오가 하루 비었다.').first().waitFor({timeout:15000});
    assert.equal(await g.locator('.po-row[aria-current=true]').getAttribute('data-case'),'t-post','기한이 가장 가까운 메일');
    await t.shot('8-post-offer');
    await t.close();
  }
  console.log('urgent-link 통과');
} finally {
  await browser?.close();
  await server.close();
}

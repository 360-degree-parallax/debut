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
    const {serialize,deserialize}=await import('/src/core/save.ts');
    const {draft,launch,pendingCheckIn,answerCheckIn}=await import('/src/core/studio.ts');
    const {assignBlock}=await import('/src/core/week-blocks.ts');
    const {untilContact}=await import('/tests/contact-turn.ts');
    const {confirmWeek,saveEdit}=await import('/src/core/week-plan.ts');
    const {declineCall,chatPulse}=await import('/src/core/chat.ts');
    const {tutPick}=await import('/src/core/tutscene.ts');
    const {incidentDef}=await import('/src/core/incidents.ts');
    const hand=(await import('/data/hand.json')).default;
    const {syncLights}=await import('/src/core/first-week-lights.ts');
    const fresh=()=>{const s=newStoryGame(3);
      act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'OVERTIME');act.t4.done(s,true);enterMain(s);
      s.day=1;if(s.hand)s.hand.day=1;syncLights(s,R);return s;}; // DEC-237: 첫 주 월요일 HOME은 편성 화면이라 화요일 HOME에서 봄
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
    const settle=(s)=>{
      if(s.chat?.call)declineCall(s,R);
      for(const id of ['d1.leave','d1.dm','d1.group']){if(id==='d1.dm')act.tut.choose(s,id,'heart');act.tut.done(s,id);}
      for(let k=0;k<10;k++){const v=tutPick(s,R,s.phase==='night'?'night':'morning');if(!v)break;if(v.choice&&!v.choice.picked)act.tut.choose(s,v.id,v.choice.options[0].id);if(!act.tut.done(s,v.id))break;}
      for(const inc of s.incidents.filter(x=>x.status==='open'&&x.blocking))for(const o of incidentDef(inc.id).options)if(act.choose(s,inc.uid,o.id))break;
      if(s.chat?.call)declineCall(s,R);
    };
    for(let i=0;i<300&&s.day<7;i++){
      settle(s);
      if(s.phase==='night'){act.endDay(s);continue;}
      if(s.day%7>=5){act.endDay(s);continue;} // 첫 주말
      if(s.day%7>=4&&s.phase==='morning'){if(launch(s,draft(s,R),R))act.start(s);}
      act.week.run(s,d=>d<=s.day);
      if(s.phase!=='night')act.week.seen?.(s);
    }
    if(s.day<7)throw Error('2주차에 못 감: '+s.day);
    settle(s);act.hand.ensure(s);
    s.incidents.forEach(i=>i.status='done');
    let w=draft(s,R);
    for(const [b,a] of [[0,'practice'],[1,'practice']])w=assignBlock(s,w,R,b,a).next;
    saveEdit(s,draft(s,R),w,R);
    if(!confirmWeek(s,s.studio??draft(s,R),R,{daily:true}))throw Error('2주차 확정 실패');
    const stops=[];for(let i=0;i<40&&s.phase!=='night';i++){settle(s);if(s.phase==='morning'&&launch(s,draft(s,R),R,true))act.start(s);if(s.phase==='running')act.finishAll(s);for(const inc of s.incidents.filter(x=>x.status==='open'))for(const o of incidentDef(inc.id).options)if(act.choose(s,inc.uid,o.id))break;const c=pendingCheckIn(s);if(c)answerCheckIn(s,R,false);if(s.phase==='running')act.finishAll(s);stops.push(s.phase);}
    if(s.phase!=='night')throw Error('2주차 밤에 못 감 '+s.phase+' '+s.day+' '+stops.slice(-3)+' '+(await import('/src/core/week-auto.ts')).needsChoice(s,R)+' '+JSON.stringify(s.studio?.plan?.daily));
    settle(s);
    s.incidents.forEach(i=>i.status='done');
    s.hand.cards=s.hand.cards.filter(c=>c.kind!=='urgent');
    card(s,'mental',['T02']);chatPulse(s,R);
    untilContact(s,s.chat.threads.find(t=>t.vars.card==='t-mental')?.id);
    out.week2=serialize(s);
    // 닫힌 방의 급한 카드(DEC-235): 하루 화면의 「들어주기」 칩
    const q=deserialize(serialize(s));
    q.hand.cards=q.hand.cards.filter(c=>c.kind!=='urgent');for(const t of q.chat.threads)if(t.status==='wait'){t.status='done';t.turn=-1}
    const {syncContacts}=await import('/src/core/contact-queue.ts');
    syncContacts(q);
    if(q.chat.call?.status==='ring'&&!q.chat.call.waitingForLink)declineCall(q,R);
    q.chat.closed.T03=q.day;card(q,'stamina',['T03']);out.closed=serialize(q);
    // 첫 주 HOME의 닫힌 방 카드: 대표 카드 → 들어주기
    const h=fresh();chatPulse(h,R);h.chat??={threads:[],closed:{}};h.hand.cards=[];h.chat.closed.T01=0;card(h,'stamina',['T01']);out.hero=serialize(h);
    // POST 제안 칩: 2주차의 기회 카드
    // 금요일 밤: 오늘까지인 급한 톡은 「퇴근」 전에 칩 · 마칠까요 목록에 그대로 있음
    const f=deserialize(serialize(s));
    for(let i=0;i<200&&!(f.day%7===4&&f.phase==='night');i++){
      if(f.phase==='night'){act.endDay(f);continue;}
      settle(f);
      if(f.phase==='morning'&&launch(f,draft(f,R),R,true))act.start(f);
      if(f.phase==='running')act.finishAll(f);
      for(const inc of f.incidents.filter(x=>x.status==='open'))for(const o of incidentDef(inc.id).options)if(act.choose(f,inc.uid,o.id))break;
      if(pendingCheckIn(f))answerCheckIn(f,R,false);
      if(f.phase==='running')act.finishAll(f);
    }
    if(f.day%7!==4||f.phase!=='night')throw Error('금요일 밤에 못 감 '+f.day+' '+f.phase);
    settle(f);
    f.incidents.forEach(i=>i.status='done');
    f.hand.cards=f.hand.cards.filter(c=>c.kind!=='urgent');
    for(const t of f.chat.threads)if(t.status==='wait'){t.status='done';t.turn=-1}
    card(f,'guard',['T03']);f.hand.cards.at(-1).expires=f.day;chatPulse(f,R);
    untilContact(f,f.chat.threads.find(t=>t.vars.card==='t-guard')?.id);
    out.friday=serialize(f);
    // 회사 일정이 있는 날(DEC-228, tests/home-day.mjs와 같은 만들기): 급한 톡 둘 + 제안
    const {ensureHand}=await import('/src/core/hand.ts');
    for(let d=76;d<146;d++){
      const c=newStoryGame(31);
      act.nameCompany(c,'일신기획');act.prologue(c,'매니저','f','nerve');act.t4.done(c,true);act.t4.nameGroup(c,'OVERTIME');act.t4.done(c,false);
      c.day=d;c.hand=null;c.minute=R.dayStartMinute;c.phase='morning';
      c.calendar={comebacks:[119],day0Weekday:0}/* 녹음이 화요일에 잡히게: 월요일은 회사 일정이 있어도 주간표부터(DEC-319) */;c.company.debutDay=0;c.checkpoint.done=true;c.firstWeek08={personal:[]};
      ensureHand(c,R);
      if(c.hand.slots.am||c.hand.slots.pm?.task!=='act_prep_record')continue;
      c.hand.cards=c.hand.cards.filter(x=>x.kind!=='urgent');
      for(const [need,who] of [['stamina','T01'],['mental','T02']])card(c,need,[who]);
      c.hand.cards.push({uid:'t-post',kind:'chance',task:'field_shoot',approach:'breaks',members:[],need:null,reason:'화보 촬영 스튜디오가 하루 비었다.',day:c.day,expires:c.day+2});
      chatPulse(c,R);out.company=serialize(c);
      // 가장 붐비는 윗줄: 지친 멤버(살필 일)까지
      for(const m of c.members)m.state.stamina=12;
      out.busy=serialize(c);break;
    }
    if(!out.company)throw Error('회사 일정 있는 날 없음');
    s.hand.cards.push({uid:'t-post',kind:'chance',task:'field_shoot',approach:'breaks',members:[],need:null,reason:'화보 촬영 스튜디오가 하루 비었다.',day:s.day,expires:s.day+2});
    untilContact(s,'t-post','post');
    // 마지막 LINK 답장 직후 전화가 오면 실제 부재중 처리 후 POST 화면을 검사한다.
    if(s.chat?.call?.status==='ring'&&!s.chat.call.waitingForLink)declineCall(s,R);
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
  // 데뷔 전 밤(DEC-247)은 알림이 한 줄: 안 보이면 「+n」 목록을 열어 누름
  const reveal=async(g,chip)=>{if(!await chip.first().waitFor({timeout:5000}).then(()=>true,()=>false))await g.locator('[data-chip-more]').click()};
  const planned=(st,uid)=>JSON.stringify([st.studio?.jobs,st.studio?.calendar,st.studio?.afternoons]).includes('"'+uid+'"');

  // 칩은 720 · 844에서 한 줄, 톡 칩 2개 · 제안 칩 1개까지
  const oneLine=async(t,box)=>{
    for(const width of [720,844]){
      await t.p.setViewportSize({width,height:width===720?406:390});await t.p.waitForTimeout(400);
      const r=await t.g.locator(box).first().evaluate(e=>{const b=(e.matches('button')?[e]:[...e.querySelectorAll('button')]).map(x=>x.getBoundingClientRect());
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
    assert.match(await chip.getAttribute('aria-label'),/^답할 일 · 승재에게 온 톡/);
    assert.equal(await chip.innerText(),'답하기','앞에 선 사람의 보라 단추(DEC-274)');
    assert.equal(await g.locator('[data-chip=post]').count(),1,'POST 제안은 톡에 답하기 전에도 함께 보인다');
    await oneLine(t,'[data-chip=talk]');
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
    await until(t,g.locator('.chat-note',{hasText:'오늘 일정 전에 30분 보기로 했어요'}));
    assert.equal(await g.locator('.chat-opts button',{hasText:'쉬었다가 들어와'}).count(),0);
    await t.shot('3-after-yes');
    await t.p.waitForTimeout(1800);
    const after=state(await t.read());
    assert.ok(!planned(after,'t-stamina'),'일정 칸에는 안 들어감');
    assert.deepEqual(after.urgentBooked.map(b=>[b.card.uid,b.day]),[['t-stamina',after.day]]);
    await g.locator('.mtabs button',{hasText:'HOME'}).click();
    await t.p.waitForTimeout(500);
    assert.equal(await g.locator('[data-chip=talk]').count(),0,'답한 뒤 칩 없음');
    assert.match(await g.locator('[data-half-line]').first().innerText(),/^\d\d:\d\d /);
    await oneLine(t,'.sun-chips');
    await t.shot('3b-home-after');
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
    assert.match(await chip.getAttribute('aria-label'),/대표에게 온 톡/);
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
    const chip=g.locator('[data-chip=talk]'); // 데뷔 전 밤은 앞에 선 사람의 「답하기」(DEC-274)
    await chip.waitFor({timeout:30000});
    await t.shot('6-week2-day-chip');
    assert.equal(await g.locator('.nm-item[data-room="T02"]').count(),0,'답하기 단추와 목록이 겹치지 않음');
    await chip.click();
    // DEC-425: 대화창을 띄우지 않고 LINK 방으로 감
    await g.locator('.pane-chat .lkx-answer-row button').first().waitFor({timeout:30000});
    assert.equal(await g.locator('.df-talk').count(),0,'밤에 옆 대화창이 뜨지 않음');
    await t.close();
  }
  // ⑤ 남는 카드: 상세 화면 없이 확인 시트
  {
    const t=await open(saves.grow),{g}=t;
    const hero=g.locator('[data-chip=card], .hm-hero[data-hero=offer]').first();
    await reveal(g,hero);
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
    // 밤에는 더 급한 것이 있으면 「그 밖 n」 다음 묶음에 있음(DEC-378)
    await g.locator('.df-day, .sun').first().waitFor({timeout:30000});
    if(!await chip.waitFor({timeout:5000}).then(()=>true,()=>false))for(let i=0;i<5&&!await chip.count();i++)await g.locator('[data-chip-more]').click();
    await chip.waitFor({timeout:30000});
    assert.equal(await chip.count(),1,'바깥 제안은 칩 하나');
    assert.match(await chip.innerText(),/제안 \d+건/);
    await chip.click();
    await g.locator('[data-mx-slot]').first().waitFor({timeout:30000});
    await g.getByText('화보 촬영 스튜디오가 하루 비었다.').first().waitFor({timeout:15000});
    assert.equal(await g.locator('.po-row[aria-current=true]').getAttribute('data-case'),'t-post','기한이 가장 가까운 메일');
    await t.shot('8-post-offer');
    await t.close();
  }
  // ⑦ 금요일: 「퇴근」 전에 급한 톡이 보임
  {
    const t=await open(saves.friday),{g}=t;
    await g.locator('.df-day').waitFor({timeout:30000});
    await dismissReport(g);
    assert.match(await g.locator('[data-chip=talk]').getAttribute('aria-label'),/답할 일 · .+에게 온 톡/);
    await t.shot('12-friday-chip');
    // DEC-403: 남은 검수의 까닭이 처음부터 보이고, 다음 날 단추는 하루를 넘기지 않고 그 검수를 엶. 급한 톡도 목록에 그대로
    await g.locator('.nm-item[data-must]').filter({hasText:'검수해야 하루를 마칠 수 있어요'}).first().waitFor({timeout:15000});
    assert.ok(await g.locator('[data-chip=talk]').first().isVisible(),'급한 톡이 계속 보임');
    await g.locator('.df-go').click();
    await g.locator('.wr').first().waitFor({timeout:15000});
    assert.equal(await g.locator('[data-bye], .fb').count(),0,'퇴근길 전에 먼저 물음');
    await t.close();
  }
  // ⑧ 회사 일정이 있는 날: 아침 · 진행 · 밤의 윗줄. 720 · 844에서 한 줄, 다른 글과 겹치지 않음
  {
    const t=await open(saves.company),{g}=t;
    const row=async(label,box,list=false)=>{
      for(const width of [720,844]){
        await t.p.setViewportSize({width,height:width===720?406:390});await t.p.waitForTimeout(500);
        const r=await g.locator(box).first().evaluate(e=>{
          const bs=[...e.querySelectorAll(':scope button')].filter(x=>x.offsetWidth).map(x=>x.getBoundingClientRect());
          const root=e.closest('.arc,.df'),hit=[];
          for(const o of root.querySelectorAll('button,b,time,p,h1,h2,span')){
            if(e.contains(o)||o.contains(e)||!o.checkVisibility()||![...o.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;
            const q=o.getBoundingClientRect();
            if(bs.some(b=>Math.min(b.right,q.right)-Math.max(b.left,q.left)>2&&Math.min(b.bottom,q.bottom)-Math.max(b.top,q.top)>2))hit.push(o.textContent.trim().slice(0,20));
          }
          return {n:bs.length,tops:new Set(bs.map(b=>Math.round(b.top))).size,left:Math.min(...bs.map(b=>b.left)),right:Math.max(...bs.map(b=>b.right)),max:innerWidth,hit,
            small:bs.some(b=>b.height<43)};
        });
        // 밤 목록은 세로로 한 줄에 하나씩(DEC-378), 윗줄은 옆으로 한 줄
        if(list)assert.ok(r.n>=2&&r.tops===r.n,label+' '+width+' 한 줄에 하나 '+JSON.stringify(r));else assert.equal(r.tops,1,label+' '+width+' 한 줄');
        assert.ok(r.left>=0&&r.right<=r.max,label+' '+width+' 넘침 '+JSON.stringify(r));
        assert.deepEqual(r.hit,[],label+' '+width+' 겹침');
        assert.equal(r.small,false,label+' 44px');
        if(SHOTS)await t.p.screenshot({path:SHOTS+'/'+label+'-'+width+'.png'});
      }
    };
    await g.locator('[data-arc=home]').waitFor({timeout:30000});
    assert.equal(await g.locator('[data-chip=talk]').count(),2);
    assert.equal(await g.locator('[data-chip=post]').count(),1);
    assert.match(await g.locator('[data-chip=post]').innerText(),/^제안 \d+건/);
    await row('9-company-morning','.arc-news');
    // 「알림」 창에 칩과 같은 톡이 다시 나오지 않음
    await g.locator('[data-chip=all]').click();
    const wall=await g.locator('[data-alerts]').innerText();
    assert.ok(!/삼십 분만 늦게/.test(wall),'알림에는 톡 본문을 싣지 않음');
    const keys=await g.locator('[data-alert]').evaluateAll(l=>l.map(e=>e.dataset.alert));
    assert.equal(new Set(keys).size,keys.length,'같은 사람이 두 번 나오지 않음');
    assert.equal(keys.filter(k=>k.startsWith('room:')).length>=2,true,'급한 톡 둘');
    if(SHOTS)await t.p.screenshot({path:SHOTS+'/9b-company-alerts.png'});
    await g.locator('[data-alert-back]').click();
    await g.locator('[data-arc-start]').click();
    await g.locator('[data-arc=run]').waitFor({timeout:30000});
    await row('10-company-run','.arc-news');
    for(let i=0;i<400&&!(await g.locator('[data-arc=night]').isVisible().catch(()=>false));i++){
      const next=g.getByRole('button',{name:/다음 일정/}).first();if(await next.isVisible().catch(()=>false))await next.click({timeout:2000}).catch(()=>{}); // 고른 오전 일의 결과 화면
      for(const sel of ['.arc-call button:not([disabled])','.arc-talk .choice:not([disabled])','.arc-talk>.arc-chip','.arc-acts .arc-go','.modal button:not([disabled])','dialog[open] button:not([disabled])']){
        const b=g.locator(sel).first();if(await b.isVisible().catch(()=>false)){await b.click({timeout:2000}).catch(()=>{});break;}
      }
      await t.p.waitForTimeout(250);
    }
    await g.locator('[data-arc=night]').waitFor({timeout:5000});
    // 그날 얻은 사진 창이 뜨면 닫고 봄
    const photo=g.locator('dialog.dbx-stage');
    if(await photo.waitFor({timeout:5000}).then(()=>true,()=>false)){await photo.getByRole('button',{name:/닫기|×/}).first().click();await photo.waitFor({state:'detached',timeout:10000})}
    await row('11-company-night','.nm-todo',true);
    await g.locator('[data-chip=talk]').first().click();
    // DEC-425: 대화창을 띄우지 않고 LINK 방으로 감
    await g.locator('.pane-chat .lkx-answer-row button').first().waitFor({timeout:30000});
    assert.equal(await g.locator('.df-talk').count(),0,'밤에 옆 대화창이 뜨지 않음');
    await t.close();
  }
  // ⑨ 가장 붐비는 아침 윗줄(톡 둘 · 제안 · 살필 일 · 알림)
  {
    const t=await open(saves.busy),{g}=t;
    await g.locator('[data-arc=home]').waitFor({timeout:30000});
    assert.equal(await g.locator('[data-chip=risk]').count(),1,'살필 일 칩');
    for(const width of [720,844]){
      await t.p.setViewportSize({width,height:width===720?406:390});await t.p.waitForTimeout(500);
      const r=await g.locator('.arc-news').first().evaluate(e=>{const bs=[...e.querySelectorAll('button')].map(x=>x.getBoundingClientRect());
        const other=[...e.closest('.arc').querySelectorAll('.arc-dday,.arc-menu')].map(x=>x.getBoundingClientRect());
        return {tops:new Set(bs.map(b=>Math.round(b.top))).size,min:Math.min(...bs.map(b=>Math.min(b.width,b.height))),
          hit:bs.some(b=>other.some(q=>Math.min(b.right,q.right)-Math.max(b.left,q.left)>2&&Math.min(b.bottom,q.bottom)-Math.max(b.top,q.top)>2))};});
      assert.equal(r.tops,1);assert.ok(r.min>=43,width+' 누르는 칸 '+r.min);assert.equal(r.hit,false,width+' 겹침');
      if(SHOTS)await t.p.screenshot({path:SHOTS+'/13-company-busy-'+width+'.png'});
    }
    await t.close();
  }
  // ⑩ 닫힌 방 · 2주차 하루 화면: 「들어주기」 칩 → 일정 전 한 줄
  {
    const t=await open(saves.closed),{g}=t;
    await g.locator('.df-day').waitFor({timeout:30000});
    await dismissReport(g);
    const chip=g.locator('[data-chip=card]');
    await reveal(g,chip);
    await chip.waitFor({timeout:30000});
    assert.match(await chip.innerText(),/^들어주기 · /);
    await t.shot('14-listen-chip');
    await chip.click();
    await g.locator('[data-half-line]').first().waitFor({timeout:15000});
    assert.equal(await g.locator('[data-chip=card]').count(),0);
    await t.shot('15-listen-done');
    await t.p.waitForTimeout(1800);
    const st=state(await t.read());
    assert.ok(!planned(st,'t-stamina'));assert.equal(st.urgentBooked.length,1);
    await t.close();
  }
  // ⑪ 첫 주 HOME: 닫힌 방 카드 → 확인 시트 「들어주기」
  {
    const t=await open(saves.hero),{g}=t;
    const hero=g.locator('[data-chip=card], .hm-hero[data-hero=offer]').first();
    await reveal(g,hero);
    await hero.waitFor({timeout:30000});
    await hero.click();
    await g.locator('.hm-sheet [data-confirm-put]').waitFor({timeout:15000});
    assert.match(await g.locator('[data-confirm-put]').innerText(),/일정 전에 30분 볼게요/);
    await t.shot('16-hero-listen');
    await g.locator('.hm-confirm-acts .btn-primary',{hasText:'들어주기'}).click();
    await g.locator('[data-half-line]').first().waitFor({timeout:15000});
    await t.p.waitForTimeout(1800);
    const st=state(await t.read());
    assert.ok(!planned(st,'t-stamina'));assert.equal(st.urgentBooked.length,1);
    await t.shot('17-hero-done');
    await t.close();
  }
  console.log('urgent-link 통과');
} finally {
  await browser?.close();
  await server.close();
}

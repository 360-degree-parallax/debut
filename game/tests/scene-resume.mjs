// 장면 · 결과를 잃지 않기 + 하루 끝 확인 한 장 + 역할 회의 (2026-12-22).
// ① 주말 장면 중 새로고침 → 처음부터 다시, 효과는 한 번 ② 사건 결과 창 새로고침 ③ 장면 중 뒤로 가기 → 잠시 멈춤 · HOME · 이어 보기
// ④ 하루 마치기: 남은 일이 있으면 두 번, 없으면 한 번 ⑤ 역할 회의: 아직 정할 것 · 서브/리드/메인.
// 실행(game/에서): node tests/scene-resume.mjs   (화면 저장: SHOT_DIR=폴더)
import {createRequire} from 'node:module';
import {execSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createServer} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),execSync('npm root -g').toString().trim()+'/..']}));
const dir=process.env.SHOT_DIR;
if(dir)mkdirSync(dir,{recursive:true});
const server=await createServer({server:{host:'127.0.0.1',port:5231}});
await server.listen();
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const p=await browser.newPage({viewport:{width:1024,height:480},reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(10000);
  const url=new URL('?dev&layoutProbe&freeze&seed=12345',server.resolvedUrls.local[0]).href;
  await p.goto('about:blank');
  await p.goto(url,{timeout:60000});
  await p.locator('.start-photo').waitFor({timeout:60000});
  const ready=async()=>{await p.addStyleTag({content:'.devdock{display:none!important}'});await p.locator('.mtabs').waitFor()};
  const reload=async()=>{await p.reload({timeout:60000});await ready()};
  async function start(mode){
    await p.evaluate(async mode=>{
      const {act,newStoryGame,R}=await import('/src/game.ts');
      const {serialize}=await import('/src/core/save.ts');
      const {ensureHand}=await import('/src/core/hand.ts');
      const {prepareMissions,chooseMission}=await import('/src/core/mission-flow.ts');
      const {ensureFeed}=await import('/src/core/feed.ts');
      const {default:data}=await import('/data/feed.json');
      const s=newStoryGame(3);
      act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'OVERTIME');act.t4.done(s,false);
      s.day=7;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';
      ensureHand(s,R);prepareMissions(s,R);chooseMission(s,s.studio.mission.slate.ids[0],R);s.studio.mission.intro=null;
      s.calendar={comebacks:[],day0Weekday:0};s.firstWeek08={personal:[]};s.mode='active';
      // DEC-203: 2주차부터는 주말 방. 저장에 남은 옛 주말 장면(pendingScene)이 다시 나오는지 봄
      if(mode==='weekend'){s.day=12;s.pendingScene={stage:'intro',kind:'weekend',id:'out-0',day:12,hint:'이번 주 신보가 들어왔다.',result:'음반점 · 기획 +0.2'}}
      if(mode==='night'||mode==='clean'||mode==='reply'||mode==='result'){s.phase='night';s.minute=1260;}
      ensureFeed(s,R).tasks=[];s.chat=null;s.incidents=[];s.hand=null;
      if(mode==='night'){
        ensureFeed(s,R).tasks=[{uid:'draft:d7:T03',member:'T03',item:data.drafts.findIndex(d=>d.topic==='word:2'),day:7,kind:'draft',status:'open',chosen:null}];
      }
      if(mode==='reply'){
        const {ensureChat}=await import('/src/core/chat.ts');
        ensureChat(s).threads=[{id:'t:wait',kind:'dm',tpl:'test',room:'T01',members:['T01'],at:0,turn:0,status:'wait',read:true,chosen:[],vars:{},lines:[{from:'T01',at:0,text:'시험 연락'}]}];
      }
      if(mode==='result'){
        s.results.push({id:'test:result',day:7,minute:600,title:'시험 결과',approach:'확인',text:'결과 글',roll:null,changes:[{label:'체력',by:18}],relationNotes:[]});
        s.pendingResult={id:'test:result',urgent:false};
      }
      if(mode==='role'){const {openRoleMeeting}=await import('/src/core/team.ts');openRoleMeeting(s);s.phase='morning';}
      localStorage.clear();
      // 페이지를 떠나며 저장이 덮어쓰지 않게, 다음 문서가 열릴 때 넣음
      sessionStorage.setItem('seed-save',serialize(s));
    },mode);
    await reload();
  }
  await p.addInitScript(()=>{const v=sessionStorage.getItem('seed-save');if(v){sessionStorage.removeItem('seed-save');localStorage.setItem('debut-save',v)}});
  const saved=()=>p.evaluate(()=>{window.dispatchEvent(new Event('pagehide'));return JSON.parse(localStorage.getItem('debut-save'))});
  async function shots(name){
    if(!dir)return;
    for(const [width,height] of [[667,375],[844,390],[1024,480],[1366,768]]){
      await p.setViewportSize({width,height});
      await p.waitForTimeout(400);
      await p.screenshot({path:`${dir}/${name}-${width}x${height}.png`,animations:'disabled'});
    }
    await p.setViewportSize({width:1024,height:480});
    await p.waitForTimeout(300);
  }
  // 작은 글자 · 작은 버튼 · 옆으로 넘침
  const sane=async(root,label)=>{
    const bad=await p.locator(root).first().evaluate(el=>{
      const out=[];
      for(const b of el.querySelectorAll('button')){const r=b.getBoundingClientRect();if(r.width&&(r.height<43.5||r.width<43.5))out.push('버튼 '+b.textContent+' '+Math.round(r.width)+'x'+Math.round(r.height))}
      if(el.scrollWidth>el.clientWidth+1)out.push('옆 넘침 '+el.scrollWidth+'>'+el.clientWidth);
      return out;
    });
    assert.deepEqual(bad,[],label);
  };
  const scene=p.locator('[data-weekend-scene]');
  const dialog=p.locator('.scene-pause');

  // ① 주말 장면
  await start('weekend');
  await scene.waitFor();
  const before=await saved();
  assert.ok(before.pendingScene,'장면이 저장에 남음');
  await reload();
  await scene.waitFor();
  const after=await saved();
  assert.deepEqual([after.manager,after.log.length,after.processed],[before.manager,before.log.length,before.processed],'새로고침해도 효과는 한 번');

  // ③ 장면 중 뒤로 가기
  await p.goBack();
  await dialog.waitFor();
  await shots('pause');
  await sane('.scene-pause','잠시 멈춤');
  await p.goBack(); // 창 위에서 뒤로 = 창 닫기
  await dialog.waitFor({state:'detached'});
  await scene.waitFor();
  await p.goBack();
  await dialog.locator('button',{hasText:'HOME으로'}).click();
  await p.locator('[data-scene-held]').waitFor();
  assert.equal(await p.locator('.wke-action:visible').count()+await p.locator('.wkr-go:visible').count(),0,'장면을 건너뛸 길이 없음');
  await p.locator('.mtabs button',{hasText:'TEAM'}).click();
  assert.equal(await p.locator('[data-scene-held]:visible').count(),0);
  await p.locator('.mtabs button',{hasText:'HOME'}).click();
  await p.locator('[data-scene-held] button').click();
  await p.locator('[data-weekend-scene] .sl-controls').waitFor();
  await p.locator('.vn-skip:visible').click();
  await p.locator('.weekend-answers .choice').first().waitFor();
  assert.equal(await p.locator('.weekend-answers .choice').count(),2);
  await p.locator('.weekend-answers .choice').first().click();
  await p.locator('.weekend-answers').waitFor({state:'detached'});
  await reload();
  await scene.waitFor();
  assert.equal((await saved()).pendingScene.stage,'response');
  await p.locator('.vn-skip:visible').click();
  await p.locator('.we-go').click();
  await p.locator('.wkr').waitFor();
  assert.equal((await saved()).pendingScene,undefined);

  await reload();
  await p.locator('.wkr-go',{hasText:'나가 보기'}).click();
  await p.locator('.wkr-scene').waitFor();
  await reload();
  await p.locator('.wkr-scene').waitFor();
  while(await p.locator('.wkr-next').count())await p.locator('.wkr-next').click();
  // 앞에서 고른 이야기라 재회(답 없음): 「다녀오기」
  await p.locator('.wkr-answer,.wkr-scene .wkr-go:not(.wkr-next)').first().click();
  const grown=await saved();
  await reload();
  await p.locator('.wkr-gain').waitFor();
  const again=await saved();
  assert.deepEqual([again.manager,again.processed],[grown.manager,grown.processed],'주말 방도 효과는 한 번');

  // ② 결과 창
  await start('result');
  const card=p.locator('.rcard.reveal');
  await card.waitFor();
  await reload();
  await card.waitFor();
  await card.locator('button',{hasText:'확인'}).click();
  await card.waitFor({state:'detached'});
  await reload();
  assert.equal(await card.count(),0);

  // ④ 하루 끝: 남은 일이 있으면 두 번, 없으면 한 번
  const end=p.locator('.ws-actions .mainbtn',{hasText:'하루 마치기'});
  const sheet=p.locator('.end-day');
  await start('night');
  await end.click(); // 한 번
  await sheet.waitFor();
  assert.equal(await sheet.locator('h2').textContent(),'하루를 마칠까요?');
  assert.equal(await sheet.locator('[data-end=review]').count(),1);
  assert.equal(await sheet.locator('.end-go').isDisabled(),true,'검수는 넘길 수 없음');
  await shots('endday');
  if(process.env.SHOT_ENDDAY) await p.screenshot({path:process.env.SHOT_ENDDAY});
  // 안내 글은 실제 바탕(어두운 창, DEC-209)에서 4.5:1 이상
  const ratio=await sheet.locator('li small').first().evaluate(e=>{const rgb=c=>c.match(/[\d.]+/g).map(Number);const lum=c=>{const l=rgb(c).slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*l[0]+.7152*l[1]+.0722*l[2]};
    let b=e;while(b&&(rgb(getComputedStyle(b).backgroundColor)[3]??1)<.9)b=b.parentElement;
    const a=lum(getComputedStyle(e).color),z=lum(b?getComputedStyle(b).backgroundColor:'rgb(255,255,255)');return (Math.max(a,z)+.05)/(Math.min(a,z)+.05)});
  assert.ok(ratio>=4.5,'안내 글 대비 '+ratio);
  await sane('.end-day','하루 끝 확인');
  await p.goBack(); // 시트에서 뒤로 = 닫기
  await sheet.waitFor({state:'detached'});
  // 넘길 수 있는 남은 일(답장): 「하루 마치기」 두 번이면 끝
  await start('reply');
  await end.click();
  await sheet.waitFor();
  assert.equal(await sheet.locator('[data-end=link] button').textContent(),'답장');
  await sheet.locator('.end-go').click(); // 두 번
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('debut-save')).day===8,null,{timeout:15000});
  await start('clean');
  await end.click(); // 한 번
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('debut-save')).day===8,null,{timeout:15000});
  assert.equal(await sheet.count(),0);

  // ⑤ 역할 회의
  await start('role');
  const meet=p.locator('.tm-roles');
  await meet.waitFor();
  const missing=meet.locator('.tm-missing');
  assert.match(await missing.textContent(),/^아직 정할 것: 리더 · 센터 · /);
  const rows=meet.locator('.tm-row');
  await rows.nth(0).locator('.tm-chip').first().click();
  assert.match(await missing.textContent(),/^아직 정할 것: 센터 · /);
  await rows.nth(1).locator('.tm-chip').nth(1).click();
  const axes=await rows.count()-2;
  for(let i=0;i<axes;i++)await rows.nth(2+i).getByRole('radio',{name:'메인'}).first().click();
  assert.equal(await missing.count(),0);
  assert.equal(await meet.locator('.tm-ok').isEnabled(),true);
  await rows.nth(2).getByRole('radio',{name:'메인'}).nth(1).click();
  assert.match(await rows.nth(2).locator('.tm-moved').textContent(),/서브로 바뀌었어요/);
  assert.equal(await rows.nth(2).locator('[aria-checked=true]',{hasText:'메인'}).count(),1,'메인은 한 명');
  await sane('.tm-roles','역할 회의');
  await meet.locator('.tm-ok').scrollIntoViewIfNeeded();
  await shots('role');

  assert.deepEqual(errors,[]);
  console.log('장면 새로고침 · 결과 창 · 뒤로 가기 · 하루 끝 확인 · 역할 회의 OK');
} finally {
  await browser?.close();
  await server.close();
}

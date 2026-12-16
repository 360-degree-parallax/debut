// Run against a local Vite dev server. Each viewport has an isolated browser context.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
async function check(width,height){
  const page=await browser.newPage({viewport:{width,height}});
  page.setDefaultTimeout(4500);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const loc=s=>page.locator(s).first();
  const click=s=>loc(s).click();
  const shot=async name=>{
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(x=>x.offsetWidth).map(x=>x.decode().catch(()=>{})))});
    if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/'+width+'-'+name+'.png'});
    for(const sel of ['.sbar','.mtabs','.pu-bar','.pu-subtabs','[data-pulse-write]']){
      const rect=await loc(sel).boundingBox();
      assert(rect&&rect.y>=0&&rect.y+rect.height<=height+1&&rect.x>=0&&rect.x+rect.width<=width+1,sel);
    }
  };
  await page.goto(process.argv[2]||'http://127.0.0.1:5173/',{timeout:30000});
  await page.evaluate(async()=>{
    const {act,newStoryGame,R}=await import('/src/game.ts');
    const {serialize}=await import('/src/core/save.ts');
    const {ensureHand}=await import('/src/core/hand.ts');
    const {prepareMissions,chooseMission}=await import('/src/core/mission-flow.ts');
    const {feedNight}=await import('/src/core/feed.ts');
    const {default:d}=await import('/data/feed.json');
    const {default:news}=await import('/data/scoop.json');
    const s=newStoryGame(3);
    act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');
    act.t4.done(s,true);act.t4.nameGroup(s,'OVERTIME');act.t4.done(s,false);
    s.day=7;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';
    ensureHand(s,R);prepareMissions(s,R);chooseMission(s,s.studio.mission.slate.ids[0],R);
    s.studio.mission.intro=null;s.day=12;feedNight(s,R);s.day++;s.minute=1080;
    const at=s.day*1440+s.minute-30;
    s.feed.posts.push({id:'sample',kind:'member',author:'T03',reviewPhoto:'selfie',at,
      text:d.drafts.find(x=>x.topic==='word:2').fixed,photo:null,likes:1284,comments:2,
      lines:d.comments.good[0].slice(0,2),signal:null});
    d.buzz.filter(x=>x.on==='official_good').forEach((x,i)=>s.feed.buzz.push({
      id:'buzz'+i,at:at-i,title:x.title.replace('{그룹}',s.group.name),up:55+i,tag:x.tag,signal:null}));
    s.inbox.push({id:'feed:news:legal:1',channel:'news',text:news.feed.legal.split('.')[0],from:'system',to:'manager',day:s.day,minute:1030,read:false});
    localStorage.setItem('debut-save',serialize(s));
  });
  await page.reload({timeout:30000});
  await loc('.mtabs').waitFor();
  if(await loc('.hm-detail .pickback').isVisible())await click('.hm-detail .pickback');
  await page.locator('.mtabs button',{hasText:'PULSE'}).click();
  await click('.pl-summary[data-post=sample]');
  await loc('.pl-detail .wr-photo').waitFor();
  await shot('feed');
  await click('.pl-detail .gp-tabs button:last-child');
  await click('.pl-feed .pulse .gp-tabs button:last-child');
  await loc('.pl-summary[data-post=sample]').waitFor();
  await click('.pl-fans');
  await loc('.pl-search').waitFor();
  await shot('fans');
  const name=await page.locator('.fp-row .pu-l1 b').nth(1).innerText();
  await loc('.pl-search').fill(name);
  assert.equal(await loc('.pu-fname').innerText(),name);
  await click('.pu-switch');
  assert.equal(await loc('.pu-switch').getAttribute('aria-checked'),'true');
  await click('.pu-subtabs .t-buzz');
  await click('.bz-post');
  await shot('buzz');
  await click('.bz-actions button:last-child');
  await click('.bz-actions button:last-child');
  assert.match(await loc('.bz-actions [role=status]').innerText(),/저장됨/);
  await click('.pu-subtabs .t-scoop');
  await click('.sc-story');
  await shot('scoop');
  await click('.pu-subtabs .t-pulse');
  await click('[data-pulse-write]');
  await loc('.ps-grid').waitFor();
  await shot('write');
  assert(await loc('.pl-options>.ps-group').evaluate(el=>el.scrollHeight<=el.clientHeight+1));
  assert(await loc('.pu-live').evaluate(el=>el.scrollHeight<=el.clientHeight+1));
  assert(await loc('[data-reserve]').isDisabled());
  await page.locator('.ps-grid .ps-opt').nth(1).click();
  const before=await loc('.pu-live .pu-text').innerText();
  await click('.pl-tone .ps-opt');
  assert.notEqual(before,await loc('.pu-live .pu-text').innerText());
  await click('.ps-foot .ps-opt');
  await click('[data-reserve]');
  await loc('.ps-body').waitFor({state:'hidden'});
  await click('[data-pulse-write]');
  await loc('.pu-reserved').waitFor();
  await shot('reserved');
  assert.deepEqual(errors,[]);
  console.log(width,height,'PASS');
  await page.close();
}
try{for(const [w,h] of [[844,390],[1363,800],[667,375]])await check(w,h)}
finally{await browser.close()}

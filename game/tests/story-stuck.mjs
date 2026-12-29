// 이야기 장면이 멈추거나 겹치지 않게(2026-12-29 시험 플레이 제보).
// ① 2주차에 목표를 둘 고른 월요일: 첫 이야기가 끝나면 둘째 이야기가 첫 줄부터 나오고 끝까지 넘어간다
// ② 회사 일정이 도는 중에 관계 장면(후렴 영상)이 떠 있으면 게임 시계가 멈추고, 전화가 와도 장면이 바뀌지 않는다
// 실행(game/에서): node tests/story-stuck.mjs   (화면 저장: SHOT_DIR=폴더)
import {createRequire} from 'node:module';
import {execSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createServer} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),execSync('npm root -g').toString().trim()+'/..']}));
const dir=process.env.SHOT_DIR;
if(dir)mkdirSync(dir,{recursive:true});
const server=await createServer({server:{host:'127.0.0.1',port:Number(process.env.PORT??5247)},logLevel:'error'});
await server.listen();
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const errors=[];
  async function open(mode,width,height){
    const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(15000);
    await p.addInitScript(()=>{const v=sessionStorage.getItem('seed-save');if(v){sessionStorage.removeItem('seed-save');localStorage.setItem('debut-save',v)}});
    await p.goto(new URL('?dev&layoutProbe&seed=12345',server.resolvedUrls.local[0]).href,{timeout:60000});
    await p.locator('.start-photo').waitFor({timeout:60000});
    await p.evaluate(async mode=>{
      const {act,newStoryGame,R}=await import('/src/game.ts');
      const {serialize}=await import('/src/core/save.ts');
      const {ensureHand}=await import('/src/core/hand.ts');
      const {prepareMissions,chooseMission}=await import('/src/core/mission-flow.ts');
      const {ensureChat}=await import('/src/core/chat.ts');
      const s=newStoryGame(3);
      act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'OVERTIME');act.t4.done(s,false);
      s.calendar={comebacks:[],day0Weekday:0};s.firstWeek08={personal:[]};s.mode='active';s.hand=null;s.incidents=[];
      s.minute=R.dayStartMinute;s.phase='morning';
      if(mode==='two'){
        s.day=7;ensureHand(s,R);prepareMissions(s,R);chooseMission(s,s.studio.mission.slate.ids[0],R);
        Object.assign(s.studio.mission,{selected:'group-video',also:'field',intro:'group-video',page:0,seen:[]});
        s.chat=null;
      }else{
        s.day=9;ensureHand(s,R);
        s.bondScenes={seen:{},pending:{id:'B17-T20',member:'T20',step:'start',day:8},lastCg:-99,chain:{}};
        const [a,b]=s.members.map(m=>m.id);
        act.enqueue(s,'train_joint','order',[a,b]);act.start(s);
        ensureChat(s).call={id:'call9:T03',member:'T03',script:'call_good_news',at:s.day*1440+s.minute+5,status:'ring',urgent:false,thread:null};
      }
      localStorage.clear();
      sessionStorage.setItem('seed-save',serialize(s));
    },mode);
    await p.reload({timeout:60000});
    await p.addStyleTag({content:'.devdock{display:none!important}'});
    return p;
  }
  const saved=p=>p.evaluate(()=>{window.dispatchEvent(new Event('pagehide'));return JSON.parse(localStorage.getItem('debut-save'))});
  const text=p=>p.locator('.vn .sl-text').innerText();
  const shot=(p,n,w,h)=>dir&&p.screenshot({path:`${dir}/${n}-${w}x${h}.png`,animations:'disabled'});
  await Promise.all([[720,406],[1363,800]].map(async([w,h])=>{
    let p=await open('two',w,h);
    await p.locator('.wm-vn').waitFor();
    assert.match(await p.locator('.wm-vn').getAttribute('aria-label'),/./);
    const first=await p.locator('.wm-vn').getAttribute('aria-label');
    for(let i=0;i<20&&await p.locator('.wm-vn').getAttribute('aria-label')===first;i++)await p.locator('.vn-next').click();
    assert.equal(await p.locator('.wm-vn').getAttribute('aria-label'),'언제?');
    await shot(p,'second-story',w,h);
    assert.match(await text(p),/저 나온 드라마 보셨어요/,'둘째 이야기가 첫 줄부터가 아님');
    let n=0;
    for(;n<20&&await p.locator('.wm-vn').count();n++){await p.locator('.vn-next').click();await p.waitForTimeout(60)}
    assert.equal(await p.locator('.wm-vn').count(),0,'둘째 이야기가 끝나지 않음');
    assert.equal(n,9,'둘째 이야기 아홉 줄을 다 읽지 않음');
    await p.close();

    p=await open('clock',w,h);
    const vn=p.locator('.vn[aria-label="후렴 영상"]');
    await vn.waitFor();
    const at=(await saved(p)).minute;
    await p.waitForTimeout(2500);
    await shot(p,'scene-clock',w,h);
    assert.equal((await saved(p)).phase,'running');
    assert.equal((await saved(p)).minute,at,'장면이 떠 있는데 시계가 감');
    assert.equal(await vn.count(),1,'읽던 장면이 다른 화면으로 바뀜');
    for(let i=0;i<10&&!await p.locator('.life-opts .opt').count();i++)await p.locator('.vn-next').click();
    await p.locator('.life-opts .opt').first().click();
    for(let i=0;i<10&&!await p.locator('.life-ok').count();i++)await p.locator('.vn-next').click();
    await p.locator('.life-ok').click();
    await vn.waitFor({state:'detached'});
    // 장면을 닫으면 시계가 다시 가고, 기다리던 도하 전화가 그때 온다
    await p.getByRole('button',{name:'나중에 걸기'}).waitFor();
    await shot(p,'call-after',w,h);
    const now=await saved(p);
    assert.ok(now.minute>at,'장면을 닫았는데 시계가 안 감');
    assert.equal(now.bondScenes.pending,null);
    await p.waitForTimeout(1500);
    assert.equal((await saved(p)).minute,now.minute,'전화가 울리는데 시계가 감');
    await p.close();
    console.log(w,h,'통과');
  }));
  assert.deepEqual(errors,[]);
  console.log('story-stuck 통과');
}finally{await browser?.close();await server.close()}

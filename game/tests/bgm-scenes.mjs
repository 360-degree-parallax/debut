// 전체 화면 장면에서 자리표(data/bgm.json scenes)대로 곡이 실제로 바뀌는지(DEC-245). 소리는 음소거.
// 게임 루트에서 vite build --outDir 폴더 뒤 DIST=폴더 node tests/bgm-scenes.mjs   (DIST가 없으면 dist)
import {createRequire} from 'node:module';
import {execSync} from 'node:child_process';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createServer,preview} from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),execSync('npm root -g').toString().trim()+'/..']}));
const ssr=await createServer({optimizeDeps:{noDiscovery:true},server:{middlewareMode:true,hmr:false},appType:'custom'});
const cases=[];
try{
  const load=f=>ssr.ssrLoadModule('/src/core/'+f+'.ts');
  const [{newGame},{RULES:R,TEST_FIXTURE:F},{devShow},an,{devOpenExit},{ensureActivity},sd,gl,{ensureLife},bd]=await Promise.all(['setup','config','shows','annual','exit','activity','stage-day','group-level','life','birthday'].map(load));
  const make=day=>{const s=newGame(5,F.memberIds,R,F);s.day=day;s.company.debutDay=0;s.firstWeek08={personal:[],practiceAnswer:'no'};return s};
  let s=make(100);devShow(s,true);s.concert.plan.live=false;cases.push(['콘서트',s,'stage']);
  s=make(100);an.devAnnual(s,'sports',R);cases.push(['운동대회 고르기',s,'meeting']);
  s=make(100);an.devAnnual(s,'sports',R);const e=ensureLife(s).sports.at(-1);an.answerSports(s,e.key,[s.members[0].id],R);an.runSports(s,e,R);cases.push(['운동대회 생중계',s,'practice']);
  for(const [k,want] of [['녹화','stage'],['샘','tense'],['공개','rest']]){s=make(100);an.devMaskedStage(s,k,R);cases.push(['가면 '+k,s,want])}
  s=make(100);devOpenExit(s,R);cases.push(['탈퇴 대화',s,'night']);
  s=make(0);for(s.day=0;s.day<24*R.idol.monthDays;s.day++)gl.closeLevelDay(s,R);cases.push(['졸업 날',s,'title']);
  // 음악방송: 활동 중인 판에 무대 하나를 열어 둠
  s=make(100);s.calendar={...F.calendar,comebacks:[98]};const a=ensureActivity(s,R);Object.assign(a,{phase:'live',cycle:1,comeback:98,started:98,lockerWeek:'none'});
  sd.openShow(s,a,R,{kind:'live',show:'music_lounge',grade:'success',line:''});a.today.step='live';cases.push(['음악방송 무대',s,'stage']);
  s=structuredClone(s);s.activity.today.step='board';cases.push(['음악방송 순위',s,'report']);
  // 생일(DEC-252): 자정 앞 밤 곡 → 톡을 보내면 피아노만 → 낮은 기본 → 저녁은 현악
  s=make(100);bd.devBirthday(s,R);const id=s.bonds.party.id,song=JSON.parse(fs.readFileSync('data/bgm.json','utf8')).map['birthday-'+id][0];
  cases.push(['생일 자정 앞',structuredClone(s),'night']);
  bd.sendBirthday(s,R,'exact',.2);cases.push(['생일 자정',structuredClone(s),song+'-thin']);
  bd.closeBirthday(s);s.day++;s.phase='morning';s.minute=14*60;s.bonds.party.open='noon';cases.push(['생일 낮',structuredClone(s),song]);
  s.phase='night';s.minute=20*60;s.bonds.party.noon=0;s.bonds.party.open='evening';cases.push(['생일 저녁',structuredClone(s),song+'-warm']);
}finally{await ssr.close()}
const server=await preview({build:{outDir:process.env.DIST??'dist'},preview:{host:'127.0.0.1',port:5511,strictPort:false}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--mute-audio','--autoplay-policy=no-user-gesture-required','--disable-blink-features=AutomationControlled']});
try{
  await Promise.all(cases.map(async([name,s,want])=>{
    const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,reducedMotion:'reduce'});
    const bad=[];p.on('pageerror',e=>bad.push(e.message));
    await p.addInitScript(seed=>{
      if(window===top&&!localStorage.getItem('debut-save'))localStorage.setItem('debut-save',JSON.stringify(seed));
      window.__a=[];const o=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){window.__a.push(this);return o.call(this)};
    },s);
    await p.goto(server.resolvedUrls.local[0]+'?dev');
    await p.waitForTimeout(2500);
    const f=p.frames().at(-1);
    await f.evaluate(()=>{for(const t of ['pointerdown','touchend','click'])document.body.dispatchEvent(new Event(t,{bubbles:true}))});
    await p.keyboard.press('Shift');
    await p.waitForTimeout(1800);
    const now=()=>f.evaluate(()=>window.__a.filter(a=>a.loop&&!a.paused&&a.src).map(a=>a.src.split('/').pop().replace(/\.\w+$/,'')).pop());
    const got=await now(),text=(await f.evaluate(()=>document.body.innerText)).replace(/\s+/g,' ').slice(0,60);
    console.log(got===want?'OK ':'!! ',name,'곡',got,'기대',want,'|',text);
    assert.equal(got,want,name);assert.deepEqual(bad,[],name);
    await p.close();
  }));
}finally{await browser.close();await server.close()}

// 밝은 화면의 글자 대비와 뒤로 버튼 검사 — 수첩 다섯 탭 · 주간 일정 · 출석 · 활력 창(2026-12-22: 수첩 제목이 흰 바탕에 흰 글자, 작은 폰에서 뒤로 버튼이 눌리지 않았음).
// 실행(game/에서): node tests/readable.mjs
import {createRequire} from 'node:module';
import {execSync} from 'node:child_process';
import {createServer} from 'vite';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),execSync('npm root -g').toString().trim()+'/..']}));
const server=await createServer({server:{host:'127.0.0.1',port:5196}});
await server.listen();
let browser;
const bad=[];
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  for (const [width,height] of [[667,375],[844,390],[1024,480],[1366,768]]) {
    const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
    p.on('pageerror',e=>bad.push(width+' 오류: '+e.message));
    p.setDefaultTimeout(10000);
    const url=new URL('?dev&layoutProbe&freeze&seed=12345',server.resolvedUrls.local[0]);
    await p.goto(url.href,{timeout:60000});
    await p.locator('.start-photo').waitFor({timeout:60000});
    const button=label=>p.locator('button:visible').filter({hasText:label}).first().click();
    async function start(mode, query='&edition=free') {
      const at=url.href+query;
      await p.evaluate(async mode => {
        localStorage.clear();
        const {act,newStoryGame,R} = await import('/src/game.ts');
        const {serialize} = await import('/src/core/save.ts');
        const {ensureHand} = await import('/src/core/hand.ts');
        const {prepareMissions,chooseMission} = await import('/src/core/mission-flow.ts');
        const {ensureFeed} = await import('/src/core/feed.ts');
        const {default:data} = await import('/data/feed.json');
        const s = newStoryGame(3);
        act.nameCompany(s,'일신기획');
        act.prologue(s,'매니저','f','nerve');
        act.t4.done(s,true);
        act.t4.nameGroup(s,'OVERTIME');
        act.t4.done(s,false);
        s.day=7; s.hand=null; s.minute=R.dayStartMinute; s.phase='morning';
        ensureHand(s,R);
        prepareMissions(s,R);
        chooseMission(s,s.studio.mission.slate.ids[0],R);
        s.studio.mission.intro=null;
        s.calendar={comebacks:[],day0Weekday:0};
        s.firstWeek08={personal:[]};
        s.mode='active';
        if (mode==='tuesday') s.day=8;
        if (mode==='weekend') s.day=12;
        if (mode==='night') { s.phase='night'; s.minute=1260; }
        if (mode==='gate') { s.day=27; s.phase='night'; s.minute=1260; s.studio=null; }
        const uid='draft:d7:T03';
        ensureFeed(s,R).tasks=[{uid,member:'T03',item:data.drafts.findIndex(d=>d.topic==='word:2'),
          day:7,kind:'draft',status:'open',chosen:null}];
        s.inbox.push({id:'feed:'+uid,day:7,minute:480,channel:'mail',from:'T03',to:'manager',text:'PULSE에서 검수',read:false});
        localStorage.setItem('debut-save',serialize(s));
      },mode);
      await p.goto(at,{timeout:60000});
      await p.addStyleTag({content:'.devdock{display:none!important}'});
      await p.locator('.mtabs').waitFor();
    }
    // 단색 바탕 위 글자만 잰다. 그림 · 그라데이션 위 글자와 비활성 버튼은 건너뜀.
    const faint=(root='.pane-me')=>p.evaluate(root=>{
      const rgb=c=>(c.match(/[\d.]+/g)??[]).map(Number);
      const lum=c=>{const [r,g,b]=c.slice(0,3).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b;};
      const out=new Set();
      const walk=document.createTreeWalker(document.querySelector(root),NodeFilter.SHOW_TEXT);
      while(walk.nextNode()){
        const text=walk.currentNode.data.trim(), el=walk.currentNode.parentElement;
        if(!text||!el.checkVisibility({opacityProperty:true,visibilityProperty:true})||el.closest(':disabled,option,select'))continue;
        const layers=[];let base=null;
        for(let n=el;n;n=n.parentElement){
          const st=getComputedStyle(n);
          if(st.backgroundImage!=='none')break;
          const c=rgb(st.backgroundColor);
          if((c[3]??1)===1){base=c;break;}
          if(c[3]>0)layers.push(c);
        }
        if(!base)continue;
        for(const c of layers.reverse())base=[0,1,2].map(k=>c[k]*c[3]+base[k]*(1-c[3]));
        const fg=rgb(getComputedStyle(el).color), a=lum(fg), b=lum(base);
        const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
        if(ratio<3)out.add(ratio.toFixed(2)+' '+el.tagName+'.'+el.className+' 「'+text.slice(0,18)+'」');
      }
      return [...out];
    },root);
    // 옛 수첩 다섯 갈래(업무 · 멤버 · 관계 · 기록 · 대본)는 TEAM 안(DEC-201): 화면마다 글자 대비를 잼
    await start('day');
    const sweep=async name=>{
      await p.evaluate(()=>document.querySelectorAll('.pane-me details').forEach(d=>{d.open=true;}));
      await p.waitForTimeout(80);
      for(const f of await faint('.pane-me'))bad.push([width,'TEAM',name,f].join(' '));
    };
    const teamTab=async name=>{await p.locator('.mtabs button').filter({hasText:'TEAM'}).first().click();await p.locator('.pane-me .nb-tabs button').filter({hasText:name}).first().click();};
    await teamTab('멤버');await sweep('멤버');
    await p.locator('.t1-card.on').click();await sweep('멤버 크게');
    // DEC-240: 옛 프로필 · 오늘 업무는 수첩(멤버 쪽 · 업무 쪽)에서 잼
    await p.locator('.t1-name').click();await p.locator('.dk-wide .nb-detail').waitFor();
    for(const f of await faint('.dk-wide'))bad.push([width,'수첩','멤버 쪽',f].join(' '));
    await p.locator('.dk-tabs [data-tab="task"]').click();
    for(const f of await faint('.dk-todo'))bad.push([width,'수첩','업무 쪽',f].join(' '));
    await p.locator('.dk-x').click();
    await teamTab('관계');await sweep('관계');
    await p.locator('[data-team-rellist]').click();await sweep('관계 목록');
    await teamTab('지나온 길');await sweep('지나온 길');
    if(await p.locator('.rw-tile[data-kind=scene]').count()){await p.locator('.rw-tile[data-kind=scene]').last().click();await p.waitForTimeout(420);await sweep('장면 크게');if(await p.locator('.rw-more').count()){await p.locator('.rw-more').first().click();await sweep('그 주의 기록');await p.locator('.rw-sheet header button').click();}await p.locator('.rw-back').click();}
    if(await p.locator('[data-team-todo]').count()){await p.locator('[data-team-todo]').evaluate(e=>e.click());await sweep('남은 일');await p.locator('.rw-sheet header button').click();}
    if(await p.locator('.pane-me .ep-back').count())await p.locator('.pane-me .ep-back').click(); // DEC-233 빈 미리 보기는 탭을 덮음
    await teamTab('나와 회사');
    await sweep('사무실');
    for(const id of ['desk','growth','facility','money','dorm']){await teamTab('나와 회사');await p.locator(`[data-office="${id}"]`).click();await sweep(id);if(id==='desk')await p.locator('[data-manager] .sk-back').click();if(id==='money')await p.locator('.tr-money .tr-back').click();}
    await teamTab('나와 회사');await p.locator('[data-office="desk"]').click();await p.locator('[data-sky="care"]').click();await sweep('별자리 길');await p.locator('[data-manager="road"] .sk-back').click();await p.locator('[data-office="career"]').click();await sweep('사원증');await p.locator('[data-manager="card"] .sk-back').click();await p.locator('[data-manager="sky"] .sk-back').click();
    await start('tuesday'); // DEC-197: 월요일은 목표 화면이라 평일 HOME에서 봄
    await button('주간표');
    const back=p.locator('.hm-detail .pickback');
    await back.waitFor();
    const blocked=await back.evaluate(b=>{
      const r=b.getBoundingClientRect();
      return [.2,.5,.8].flatMap(x=>[.2,.5,.8].map(y=>[x,y])).filter(([x,y])=>!b.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y))).length;
    });
    if(blocked)bad.push(width+' 주간 일정 뒤로 버튼: 9점 중 '+blocked+'점이 가림');
    await start('day');
    await p.locator('.mtabs button').filter({hasText:'STORE'}).first().click();
    await button('출석 도장');
    await p.locator('.stamps .sh-day').first().waitFor();
    for(const f of await faint('.op-att'))bad.push([width,'출석',f].join(' '));
    if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/att-'+width+'.png'});
    await p.locator('.sb-vg').first().click();
    for(const f of await faint('.vg-shell'))bad.push([width,'활력 창',f].join(' '));
    if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/vg-'+width+'.png'});
    // 유료판(DEC-189 · 202, 기본): STORE 없이 설정의 진행 속도 · 저장과 구매 · 구매 화면. ?editiongate = 검사 브라우저도 사람처럼 막음
    await start('gate','&editiongate');
    if(await p.locator('.mtabs button').filter({hasText:'STORE'}).count())bad.push(width+' 유료판에 STORE 탭이 남음');
    await p.locator('.mtabs button').filter({hasText:'TEAM'}).first().click();
    await p.locator('.tm-gear').click();
    await p.locator('.speed-pick').waitFor();
    // 유료판은 패스 구매 없이 설정에서 배속을 바꿀 수 있다.
    const speed = p.locator('.speed-pick');
    for (const n of [2,3,1]) {
      await speed.locator(`button[data-speed="${n}"]`).click();
      const selected = speed.locator('button[aria-pressed="true"]');
      if (await selected.count() !== 1 || await selected.getAttribute('data-speed') !== String(n))
        bad.push(width+' 설정: '+n+'배 선택 오류');
    }
    for(const f of await faint('.st-settings'))bad.push([width,'설정',f].join(' '));
    await p.getByRole('tab',{name:'저장과 구매'}).click();
    for(const f of await faint('.st-settings'))bad.push([width,'설정 저장과 구매',f].join(' '));
    await p.locator('[data-open-purchase]').click();
    await p.locator('[data-purchase]').waitFor();
    for(const f of await faint('[data-purchase]'))bad.push([width,'구매 화면',f].join(' '));
    if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/buy-'+width+'.png'});
    await p.locator('[data-buy]').click();
    for(const f of await faint('[data-purchase]'))bad.push([width,'구매 화면(결제 미연결)',f].join(' '));
    await p.locator('[data-buy-later]').click();
    await p.close();
    console.log(width+'x'+height+' 확인');
  }
} finally { await browser?.close(); await server.close(); }
if(bad.length){console.error(bad.join('\n'));process.exitCode=1;}

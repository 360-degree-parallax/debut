// 구매 흐름(DEC-189 · 359 · #329): 무료는 8주차 둘째 월말 평가까지. 첫 월말 뒤에는 구매 화면 없이 지나감. 정산과 사진·예고를 마치면 한 번 안내 → 나중에 → 하루 마칠 때 다시 → 시험판 → 다음 날 → 새로고침 뒤에도 소유.
// 판매처가 연결된 경우(window.debutStoryStore): 가격 표시 · 구매 전 확인 · 복원.
import {createRequire} from 'node:module';
import {execSync} from 'node:child_process';
import {createServer} from 'vite';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),execSync('npm root -g').toString().trim()+'/..']}));
const server=await createServer({server:{host:'127.0.0.1',port:5233}});
await server.listen();
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const url=new URL('?dev&layoutProbe&freeze&seed=12345&editiongate',server.resolvedUrls.local[0]).href;
  const jobs=[];
  async function open(store,motion='reduce',pass,withEval=false,weekend=false,end=55){
    const p=await browser.newPage({viewport:{width:844,height:390},reducedMotion:motion});
    p.setDefaultTimeout(10000);
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    // store: true = 복원하면 소유 · 'fail' = 구매 실패 · 'none' = 복원해도 없음 · 'owned' = 처음부터 소유
    if(store)await p.addInitScript((kind)=>{
      let owned=kind==='owned';
      const fail=async()=>{throw new Error('x')};
      window.debutStoryStore={status:async()=>({owned,price:'₩9,800'}),
        purchase:kind==='fail'?fail:async()=>{},restore:async()=>{if(kind===true)owned=true}};
    },store);
    await p.goto(url,{timeout:60000});
    await p.locator('.start-photo').waitFor({timeout:60000});
    await p.evaluate(async({pass,withEval,weekend,end})=>{
      localStorage.clear();
      const {act,newStoryGame,enterMain,R}=await import('/src/game.ts');
      const {serialize}=await import('/src/core/save.ts');
      const {buildMonthReport}=await import('/src/core/notebook.ts');
      const s=newStoryGame(123);
      act.prologue(s,'영원','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
      enterMain(s);
      s.phase='night';s.minute=1260;s.studio=null;
      const step=end===27?0:1;
      if(step){s.day=27;buildMonthReport(s,R,[]);act.closeNotebook(s);(s.opening.t4.flags??={})['main:w04']='1'}
      s.day=end;
      if(buildMonthReport(s,R,[])?.month!==step+1)throw new Error(step+1+'번째 달 정산 없음');
      if(withEval){ // DEC-205: 월말 평가를 실제 판정 길로 만든 뒤 구매 화면까지 이어지는지
        const {openingNight,openEval}=await import('/src/core/opening.ts');
        const {TEST_FIXTURE}=await import('/src/core/config.ts');
        for(let i=0;i<=step;i++){
          const cp=R.opening.checkpoints[i];
          if(i)s.opening.evals.at(-1).seen=true;
          s.day=cp.day;s.opening.stage='play';s.opening.step=i;s.checkpoint={day:cp.day,name:cp.name,done:false,result:null};
          openingNight(s,R,TEST_FIXTURE);
          if(!openEval(s)?.month)throw new Error(cp.name+' 화면 기록 없음');
        }
      }
      // 토요일에 사람을 만난 주말의 일요일: 주말 장면이 열린 채 정산이 뜸
      if(weekend){
        s.phase='morning';s.minute=480;
        s.weekendRoom={turn:0,visits:{'meet-2':1},items:[],now:{week:7,pick:'meet-2',stage:'night',story:'intro',answer:0,gain:{skill:'coord',by:.6}}};
      }
      // 월말 평가의 공개 결과(통과 / 미통과) 문장 확인용
      if(pass!==undefined)s.opening.evals=[{step:1,day:55,debut:false,seen:true,pass,avg:pass?40:20,target:30}];
      localStorage.setItem('debut-save',serialize(s));
    },{pass,withEval,weekend,end});
    await p.goto(url,{timeout:60000});
    await p.addStyleTag({content:'.devdock{display:none!important}'});
    return {p,errors};
  }
  const day=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('debut-save')).state?.day??JSON.parse(localStorage.getItem('debut-save')).day);
  // 정산 노트북을 끝까지 넘겨 닫음
  async function closeReport(p,quit=false,first=false){
    await p.locator('.mbook').waitFor();
    for(let i=0;i<20&&await p.locator('.mbook').count();i++){
      const card=await p.locator('.rp-ask').count()
        ?p.locator('.rp-ask:not(:has(.rp-ans[aria-pressed=true])) .rp-ans:enabled') // 대표의 질문: 한 장 고르고 「건네기」
        :p.locator('.mr-card-btn[aria-pressed=false]:enabled');
      await (await card.count()?card.first():p.locator('.mr-act button:enabled')).click();
      await p.waitForTimeout(120);
    }
    if(first){
    const month=p.getByRole('dialog',{name:'WEEK 04 · 한 달',exact:true});
    await month.waitFor();
    assert.equal(await p.locator('[data-purchase]').count(),0);
    await month.locator('.vn-skip').click();
    await month.locator('[data-vn-end]').waitFor();
    assert.ok((await month.locator('.sl-text').innerText()).includes('표승재가 눈을 감은 사진도 저장했다.'));
    await month.locator('[data-vn-end]').click();
    await month.waitFor({state:'detached'});
    return;
    }
    // DEC-307: 사진 두 장 + 다음 주 뒷면 → 뒤집기 → 이어서 보기
    if(quit){ // 저장 도중 끄고 다시 들어오면 예고부터
      await p.locator('[data-lastday=cover]').waitFor();
      await p.waitForTimeout(450);
      await p.locator('[data-flip]').click();
      await p.waitForTimeout(900);
      await p.reload();await p.addStyleTag({content:'.devdock{display:none!important}'});
      await p.locator('[data-lastday=cover]').waitFor();
    }
    await preview(p);
  }
  async function preview(p){
    const scene=p.getByRole('dialog',{name:'다음 이야기 · 저희도 한 명 빠져요?',exact:true});
    await scene.waitFor();
    assert.equal(await p.locator('[data-purchase]').count(),0);
    await p.waitForTimeout(450);
    await scene.locator('[data-flip]').click();
    assert.ok((await scene.locator('.ld-text').innerText()).includes('차 문이 열린 채로 바깥에서 찬 바람이 들어왔다.'));
    assert.equal(await p.locator('[data-purchase]').count(),0);
    await p.waitForTimeout(450);
    await scene.locator('[data-lastday-next]').click();
    await scene.waitFor({state:'detached'});
  }
  jobs.push(async()=>{
    const {p,errors}=await open(false);
    await p.waitForTimeout(500);
    if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/flow-report.png'});
    assert.equal(await p.locator('[data-purchase]').count(),0,'정산을 닫기 전에는 구매 화면이 없어야 함');
    await closeReport(p);
    await p.locator('[data-purchase]').waitFor();
    if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/flow-buy.png'});
    await p.locator('[data-buy-later]').click();
    assert.equal(await p.locator('[data-purchase]').count(),0);
    assert.equal(await day(p),55);
    console.log('안내 → 나중에 OK');
    assert.deepEqual(errors,[]);
    await p.evaluate(async()=>{const {tryStartDay}=await import('/src/ui/edition-store.ts');if(tryStartDay(56))throw new Error('사지 않았는데 9주차가 열림')});
    await p.locator('.buy-words').waitFor();
    assert.equal(await p.locator('[data-lastday]').count(),0);
    await p.locator('[data-buy]').click();
    await p.locator('[data-buy-trial]').click();
    // 산 직후: 같은 화면에서 불이 켜지고 제목 · 한 줄 · 단추가 바뀜(DEC-330)
    await p.locator('[data-buy-resume]').waitFor();
    assert.equal(await p.locator('[data-unlocked]').count(),1);
    assert.match(await p.locator('.buy h2').innerText(),/^네,\s+다음 주에 봬요$/);
    assert.match(await p.locator('.buy-sub').innerText(),/모두 열렸어요/);
    assert.match(await p.locator('.buy-line').innerText(),/지금 저장 그대로 이어져요/);
    await p.waitForFunction(()=>getComputedStyle(document.querySelector('.buy-art .buy-day')).opacity==='1');
    assert.equal(await p.locator('[data-buy-later], [data-buy-restore]').count(),0);
    assert.match(await p.locator('[data-buy-resume]').innerText(),/^9주차 이어 하기$/);
    if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/flow-unlocked.png'});
    await p.locator('[data-buy-resume]').click();
    assert.equal(await p.locator('[data-purchase]').count(),0);
    await p.reload();
    assert.equal(await p.evaluate(async()=>(await import('/src/ui/edition-store.ts')).tryStartDay(56)),true);
    console.log('막힘 → 시험판 → 새로고침 뒤 소유 OK');
    await p.close();
  });
  jobs.push(async()=>{
    // 월말 정산이 토요일 만남 장면(전체 화면)보다 위에 떠야 눌러서 넘어감
    const {p,errors}=await open(false,'reduce',undefined,false,true);
    await p.locator('.wk-vn.wk-person').waitFor({state:'attached'});
    await closeReport(p);
    assert.deepEqual(errors,[]);
    console.log('토요일 만남이 있던 주말의 월말 정산 OK');
    await p.close();
  });
  jobs.push(async()=>{
    const {p,errors}=await open(true);
    await closeReport(p);
    await p.locator('[data-buy]:enabled').waitFor();
    assert.match(await p.locator('[data-buy]').innerText(),/^₩9,800에 이어 하기$/);
    assert.equal(await p.locator('.buy-full').count(),0,'판매처 가격에는 줄 그은 가격을 붙이지 않음');
    assert.equal(await p.locator('[data-buy-trial]').count(),0);
    if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/flow-store.png'});
    await p.locator('[data-buy]').click();
    await p.locator('.buy-pending').waitFor();
    assert.equal(await p.locator('[data-purchase]').count(),1,'확인되지 않은 구매로 열리면 안 됨');
    await p.locator('[data-buy-restore]').click();
    await p.locator('[data-buy-resume]').click();
    await p.locator('[data-purchase]').waitFor({state:'detached'});
    assert.deepEqual(errors,[]);
    console.log('판매처 연결 · 미확인 구매 거절 · 복원 → 열림 화면 OK');
    await p.close();
  });
  jobs.push(async()=>{ // 예고 도중 새로고침 → 예고부터. 이미 산 사람도 예고 두 화면은 보고 구매 화면 없이 넘어감
    const {p,errors}=await open('owned');
    await closeReport(p,true);
    await p.waitForTimeout(600);
    assert.equal(await p.locator('[data-purchase]').count(),0);
    assert.equal(await day(p),55);
    assert.deepEqual(errors,[]);
    console.log('예고 도중 새로고침 · 이미 산 사람 OK');
    await p.close();
  });
  // 판매처 실패 · 복원할 기록 없음: 화면에 남고 안내만
  jobs.push(async()=>{
    const {p,errors}=await open('fail');
    await closeReport(p);
    await p.locator('[data-buy]:enabled').waitFor();
    await p.locator('[data-buy]').click();
    await p.locator('.buy-pending').waitFor();
    assert.match(await p.locator('.buy-pending').innerText(),/확인하지 못했어요/);
    await p.locator('[data-buy-restore]:enabled').click();
    assert.equal(await p.locator('[data-purchase]').count(),1);
    assert.equal(await p.locator('[data-unlocked]').count(),0);
    assert.deepEqual(errors,[]);
    console.log('판매처 실패 OK');
    await p.close();
  });
  jobs.push(async()=>{
    const {p}=await open('none');
    await closeReport(p);
    await p.locator('[data-buy-restore]:enabled').click();
    await p.getByText('복원할 구매 기록을 찾지 못했어요.').waitFor();
    console.log('복원 없음 OK');
    await p.close();
  });
  // 이미 산 상태(상태 확인만으로 확인): 열림 화면 없이 바로 닫힘
  jobs.push(async()=>{
    const {p,errors}=await open('owned');
    await closeReport(p);
    await p.waitForTimeout(600);
    assert.equal(await p.locator('[data-purchase]').count(),0);
    assert.equal(await p.locator('[data-unlocked]').count(),0);
    assert.deepEqual(errors,[]);
    console.log('이미 산 상태 → 바로 닫힘 OK');
    await p.close();
  });
  // 첫 화면(DEC-330): 제목 · 숫자 셋 · 네 사람 · 가격 · 나중에. 평가 통과 · 미통과는 같은 화면. 움직임은 누르면 끝, 줄이기에서는 없음
  for(const [motion,pass] of [['no-preference',true],['reduce',false]])jobs.push(async()=>{
    const {p,errors}=await open(false,motion,pass);
    await closeReport(p);
    await p.locator('.buy-words').waitFor();
    assert.match(await p.locator('.buy h2').innerText(),/^다음 주에도\s+나오세요\?$/);
    assert.deepEqual((await p.locator('.buy-stats li').allInnerTexts()).map(t=>t.replace(/\s+/g,'')),['100주이야기','39장CG','6가지새활동']);
    await p.waitForFunction(()=>[...document.querySelectorAll('.buy-cast img')].every(e=>e.complete&&e.naturalWidth));
    assert.deepEqual(await p.locator('.buy-cast img').evaluateAll(a=>a.map(e=>e.dataset.member)),['T01','T02','T03','T20']);
    assert.match(await p.locator('.buy-line').innerText(),/한 번만 결제, 광고 없음/);
    assert.equal(await p.locator('.buy-full').innerText(),'12,800원');
    assert.equal(await p.locator('[data-buy]').innerText(),'9,800원에 이어 하기');
    assert.ok(!/평가|팀 평균/.test(await p.locator('[data-purchase]').innerText()),'평가 결과 한 줄은 없음');
    assert.equal(await p.locator('[data-buy-restore]').count(),0,'판매처가 없으면 복원은 없음');
    const moving=()=>p.locator('.buy-words').evaluate(e=>getComputedStyle(e).animationName);
    if(motion==='reduce')assert.equal(await moving(),'none');
    else{
      assert.equal(await moving(),'buy-in');
      await p.mouse.click(600,100);
      assert.equal(await moving(),'none','누르면 바로 끝난 상태');
    }
    assert.deepEqual(errors,[]);
    console.log('첫 화면',motion,'· 평가',pass?'통과':'미통과','OK');
    await p.close();
  });
  // 설정(DEC-202): 두 탭의 기능이 모두 있고, 「전체 이용」에서 구매 화면 · 복원이 열림
  jobs.push(async()=>{
    const {p,errors}=await open(true);
    await closeReport(p);
    await p.locator('[data-buy-later]').click();
    await p.locator('.mtabs button',{hasText:'TEAM'}).click();
    await p.locator('.tm-gear').click();
    for(const q of ['[data-speed="1"]','[data-speed="2"]','[data-speed="3"]','[data-preview]'])assert.equal(await p.locator('.st-settings '+q).count(),1,q);
    for(const name of ['효과음','배경음','진동','대화 타이핑 효과','정지 일러스트','대화 선택 후 관계 변화 표시'])
      assert.equal(await p.getByRole('switch',{name,exact:true}).count(),1,name);
    await p.getByRole('switch',{name:'대화 타이핑 효과'}).click();
    assert.equal(await p.locator('[data-preview]').getAttribute('data-typing'),'off');
    await p.getByRole('switch',{name:'대화 선택 후 관계 변화 표시'}).click();
    assert.equal(await p.locator('.st-rel').count(),0);
    await p.getByRole('tab',{name:'저장과 구매'}).click();
    // DEC-223: 저장은 저장 화면 하나. 설정은 그 화면으로 보내고, 파일 받기 · 불러오기는 「파일로 옮기기」 안
    await p.locator('.st-saves').click();
    await p.locator('.dk-file').click();
    for(const name of ['파일로 받기','글 복사'])assert.equal(await p.getByRole('button',{name}).count(),1,name);
    assert.equal(await p.locator('.dk-files input[type=file]').count(),1);
    assert.equal(await p.locator('.dk-files summary',{hasText:'글로 불러오기'}).count(),1,'글로 불러오기');
    await p.locator('.dk-files-x').click();
    await p.locator('dialog.dk-save .dk-x').click();
    assert.match(await p.locator('.st-save figcaption').innerText(),/[0-9]+주차 [월화수목금토일]요일/);
    for(const name of ['음악 제작진과 라이선스','처음부터 다시'])assert.equal(await p.locator('.st-settings summary',{hasText:name}).count(),1,name);
    await p.locator('.st-settings summary',{hasText:'처음부터 다시'}).click();
    await p.getByRole('button',{name:'초기화',exact:true}).click();
    await p.locator('.st-reset').getByRole('button',{name:'취소',exact:true}).click();
    await p.locator('.st-reset').getByRole('button',{name:'초기화',exact:true}).waitFor();
    await p.locator('.st-settings [data-open-purchase]').click();
    await p.locator('[data-purchase]').waitFor();
    await p.locator('[data-buy-later]').click();
    await p.locator('.st-settings [data-restore]').click();
    await p.locator('[data-buy-resume]').click();
    assert.equal(await p.locator('[data-full=owned]').count(),1);
    assert.equal(await p.locator('.st-settings [data-open-purchase]').count(),0);
    await p.locator('.st-back').click();
    await p.locator('.pane-me .nb-tabs').waitFor();
    assert.deepEqual(errors,[]);
    console.log('설정 두 탭 · 기능 목록 · 구매 화면 · 복원 OK');
    await p.close();
  });
  // 아래 메뉴(DEC-202): 유료판은 STORE 없이 다섯 칸. 무료판은 STORE 그대로
  jobs.push(async()=>{
    const {p,errors}=await open(false);
    await closeReport(p);
    await p.locator('[data-buy-later]').click();
    const tabs=async()=>(await p.locator('.mtabs button').allInnerTexts()).map(t=>t.split('\n')[0].trim());
    assert.deepEqual(await tabs(),['HOME','LINK','PULSE','POST','TEAM']);
    await p.goto(url+'&edition=free');
    assert.deepEqual(await tabs(),['HOME','LINK','PULSE','POST','TEAM','STORE']);
    assert.deepEqual(errors,[]);
    console.log('아래 메뉴: 유료판 다섯 칸 · 무료판 STORE OK');
    await p.close();
  });
  for(const end of [27,55])jobs.push(async()=>{ // 월말 평가(새 화면) → 다음 달로 → 정산 → 첫 달은 그대로 다음 날, 둘째 달은 구매
    const {p,errors}=await open(false,'reduce',undefined,true,false,end);
    await p.locator('.mev-root, .mbook').first().waitFor();
    const playEval=async()=>{
      await p.waitForTimeout(400); // 화면 바뀐 직후 300ms는 입력을 받지 않음
      await p.locator('.mev-day.is-now').click();
      await p.waitForTimeout(400);
      if(end===55)await p.locator('.mev-card').first().click(); // 둘째부터는 누가 먼저 나갈지 바로 고름
      else{
      // DEC-343 첫 평가: 순서를 골라야 시작할 수 있고, 시작 전에는 몇 번이든 바꿈
      assert.equal(await p.locator('.mst-go').isDisabled(),true,'순서를 고르기 전에는 시작 단추가 잠겨야 함');
      await p.locator('.mst-face').last().click();
      await p.locator('.mst-face').first().click();
      assert.equal(await p.locator('.mst-face[aria-pressed=true]').count(),1);
      await p.locator('.mst-go').click();
      }
      await p.waitForTimeout(400);
      await p.locator('.mev-frame button.is-skip').click();
      await p.waitForTimeout(400);
      assert.equal(await p.locator('[data-purchase]').count(),0,'평가를 닫기 전에는 구매 화면이 없어야 함');
      if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/flow-eval.png'});
      await p.getByRole('button',{name:'다음 달로'}).click();
      await p.locator('.mev-root').waitFor({state:'detached'});
    };
    const evalFirst=await p.locator('.mev-root').count()>0;
    if(evalFirst)await playEval();
    await closeReport(p,false,end===27);
    if(!evalFirst){await p.locator('.mev-root').waitFor();await playEval();}
    if(end===27){ // DEC-359: 첫 월말 뒤에는 예고 · 구매 화면이 없고 5주차가 바로 열림
      await p.waitForTimeout(600);
      assert.equal(await p.locator('[data-purchase],[data-lastday]').count(),0);
      assert.equal(await p.evaluate(async()=>(await import('/src/ui/edition-store.ts')).tryStartDay(28)),true);
    }else await p.locator('[data-purchase]').waitFor();
    assert.equal(await day(p),end);
    assert.deepEqual(errors,[]);
    console.log((end===27?'첫':'둘째')+' 월말 평가('+(evalFirst?'정산 앞':'정산 뒤')+') → '+(end===27?'구매 화면 없이 이어짐':'구매 화면')+' OK');
    await p.close();
  });
  // 장면마다 새 창(저장이 따로)이라 셋씩 같이 돌림
  await Promise.all([0,1,2].map(async()=>{for(let job;job=jobs.shift();)await job()}));
}finally{await browser?.close();await server.close()}

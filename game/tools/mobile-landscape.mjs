import assert from 'node:assert/strict';
import {throughIntro,toSunHome} from './intro-check.mjs';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', {
  paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'],
}));
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
try {
  // 세로로 켜면 돌리기 안내만 뜨고 게임이 멈춤 → 가로로 돌리면 그 자리에서 이어짐(DEC-404). 놀이는 모두 가로에서 확인
  for (const [held,other] of [[390,844],[320,568],[375,667],[430,932],[768,1024],[844,390]]) {
    const page = await browser.newPage({ viewport:{width:held,height:other}, hasTouch:true, isMobile:true });
    const width=Math.max(held,other), height=Math.min(held,other);
    if (held === 390) {
      await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', {value:true}));
    }
    page.setDefaultTimeout(9000);
    const errors = [];
    page.on('pageerror', err=>errors.push(err.message));
    await page.goto(new URL('?dev&seed=12345',process.argv[2]).href);
    const game = page.frameLocator('iframe[title=DEBUT]');
    const input = game.locator('.start-photo');
    await input.evaluate(img=>img.decode());
    const portrait = async () => {
      await page.setViewportSize({width:height,height:width});
      await page.locator('#app[data-turn] .turn-note').waitFor();
      const v=await page.evaluate(()=>{
        const f=document.querySelector('iframe'),d=f.contentDocument,box=q=>document.querySelector(q).getBoundingClientRect();
        const say=box('.turn-say'),lock=box('.turn-note small'),title=box('.turn-note b'),hit=document.elementFromPoint(innerWidth/2,innerHeight*.37);
        document.querySelector('.game-stage').getAnimations().forEach(a=>{a.pause();a.currentTime=700;});
        const up=box('.game-stage');
        document.querySelector('.game-stage').getAnimations().forEach(a=>{a.currentTime=3600;});
        const flat=box('.game-stage');
        document.querySelector('.game-stage').getAnimations().forEach(a=>a.play());
        return {inert:f.inert,hidden:d.hidden,wide:f.contentWindow.innerWidth>f.contentWindow.innerHeight,game:hit===f,
          up:up.height>up.width&&up.top>=0&&up.bottom<=say.top,flat:flat.width>flat.height&&flat.left>=0&&flat.right<=innerWidth,
          text:say.bottom<=lock.top&&lock.bottom<=innerHeight&&title.left>=0&&title.right<=innerWidth&&document.documentElement.scrollWidth<=innerWidth,
          font:getComputedStyle(document.querySelector('.turn-note b')).fontFamily.includes('Pretendard')};
      });
      assert.deepEqual(v,{inert:true,hidden:true,wide:true,game:false,up:true,flat:true,text:true,font:true},'돌리기 안내 '+held);
    };
    const landscape = async () => {
      await page.setViewportSize({width,height});
      await page.locator('#app:not([data-turn])').waitFor();
      assert.deepEqual(await page.evaluate(()=>{const f=document.querySelector('iframe');return [f.inert,f.contentDocument.hidden,getComputedStyle(document.querySelector('.turn-note')).display];}),[false,false,'none']);
    };
    await portrait();
    await landscape();
    const check = async () => {
      await page.waitForFunction(()=> {
        const el = document.querySelector('iframe');
        if (!el) return false;
        const r=el.getBoundingClientRect();
        return Math.abs(r.width-innerWidth)<2 && Math.abs(r.height-innerHeight)<2;
      });
      assert.ok(await input.evaluate(el=>{
        // DEC-303: 화면을 채우고, 그림은 오른쪽 끝에 붙고, 왼쪽에 제목 → 게임 시작이 겹치지 않게 놓임
        const box=q=>document.querySelector(q).getBoundingClientRect();
        const art=el.getBoundingClientRect(),form=box('.start-form'),title=box('.start-title'),go=box('.start-go');
        return innerWidth>innerHeight && Math.abs(form.width-innerWidth)<2 && Math.abs(form.height-innerHeight)<2 &&
          Math.abs(art.right-innerWidth)<2 && Math.abs(art.height-innerHeight)<2 && art.width>innerWidth*.75 &&
          title.top>=0 && title.left>=0 && title.right<innerWidth/2 && title.bottom<=go.top &&
          go.height>=44 && go.left>=0 && go.right<innerWidth/2 && go.bottom<=innerHeight+1;
      }));
    };
    await check();
    assert.ok(await input.evaluate(img=>img.naturalWidth>0));
    await portrait();
    await landscape();
    await check();
    assert.equal(await game.locator('.pro-gender, .hire-pass').count(),0);
    assert.ok(await game.locator('.start-go').isEnabled());
    await game.locator('.start-go').tap();
    await throughIntro(game,async()=>{await portrait();await landscape();});
    await toSunHome(page,game);
    if (held === 390) {
      await page.setViewportSize({width:795,height:393});
      await page.evaluate(()=>{
        document.querySelector('#app').style.padding='0 34px 0 59px';
        dispatchEvent(new Event('resize'));
      });
      await page.waitForFunction(()=>document.querySelector('iframe').contentWindow.innerWidth>900);
    }
    assert.ok(await game.locator('.sun-home').evaluate((el,notch)=>{
      const box=s=>document.querySelector(s).getBoundingClientRect();
      const home=el.getBoundingClientRect(), top=box('.sun-top'), goal=box('.sun-seq.am');
      const faces=box('.sun-faces'), go=box('[data-sun-go]'), nav=box('.mtabs'), day=box('.sun-head');
      return home.x===0 && home.y===0 && Math.abs(home.right-innerWidth)<1 &&
        Math.abs(nav.bottom-innerHeight)<1 && top.bottom<=goal.top &&
        goal.bottom<=faces.top && faces.bottom<=nav.top && go.bottom<=nav.top && faces.right<=go.left &&
        (!notch || (day.left>=59/.85-1 && top.right<=innerWidth-34/.85));
    },held===390), 'HOME safe area '+held);
    if (held === 390) {
      const tab=name=>game.locator('.mtabs button',{hasText:name}).tap();
      await tab('PULSE');
      await game.locator('.pa-home .pa-post').first().waitFor();
      // 상태줄 · 본문 · 아래 탭 바탕은 화면 양 끝까지, 탭 단추는 노치 안전 여백 안에 둔다.
      assert.ok(await game.locator('nav.mtabs').evaluate(nav=>{
        const left=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--game-left'));
        const right=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--game-right'));
        const edge=s=>{const r=document.querySelector(s).getBoundingClientRect();return Math.abs(r.left)<1&&Math.abs(r.right-innerWidth)<1;};
        const buttons=[...nav.querySelectorAll('button')].map(b=>b.getBoundingClientRect());
        // PULSE는 공통 상태줄 없이 전체 화면(DEC-199). 상태줄이 다시 나타나면 실패.
        const hidden=!document.querySelector('header.sbar')?.getClientRects().length;
        // 상태줄이 없는 대신 PULSE의 제목 · 단추 · 글 줄 · 트렌드가 모두 노치 안전 여백 안에 있어야 함.
        const safe=[...document.querySelectorAll('.pa-logo, .pa-actions button, .pa-home .pa-post, .pa-trends, .pa-trends button')]
          .filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect());
        return left>0 && right>0 && edge('nav.mtabs') && hidden && edge('main.tabbed') &&
          safe.length>3 && safe.every(r=>r.left>=left-1 && r.right<=innerWidth-right+1 && r.top>=-1) &&
          buttons[0].left>=left-1 && buttons.at(-1).right<=innerWidth-right+1;
      }),'full-bleed tab bar inside safe area');
      // DEC-199: PULSE는 한 줄기. 익명 글 · 기사 줄을 눌러 겹친 화면이 열리고 닫히는지 확인.
      await game.locator('.pa-home .pa-post[data-buzz] .pa-postbody').first().tap();
      await game.locator('.bz-detail').waitFor();
      await game.locator('.bz-detail header button').last().tap();
      await game.locator('.bz-detail').waitFor({state:'detached'});
      if (await game.locator('.pa-home .pa-post[data-scoop]').count()) {
        await game.locator('.pa-home .pa-post[data-scoop] .pa-postbody').first().tap();
        await game.locator('.pu-layer :is(.pu-back, .pa-back)').first().tap();
        await game.locator('.pu-layer').waitFor({state:'detached'});
      }
      const toggle=game.locator('.read-toggle');
      const checkExpand=async list=>{
        await toggle.tap();
        assert.ok(await game.locator(list).first().isHidden());
        await toggle.tap();
        assert.ok(await game.locator(list).first().isVisible());
      };
      await tab('POST');
      await game.locator('.post.mx .po-list').waitFor();
      await tab('TEAM');
      await game.locator(".tm2-faces button").nth(2).tap(); // 멤버 바꾸기
      await game.locator(".tm2-head h2",{hasText:/^남도하/}).waitFor();
      await game.locator("[data-team-compare]").tap();
      await game.locator(".ts-col").nth(2).tap();
      await game.locator(".ts-col").nth(2).tap(); // 다시 누르면 상세
      await game.locator(".tm2-head h2",{hasText:/^남도하/}).waitFor();
      assert.equal(await game.locator('.tm2-skills li').count(),7);
      await game.locator('.t1-back').tap();
      assert.equal(await game.locator('.ts-col').count(),4);
      assert.ok(await game.locator('[data-team-star]').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      await game.locator('.ts-back').tap();
      await game.locator('.tm .nb-tabs button',{hasText:'나와 회사'}).tap();
      const spot=id=>game.locator(`.tm [data-office="${id}"]`).tap();
      const back=()=>game.locator('.tm .t1-back').tap();
      const fits=async selector=>assert.ok(await game.locator(selector).evaluate(el=>
        el.scrollWidth<=el.clientWidth+1),selector);
      assert.equal(await game.locator('.tm .to-spot').count(),4);
      await fits('.tm .to-scene');
      const bank=async()=>{
        await game.locator('.tr-money').waitFor();
        await fits('dialog.tr');
        await game.locator('[data-money-dated]').tap();
        await fits('[data-money-days] .mn-days-body');
        await game.locator('[data-money-days] .mn-close').tap();
        await game.locator('.tr-money .tr-back').tap();
      };
      await spot('money');
      await bank();
      await spot('growth');
      await fits('.tm .tc');
      await spot('money');
      await bank();
      await back();
      await spot('desk');
      assert.equal(await game.locator('.sk-cons').count(),5);
      await fits('.sk-stage');
      await game.locator('[data-sky="care"]').tap();
      assert.equal(await game.locator('.sk-node').count(),9);
      await fits('.sk-stage');
      await game.locator('[data-manager="road"] .sk-back').tap();
      await game.locator('[data-manager="sky"] .sk-back').tap();
      await tab('HOME');
      await page.evaluate(()=>document.querySelector('#app').style.padding='');
      await page.setViewportSize({width,height});
    }
    await game.locator('[data-home-weekly]').tap();
    // 주간 A+B(DEC-173): 블록 화면이 먼저 뜨고 확정 버튼이 한 화면 안. 요일마다 오전 · 오후 고르기(DEC-340).
    await game.locator('.wb-overview').waitFor();
    assert.ok(await game.locator('.wb-overview .wb-cta').evaluate(el=>innerWidth<=innerHeight||el.getBoundingClientRect().bottom<=innerHeight+1));
    await game.locator('.wb-overview .wkd-card:enabled').first().tap();
    await game.locator('.wb-pick .wkd-span').waitFor();
    if (held > other) { // 주소창이 남아 낮아진 폰: 머리 줄의 뒤로 · 하루/오전/오후 · 탭이 서로 덮지 않음
      for (const [w,h] of [[844,340],[667,331]]) {
        await page.setViewportSize({width:w,height:h});
        await page.waitForFunction(()=>document.querySelector('iframe').contentWindow.innerHeight<=400);
        for (const half of ['오전','오후']) {
          await game.locator('.wb-pick .wkd-span button').filter({hasText:new RegExp('^'+half)}).tap();
          assert.deepEqual(await game.locator('.wb-pick .wkd-head').evaluate(head=>{
            const all=[...head.querySelectorAll('button,h2')].map(el=>[el.textContent.trim()||'뒤로',el.getBoundingClientRect()]).filter(([,r])=>r.width>2);
            return all.flatMap(([n,a],i)=>all.slice(i+1).filter(([,b])=>b.left<a.right-1&&b.right>a.left+1&&b.top<a.bottom-1&&b.bottom>a.top+1).map(([m])=>n+' / '+m));
          }),[]);
          // 연습 방식 줄이 멤버 이름표와 아래 판 사이에 다 보임
          assert.deepEqual(await game.locator('.wb-pick').evaluate(el=>{
            const box=q=>[...el.querySelectorAll(q)].map(x=>x.getBoundingClientRect());
            return box('.wl-pick>.wl-variants button').flatMap(a=>box('.wl-bottom>*, .wl-stage .wl-tag').filter(b=>
              b.left<a.right-1&&b.right>a.left+1&&b.top<a.bottom-1&&b.bottom>a.top+1).map(b=>[a.top,a.bottom,b.top,b.bottom].map(Math.round).join(' ')));
          }),[],half+' '+w+'×'+h);
          // 넣기 단추가 화면 안에 다 보이고, 아래는 안내 한 줄 자리(44px)까지만 비움(고르기 화면에는 아래 탭이 없음)
          const [cta,last]=await game.locator('.wb-pick').evaluate(el=>{
            const floor=Math.min(innerHeight,el.getBoundingClientRect().bottom),gap=x=>floor-x.getBoundingClientRect().bottom;
            return [gap(el.querySelector('.wkd-put .wb-cta')),Math.min(...[...el.querySelectorAll('.wkd-put .wb-cta,.wl-hint')].map(gap))];
          });
          assert.ok(cta>=-1&&last>=-1&&last<=44,'고르기 단추 위치 '+half+' '+w+'×'+h+' '+cta+' · '+last);
        }
      }
    }
    await page.setViewportSize({width,height});
    await game.locator('.devdock > summary').tap();
    await game.getByRole('button',{name:'빠른 시작(시험 멤버)'}).first().tap();
    // 저장을 불러오면 화면을 새로 그려 서랍이 저절로 닫힘(DEC-223). 아직 열려 있을 때만 닫음
    if (await game.locator('.devdock[open]').count()) await game.locator('.devdock > summary').tap();
    await game.locator('.mtabs button').first().waitFor();
    const picked = new Set(); // 고른 탭 모양은 어느 화면에서나 같음(DEC-283)
    for (const tab of ['HOME','LINK','PULSE','POST','TEAM']) { // 유료판은 STORE가 없음(DEC-202)
      await game.locator('.mtabs button',{hasText:tab}).tap();
      await game.locator('main.tabbed .pane:visible').first().waitFor();
      assert.ok(await game.locator('main.tabbed').evaluate(el=>innerWidth>innerHeight && Math.abs(el.getBoundingClientRect().width-innerWidth)<1));
      picked.add(await game.locator('.mtabs button[aria-current=page]').evaluate(el=>{
        const on=getComputedStyle(el), line=getComputedStyle(el,'::after');
        return [on.color,on.fontWeight,line.width,line.height].join(' ');
      }));
    }
    assert.equal(picked.size,1,[...picked].join(' / '));
    assert.deepEqual(errors,[]);
    console.log(held+'×'+other+' OK');
    await page.close();
  }
  // iOS 홈 화면 웹 앱이 가로 뷰포트를 화면보다 59px 짧게 잡는 경우(아이폰 실기 캡처 393 중 334): 화면 끝까지 채운다.
  for (const standalone of [true,false]) {
    const page = await browser.newPage({ viewport:{width:852,height:334}, hasTouch:true, isMobile:true });
    await page.addInitScript(on => {
      if (on) Object.defineProperty(navigator, 'standalone', {value:true});
      Object.defineProperty(screen, 'width', {get:()=>393});
      Object.defineProperty(screen, 'height', {get:()=>852});
    }, standalone);
    await page.goto(new URL('?dev&seed=12345',process.argv[2]).href);
    await page.frameLocator('iframe[title=DEBUT]').locator('.start-photo').waitFor();
    const want = standalone ? 393 : 334;
    await page.waitForFunction(h=>{
      const app=document.querySelector('#app').getBoundingClientRect(), frame=document.querySelector('iframe').getBoundingClientRect();
      return Math.abs(app.height-h)<1 && Math.abs(frame.bottom-h)<1 && Math.abs(frame.right-852)<1;
    }, want);
    console.log('852×334 '+(standalone?'홈 화면 웹 앱 → 393':'Safari → 334')+' OK');
    await page.close();
  }
} finally { await browser.close(); }

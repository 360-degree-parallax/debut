// 공백기 LINK 제안 수락 → 저장 재진입 → 주간표에서 작업실 배정.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', {
  paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'],
}));
const server = await createServer({ server: { host: '127.0.0.1', port: 5192 } });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  for (const [width, height] of [[1024,480],[844,390]]) {
    const p = await browser.newPage({ viewport: {width,height}, reducedMotion:'reduce' });
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(new URL('?dev&layoutProbe&freeze&seed=31',server.resolvedUrls.local[0]).href,{timeout:60000});
    await p.locator('.start-photo').waitFor({timeout:60000});
    await p.evaluate(async () => {
      const {act,newStoryGame,R} = await import('/src/game.ts');
      const {serialize} = await import('/src/core/save.ts');
      const {ensureHand} = await import('/src/core/hand.ts');
      const {prepareMissions,chooseMission} = await import('/src/core/mission-flow.ts');
      const {trySeed} = await import('/src/core/member-work.ts');
      const {replyChat} = await import('/src/core/chat.ts');
      const s = newStoryGame(31);
      act.nameCompany(s,'일신기획');
      act.prologue(s,'매니저','f','nerve');
      act.t4.done(s,true);
      act.t4.nameGroup(s,'OVERTIME');
      act.t4.done(s,false);
      s.day=98; s.hand=null; s.minute=R.dayStartMinute; s.phase='morning';
      s.calendar={comebacks:[200],day0Weekday:0};
      s.company.debutDay=0;
      s.checkpoint.done=true;
      s.firstWeek08={personal:[]};
      s.mode='offseason';
      for (const m of s.members) {
        const r=s.rel.mgr[m.id];
        Object.assign(r,{rapport:85,chemi:85,guard:10});
        delete r.stage;
      }
      ensureHand(s,R);
      prepareMissions(s,R);
      chooseMission(s,s.studio.mission.slate.ids[0],R);
      s.studio.mission.intro=null;
      const song=trySeed(s,R,s.calendar);
      for (const opt of ['go','solo','room']) {
        s.minute+=30;
        if (!replyChat(s,song.thread,opt,R)) throw Error(opt);
      }
      localStorage.setItem('debut-save',serialize(s));
    });
    await p.reload({timeout:60000});
    await p.addStyleTag({content:'.devdock{display:none!important}'});
    const click = label => p.locator('button:visible').filter({hasText:label}).first().click({timeout:12000});
    await click('직접 바꾸기'); // DEC-197: 월요일은 목표 네 장에서 시작
    const block = p.locator('.wb-card[data-block="1"]');
    await block.click({timeout:10000});
    await click(/^콘텐츠$/);
    await click('작업실');
    await click('에 넣기');
    await block.waitFor();
    assert.match(await block.innerText(),/작업실/);
    assert.deepEqual(errors,[]);
    console.log(width,height,'작업실 배정 통과');
    await p.close();
  }
} finally {
  await browser?.close();
  await server.close();
}

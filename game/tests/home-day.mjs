// DEC-228 회사 일정이 있는 날: 준비 날 하루와 음악방송 날 하루를 아침 → 밤까지. 568×320 · 993×459.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';
import { readMeet, skipEvening } from './skip-evening.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', {
  paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'],
}));
const server = await createServer({ server: { host: '127.0.0.1', port: 5193 } });
await server.listen();
let browser;
/** 아침 저장을 만든다. kind: prep = 오후 녹음이 잠긴 준비 날, show = 오전 사녹인 음악방송 날. */
const make = async (kind) => {
  const { act, newStoryGame, R } = await import('/src/game.ts');
  const { serialize } = await import('/src/core/save.ts');
  const { ensureHand } = await import('/src/core/hand.ts');
  const day = (d) => {
    const s = newStoryGame(31);
    act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, false);
    s.day = d; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning';
    s.calendar = { comebacks: [119], day0Weekday: 0 }; // 녹음 · 사녹이 화요일부터: 월요일은 회사 일정이 있어도 주간표부터(DEC-319)
    s.company.debutDay = d >= 119 ? 119 : 0; s.checkpoint.done = true; s.firstWeek08 = { personal: [] };
    ensureHand(s, R);
    return s;
  };
  const ok = kind === 'prep'
    ? (x) => !x.am && x.pm?.task === 'act_prep_record'
    : (x) => x.am?.task === 'act_prerec';
  for (let d = kind === 'prep' ? 76 : 120; d < 147; d++) {
    const s = day(d);
    if (ok(s.hand.slots)) { localStorage.setItem('debut-save', serialize(s)); return d; }
  }
  throw Error('해당하는 날 없음');
};
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  for (const [width, height] of [[993, 459], [568, 320]]) {
    for (const kind of ['prep', 'show']) {
      const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
      const p = await ctx.newPage();
      const errors = [];
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('response', (r) => { if (r.status() === 404) errors.push('404 ' + r.url()); });
      await p.goto(new URL('?dev&layoutProbe&seed=31', server.resolvedUrls.local[0]).href, { timeout: 120000 });
      await p.locator('iframe, .start-photo').first().waitFor({ timeout: 120000 });
      const day = await p.evaluate(make, kind);
      await p.reload({ timeout: 120000 });
      const game = () => p.frames().find((f) => f !== p.mainFrame()) ?? p.mainFrame();
      const at = (sel) => game().locator(sel);
      const ready = async (sel) => { for (let i = 0; i < 300 && !(await at(sel).first().isVisible().catch(() => false)); i++) await p.waitForTimeout(200); await at(sel).first().waitFor({ timeout: 1000 }); };
      await ready('[data-arc="home"]');
      await game().addStyleTag({ content: '.devdock{display:none!important}' });
      // 누를 자리: 44px 이상, 글 13px 이상(화면에 보이는 크기)
      const scale = await p.evaluate(() => { const f = document.querySelector('iframe'); return f ? f.getBoundingClientRect().width / f.offsetWidth || 1 : 1; });
      const check = async (label) => {
        const bad = await game().evaluate(({ scale }) => {
          const root = [...document.querySelectorAll('[data-arc]')].at(-1);
          const out = [];
          for (const b of root.querySelectorAll('button:not(.arc-hit)')) {
            const r = b.getBoundingClientRect();
            if (!r.width) continue;
            const nav = document.querySelector('nav.mtabs')?.getBoundingClientRect();
            if (Math.min(b.offsetWidth, b.offsetHeight) < 43) out.push('작음 ' + b.textContent + ' ' + b.offsetWidth + 'x' + b.offsetHeight);
            if (nav && r.bottom > nav.top + 1 && r.top < nav.bottom) out.push('하단 메뉴에 가림 ' + b.textContent);
            if (r.left < -8 || r.right > innerWidth + 8) out.push('화면 밖 ' + b.textContent);
          }
          const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
          for (let n = walk.nextNode(); n; n = walk.nextNode()) {
            const el = n.parentElement;
            if (!n.textContent.trim() || !el.getClientRects().length || el.closest('.fcrop,.st-call,.arc-after>div')) continue;
            const px = parseFloat(getComputedStyle(el).fontSize) * scale;
            if (px < 12.5) out.push('작은 글 ' + n.textContent + ' ' + px.toFixed(1));
          }
          return out;
        }, { scale });
        assert.deepEqual(bad, [], `${width} ${kind} ${label}`);
      };
      // 저장 직후 팬사인회가 이어지는 날에는 먼저 쪽지를 전달하고 HOME으로 돌아온다.
      const sign = at('.ax-sign[role=dialog]');
      for (let n = 0; n < 10 && await sign.isVisible(); n++) {
        await sign.locator('.ax-btn:enabled, [data-give]:enabled').first().click({ timeout: 30000 });
        await p.waitForTimeout(250);
      }
      assert.equal(await sign.isVisible(), false);
      await check('아침');
      let picked = [];
      const saved = () => p.evaluate(() => localStorage.getItem('debut-save'));
      if (kind === 'prep') {
        assert.match(await at('.arc-dday').innerText(), /쇼케이스까지/);
        // DEC-425: 카드 · 직접 잡는 일을 HOME에서 세 장씩. 고르기만 해서는 저장이 바뀌지 않음
        const seen = new Set(), names = () => at('.dp-card').evaluateAll((l) => l.map((x) => x.dataset.card));
        // 오전에는 두 멤버 식사가 없고, 오후 녹음 뒤 저녁에 편성할 수 있다.
        assert.equal(await at('[data-card="prog:meal"]').count(),0);
        for(let n=0;n<12&&!await at('[data-card="prog:rest"]').count();n++)await at('[data-more]').click();
        await at('[data-card="prog:rest"]').click();
        await at('[data-add-evening]').click();
        await p.waitForTimeout(350);
        const kept = await saved();
        assert.equal(await at('.dp-card').count(), 3);
        for (let i = 0; i < 12; i++) { const now = await names(); if (now.every((x) => seen.has(x))) break; now.forEach((x) => seen.add(x)); await check(`고르기 ${i + 1}쪽`); await at('[data-more]').click(); }
        assert.ok([...seen].some((x) => x.startsWith('h')) && ['prog:camera', 'prog:meal', 'prog:talk'].every((x) => seen.has(x)), [...seen].join());
        for (let i = 0; i < 8 && !(await at('[data-card="prog:meal"]').count()); i++) await at('[data-more]').click();
        await at('[data-card="prog:meal"]').click();
        assert.equal(await at('[data-card="prog:meal"]').getAttribute('aria-pressed'), 'true');
        assert.equal(await at('.dp-card[aria-pressed="true"]').count(), 1);
        // 얼굴을 누르면 사람이 바뀌고 늘 둘
        const who = () => at('[data-who][aria-pressed="true"]').evaluateAll((l) => l.map((x) => x.dataset.who));
        const other = await at('[data-who][aria-pressed="false"]').first().getAttribute('data-who');
        await at(`button[data-who="${other}"]`).click();
        picked = await who();
        assert.equal(picked.length, 2);
        assert.ok(picked.includes(other));
        const way = await at('[data-way-next]').innerText();
        await at('[data-way-next]').click();
        assert.notEqual(await at('[data-way-next]').innerText(), way);
        assert.equal(await saved(), kept);
        assert.equal(await at('[data-arc-put]').count(), 0); // 빈 칸이 하나면 바로 「하루 시작」
        await check('고른 뒤');
      } else {
        assert.match(await at('.arc-dday').innerText(), /활동/);
        assert.equal(await at('.arc-stamina li, .dp-who li').count(), 4);
        assert.equal(await at('[data-arc-start]').innerText(), '새벽 출근');
      }
      // 알림 창을 열고 닫아도 저장은 그대로
      await at('[data-chip="all"]').click();
      assert.ok(await at('[data-alert],.al-none').count() > 0);
      await at('[data-alert-back]').click();
      await at('[data-arc-start]').dblclick();
      if (kind === 'show') {
        await ready('[data-arc="depart"]');
        assert.equal(await at('.arc-way').count(), 3);
        await check('방식 고르기'); // 두 번 누른 뒤에도 하루가 시작되지 않고 고르기가 남아 있어야 함
        await p.waitForTimeout(500);
        await at('[data-way="greet"]').click();
      }
      // 오전 방송이 실패하면 결과 화면이 먼저 뜸: 「다음 일정」으로 넘김
      for (let i = 0; i < 50 && !(await at('[data-arc="run"]').first().isVisible().catch(() => false)); i++) {
        const next = game().getByRole('button', { name: /다음 일정/ }).first();
        if (await next.isVisible().catch(() => false)) await next.click().catch(() => {});
        await p.waitForTimeout(200);
      }
      await ready('[data-arc="run"]');
      await check('진행');
      const before = await saved();
      if (kind === 'prep') { // 고른 일 · 사람 · 방식 그대로 시작
        const eve = await p.evaluate(() => { const find = (o) => o && typeof o === 'object' ? (o.hand?.slots ? o : Object.values(o).map(find).find(Boolean)) : null; return find(JSON.parse(localStorage.getItem('debut-save'))).hand.slots.eve; });
        assert.equal(eve.task, 'rel_meal');
        assert.deepEqual([...eve.members].sort(), [...picked].sort());
        assert.equal(eve.approach, 'store');
      }
      assert.ok(before);
      await p.reload({ timeout: 120000 });
      await ready('[data-arc="run"], [data-arc="night"]');
      // 밤까지: 확인 질문 · 급한 일은 첫 답, 나머지는 시간이 흐르거나 건너뛰기
      for (let i = 0; i < 400 && !(await at('[data-arc="night"]').isVisible().catch(() => false)); i++) {
        // 음악방송 화면이 떠 있으면 시계가 멈추므로 먼저 넘김
        const show = game().locator('.sd[role=dialog]').last();
        if (await show.isVisible().catch(() => false)) { await show.locator('button:not([disabled])').last().click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(250); continue; }
        for (const sel of ['.arc-call button:not([disabled])', '.arc-talk .choice:not([disabled])', '.arc-talk>.arc-chip', '.arc-acts .arc-go', '.show-stage button', '.modal button:not([disabled])', 'dialog[open] button:not([disabled])']) {
          const b = at(sel).first();
          if (await b.isVisible().catch(() => false)) { await b.click({ timeout: 2000 }).catch(() => {}); break; }
        }
        await p.waitForTimeout(250);
      }
      await ready('[data-arc="night"]');
      await game().addStyleTag({ content: '.devdock{display:none!important}' });
      // 밤에 뜬 음악방송(무대 → 엔딩 고르기 → 결과)은 끝까지 본 뒤에 퇴근할 수 있음
      for (let i = 0, quiet = 0; i < 80 && quiet < 5; i++) {
        const box = game().locator('.sd[role=dialog]').last();
        if (await box.isVisible().catch(() => false)) { quiet = 0; await box.locator('button:not([disabled])').last().click({ timeout: 2000 }).catch(() => {}); } else quiet++;
        await p.waitForTimeout(250);
      }
      await skipEvening(game()); // 저절로 생긴 저녁 만남(DEC-488)
      // 이야기 LINK에 답이 남았으면 단추가 그 방을 연다. 답해야 「퇴근」이 된다. 답한 뒤에 만남이 열리기도 함
      for (let i = 0; i < 20 && (await readMeet(game()), true) && /LINK 답하기|단톡 답하기/.test(await at('.df-foot .arc-go').innerText()); i++) {
        const pic = game().locator('dialog[open]').last(); // 답 뒤에 뜬 사진은 닫고
        if (await pic.isVisible().catch(() => false)) { await pic.locator('button:not([disabled])').last().click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(400); continue; }
        await at('.df-foot .arc-go').click();
        await p.waitForTimeout(650); // LINK 전환 중 이전 HOME 단추가 남아 있을 수 있음
        for (let n = 0; n < 40; n++) {
          await readMeet(game());
          if (await at('.df-foot .arc-go').isVisible() && !await game().locator('.df-talk').first().isVisible()) break;
          const o = game().locator('.chat-opt:visible:not([disabled]), .lkx-answers button:visible:not([disabled]), .chat-log[data-step=manual]:visible').first();
          if (await o.isVisible().catch(() => false)) await o.click({ timeout: 2000 }).catch(() => {});
          else if (n > 9 && await game().locator('.df-talk .lkx-back').isVisible()) await game().locator('.df-talk .lkx-back').click();
          else if (n > 9) await game().locator('.mtabs button', { hasText: 'HOME' }).first().click({ timeout: 2000 }).catch(() => {});
          await p.waitForTimeout(400);
        }
      }
      assert.equal((await at('.df-foot .arc-go').innerText()).trim(), '퇴근');
      await check('밤');
      assert.deepEqual(errors, []);
      console.log(width, height, kind, `day ${day} 아침 → 밤 통과`);
      await ctx.close();
    }
  }
  // 카드가 0장이어도 직접 잡는 일을 바로 고름 · 이미 넣은 저장은 「다시 고르기」로 되돌림
  for (const filled of [false, true]) {
    const ctx = await browser.newContext({ viewport: { width: 568, height: 320 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    await p.goto(new URL('?dev&layoutProbe&seed=31', server.resolvedUrls.local[0]).href, { timeout: 120000 });
    await p.locator('iframe, .start-photo').first().waitFor({ timeout: 120000 });
    await p.evaluate(make, 'prep');
    await p.evaluate((filled) => { const v = JSON.parse(localStorage.getItem('debut-save')); const find = (o) => o && typeof o === 'object' ? (o.hand?.cards ? o : Object.values(o).map(find).find(Boolean)) : null; const st = find(v); st.hand.cards = []; if (filled) { st.hand.slots.am = { type: 'rest', approach: 'dorm', member: null }; } localStorage.setItem('debut-save', JSON.stringify(v)); }, filled);
    await p.reload({ timeout: 120000 });
    const game = () => p.frames().find((f) => f !== p.mainFrame()) ?? p.mainFrame();
    for (let i = 0; i < 300 && !(await game().locator('[data-arc="home"]').isVisible().catch(() => false)); i++) await p.waitForTimeout(200);
    await game().addStyleTag({ content: '.devdock{display:none!important}' });
    const at = (sel) => game().locator(sel);
    if (filled) {
      assert.equal(await at('.dp-card').count(), 0);
      await at('.arc-chips button').filter({ hasText: '다시 고르기' }).click();
      await at('.dp-card').first().waitFor();
    }
    assert.equal(await at('.dp-card').count(), 3);
    assert.equal(await at('.dp-card').evaluateAll((l) => l.every((x) => x.dataset.card.startsWith('prog:'))), true);
    console.log('카드 0장', filled ? '넣은 뒤' : '빈 칸', '통과');
    await ctx.close();
  }
} finally {
  await browser?.close();
  await server.close();
}

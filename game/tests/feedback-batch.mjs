// Run from game/ with Playwright available. The GitHub popup is intercepted locally.
import assert from 'node:assert/strict';
import { createServer } from 'vite';
const { chromium } = await import(process.env.FEEDBACK_PLAYWRIGHT || 'playwright');
process.env.VITE_FEEDBACK_GITHUB = '1';
const server = await createServer({ server: { host: '127.0.0.1', port: 5192 } });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const base = new URL('?dev&freeze&seed=42', server.resolvedUrls.local[0]).href;
  const session = await browser.newContext({ viewport: { width: 932, height: 430 }, acceptDownloads: true });
  await session.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async value => { window.copiedFeedback = value; } } });
    window.open = url => { window.openedFeedback = String(url); return null; };
  });
  const page = await session.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const trigger = page.locator('.feedback-trigger');
  const dialog = page.frameLocator('iframe').locator('.feedback-sheet[open]');
  const open = async () => { await trigger.click(); await dialog.waitFor(); };
  const add = async (message, capture = false) => {
    await dialog.locator('.feedback-text textarea').fill(message);
    if (capture) await dialog.getByLabel('PNG 함께 담기').check({ timeout: 10000 });
    await dialog.getByRole('button', { name: '보관함에 담기', exact: true }).click();
    await dialog.getByText('이 기기에 담았어요.').waitFor();
  };
  await page.goto(base, { timeout: 60000 });
  await open();
  await add('첫 번째 제보');
  await add('두 번째 제보', true);
  await page.reload({ timeout: 60000 });
  await open();
  await dialog.getByRole('button', { name: '보관함 2' }).click();
  await dialog.getByRole('heading', { name: '제보 보관함' }).waitFor();
  assert.equal(await dialog.getByText('2건 선택', { exact: true }).count(), 1);
  assert.equal(await dialog.getByRole('link', { name: 'GitHub 작성창 직접 열기' }).count(), 0);
  for (const [width, height] of [[932, 430], [720, 406]]) {
    await page.setViewportSize({ width, height });
    const box = await dialog.getByRole('button', { name: '복사 후 GitHub 열기' }).boundingBox();
    assert.ok(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= width + 1 && box.y + box.height <= height + 1);
    if (process.env.FEEDBACK_CAPTURE_DIR) await page.screenshot({ path: process.env.FEEDBACK_CAPTURE_DIR + '/feedback-' + width + '.png' });
  }
  assert.equal(await dialog.getByRole('checkbox', { checked: true }).count(), 2);
  const imageDraft = dialog.getByRole('checkbox').last();
  const guide = dialog.locator('.feedback-export-copy');
  assert.match(await guide.innerText(), /PNG를 첨부/);
  await imageDraft.uncheck();
  assert.doesNotMatch(await guide.innerText(), /PNG를 첨부/);
  await imageDraft.check();
  await dialog.getByRole('checkbox').first().uncheck();
  const downloads = [
    ['PNG 1 저장', 'DEBUT-01.png'],
    ['한 장으로 저장', 'DEBUT-제보-합본.png'],
  ];
  for (const [label, filename] of downloads) {
    const next = page.waitForEvent('download');
    await dialog.getByRole('button', { name: label, exact: true }).click();
    assert.equal((await next).suggestedFilename(), filename);
  }
  await dialog.getByRole('button', { name: '복사 후 GitHub 열기' }).click();
  const frame = page.frames()[1];
  const output = await frame.evaluate(() => ({ copy: window.copiedFeedback, url: window.openedFeedback }));
  assert.match(output.copy, /## 제보 1\n/);
  assert.match(output.copy, /두 번째 제보/);
  assert.match(output.copy, /DEBUT-01.png/);
  assert.doesNotMatch(output.copy, /첫 번째 제보/);
  assert.equal(new URL(output.url).pathname, '/360-degree-parallax/debut-feedback/issues/new');
  assert.deepEqual([...new URL(output.url).searchParams.keys()], ['title']);
  assert.equal(await dialog.getByRole('checkbox').count(), 2);
  await frame.evaluate(() => {
    navigator.clipboard.writeText = async () => { throw new Error('Clipboard denied'); };
  });
  await dialog.getByRole('button', { name: '복사 후 GitHub 열기' }).click();
  const manual = dialog.getByRole('textbox', { name: '선택한 제보의 GitHub 본문' });
  assert.equal(await manual.inputValue(), output.copy);
  assert.equal(await manual.evaluate(body => body === document.activeElement &&
    body.selectionStart === 0 && body.selectionEnd === body.value.length), true);
  assert.equal(await dialog.getByRole('link', { name: 'GitHub 작성창 직접 열기' }).count(), 1);
  await dialog.getByRole('button', { name: '삭제' }).last().click();
  await dialog.locator('.feedback-batch-row').nth(1).waitFor({ state: 'detached' });
  assert.equal(await dialog.getByRole('checkbox').count(), 1);
  await dialog.getByText('보관함에서 삭제했어요.').waitFor();
  assert.deepEqual(errors, []);
  console.log('Feedback batch persisted, selected, exported, and deleted locally in landscape.');
} finally {
  await browser?.close();
  await server.close();
}

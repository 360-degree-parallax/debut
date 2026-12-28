import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const [pageFile, output, ...flags] = process.argv.slice(2)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const html = readFileSync(pageFile)
const server = createServer((req, res) => {
  if (req.url !== '/') return res.writeHead(404).end()
  res.setHeader('Content-Type', 'text/html')
  res.end(html)
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(20000)
  await page.goto('http://127.0.0.1:' + server.address().port)
  const open = page.locator('nav.tabs button').filter({ hasText: '제작 설정' })
  const editor = page.frameLocator('.studio-editor iframe')
  const group = (name) => editor.locator('[data-group="' + name + '"]')
  for (const [width, height] of [
    [568, 320],
    [667, 375],
    [844, 390],
    [932, 430],
    [1024, 768],
    [1363, 800],
  ]) {
    await page.setViewportSize({ width, height })
    await open.click()
    await editor.locator('#title').waitFor()
    await page.locator('.studio-editor > button').click()
  }
  await open.click()
  await group('배경음').click()
  await editor.getByLabel('곡 전환 시간 (ms)').fill('900')
  const economy = flags.includes('--economy')
  assert.equal(await group('수익과 투자').count(), Number(economy))
  if (economy) {
    await group('수익과 투자').click()
    await editor.getByLabel('1~8주 · 수익 배율').fill('0.4')
  }
  await editor.locator('#review').click()
  const download = page.waitForEvent('download')
  await editor.locator('#download').click()
  await (await download).saveAs(output)
  const bundle = JSON.parse(readFileSync(output, 'utf8'))
  assert.equal(bundle.format, 'studio/v1')
  assert.deepEqual(bundle.changes.map((c) => c.after).sort(), economy ? [0.4, 900] : [900])
  await group('채널 연결').click()
  const roster = editor.getByRole('button', { name: '인물 명부' })
  if (flags.includes('--people')) {
    await roster.click()
    await page.locator('.dbtabs button.on').filter({ hasText: '인물 명부' }).waitFor()
  } else {
    assert.equal(await roster.count(), 0)
    await editor.getByText('이벤트 맵으로 돌아가기').click()
  }
  await open.click()
  await group('배경음').click()
  assert.equal(await editor.getByLabel('곡 전환 시간 (ms)').inputValue(), '900')
  assert.deepEqual(errors, [])
  console.log('이벤트 맵 제작 설정 확인 완료', flags)
} finally {
  await browser.close()
  server.close()
}

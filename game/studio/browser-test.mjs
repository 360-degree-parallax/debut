import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const [pageFile, output, left, right] = process.argv.slice(2)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const html = readFileSync(pageFile)
const server = createServer((req, res) => {
  res.setHeader('Content-Type', 'text/html')
  res.end(html)
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(6000)
  await page.goto('http://127.0.0.1:' + server.address().port)
  const input = page.getByLabel('곡 전환 시간 (ms)')
  assert.equal(await input.inputValue(), '700')
  await input.fill('900')
  await page.locator('#save').click()
  await page.reload()
  assert.equal(await input.inputValue(), '900')
  await page.getByRole('button', { name: /게임 규칙/ }).click()
  await page.getByLabel('신생 · 월 활동비 (원)').fill('410000')
  await page.locator('#save').click()
  await page.getByRole('button', { name: /두 사람 그림/ }).click()
  assert.equal(await page.locator('select').count(), 6)
  await page.locator('select').first().selectOption({ index: 0 })
  await page.locator('#review').click()
  assert.equal(await page.locator('article').count(), 3)
  await page.locator('article:has(select) button').click()
  assert.equal(await page.locator('article').count(), 2)
  const download = page.waitForEvent('download')
  await page.locator('#download').click()
  await (await download).saveAs(output)
  for (const [width, height] of [
    [568, 320],
    [667, 375],
    [844, 390],
    [932, 430],
    [1024, 768],
    [1363, 800],
  ]) {
    await page.setViewportSize({ width, height })
    for (const group of ['배경음', '인물 관계', '두 사람 그림', '의상', '곡명', '화면 문구']) {
      await page.getByRole('button', { name: new RegExp(group) }).click()
      assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth), group + ' ' + width)
    }
  }
  await page.locator('#compare').click()
  for (const [i, file] of [left, right].entries())
    await page.locator('input[type=file]').nth(i).setInputFiles(file)
  await page.locator('h3').waitFor()
  console.log(await page.locator('h3').innerText())
  assert.deepEqual(errors, [])
} finally {
  server.close()
  await browser.close()
}

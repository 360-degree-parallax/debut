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
    for (const group of [
      '배경음',
      '인물 관계',
      '두 사람 그림',
      '의상',
      '곡명',
      '화면 문구',
      '곡 등록',
      '상품 등록',
      '이미지',
      '공연 운영',
      '성장과 평가',
      '채널 연결',
      '호칭과 말투',
      '관계도',
      '작업 현황',
    ]) {
      await page
        .locator('nav')
        .getByRole('button', { name: new RegExp('^' + group) })
        .click()
      assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth), group + ' ' + width)
    }
  }
  await page.locator('#compare').click()
  for (const [i, file] of [left, right].entries())
    await page.locator('input[type=file]').nth(i).setInputFiles(file)
  await page.locator('h3').waitFor()
  console.log(await page.locator('h3').innerText())
  if (process.argv[6]) {
    await page.getByRole('button', { name: '곡 등록', exact: true }).click()
    await page.getByText('＋ 새 곡').click()
    await page.getByLabel('고유 ID').fill('studio-newtrack')
    await page.getByLabel('곡명', { exact: true }).fill('시험 데모')
    await page.getByLabel('한 줄 소개').fill('등록 시험')
    await page.getByLabel('원안 그림 업로드').setInputFiles('public/activity-cards/C03.webp')
    await page.getByText(/새 그림 선택됨/).waitFor()
    await page.getByText('등록 저장').click()
    await page.getByText('시험 데모', { exact: true }).waitFor()
    await page.getByRole('button', { name: '상품 등록', exact: true }).click()
    await page.getByText('＋ 새 상품').click()
    await page.getByLabel('고유 ID').fill('studio-outfit')
    await page.getByLabel('상품명').fill('시험 상품')
    await page.getByLabel('세트 ID').fill('trial')
    await page.getByLabel('가격 (원)').fill('1500')
    await page.getByLabel('상품 그림', { exact: true }).selectOption({ index: 1 })
    await page.getByText('등록 저장').click()
    await page.getByText('시험 상품', { exact: true }).waitFor()
    await page.reload()
    await page.locator('#review').click()
    await page.getByText('시험 상품', { exact: true }).waitFor()
    await page.getByText('시험 데모', { exact: true }).waitFor()
    await page.getByRole('button', { name: '관계도', exact: true }).click()
    await page.getByLabel('표승재 → 진태건 · 직접 호칭').fill('태건 형')
    await page.locator('nav').getByRole('button', { name: '작업 현황', exact: true }).click()
    const second = page.waitForEvent('download')
    await page.locator('#download').click()
    await (await second).saveAs(process.argv[6])
  }
  assert.deepEqual(errors, [])
} finally {
  server.close()
  await browser.close()
}

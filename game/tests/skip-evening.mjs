// 밤 화면 시험이 저녁 칸(DEC-464)을 「오늘은 쉬기」로 지나간다. 저녁이 뜨지 않는 밤이면 그대로
export async function skipEvening(p) {
  await p.locator('.eve-home, .night-moon').first().waitFor({ timeout: 60000 });
  const skip = p.locator('[data-eve-skip]');
  if (await skip.count()) { await skip.click(); await p.locator('.eve-home').waitFor({ state: 'detached' }); }
}

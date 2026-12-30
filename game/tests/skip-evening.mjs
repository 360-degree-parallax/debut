// 밤 화면 시험이 저절로 생기는 저녁 만남(DEC-467)을 지나간다. 만남이 없는 밤이면 그대로
export async function skipEvening(p) {
  await p.locator('.meet-vn, .night-moon').first().waitFor({ timeout: 60000 });
  if (!await p.locator('.meet-vn').count()) return;
  await readMeet(p);
  await p.locator('.night-moon').waitFor({ timeout: 60000 });
}
/** 만남 장면을 끝까지 읽고 첫 답을 고른 뒤 닫는다 */
export async function readMeet(p) {
  const end = p.locator('[data-meet-end]:visible'), pick = p.locator('[data-meet-pick]:visible'), next = p.locator('.meet-vn .vn-next:visible');
  for (let i = 0; i < 80 && await p.locator('.meet-vn').count(); i++) {
    if (await end.count()) { await end.click(); await p.locator('.meet-vn').waitFor({ state: 'detached' }); return; }
    if (await pick.count()) await pick.first().click({ timeout: 2000 }).catch(() => {}); // 고르는 사이 장면이 넘어가면 다시 봄
    else if (await next.count()) await next.click({ force: true });
    await new Promise((r) => setTimeout(r, 40)); // iframe 안(FrameLocator)에서도 씀
  }
}

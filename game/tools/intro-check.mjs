export async function throughIntro(game) {
  const scene = id => game.locator('[data-scene="'+id+'"]');
  const click = (id,sel) => scene(id).locator(sel).first().click({timeout:8000});
  async function end(id) {
    await scene(id).waitFor();
    if (await scene(id).locator('.vn-skip:enabled').count()) await click(id,'.vn-skip');
    await click(id,'.fw-go:visible, .vn-end:visible');
  }
  await end('d1.pro-a');
  await click('d1.pro-b','.vn-skip');
  await click('d1.pro-b','.fw-acts .choice');
  await scene('d1.pro-b').locator('.fw-acts .choice').first().waitFor({state:'hidden'});
  await end('d1.pro-b');
  await click('d1.door','.vn-skip');
  await click('d1.door','.choice.k-go');
  await end('d1.call');
  await end('d1.call-b');
  await click('d1.meet','.vn-skip');
  await click('d1.meet','.choice.k-go');
}

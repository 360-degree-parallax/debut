export async function throughIntro(game, rotate) {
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
  await click('d1.call','.vn-skip');
  const manager=scene('d1.call').locator('.t4-name input');
  await manager.fill('한결');
  if(rotate)await rotate();
  if(await manager.inputValue()!=='한결')throw Error('회전 후 이름 누락');
  await click('d1.call','.t4-name button');
  await end('d1.call-b');
  await click('d1.meet','.vn-skip');
  const meet = scene('d1.meet');
  await meet.locator('.choice.k-go').first().waitFor();
  if (await meet.evaluate(() => matchMedia('(min-width:768px), (orientation:landscape)').matches)) {
    const overlap = await meet.locator('.sl-fig.front').evaluate(fig => {
      const panel = fig.closest('.sl-base').querySelector('.sl-reading');
      return (fig.getBoundingClientRect().bottom - panel.getBoundingClientRect().top) / innerHeight;
    });
    if (overlap < .025 || overlap > .035) throw Error('첫 만남 인물과 대화창 경계 어긋남 ' + overlap);
  }
  await click('d1.meet','.choice.k-go');

  await click('d1.first-practice','.vn-skip');
  await click('d1.first-practice','.fw-acts .choice');
  await scene('d1.first-practice').locator('.fw-acts .choice').first().waitFor({state:'hidden'});
  await end('d1.first-practice');
  await end('d1.night');
  await click('d1.name','.vn-skip');
  await scene('d1.name').locator('.t4-name input').fill('여름소년');
  await click('d1.name','.t4-name button');
  await end('d1.named');
}

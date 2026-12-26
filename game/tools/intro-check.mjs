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
  await click('d1.door','.vn-end');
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
    // DEC-194: 대사창 면이 없으므로 인물은 화면 아래 끝까지 이어지고(잘린 선 없음), 글은 얼굴 아래(화면 60% 밑)에 놓이며 진행 버튼과 겹치지 않는다.
    const bad = await meet.locator('.sl-fig.front').evaluate(fig => {
      const base = fig.closest('.sl-base');
      const read = base.querySelector('.sl-reading').getBoundingClientRect(), f = fig.getBoundingClientRect();
      const go = base.querySelector('.vn-chwrap button').getBoundingClientRect();
      if (f.bottom < innerHeight - 1) return '인물 아래가 끊김 ' + f.bottom / innerHeight;
      if (read.top < innerHeight * .6) return '글이 얼굴 높이로 올라옴 ' + read.top / innerHeight;
      if (!(read.right <= go.left + 1 || read.bottom <= go.top + 1 || go.bottom <= read.top + 1)) return '글과 진행 버튼이 겹침';
      return '';
    });
    if (bad) throw Error('첫 만남 ' + bad);
  }
  await click('d1.meet','.choice.k-go');

  await click('d1.name','.vn-skip');
  await scene('d1.name').locator('.t4-name input').fill('여름소년');
  await click('d1.name','.t4-name button');
  await end('d1.named');

  await click('d1.first-practice','.vn-skip');
  await click('d1.first-practice','.fw-acts .choice');
  await scene('d1.first-practice').locator('.fw-acts .choice').first().waitFor({state:'hidden'});
  await end('d1.first-practice');
  await end('d1.night');
  // DEC-237: 첫 주 월요일도 2주차처럼 바로 주간 일정 → HOME 탭으로 돌아옴
  await game.locator('.wkd-go').first().waitFor();
  await game.locator('.mtabs button',{hasText:'HOME'}).click();
}

// DEC-237: 첫 주 월요일 HOME은 편성 화면이라, 해 화면(.sun-home)은 저장의 날짜를 화요일로 옮겨서 봄
export async function toSunHome(page, game) {
  await game.locator('.sun-home, .wb-overview').first().waitFor();
  if (await game.locator('.sun-home').count()) return;
  const save = await page.evaluate(() => {
    const json = JSON.parse(localStorage.getItem('debut-save')), g = json.state ?? json;
    g.day = 1; if (g.hand) g.hand.day = 1;
    return JSON.stringify(json);
  });
  await page.addInitScript((x) => { if (sessionStorage.getItem('dec237') !== 'used') { sessionStorage.setItem('dec237', 'used'); localStorage.setItem('debut-save', x); } }, save);
  await page.reload();
  await game.locator('.sun-home').waitFor();
}

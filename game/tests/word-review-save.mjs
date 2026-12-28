// word-review-screen.mjs 가 쓰는 시험 저장(tests/map-captures.mjs 와 같은 방식). 화면 동작은 없음.
export async function start(p, url, { item = 'secret', dm = true, who = 'T03' } = {}) {
  await p.goto(url, { timeout: 90000 });
  await p.evaluate(async ({ item, dm, who }) => {
    localStorage.clear();
    const { act, newStoryGame, R } = await import('/src/game.ts');
    const { serialize } = await import('/src/core/save.ts');
    const { ensureHand } = await import('/src/core/hand.ts');
    const { prepareMissions, chooseMission } = await import('/src/core/mission-flow.ts');
    const { ensureFeed } = await import('/src/core/feed.ts');
    const { default: data } = await import('/data/feed.json');
    const s = newStoryGame(3);
    act.nameCompany(s, '일신기획');
    act.prologue(s, '매니저', 'f', 'nerve');
    act.t4.done(s, true);
    act.t4.nameGroup(s, 'OVERTIME');
    act.t4.done(s, false);
    s.day = 7; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning';
    ensureHand(s, R);
    prepareMissions(s, R);
    chooseMission(s, s.studio.mission.slate.ids[0], R);
    s.studio.mission.intro = null;
    s.calendar = { comebacks: [], day0Weekday: 0 };
    s.firstWeek08 = { personal: [] };
    s.mode = 'active';
    // secret = 비밀 사진(그대로 못 올림), plain = 고칠 곳이 있는 보통 글
    const index = typeof item === 'number' ? item : item === 'secret' ? data.drafts.findIndex((d) => d.topic === 'word:2') : data.drafts.findIndex((d) => d.member === 'T03' && d.evidence);
    const uid = 'draft:d7:T03';
    ensureFeed(s, R).tasks = [{ uid, member: who, item: index, day: 7, kind: 'draft', status: 'open', chosen: null }];
    s.inbox.push({ id: 'feed:' + uid, day: 7, minute: 480, channel: 'mail', from: 'T03', to: 'manager', text: 'PULSE에서 검수', read: false });
    if (dm) s.inbox.push({ id: 'dm:T01:1', day: 7, minute: 490, channel: 'dm', from: 'T01', to: 'manager', text: '매니저님, 오늘 연습 끝나고 잠깐 봐요', read: false });
    localStorage.setItem('debut-save', serialize(s));
  }, { item, dm, who });
  await p.reload({ timeout: 60000 });
  await p.addStyleTag({ content: '.devdock{display:none!important}' });
  await p.locator('.mtabs').waitFor();
}

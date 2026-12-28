import { bare } from './trace.mjs';
// 본편에서 보내는 LINK와 메일 · 첫 공식 글 · 첫 주말 연락 · 9~10주
import { vn } from './val.mjs';
import { src, data, core } from './load.mjs';
import { NAME, num, at, all, any } from './names.mjs';
import { R, dayAt, seat, DAYS, seen, ans, FOUR, board, line, who, said, note, rows, chat, beatsOf, script, scripted, put } from './main-lib.mjs';

const { tutscene: tut, story_channels, first_week08: week8 } = core, CH = 'game/src/core/story-channels.ts', WS = 'game/data/weekly-scripts.json', set = (o) => (s) => Object.assign(s.opening.t4.flags, o);
/** 그때 게임이 새로 보내는 LINK와 메일: { 이름: 스레드 | { title, body, channel } } */
export function sent(day, phase, more) {
  const s = board(day, { phase, set: (s) => { set({ 's:d5.office': '1' })(s); more?.(s); } }), n = s.chat?.threads.length ?? 0, k = s.inbox.length;
  story_channels.deliverStory(s, R);
  const mails = s.inbox.slice(k).map((m) => { const [title, ...body] = m.text.split('\n'); return [m.id.slice(6), { title, body, channel: m.channel }]; });
  return Object.fromEntries([...(s.chat?.threads ?? []).slice(n).map((t) => [t.id.slice(6), t]), ...mails]);
}
const letter = (id, m, day, order, { time = '아침', ...more } = {}) => put({ id: 'STORY/' + id, ...seat(day), order, title: m.title, kind: m.channel === 'news' ? '알림' : '메일', when: dayAt(day, time), day: [day, day], lines: rows(m.body), src: CH, ...more });
const talk = (id, title, lines, day, order, { time = '밤', ...more } = {}) => put({ id, ...seat(day), order, title, kind: 'LINK', when: dayAt(day, time), day: [day, day], lines, src: CH, ...more });

// ── 1주 화 밤: 승재 첫 연락(답 셋 · 전화). 스피커 통화는 중간에 한 번 더 고른다(tutscene.ts redialOptions · redialPick · appendPost)
{
  const d2 = tut.TS.links.d2, code = src('core/tutscene.ts'), pick = (re) => re.exec(code)[1], ev = 'LINK/d2-first', REL = { c: '호감도', r: '신뢰도', g: '경계심' }, tl = (l) => (l.who === 'system' ? note(l.text) : said(l));
  const ride = pick(/id:'ride',label:'([^']+)'/), cover = pick(/id:'cover',label:'([^']+)'/), told = [pick(/t\.lines\[6\]!\.text='([^']+)'/), ...[...pick(/includes\('cover'\)\)\{\s*for\(const text of \[([^\]]+)\]/).matchAll(/'([^']+)'/g)].map((m) => m[1])];
  const redial = d2.replies.find((r) => r.id === 'redial'), cut = redial.call.lines.findIndex((l) => bare(l.text) === `“${ride}”`);
  if (cut !== 4) throw Error('스피커 통화 자리');
  put({ id: ev, lane: '1주', sub: '화', order: 90, title: '저한테 전화 한 번만요', kind: 'LINK', when: `1주 화 ${d2.time}`, day: [1, 1], src: 'game/data/tutorial-scenes.json', beats: [
    { id: 'main', lines: d2.lines.map(tl), ask: d2.replies.map((r) => ({ id: r.id, label: r.label, fx: [...Object.entries(r.rel ?? {}).map(([k, n]) => vn(`표승재 ${REL[k]} ${num(n)}`, 'T01', { r: 'rapport', c: 'chemi', g: 'guard' }[k] ?? k, n)), vn(`나 ${core.talk.skillName(r.skill)} 경험`, '', r.skill, R.talk.expPerTalk, undefined, { once: true })],
      lines: r === redial ? r.call.lines.slice(0, cut).map(tl) : [...r.after.map(tl), ...(r.call.ring ? [note(r.call.ring)] : []), ...[...r.call.lines, ...r.post].map(tl)] })) },
    { id: '통화', kind: '전화', cond: ans(ev, 'redial', false, 'main'), lines: [], ask: [{ id: 'ride', label: ride, lines: [...redial.call.lines.slice(cut + 1), ...redial.post].map(tl) }, { id: 'cover', label: cover, lines: told.map((t) => line('표승재', t)) }] }] });
}

// ── 2주 월: 첫 제안(손패)
const { chance, titles } = data('hand');
put({ id: 'FIRST/offer', lane: '2주', sub: '월', order: 5, title: titles.chance.ext_meeting, kind: '업무', when: '2주 월 업무 카드', day: [7, 6 + R.opening.fixed4Schedule.offerLifeDays], lines: [note(chance.find((c) => c.task === 'ext_meeting').reason[0])], src: 'game/src/core/fixed-offer.ts' });

// ── 5주 금: 첫 공식 글
const POST = 'STORY/first-post', TEAMCUT = '단체 연습 영상을 고름', PROFILE = '프로필 4장을 고름', POSTED = () => any(ans(POST, 'posted'), ans(POST, 'evening'));
const intro = (draft, reply) => {
  const s = board(32, { phase: 'morning', set: (s) => { s.firstWeek08.video = true; } }), n = s.chat?.threads.length ?? 0, copy = () => week8.introCopy(s).split('\n').map(note);
  tut.editIntro(s, draft); const before = copy();
  tut.editIntro(s, 'ask'); tut.editIntro(s, reply);
  return { before, after: copy(), chats: s.chat.threads.slice(n).map(chat) };
};
const team = intro('team', 'group'), named = intro('team', 'name'), profile = intro('profile', 'group'), day5 = core.day5.friday, first = sent(32, 'morning', (s) => { delete s.opening.t4.flags['s:d5.office']; });
talk('STORY/photo', '거울 앞에서 찍은 거', chat(first.photo), 32, 1, { kind: '단톡', time: '아침' });
talk('STORY/photo-time', '오늘 회사 글 몇 시쯤 올라가요?', chat(first['photo.time']), 32, 2, { time: '아침', src: 'game/data/day5.json' });
const [asked, ...then] = team.chats[0], pick = ({ chats: [, , [mine, ...more]], after }) => ({ label: mine[1], lines: [...more, ...after] });
put({ id: POST, lane: '5주', sub: '금', order: 20, title: '첫 인사 글 올리기', kind: '업무', when: '5주 금 PULSE', day: [32, 32], src: 'game/src/ui/FirstWeek08.tsx', beats: [
  { id: '자료', lines: [note('첫 인사에 쓸 자료를 골라 주세요.')], ask: [{ id: 'team', label: '단체 연습 영상', lines: team.before }, { id: 'profile', label: '프로필 4장', lines: profile.before }] },
  { id: '확인', kind: '단톡', lines: [line('나', 'LINK로 팀에 확인받기'), line(...asked, TEAMCUT), line(...profile.chats[0][0], PROFILE), ...then] },
  { id: '답', kind: 'LINK', lines: team.chats[1], ask: [{ id: 'group', ...pick(team) }, { id: 'name', ...pick(named) }] },
  { id: '올리기', lines: [], ask: [{ id: 'posted', label: '지금 게시', lines: [...day5.comments.map((t) => line(...t.split('　'))), line('', '준희 손 어디 갔지? 도하 뒤에서 브이 한 거 나만 봤나 ㅋㅋ', TEAMCUT), line('', '준희 손 어디 갔지? 아 소매 안에 ㅋㅋ', PROFILE)] }, { id: 'evening', label: '저녁 예약' }, { id: 'keep', label: '일단 보관' }] }] });
const news = (draft) => sent(32, 'night', (s) => { s.firstWeek08.draft = draft; s.minute = 1260; (s.feed ??= { posts: [] }).posts.push({ id: 'p', material: 'intro08', kind: 'official', at: 32 * 1440 + 900, author: 'official', lines: [], text: '' }); })['debut-photo'];
put({ id: 'STORY/debut-photo', lane: '5주', sub: '금', order: 21, title: '첫 사진 공개 기사', kind: '알림', when: '5주 금 밤', day: [32, 32], cond: POSTED(), src: CH, beats: ['team', 'profile'].map((a, i) => { const { title, body } = news(a); return { id: i ? '2' : 'main', cond: ans(POST, a, false, '자료'), lines: [title, ...body].map(note) }; }) });
// 금요일 댓글: 태건과의 톡(쪽을 넘기며 읽음)
put({ id: 'FIRST/day5', lane: '5주', sub: '금', order: 22, title: '금요일 댓글 확인', kind: 'LINK', when: '5주 금 · 댓글 두 개가 달린 뒤', day: [32, 33], cond: POSTED(), src: 'game/data/day5.json',
  lines: [note(day5.opening), ...day5.pages.flat().flatMap((l) => [...(l.capture ? [line('나', `[사진] ${day5.comments[0]}`)] : []), said(l)])] });
// 보관했을 때 다음 날: 자료와 답에 따라 한 줄씩 다르다
const [kept, keptProfile, keptName] = [['team', 'team'], ['profile', 'team'], ['team', 'name']].map(([draft, review]) => chat(sent(33, 'morning', (s) => Object.assign(s.firstWeek08, { draft, review, decision: 'keep' }))['saved-intro']));
const fork = (a, b, one, two) => [line(...a, one), line(...b, two)];
talk('EARLY/saved-intro', '어제 거 한번만 다시 보내 주세요', kept.flatMap((l, i) => (keptProfile[i][1] !== l[1] ? fork(l, keptProfile[i], TEAMCUT, PROFILE) : keptName[i][1] !== l[1] ? fork(l, keptName[i], '「그럼 이번엔 이름만 쓰자.」를 고름', '「첫 줄을 네가 써 볼래?」를 고름') : [l])), 33, 1, { time: '아침', cond: ans(POST, 'keep') });

// ── 6주 토 · 7주 일: 첫 주말 연락
// 토요일 아침 승재 톡은 4주에 승재에게 먼저 연락했을 때만. 셋째 마디는 그날 톡에서 고른 답에 따라 다르다
const D4 = 'TUT/d4.first-T01', clip = [[ans(D4, '1'), '1'], [ans(D4, '2'), '2'], [all(ans(D4, '1', true), ans(D4, '2', true))]].map(([cond, opt]) => ({ cond, sc: { lines: sent(40, 'morning', set({ 'd4.first': 'T01', ...(opt ? { 'd4.first.opt': opt } : {}) })).clip.lines.map((l) => ({ who: l.from === 'system' ? '' : l.from, name: NAME[l.from], text: l.text })) } }));
put({ id: 'STORY/clip', ...seat(40), order: 1, title: clip[0].sc.lines[0].text, kind: 'LINK', when: dayAt(40, '아침'), day: [40, 40], cond: ans('TUT/w04.open', 'T01'), beats: beatsOf('STORY/clip', clip), src: CH });
const lunch = core.day6.saturday, sun = core.day7.sunday, { ticket } = data('event-copy'), from = (l) => line(l.from === 'system' ? '' : who(l.from), l.text), picks = (list) => list.map((o) => ({ id: o.id, label: o.label ?? o.name, lines: o.lines.map(from) }));
put({ id: 'FIRST/day6', ...seat(40), order: 0, title: lunch.question, kind: '단톡', when: '6주 토 오전', day: [40, 40], lines: [...lunch.before.map(from), line('표승재', `[투표] ${lunch.question}`), from(lunch.after), ...lunch.inner.map(note)], ask: picks(lunch.options), src: 'game/data/day6.json' });
put({ id: 'FIRST/day7', ...seat(48), order: 99, title: '연습실 정기권', kind: 'LINK', when: '7주 일 저녁 · 오후 일정 뒤', day: [48, 48], src: 'game/data/day7.json', beats: [
  { id: 'main', lines: [line('안준희', sun.question)] },
  { id: '2', cond: seen('TUT/d7.exit'), lines: [note(ticket.thought)] }, { id: '3', cond: seen('TUT/d7.exit', true), lines: [note(sun.thought)] },
  { id: '4', lines: [...sun.intro.map(from), line('안준희', `[사진] ${sun.photo}`), ...ticket.after.map((t) => line('', t, '일요일 현관 장면을 봄')), ...sun.after.map((t) => line('', t, '일요일 현관 장면을 안 봄'))], ask: picks(sun.answers) }] });

// ── 8~10주 메일과 LINK
const on = (id) => DAYS.find((r) => r.id === id).day, night8 = sent(49, 'night', (s) => { set({ 's:w08': '1', 's:w8.again': '1', 's:w8.pay': '1' })(s); set(Object.fromEntries(core.weekly_prologue.weeklyScenes(s, 'night').map((id) => ['s:' + id, '1'])))(s); });
letter('invite', night8.invite, 49, 90, { time: '밤', cond: all(seen('TUT/w08'), seen('TUT/w8.again')) });
const nine = sent(56, 'morning'), nineNight = sent(56, 'night', set({ 'sent:question': '1' })), ten = sent(63, 'morning'), tenNight = sent(63, 'night', set({ 's:w10': '1' })), W10 = { time: '밤', cond: seen('TUT/w10') };
letter('interview', nine.interview, 56, 1);
letter('drive', nine.drive, 56, 2, { who: ['T02'] });
{ // 태건이가 LINK에서 그만둔 연습생들 이야기를 한 적이 있으면 묻는 말과 첫째 답이 다르다
  const by = at('CHAT/arcs/arc_quit', null, 'quit1'), t = '태건이가 그만둔 연습생들 이야기를 LINK에서 꺼낸 적 ', YES = { t: t + '있음', from: by }, NO = { t: t + '없음', not: true, from: by };
  const heard = (s) => { (s.chat ??= { threads: [] }).threads.push({ id: 'x', tpl: 'x', room: 'T02', kind: 'member', members: ['T02'], at: 0, lines: [{ from: 'T02', text: '그만둔 사람들은', at: 0 }], turn: -1, status: 'done', chosen: [], vars: {}, read: true }); };
  const d = on('w09'), a = script('w09', d), b = script('w09', d, { set: heard }), q = chat(nine['w09.question']);
  put({ id: 'TUT/w09', ...seat(d), order: 3, title: data('weekly-scripts').w09.title, kind: 'LINK', when: '9주 월 LINK', day: [d, d + 6], src: WS, beats: [
    { id: 'main', lines: scripted(a, q.slice(0, -1)) }, { id: '2', cond: NO, lines: scripted(a, q.slice(-1)) }, { id: '3', cond: YES, lines: scripted(b, [line('진태건', b.lines.at(-1).text)]) },
    { id: '4', lines: [], ask: a.choice.options.map((o, i) => { const other = b.choice.options[i].label; return { id: o.id, label: o.label, at: '▸ ' + o.label, lines: [...(other === o.label ? [] : [line('나', other, YES.t)]), ...scripted(a, o.lines.map(said))] }; }) }] });
}
letter('shoes', nineNight.shoes, 56, 4, { time: '밤', who: ['T02', 'T03'] });
const late = (id, title, th, order, more) => talk('TUT/' + id, title, scripted(script(id, on(id)), chat(th)), on(id), order, { src: WS, ...more });
late('w09.link', '한 장만 보내 주세요', nineNight['w09.link'], 5);
letter('estimate', ten.estimate, 63, 1, { cond: FOUR() });
letter('shop', ten.shop, 63, 2, { cond: FOUR() });
put({ id: 'TUT/w10', ...seat(on('w10')), order: 3, title: data('weekly-scripts').w10.title, when: dayAt(on('w10'), '아침'), day: [on('w10'), on('w10')], cond: FOUR(), beats: beatsOf('TUT/w10', [{ sc: script('w10', on('w10')) }]), src: WS });
letter('monitor', tenNight.monitor, 63, 4, W10);
letter('select', tenNight.select, 63, 5, W10);
late('w10.link', '카톡 사진도 인터넷이죠?', tenNight['w10.link'], 6, { cond: seen('TUT/w10') });

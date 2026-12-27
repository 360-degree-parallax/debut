// 현장에서 본 장면: 직접 본 장면 · 문 잠그는 장면 · 돌발에서 고른 답이 나중에 돌아오는 말 · 일하는 중에 하는 부탁
import { src, data, core } from './load.mjs';
import { NAME, IDS, SHORT, SKILL, jo, at, T, all, any } from './names.mjs';
import { R, OTHER, LANE, seen, ans, task, FOUR, base, line, note, put } from './main-lib.mjs';

const spot = (sub, more) => (e) => put({ lane: LANE.spot, sub, ...more, ...e }), INC = (id, a, beat) => ans('INC/' + id, a, false, beat), WEEKS = { when: '2~8주 평일', day: [7, 55] };

// ── 직접 본 장면
{
  const D = core.seen.SEEN, SEEN = { src: 'game/data/seen-moments.json' }, NIGHT = { when: '2~4주 평일 밤', day: [7, 27] };
  /** 이름이 들어가는 줄은 함께 있던 멤버 한 명을 넣어 보여 준다 */
  const pair = { T01: 'T03', T02: 'T03', T03: 'T01', T20: 'T03' }, named = (t, id) => (/\{(짝|부름|형|야|부르는이)/.test(t) ? `이름은 함께 있던 멤버로 바뀜(${NAME[pair[id]]}의 예)` : undefined), fit = (t, id) => core.seen.fillSeen(base, t, pair[id]);
  const rows = (id, list) => list.flatMap(([who, text, practice]) => {
    if (who === '짝') return Object.entries(text).map(([m, t]) => line(NAME[m], t, `${jo(NAME[m], '이/가')} 함께 있을 때`));
    const w = { N: '', M: '나' }[who] ?? NAME[who];
    return practice ? [line(w, fit(text, id), '촬영을 본 날'), line(w, fit(practice, id), '연습을 본 날')] : [line(w, fit(text, id), named(text, id))];
  });
  const shot = (key) => (D.shots[key]?.name ? [`금요일 사진 후보 「${D.shots[key].name}」`] : []), page = (id, p) => ({ lines: rows(id, p.lines), after: shot(p.shot).map(note), ask: p.choices?.map((c, i) => ({ id: String(i), label: fit(c.label, id), fx: shot(c.shot), lines: rows(id, c.lines) })) });
  const solo = (who, list) => any(list.map(([name, a]) => task('train_solo', `${who} ${name} 연습을 하는 방에 감`, a)));
  const WHEN = { T01: any(solo('승재가', [['춤', 'dance'], ['매력', 'charm']]), task('field_shoot', '승재가 나오는 단체 촬영에 따라감')), T02: solo('태건이가', [['노래', 'vocal'], ['랩', 'rap']]), T03: any(task('field_shoot', '네 명 촬영을 봄'), task('train_team4', '네 명 연습을 봄')), T20: solo('준희가', [['보컬', 'vocal']]) };
  const direct = spot('직접 본 장면', { ...SEEN, ...NIGHT }), missed = spot('못 본 날의 톡', { ...SEEN, ...NIGHT, kind: 'LINK' });
  for (const id of IDS) {
    const { title, start, next } = D.stories[id], ev = `SEEN/${id}-start`, alone = id === 'T20' ? ans('SEEN/link-other', 'seen1') : undefined; // 준희는 톡에서 혼자 골랐다는 말을 들어도 이어진다
    direct({ id: ev, title, who: [id], cond: WHEN[id], ...page(id, start) });
    direct({ id: `SEEN/${id}-next`, title: `${title} · 다시 만난 날`, day: [8, 27], who: [id], cond: all(any(seen(ev), alone), WHEN[id]), beats: next.map((p, i) => ({ id: String(i), cond: start.choices && any(ans(ev, i), i === 1 && alone), ...page(id, p) })) });
  }
  const START = (id, not) => seen(`SEEN/${id}-start`, not), PROMISED = () => ans('SEEN/link-offer', 'seen0'), SOON = { when: '약속한 날 밤' }, LAST = { when: '4주 일 밤', day: [27, 27] }, photo = (t) => T(`금요일에 ${t} 사진을 남김`, at('BYE/lights'));
  const least = (w) => T(`이달에 ${w} 가장 적게 만났거나 ${w.slice(0, 2)}${w[2] === '이' ? '이' : ''} 장면을 마지막 장면으로 고름`), away = (w, t) => T(`${w} ${t} 연습을 한 날 다른 방에 감`);
  const LINKS = [
    ['link-offer', D.links.offer, '후렴 두 번 녹음했어요', NIGHT, all(START('T20', true), T('내일 준희 보컬 연습에 갈 수 있음'))],
    ['link-other', D.links.other, '후렴 저 혼자 골랐어요', SOON, all(PROMISED(), T('준희와 약속한 날 다른 곳에 감'))],
    ['link-outside', D.links.outside, '회사 일로 못 간 날', SOON, all(PROMISED(), T('회사 일이 생겨 준희 연습에 못 감'))],
    ['link-clip-T03', D.links['clip.T03'], '도하가 찍은 영상', NIGHT, away('승재와 도하가', '춤이나 매력')],
    ['link-clip-T01', D.links['clip.T01'], '끝까지 보셔야 돼요', NIGHT, all(START('T01'), away('승재가', '춤이나 매력'))],
    ['link-ten', D.links.ten, '마지막 십 분 제가 썼어요', NIGHT, all(START('T02'), away('태건이가', '노래나 랩'))],
    ['end-T01', D.ends.T01, '평가 영상 보셨어요?', LAST, least('승재를')],
    ['end-T01-pair', D.ends['T01.pair'], '영상 끝에 좀 잘렸죠?', LAST, all(seen('SEEN/T01-next'), photo('「표승재가 끊은 컷」'))],
    ['end-T02', D.ends.T02, '연습실 문 제가 열어도 돼요?', LAST, least('태건이를')],
    ['end-T03', D.ends.T03, '넷이 찍은 사진 저도 주세요', LAST, all(photo('넷이 찍은'), least('도하를'))],
    ['end-T20', D.ends.T20, '다음에 들려 드릴 노래 골랐어요', LAST, least('준희를')],
  ];
  for (const [key, l, title, when, cond] of LINKS) missed({ id: 'SEEN/' + key, title, ...when, who: [l.room], cond: when === LAST ? all(seen('EVAL/month1'), cond) : cond, lines: l.lines.map((t) => line(NAME[l.room], fit(t, l.room), named(t, l.room))),
    ask: l.choices.map((c, i) => ({ id: 'seen' + i, label: fit(c.text, l.room), fx: c.promise ? ['내일 준희와 녹음 듣기 약속'] : key === 'link-offer' ? ['이틀 뒤부터 준희 장면이 나옴'] : c.ending ? ['다음에 만나면 마지막 한 마디부터 맞춤'] : [], lines: c.reply.map((t) => line(NAME[l.room], fit(t, l.room))) })) });
  const P = D.promise;
  missed({ id: 'SEEN/promise', title: '준희와 약속한 날 아침', kind: '알림', when: '약속한 날 아침', day: [8, 27], who: ['T20'], cond: PROMISED(), lines: [note(P.mark), line('', P.change, '준희 연습이 보컬이 아닐 때'), line('', P.miss, '준희 방에 갈 수 없는 날'), line('', P.moved, '회사 일정이 생겨 다른 날로 옮겼을 때')] });
  put({ id: 'SEEN/photo-talk', lane: '1주', sub: '금', order: 90, title: '첫 단체 사진을 찍고 나서', when: '1주 금 퇴근길', day: [4, 4], lines: rows('T01', D.photoTalk), ...SEEN });
}

// ── 문 잠그는 장면(여덟번째 레인)
{
  const door = core.door_story, tsx = src('ui/DoorScene.tsx'), pull = (re) => re.exec(tsx)[1].replaceAll('\\n', '\n'), closing = new Function('bagTake', 'return ' + /const closing[^=]*=(\{[\s\S]*?\n\});/.exec(tsx)[1])(door.bagTake);
  const talk = (t, only) => t.split('\n').map((r) => { const w = r[1] === ' ' && (r[0] === '나' ? '나' : SHORT[r[0]]); return w ? line(w, r.slice(2), only) : line('', r, only); });
  const doors = spot('문 잠그는 장면', { ...WEEKS, who: ['T01', 'T03'], src: 'game/src/core/door-story.ts' }), offered = (a) => ans('DOOR/offer', a), booked = T('둘이 찍는 영상 일정을 잡음'), end = (id, label) => ({ id, label, lines: talk(closing[id]) });
  const fxOf = (id) => OTHER.get('INC/duo_request').beats.flatMap((b) => b.ask ?? []).find((o) => o.id === id).fx, PLANNED = '기획이 잘 통과됨', PRIVATE = '우리끼리만 보자.';
  doors({ id: 'DOOR/offer', title: '여덟번째 레인 보셨어요?', kind: 'LINK', cond: T('돌발에서 승재와 도하가 둘이 찍고 싶다고 함', at('INC/duo_request', null, 'T01|T03')), beats: [
    { id: 'intro', lines: door.intro.flatMap((t) => talk(t)) }, { id: 'rewind', cond: T('“도하가 뭐 해 달라는데?”를 눌러 물어봄'), lines: door.rewind.flatMap((t) => talk(t)) },
    { id: 'answer', lines: [], ask: [['plan', '내가 찍어 줄까?'], ['pass_up', '삼각대 있잖아.'], ['later', '일단 둘이 해 봐.']].map(([id, label]) => ({ id, label, fx: fxOf(id), lines: id === 'plan' ? [...talk(door.endings.plan, PLANNED), ...talk(pull(/failed\?'([^']+)'/), '기획이 통과되지 않음')] : talk(door.endings[id]) })) }] });
  const inShoot = (a) => ans('DOOR/shoot', a, false, 'first');
  doors({ id: 'DOOR/shoot', title: '연습실 문 앞', cond: all(offered('plan'), T(PLANNED), booked), beats: [
    { id: 'first', lines: talk(door.firstTake), ask: [{ id: 'go-lock', label: '잠그고 다시 찍어 보자.' }, end('bag', '승재야, 이번에는 문 열고 들어가 봐.'), { id: 'go-play', label: '방금 찍은 거 같이 볼래?' }] },
    { id: 'lock', cond: inShoot('go-lock'), lines: talk(door.lockTake), ask: [end('lock', '응. 이제 보인다.'), end('again', '잘 모르겠어. 한 번 더 찍을까?')] },
    { id: 'play', cond: inShoot('go-play'), lines: talk(door.playback), ask: [end('trim', '부르는 부분은 빼자.'), end('edit', '둘이 편집해 줄래?'), end('private', PRIVATE)] }] });
  doors({ id: 'DOOR/mirror', title: '삼각대로 찍은 영상', cond: all(offered('pass_up'), booked), lines: talk(pull(/mirror\?'([^']+)'/)), ask: [end('mirror', '거울에 비친 쪽을 쓰자.'), end('private', PRIVATE)] });
  const cut = { lock: ans('DOOR/shoot', 'lock'), again: ans('DOOR/shoot', 'again'), mirror: ans('DOOR/mirror', 'mirror') }, label = { lock: '문을 잠근 쪽', again: '유리문 너머로 다시 찍은 쪽', mirror: '거울에 비친 쪽' }, fromGlass = '난 네가 얘기해 줘서 알았는데', [, second] = door.messages;
  if (!second.includes(fromGlass)) throw Error('문 장면 뒤 톡');
  doors({ id: 'DOOR/message', title: '저분은 아시네요', kind: 'LINK', when: '영상을 올리고 47분 뒤부터 이틀 안', cond: any(Object.entries(label).map(([k, t]) => T(`「그거 몇 화예요? · ${t}」 영상을 공식 계정에 올림`, at('DOOR/post', 'post', k)))), beats: [
    { id: 'main', lines: talk(door.messages[0]) }, { id: 'shot', cond: any(cut.lock, cut.again), lines: talk(second) }, { id: 'mirror', cond: cut.mirror, lines: talk(second.replace(fromGlass, '난 거울을 나중에 봤어')) },
    { id: 'answer', lines: [], ask: [['look', '한번 찾아볼게'], ['mind', '너 그거 신경 쓰여?'], ['fast', '내가 보기엔 승재가 너무 빨리 뛰어왔어']].map(([id, label]) => ({ id, label, lines: [...talk(door.endings[id]), ...(id === 'look' ? [note(pull(/note=\{done&&picked==='look'\?'([^']+)'/))] : [])] })) }] });
  doors({ id: 'DOOR/private', title: '그날 찍은 거 아직 있어요?', kind: 'LINK', when: '찍은 다음 날부터 7일 안', cond: any(ans('DOOR/shoot', 'private'), ans('DOOR/mirror', 'private')), beats: [
    { id: 'main', lines: talk(pull(/\['(승 매니저님 혹시 그날[^']+)'\]/)), ask: [{ id: 'send', label: '그날 찍은 원본을 보내 준다.' }] },
    { id: 'shoot', cond: ans('DOOR/shoot', 'private'), lines: talk(door.endings.send) }, { id: 'mirror', cond: ans('DOOR/mirror', 'private'), lines: talk(pull(/keptMirror\?'([^']+)'/)) }] });
}

// ── 돌발에서 고른 답이 나중에 돌아오는 말
{
  const later = spot('나중에 돌아온 말', { ...WEEKS, day: [1, 55], src: 'game/src/core/first-team-stories.ts' }), G = core.first_team_stories;
  /** 처리한 돌발 하나를 넣은 저장에서 게임이 하는 말 */
  const after = (inc, run) => { const s = structuredClone(base); s.day = 20; s.inbox = []; s.incidents = inc ? [{ uid: 'u', status: 'done', day: 18, ...inc }] : []; const back = run(s); return { back, mail: s.inbox }; };
  later({ id: 'LATER/attendance', title: '출석을 확인한 다음 연습', when: '이유를 물은 뒤 7일 안', cond: all(INC('skip_practice', 'ask'), T('이유를 묻는 대화가 잘 풀림')), beats: IDS.map((id) => ({ id, cond: INC('skip_practice', 'ask', id), lines: [note(after({ id: 'skip_practice', members: [id], story: { prepared: true } }, (s) => G.nextPractice(s, { task: 'train_joint', members: [] })).back)] })) });
  later({ id: 'LATER/errand', title: '미뤄 둔 집안일', kind: 'LINK', when: '미룬 뒤 7일 안에 쉬는 날', cond: INC('family_call', 'later'), beats: IDS.map((id) => ({ id, cond: INC('family_call', 'later', id), lines: after({ id: 'family_call', chosen: 'later', members: [id], story: {} }, (s) => G.offDay(s, { task: 'rest_dorm', members: [] })).mail.map((m) => line(NAME[id], m.text)) })) });
  const REVIEW = { ok: '그대로 올림', fix: '고쳐서 올림', block: '글을 막음', selfie: '혼자 나온 사진으로 바꿔 올림', omit: '사진을 빼고 올림' };
  later({ id: 'LATER/review', title: '올릴 글을 검수한 뒤', kind: 'LINK', cond: T('멤버가 쓴 글을 검수함', at('POST/check')), beats: IDS.map((id) => ({ id, cond: T(`${jo(NAME[id], '이/가')} 쓴 글을 검수함`), lines: Object.entries(REVIEW).flatMap(([a, t]) => after(null, (s) => G.reviewAnswer(s, 'u', id, a)).mail.map((m) => line(NAME[id], m.text, t))) })) });
  put({ id: 'LATER/day50', lane: '8주', sub: '월', order: 91, title: '출근한 지 오십 일', kind: '단톡', when: '8주 월', day: [49, 49], lines: after(null, (s) => { s.day = 49; delete s.chat?.call; if (s.chat?.delivery) delete s.chat.delivery.active; G.fiftieth(s); }).mail.map((m) => line(NAME[m.from], m.text)), src: 'game/src/core/first-team-stories.ts' });
}

// ── 2주 월요일 첫 목표 장면 · 일하는 중에 멤버가 하는 부탁
{
  const pick = (g) => ans('WEEK/' + g, 'pick'), G = data('weekly-missions'), goals = G.missions ?? G, ST = data('studio'), say = data('run-a2'), MEMBER = Object.fromEntries(IDS.map((id) => [NAME[id].slice(1), id]));
  let o = 40;
  for (const [goal, s] of Object.entries(data('week2-intros'))) put({ id: 'GOAL/' + goal, lane: '2주', sub: '월', order: ++o, title: s.title, when: '2주 월 · 이번 주 목표를 고른 바로 뒤', day: [7, 7], who: [s.who], cond: pick(goal), src: 'game/data/week2-intros.json',
    lines: s.lines.map((t) => { const [w, x] = t.split('|'); return x ? line(w === '나' ? '나' : NAME[s.who], x) : note(t); }) });
  const ask = spot('일하는 중에 하는 부탁', { when: '2주부터 평일 · 첫 일정을 하는 중', day: [7, null], src: 'game/data/studio.json' }), WAIT = '더한 일이 끝난 뒤';
  const fx = (x) => x.replace('도하 · 대화가 잘 풀리면 ', '대화가 잘 풀리면 도하 ').split(' · ').map((a) => a.replace('전원', '모두').replace(/승재|태건|도하|준희/, (w) => SHORT[w]));
  for (const [i, t] of ST.interrupts.entries()) {
    const goal = goals.find((m) => m.legacy === i).id, id = 'ASIDE/' + goal, who = MEMBER[t.who], [no, yes, special] = say.responses[i], quoted = (x) => [line(NAME[who], x)];
    ask({ id, title: t.line.split(/(?<=[.?!])\s/)[0], who: [who], cond: all(pick(goal), FOUR(), T('그날 일정에 부탁을 넣을 빈 시간이 있음'), T('이 목표를 고른 주에 아직 부탁받은 적 없음')), beats: [
      { id: 'main', lines: quoted(t.line), ask: [
        { id: 'yes', label: t.yes, fx: fx(t.preview), lines: quoted(i ? yes : say.accepted) }, { id: 'no', label: t.no, lines: quoted(i ? no : say.declined) },
        { id: 'special', label: t.special, cond: all(T(`나 ${SKILL[t.skill]} ${R.studio.specialLevels[i]} 이상`), T(t.condition)), fx: fx(t.benefit), lines: quoted(special) }] },
      { id: 'done', cond: ans(id, 'yes'), wait: WAIT, lines: [note(t.done)] }, { id: 'after', cond: ans(id, 'special'), wait: WAIT, lines: [note(t.after)] }] });
  }
}

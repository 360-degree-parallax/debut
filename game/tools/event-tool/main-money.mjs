// 선발 흐름(옛 저장) · 월말 보고와 정산 · 1주년과 졸업
import { vn } from './val.mjs';
import { data } from './load.mjs';
import { NAME, IDS, WEEK, jo, given, num, at, T, N, all, any } from './names.mjs';
import { R, LANE, seen, ans, DEBUT, line, note, put } from './main-lib.mjs';

const notes = (...list) => list.flat().map(note), 이름 = '표승재', named = (t) => line('', t.replace(/\{이름(?::([^}]*))?\}/g, (_, pair) => (pair ? jo(이름, pair) : 이름)), '이름은 그 멤버로 바뀜');

// ── 선발 흐름(옛 저장)
{
  const { roles, scenes } = data('firstweek'), who = (id) => (roles[id] === '매니저' ? '나' : roles[id]), WHEN = { shoot: '촬영 제안이 있을 때', joint: '합동 연습이 있을 때', fixed4: '첫 팀 네 명일 때', vacancy: '빈자리가 있을 때', deadline: '오늘까지 답해야 하는 제안이 있을 때', chat: '단톡이 왔을 때', feed: '새 소식이 있을 때', reroll: '제안을 바꿀 수 있을 때', intake: '후보를 만나기 전', confirmed: '팀을 정한 뒤', open: '보고서를 열기 전', close: '보고서를 닫은 뒤' };
  const TITLE = ['출근 첫날 · 서류', '둘째 날 · 예약표', '셋째 날 · 박자', '넷째 날 · 밤에 오는 톡', '다섯째 날 · 단톡', '여섯째 날 · 섭외 연락', '일곱째 날 · 첫 보고'];
  scenes.forEach((s, i) => put({ id: 'OLD/' + s.id, lane: LANE.old, sub: '선발 흐름', title: TITLE[i], when: `1주 ${WEEK[s.day]}`, day: [s.day, s.day], cond: T('후보를 직접 뽑던 옛 저장'), old: true, src: 'game/data/firstweek.json',
    beats: s.variants.map((v) => ({ id: v.id, cond: v.when || v.phase ? T(WHEN[v.when ?? v.phase]) : s.variants.length > 1 && T('그 밖의 날'), lines: v.lines.map((l) => line(who(l.who), l.text, WHEN[l.when])), ask: v.actions.map((a, k) => ({ id: String(k), label: a.label, cond: a.when && T(WHEN[a.when]) })) })) }));
}

// ── 월말 보고
const MR = data('month-report'), NB = data('notebook'), BOOK = R.notebook, SPIN = BOOK.reportSpin, trust = (n) => vn('대표 신임 ' + num(n), '', 'boss', n);
{
  const TONE = { good: '이달 결과가 좋을 때', flat: '이달 결과가 그저 그럴 때', bad: '이달 결과가 나쁠 때' }, STYLE = { 실리: '돈을 먼저 보는 대표', 인정: '사람을 먼저 챙기는 대표', 명분: '바깥 평판을 먼저 보는 대표' }, REPLY = { up: '대표 신임이 오름', flat: '대표 신임이 그대로임', down: '대표 신임이 내려감' };
  const topics = Object.values(MR.topics), month = { area: '결산', lane: '월말', who: ['대표'], src: 'game/data/month-report.json' };
  put({ id: 'MONTH/report', ...month, order: 15, title: '대표에게 올리는 월말 보고', kind: '업무', when: '28일마다 · 첫 번째는 4주 일', day: [27, 27], beats: [
    { id: 'ask', lines: Object.entries(NB.ceoQuestion).flatMap(([k, v]) => v.map((t) => line('대표', t, STYLE[k]))) },
    { id: 'pick', lines: [...notes(MR.ui.pickHead, MR.ui.pickHint), ...topics.flatMap((t) => Object.entries(TONE).map(([k, when]) => line(t.name, t[k], when)))] },
    { id: 'way', lines: notes(MR.ui.wayHead), ask: [{ id: 'plain', label: MR.ui.plain }, { id: 'spin', label: MR.ui.spin, cond: T('이달 결과가 좋지 않은 항목'), fx: [vn(`대표 신임 ${num(SPIN.nowTrust)}(항목마다 · ${BOOK.reportPick.count}개까지)`, '', 'boss', SPIN.nowTrust, undefined, { times: BOOK.reportPick.count }), vn(`다음 달에 들킬 수 있음(항목마다 ${SPIN.foundPct}%로 대표 신임 ${num(SPIN.foundTrust)})`, '', 'boss', SPIN.foundTrust, 'chance', { p: SPIN.foundPct, later: true, times: BOOK.reportPick.count })], lines: topics.map((t) => line(t.name, t.spin)) }] },
    { id: 'ok', cond: T('대표가 물어본 항목을 넣음'), lines: [line(MR.stamp.ok, MR.audit.ok)] },
    { id: 'no', cond: T('대표가 물어본 항목이 빠짐'), lines: [line(MR.stamp.no, MR.audit.need.replace('{cards}', '돈'), '돈 항목이 빠진 예')] },
    { id: 'reply', lines: Object.entries(REPLY).flatMap(([k, when]) => NB.ceoReply[k].map((t) => line('대표', t, when))) }] });
  put({ id: 'MONTH/found', ...month, order: 16, title: '지난달 보고가 들킨 날', kind: '결과', when: '다음 달 월말 보고', day: [55, 55], cond: ans('MONTH/report', 'spin', false, 'way'), lines: [note(MR.carryHead), ...MR.memo.found.map((t) => line('대표', t, '옛 저장에서만'))], after: notes(`들킨 항목마다 ${trust(SPIN.foundTrust)}.`) });
}

// ── 정산
{
  const Q = data('review'), S = data('settlement-scenes'), say = NB.react, rule = BOOK.settleReact, EV = 'SETTLE/sheet', SC = 'game/data/settlement-scenes.json', RV = 'game/data/review.json', NOTE = 'game/src/core/notebook.ts', FIRST = T('첫 팀 네 명'), PAID = seen('MILE/deposit');
  const settle = (id, sub, src, e) => put({ id: 'SETTLE/' + id, area: '결산', lane: '정산', sub, when: '데뷔한 뒤 28일마다 월말 정산 때', src, ...e }), scene = (id, sub, src, [title, ...lines], cond, more) => settle(id, sub, src, { title, lines: notes(lines), cond, ...more });
  settle('sheet', '정산서', NOTE, { title: '이 공제는 제가 내는 게 맞아요?', kind: '업무', who: IDS, cond: DEBUT(), beats: [
    { id: 'first', cond: T('첫 정산'), lines: notes(Q.first.slice(1)) },
    { id: 'ask', cond: T('회사가 낼 돈 같은 공제가 보임'), lines: [line('그 멤버', data('report-ui').text.askSettle), ...BOOK.suspects.map((d) => line('', `${d.label} −${d.amount.toLocaleString('ko-KR')}원`, d.need ? `협상 능력이 ${d.need} 이상일 때 보임` : undefined))], ask: [
      { id: 'fix', label: '바로잡기', fx: [vn(`그 멤버 충성 +${rule.fixLoyal}`, 'each', 'loyal', rule.fixLoyal), '바로잡은 만큼 회사 잔고가 줄어듦', '사람을 먼저 챙기는 대표는 신임이 오르고 돈을 먼저 보는 대표는 내려감'], lines: [named(say.fixed)] },
      { id: 'cover', label: '덮기', fx: [`들킬 수 있음(덮은 횟수마다 달마다 ${rule.fuseFindPct}%)`], lines: notes(say.covered) }] },
    { id: 'fixed', cond: all(ans(EV, 'fix', false, 'ask'), T('바로잡기를 처음 고름')), lines: notes(Q.fix.slice(1)) }] });
  settle('found', '정산서', NOTE, { title: '덮은 공제를 알아챈 날', kind: '결과', when: '덮은 다음 달부터 월말 정산 때', cond: ans(EV, 'cover', false, 'ask'), lines: [named(say.found)], after: notes(`그 멤버 경계심 +${rule.foundGuard}, 그 멤버 기억 「정산 숨김」.`) });
  settle('minus', '정산서', RV, { title: Q.minus[0], cond: T('정산이 마이너스인 멤버가 있음'), beats: [{ id: 'main', cond: T('마이너스가 처음 나온 달'), lines: notes(Q.minus.slice(1)) }, { id: 'every', lines: [named(say.minus)], after: notes(`그 멤버 의욕 −${Math.abs(rule.minusMotivation)}.`) }] });
  settle('long', '정산서', RV, { title: Q.long[0], cond: T(`첫 입금 없이 ${rule.longMinusMonths + 1}달째 마이너스인 멤버가 있음`), lines: [...notes(Q.long.slice(1)), named(say.longMinus)], after: notes(`그 멤버 충성 −${Math.abs(rule.longMinusLoyal)}, 그 멤버 기억 「정산 마이너스」.`) });
  for (const id of IDS) { const { chat, lines: [title, ...lines] } = Q.members[id]; settle('first-' + id, '첫 입금', RV, { title, who: [id], cond: all(PAID, T(`${jo(NAME[id], '이/가')} 처음으로 정산금을 받음`)), beats: [{ id: 'dm', kind: 'LINK', lines: [line(NAME[id], chat)], after: notes(`${NAME[id]} 충성 +${rule.firstBlackLoyal}.`) }, { id: 'scene', lines: notes(lines) }] }); }
  scene('ahead', '첫 입금', RV, Q.ahead, all(PAID, T('네 명 가운데 한 명만 정산금을 받음')));
  for (const [id, r] of Object.entries(S.next)) scene('next-' + id, '첫 입금', SC, r, all(PAID, FIRST, T(`먼저 받은 사람이 있고 이번 달에는 ${given(id)}만 처음 받음`), T('아직 못 받은 사람이 있음')), { who: [id] });
  for (const [key, r] of Object.entries(S.together)) { const who = key.split('+'); scene('together-' + who.join('-'), '같은 달에 받음', SC, r, all(PAID, FIRST, T(who.length === 4 ? '네 명이 같은 달에 처음 받음' : `${who.map(given).join(' · ')} ${who.length === 2 ? '둘이' : '셋이'} 같은 달에 처음 받음`)), { who }); }
  for (const [id, r] of Object.entries(S.last)) scene('last-' + id, '마지막 한 명', SC, r, all(PAID, FIRST, T(`${given(id)}만 남았다가 마지막으로 처음 받음`)), { who: [id] });
  const [title, ...lines] = S.complete;
  settle('complete', '마지막 한 명', SC, { title, cond: all(PAID, FIRST, T('남아 있던 두 명 이상이 같은 달에 받아 네 명이 다 받음')), beats: [{ id: 'main', lines: notes(lines) }, { id: 'team', kind: '단톡', cond: T('네 명이 다 받은 달'), lines: [line('그 멤버', '우리 이제 다 첫 정산 받았네. 오늘 저녁 다 같이 먹자!')] }] });
  for (const [k, t] of Object.entries({ two: '네 명 가운데 둘이 정산금을 받음', three: '네 명 가운데 셋이 정산금을 받음', together: '네 명이 같은 달에 처음 받음', last: '마지막 한 명까지 받음' })) scene('other-' + k, '다른 네 명일 때', RV, Q[k], all(T('첫 팀과 다른 네 명'), T(t)));
}

// ── 1주년과 졸업
{
  const F = data('finale'), { year: Y, road: RD, photo: PH } = F, fans = R.finale.screenFans, LL = data('last-look'), DAY = '데뷔하고 672일째', FS = 'game/data/finale.json', end = (id, e) => put({ id: 'END/' + id, area: '결산', lane: '1주년과 졸업', when: DAY, ...e }), n = (v) => v.toLocaleString('ko-KR');
  const SEAT = (not) => (not ? all : any)(ans('FINAL/seat', '0', not), ans('FINAL/seat', '1', not)), BIG = T('그룹 레벨이 가장 높음'), SMALL = N('그룹 레벨이 가장 높지 않음'), year = (id, t, place) => ({ id, cond: T('지난 1년 새로 생긴 팬이 ' + t), lines: [note(place), ...Y.comments.map((x) => line('팬', x))] });
  end('last-look', { title: '퇴사 예정일 칸', when: '첫 음악방송을 본 날', cond: all(any(SEAT(), seen('FINAL/time'), seen('STILL/w12')), T('첫 음악방송 무대를 직접 봄', at('TASK/act_live'))), src: 'game/data/last-look.json', beats: [{ id: 'main', lines: notes(`${F.date.title} · ${LL.empty}`, LL.lines), ask: [{ id: 'again', label: LL.again }] }, { id: 'later', cond: ans('END/last-look', 'again'), lines: notes(LL.later.join(' ')), ask: [{ id: 'home', label: LL.home }] }] });
  end('year', { title: Y.title, when: '데뷔하고 364일째 아침', who: IDS, src: FS, beats: [
    year('street', `${n(fans.street)}명 이상`, Y.place.street), year('poster', `${n(fans.poster)}명 이상 ${n(fans.street)}명 미만`, Y.place.poster), year('cup', `${n(fans.poster)}명 미만`, Y.place.cup),
    { id: 'days', lines: notes(Y.daysTitle, `${Y.firstAll} · ${Y.todayAll}`, Y.handle) }] });
  end('show', { title: '우리가 걸어온 2년', who: IDS, src: 'game/src/core/finale.ts', beats: [
    { id: 'road', lines: [line('', RD.titleFour, '첫 팀 네 명일 때'), line('', RD.title, '멤버가 바뀌었을 때'), ...notes(RD.hint, RD.week1, RD.debut), line('', RD.win, '음악방송 1위를 한 적 있을 때'), line('', RD.prize, '연말 시상식에서 상을 받았을 때'), line('', RD.dinner, '회식을 한 적 있을 때'), ...notes(RD.annual, RD.today)] },
    { id: 'large', cond: BIG, lines: notes(RD.venue.large) }, { id: 'small', cond: SMALL, lines: notes(RD.venue.small) }, { id: 'stage', cond: N('첫 팀에서 멤버가 바뀜'), lines: notes(F.stage.caption) }] });
  const O = data('one-song'), FP = 'TUT/d1.first-practice', memory = { yes: ans(FP, 'yes'), no: ans(FP, 'no'), unknown: all(ans(FP, 'yes', true), ans(FP, 'no', true)) }, rows = (r) => r.map(([w, t]) => line(w, t)), took = (id) => ans('END/one-song', id, false, 'turn');
  const byMemory = (tag, from) => Object.entries(memory).map(([k, cond]) => ({ id: `${tag}-${k}`, cond, lines: rows(from[k]) })), plain = (id) => ({ id, lines: rows(O[id]) });
  end('one-song', { title: O.title, cond: all(seen('END/show'), T('첫 팀 네 명이 그대로 남음')), src: 'game/data/one-song.json', beats: [
    plain('pre'), plain('opening'), { ...plain('small'), cond: SMALL }, { ...plain('large'), cond: BIG }, plain('before'), ...byMemory('room', O), plain('cue'),
    { ...plain('turn'), ask: O.routes.map((r) => ({ id: r.id, label: r.label, lines: rows(r.body) })) },
    ...byMemory('cross', O.cross), ...O.routes.map((r) => ({ id: 'post-' + r.id, cond: took(r.id), lines: rows([...O.post[r.id], ...r.after]) })),
    ...byMemory('end', O.memoryAfter), ...O.routes.map((r) => ({ id: 'reveal-' + r.id, cond: took(r.id), lines: rows(O.reveal[r.id]) })), plain('ending')] });
  end('photo', { title: PH.title, when: DAY + ' · 공연이 끝난 뒤', who: IDS, cond: seen('END/show'), src: FS, lines: notes(PH.chip, PH.title), ask: ['together', 'shoot'].map((k) => ({ id: k, label: PH[k], fx: [`사진 「${PH.record[k]}」`] })) });
  const { bye } = data('friday-bye'), OPENED = any(seen('FINAL/time'), seen('STILL/w12')), CLOSED = all(seen('FINAL/time', true), seen('STILL/w12', true));
  end('date', { title: '아직 비어 있는 퇴사 예정일', when: DAY + ' · 사진을 찍은 뒤', cond: seen('END/photo'), src: FS, beats: [
    { id: 'broadcast', cond: SEAT(), lines: notes(F.date.broadcast.join(' ')) }, { id: 'opened', cond: all(SEAT(true), OPENED), lines: notes(F.date.opened.join(' ')) }, { id: 'none', cond: all(SEAT(true), CLOSED), lines: notes(F.date.none.join(' ')) },
    { id: 'bubbles', lines: F.bubbles.map(({ member, index }) => line(NAME[member], bye[member].filter((x) => x.when === 'any')[index].text[0], '앞에서부터 세 명까지')), ask: [{ id: 'stay', label: F.date.stay, lines: notes(F.date.next) }] }] });
}

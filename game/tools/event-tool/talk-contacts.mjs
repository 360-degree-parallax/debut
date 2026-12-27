// 이어지는 긴 이야기 26: 두 번째 달 10 · 세 번째 달 10 · 데뷔 뒤 6
import { src, core } from './load.mjs';
import { NAME, at, T, N, all, any } from './names.mjs';
import { put, who, txt, cut } from './talk-lib.mjs';

const F = core.contact_flow, B = core.contact_book, M = core.contact_month, D = core.contact_debut;
const nameOf = (c) => { const id = F.$speakers[c]; if (id === undefined) throw Error('모르는 화자 ' + c); return id === 'manager' ? '나' : id === 'system' ? '' : id === 'ceo' ? '대표' : NAME[id] ?? F.contactNames[id] ?? who(id); };
const VARS = { 나: '(내 이름)' };
const rows = (s) => (s ?? '').split('\n').filter((r) => r.trim());
const lines = (rs) => rs.flatMap((r) => r.slice(2).split('|').filter((x) => x.trim()).map((x) => [nameOf(r[0]), txt(x, VARS)]));
const person = (room) => NAME[room] ? room : room === 'group' ? undefined : F.contactNames[room] ?? who(room);
const pre = (a) => { let p = 0; while (a.every((x) => p < x.length && x[p] === a[0][p])) p++; return p; };
const suf = (a, p) => { let s = 0; while (a.every((x) => s < x.length - p && x[x.length - 1 - s] === a[0][a[0].length - 1 - s])) s++; return s; };
/** 갈리는 글 → 공통 앞 · 갈린 쪽 · 공통 뒤. forks = [{ alts: [[글줄들, 조건]] }] */
const segs = (get, base, vars) => {
  const L0 = rows(get(base)), blocks = [];
  for (const [x, vals] of Object.entries(vars)) {
    const Ls = vals.map(([v]) => rows(get({ ...base, [x]: v })));
    if (Ls.every((l) => l.join('\n') === Ls[0].join('\n'))) continue;
    const p = pre(Ls), s = suf(Ls, p), by = new Map(), i0 = vals.findIndex(([v]) => v === base[x]);
    Ls.forEach((l, i) => { const m = l.slice(p, l.length - s), k = m.join('\n'); if (!by.has(k)) by.set(k, { rs: m, c: [] }); by.get(k).c.push(vals[i][1]); });
    blocks.push({ from: p, to: Ls[i0].length - s, alts: [...by.values()] });
  }
  blocks.sort((a, b) => a.from - b.from);
  const out = []; let i = 0;
  for (const b of blocks) { if (b.from < i) throw Error('겹친 갈림'); if (b.from > i) out.push({ rs: L0.slice(i, b.from) }); for (const a of b.alts) if (a.rs.length) out.push({ rs: a.rs, cond: any(a.c) }); i = b.to; }
  if (i < L0.length) out.push({ rs: L0.slice(i) });
  return out;
};
/** parts → beats. vary = { 변수: [[값, 조건]] }, answers가 다음 부분을 가르면 'answer' */
const beatsOf = (ev, get, base, vary = {}, opt = {}) => {
  const parts = get(base), beats = [], asks = [];
  let head = [];
  parts.forEach((p, k) => {
    const V = { ...vary };
    if (asks.length) V.answer = parts[asks[0].k].answers.map((a, i) => [String(i), T(`“${cut(a.label)}” 고름`, at(ev, 'a' + i, asks[0].beat))]);
    const add = (kind, get2, place) => {
      const sg = segs(get2, base, V); if (place) head.push(['', `〔${place}〕`]);
      if (!sg.length && !head.length) return;
      if (!sg.length || (sg[0].cond && head.length)) sg.unshift({ rs: [] });
      sg.forEach((s, i) => beats.push({ id: `p${k}${i ? '-' + i : ''}`, kind, cond: s.cond, lines: [...(i ? [] : head), ...lines(s.rs)] }));
      head = [];
    };
    if (p.lines !== undefined) add(undefined, (v) => get(v)[k].lines);
    else if (p.answers) {
      let b = beats.at(-1); if (!b || b.cond || b.ask) beats.push(b = { id: 'p' + k, kind: b?.kind, lines: head }), head = [];
      b.id = 'p' + k; asks.push({ k, beat: b.id }); // 게임은 묻는 자리의 번호로 적는다(story-mark.ts threadKey)
      const say = (a) => [...lines(rows(a.lines)), ...lines(rows(a.vn))];
      b.ask = p.answers.map((a, i) => {
        // 앞에서 고른 답에 따라 같은 답의 답글이 달라지는 자리(이미 낸 답 말고 다른 앞 답일 때의 글도 적음)
        const alts = new Map(); if (asks.length > 1) parts[asks[0].k].answers.forEach((o, j) => { const l = say(get({ ...base, answer: String(j) })[k].answers[i]), key = JSON.stringify(l); if (!alts.has(key)) alts.set(key, { l, on: [] }); alts.get(key).on.push(`“${cut(o.label, 20)}”`); });
        return { id: 'a' + i, label: txt(a.label, VARS), lines: alts.size > 1 ? [...alts.values()].flatMap((x) => x.l.map((r) => [...r, `앞에서 ${x.on.join(' · ')} 골랐을 때`])) : say(a) };
      });
      // 같은 답도 조건에 따라 답글이 다르면 알림
      for (const [x, vals] of Object.entries(vary)) for (const [v] of vals) if (JSON.stringify(get({ ...base, [x]: v })[k].answers) !== JSON.stringify(p.answers)) throw Error(`${ev} ${k} 답이 ${x}에 따라 다름`);
    } else if (p.vn !== undefined) { add('장면', (v) => get(v)[k].vn, p.label); if (p.to) head = [['', `〔${NAME[p.to] ?? (p.to === 'group' ? '단톡' : person(p.to))} LINK〕`]]; }
    else if (p.variants) { head = []; const c = opt.variants[k]; if (opt.before?.[k]) beats.push({ id: `p${k}`, kind: '메일', lines: [['', `〔${p.label}〕`], ...lines(rows(opt.before[k]))] }); if (p.to) head = [['', `〔${NAME[p.to]} LINK〕`]]; p.variants.forEach((s, i) => beats.push({ id: `p${k}-v${i}`, kind: '장면', cond: c[i], lines: [...(opt.before?.[k] ? [] : [['', `〔${p.label}〕`]]), ...lines(rows(s))] })); }
    else head = [['', `〔${p.label}〕`]];
  });
  if (head.length) beats.push({ id: 'end', lines: head });
  return beats;
};
const LANE = { mom: NAME.T02, familyPhoto: NAME.T02, sixCards: NAME.T03 };
const story = (id, book, sub, order, o) => put({ id: 'CONTACT/' + id, area: 'LINK', lane: LANE[id] ?? (NAME[o.room] ?? (o.room === 'group' ? '단톡' : '공용')), sub, order, title: o.title, kind: o.room === 'group' ? '단톡' : 'LINK', when: o.when, day: o.day, who: [person(o.room)].flatMap((x) => x ?? ['T01', 'T02', 'T03', 'T20']), cond: o.cond, beats: o.beats, src: `game/src/core/${book}.ts` });
const C = (id) => 'CONTACT/' + id, S2 = '이어지는 이야기 · 두 번째 달', S3 = '이어지는 이야기 · 세 번째 달', SD = '이어지는 이야기 · 데뷔 뒤';
// ── 두 번째 달
const book = (id, o, base = {}, vary = {}, opt = {}) => { const e = B.contacts[id], b = beatsOf(C(id), () => e.parts, base, vary, opt); story(id, 'contact-book', S2, o.order, { room: e.room, title: e.title, ...o, beats: b }); return b; };
book('mom', { order: 1, when: 'DAY 31~32', day: [30, 31] });
const card = book('card', { order: 2, when: 'DAY 33~35', day: [32, 34] });
book('school', { order: 3, when: 'DAY 36~39', day: [35, 38] });
book('actor', { order: 4, when: '두 번째 달, 그 팬 글을 도하에게 보낼 때', day: [28, 55], cond: T('「얘 배우 그만뒀어?」 글이 올라옴', at('FREE/actor')) });
book('wedding', { order: 5, when: 'DAY 41~42', day: [40, 41], cond: T('「현장 답사」 장면을 봄', at('TUT/d6.visit')) });
const jobParts = B.contacts.job.parts, jobAsk = 9, exits = (ev, beat) => jobParts[jobAsk].answers.map((a, i) => T(`“${cut(a.label)}” 고름`, at(ev, 'a' + i, beat)));
const jobBeat = 'p9';
const job = book('job', { order: 6, when: 'DAY 46', day: [45, 45] }, {}, {}, { variants: { 10: exits(C('job'), jobBeat) } });
if (!job.find((b) => b.id === jobBeat)?.ask) throw Error('job 답 자리 확인');
{ const e = B.contacts.rent, parts = e.parts.map((p, k) => k === 1 ? { ...p, vn: '_ ' + B.requestMail.split('\n').filter(Boolean).join('|') + '\n' + p.vn } : p);
  const beats = beatsOf(C('rent'), () => parts, {}, {}, { before: { 8: '_ ' + B.confirmation.replaceAll('\n\n', '\n').replaceAll('\n', '|') }, variants: { 8: exits(C('job'), jobBeat) } });
  story('rent', 'contact-book', S2, 7, { room: e.room, title: e.title, when: 'DAY 47~49', day: [46, 48], beats }); }
const W8 = T('8주차 본편을 봄', at('TUT/w08'));
const pay = book('pay', { order: 8, when: 'DAY 50부터', day: [49, 55], cond: W8 });
book('team', { order: 9, when: '입금 톡이 온 날 밤부터', day: [49, 55], cond: all([W8, T('입금 톡을 받음', at(C('pay')))]) });
const payBeat = pay.filter((b) => b.ask).at(-1);
book('receipt', { order: 10, when: '그 뒤 처음 회식한 날', day: [49, 55], cond: all([T(`“${cut(payBeat.ask[2].label)}” 고름`, at(C('pay'), 'a2', payBeat.id)), T('멤버들과 회식을 함')]) });
// ── 세 번째 달
const cardAsk = card.filter((b) => b.ask), applyI = B.contacts.card.parts[4].answers.findIndex((a) => a.lines?.includes('저희 회사에 오디션'));
const applied = applyI >= 0 ? T(`“${cut(B.contacts.card.parts[4].answers[applyI].label)}” 고름`, at(C('card'), 'a' + applyI, cardAsk[1].id)) : T('명함 이야기에서 친구가 오디션을 보고 싶다고 함', at(C('card')));
const yes = (c, no) => [['1', c], ['', { ...c, not: true, t: no }]];
const DEAD = '여기로 이어지는 톡이 게임에 없어 안 나옴';
const V3 = {
  clip: yes(T('명함 이야기를 끝까지 읽음', at(C('card'))), '명함 이야기를 끝까지 읽지 않음'),
  apply: yes(applied, '친구 오디션 이야기를 듣지 않음'),
  camera: [['1', T(DEAD)], ['', undefined]], // 승재 방에 「카메라 예선」 · 「같은 날 오디션」이 든 톡이 게임에 없음
  draft: [...['a', 'b', 'c'].map((v, i) => { const s = core.free_contacts.freeScenes.find((x) => x.id === 'free-letter'); return [v, T(`“${cut(s.choices[i].text)}” 다음 답까지 함`, at('FREETALK/free-letter', 'follow', 'follow' + i))]; }), ['', N('태건 편지 이야기를 끝까지 하지 않음', at('FREETALK/free-letter'))]],
  photo: yes(T('10주차 화보 이야기를 봄', at('TUT/w10.link')), '10주차 화보 이야기를 보지 않음'),
  shoes: yes(T('9주차 신발 이야기를 봄', at('TUT/w09')), '9주차 신발 이야기를 보지 않음'),
  paid: [['1', T(DEAD)], ['', undefined]], // 준희 방에 공연비가 들어왔다는 톡이 게임에 없음
  backup: [], public: yes(T('공식 프로필 사진을 올림(DAY 64부터)'), '공식 프로필 사진을 올리지 않음'), dance: yes(T('공식 안무 영상을 올림'), '공식 안무 영상을 올리지 않음'), prev: [],
};
const rentAsk = B.contacts.rent.parts[7].answers, rentBeat = 'p7';
V3.backup = [...['chief', 'ceo', 'T02'].map((v, i) => [v, T(`“${cut(rentAsk[i].label)}” 고름`, at(C('rent'), 'a' + i, rentBeat))]), ['', N('비상 연락처를 등록하지 않음', at(C('rent'), null, rentBeat))]];
const base3 = { clip: '1', apply: '1', camera: '1', draft: 'a', photo: '1', shoes: '1', paid: '1', backup: 'chief', public: '1', dance: '1', prev: '0', answer: '0' };
const month = (id, o, extra = []) => { const get = (v) => M.monthEpisode(id, v).parts, b = beatsOf(C(id), get, base3, V3); if (extra) b.push(...(typeof extra === 'function' ? extra(b) : extra)); story(id, 'contact-month', S3, o.order, { room: M.monthRooms[id], title: M.monthEpisode(id, base3).title, ...o, beats: b }); return b; };
const pre3 = T('데뷔 전');
const follow = (id, n, wait) => (b) => {
  const a = b.find((x) => x.ask), out = [], cs = a.ask.map((o, i) => [String(i), T(`“${cut(o.label)}” 고름`, at(C(id), o.id, a.id))]);
  for (let r = 0; r < M.monthFollow(id, 0).length; r++) {
    const room = M.monthFollow(id, 0)[r][0];
    segs((v) => M.monthFollow(id, Number(v.answer))[r][1], { answer: '0' }, { answer: cs }).forEach((s, i) => out.push({ id: `after-${room}${i ? '-' + i : ''}`, kind: 'LINK', wait: i ? undefined : wait, cond: s.cond, lines: lines(s.rs) }));
  }
  return out;
};
month('clip', { order: 1, when: '9주차 수요일부터', day: [58, 62], cond: pre3 }, follow('clip', 1, '다음 날 오전'));
month('pick', { order: 2, when: '9주차 금요일부터', day: [60, 62], cond: pre3 }, follow('pick', 4, '그날 저녁 따로'));
const posted = (flags, id) => { const s = { day: 90, minute: 1439, chat: { life: { used: flags.map((x) => 'side:' + x) } }, feed: { posts: [{ kind: 'official', at: 80 * 1440, text: '프로필', photo: '', attachment: '' }] } }; M.publicFollow(s); return s.feed.posts.find((p) => p.id === 'contacts-' + id); };
const pulse = (id, p, cond) => ({ id, kind: 'PULSE', wait: '그 뒤 PULSE', cond, lines: [[p.author === 'T02' ? NAME.T02 : p.byline.name, txt(p.text)], ...p.lines.map((l) => { const i = l.indexOf('　'); return i > 0 ? [l.slice(0, i).trim(), txt(l.slice(i + 1).trim())] : ['댓글', txt(l)]; })] });
month('dot', { order: 3, when: '10주차', day: [63, 69], cond: pre3 }, [pulse('replies', posted(['dot:done'], 'dotReplies'), V3.public[0][1])]);
month('familyPhoto', { order: 4, when: '10주차 목요일부터', day: [66, 69], cond: pre3 });
month('guide', { order: 5, when: '11주차', day: [70, 76], cond: pre3 });
month('follow', { order: 6, when: '11주차 목요일부터', day: [73, 76], cond: pre3 });
const draft = month('draft', { order: 7, when: '12주차', day: [77, 83], cond: pre3 });
month('hall', { order: 8, when: '12주차 목요일부터', day: [80, 83], cond: pre3 });
const dAsk = draft.find((b) => b.ask); V3.prev = dAsk.ask.map((o, i) => [String(i), T(`임시 저장 글에서 “${cut(o.label)}” 고름`, at(C('draft'), o.id, dAsk.id))]);
const wrote = T('태건이 쓴 글 이야기를 끝까지 읽음', at(C('draft')));
month('passed', { order: 9, when: '13주차부터, 데뷔 날짜가 나온 뒤', day: [84, null], cond: all([wrote, T('데뷔 평가를 통과함', at('EVAL/debut', null, 'pass')), T('데뷔가 정해짐')]) }, [pulse('letter', posted(['passed:done'], 'debutLetter'))]);
month('extended', { order: 10, when: '13주차부터, 평가가 미뤄진 뒤', day: [84, null], cond: all([wrote, T('데뷔 평가가 미뤄짐', at('EVAL/debut', null, 'fail'))]) });
// ── 데뷔 뒤
const dr = (a, b = a) => { const o = []; for (let i = a; i <= b; i++) if (D.$rows.has(i)) o.push(D.$rows.get(i)); return o.join('\n'); };
const deb = (id, o, base, vary, extra) => { const get = (v) => D.debutEpisode(id, v).parts, b = beatsOf(C(id), get, base, vary); if (extra) b.push(...extra(b)); { const m = b.findIndex((x) => x.id === 'mail'); if (m > 0) { b.unshift(...b.splice(m, 1)); b[1].wait = '데뷔 17일 뒤부터'; b[1].cond = all([T('앨범 열 장이 왔다는 메일을 받음', at(C(id), null, 'mail')), N('무대 영상 단톡에 답이 밀려 있지 않음')]); } } story(id, 'contact-debut', SD, o.order, { room: D.debutRooms[id], title: D.debutEpisode(id, base).title, ...o, beats: b }); return b; };
const met = [['1', T('데뷔한 그날 첫 무대에 섬')], ['', T('첫 무대가 데뷔 다음 날 뒤임')]];
deb('hallway', { order: 1, when: '데뷔 첫 주, 첫 무대가 있는 날', cond: T('데뷔함') }, { showcase: '', met: '1', answer: '0' }, { showcase: [['', T('첫 무대가 음악 방송')], ['1', T('첫 무대가 쇼케이스')]], met }, () => [{ id: 'photo', kind: '알림', wait: '기념사진을 올린 뒤', cond: T('공식 계정에 첫 무대 기념사진을 올림'), lines: lines(rows(dr(203, 205))) }]);
deb('junior', { order: 2, when: '데뷔 다음 날', cond: all([T('첫 무대 이야기를 끝까지 봄', at(C('hallway'))), met[0][1]]) }, { answer: '0' }, {});
{ // 방송 · 라이브 · 글만: 본 것에 따라 이야기가 통째로 다름. 게임은 답을 번호로만 적어 방송과 라이브의 물음은 하나다
  const kinds = [['prerec', { prerec: '1' }, T('사전 녹화 무대가 방송됨')], ['replay', { replay: '1' }, T('인사 라이브 다시보기를 올림(방송된 무대는 없음)')], ['post', {}, T('인사 영상만 올림')]];
  const [air, live, post] = kinds.map(([, v]) => beatsOf(C('pinkBag'), () => D.debutEpisode('pinkBag', v).parts, v)[0]), only = (ls, i) => ls.map((l) => [...l, kinds[i][2].t]);
  const beats = [air, live, post].map(({ lines }, i) => ({ id: kinds[i][0], kind: 'PULSE', cond: kinds[i][2], lines }));
  beats.splice(2, 0, { id: air.id, kind: 'PULSE', cond: any([kinds[0][2], kinds[1][2]]), lines: [], ask: air.ask.map((a, i) => ({ ...a, lines: [...only(a.lines, 0), ...only([['', `〔${live.ask[i].label}〕`], ...live.ask[i].lines], 1)] })) });
  story('pinkBag', 'contact-debut', SD, 3, { room: 'pulseDesk', title: D.debutEpisode('pinkBag', {}).title, when: '데뷔 7~13일 뒤', cond: any(kinds.map((x) => x[2])), beats }); }
const full = T('전체 무대 영상이 PULSE에 올라옴'), local = T('데뷔 뒤 무대 연습이나 자체 촬영을 함'), noFull = N('전체 무대 영상이 아직 없음');
let second;
{ const beats = [];
  for (const [k, v, c] of [['stage', { full: '1' }, full], ['tape', {}, all([noFull, local])]]) for (const b of beatsOf(C('secondLeft'), (x) => D.debutEpisode('secondLeft', x).parts, { ...v, answer: '0' })) beats.push({ ...b, id: b.ask ? b.id : k + b.id.slice(1), cond: all([c, b.cond]) });
  const [stage, tape] = beats.filter((b) => b.ask); second = { stage, tape };
  story('secondLeft', 'contact-debut', SD, 4, { room: 'group', title: D.debutEpisode('secondLeft', { full: '1' }).title, when: '데뷔 14~20일 뒤', cond: any([full, local]), beats }); }
const six = src('core/contact-debut.ts').match(/once\('delivered','mail','([^']+)'\)/)[1], [six0, six1] = [six.slice(0, six.indexOf(' · ')), six.slice(six.indexOf(' · ') + 3)];
deb('sixCards', { order: 5, when: '데뷔 15~20일 뒤', cond: all([T('첫 활동 음반이 나옴'), T('팬사인회를 한 번이라도 함')]) }, { answer: '0' }, {}, () => [{ id: 'mail', kind: '메일', lines: [[six0, txt(six1)]] }, { id: 'reply', wait: '다음 날 아침 9시', lines: lines(rows(D.cardReply())) }]);
{ // 앞 답 × 지금 가진 영상 → 되감아 보여 줌
  const ev = C('resolution'), H = { p: second.stage, i: second.tape }, get = (v) => rows(D.debutEpisode('resolution', v).parts[0].lines), beats = [];
  const h = (k) => { const b = H[k[0]], o = b.ask[Number(k[1])]; return T(`영상 이야기에서 “${cut(o.label)}” 고름`, at(C('secondLeft'), o.id, b.id)); };
  const none = N('영상 이야기를 하지 않음', at(C('secondLeft')));
  const group = (tag, keys, v, c) => { const Ls = keys.map((k) => get({ ...v, history: k })), p = pre(Ls), s = suf(Ls, p); const mid = Ls.map((l) => l.slice(p, l.length - s));
    if (p) beats.push({ id: tag + '-0', cond: all([c, any(keys.map((k) => k ? h(k) : none))]), lines: lines(Ls[0].slice(0, p)) });
    mid.forEach((m, i) => m.length && beats.push({ id: `${tag}-${keys[i] || 'none'}`, cond: all([c, keys[i] ? h(keys[i]) : none]), lines: lines(m) }));
    if (s) beats.push({ id: tag + '-end', cond: all([c, any(keys.map((k) => k ? h(k) : none))]), lines: lines(Ls[0].slice(Ls[0].length - s)) }); };
  const wait = N('무대 영상도 연습 영상도 없음');
  group('full', ['p0', 'p1', 'p2', ''], { full: '1' }, full);
  group('local', ['p0', 'p1', 'p2'], { local: '1' }, all([noFull, local]));
  // 기다림: 앞부분은 local과 같고 끝만 다름
  { const a = get({ history: 'p0', hold: '1' }), b = get({ history: 'p0', local: '1' }), p = pre([a, b]); beats.push({ id: 'hold', cond: all([any([h('p0'), h('p1'), h('p2')]), wait]), lines: lines(a.slice(p)) }, { id: 'back', wait: '영상이 생긴 날', cond: T('영상을 기다리기로 함', at(ev, null, 'hold')), lines: lines(get({ resumed: '1', full: '1' })).map((l) => [...l, '전체 무대 영상이 올라왔을 때']).concat(lines(get({ resumed: '1' })).map((l) => [...l, '연습 영상만 있을 때'])) }); for (const q of beats) if (q.id.startsWith('local-') && q.id !== 'local-end') q.cond = all([noFull, ...(q.cond.all ?? []).filter((x) => x.t !== local.t).flatMap((x) => x.all ? x.all.filter((y) => y.t !== noFull.t && y.t !== local.t) : x.t === noFull.t ? [] : [x])]); }
  // 연습 영상으로 이야기했던 쪽
  ['i0', 'i1', 'i2'].forEach((k) => { const l = get({ history: k }), t = rows(D.debutEpisode('resolution', { history: '' }).parts[0].lines); beats.push({ id: 'inside-' + k, cond: h(k), lines: lines(l.slice(0, l.length - t.length)) }); });
  beats.push({ id: 'inside-end', cond: any([h('i0'), h('i1'), h('i2'), all([none, noFull])]), lines: [...lines(rows(D.debutEpisode('resolution', { history: '', full: '1', resumed: '1' }).parts[0].lines)).map((l) => [...l, '전체 무대 영상이 올라왔을 때']), ...lines(rows(D.debutEpisode('resolution', { history: '' }).parts[0].lines)).map((l) => [...l, '연습 영상만 있을 때'])] });
  const e = D.debutEpisode('resolution', { full: '1' }), rest = beatsOf(ev, () => e.parts.slice(1), {}).map((b) => ({ ...b, id: 'p2' }));
  story('resolution', 'contact-debut', SD, 6, { room: 'T01', title: e.title, when: '데뷔 21~27일 뒤', cond: any([full, local, T('무대 영상을 보고 답함', at(C('secondLeft'), null, H.p.id))]), beats: [...beats, ...rest] }); }

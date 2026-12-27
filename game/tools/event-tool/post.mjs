// PULSE · 업무 갈래: 멤버 개인 글 · 팬 글 · 팬덤 후속 · 약속 · 업무
import { vn } from './val.mjs';
import { core, data, rules } from './load.mjs';
import { NAME, IDS, SHORT, SKILL, APT, GROW, T, N, at, all, any, bag, clip, effects, jo, num } from './names.mjs';
import feed from './post-feed.mjs';
import work from './post-work.mjs';

const F = Object.fromEntries(Object.entries(rules.feed).map(([k, v]) => [k, v?.value ?? v]));
const { have, put } = bag();
const after = (id, t, verb = '올라온 뒤') => (T(`「${t}」 ${verb}`, at(id)));
/** 「이름　글」 → [이름, 글] */
const line = (s, who = '팬') => { const i = s.indexOf('　'); return i > 0 && i < 16 ? [SHORT[s.slice(0, i)] ?? s.slice(0, i), s.slice(i + 1)] : [who, s]; };
const photo = (m) => (m ? [['', /^(사진|영상|투표|앞머리)/.test(m) ? m : `첨부 · ${m}`]] : []);
const fan = (id) => core.pulseStories.fanRecord(id)?.nick ?? id;
const dayTxt = (a, b) => (b == null ? `DAY ${a + 1}부터` : a === b ? `DAY ${a + 1}` : `DAY ${a + 1}~${b + 1}`);

// ── 멤버 개인 글: 데뷔 전부터 하루 한 편(personal-pulse) ──────────────
const P = core.personal_pulse, S = P.stories, ppId = (id) => (id.startsWith('PP80-') || id.startsWith('P2-') ? 'SERIES/' + id : 'PP/' + id);
const followTitle = Object.fromEntries(data('conditional-276').posts.map((p) => [p.id, p.title]));
const ppTitle = (id) => clip(followTitle[id] || S[id]?.text || P.$exchanges[id]?.[0]?.text || id);
const start = F.personal.start;
const EXTRA = { portrait: '아까 찍은 거 한 장 먼저 올려요', notice: '오늘 준희의 라이브는 밤 10시 30분에 시작합니다.' };
const posted = (id, verb) => after(ppId(id), EXTRA[id] ?? ppTitle(id), verb);
const ansOf = (id, i) => (T(`「${ppTitle(id)}」 답: “${clip(P.choices[id][i][0], 30)}”`, at(ppId(id), i)));
const trained = T('전날이나 오늘 실력 업무를 함');
const debuted = T('데뷔함');
const showed = any(T('전날이나 오늘 단독 공연이나 팬미팅을 함', at('SHOW/plan')), T('데뷔 날'));
const special = {
  recordShop: [posted('J27'), N(`「${ppTitle('J32')}」 아직 안 올라옴`, at('PP/J32'))],
  J25: [T('주말')], T22: [T('주말')], J15: [T('평일')],
  D35: [T('그 글이 올라온 지 27일 지남')], T40: [T('금요일')],
  J35: [showed], J39: [showed], D25: [showed], T32: [showed], T26: [showed], S20: [showed],
  S49: [T('첫 인사를 단체 영상으로 준비해 올림', at('STORY/first-post', 'team', '자료')), N(`「${ppTitle('S50')}」 아직 안 올라옴`, at('PP/S50'))],
  D14: [ansOf('D35', 0), T(`「${ppTitle('D23')}」 올라온 지 28일 지남`)],
  D40: [T(`「${ppTitle('D32')}」 답함`, at('PP/D32'))],
  J61: [any(posted('J60'), ansOf('J52', 0))], J62: [any(posted('J59'), all(posted('J60'), posted('notice')))],
  J38: [T('전날이나 오늘 「곡 리허설」을 함', at('TASK/song_rehearsal'))], D28: [T('전날이나 오늘 「촬영 현장」을 함', at('TASK/field_shoot'))],
  T30: [trained], J36: [trained], J37: [trained], D27: [trained], S31: [trained],
};
const TOMORROW = { egg: 'T13', shirt: 'S29', T13: 'T33', T19: 'S25' };
const chainBy = {};
for (const [a, b] of Object.entries(P.$immediate)) chainBy[b] = [a, `${F.personal.followGap}분쯤 뒤`];
for (const [a, b] of Object.entries(TOMORROW)) chainBy[b] = [a, '다음 날 08:00'];
chainBy.J51 = ['J15', '댓글이 달린 바로 뒤'];
const introUp = [['posted', '지금 게시”로'], ['evening', '저녁 예약”으로']].map(([a, l]) => (T(`첫 인사 글을 “${l} 올림`, at('STORY/first-post', a, '올리기'))));
const firstUp = { any: [...introUp, T('데뷔함')] };
const CAT = { 일상: '일상 글', 사진: '사진 글', 후속: '이어지는 글', 장기: '오래 이어지는 글', 업무: '일과 이어지는 글', 연락: '올릴지 물어봄', 검수: '올리기 전 확인' };
function ppLines(id) {
  const m = NAME[S[id].member], out = [[m, S[id].text], ...photo(P.$media[id])];
  for (const l of P.$prompts[id] ?? []) out.push(line(l));
  if (id === 'J13') out.push(['먀', P.$exchanges.F01[0].text]);
  const talk = P.$memberTalk[id];
  if (talk) for (const l of P.$exchanges[talk].slice(id === 'X01' ? 1 : 0)) out.push([SHORT[l.name] ?? l.name, l.text]);
  if (id === 'T23') out.push(line('잉　양말 저거 뒤집어 신은 거예요?'));
  return out;
}
const PERSONAL = 'game/data/personal-pulse.json';
const postDay = new Map(P.postMonths.flatMap((r, i) => r.split(' ').map((k, j) => [k, 28 * i + 9 * j])));
for (const id of Object.keys(S)) {
  if (id.startsWith('PP80-') || id.startsWith('P2-')) continue;
  const s = S[id], ask = P.choices[id], check = P.checks[id], parent = P.$parents[id], chain = chainBy[id];
  const wait = P.waiting.has(id);
  const cond = all(wait && T('맞는 사진을 정할 때까지 올리지 않음'), !chain && firstUp, chain ? posted(chain[0]) : parent && posted(parent, '올라온 다음 날부터'), P.$stage.has(id) && debuted, special[id]);
  const AT = { J41: '답한 다음 날 05:21', J59: '앞 글이 올라온 날 21:55', J60: '앞 글이 올라온 날 22:00' };
  const when = wait ? '사진을 기다리는 중' : AT[id] ? AT[id] : chain ? chain[1] : id === 'D13' ? dayTxt(start, start) : id === 'J13' ? dayTxt(start + 1, start + 1) + ' 무렵' : ask || check ? `${dayTxt(start)} · ${F.personal.contactEvery}일마다 하나` : `${dayTxt(start)} · 하루 하나`;
  const beat = { id: 'main', lines: ask ? [[NAME[s.member], s.text]] : check ? [[NAME[s.member], s.text]] : ppLines(id) };
  if (id === 'S41') beat.lines.push(['', '사진 3장 · 정면을 본 사진, 웃으며 돌아본 사진, 두 번째 사진을 정사각형으로 자른 것']);
  if (id === 'D14') beat.lines.push([...line('유자　도하야 혹시 저번달에 여기서 추천받은 거 이제 본거야???? 나 그때 같이 보려고 대여했다가 기간 끝났는데'), '한 번 더 묻는 연락에 첫 답을 했을 때'], ['남도하', '다시 빌리시진 말고요. 저 아직 하루 남아서 한번 더 볼 수 있어요', '한 번 더 묻는 연락에 첫 답을 했을 때']);
  if (ask) beat.ask = ask.map(([a, b], i) => ({ id: String(i), label: a, lines: [[NAME[s.member], b],
    ...(i === 0 && id === 'T39' ? [['진태건', '사진 · 태건 옆으로 웃다 고개를 숙인 내가 조금 나왔다.']] : []), ...(i === 0 && id === 'D33' ? [['남도하', '사진 · 눈을 살짝 감은 도하']] : []),
    ...(id === 'J51' ? [['안준희', i ? '저 내일 늦게 가도 된대요. 혹시 저 때문에 알람 맞추셨으면 지금 꺼 주세요' : '저 다섯 시 반에 일어날게요!!', 'PULSE 글에 댓글로']] : [])] }));
  if (check) {
    beat.lines.push(['확인할 것', check[0]], ['대조 자료', check[1]]);
    beat.ask = [...(check[2] ? [{ id: '1', label: '수정안 게시', lines: [[NAME[s.member], check[3] ?? s.text], ...photo(check[2])] }] : []), { id: '0', label: '게시하지 않기', lines: [['', '글이 올라가지 않는다.']] }];
  }
  if (id === 'J41') { beat.lines[0][2] = '팬이 깨워 주지 않은 날'; beat.lines.push(['안준희', '일어났다고 쓰긴 했는데 발만 내놨어요', '팬이 깨워 주지 않은 날'], ['안준희', '저 다시 누울 뻔해서 일단 불부터 켰어요', '팬이 깨워 주지 않은 날'], ['안준희', '저도 일어났어요! 지금 씻으러 가세요? 저 십 분만 더 있다가 가려고요', '팬이 먼저 「일어났다 준희야」를 단 날']); }
  put({ id: ppId(id), area: 'PULSE', lane: NAME[s.member], sub: CAT[s.category], title: ppTitle(id), kind: ask ? 'LINK' : check ? '메일' : 'PULSE', when, day: wait ? undefined : [id === 'J13' ? start + 1 : start, id === 'D13' ? start : null], who: [s.member],
    cond: id === 'J41' ? all(ansOf('J51', 0)) : id === 'J59' ? all(posted('J58'), N('그날 21시 뒤에 끝난 「곡 리허설」이 없음')) : id === 'J60' ? all(posted('J58'), T('그날 21시 뒤에 「곡 리허설」이 끝남')) : cond, beats: [beat], src: PERSONAL });
}
put({ id: 'PP/portrait', area: 'PULSE', lane: '표승재', sub: '이어지는 글', title: '아까 찍은 거 한 장 먼저 올려요', kind: 'PULSE', when: '답한 바로 뒤', who: ['T01'], cond: ansOf('S41', 0), beats: [{ id: 'main', lines: [['표승재', '아까 찍은 거 한 장 먼저 올려요'], ...photo('카메라를 정면으로 본 승재의 단독 사진')] }], src: 'game/src/core/personal-pulse.ts' });
put({ id: 'PP/notice', area: 'PULSE', lane: '팀 공식', sub: '이어지는 공지', title: '준희 라이브 시작 시각 공지', kind: 'PULSE', when: '글이 올라온 12분 뒤', who: [], cond: posted('J60'), beats: [{ id: 'main', lines: [['{그룹} 공식', EXTRA.notice]] }], src: 'game/src/core/personal-pulse.ts' });
// 팬 대화 F01~F20: 멤버 글을 인용한 팬 글
for (const [srcId, f] of Object.entries(P.$fanTalk).sort((a, b) => a[1].localeCompare(b[1]))) {
  const ls = P.$exchanges[f].slice(f === 'F01' ? 1 : 0), late = P.$delayed.has(f);
  put({ id: 'PP/' + f, area: 'PULSE', lane: '팬 이야기', sub: '멤버 글을 인용한 팬', title: clip(ls[0].text), kind: 'PULSE', when: late ? '데뷔 뒤 · 글이 올라온 이틀 뒤 15:00' : f === 'F11' ? '글이 올라온 다음 날' : `댓글이 달린 ${F.personal.quoteGap}분 뒤`, who: [S[srcId].member],
    cond: all(posted(srcId), P.waiting.has(srcId) && T('원래 글이 사진을 기다리는 중이라 지금은 안 나옴'), late && debuted, f === 'F07' && posted('notice'), f === 'F15' && T(`「${ppTitle('F07')}」 올라온 뒤`, at('PP/F07'))),
    beats: [{ id: 'main', lines: ls.map((l, i) => [l.name + (l.label ?? ''), f === 'F18' && i === 2 ? '맞아요 그거!!' : l.text]) }], src: PERSONAL });
}

// ── 데뷔 뒤 멤버 글 PP80 · P2 ─────────────────────────────────
const set = (...a) => new Set(a);
const SIGN = set('S18', 'T19', 'D12', 'J11'), STG = set('S09', 'S11', 'S12', 'T09', 'T10', 'T11', 'D09', 'D11', 'J09', 'J12'), ALB = set('S10', 'T12', 'D10'), TR = set('S01', 'S03', 'T05', 'T06', 'T07', 'D05', 'D08', 'J05', 'J08'), RE = set('T08', 'D07', 'J07');
const upLines = (p) => [[NAME[p.member], p.text], ...photo(p.attachment), ...(p.comments ?? []).map((c) => line(c))];
function upBeats(p) {
  if (!p.review?.length) return [{ id: 'main', lines: upLines(p) }];
  return [{ id: 'main', kind: '메일', lines: [[NAME[p.member], p.text], ['확인할 것', p.review[0]], ['대조 자료', p.review[1]]], ask: [{ id: '1', label: '수정안 게시', lines: upLines(p) }, { id: '0', label: '게시하지 않기', lines: [['', '글이 올라가지 않는다.']] }] }];
}
const upParent = (p) => p.parent && T(`「${ppTitle(p.parent)}」 올라오고 댓글까지 달린 다음 날부터`, at('SERIES/' + p.parent));
for (const p of data('series-80')) {
  const k = p.id.slice(-3), n = +k.slice(1), d = postDay.get(k) ?? 0;
  const gap = (n >= 13 && n <= 16) || k === 'T01';
  put({ id: 'SERIES/' + p.id, area: 'PULSE', lane: NAME[p.member], sub: `데뷔 뒤 ${p.review.length ? '확인하고 올리는 글' : '글'}`, title: clip(p.text), kind: p.review.length ? '메일' : 'PULSE', when: p.parent ? '앞 글이 올라온 다음 날부터' : `데뷔 ${d}일 뒤부터`, who: [p.member],
    cond: all(debuted, upParent(p), gap && T('지금 공백기'), SIGN.has(k) && T('이번 활동에서 팬사인회를 엶', at('TASK/act_fansign')), STG.has(k) && any(T('이번 활동에서 음악방송에 나감', at('TASK/act_live')), T('이틀 안에 단독 공연이나 팬미팅을 함', at('SHOW/plan'))), ALB.has(k) && T('팀 앨범이 한 장 이상 나옴'), TR.has(k) && T('이틀 안에 연습을 함'), RE.has(k) && T('이틀 안에 연습이나 「곡 리허설」을 함')),
    beats: upBeats(p), src: 'game/data/series-80.json' });
}
const SPENT = { L13: 'L13', L08: 'L08', F03: 'F03' };
const epis = Object.fromEntries(data('conditional-276').episodes.map((e) => [e.id, e])), ep1 = {};
for (const f of ['series-154']) { try { const d = data(f); for (const e of d.episodes ?? d.scripts ?? (Array.isArray(d) ? d : [])) ep1[e.id] ??= e; } catch { /* 없는 파일 */ } }
const story = (id) => (T(`「${(ep1[id] ?? epis[id])?.title ?? '데뷔 뒤 이야기'}」 끝까지 봄`, at('SERIES/' + id)));
const C = { practice: T('사흘 안에 연습했거나 지금 앨범 활동 중'), gap: T('지금 공백기'), live: T('지금 앨범 활동 중'), sign: T('팬사인회를 연 적 있음', at('TASK/act_fansign')), aired: T('이번 활동에서 음악방송에 나감', at('TASK/act_live')), concert: T('단독 공연을 한 적 있음', at('SHOW/plan')), trained: T('사흘 안에 연습함'), concertLive: any(T('단독 공연이나 팬미팅을 엶', at('SHOW/plan')), T('지금 앨범 활동 중')), album: T('팀 앨범이 한 장 이상 나옴'), signLive: T('이번 활동에서 팬사인회를 엶', at('TASK/act_fansign')), rec: T('한 번 이상 앨범 활동을 마침'), up: T('여론이 오른 채 끝낸 활동이 있음'), show: T('음악방송에 나간 적 있음', at('TASK/act_live')) };
const ROW = [C.practice, C.gap, C.live, C.gap, C.sign, C.aired, C.concert, C.aired, C.sign, C.trained, C.live, C.concertLive, C.album, 'F03', C.signLive, C.gap, C.rec, C.album, C.up, C.rec];
const ONE = { 19: ['L13', C.show], 17: [C.show], 20: [C.sign], 38: ['L08'], 56: ['F03', C.show], 74: [C.up] };
for (const p of data('conditional-276').posts) {
  const n = +p.id.slice(3), w = (ONE[n] ?? [ROW[Math.floor((n - 1) / 4)]]).map((c) => (typeof c === 'string' ? story(c) : c));
  put({ id: 'SERIES/' + p.id, area: 'PULSE', lane: NAME[p.member], sub: p.review.length ? '데뷔 뒤 확인하고 올리는 글' : '데뷔 뒤 이어지는 글', title: clip(p.title || p.text), kind: p.review.length ? '메일' : 'PULSE', when: `데뷔 ${p.after}일 뒤부터 · 6일에 하나`, who: [p.member],
    cond: all(debuted, upParent(p), w), beats: upBeats(p), src: 'game/data/conditional-276.json' });
}

// ── 첫 두 달 팬 글(정해진 글만 나오는 때) ─────────────────────
const early = core.early_pulse.earlyThreads, free = core.free_contacts.freePosts, pub = core.contact_posts.publicStories, ONB = '첫 두 달 팬 글';
const freeTitle = (k) => clip([...free, ...pub].find((p) => p.key === k).text);
const introPost = { any: introUp };
const SRC = { lineup: T('명단 기사가 나온 뒤', at('PULSE/news-lineup')), held: T('첫 인사 글을 “일단 보관”으로 둠', at('STORY/first-post', 'keep', '올리기')), profile: all(introPost, T('첫 인사를 「프로필 4장」으로 올림', at('STORY/first-post', 'profile', '자료'))), film: all(introPost, T('첫 인사를 「단체 연습 영상」으로 올림', at('STORY/first-post', 'team', '자료'))), intro: introPost, nova: T('NHF 데뷔 기사가 나온 뒤', at('PULSE/news-rival_debut')) };
const EMAP = { nova: 'RIVAL/nova' };
SRC.lineup.from = at('NEWS/lineup'); SRC.nova.from = at('RIVAL/nova');
for (const p of free) put({ id: 'FREE/' + p.key, area: 'PULSE', lane: ONB, sub: '첫 달 팬 글', title: clip(p.text), kind: 'PULSE', when: dayTxt(p.day, p.end) + ' 밤', day: [p.day, p.end], who: [], cond: p.key === 'again' ? undefined : undefined, beats: [{ id: 'main', lines: [[fan(p.author), p.text], ...p.lines.map((l) => line(l))] }], src: 'game/src/core/free-contacts.ts' });
for (const p of pub) put({ id: 'FREE/' + p.key, area: 'PULSE', lane: ONB, sub: '첫 인사 뒤 팬 글', title: clip(p.text), kind: 'PULSE', when: dayTxt(p.day, p.end) + ' 밤', day: [p.day, p.end], who: ['T03'], cond: introPost, beats: [{ id: 'main', lines: [[fan(p.author), p.text], ...p.lines.map((l) => line(l))] }], src: 'game/src/core/contact-posts.ts' });
const EARLYSUB = { lineup: '명단 기사를 본 팬', held: '첫 인사를 기다리는 팬', profile: '첫 인사 뒤 팬 글', film: '첫 인사 뒤 팬 글', intro: '첫 인사 뒤 팬 글', nova: '첫 인사 뒤 팬 글' };
for (const t of early) put({ id: 'EARLY/' + t.key, area: 'PULSE', lane: ONB, sub: EARLYSUB[t.source] ?? '앞 팬 글에 이어진 글', title: clip(t.text), kind: 'PULSE', when: dayTxt(t.day, t.day + 2) + (t.day ? ' 밤' : ' · 명단 기사와 함께'), day: [t.day, t.day + 2], who: [],
  cond: SRC[t.source] ?? T(`「${freeTitle(t.source)}」 올라온 뒤`, at('FREE/' + t.source)), beats: [{ id: 'main', lines: t.tag ? [['익명 · ' + t.tag, t.text], ['익명', t.body], ...t.lines.map((l) => line(l, '익명'))] : [[fan(t.author), t.text], ...t.lines.map((l) => line(l))] }], src: 'game/src/core/early-pulse.ts' });

// ── 팬 이야기: 이어지는 팬 대화(pulse-stories) ───────────────
const TH = data('pulse-stories').threads, roster = data('pulse-stories').fans, said = ([i, t]) => [roster[i - 1]?.nick ?? '팬', t], PS = 'game/data/pulse-stories.json';
const mirror = T('공식 글을 「단체 비하인드 · 거울에 비친 승재」로 올림', at('PULSE/clip', 'clip:mirror'));
put({ id: 'PULSE/clip', area: 'PULSE', lane: '팀 공식', sub: '골라 올리는 공식 글', title: '단체 비하인드 영상 고르기', kind: 'PULSE', when: `${dayTxt(7)} · 「합동 연습」을 한 날`, day: [7, null], who: IDS, cond: all(T('오늘 「합동 연습」을 함', at('TASK/train_joint')), N('비하인드 영상을 아직 안 올림')),
  beats: [{ id: 'main', lines: [['', '공식 글에 붙일 영상을 고른다.']], ask: core.pulseStories.clips.map((c) => ({ id: c.key, label: c.label })) }], src: 'game/src/core/pulseStories.ts' });
put({ id: 'PULSE/A', area: 'PULSE', lane: '팬 이야기', sub: '이어지는 팬 대화', title: clip(TH.A[0][1]), kind: 'PULSE', when: '비하인드 영상을 올린 뒤', who: ['T01', 'T20'], cond: T('비하인드 영상을 올림', at('PULSE/clip')), beats: [
  { id: 'comments', cond: { any: [mirror, T('공식 글을 「단체 비하인드 · 거울 장면 제외」로 올림', at('PULSE/clip', 'clip:short'))] }, lines: TH.A.slice(0, 3).map((r, i) => (i === 2 ? [...said(r), '거울 장면이 있는 영상일 때만'] : said(r))) },
  { id: 'zip', wait: '1시간 뒤', cond: mirror, lines: TH.A.slice(3, 7).map(said) }, { id: 'quote', wait: '30분 뒤', cond: mirror, lines: TH.A.slice(7).map(said) }], src: PS });
put({ id: 'PULSE/L14', area: 'PULSE', lane: '팬 이야기', sub: '이어지는 팬 대화', title: clip(TH.L14[0][1]), kind: 'PULSE', when: '앞 인용 글 하루 뒤', who: ['T01'], cond: T(`「${clip(TH.A[7][1])}」 올라온 뒤`, at('PULSE/A', null, 'quote')), beats: [{ id: 'main', lines: TH.L14.map(said) }], src: PS });
put({ id: 'PULSE/L12', area: 'PULSE', lane: '팬 이야기', sub: '이어지는 팬 대화', title: clip(TH.L12[0][1]), kind: 'PULSE', when: '앞 팬 글 1시간 30분 뒤', who: ['T20'], cond: all(posted('F12'), T('공식 계정에 「단체 연습 영상」을 올린 적 있음', at('STORY/first-post', 'team', '자료'))), beats: [{ id: 'main', lines: TH.L12.map(said) }], src: PS });
put({ id: 'PULSE/E', area: 'PULSE', lane: '팬 이야기', sub: '이어지는 팬 대화', title: clip(TH.E[0][1]), kind: 'PULSE', when: '앞 팬 글 1시간 30분 뒤', who: ['T20'], cond: T(`「${clip(TH.L12[0][1])}」 올라온 뒤`, at('PULSE/L12')), beats: [{ id: 'friend', lines: TH.E.slice(0, 5).map(said) }, { id: 'foot', wait: '1시간 30분 뒤', lines: TH.E.slice(5).map(said) }], src: PS });
put({ id: 'PULSE/B', area: 'PULSE', lane: '팬 이야기', sub: '이어지는 팬 대화', title: clip(TH.B[0][1]), kind: 'PULSE', when: '두 글이 다 올라온 1시간 뒤', who: ['T03'], cond: all(T('공식 계정에 「콘셉트 티저 사진」을 올림'), posted('D40')), beats: [{ id: 'main', lines: TH.B.map(said) }], src: PS });

// ── 팬덤 후속: 팬이 갈림 → 대응 → 다음 날 연락 → 답 → 약속 → 회복 ─────────
const FR = data('fandom-response'), FU = data('fandom-followup'), RP = data('fandom-reply'), PM = data('fandom-promise'), RE2 = data('fandom-repair'), AT = data('fandom-attitude'), MEM = data('fandom-memory'), PF = data('project-fandom');
const JOB = { advert: '광고', acting: '연기', editing: '편집', lyrics: '작사', music: '음원' }, ACT = ['notice', 'team', 'protect', 'wait'];
const RZ = rules.notebook.personalSettlement.value.casting.response, PZ = RZ.promise;
const mfx = (m, o) => Object.entries(o).filter(([, n]) => n).map(([k, n]) => vn(`${NAME[m]} ${{ rapport: '신뢰도', chemi: '호감도', guard: '경계심', mental: '멘탈', r: '신뢰도', c: '호감도', g: '경계심' }[k]} ${num(n)}`, m, { r: 'rapport', c: 'chemi', g: 'guard' }[k] ?? k, n));
const actFx = { notice: [vn(`그룹 여론 ${num(RZ.notice.opinion)}`, '', 'opinion', RZ.notice.opinion)], team: [vn(`그룹 여론 ${num(RZ.team.opinion)}`, '', 'opinion', RZ.team.opinion), vn(`그룹 팬덤 ${num(RZ.team.fandom)}`, '', 'fandom', RZ.team.fandom), vn(`당사자와 다른 세 멤버 콤비 ${num(RZ.team.combi)}`, 'two', 'combi', RZ.team.combi)], protect: [vn(`당사자 신뢰도 ${num(RZ.protect.rapport)}`, 'each', 'rapport', RZ.protect.rapport), vn(`당사자 멘탈 ${num(RZ.protect.mental)}`, 'each', 'mental', RZ.protect.mental)], wait: [vn(`당사자 신뢰도 ${num(RZ.wait.rapport)}`, 'each', 'rapport', RZ.wait.rapport)] };
const FO = '팬덤 후속';
const talkLines = (ls, m) => ls.map((l) => [l.who === 'member' ? NAME[m] : l.who === 'manager' ? '나' : l.who || '', l.text]);
const replyTitle = (m, k) => `${NAME[m]} 뒷이야기 · ${ACT.includes(k) ? { notice: '회사 입장을 낸 뒤', team: '단체 사진을 올린 뒤', protect: '따로 이야기한 뒤' }[k] : `${JOB[k]} 일을 지켜본 뒤`}`;
const PWHO = {};
for (const m of IDS) for (const [k, answers] of Object.entries(RP.answers[m])) {
  const isJob = !ACT.includes(k), delay = RZ.followupDays[m], lines = isJob ? FU[m].wait[k] : FU[m][k];
  const cond = isJob ? T(`${JOB[k]} 일에서 “${clip(FR.actions.wait.label, 22)}” 고름 · 당사자가 ${NAME[m]}`, at(`JOB/${k}/reply`, 'wait', m)) : any(Object.keys(JOB).map((j) => (T(`${JOB[j]} 일에서 “${clip(FR.actions[k].label, 22)}” 고름 · 당사자가 ${NAME[m]}`, at(`JOB/${j}/reply`, k, m)))));
  const opt = (a, i) => ({ id: String(i), label: a.text, fx: [...mfx(m, RZ.reply[a.effect]), vn(`나 ${{ trust: '조율', early: '중재' }[a.effect] ?? '마음'} 경험 +1`, '', { trust: 'coord', early: 'mediate' }[a.effect] ?? 'mind', 1, undefined, { once: true })], lines: a.reply.map((l) => [NAME[m], l]) });
  const beats = [{ id: 'main', wait: delay > 1 ? `${delay}일 뒤 아침` : '다음 날 아침', lines: lines.map((l) => [NAME[m], l]), ask: answers.map(opt) }];
  if (m === 'T01' && isJob) beats.unshift({ id: 'early', wait: '그날 안에 먼저 말 걸 때', lines: [['', '내일을 기다리지 않고 그날 먼저 연락할 수 있다.']], ask: [{ ...opt(RP.early[k], 'early'), id: 'early' }] });
  const id = `REPLY/${m}/${k}`;
  answers.forEach((a, i) => a.appointment && (PWHO[a.appointment] ??= []).push([id, 'main', String(i), a.text]));
  if (m === 'T01' && isJob && RP.early[k].appointment) (PWHO[RP.early[k].appointment] ??= []).push([id, 'early', 'early', RP.early[k].text]);
  put({ id, area: 'PULSE', lane: FO, sub: `${NAME[m]} 뒷이야기`, title: replyTitle(m, k), kind: 'LINK', when: delay > 1 ? `대응 ${delay}일 뒤 아침` : '대응 다음 날 아침', who: [m], cond, beats, src: 'game/data/fandom-reply.json' });
}
const PL = '팬덤 약속';
for (const [c, p] of Object.entries(PM)) {
  const m = p.member, nm = NAME[m], src = (PWHO[c] ?? []).map(([e, b, a, t]) => (T(`「${have.get(e).title}」 답: “${clip(t, 26)}”`, at(e, a, b))));
  if (!src.length) throw Error('약속을 만드는 답이 없음 ' + c);
  const opts = (move) => [{ id: 'keep', label: p.do, fx: mfx(m, PZ.keep), lines: talkLines(p.kept, m) }, ...(move ? [{ id: 'move', label: '양해를 구하고 내일로 미룬다', lines: talkLines(p.later, m) }] : []), { id: 'cancel', label: '미안하다고 말하고 취소한다', fx: mfx(m, PZ.cancel), lines: talkLines(p.cancel, m) }];
  put({ id: 'PROMISE/' + c, area: 'PULSE', lane: PL, sub: '약속한 날', title: p.title, kind: '장면', when: p.when === 'tomorrow' ? '답한 다음 날' : '답한 그날', who: [m], cond: any(src),
    beats: [{ id: 'main', lines: talkLines(p.ask, m), ask: opts(true) }, { id: 'again', wait: '하루 뒤', cond: T('“양해를 구하고 내일로 미룬다” 고름', at('PROMISE/' + c, 'move', 'main')), lines: talkLines(p.again, m), ask: opts(false) }], src: 'game/data/fandom-promise.json' });
  const r = RE2[c], can = { any: ['main', 'again'].map((b) => (T(`「${p.title}」 약속을 취소함${b === 'again' ? '(한 번 미룬 뒤)' : ''}`, at('PROMISE/' + c, 'cancel', b)))) };
  put({ id: 'REPAIR/' + c, area: 'PULSE', lane: PL, sub: '취소한 뒤 다시 말 걸기', title: `${p.title} · 못다 한 얘기`, kind: '장면', when: `취소 ${PZ.repair.days}일 뒤`, who: [m], cond: can,
    beats: [{ id: 'open', lines: talkLines(r.opening, m), ask: [{ id: 'apologize', label: r.sorry, fx: [vn(`${nm} 경계심 −${PZ.repair.guard}까지 되돌림`, m, 'guard', -PZ.repair.guard, undefined, { cap: true })], lines: talkLines(r.reply, m) }, { id: 'skip', label: r.skip }] },
      { id: 'asked', cond: T(`“${clip(r.sorry, 26)}” 고름`, at('REPAIR/' + c, 'apologize', 'open')), lines: [['', '이어서 고른다.']], ask: [{ id: 'act', label: r.action, fx: [vn(`${nm} 신뢰도 +${PZ.repair.rapport}까지 되돌림`, m, 'rapport', PZ.repair.rapport, undefined, { cap: true })], lines: talkLines(r.done, m) }, { id: 'stop', label: r.stop }] }], src: 'game/data/fandom-repair.json' });
}
const MODE = { steady: '최근 두 약속을 다 지킴', rebuilding: '마지막 약속을 지켰거나 취소 뒤 끝까지 챙김', cautious: '마지막 약속을 취소하고 챙기지 못함' };
for (const [c, a] of Object.entries(AT)) {
  const p = PM[c], m = p.member, mine = Object.keys(PM).filter((k) => PM[k].member === m);
  const ends = mine.map((k) => (T(`「${PM[k].title}」 약속을 마침`, at('PROMISE/' + k))));
  const kept = (x, w) => ['main', 'again'].map((b) => (T(`${w}「${PM[x].title}」 지킴${b === 'again' ? '(한 번 미룬 뒤)' : ''}`, at('PROMISE/' + x, 'keep', b))));
  const broke = (x) => ['main', 'again'].map((b) => (T(`마지막으로 「${PM[x].title}」 취소함${b === 'again' ? '(한 번 미룬 뒤)' : ''}`, at('PROMISE/' + x, 'cancel', b))));
  const topics = [...new Set(PWHO[c].map(([e]) => e))].map((e) => (T(`「${have.get(e).title}」 연락이 올 차례`, at(e))));
  const HC = { steady: all(T(MODE.steady), any(mine.flatMap((x) => kept(x, '')))), rebuilding: any(all(T('바로 앞 약속은 취소했지만 마지막 약속은 지킴'), any(mine.flatMap((x) => kept(x, '마지막으로 ')))), mine.map((x) => (T(`「${PM[x].title} · 못다 한 얘기」에서 끝까지 챙김`, at('REPAIR/' + x, 'act', 'asked'))))),
    cautious: all(any(mine.flatMap(broke)), N('취소한 뒤 끝까지 챙기지 못함')) };
  put({ id: 'HISTORY/' + c, area: 'PULSE', lane: PL, sub: '약속이 쌓인 뒤 달라진 말', title: `${p.title} · 달라진 첫마디`, kind: 'LINK', when: `약속 ${PZ.historySize}번을 마친 뒤`, who: [m],
    cond: all(T(`${jo(NAME[m], '과/와')} 한 약속을 ${PZ.historySize}번 이상 마침`), any(ends), any(topics)),
    beats: Object.keys(MODE).map((k) => ({ id: k, cond: HC[k], lines: [...a[k].link.map((l) => [NAME[m], l, 'LINK']), ...talkLines(a[k].ask, m).map((l) => [...l, '약속한 날'])] })), src: 'game/data/fandom-attitude.json' });
}

// 같은 멤버 일로 팬들이 또 갈리면 지난 일을 먼저 꺼낸다: 첫마디(memory.opening) → 지문(beat) → 지금 말(now) → 같은 네 가지 대응
const RS = '또 갈렸을 때 첫마디', topicsOf = (m) => Object.keys(RP.answers[m]);
for (const m of IDS) {
  const nm = NAME[m], B = MEM[m], src = 'game/data/fandom-memory.json', again = any(Object.keys(JOB).map((j) => (T(`${JOB[j]} 일로 팬들이 갈라짐 · 당사자가 ${nm}`, at(`JOB/${j}/fan`, null, 'split')))));
  const cond = all(again, T(`${nm} 일로 갈라진 적이 전에도 있음`)), when = '팬들이 또 갈라진 다음 날';
  const promised = (id, i, beat) => Object.values(PWHO).flat().some(([e, b, a]) => e === id && b === beat && a === String(i));
  const said = (id, i, beat, t) => all(T(`지난번 「${have.get(id).title}」 답: “${clip(t, 26)}”`, at(id, i, beat)), promised(id, i, beat) && N('그 답으로 잡은 약속을 아직 안 치름'));
  const mute = (act) => (act === 'wait' ? any(Object.keys(JOB).map((j) => all(T(`지난 ${JOB[j]} 일에서 “${clip(FR.actions.wait.label, 22)}” 고름`, at(`JOB/${j}/reply`, 'wait', m)), N('그 뒤 온 연락에 답하지 않음', at(`REPLY/${m}/${j}`)))))
    : all(any(Object.keys(JOB).map((j) => (T(`지난 ${JOB[j]} 일에서 “${clip(FR.actions[act].label, 22)}” 고름`, at(`JOB/${j}/reply`, act, m))))), N('그 뒤 온 연락에 답하지 않음', at(`REPLY/${m}/${act}`))));
  put({ id: `RECALL/${m}/reply`, area: 'PULSE', lane: FO, sub: RS, title: `${nm} · 지난번 답을 떠올림`, kind: '장면', when, who: [m], cond, src, beats: [
    ...topicsOf(m).flatMap((k) => RP.answers[m][k].map((a, i) => ({ id: `${k}-${i}`, cond: said(`REPLY/${m}/${k}`, i, 'main', a.text), lines: [[nm, B[k][i]]] }))),
    ...(m === 'T01' ? Object.keys(JOB).map((j) => ({ id: `early-${j}`, cond: said(`REPLY/${m}/${j}`, 'early', 'early', RP.early[j].text), lines: [[nm, B.early[j]]] })) : []),
    ...ACT.map((k) => ({ id: `mute-${k}`, cond: mute(k), lines: [[nm, B.fallback[k]]] }))] });
  const mine = Object.keys(PM).filter((c) => PM[c].member === m), both = (c, a, w) => any(['main', 'again'].map((b) => (T(`지난 약속 「${PM[c].title}」 ${w}${b === 'again' ? '(한 번 미룬 뒤)' : ''}`, at('PROMISE/' + c, a, b)))));
  put({ id: `RECALL/${m}/promise`, area: 'PULSE', lane: FO, sub: RS, title: `${nm} · 지난 약속을 떠올림`, kind: '장면', when, who: [m], cond, src: 'game/data/fandom-promise.json', beats: mine.flatMap((c) => [
    { id: c + '-yes', cond: both(c, 'keep', '지킴'), lines: [[nm, PM[c].yes]] },
    { id: c + '-no', cond: all(both(c, 'cancel', '취소함'), N('취소한 뒤 다시 말을 걸지 않음')), lines: [[nm, PM[c].no]] },
    { id: c + '-full', cond: T(`「${PM[c].title} · 못다 한 얘기」 답: “${clip(RE2[c].action, 26)}”`, at('REPAIR/' + c, 'act', 'asked')), lines: [[nm, RE2[c].full]] },
    { id: c + '-partial', cond: T(`「${PM[c].title} · 못다 한 얘기」 답: “${clip(RE2[c].stop, 26)}”`, at('REPAIR/' + c, 'stop', 'asked')), lines: [[nm, RE2[c].partial]] }]) });
  put({ id: `RECALL/${m}/now`, area: 'PULSE', lane: FO, sub: RS, title: `${nm} · 이번에 갈라진 글을 두고`, kind: '장면', when: '첫마디 바로 뒤', who: [m], cond: any(T('지난번 답을 떠올림', at(`RECALL/${m}/reply`)), T('지난 약속을 떠올림', at(`RECALL/${m}/promise`))), src, beats: Object.keys(JOB).map((j) => ({ id: j, cond: T(`이번에는 ${JOB[j]} 일로 갈라짐`, at(`JOB/${j}/fan`, null, 'split')), lines: [['', B.beat[j]], [nm, B.now[j]]], after: [['', '이어서 네 가지 대응 가운데 하나를 고른다.']] })) });
}

// ── 업무 ────────────────────────────────────────────────
const HAND = data('hand'), ACTJ = data('activity'), KIND = Object.fromEntries([...HAND.urgent.map((u) => u)].map((u) => [u.id, u]));
const TK = [...core.tasks.TASKS.map((t) => [t, 'game/data/tasks.json']), ...ACTJ.tasks.map((t) => [t, 'game/data/activity.json']), ...HAND.fixed.map((t) => [t, 'game/data/hand.json'])];
for (const [t] of TK) if (/^rest_/.test(t.id)) t.name = `${t.name} · ${t.approaches[0].label}`;
const taskName = Object.fromEntries(TK.map(([t]) => [t.id, t.name]));
const GATE = { mid: '인기 40 이상', high: '인기 60 이상', top: '인기 80 이상' };
const DIR = { stamina: '체력', mental: '멘탈', motivation: '의욕' };
const taskEv = (id) => 'TASK/' + id;
const GR = [['great', '아주 잘됨'], ['success', '잘됨'], ['fail', '아쉬움'], ['botch', '크게 어긋남']];
const minTxt = (n) => (n % 60 ? (n >= 60 ? `${Math.floor(n / 60)}시간 ${n % 60}분` : `${n}분`) : `${n / 60}시간`);
const LANE = { 고정: '하루 고정 메뉴' };
for (const [t, src] of TK) {
  const actSub = t.id.startsWith('act_prep') ? '앨범 준비' : t.id.startsWith('act_card') ? '앨범 준비 카드' : '활동 무대';
  const paid = t.paid ? T('돈을 내고 하는 업무 · 잔고가 모자라면 못 고름') : null;
  const prep = ACTJ.prepWeeks.find((w) => w.fixed.includes(t.id) || w.cards.includes(t.id));
  const cond = all(paid, prep && T(`앨범 준비 ${prep.weeks[0] + 1}~${prep.weeks[1] + 1}주`), t.tutorial && t.id !== 'train_team4' && T('첫 이틀 안내에서 나옴'));
  const rest = HAND.rest.find((x) => x.task === t.id);
  const more = [...(ACTJ.cardReason[t.id] ?? []).map((x) => ['', x, '제안 카드에 적힌 까닭']), ...(rest ? [['', rest.note]] : []), ...(t.id === 'act_variety' ? ACTJ.variety.map((x) => ['', `${x.label} · ${x.time}`, `${ACTJ.variety.length}가지 가운데 하나`]) : [])];
  put({ id: taskEv(t.id), area: '업무', lane: HAND.kinds[HAND.kindOf[t.id]], sub: t.area === '활동' ? actSub : LANE[t.area] ?? t.area, title: t.name, kind: '업무', when: `${minTxt(t.minutes)} · ${t.arity === 1 ? '한 명' : t.arity === 2 ? '두 명' : t.arity === 4 ? '네 명' : '팀 전체'}`, who: [], cond,
    beats: [{ id: 'main', lines: [['', t.nocheck ? '판정 없이 바로 끝난다.' : `${SKILL[t.skill]} · ${jo(APT[t.apt], '으로/로')} 판정한다.`], ...more],
      ask: t.approaches.map((a) => ({ id: a.id, label: a.label, fx: [...(t.nocheck || !a.mod ? [] : a.mod ? [`성공 가능성 ${num(a.mod)}`] : []), ...(a.scale ? [`효과 ${a.scale}배`] : []), ...(a.minutes ? [`시간 ${num(a.minutes)}분`] : []), ...(a.grow ? [`${GROW[a.grow]} 실력이 오름`] : []), ...(a.stubbornGuard ? [vn(`고집 센 멤버면 경계심 ${num(a.stubbornGuard)}`, 'each', 'guard', a.stubbornGuard, 'if')] : []), ...effects(a.always), ...(a.xp ? [vn(`나 ${SKILL[t.skill]} 경험 ${num(a.xp)}`, '', t.skill, a.xp)] : [])],
        ...(a.need || a.gate ? { cond: all(Object.entries(a.need ?? {}).map(([k, n]) => (T(`${SKILL[k]} ${n}단계`))), a.gate && T(GATE[a.gate])) } : {}) })),
      after: (t.nocheck ? [['success', '끝남']] : GR).map(([g, ko]) => ['', t.text[g], ko]) },
      { id: 'result', kind: '결과', lines: [['', `잘되면: ${effects(t.success).join(' · ') || '변화 없음'}`], ...(t.nocheck ? [] : [['', `어긋나면: ${effects(t.fail).join(' · ') || '변화 없음'}`]]), ...(t.risk ? [...(t.risk.note ? [['', t.risk.note, '데뷔 뒤 낮은 확률로']] : []), ['', `덤: ${effects(t.risk.effects).join(' · ')}`, '데뷔 뒤 낮은 확률로']] : []), ...(t.nocheck ? [] : [['', `나 ${SKILL[t.skill]} 경험 +1, 아주 잘되면 +2`]])] }], src });
}

const ctx = { F, have, put, introUp, line, fan, ppTitle, taskName, TK };
Object.assign(ctx, feed(ctx));
work(ctx);
export default [...have.values()];

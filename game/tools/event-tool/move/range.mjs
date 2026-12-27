// 게임이 정해진 기간에만 뽑는 것의 「옮길 수 있는 범위」. 여기 밖에 두면 조용히 안 나오므로 툴과 저장 검사가 막는다.
// from · to = 놓을 수 있는 날(0 = 1주 월요일), days = 시작할 수 있는 요일(0 = 월), need = 그 기간 안에 있어야 하는 요일, every = [n, k] 기간 안에 day % n >= k인 날이 있어야 함. why = 화면의 까닭.
// min = 기한을 둘 때의 가장 짧은 날수, minWhy = 그보다 짧을 때의 까닭(기한이 없으면 걸리지 않는다).
import { KINDS } from './index.mjs';

const END = 755, WORK = [0, 1, 2, 3, 4], REST = [5, 6];
const range = (from, to, why, more = {}) => ({ from, to, why, ...more });
/** 데뷔(가장 이르면 13주 일요일) 전이 확실한 마지막 날 */
const BEFORE_DEBUT = 82;

const byKind = {
  ':둘': range(7, END, '2주부터 평일에 나와요.', { days: WORK }),
  ':숙소': range(14, END, '3주부터 평일 저녁에 나와요.', { days: WORK }),
  PAIR: range(14, END, '3주부터 평일 저녁에 나와요.', { days: WORK }),
  STUDIO: range(0, END, '평일에 일하다가 나와요.', { days: WORK }),
  EVE: range(0, END, '평일 밤에 나와요.', { days: WORK }),
  BYE: range(0, END, '금요일 퇴근길에 나와요. 기간 안에 금요일이 있어야 해요.', { need: [4] }),
  WEEK: range(0, END, '월요일에 뽑아요. 기간 안에 월요일이 있어야 해요.', { need: [0] }),
  SEEN: range(7, 27, '데뷔 전 2~4주 평일에 나와요.', { days: WORK }),
  CLIP: range(7, 55, '2~8주 평일에 나와요.', { days: WORK }),
};
/** 종류 안에서 따로인 것 */
const out = range(12, END, '2주부터 주말에 나와요.', { days: REST }), first = range(12, BEFORE_DEBUT, '데뷔 전, 2주부터 12주까지의 주말에 나와요.', { days: REST });
const byId = {
  'SEEN/T01-next': range(8, 27, '첫 만남 다음 날부터 4주까지 평일에 나와요.', { days: WORK }),
  'WEEKEND/invite': range(4, BEFORE_DEBUT - 1, '데뷔 전 금요일 아침에 나와요. 기간 안에 금요일이 있어야 해요.', { need: [4] }),
  'WEEKEND/out-0': first, 'WEEKEND/meet-0': first,
  ...Object.fromEntries(['out-1', 'out-2', 'out-3', 'meet-1', 'meet-2', 'meet-3'].map((n) => ['WEEKEND/' + n, out])),
  // 장면마다 게임이 처음 여는 주가 다르다(F1·F2 2주 … F10 7주)
  ...Object.fromEntries([1, 1, 2, 2, 3, 3, 4, 4, 5, 6].map((week, i) => ['FIELD/F' + (i + 1), range(week * 7, 55, `${week + 1}주부터 8주까지 평일에 나와요.`, { days: WORK })])),
};
for (const n of ['T02', 'T03', 'T20']) byId[`SEEN/${n}-next`] = byId['SEEN/T01-next'];

// ── B: PULSE · 시리즈 · 팬 글. 새 판(자유 편성) 기준. 날로 말할 수 없는 조건은 pulse.mjs의 NOTES ──
/** 데뷔는 빨라도 데뷔 평가 날(83 = 12주 일요일) */
const DEBUT = BEFORE_DEBUT + 1;
const put = (ids, r) => { for (const id of ids) byId[id] = r; };
const pre = (kind, names) => names.split(' ').map((n) => kind + '/' + n);
put([...(KINDS.SERIES ?? []), ...(KINDS['SERIES:dated'] ?? [])], range(DEBUT, END, '데뷔하고 나서 나와요. 데뷔는 빨라도 12주 일요일이에요.'));
put(pre('SERIES', 'E01 E02 E03 E04 E05 E06 E07'), range(DEBUT, END, '데뷔 평가에서 떨어진 뒤, 데뷔하기 전까지 나와요. 빨라도 12주 일요일부터예요.'));
put(pre('SERIES', 'L02 R01 R07 R10 R13 R16'), range(7, END, '2주부터 나와요.'));
// 개인 글은 첫 소개 글을 올린 뒤에만 돈다(올리기는 5주 금요일부터)
put(KINDS.PP ?? [], range(32, END, '5주 금요일에 첫 소개 글을 올린 뒤부터 나와요.'));
put(pre('PP', 'S20 S35 S53 T26 T32 D25 D43 D44 J34 J35 J39'), range(DEBUT, END, '데뷔하고 나서 나와요. 데뷔는 빨라도 12주 일요일이에요.'));
put(pre('PP', 'D35'), range(59, END, '도하의 앞 글이 올라오고 27일 뒤부터 나와요. 빨라도 9주 목요일이에요.'));
put(pre('PP', 'D14'), range(60, END, '도하의 앞 글이 올라오고 28일 뒤부터 나와요. 빨라도 9주 금요일이에요.'));
put(pre('PP', 'J25 T22'), range(32, END, '주말에만 올라와요. 기간 안에 토요일이나 일요일이 있어야 해요.', { need: REST }));
put(pre('PP', 'J15'), range(32, END, '평일에만 올라와요. 기간 안에 평일이 있어야 해요.', { need: WORK }));
put(pre('PP', 'T40'), range(32, END, '금요일에만 올라와요. 기간 안에 금요일이 있어야 해요.', { need: [4] }));
// 팬 글과 검수: 소식 화면은 1주 금요일에 열리고, 검수는 첫 주말이 지나야 온다
put([...(KINDS.DRAFT ?? []), ...(KINDS['DRAFT:phase'] ?? [])], range(6, END, '1주 일요일부터 검수가 와요.'));
put(KINDS.TROLL ?? [], range(6, END, '1주 일요일부터 와요.'));
put(KINDS.FANACC ?? [], range(4, END, '1주 금요일부터 올라와요.'));
put([...(KINDS.FANLIFE ?? []), ...(KINDS.WATCH ?? [])], range(DEBUT, END, '데뷔하고 나서 올라와요. 데뷔는 빨라도 12주 일요일이에요.'));
const early = (from, when, names) => put(pre('EARLY', names), range(from, END, when + '부터 올라와요.'));
early(4, '1주 금요일', 'cast names link old credits lost rank tab fourth notify');
early(4, '1주 금요일(비 온 날 글 뒤)', 'lane mute family');
early(9, '2주 수요일(투표 글 뒤)', 'text');
early(15, '3주 화요일(학교 글 뒤)', 'seat angle');
early(18, '3주 금요일(생일 글 뒤)', 'leave');
early(24, '4주 목요일(모닝콜 글 뒤)', 'save');
early(32, '5주 금요일(첫 소개 글을 정한 뒤)', 'wait album pause order crop left sound mother');
early(48, '7주 일요일(NHF 데뷔 뒤)', 'other');
// 데뷔 뒤 쉬는 때에는 이 톡과 소식이 가지 않는다(story-channels.ts)
const told = (id, from, why) => put([id], range(from, BEFORE_DEBUT, why));
told('STORY/photo', 0, '데뷔 전에만 와요. 12주 토요일까지 놓아 주세요.');
told('STORY/clip', 0, '데뷔 전에만 와요. 12주 토요일까지 놓아 주세요.');
told('STORY/debut-photo', 32, '5주 금요일에 첫 소개 글을 올린 뒤부터, 데뷔 전에만 와요.');
told('EARLY/saved-intro', 32, '5주 금요일에 첫 소개 글을 보관한 뒤부터, 데뷔 전에만 와요.');
told('STORY/station', 74, '11주 금요일 퇴근 장면 뒤부터, 데뷔 전에만 와요.');
// 최소 기간: 간격을 두고 하나씩 뽑는 글은 기간이 간격보다 짧으면 끝내 안 나올 수 있다(옮긴 것부터 뽑는 것은 src/core/rush.ts)
const least = (ids, min, what) => { for (const id of ids) byId[id] = { ...byId[id], min, minWhy: `${what} 기간을 ${min}일 이상으로 정해 주세요.` }; };
/** 멤버 글(PP80)의 머리 글자 · 이름 · 다음 글까지의 날 */
const MEMBERS = [['S', '승재', 6], ['T', '태건', 5], ['D', '도하', 10], ['J', '준희', 3]];
const REPLIES = ['S04', 'S06', 'S19', 'T02', 'T18', 'D06', 'D18', 'J06', 'J10', 'J18', 'J19']; // 앞 글의 답글은 다음 날 바로 간다
const review = (id) => /(01|05|09|11|12)$/.test(id); // 확인 메일이 오는 글
/** 개인 톡으로 묻는 글(T40은 금요일만이라 따로) */
const TALKS = 'S41 S42 S43 S44 S45 S46 S47 S48 T38 T39 T41 T42 T43 T45 D32 D33 D34 D35 D37 D38 D39 J50 J52 J53 J54 J55 J56 J57';
const series = (re) => [...(KINDS.SERIES ?? []), ...(KINDS['SERIES:dated'] ?? [])].filter((id) => re.test(id.slice(7)));
least(series(/^H\d/), 5, '공백기 글은 닷새에 하나씩 와요.');
least(series(/^(L2|R2|A2|F2|C2|Z2)-/), 4, '이 이야기는 나흘에 하나씩 와요.');
least(series(/^H2-/), 8, '이 공백기 이야기는 다른 이야기와 차례를 나눠 써요.');
least(series(/^P2-/), 6, '이 글은 엿새에 하나씩 올라와요.');
// 데뷔 뒤 멤버 글: 같은 멤버의 다음 글까지 승재 6 · 태건 5 · 도하 10 · 준희 3일. 거기에 올리는 날 차례(2일, 검수 글은 3일)를 더한다
for (const [who, name, gap] of MEMBERS) {
  const own = series(new RegExp(`^PP80-${who}`)).filter((id) => !REPLIES.includes(id.slice(-3)));
  least(own.filter((id) => !review(id)), gap + 2, `${name}의 글은 ${gap}일 간격으로 올라와요.`);
  least(own.filter(review), gap + 3, `${name}의 글은 ${gap}일 간격이고, 확인 메일이 오는 날이 따로 있어요.`);
}
least(pre('PP', TALKS), 3, '멤버가 묻는 톡은 사흘에 한 번 와요.');
least(pre('PP', 'T40'), 21, '이 톡은 금요일이면서 톡이 오는 날(사흘에 한 번)에만 와요.');
least([...(KINDS.DRAFT ?? []), ...(KINDS['DRAFT:phase'] ?? [])], 2, '검수는 이틀에 한 번 와요.');
least(KINDS.TROLL ?? [], 6, '이 메일은 엿새에 하나만 와요.');
least([...(KINDS.FANLIFE ?? []), ...(KINDS.WATCH ?? [])], 7, '팬 이야기는 일주일에 하나예요.');
least(pre('EARLY', 'link tab old fourth save album wait pause notify'), 7, '같은 이야깃거리의 글은 7일 간격으로 올라와요.');

// 차례: 같은 차례를 쓰는 것을 한 기간에 여럿 옮기면 다 못 나온다. 셈은 check-db.mjs의 crowded
const lane = (ids, l) => { for (const id of ids) byId[id] = { ...byId[id], lanes: [...(byId[id]?.lanes ?? []), l] }; };
lane(series(/^(H\d|H2-)/), { k: 'home', g: 5, why: '공백기 글은 닷새에 하나씩 와요.' });
lane(series(/^(L2|R2|A2|F2|H2|C2|Z2)-/), { k: 'story', g: 4, late: 2, why: '이 이야기는 나흘에 하나씩 와요.' });
lane(series(/^P2-/), { k: 'p2', g: 6, why: '이 글은 엿새에 하나씩 올라와요.' });
for (const [who, name, gap] of MEMBERS) {
  const own = series(new RegExp(`^PP80-${who}`)).filter((id) => !REPLIES.includes(id.slice(-3)));
  lane(own.filter((id) => !review(id)), { k: 'post-' + who, g: gap, why: `${name}의 글은 ${gap}일 간격으로 올라와요.` });
  lane(own, { k: 'member-' + who, g: gap, soft: true, why: `${name}의 글은 ${gap}일 간격으로 올라와요.` });
}
lane(series(/^PP80-.*(01|05|09|11|12)$/), { k: 'memo', g: 2, why: '멤버 글 확인 메일은 이틀에 한 번 와요.' });
const talks = pre('PP', TALKS + ' T40');
lane(talks, { k: 'talk', every: 3, why: '멤버가 묻는 톡은 사흘에 한 번 와요.' });
lane((KINDS.PP ?? []).filter((id) => !talks.includes(id)), { k: 'pp', why: '개인 글은 하루에 하나씩 올라와요.' });
lane([...(KINDS.DRAFT ?? []), ...(KINDS['DRAFT:phase'] ?? [])], { k: 'draft', g: 2, why: '검수는 이틀에 한 번 와요.' });
lane(KINDS.TROLL ?? [], { k: 'troll', g: 6, why: '이 메일은 엿새에 하나만 와요.' });
lane([...(KINDS.FANLIFE ?? []), ...(KINDS.WATCH ?? [])], { k: 'fan', week: true, why: '팬 이야기는 일주일에 하나예요.' });
lane(KINDS.EARLY ?? [], { k: 'night', why: '이 글은 하룻밤에 하나씩 올라와요.' });
for (const names of ['link tab', 'old fourth', 'save album', 'wait pause notify']) lane(pre('EARLY', names), { k: 'topic-' + names, g: 7, why: '같은 이야깃거리의 글은 7일 간격으로 올라와요.' });

// ── A: LINK · 연락 · 톡. 날로 말할 수 없는 조건은 link.mjs의 NOTES ──
// 전화: 첫 이틀은 승재 고정 통화 자리. 승재 참고 영상(phone01)은 아침 톡으로 시작해서 아니에요. 걱정 전화는 첫날부터 와요.
put((KINDS.CALL ?? []).filter((id) => id !== 'CALL/phone01'), range(2, END, '1주 수요일부터 걸려 와요.'));
put((KINDS['CHAT:call'] ?? []).filter((id) => id !== 'CHAT/calls/call_fan_worry'), range(2, END, '1주 수요일부터 걸려 와요.'));
put(KINDS.TALK ?? [], range(2, END, '1주 수요일부터, 일이 있는 평일에 나와요.', { days: WORK }));
put((KINDS.CASUAL ?? []).filter((id) => /^CASUAL\/w/.test(id)), range(0, END, '그날 일을 하고 나서 와요. 평일에 놓아 주세요.', { days: WORK }));
put(KINDS.WEEK2 ?? [], range(0, 26, '첫 월말 평가 전, 4주 토요일까지만 나와요.'));
put(pre('CONTACT', 'mom card school job rent clip pick dot familyPhoto guide follow draft hall'), range(0, BEFORE_DEBUT, '데뷔 전에만 와요. 12주 토요일까지 놓아 주세요.'));
put(pre('CONTACT', 'wedding'), range(40, BEFORE_DEBUT, '선배 방문 장면(6주 토요일) 뒤부터, 데뷔 전에만 와요.'));
put(pre('CONTACT', 'pay team receipt'), range(49, BEFORE_DEBUT, '8주 월요일 승재 장면 뒤부터, 데뷔 전에만 와요.'));
put(pre('CONTACT', 'actor'), range(39, BEFORE_DEBUT, '6주 금요일에 배우 팬 글이 올라온 뒤부터, 데뷔 전에만 와요.'));
put(pre('CONTACT', 'passed extended'), range(DEBUT, END, '데뷔 평가를 본 뒤에 와요. 빨라도 12주 일요일이에요.'));
put(pre('CONTACT', 'pinkBag secondLeft resolution'), range(DEBUT, END, '데뷔하고 나서 와요. 데뷔는 빨라도 12주 일요일이에요.'));
put(pre('CONTACT', 'sixCards'), range(DEBUT + 15, END, '데뷔하고 2주 뒤 앨범이 온 다음부터 와요. 빨라도 15주 월요일이에요.'));
// 생활 LINK: 먼저 연습생 단톡 초대(첫날 밤)를 받아야 와요
put(pre('FREETALK', 'free-search free-flowers free-letter'), range(1, BEFORE_DEBUT, '1주 화요일부터, 데뷔 전에만 와요.'));
put(pre('FREETALK', 'free-birthday'), range(18, BEFORE_DEBUT, '3주 금요일에 생일 글이 올라온 뒤부터, 데뷔 전에만 와요.'));
put(pre('FREETALK', 'free-rewatch'), range(21, BEFORE_DEBUT, '4주 월요일에 팬 글이 올라온 뒤부터, 데뷔 전에만 와요.'));
put(pre('LINKLIFE', 'blue zip rain tail'), range(1, END, '1주 화요일부터, 일이 끝난 평일에 와요.', { days: WORK }));
put(pre('LINKLIFE', 'rack seat piano'), range(1, END, '1주 화요일부터 와요.'));
put(KINDS['CARE:story'] ?? [], range(0, BEFORE_DEBUT, '데뷔 전에만 와요. 12주 토요일까지 놓아 주세요.'));
put(pre('MEMORY', 'sj'), range(7, END, '2주부터, 둘이 연습한 평일 저녁에 와요.', { days: WORK }));
put(pre('MEMORY', 'friend'), range(15, END, '3주 화요일에 학교 글이 올라온 뒤부터 와요.'));
put(pre('MEMORY', 'doha'), range(32, END, '5주 금요일에 첫 소개 글을 올린 뒤부터 와요.'));
put(pre('URGENT', 'settle:T01 settle:T02 settle:T03 settle:T20'), range(DEBUT, END, '데뷔하고 첫 결산 뒤에 와요. 데뷔는 빨라도 12주 일요일이에요.'));
put(pre('LINK', 'vocal-request'), range(7, END, '2주부터 월요일~목요일에 와요.', { days: [0, 1, 2, 3] }));

// ── 0단계: 조건만 더하는 것(na.mjs). 게임의 원래 문이 남아 있는 것. SERIES · DRAFT는 위 B 블록 ──
const inc = (ids, r) => put(pre('INC', ids), r);
// 사건은 4일째(day 3)에 열리고, 사건마다 게임의 첫날(incidents.json day)이 더 늦으면 그날부터
inc(KINDS.INC?.map((id) => id.slice(4)).join(' ') ?? '', range(3, END, '1주 목요일부터 생겨요.'));
inc('family_call', range(4, END, '1주 금요일부터 생겨요.'));
inc('ceo_private', range(5, END, '1주 토요일부터 생겨요.'));
inc('ceo_order', range(56, END, '9주부터 생겨요.'));
inc('good_review live_slip', range(7, END, '2주부터 생겨요.'));
inc('ceo_trainee_warn', range(10, BEFORE_DEBUT, '2주 목요일부터, 데뷔 전에만 생겨요.'));
inc('parent_call', range(6, BEFORE_DEBUT, '1주 일요일부터, 데뷔 전에만 생겨요.'));
inc('eval_eve', range(3, BEFORE_DEBUT, '데뷔 전, 월말 평가 앞 나흘에만 생겨요. 기간 안에 그 날이 있어야 해요.', { every: [28, 24] }));
inc('ceo_extra_gig ceo_push_one ceo_sponsor ceo_settle_delay ceo_award_push stage_mishap hair_shop after_stage name_search ceo_fansign_more ceo_prerec_streak ' +
  'ceo_diet_order ceo_overseas_add act_sasaeng_cam act_schedule_cancel act_fan_obsess live_mistake_vocal live_mistake_dance live_mistake_rap',
range(DEBUT, END, '데뷔하고 나서 생겨요. 데뷔는 빨라도 12주 일요일이에요.'));
put(pre('CONTACT', 'hallway'), range(DEBUT, END, '데뷔하고 첫 무대를 한 뒤에 와요. 빨라도 12주 일요일이에요.'));
put(pre('CONTACT', 'junior'), range(DEBUT, END, '데뷔한 날 첫 무대 이야기를 끝까지 본 저장에만 와요. 빨라도 12주 일요일이에요.'));
put(pre('OFFER', 'ext_fee ad_small fan_meeting variety_solo ad_big concert_door overseas_offer'), range(DEBUT, END, '데뷔하고 나서 제안이 와요. 데뷔는 빨라도 12주 일요일이에요.'));
// LINK는 2일째에 열린다
put([...(KINDS.DAILY ?? []), ...(KINDS.LINKLIFE ?? []), ...(KINDS.LINK ?? []), ...(KINDS.FOLLOW ?? [])], range(1, END, '1주 화요일부터 와요.'));
put(pre('DAILY', 'last'), range(13, END, '2주 일요일부터 고를 수 있어요.'));
put(KINDS.CARE ?? [], range(1, BEFORE_DEBUT, '1주 화요일부터, 데뷔 전에만 와요.'));
put(pre('CHAT', 'calls/call_urgent'), range(2, END, '1주 수요일부터 걸려 와요.'));
put(pre('CHAT', 'calls/studio_frame'), range(7, END, '2주부터, 단체 사진을 올린 날 밤에 걸려 와요.'));

export const RANGE = { ...Object.fromEntries(Object.entries(byKind).flatMap(([kind, r]) => (KINDS[kind] ?? []).map((id) => [id, r]))), ...byId };

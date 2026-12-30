// 데이터베이스의 음악 · 의상 · 운영 · 관계에서 고치는 칸. 원본 어느 자리의 값이고 무엇까지 넣을 수 있는지만 정한다. 값은 원본(source.mjs)에서 읽는다.
// 범위와 서로 맞물린 조건은 studio/model.mjs의 것을 그대로 쓴다(자료 묶음 편집기와 같은 규칙).
import { checkRelations, validate } from '../../studio/model.mjs';
import { snapshot } from '../../studio/store.mjs';
import { data, GAME, read, rules } from './load.mjs';
import { codeTexts } from './source.mjs';
import { endingFields } from './endings.mjs';
import { outsideFields, workFields } from './work-log.mjs';

const pick = (o, at) => at.reduce((v, k) => v?.[k], o);
const realFile = (f) => (f.startsWith('config:') ? `config/${f.slice(7)}.json` : ['rules', 'studio-addresses'].includes(f) ? `config/${f}.json` : `data/${f}.json`);
const people = data('roster-seeds').members, nameOf = (id) => people.find((m) => m.id === id)?.name ?? id;
const MOOD = { title: '타이틀', home: '홈', practice: '연습', rest: '휴식', field: '현장', meeting: '회의', report: '결산', night: '밤', call: '전화', tense: '긴장', evaluation: '평가', stage: '무대', graduation: '졸업' };
const moodName = (k) => MOOD[k] ?? (/^birthday-/.test(k) ? `${nameOf(k.slice(9))} 생일` : /^member-/.test(k) ? `${nameOf(k.slice(7))} 테마` : k);
const SCENE = {
  show: ['음악 방송', { seat: '객석', locker: '대기실', backstage: '무대 뒤', live: '생방송', pick: '카메라 고르기', cut: '화면 고르기', board: '결과판', article: '기사', done: '끝', lookAsk: '모니터링 묻기', lookReplay: '다시 보기', lookLater: '나중에 보기' }],
  rank: ['순위 발표', { draw: '발표 직전', win: '1위', encore: '앙코르', lose: '1위를 놓침' }], act: ['활동', { settle: '결산', award: '시상식', release: '발매', fansign: '팬 사인회' }],
  concert: ['콘서트', { song: '노래', call: '앙코르 기다림', greet: '인사', high: '끝 · 반응 좋음', mid: '끝 · 반응 보통', low: '끝 · 반응 낮음', cancelled: '취소' }],
  sports: ['체육대회', { invite: '섭외', live: '경기', result: '결과' }], masked: ['가면 노래 방송', { offer: '섭외', record: '녹화', leak: '정체가 샘', air: '방송' }],
  exit: ['떠나는 이야기', { talk: '면담', leave: '떠남', stay: '남음' }], grad: ['졸업', { road: '지나온 길', stage: '무대', photo: '사진', date: '날짜' }], song: ['한 곡 보기', { seat: '객석', read: '읽기' }],
};
const sceneName = (k) => { if (k === 'year') return ['한 해 결산', '한 해 결산']; const [g, s] = k.split('-'), x = SCENE[g]; return [x?.[0] ?? g, x?.[1][s] ?? s]; };
const WHEN = { name: '이름을 알 때', face: '얼굴 보고 말할 때', link: 'LINK에서', third: '남에게 말할 때', plea: '부탁하거나 기쁠 때', 기본: '평소' };
const TEXT = { wardrobe: { title: '화면 제목', put: '입히기 단추', wearing: '입고 있을 때', story: '이야기 단추', none: '아직 없는 옷', now: '지금 옷', got: '새 옷 알림', fresh: '새 옷 표시' },
  relmap: { mapLabel: '지도 이름', mapHint: '지도 안내', listOpen: '목록 단추', managerNode: '나', companyNode: '회사', noStage: '단계가 없을 때', arrowUp: '올랐을 때', arrowDown: '내려갔을 때', linesOf: '한 사람의 관계 제목', companyHead: '회사와의 관계 제목' } };
const WORDS = { color: '선 색', width: '선 굵기' };

/** 칸마다 놓일 탭 · 쪽 · 묶음과 짧은 이름 */
function place(f) {
  const [a, b, c, d] = f.path, last = f.path.at(-1), end = f.label.split(' · ').at(-1);
  if (f.file === 'bgm') return ['음악', '배경음', '소리 크기와 바뀌는 시간', last === 'volume' ? '처음 음량' : '곡이 바뀌는 시간', last === 'volume' ? '0~1' : 'ms'];
  if (f.file === 'track-names') return ['음악', '곡', a, { t1: '타이틀', b1: '수록곡 1', b2: '수록곡 2' }[b] ?? b];
  if (f.file === 'wardrobe') return a === 'members' ? ['의상', '옷', b, c] : ['의상', '화면 글', '옷장 화면', TEXT.wardrobe[last] ?? last];
  if (f.file === 'team-pair') return ['멤버', '두 사람 그림', b, { file: '그림', h: '높이', top: '위 자리' }[c], c === 'file' ? '' : '%'];
  if (f.file === 'relmap') return ['멤버', '관계 기준', a === 'text' ? '관계 지도 글' : a === 'arrow' ? '관계 지도 화살표' : `관계 지도 · ${b === 'pair' ? '팀원끼리' : '매니저와'}`, a === 'text' ? TEXT.relmap[last] ?? last : a === 'arrow' ? '이만큼 바뀌면 표시' : `${c} ${WORDS[d]}`];
  if (f.file === 'studio-addresses') return ['멤버', '호칭', a, b === 'direct' ? '둘이 있을 때' : '여럿이 있을 때'];
  if (a === 'linkVoice') return ['멤버', '호칭', b === 'toOlder' ? d : c === 'value' ? d : c, b === 'toOlder' ? '말투' : b === 'third' ? '남에게 매니저를 말할 때' : f.label.split(' · ')[1].replace(/ 비중 \(%\)$/, '').split(' + ').map((w) => WHEN[w] ?? w).join(' · ') + (last === 'w' ? ' 비중' : ''), last === 'w' ? '%' : ''];
  if (a === 'relations') return ['멤버', '관계 기준', '팀원끼리의 관계', { first: '처음 정할 때 높음 기준', up: '높음이 되는 점수', down: '낮음이 되는 점수', combiMin: '소울메이트 최소 호흡', mutualDays: '소울메이트 · 서로 도운 날', windowDays: '도운 일을 세는 기간' }[last] ?? f.label, /날|기간/.test(f.label) ? '일' : '점'];
  if (a === 'company') return ['운영', '회사 운영비', '한 달 활동비', d, '원', '데뷔한 뒤 매달 나가요.'];
  if (a === 'weekPlan') return ['운영', '한 주 계획', '한 주 계획', last === 'motivation' ? '취소하면 줄어드는 의욕' : '계획대로 하면 더 크는 몫', last === 'motivation' ? '' : '배'];
  if (a === 'showOperations') return ['운영', '공연', '공연 준비와 무대', { recordMinutes: '한 곡 녹음', dailyMinutes: '하루 준비', encoreStamina: '앙코르에 드는 체력', greetMotivation: '인사로 오르는 의욕' }[last], /Minutes/.test(last) ? '분' : ''];
  if (a === 'groupLevel') return ['운영', '그룹 성장', '그룹이 받는 성장 점수', end.startsWith('그룹') ? f.label.split(' · ')[0] : end, '점'];
  if (f.file === 'config:recovery') return ['운영', '고민과 회복', '실패 뒤 회복', f.label.replace(/ \([^)]*\)$/, ''), /\(([^)]*)\)$/.exec(f.label)?.[1] ?? ''];
  if (a === 'idol') return ['운영', '활동 유형', '활동 유형이 정해지는 기준', f.label.replace(/ \(일\)$/, ''), /기간/.test(f.label) ? '일' : /개월/.test(f.label) ? '개월' : '점'];
  return ['운영', f.group, f.group, f.label.replace(/ \([^)]*\)$/, ''), /\(([^)]*)\)$/.exec(f.label)?.[1] ?? ''];
}
function more() {
  const out = [], add = (file, at, label, spot, x = {}) => { const v = pick(file.startsWith('config/') ? JSON.parse(read(file)) : data(file.slice(5, -5)), at); out.push({ id: `tool/${file}/${at.join('/')}`, file, path: at.map(String), at, label, type: typeof v === 'number' ? 'number' : 'text', spot, ...x }); };
  const songs = data('songs').songs, WHAT = { title: '곡명', line: '한 줄 소개', good: '귀에 남는 부분', caution: '신경 쓸 부분', strength: '강점', originalNote: '원안 설명', reviseNote: '수정안 설명' };
  songs.forEach((s, i) => { for (const k in WHAT) if (typeof s[k] === 'string') add('data/songs.json', ['songs', i, k], `${s.title} · ${WHAT[k]}`, ['음악', '곡', 'song:' + i, WHAT[k]]); });
  const bgm = data('bgm'), tracks = [...new Set(Object.values(bgm.map).flat())].map((t) => [t, moodName(Object.keys(bgm.map).find((k) => bgm.map[k].includes(t)))]), moods = Object.keys(bgm.map).map((k) => [k, moodName(k)]);
  for (const k in bgm.map) bgm.map[k].forEach((_, i) => add('data/bgm.json', ['map', k, i], `${moodName(k)} 배경음`, ['음악', '배경음', '분위기마다 나오는 곡', moodName(k)], { type: 'pick', options: tracks, listen: true }));
  for (const k in bgm.scenes) { const [g, n] = sceneName(k); add('data/bgm.json', ['scenes', k], `${g} · ${n} 배경음`, ['음악', '장면별 배경음', g, n], { type: 'pick', options: moods }); }
  for (const [id, wears] of Object.entries(data('wardrobe').members)) for (const [k, w] of Object.entries(wears)) if (w.need) add('data/wardrobe.json', ['members', id, k, 'need'], `${nameOf(id)} · ${w.name} 받는 방법`, ['의상', '옷', id, k + ':need']);
  const cuts = rules.chat.relStage.value.cuts, at = ['chat', 'relStage', 'value'];
  cuts.forEach((_, i) => add('config/rules.json', [...at, 'cuts', i], `매니저와 ${i + 1}단계가 되는 점수`, ['멤버', '관계 기준', '매니저와의 단계', `${i + 1}단계`, '점'], { min: 0, max: 100, conditions: i ? [{ op: 'gt', other: `tool/config/rules.json/${[...at, 'cuts', i - 1].join('/')}` }] : [] }));
  add('config/rules.json', [...at, 'downMargin'], '단계가 내려가기까지의 여유', ['멤버', '관계 기준', '매니저와의 단계', '내려갈 때의 여유', '점'], { min: 0, max: 50 });
  const T = data('member-types'), types = T.types.map((t) => [t.id, t.name]);
  for (const m of people) add('data/member-types.json', ['members', m.id], `${m.name} 성격`, ['멤버', '성격', 'members', m.name], { type: 'pick', options: types });
  T.types.forEach((t, i) => { add('data/member-types.json', ['types', i, 'name'], `성격 「${t.name}」 이름`, ['멤버', '성격', t.id, '이름']); add('data/member-types.json', ['types', i, 'does'], `성격 「${t.name}」 설명`, ['멤버', '성격', t.id, '하는 행동']); });
  // 고민 상담 · 되풀이된 불참 · 실패 뒤 회복의 글과 값
  const care = data('team-care'), CARE = 'data/team-care.json', FELT = { stage: '무대', practice: '연습', conflict: '둘 사이' }, put = (at, sec, short, x) => add(CARE, at, `${sec} · ${short}`, ['운영', '고민과 회복', sec, short, x?.unit], x), n = (min, max, unit) => ({ min, max, integer: true, unit });
  for (const [k, name] of Object.entries({ talkWin: '말로 풀었을 때', talkLose: '말로 풀지 못했을 때', moneyIntro: '계약 조건 안내', moneyWin: '조건을 받아들였을 때', moneyLose: '조건을 거절했을 때', later: '더 묻지 않는 답', rift: '풀지 못하고 일어설 때', riftBrief: '다음 날 안내', mended: '나중에 풀었을 때' })) put(['text', k], '고민 상담', name);
  for (const [k, name, x] of [['rapport', '풀지 못했을 때 신뢰도', n(-20, 0, '점')], ['guard', '풀지 못했을 때 경계심', n(0, 20, '점')], ['motivation', '풀지 못했을 때 의욕', n(-20, 20, '점')], ['repairAfter', '다시 꺼낼 수 있는 날', n(1, 14, '일 뒤')], ['repairRapport', '나중에 풀었을 때 신뢰도', n(0, 20, '점')], ['repairGuard', '나중에 풀었을 때 경계심', n(-20, 0, '점')]]) put(['value', k], '고민 상담', name, x);
  put(['absence', 'repeatDays'], '되풀이된 불참', '다시 빠진 것으로 보는 기간', n(6, 56, '일')); put(['absence', 'safeDays'], '되풀이된 불참', '풀고 나서 쉬는 기간', n(7, 84, '일'));
  for (const [k, name] of Object.entries({ ask: '지난번에 이유를 물었을 때', penalty: '지난번에 벌점을 줬을 때', ignore: '지난번에 모른 척했을 때' })) put(['absence', 'previous', k], '되풀이된 불참', name);
  put(['absence', 'guide'], '되풀이된 불참', '메일 끝 안내'); put(['absence', 'solved', 'talk'], '되풀이된 불참', '면담으로 풀었을 때'); put(['absence', 'solved', 'rest'], '되풀이된 불참', '쉬고 풀었을 때');
  for (const k in care.recovery.burden) { put(['recovery', 'burden', k], '실패 뒤 회복', `${FELT[k]} · 부담이 남을 때`); put(['recovery', 'over', k], '실패 뒤 회복', `${FELT[k]} · 풀렸을 때`); }
  for (const [k, name] of Object.entries({ rest: '쉬고 싶을 때', talk: '얘기하고 싶을 때', same: '다시 하고 싶을 때', solo: '혼자 하고 싶을 때' })) put(['recovery', 'want', k], '실패 뒤 회복', name);
  put(['recovery', 'ready'], '실패 뒤 회복', '준비가 됐을 때');
  // 약속 · 비밀 · 개인 목표의 때와 효과. 글은 이벤트맵의 LINK에서 고친다
  const RU = 'config/rules.json', tie = (at, sec, short, unit, lo, hi) => add(RU, at, `${sec} · ${short}`, ['운영', '약속 · 만남 · 개인 목표', sec, short, unit], { min: lo, max: hi, integer: true }), AX = { chemi: '호감도', rapport: '신뢰도', guard: '경계심', stamina: '체력', mental: '멘탈', motivation: '의욕' };
  const got = (key, box, sec, names) => { for (const [k, name] of Object.entries(names)) for (const ax in rules[key][box].value[k]) tie([key, box, 'value', k, ax], sec, `${name} · ${AX[ax]}`, '점', -20, 20); };
  for (const [k, name, unit, lo, hi] of [['due', '만날 시간을 묻기 시작하는 날', '일 전', 0, 2], ['wait', '연락이 못 가면 미뤄 주는 기간', '일', 1, 14], ['stamina', '데려다 달라고 하는 체력', '점 미만', 0, 100], ['weary', '팀에서 다시 청하기까지', '일', 1, 28], ['again', '같은 멤버가 다시 청하기까지', '일', 1, 56], ['boss', '비밀을 들은 뒤 대표가 묻기까지', '일', 1, 13], ['expire', '답을 기다리는 기간', '일', 1, 7]]) tie(['worldAsk', 'when', 'value', k], '약속 · 비밀의 때', name, unit, lo, hi);
  got('worldAsk', 'effects', '약속 · 비밀의 효과', { keep: '약속을 지킴', broken: '약속을 어김', secret: '비밀을 14일 지킴', leak: '비밀을 말함' });
  for (const [k, name, unit, lo, hi] of [['eve', '평가 전에 꺼내는 때', '일 전', 1, 7], ['quiet', '좋은 일을 다시 꺼내기까지', '일', 1, 56], ['sore', '어긴 일을 꺼내기까지', '일', 1, 28], ['keep', '좋은 일이 남는 기간', '일', 7, 365], ['gap', '팀에서 다음 말까지', '일', 1, 28], ['mend', '사과한 뒤 풀리기까지', '일', 1, 56], ['expire', '답을 기다리는 기간', '일', 1, 7]]) tie(['worldMemo', 'when', 'value', k], '지난 일을 꺼내는 때', name, unit, lo, hi);
  got('worldMemo', 'gains', '지난 일을 나눈 효과', { kept: '지킨 약속', secret: '지킨 비밀', broken: '어긴 약속을 사과', leak: '말한 비밀을 사과', mend: '서운함이 풀림' });
  ['관심사', '고민', '첫 작품', '갈등', '도움', '결과', '회상'].forEach((name, i) => { tie(['worldStory', 'days', 'value', i], '개인 목표의 때', `${name} · ${i === 6 ? '데뷔하고 나서' : '가장 이른 날'}`, i === 6 ? '일 뒤' : '일째부터', 0, 700); if (i) tie(['worldStory', 'gaps', 'value', i], '개인 목표의 때', `${name} · 앞 장 뒤로`, '일 뒤', 0, 56); });
  tie(['worldStory', 'link', 'value', 'perWeek'], '개인 목표의 때', '한 주에 먼저 오는 수', '번', 0, 7); tie(['worldStory', 'link', 'value', 'again'], '개인 목표의 때', '답이 없으면 다시 묻기까지', '일', 1, 28);
  // 만남과 장소(3단계): 멤버가 먼저 청하는 때와 효과, 직접 찾아갔을 때의 효과
  for (const [k, name, unit, lo, hi] of [['fromDay', '만남이 열리는 날', '일째부터', 0, 84], ['rapport', '먼저 청하는 신뢰도', '점 이상', 0, 100], ['shared', '신뢰도 대신 보는 함께한 날', '일 이상', 0, 60], ['perWeek', '팀에서 한 주에 오는 수', '번', 0, 5], ['gap', '같은 멤버가 다시 청하기까지', '일', 1, 56], ['away', '오래 못 봤다고 보는 날', '일', 1, 56], ['stamina', '지쳤다고 보는 체력', '점 미만', 0, 100]]) tie(['worldInvite', 'when', 'value', k], '먼저 청하는 만남의 때', name, unit, lo, hi);
  const SPOTS = { 편의점: '편의점', 연습실: '연습실', 카페: '카페', 옥상: '옥상', 숙소: '숙소' };
  got('worldInvite', 'effects', '먼저 청한 만남의 효과', SPOTS);
  got('worldPlace', 'effects', '찾아간 만남의 효과', SPOTS);
  tie(['worldPlace', 'visit', 'value', 'days'], '찾아가기', '자주 만났는지 세는 기간', '일', 1, 28);
  ['첫 만남', '두 번째', '세 번째', '네 번째'].forEach((name, i) => tie(['worldPlace', 'visit', 'value', 'rate', i], '찾아가기', `그 기간의 ${name} 효과`, '%', 0, 100));
  tie(['worldPlace', 'again', 'value'], '찾아가기', '같은 장면을 다시 보기까지', '일', 1, 84); tie(['worldPlace', 'wait', 'value'], '찾아가기', '다음 날 톡을 기다리는 기간', '일', 1, 14);
  for (const [k, name] of [['ask', '그 자리 이야기를 이어 간 효과'], ['talk', '요즘 일을 물은 효과']]) for (const ax in rules.worldPlace[k].value) tie(['worldPlace', k, 'value', ax], '찾아가기', `${name} · ${AX[ax]}`, '점', -20, 20);
  tie(['worldPlace', 'drop', 'value', 'gap'], '저절로 생기는 만남', '마지막 만남 뒤 쉬는 날', '일', 1, 28); tie(['worldPlace', 'drop', 'value', 'perWeek'], '저절로 생기는 만남', '한 주에 생기는 횟수', '번까지', 0, 5);
  for (const [k, name, unit, lo, hi] of [['stamina', '숙소에서 쉬는 체력', '점 미만', 0, 100], ['mental', '혼자 걷는 멘탈', '점 미만', 0, 100], ['crack', '둘이 나가지 않는 금', '점 이상', 0, 100], ['every', '일요일에 마주치는 간격', '주에 한 번', 1, 12]]) tie(['worldWeekend', 'when', 'value', k], '네 사람의 주말', name, unit, lo, hi);
  // 되풀이되는 일반 업무(5단계): 하루 · 주 상한, 묶는 날, 다시 오지 않는 날
  const workN = (at, sec, short, unit, lo, hi) => add(RU, ['worldWork', ...at], `${sec} · ${short}`, ['운영', '되풀이되는 업무', sec, short, unit], { min: lo, max: hi, integer: true });
  workN(['limit', 'value', 'perDay'], '줄이는 기준', '하루에 여는 일반 업무', '건까지', 1, 9); workN(['limit', 'value', 'perWeek'], '줄이는 기준', '한 주에 여는 일반 업무', '건까지', 1, 40); workN(['limit', 'value', 'bundle'], '줄이는 기준', '같은 종류를 묶는 기간', '일 안', 0, 28);
  for (const [k, name] of Object.entries({ budget_cut: '연습실 비용', sasaeng: '숙소 앞에 온 사람', skip_meal: '거른 끼니', ceo_diet_order: '대표의 관리 지시' })) workN(['rest', 'value', k], '지난 답을 기억하는 기간', `${name} · 잘 풀린 뒤 쉬는 기간`, '일', 0, 112);
  workN(['memory', 'value'], '지난 답을 기억하는 기간', '되돌아온 글을 쓰는 기간', '일 안', 0, 200);
  // 멤버 사이 · 맞는 연습(5단계): 문턱, 성장 배율, 남는 날
  const TIES = { crack: '갈등이 깊은 둘', battle: '경쟁하는 둘', far: '서먹한 둘', plain: '무난한 둘', close: '호흡이 맞는 둘', spar: '겨루는 중인 둘', mended: '갈등을 푼 둘' }, tieN = (at, sec, short, unit, lo, hi, integer = true) => add(RU, at, `${sec} · ${short}`, ['운영', '멤버 사이와 맞는 연습', sec, short, unit], { min: lo, max: hi, integer });
  for (const [k, name] of [['crack', '갈등으로 보는 크랙'], ['battle', '경쟁으로 보는 경쟁심'], ['far', '서먹하다고 보는 값'], ['close', '호흡이 맞다고 보는 값']]) tieN(['worldPair', 'at', 'value', k], '사이를 나누는 기준', name, k === 'far' ? '점 미만' : '점 이상', 0, 100);
  for (const [k, name] of Object.entries(TIES)) tieN(['worldPair', 'growth', 'value', k], '함께 연습할 때 성장 배율', name, '', 0.5, 1.5, false);
  tieN(['worldPair', 'days', 'value', 'mended'], '남는 기간', '갈등을 푼 뒤', '일', 0, 60); tieN(['worldPair', 'days', 'value', 'spar'], '남는 기간', '겨룬 뒤', '일', 0, 60);
  tieN(['worldPair', 'center', 'value', 'battle'], '센터 회의', '주력이 같은 멤버의 경쟁심', '점', 0, 30); tieN(['worldPair', 'center', 'value', 'crack'], '센터 회의', '같은 센터가 이어질 때 크랙', '점', 0, 30); tieN(['worldPair', 'mail', 'value'], '남는 기간', '평가 전에 알리는 메일', '일 전', 1, 20);
  for (const [k, name] of [['grow', '맞는 훈련의 성장 배율'], ['stamina', '맞는 훈련의 체력 소모 배율'], ['center', '현장에서 센터의 성장 배율'], ['others', '현장에서 다른 멤버의 성장 배율']]) tieN(['worldFit', k, 'value'], '맞는 연습', name, '', 0.5, 1.5, false);
  tieN(['worldFit', 'learn', 'value'], '맞는 연습', '트레이너가 알려 주기까지 마친 횟수', '번', 1, 30);
  // 다른 회사 네 팀의 한 주(4단계): 주기 · 습관 · 순위 점수 · 우리 대응의 값
  const ACT4 = { train: '연습한 주', promo: '홍보한 주', rest: '쉰 주', come: '새 노래 활동 주' }, V3 = { skill: '실력', fame: '인지도', tired: '피로' }, dec = (at, sec, short, unit, lo, hi) => add(RU, ['worldRival', ...at], `${sec} · ${short}`, ['운영', '다른 회사 팀', sec, short, unit], { min: lo, max: hi, integer: false });
  for (const k in V3) dec(['start', 'value', k], '팀의 한 주', `시작할 때 ${V3[k]}`, '점', 0, 100);
  for (const [a, name] of Object.entries(ACT4)) for (const k in V3) dec(['week', 'value', a, k], '팀의 한 주', `${name} · ${V3[k]}`, '점', -60, 40);
  dec(['rest', 'value', 'at'], '팀의 한 주', '쉬기 시작하는 피로', '점 이상', 1, 100); dec(['rest', 'value', 'max'], '팀의 한 주', '새 노래 활동 중에도 쉬는 피로', '점 이상', 1, 100);
  const int = (at, sec, short, unit, lo, hi) => add(RU, at, `${sec} · ${short}`, ['운영', '다른 회사 팀', sec, short, unit], { min: lo, max: hi, integer: true });
  const HABIT = [['weeks', '새 노래 활동 기간', '주', 1, 12], ['min', '다음 새 노래까지 가장 짧게', '주', 4, 52], ['max', '다음 새 노래까지 가장 길게', '주', 4, 52]], team = (at, name, unit, lo, hi) => int(['worldRival', ...at], '새 노래 주기', name, unit, lo, hi);
  for (const [k, name, unit, lo, hi] of [...HABIT, ['notice', '미리 알리는 때', '주 전', 1, 4]]) team(['comeback', 'value', k], `NHF · ${name}`, unit, lo, hi);
  for (const g of Object.keys(rules.worldRival.groups.value)) { const n = { r4: 'ALT+1', r6: '런 온 레드', r2: '±0' }[g] ?? g; team(['groups', 'value', g, 'first'], `${n} · 첫 새 노래`, '주 뒤', 0, 51); for (const [k, name, unit, lo, hi] of HABIT) team(['groups', 'value', g, k], `${n} · ${name}`, unit, lo, hi); dec(['groups', 'value', g, 'promo'], '새 노래 주기', `${n} · 활동하지 않는 주에 홍보할 확률`, '(1이면 언제나)', 0, 1); }
  for (const [k, name, lo, hi] of [['base', 'NHF 시작 점수', 0, 400], ['growth', '자란 만큼 더하는 비율', 0, 5], ['come', 'NHF 새 노래 활동 주 배율', 0.1, 3], ['off', 'NHF 다른 주 배율', 0.1, 3], ['tired', '지친 주 배율', 0.1, 3]]) dec(['score', 'value', k], '순위 점수', name, '', lo, hi);
  dec(['promoScore', 'value'], '순위 점수', '세 팀이 홍보만 하는 주 배율', '', 0.1, 3);
  for (const [k, name] of Object.entries({ collab: '합동 챌린지', own: '우리 팀 라이브', focus: '무대만 준비' })) { dec(['push', 'value', k], '우리 팀의 대응', `${name} · 그 주 순위 점수 배율`, '', 0.5, 2); for (const [a, n] of [['stamina', '올린 멤버 체력'], ['popularity', '그룹 인기'], ['fandom', '그룹 팬덤']]) int(['worldRival', 'cost', 'value', k, a], '우리 팀의 대응', `${name} · ${n}`, '점', -30, 30); }
  dec(['collab', 'value', 'fame'], '우리 팀의 대응', '합동 챌린지로 오르는 NHF 인지도', '점', 0, 30); dec(['collab', 'value', 'tired'], '우리 팀의 대응', '합동 챌린지로 오르는 NHF 피로', '점', 0, 50);
  for (const i of rules.worldRival.teaser.value.keys()) int(['worldRival', 'teaser', 'value', i], '새 노래 주기', `NHF · 데뷔 전 소식 ${i + 1}`, '주 뒤', 0, 6);
  got('worldStory', 'effects', '개인 목표의 효과', { clash: '갈등', help1: '첫째 도움', help2: '둘째 도움', result: '결과', recall: '회상' });
  outsideFields(add);
  workFields(add);
  endingFields(add);
  return out;
}
/** [{ id, file, at, label, type, min, max, integer, options, conditions, locked, tab, page, sec, short, unit, hint }] */
export function fields() {
  const base = snapshot(GAME).fields.map(({ group, value, ...f }) => {
    const file = realFile(f.file), whole = JSON.parse(read(file)), at = []; let o = whole;
    for (const k of f.path) { const key = Array.isArray(o) ? +k : k; at.push(key); o = o[key]; }
    if (o !== value) throw Error(`칸과 원본의 값이 다름: ${f.id}`);
    return { ...f, file, at, spot: place({ ...f, group }) };
  });
  const seen = new Set();
  return [...base, ...more()].map(({ spot: [tab, page, sec, short, unit, hint], ...f }) => {
    const k = f.file + JSON.stringify(f.at); if (seen.has(k)) throw Error(`같은 원본을 두 칸이 고침: ${k}`); seen.add(k);
    return { ...f, tab, page, sec, short: short ?? f.label, unit: unit || undefined, hint };
  });
}
/** 지금 원본의 값이 범위와 조건에 맞는가(build --check). 저장한 파일을 넣은 뒤에도 이것이 돈다 */
export function fieldProblems(list = fields(), get = (f) => pick(f.file.startsWith('config/') ? JSON.parse(read(f.file)) : data(f.file.slice(5, -5)), f.at)) {
  const all = list.map((f) => ({ ...f, value: get(f) })), out = [];
  for (const f of all) try { if (f.type === 'pick') { if (!f.options.some(([k]) => k === f.value)) throw Error(`${f.label} · 고를 수 없는 값`); } else validate(f, f.value); } catch (e) { out.push(`game/${f.file}　${e.message}`); }
  try { checkRelations(all, new Map()); } catch (e) { out.push(`데이터베이스　${e.message}`); }
  return out;
}

/** 관계 화면이 쓰는 것: 플레이어블 전원과, 홈에서 하는 말이 적힌 코드의 자리(인물마다 셋) */
export function cast() {
  const HOME = 'src/ui/home-room.ts', code = read(HOME), from = code.indexOf('const remarks'), to = code.indexOf('};', from), first = data('member-types'), say = {};
  const texts = codeTexts(HOME, code).map((x, i) => ({ ...x, i })).filter((x) => x.start > from && x.start < to), ids = [...code.slice(from, to).matchAll(/^\s*(T\d\d):\[/gm)].map((m) => m[1]);
  if (!ids.length || texts.length !== ids.length * 3) throw Error('home-room.ts의 홈 말(remarks)을 인물마다 셋으로 읽지 못함');
  ids.forEach((id, i) => { say[id] = texts.slice(i * 3, i * 3 + 3).map((x) => x.i); });
  const miss = people.filter((m) => !(m.id in first.members)).map((m) => m.name);
  if (miss.length) throw Error(`member-types.json에 성격이 없는 인물: ${miss.join(', ')}`);
  return { home: HOME, say, types: first.status !== '초안', all: people.map((m) => ({ id: m.id, name: m.name, first: ids.includes(m.id) })) };
}

const RELS = ['골든 듀오', '소울메이트', '라이벌', '비즈니스'];
/** 성격으로 고르는 공통 글(pair-common)과 인물마다의 홈 말(home-lines)의 모양. 틀리면 게임이 못 읽는다 */
export function commonProblems(types = data('member-types'), pairs = data('pair-common'), home = data('home-lines')) {
  const out = [], ids = types.types.map((t) => t.id), seen = new Set(), text = (t) => typeof t === 'string' && !!t.trim();
  if (new Set(ids).size !== ids.length) out.push('member-types.json　겹친 성격 id');
  for (const [m, t] of Object.entries(types.members)) if (!ids.includes(t)) out.push(`member-types.json　${m}의 성격 「${t}」이 목록에 없음`);
  for (const p of pairs) {
    const bad = (why) => out.push(`pair-common.json　${p.id ?? '이름 없는 장면'}　${why}`);
    if (!p.id || seen.has(p.id)) bad('id가 없거나 겹침'); seen.add(p.id);
    const [a, b] = (p.types ?? []).map((t) => ids.indexOf(t));
    if (p.types?.length !== 2 || a < 0 || b < 0 || a > b) bad('성격 둘을 member-types.json의 차례대로 적어야 함');
    if (!RELS.includes(p.rel)) bad(`모르는 관계 ${p.rel}`);
    if (!p.lines?.length) bad('줄이 없음');
    for (const l of p.lines ?? []) {
      if (['A', 'B'].includes(l.who) ? !text(l.casual) || !text(l.polite) : !['', '나'].includes(l.who) || !text(l.text)) bad(`줄의 모양이 다름: ${JSON.stringify(l).slice(0, 60)}`);
      for (const t of [l.text, l.casual, l.polite]) if (t && /\{(?!A부름\}|B부름\}|A\}|B\})/.test(t)) bad(`모르는 { } 칸: ${t}`);
    }
  }
  for (const { id } of people) if (home[id]?.length !== 5 || !home[id].every((t) => typeof t === 'string')) out.push(`home-lines.json　${id}　단계마다 한 줄씩 다섯 칸이어야 함`);
  return out;
}

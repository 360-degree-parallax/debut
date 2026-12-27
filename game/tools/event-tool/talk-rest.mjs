// 내가 먼저 연락하기 · 대표가 던지는 말
// ── 내가 먼저 연락하기 5
import { data, core } from './load.mjs';
import { NAME, IDS, given, at, T, all } from './names.mjs';
import { put, R, txt, say, reward, eff } from './talk-lib.mjs';

const chat = data('chat'), LS = core.link_scenes, F = chat.first, per = R.chat.first?.perDay ?? 2;
const WHEN = { hi: '아무 때나', praise: '요즘 실력이 오르거나 연습을 지켜봤을 때', yesterday: '어제 함께한 일이 있을 때', plan: '이번 주 일정에 그 멤버가 있을 때', status_ask: '상태 메시지가 오늘 바뀌었을 때' };
// 실제로 나가는 말은 게임 함수(firstText)에 물어봄. 그날 일이 있으면 그 일 이름이 들어감
const Q = core.chat.firstText, st0 = { day: 40, opening: { flow: 'fixed4' }, members: [{ id: 'T01', name: 'X그 멤버' }], company: { name: '' }, group: { name: '' }, processed: [] };
const opener = (k) => { const g = (src) => txt(Q(st0, 'T01', k, src)).replace(/X그 멤버/g, '그 멤버').replace(/개인 연습( 배분)?/g, '「함께한 일정」'), a = g('x'), b = k === 'plan' ? g('plan:1:T01:train_solo') : g('d39:train_solo.solo:T01:0'); return a === b ? [['나', a]] : [['나', b, '함께한 일정이 있을 때'], ['나', a, '그 밖의 날']]; };
const MOOD = [['good', T('경계심이 높지 않고 지치지 않음'), 'firstWords'], ['flat', T('멘탈이나 체력이 낮음'), 'tired'], ['cool', T('경계심이 높음'), 'guarded']];
F.kinds.filter((k) => k.id !== 'call').forEach((k, i) => {
  const ask = k.id === 'status_ask', MA = chat.memberAsk, line = (m, l) => l.map((x) => [...x, `${given(m)}에게 보냄`]);
  const beats = [{ id: 'main', lines: opener(k.id) }];
  if (ask) {
    beats.push({ id: 'normal', cond: T('털어놓을 이야기가 없는 날'), lines: IDS.flatMap((m) => MA.normal[m].flatMap((x) => line(m, say(NAME[m], x.text)))) }, { id: 'blocked', cond: T('경계심이 높음'), lines: IDS.flatMap((m) => line(m, say(NAME[m], MA.blocked[m].text))) });
    for (const [m, f] of Object.entries(MA.blockedFollow)) beats.push({ id: 'after-' + m, wait: '그날 밤', cond: all([T(`${given(m)}에게 물었다가 막힘`), T(`상태 메시지 이야기 ${f.stage}번째 단계`, at('STATUS/ma:' + m))]), lines: say(NAME[m], f.text.text) });
  } else for (const [mood, c, tab] of MOOD) beats.push({ id: mood, cond: c, lines: LS.$order.flatMap((m, j) => line(m, say(NAME[m], LS['$' + tab][k.id][j]))) });
  const g = ['그 멤버'];
const paid = reward({ key: 'first:' + k.id, label: k.label, kind: 'first', topic: k.id, eff: k.eff }, g), mood = eff(k.eff, g), got = [...paid, ...mood].join(' · ');
  if (got) { beats[1].lines.push(['결과', got]); if (!ask) beats[2].lines.push(['결과', got]); }
  if (ask) beats[2].lines.push(['결과', '변화 없음']); else { const l = [...paid, ...mood.map((x) => x + ' (절반만)')].join(' · '); if (l) beats[3].lines.push(['결과', l]); }
  put({ id: 'FIRST-TALK/' + k.id, area: 'LINK', lane: '공용', sub: '먼저 연락하기', order: i, title: k.label, kind: 'LINK', when: `하루 ${per}번까지 · ${WHEN[k.id]}`, who: IDS.slice(), cond: ask ? T('바뀐 상태 메시지를 프로필에서 봄') : undefined, beats, src: 'game/data/chat.json' });
});

// ── 대표가 던지는 말
const SG = data('signpost'), D = data('dorm'), RS = R.signpost, ceo = (id, order, title, when, cond, beats, src, day) => put({ id: 'CEO/' + id, area: 'LINK', lane: '공용', sub: '대표가 보낸 톡', order, title, kind: 'LINK', when, day, who: ['대표'], cond, beats, src });
ceo('forecast', 1, '이대로면 데뷔 평가 인기가 모자랄 때', `그런 날이 ${RS.ceoDown.days}일 이어진 밤`, T('데뷔 평가까지 인기가 모자랄 것 같음'), [{ id: 'main', lines: say('대표', SG.ceo.down) }], 'game/data/signpost.json');
ceo('saving', 2, '다음엔 크게 가 보자', '첫 콘셉트 회의가 끝난 뒤', T('첫 콘셉트 회의를 마침'), [{ id: 'told', lines: say('대표', SG.ceo.big) }, { id: 'full', wait: '돈을 다 모은 밤', cond: T('모으기로 한 돈이 통장에 참'), lines: say('대표', SG.ceo.barFull) }], 'game/data/signpost.json');
ceo('dorm', 3, '숙소를 옮겨야 할 때', '월말 정산 뒤 밤', T('숙소 유지비를 못 냄'), [{ id: 'main', lines: [].concat(D.dorm.drop.ceo).map((x, i, l) => ['대표', txt(x), ...(l.length > 1 ? ['이 가운데 하나가 옴'] : [])]) }], 'game/data/dorm.json');

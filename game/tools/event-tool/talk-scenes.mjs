// LINK: 일한 날의 단톡 30 · 둘째 주 단톡 6 · 혼자 연습한 날의 톡 13 (link-scenes.ts에 글이 있음)
import { core } from './load.mjs';
import { NAME, at, T } from './names.mjs';
import { put, R, txt, cut, task, reward } from './talk-lib.mjs';

const S = core.link_scenes, SRC = 'game/src/core/link-scenes.ts';
const K = { 태: 'T02', 승: 'T01', 도: 'T03', 준: 'T20' }, W = (k) => NAME[K[k]];
const say = (s) => s.split('|').map((x) => [W(x[0]), txt(x.slice(1))]);
const me = (k, s) => s.split('|').map((x) => [W(k), txt(x)]);
const tasks = (s) => [...new Set(s.split(' ').map((t) => ({ act_live: '생방송' })[t] ?? task(t)))].join(' · ');
const KIND = { practice_group: '팀 연습한 날', field_shoot: '촬영한 날', rest_dorm: '쉬거나 같이 먹은 날' };
S.stories.forEach((r, i) => {
  const [id, ts, group, who, q, a, b] = r, ev = 'TALK/' + id;
  const people = [...new Set([...group.split('|').map((x) => K[x[0]]), ...(who ? [K[who]] : []), ...[a, b].filter(Boolean).map((x) => K[x[2]])])].sort();
  const fx = (x, j) => reward({ key: `scene:${id}:aside:0:r${j}`, label: x[0], kind: 'member', trig: 'slot', topic: 'edit', tone: 'warm' }, [K[who]]);
  put({ id: ev, area: 'LINK', lane: '단톡', sub: KIND[ts.split(' ')[0]] ?? '일한 날', order: i, title: cut(group.split('|')[0].slice(1), 28), kind: '단톡', when: id === 'tag' ? 'DAY 8부터 일이 끝난 뒤' : 'DAY 3부터 일이 끝난 뒤', day: [id === 'tag' ? 7 : 2, null], who: people, cond: T(`그날 함께 ${tasks(ts)}`),
    beats: [{ id: 'main', kind: '단톡', lines: say(group) }, ...(who ? [{ id: 'aside', kind: 'LINK', lines: me(who, q), ask: [a, b].map((x, j) => ({ id: 'r' + j, label: x[0], fx: fx(x, j), lines: me(who, x[1]) })) },
      ...[a, b].map((x, j) => ({ id: 'result' + j, kind: '단톡', cond: T(`“${cut(x[0])}” 고름`, at(ev, 'r' + j, 'aside')), lines: me(x[2], x[3]) }))] : [])], src: SRC });
});
const NOTE = { g_p1_practice_video: 1, g_chores: 1 };
S.$secondWeek.forEach((r, i) => {
  const [id, group, ...as] = r, ev = 'WEEK2/' + id, G = group.split('|');
  const note = NOTE[id] && S.introNote({ members: [{ id: 'T01' }, { id: 'T02' }, { id: 'T03' }, { id: 'T20' }] }, { count: 0, quota: 9, closed: {}, threads: [], seq: 0, used: {} }, { tpl: id, at: 0, id }, () => 0);
  put({ id: ev, area: 'LINK', lane: '단톡', sub: '둘째 주 아침', order: i, title: cut(G[0].slice(1), 28), kind: '단톡', when: `DAY ${8 + i} 아침`, day: [7 + i, 7 + i], who: [...new Set([...G.map((x) => K[x[0]]), ...as.map((x) => K[x[0]])])].sort(), cond: T('첫 팀 네 명이 모두 있고 데뷔 전'),
    beats: [{ id: 'main', kind: '단톡', lines: say(group) }, ...(note ? [{ id: 'note', kind: 'LINK', wait: '같은 날', lines: note.lines.map((l) => [NAME[l.from], txt(l.text)]) }] : []),
      ...as.map((x, j) => ({ id: 'aside' + j, kind: 'LINK', wait: `게임을 쉬었다 돌아왔을 때(실제 ${R.returnLoop.dmMinHours}~${R.returnLoop.dmMaxHours}시간)`, cond: T('둘 가운데 한 사람에게서만 옴'), lines: me(x[0], x[2]), ask: [['a', x[3], x[4]], ['b', x[5], x[6]]].map(([k, l, s]) => ({ id: k, label: l, fx: [`실제 ${R.returnLoop.fastReplyHours}시간 안에 답하면 ${W(x[0])} 호감도 +${R.returnLoop.fastBonusChemi}`], lines: me(x[0], s) })) }))], src: SRC });
});
S.$privateScenes.forEach((r, i) => {
  const [id, k, t, q, a, b] = r, ev = 'TALK/' + id;
  put({ id: ev, area: 'LINK', lane: W(k), sub: '연습한 날의 톡', order: i, title: cut(q.split('|')[0], 28), kind: 'LINK', when: 'DAY 3부터 일이 끝난 뒤', day: [2, null], who: [K[k]], cond: T(`그날 ${W(k)} ${task(t)}`),
    beats: [{ id: 'main', lines: me(k, q), ask: [a, b].map((x, j) => ({ id: 'r' + j, label: x[0], fx: reward({ key: `scene:${id}:0:r${j}`, label: x[0], kind: 'member', trig: 'slot', topic: 'practice', tone: 'warm' }, [K[k]]), lines: me(k, x[1]) })) },
      ...[a, b].map((x, j) => ({ id: 'next' + j, wait: '하루 뒤', cond: T(`“${cut(x[0])}” 고름`, at(ev, 'r' + j, 'main')), lines: me(k, x[2]) }))], src: SRC });
});

// 다른 회사 네 팀의 한 주(4단계). 공개된 기사 · 노바 레이블 글 · 공식 글로 하는 순위 대응. 원고는 world-rival
import { vn } from './val.mjs';
import { data } from './load.mjs';
import { IDS, at, T, all, num } from './names.mjs';
import { put, R, txt } from './talk-lib.mjs';

const x = data('world-rival'), W = R.worldRival, SRC = 'game/data/world-rival.json';
const groups = data('first-cast').rivalPlan.groups, nova = groups.find((g) => g.id === 'nova');
const fillN = (s) => txt(s, { 라이벌: nova.name });
const base = (order, sub) => ({ area: 'PULSE', lane: '기사와 소문', sub, order, src: SRC });
const debuted = T('데뷔함', at('EVAL/debut')), when = (t) => `${t} · 밤 정산 뒤`;
const OURS = '라이벌 소식', C = W.comeback;
put({ id: 'RIVAL/teaser', ...base(0, OURS), title: `${nova.name} 데뷔 전 연습 영상`, kind: '알림', when: when(`${W.teaser.map((w) => w + 1).join(' · ')}주차가 되기 전날`), who: [], beats: [{ id: 'main', lines: [['기사', fillN(x.news.teaser)]] }] });
for (const [i, [k, title, at_]] of [['soon', '새 노래 예고', `새 노래 ${C.notice}주 전`], ['come', '새 노래 발매', `${C.min}~${C.max}주마다`], ['tired', '한 주 쉬어 감', `라이벌 피로 ${W.rest.at} 이상`]].entries())
  put({ id: 'RIVAL/' + k, ...base(1 + i, OURS), title: `${nova.name} ${title}`, kind: '알림', when: when(at_), who: [], cond: debuted, beats: [{ id: 'main', lines: [['기사', fillN(x.news[k])], [x.label.name, fillN(x.label[k]), 'PULSE 글 줄에서는 이 계정의 글로']] }] });
for (const [i, g] of groups.filter((g) => x.groups[g.id]).entries()) {
  const c = x.groups[g.id], h = W.groups[g.id];
  put({ id: 'RIVAL/' + g.id, ...base(4 + i, OURS), title: `${g.name} 새 노래 발매`, kind: '알림', when: when(`${h.min}~${h.max}주마다`), who: [], cond: debuted,
    beats: [{ id: 'main', cond: T('우리 팀이 활동을 쉬는 주'), lines: c.come.map((l, n) => ['기사', txt(l), n ? '다음 발매 때' : '']).map((l) => (l[2] ? l : l.slice(0, 2))) }, { id: 'same', cond: T('우리 팀도 활동 중인 주'), lines: [['기사', txt(c.same)]] }] });
}
const fx = (k) => { const c = W.cost[k]; return [`이번 주 순위 점수 +${Math.round((W.push[k] - 1) * 100)}%`, ...(c.popularity ? [vn(`그룹 인기 ${num(c.popularity)}`, '', 'popularity', c.popularity)] : []), ...(c.fandom ? [vn(`그룹 팬덤 ${num(c.fandom)}`, '', 'fandom', c.fandom)] : []), vn(`그 멤버 체력 ${num(c.stamina)}`, 'each', 'stamina', c.stamina)]; };
const KEYS = ['collab', 'own', 'focus'];
put({ id: 'PULSE/rival', area: 'PULSE', lane: '팀 공식', sub: '하루 한 번 고르는 공식 글', order: 90, src: SRC, title: '공식 글로 순위 대응', kind: 'PULSE', when: '저녁 · 활동 중에는 순위가 나오는 주마다 한 번', who: IDS, cond: all(debuted, T('저녁을 아직 안 씀')),
  beats: [{ id: 'pick', ask: KEYS.map((k) => ({ id: k, label: fillN(x.post[k].name), lines: [['{그룹} 공식', fillN(x.post[k].text)]], fx: fx(k) })), lines: [] },
    ...KEYS.flatMap((k) => [['up', '순위가 오름'], ['down', '순위가 그대로거나 내림']].map(([r, t]) => ({ id: `${k}-${r}`, wait: '그 주 순위가 나온 밤', kind: '결과', cond: all(T(`「${fillN(x.post[k].name)}」 올림`, at('PULSE/rival', k, 'pick')), T(t)), lines: [['기사', fillN(x.move[k][r])]] })))] });

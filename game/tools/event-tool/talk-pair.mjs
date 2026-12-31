// 멤버 사이와 맞는 연습(5단계): 평가 전 트레이너 메일, 맞는 연습을 알게 된 날의 메일. 원고는 world-pair
import { data } from './load.mjs';
import { IDS, T } from './names.mjs';
import { put, R, txt, cut } from './talk-lib.mjs';

const x = data('world-pair'), P = R.worldPair, F = R.worldFit, SRC = 'game/data/world-pair.json';
const base = { area: '돌발', lane: '트레이너', src: SRC, kind: '메일' };
const TIE = { crack: ['갈등이 깊은 둘', `둘의 크랙 ${P.at.crack} 이상`], battle: ['파트를 두고 겨루는 둘', `둘의 경쟁심 ${P.at.battle} 이상`], far: ['가장 서먹한 둘', `콤비에서 크랙 절반을 뺀 값이 ${P.at.far} 미만`] };
for (const [i, [k, line]] of Object.entries(x.mail).entries())
  put({ id: 'TIE/' + k, ...base, sub: '평가 전에 걱정되는 둘', order: i, title: TIE[k][0], who: IDS, when: `데뷔 전 월말 평가 ${P.mail}일 전 밤 · 가장 걱정되는 한 쌍만`, cond: T(TIE[k][1]), beats: [{ id: 'main', lines: [['트레이너', txt(line).replace(/^트레이너: /, '')]] }] });
for (const [i, [k, line]] of Object.entries(x.fit).entries()) {
  const who = IDS.filter((id) => F.style[id] === k);
  put({ id: 'FIT/' + ['개인', '단체', '현장'].indexOf(k), ...base, sub: '맞는 연습', order: 10 + i, title: cut(x.fitLine[k]), who, when: `맞는 훈련을 ${F.learn}번 마친 날`, beats: [{ id: 'main', lines: [['트레이너', txt(line).replace(/^트레이너: /, '')], ['활동 이력', x.fitLine[k]], ['활동 이력', x.fitEffect.replace('{n}', Math.round((F.grow - 1) * 100)).replace('{rest}', Math.round((1 - F.stamina) * 100))]] }] });
}

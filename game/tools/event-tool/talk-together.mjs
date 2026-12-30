// LINK: 내가 잡은 약속 · 데려다주기 · 대표의 질문 · 지난 약속과 비밀 · 개인 목표(2단계). 원고는 world-ask · world-memo · world-story
import { vn } from './val.mjs';
import { data } from './load.mjs';
import { NAME, IDS, given, jo, num, at, T, N, all } from './names.mjs';
import { put, R, who, txt, cut, say, waitKo } from './talk-lib.mjs';

const ask = data('world-ask'), memo = data('world-memo'), goal = data('world-story').members, A = R.worldAsk, M = R.worldMemo, S = R.worldStory;
const AX = { chemi: '호감도', rapport: '신뢰도', guard: '경계심', stamina: '체력', mental: '멘탈', motivation: '의욕' };
const fx = (m, g) => Object.entries(g ?? {}).map(([k, n]) => vn(`${NAME[m]} ${AX[k]} ${num(n)}`, m, k, n));
const base = (m, sub, order, src) => ({ area: 'LINK', lane: NAME[m], sub, order, kind: 'LINK', who: [m], src: `game/data/${src}.json` });
const talk = (m, lines) => lines.map((x) => { const f = /^(\S+): (.*)$/s.exec(x); return f ? [who(f[1]) === f[1] && f[1] !== '나' ? f[1] : who(f[1]), txt(f[2])] : ['', txt(x)]; });
const SUB = '약속과 비밀', P = { id: 'promise', label: txt(ask.choices.promise) };
for (const m of IDS) {
  const x = ask.members[m], n = given(m), keep = T(`${jo(n, '과/와')} 따로 만나 고민을 들음`, at('VOW/due-' + m, 'keep', 'main'));
  const promise = { ...P, lines: say(NAME[m], x.promise) }, later = (t) => ({ id: 'later', label: txt(t) });
  put({ id: 'VOW/weary-' + m, ...base(m, SUB, 0, 'world-ask'), title: cut(x.weary.lines[0].replace('매니저님 ', ''), 28), when: `체력 ${A.when.stamina} 미만인 밤 · 팀에서 ${A.when.weary}일에 한 번`, cond: all([T(`${n} 체력 ${A.when.stamina} 미만`), N(`${jo(n, '과/와')} 잡아 둔 약속이 있음`)]),
    beats: [{ id: 'main', lines: say(NAME[m], x.weary.lines), ask: [{ id: 'care', label: txt(x.weary.say), lines: say(NAME[m], x.weary.care), fx: [vn(`${NAME[m]} 체력 +20`, m, 'stamina', 20)] }, promise, later(ask.later)] }] });
  put({ id: 'VOW/due-' + m, ...base(m, SUB, 1, 'world-ask'), title: cut(x.due.lines[0].replace('매니저님 ', ''), 28), when: `약속한 날 ${A.when.due}일 전 밤부터`, cond: T('「사흘 안에 따로 시간 낼게」를 고름', at('VOW/weary-' + m, 'promise', 'main')),
    beats: [{ id: 'main', lines: say(NAME[m], x.due.lines), ask: [{ id: 'keep', label: txt(ask.choices.keep), lines: say(NAME[m], x.due.keep), fx: fx(m, A.effects.keep) }, { id: 'move', label: txt(ask.choices.move), lines: say(NAME[m], x.due.move) }, later(ask.later)] },
      { id: 'broken', cond: N('약속한 날까지 만남', at('VOW/due-' + m, 'keep', 'main')), lines: [['결과', fx(m, A.effects.broken).join(' · ')]] }] });
  put({ id: 'VOW/boss-' + m, ...base(m, SUB, 2, 'world-ask'), title: `대표가 ${n} 일을 물은 밤`, when: `비밀을 들은 지 ${A.when.boss}일 뒤 밤`, cond: keep,
    beats: [{ id: 'main', lines: say('대표', ask.boss.lines[m]), ask: ['hold', 'tell'].map((k) => ({ id: k, label: txt(ask.boss[k].label), lines: say('대표', ask.boss[k].reply), fx: k === 'tell' ? fx(m, A.effects.leak) : undefined })) }] });
  const KIND = { kept: ['약속을 지킴', at('VOW/due-' + m, 'keep', 'main')], secret: [`비밀을 14일 지킴`, at('VOW/due-' + m, 'keep', 'main')], broken: ['약속을 어김', at('VOW/due-' + m, null, 'broken')], leak: ['대표에게 비밀을 말함', at('VOW/boss-' + m, 'tell', 'main')] };
  const SITE = { eve: ['평가 전날 밤에 온 톡', `평가 ${M.when.eve}일 전부터`], absence: ['연습에 빠진 뒤 온 톡', '연습 불참이 되풀이된 밤'], goal: ['하던 일이 막힌 밤', '개인 목표의 갈등을 본 뒤'], quiet: ['별일 없는 밤에 온 톡', `좋은 일은 ${M.when.quiet}일, 어긴 일은 ${M.when.sore}일 뒤`] };
  Object.entries(SITE).forEach(([site, [title, when]], i) => put({ id: `MEMO/${site}-${m}`, ...base(m, SUB, 3 + i, 'world-memo'), title: `${n} · ${title}`, when,
    beats: Object.entries(KIND).map(([k, [t, from]]) => ({ id: k, cond: T(t, from), lines: say(NAME[m], memo.open[site][k][m]), ask: [{ id: 'yes', label: txt(memo.answer[k][m].label), lines: say(NAME[m], memo.answer[k][m].reply), fx: fx(m, M.gains[k]) }, later(memo.later)] })) }));
  put({ id: 'MEMO/mend-' + m, ...base(m, SUB, 8, 'world-memo'), title: `${n} · 서운함이 풀린 밤`, when: `사과한 지 ${M.when.mend}일 뒤`, cond: T('비밀을 말한 일을 사과함', at('MEMO/quiet-' + m, 'yes', 'leak')), beats: [{ id: 'main', lines: [...say(NAME[m], memo.mend[m]), ['결과', fx(m, M.gains.mend).join(' · ')]] }] });
  // 개인 목표: 일곱 장. 넷째 장부터 고른 길마다 다르다
  const g = goal[m], ev = 'DREAM/' + m, W = S.days, G = ['라이브 독창|화음 편곡', '안무 제작|댄스 브레이크', '영상 연출|화보 기획', '작사|랩 합동 무대'][IDS.indexOf(m)].split('|');
  const come = data('world-story').come, opt = (id, label, lines, f) => ({ id, label: txt(label), lines: talk(m, lines), fx: f }), more = [promise, later(data('world-story').later)];
  const per = (id, day, link, make) => G.map((name, p) => ({ id: `${id}-${p + 1}`, wait: day, cond: T(`「${name}」 쪽을 고름`, at(ev, 'path' + (p + 1), 'choose')), lines: say(NAME[m], link(g.paths[p])), ask: [...make(g.paths[p], p), ...more] }));
  put({ id: ev, ...base(m, '개인 목표', 0, 'world-story'), title: `${n}의 하고 싶은 일`, when: `${Math.floor(W[0] / 7) + 2}주차 밤부터 한 장씩`, day: [7, null], beats: [
    { id: 'hear', lines: say(NAME[m], g.hear.link), ask: [opt('hear', come, g.hear.scene), ...more] },
    { id: 'choose', wait: waitKo(S.gaps[1]), lines: say(NAME[m], g.choose.link), ask: [...G.map((name, p) => opt('path' + (p + 1), name + ' 쪽으로 해 보자.', g.paths[p].choose)), ...more] },
    ...per('finish', waitKo(S.gaps[2]), () => g.finishLink, (p) => [opt('finish', come, p.finish)]),
    ...per('clash', waitKo(S.gaps[3]), (p) => p.clash.link, (p) => [opt('clash', come, p.clash.scene, fx(m, S.effects.clash))]),
    ...per('help', waitKo(S.gaps[4]), (p) => p.help.link, (p) => p.help.options.map((o, i) => opt('help' + (i + 1), o.label, [...p.help.scene, ...o.scene], fx(m, S.effects['help' + (i + 1)])))),
    ...g.paths.flatMap((p, i) => p.help.options.map((o, h) => ({ id: `result-${i + 1}-${h + 1}`, wait: waitKo(S.gaps[5]), cond: T(`“${cut(o.label)}” 고름`, at(ev, 'help' + (h + 1), 'help-' + (i + 1))), lines: say(NAME[m], g.resultLink), ask: [opt('result', come, p.result[h], fx(m, S.effects.result)), ...more] }))),
    ...per('recall', `데뷔 ${W[6]}일 뒤`, () => g.recallLink, (p) => [opt('recall', come, p.recall, fx(m, S.effects.recall))])] });
}

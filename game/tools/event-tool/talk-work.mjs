// 되풀이되는 일반 업무(5단계): 지난 답에 따라 되돌아온 연락, 묶어서 처리한 일, 맡긴 일. 원고는 world-work
import { data } from './load.mjs';
import { IDS, at, T, any } from './names.mjs';
import { put, R, txt } from './talk-lib.mjs';

const x = data('world-work'), W = R.worldWork, SRC = 'game/data/world-work.json';
const INC = Object.fromEntries(data('incidents').incidents.map((d) => [d.id, d])), titleOf = (d) => d.title.replace(/^[^:]*: /, '');
const NEXT = { renew: '다시 정할 때', again: '풀리지 않아 되돌아왔을 때' };
for (const [i, [id, says]] of Object.entries(x.follow).entries()) {
  const d = INC[id], map = W.follow[id], from = id === 'sasaeng' ? '멤버' : '';
  const why = (next) => any(Object.entries(map).filter(([, v]) => v === next).map(([k]) => {
    const [o, r] = k.split('.'), opt = d.options.find((y) => y.id === o);
    return k === 'auto' ? T('답하지 않고 지나감') : T(`「${opt.label}」 고름${r ? (r === 'good' ? '(성공)' : '(실패)') : ''}`, at('INC/' + id, o, 'main'));
  }));
  put({ id: 'WORK/' + id, area: '돌발', lane: '되돌아온 연락', sub: '지난 답에 따라', order: i, src: SRC, title: `${titleOf(d)} · 다음 연락`, kind: { dm: 'LINK', mail: '메일' }[d.channel] ?? '장면', who: d.side === '회사' ? [] : IDS,
    when: `같은 일이 ${W.memory}일 안에 다시 올 때 · 잘 풀렸으면 ${W.rest[id]}일 동안 오지 않음`,
    beats: Object.entries(says).map(([next, line], n) => ({ id: n ? next : 'main', cond: why(next), lines: [[from, txt(line), NEXT[next]]] })) });
}
put({ id: 'WORK/bundle', area: '돌발', lane: '되돌아온 연락', sub: '묶어서 처리한 일', order: 20, src: SRC, title: '묶어서 처리한 일의 이름', kind: '알림', who: [], when: `같은 종류가 ${W.limit.bundle}일 안에 또 오면 열지 않고 「할 일과 기록」의 맡긴 일에 한 줄로`,
  beats: [{ id: 'main', lines: Object.entries(x.digest).map(([id, line]) => ['처리 내역', txt(line), titleOf(INC[id])]) }] });
const e = x.entrust;
put({ id: 'WORK/entrust', area: '돌발', lane: '되돌아온 연락', sub: '맡긴 일', order: 21, src: SRC, title: '맡긴 일 화면의 글', kind: '알림', who: [], when: '「할 일과 기록」의 맡긴 일을 열 때',
  beats: [{ id: 'main', lines: [['칸 이름', e.tab], ['맡길 일', e.letters[0]], ['설명', e.letters[1]], ['맡길 일', e.posts[0]], ['설명', e.posts[1]], ['켰을 때', e.on], ['껐을 때', e.off], ['안내', e.keep], ['제목', e.done], ['빈 화면', e.none]] }] });

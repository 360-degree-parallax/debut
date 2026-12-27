// 월말 평가 두 번과 데뷔 평가
import { vn } from './val.mjs';
import { data, core } from './load.mjs';
import { NAME, IDS, jo, at, T, N, all, any } from './names.mjs';
import { R, OTHER, seen, ans, base, line, note, put } from './main-lib.mjs';

const E = data('morning').eval, EM = E.month, SAY = data('studio').exam, ROAD = data('road'), PR = data('pressure').evalStage, L = data('opening').lines, O = R.opening, scale = R.studio.pointScale;
const pt = (n) => Math.round(n * scale).toLocaleString('ko-KR'), near = O.drill.closeMargin * scale, mood = (m) => [vn(`${NAME[m]} 의욕 +${O.evalFirst.motivation}`, m, 'motivation', O.evalFirst.motivation)], INC = (id, a) => ans('INC/' + id, a);
const CLOSE = `기준과 ${near}점 안쪽 차이`, WIDE = `기준과 ${near}점 넘게 차이 남`, [one, two, debut] = O.checkpoints;

/** 평가 결과 뒤에 이어지는 대표의 한마디: 처음 여덟 주의 돌발에서 고른 답을 기억한다. 한 번에 한 마디만 나온다 */
const planned = T('기획이 잘 통과됨'), ok = any(all(INC('duo_request', 'plan'), planned), INC('duo_request', 'pass_up'), all(ans('DOOR/offer', 'plan'), planned), ans('DOOR/offer', 'pass_up'));
const clips = [...OTHER.values()].filter((e) => /^CLIP\/T\d\d-T\d\d|^DOOR\/post/.test(e.id) && !e.old).flatMap((e) => e.beats.filter((b) => b.ask?.some((o) => o.id === 'post')).map((b) => T(`「${b.id === 'post' ? e.title : '그거 몇 화예요? · ' + b.cond.t.split(' · ')[1]}」 영상을 공식 계정에 올림`, at(e.id, 'post', b.id))));
if (clips.length < 6) throw Error('둘이 찍은 영상 ' + clips.length);
const MEMORY = [
  [{ story: { published: true, pair: 'x' } }, any(clips)],
  [{ story: { filmed: true, pair: 'x' } }, all(ok, T('둘이 영상을 찍고 아직 안 올림'))],
  [{ id: 'skip_practice', story: { returned: true } }, seen('LATER/attendance')],
  [{ id: 'settle_q', story: { prepared: true } }, all(INC('settle_q', 'audit'), T('내역 대조가 잘 됨'))],
  [{ chosen: 'reveal', story: { report: {} } }, INC('opinion_drop', 'reveal')],
  [{ id: 'birthday', chosen: 'party', story: {} }, INC('birthday', 'party')],
  [{ id: 'family_call', chosen: 'drive', story: {} }, INC('family_call', 'drive')],
  [{ story: { prepared: true, pair: 'x' } }, all(ok, T('둘의 영상을 아직 안 찍음'))],
].map(([p, c], i) => {
  const said = [true, false].map((pass) => { const s = structuredClone(base); s.day = 27; s.incidents = [{ status: 'done', day: 20, id: '', ...p, members: ['T01', 'T02'] }]; return core.first_team_stories.evaluationMemory(s, 27, pass); });
  if (!said[0] || !said[1]) throw Error('평가 기억 ' + i);
  return { id: 'memory-' + (i + 1), said, cond: all(c, T('지난 4주 사건 가운데 가장 최근 일')) };
});
const boss = (t) => [line('대표', t, /^표승재 씨/.test(t) ? '이름은 그 멤버로 바뀜' : undefined)];
/** 통과와 미달의 말. 멤버마다 다른 줄은 언제 나오는지 적는다 */
const verdict = (pass, who) => [note(pass ? E.pass : E.fail), line('대표', pass ? E.ceo.pass : E.ceo.fail, WIDE), line('대표', E.ceo.close, CLOSE), ...SAY.map((x) => line(NAME[x.id], x[pass ? 'pass' : 'fail'], who(NAME[x.id])))];

for (const [n, cp] of [one, two].entries()) {
  const avg = `팀 본업 평균이 기준 ${pt(cp.target)}점`, up = n ? '(팀워크나 라이브가 모자라면 기준이 더 올라감)' : '', result = (pass, more = '') => (pass ? T(`${avg} 이상${more}`) : N(`${avg}보다 낮음${more}`)), same = (m) => m.said[0] === m.said[1];
  put({ id: `EVAL/month${n + 1}`, area: '결산', lane: '월말', order: n ? 30 : 10, title: cp.name, kind: '결과', when: `${(cp.day + 1) / 7}주 일 아침`, day: [cp.day, cp.day], who: IDS, cond: n ? seen('EVAL/month1') : undefined, src: 'game/data/morning.json', beats: [
    { id: 'order', lines: [note(n ? EM.titleAgain : EM.title), note(EM.who)], ask: IDS.map((m) => ({ id: m, label: NAME[m], fx: mood(m) })) },
    ...(n ? [] : [{ id: 'cut', lines: [note(EM.lastCut)], ask: [{ id: 'four', label: EM.four }, { id: 'photo', label: '금요일에 남긴 사진 고르기', cond: T('금요일 퇴근길에 남긴 사진이 있음', at('BYE/lights')) }] }]),
    { id: 'pass', cond: result(true, up), lines: verdict(true, (w) => `${jo(w, '이/가')} 먼저 나갔을 때`) },
    { id: 'fail', cond: result(false, up), lines: [...verdict(false, (w) => `이번 달 가장 많이 성장한 멤버가 ${w}일 때`), note(`${E.drillHead} · ${E.drillDays.replace('{n}', O.drill.days)}`)] },
    ...[true, false].flatMap((pass) => MEMORY.filter((m) => !same(m)).map((m) => ({ id: `${pass ? 'pass' : 'fail'}-${m.id}`, cond: all(result(pass), m.cond), lines: boss(m.said[+!pass]) }))),
    ...MEMORY.filter(same).map((m) => ({ id: m.id, cond: m.cond, lines: boss(m.said[0]) }))] });
}

const S = O.debutStage, X = O.extension, pop = (n) => core.crowd.crowdPoints(n, 'popularity', R).toLocaleString('ko-KR'), UP = '(무대나 라이브가 모자라면 본업 기준이 더 올라감)', beside = (w) => `${w} 옆에 앉았을 때`;
put({ id: 'EVAL/debut', area: '결산', lane: '데뷔 평가', title: debut.name, kind: '결과', when: `${(debut.day + 1) / 7}주 일 아침 · 미달이면 ${X.days}일 뒤 다시`, day: [debut.day, null], who: IDS, cond: seen('EVAL/month2'), src: 'game/data/road.json', beats: [
  { id: 'sit', lines: [note(ROAD.backstage.tag), note(ROAD.backstage.ask)], ask: IDS.map((m) => { const t = ROAD.backstage.before[m] ?? SAY.find((x) => x.id === m).before; return { id: m, label: NAME[m], fx: mood(m), lines: [line(/^“/.test(t) ? NAME[m] : '', t)] }; }) },
  { id: 'pass', cond: T(`팀 본업 평균 ${pt(debut.target)}점 이상이고 인기 ${pop(S.popularity)} 이상${UP}`), lines: [...verdict(true, beside), note(L.debutPass.replace('{n}', '4')), note(L.debutDone)] },
  { id: 'fail', cond: N(`팀 본업 평균 ${pt(debut.target)}점이나 인기 ${pop(S.popularity)} 중 하나라도 모자람${UP}`), lines: [note(E.fail), line('대표', L.debutFail, '본업 평균이 모자람'), line('대표', PR.fail, '본업 평균은 되는데 인기가 모자람'), line('대표', L.debutShort.replace('{n}', '1'), '데뷔조가 네 명이 안 됨'), ...SAY.map((x) => line(NAME[x.id], x.fail, beside(NAME[x.id]))), note(`대표 신임 -${X.trustPenalty}`), note(`${E.extendHead} · ${E.extendDays.replace('{n}', X.days)}`)] },
  { id: 'again', cond: T('데뷔 평가 미달', at('EVAL/debut', null, 'fail')), wait: `${X.days}일 뒤`, lines: [note(ROAD.eval.moved.replace('{n}', pt(debut.target)).replace('{m}', pt(debut.target - X.ease))), note(`${PR.label} 기준 ${pop(S.popularity)} → ${pop(S.popularity - S.ease)}`)] }] });

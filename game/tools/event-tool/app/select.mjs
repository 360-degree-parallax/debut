// 이벤트 고르기와 오른쪽 칸 열기, 새 이벤트 만들기. 보기(주간표 · 하루 · 목록)가 모두 이것을 쓴다.
//   ui.sel = 오른쪽 칸에 보이는 것 하나, ui.picks = 여러 개 고른 것(Set), ui.multi = 「여러 개」 단추를 누른 상태
import { h, timeBox, toast, uid } from './dom.mjs';
import { DATA, MEMBERS, SPOTS } from './data.mjs';
import { edit, mine, ui, undo } from './state.mjs';
import { EV } from './model.mjs';
import { atOf, laneNames, moveEvents, orderIn, putRow, rowOf, seatOf, whyStuck } from './seat.mjs';
import { check, move, toMinute } from './time.mjs';
import { bar, close, hooks, openPane, post } from './panel.mjs';
import { avatar, sel } from './form.mjs';
import { paint, paintRest } from './frame.mjs';
import { gradeButtons, setQuality } from './quality.mjs';

/** 하나 고르기: 여러 개 고른 것은 풀고 오른쪽 칸을 연다 */
function openEvent(id) {
  if (!EV.has(id)) return;
  ui.picks.clear(); ui.multi = false;
  if (ui.peek !== id) ui.peek = null;
  Object.assign(ui, { sel: id, item: id, anchor: id });
  openPane(() => (EV.has(id) ? post(EV.get(id)) : null), id); paintRest(); // 칸은 openPane이 그렸다
}
const clearPicks = () => { ui.picks.clear(); ui.multi = false; openPane(null); paint(); };
/** 여러 개 고른 것을 통째로 바꾼다. 비면 칸을 닫는다 */
function setPicks(ids) { ui.picks = new Set(ids); showPicks(); paint(); }
/** 눌렀을 때: Ctrl/⌘ 하나 더, Shift 여기까지(ids = 지금 보이는 차례), 「여러 개」 상태면 하나 더, 아니면 하나 고르기 */
function choose(ev, id, ids = []) {
  const add = ev?.ctrlKey || ev?.metaKey, range = ev?.shiftKey;
  if (!add && !range && !ui.multi) { openEvent(id); return false; }
  if (!ui.picks.size && !ui.multi && ui.sel) ui.picks.add(ui.sel);
  if (range) { const a = ids.indexOf(ui.anchor ?? ui.sel), b = ids.indexOf(id); for (const x of ids.slice(Math.min(a < 0 ? b : a, b), Math.max(a, b) + 1)) ui.picks.add(x); }
  else { ui.picks.has(id) ? ui.picks.delete(id) : ui.picks.add(id); ui.anchor = id; }
  showPicks(); paint();
  return true;
}
/** 고른 것이 있으면 오른쪽에 옮기는 칸 */
function showPicks() {
  if (!ui.picks.size) { close(); return; }
  const to = { spot: '', time: '' };
  let kept = null; // 적던 값을 지키려고 고른 것이 바뀔 때만 다시 만든다
  openPane(() => {
    const list = [...ui.picks].map((id) => EV.get(id)).filter(Boolean), sig = list.map((v) => v.id).join();
    if (kept?.sig === sig) return kept.kids;
    const stuck = list.filter((v) => whyStuck(v) || !rowOf(v));
    const go = () => {
      const minute = toMinute(to.time);
      if (!to.spot && minute === null) return toast('바꿀 시간대나 시각을 정해 주세요.');
      const { done, skipped, followed } = moveEvents(ui.picks, (v, r) => {
        if (!r) return '아직 놓지 않았어요.';
        return { ...(to.spot ? { spot: to.spot } : {}), ...(minute === null ? {} : { minute }) };
      });
      const why = skipped.length ? ` ${skipped.length}개는 그대로예요: ${skipped[0].why}` : '';
      toast(`${done.length}개를 옮겼어요.${followed ? ` 함께 이동 ${followed}개.` : ''}${done.some((id) => { const a = atOf(EV.get(id)); return a && typeof a === 'object'; }) ? ' 조건이 맞으면 나올 수 있어요.' : ''}${why}`, done.length ? '되돌리기' : null, undo);
    };
    const time = timeBox('바꿀 시각', to.time, (t) => { to.time = t; });
    kept = { sig, kids: [bar('여러 개 고르기', h('button.btn.soft', { onclick: clearPicks }, '모두 해제')), h('article.post', {}, h('h2', {}, `${list.length}개 골랐어요`),
      h('p.none', {}, `옮길 수 있는 것 ${list.length - stuck.length}개${stuck.length ? ` · 못 옮기는 것 ${stuck.length}개` : ''}`),
      hooks.pickDay && h('div.foot', {}, h('button.btn.main', { onclick: () => hooks.pickDay([...ui.picks]) }, '날 옮기기')),
      h('div.bulk', {}, h('h3', {}, '시간대와 시각'), h('div.row', {}, sel('바꿀 시간대', to.spot, [['', '시간대 그대로'], ...Object.entries(SPOTS)], (s) => { to.spot = s; }), time)),
      h('div.foot', {}, h('button.btn.line', { onclick: go }, '시간 바꾸기')),
      h('h3', {}, '퀄리티'), gradeButtons(null, (g) => { if (setQuality(list.map((v) => v.id), g)) { toast(`${list.length}개를 ${g}로 매겼어요.`); paint(); } }),
      h('h3', {}, '고른 것'), list.slice(0, 30).map((v) => h('button.go', { onclick: () => { ui.picks.delete(v.id); showPicks(); paint(); }, title: '고른 것에서 빼기' }, avatar(v), h('span', {}, h('b', {}, v.title), h('small', {}, whyStuck(v) || v.when)))),
      list.length > 30 && h('p.none', {}, `${list.length - 30}개 더 있어요.`))] };
    return kept.kids;
  });
}
/** 채널마다 새 이벤트의 종류와 놓는 맵. 없는 채널(돌발 · 서브)은 본편 장면 */
const NEW = { 본편: ['장면', '본편'], 활동: ['장면', '활동'], PULSE: ['PULSE', 'PULSE'], LINK: ['LINK', 'LINK'], POST: ['메일', '본편'] };
/** 그 날 · 시간대 · 분에 새 이벤트를 만들고 오른쪽 칸을 연다. 되돌리기 한 번. 안 되면 까닭을 알리고 null */
/** 채널이 놓일 맵 자리. 그 채널 맵이 없으면 본편 */
function placeOfChannel(channel, day) {
  const want = (NEW[channel] ?? NEW.본편)[1], map = laneNames(want).length ? want : '본편', seat = map === '본편' ? seatOf(day) : { lane: laneNames(map)[0] };
  return { map, lane: seat.lane, sub: seat.sub };
}
/** quiet = 오른쪽 칸을 열지 않고 화면도 다시 그리지 않은 채 id만 받는다(집필 화면) */
function newEventAt({ day, spot = 'night', minute, channel = '본편' }, { quiet } = {}) {
  const [kind] = NEW[channel] ?? NEW.본편;
  const to = { day, spot, ...(minute === undefined || minute === null ? {} : { minute }) }, why = check(undefined, to);
  if (why) { toast(why); return null; }
  const id = 'e.' + uid(), row = move(undefined, to);
  edit(() => {
    mine.events[id] = { title: '새 이벤트', kind, who: [], ...(kind === 'LINK' ? { room: MEMBERS[0].id } : {}), ...(kind === '장면' && DATA.arts?.[0] ? { art: DATA.arts[0][0] } : {}), cmds: [] };
    putRow(id, { ...row, ...placeOfChannel(channel, row.day), order: orderIn(id, row.day, row.spot) });
  }, quiet);
  if (!quiet) openEvent(id);
  return id;
}

export { NEW, choose, clearPicks, newEventAt, openEvent, placeOfChannel, setPicks, showPicks };

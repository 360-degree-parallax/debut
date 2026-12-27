import { nativeConditions } from './original.mjs';
import { gradeChanges, weeklyChanges } from './reach.mjs';
import { statText } from './text.mjs';
// 검수: 저장을 막는 것(오류)과 알아 둘 것(알림 · 시간 충돌). 누르면 그 이벤트 자리로 간다.
import { h, icon } from './dom.mjs';
import { DB, ui } from './state.mjs';
import { EV, REV, statRefs } from './model.mjs';
import { rowOf } from './seat.mjs';
import { clashes, offHours } from './time.mjs';
import { entries, entry, reviewList } from './entries.mjs';
import { problems, whereId } from './changes.mjs';
import { go } from './map.mjs';
import { paint } from './frame.mjs';

const GROUPS = { error: '오류', note: '알림', clash: '시간 충돌', link: '연결', review: '검토 목록' };
const SAY = { error: '고치지 않으면 저장할 수 없어요.', note: '저장은 되지만 확인해 주세요. 난이도는 이 브라우저에서 직전에 본 기준과 비교해요.', clash: '같은 때에 몰리거나 서로 기다리는 것이에요.', link: '끊어진 연결과 서로 되도는 고리예요. 확인해 주세요.', review: '배치 유형을 자료만으로 정하지 못해 지금 동작 그대로 둔 것이에요.' };
let cache = { rev: -1 };
function findings() {
  if (cache.rev !== REV) {
    const all = problems(), list = all.map((p) => { const id = whereId(p.where); return { group: p.soft ? 'note' : 'error', ids: id ? [id] : [], text: p.text }; });
    for (const { id, ref } of statRefs()) {
      if (!ref.grade) continue;
      const e = entry(id);
      for (const who of ref.who === 'me' ? e?.v.for ?? [] : [ref.who]) {
        const c = { ...ref, who };
        for (const message of gradeChanges(c,e?.t))
          list.push({group:'note',ids:[id],text:`${statText(c)} ${c.grade}등급 · ${message}`});
      }
    }
    for (const [key,mark] of Object.entries(DB.marks)) {
      if (!mark.limits) continue;
      const id=key.split('#')[0], e=entry(id);
      if (!e) continue;
      for (const c of nativeConditions(e.v)) {
        const r=mark.limits[c.stat];
        if (!r) continue;
        if (r.weeks) {
          const changes=weeklyChanges(c,r);
          if (changes) list.push({group:'note',ids:[id],text:statText(c)+' · '+changes});
        } else for (const message of gradeChanges({...c,grade:r.grade,fallback:r.min},e.t))
          list.push({group:'note',ids:[id],text:`${statText(c)} ${r.grade}등급 · ${message}`});
      }
    }
    const known = new Set(list.filter((x) => x.group === 'error').flatMap((x) => x.ids));
    for (const { v, t } of entries()) { const why = t.edit && offHours(rowOf(v)); if (why && !known.has(v.id)) list.push({ group: 'note', ids: [v.id], text: why }); }
    for (const c of clashes(entries())) list.push({ group: 'clash', ids: c.ids.slice(0, 6), text: c.text });
    const { broken, loops } = window.FLOW.refs();
    for (const b of broken) list.push({ group: 'link', ids: EV.has(b.id) ? [b.id] : [], text: b.text });
    for (const [kind, text] of [['run', '끝없이 이어지는 고리예요.'], ['wait', '서로를 기다려서 나오지 못할 수 있어요.']]) for (const g of loops[kind]) list.push({ group: 'link', ids: g.slice(0, 6), text });
    for (const r of reviewList()) list.push({ group: 'review', ids: [r.id], text: `${r.id} · ${r.text}` });
    cache = { rev: REV, list };
  }
  return cache.list;
}
const goRow = (id) => h('button.go', { onclick: () => go(id) }, h('span', {}, h('b', {}, EV.get(id)?.title ?? id)), icon('next'));
const row = (x) => h('div.finding', {}, h('p', {}, h('span.tag' + (x.group === 'error' ? '.k-지표' : ''), {}, GROUPS[x.group]), ' ', x.text), x.ids.map(goRow));
function checkPage(box) {
  const g = GROUPS[ui.check] ? ui.check : 'error', list = findings().filter((x) => x.group === g);
  const tabs = h('div.vtabs', { role: 'group', 'aria-label': '검수 갈래' }, Object.entries(GROUPS).map(([k, name]) => h('button' + (k === g ? '.on' : ''), { 'aria-pressed': String(k === g), onclick: () => { ui.check = k; ui.scroll.check = 0; paint(); } }, `${name} ${findings().filter((x) => x.group === k).length}`)));
  const page = h('div.checks', { onscroll: () => { ui.scroll.check = page.scrollTop; } }, h('article.post.wide', {}, h('h2', {}, '검수'), tabs, h('p.none', {}, SAY[g]),
    list.slice(0, 100).map(row), list.length > 100 && h('p.none', {}, `${list.length - 100}개 더 있어요. 위의 것부터 고쳐 주세요.`), !list.length && h('p.none', {}, '없어요.')));
  // 눌러서 갔다 돌아와도 보던 자리
  box.replaceChildren(page); page.scrollTop = ui.scroll.check ?? 0;
}

export { checkPage, findings };

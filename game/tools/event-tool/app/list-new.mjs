// 「새 이벤트」 창: 제목 · 종류 · 첫 대사로 시작한다. 언제 · 답 · 조건 · 지표는 더할 때 펼치고, 접으면 정해 둔 것을 한 줄로 보여 준다.
// 언제 = 독립형(날 · 기간 · 조건) 또는 종속형(앞 이벤트의 답 뒤에). 고정형은 만들 수 없어 고르는 칸에 없다.
import { chName } from './time.mjs';
import { h, iconBtn, toast, uid } from './dom.mjs';
import { DATA, MEMBERS, SPOTS, WEEK } from './data.mjs';
import { draft, edit, group, mine, ui } from './state.mjs';
import { EV } from './model.mjs';
import { isFlag, keepTokens, kindTag, readable, setText, textOf } from './text.mjs';
import { condBox, setRow } from './form.mjs';
import { moveEvent } from './seat.mjs';
import { NEW, newEventAt, openEvent } from './select.mjs';
import { newEvent } from './database.mjs';
import { TIPS, TYPES } from './place.mjs';
import { paint } from './frame.mjs';

const CHANNELS = ['본편', '활동', 'PULSE', 'LINK', 'POST'];
const pick = (label, value, opts, on) => h('select', { 'aria-label': label, onchange() { on(this.value); } }, opts.map(([k, t]) => h('option', { value: k, selected: String(k) === String(value) }, t)));
const row = (label, ...kids) => h('div.kv', {}, h('span', {}, label), h('div', {}, kids));
const seg = (label, value, opts, on) => h('div.seg', { role: 'group', 'aria-label': label }, opts.map(([k, t]) => h('button' + (k === value ? '.on' : ''), { type: 'button', 'aria-pressed': String(k === value), onclick: () => on(k) }, t)));
/** 답이 있는 새 이벤트만 종속형의 앞이 된다(이어지는 연결은 툴에서 만든 이벤트에만 적힌다) */
const parents = () => [...EV.values()].filter((v) => v.own && v.pages[0].list.some((c) => c.c === 'ask' && c.opts.some((o) => !o.go)));
const answersOfParent = (id) => (EV.get(id)?.pages[0].list ?? []).filter((c) => c.c === 'ask').flatMap((c) => c.opts).filter((o) => !o.go);

export function newDialog() {
  const s = { type: 'free', sub: 'main', at: false, week: ui.week, dow: 0, week2: ui.week, dow2: 2, spot: 'night', ch: '본편', who: '', title: '', parent: '', answer: '',
    line: '', answers: ['', ''], cond: undefined, sets: [], open: new Set() };
  const box = h('dialog.newbox', { 'aria-label': '새 이벤트' });
  // 「이 멤버」는 새 이벤트에 없다. 뒤에 열어 둔 것이 멤버마다 나오는 이벤트여도 고르는 칸에 섞이지 않게 잠시 비운다
  const was = ui.item;
  ui.item = null;
  const close = () => { box.close(); box.remove(); ui.item ??= was; };
  const weeks = Array.from({ length: 108 }, (_, i) => [i + 1, `${i + 1}주`]), days = [...WEEK].map((d, i) => [i, d]);
  const dayPick = (w, d, label) => [pick(`${label} 주`, s[w], weeks, (v) => { s[w] = +v; }), pick(`${label} 요일`, s[d], days, (v) => { s[d] = +v; })];
  const kindNow = () => (s.type === 'chain' ? EV.get(s.parent)?.kind : (NEW[s.ch] ?? NEW.본편)[0]) ?? '장면';
  const canAsk = () => kindNow() !== 'PULSE' && kindNow() !== '메일';
  const labels = () => s.answers.map((x) => x.trim()).filter(Boolean);
  /** 접는 칸. 닫혀 있을 때 정해 둔 것을 한 줄로 */
  const sec = (key, name, summary, body) => {
    const open = s.open.has(key);
    return h('div.sec', { 'data-sec': key }, h('button.sech', { type: 'button', 'aria-expanded': String(open), onclick: () => { open ? s.open.delete(key) : s.open.add(key); draw(); } },
      h('b', {}, open || summary ? name : `＋ ${name}`), summary && !open && h('span', {}, summary), h('i', { 'aria-hidden': 'true' }, open ? '접기' : summary ? '바꾸기' : '')), open && h('div.secb', {}, body()));
  };
  const lineIn = (label, value, hint, on) => {
    const i = h('input', { type: 'text', 'aria-label': label, value, placeholder: hint, oninput: () => on(i.value) });
    i.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.isComposing) { ev.preventDefault(); make(); } });
    return i;
  };
  const whenText = () => {
    const who = s.who ? MEMBERS.find((m) => m.id === s.who).name : '멤버 없음', at = (w, d) => `${s[w]}주 ${WEEK[s[d]]}`;
    if (s.type === 'chain') return `종속형 · 「${EV.get(s.parent)?.title ?? '앞 이벤트 없음'}」 뒤`;
    const t = s.sub === 'cond' ? '조건' : s.sub === 'period' ? `기간 · ${at('week', 'dow')}~${at('week2', 'dow2')}` : s.at ? `메인 · ${at('week', 'dow')} ${SPOTS[s.spot]}` : '메인 · 날은 나중에';
    return `독립형 · ${t} · ${who}`;
  };
  function setLine(c) {
    const el = h('div.cmd');
    const again = () => el.replaceChildren(...[kindTag('지표'), setRow(c, (fn) => { fn(); again(); }), iconBtn('x', '지표 바꾸기 빼기', () => { s.sets.splice(s.sets.indexOf(c), 1); draw(); })].flat(9).filter(Boolean));
    again();
    return el;
  }
  function draw() {
    const list = s.type === 'chain' ? parents() : [];
    if (s.type === 'chain' && !list.some((v) => v.id === s.parent)) s.parent = list[0]?.id ?? '';
    const answers = answersOfParent(s.parent);
    if (!answers.some((o) => o.id === s.answer)) s.answer = answers[0]?.id ?? '';
    const title = lineIn('새 이벤트 제목', s.title, '새 이벤트', (v) => { s.title = v; });
    title.maxLength = 40;
    const when = () => [h('div.types', { role: 'group', 'aria-label': '배치 유형 고르기' }, ['free', 'chain'].map((t) => h('button' + (s.type === t ? '.on' : ''), { type: 'button', 'aria-pressed': String(s.type === t), onclick: () => { s.type = t; draw(); } }, h('b', {}, TYPES[t]), h('small', {}, t === 'free' ? '날 · 기간 · 조건으로' : '앞 이벤트의 답 뒤에')))),
      s.type === 'free' ? [row('세부', seg('세부', s.sub, [['main', '메인'], ['period', '기간'], ['cond', '조건']], (v) => { s.sub = v; draw(); })),
        // 메인은 날을 나중에 정할 수 있다(처음 값). 그러면 「아직 안 놓음」으로 생긴다
        s.sub === 'main' && row('날', seg('날', s.at, [[false, '나중에'], [true, '지금 정하기']], (v) => { s.at = v; draw(); })),
        (s.sub === 'period' || (s.sub === 'main' && s.at)) && row('때', dayPick('week', 'dow', s.sub === 'period' ? '시작' : '나오는'), pick('시간대', s.spot, Object.entries(SPOTS), (v) => { s.spot = v; })),
        s.sub === 'period' && row('끝', dayPick('week2', 'dow2', '끝')),
        row('멤버', pick('멤버', s.who, [['', '멤버 없음'], ...MEMBERS.map((m) => [m.id, m.name])], (v) => { s.who = v; }))]
        : list.length ? [row('앞 이벤트', pick('앞 이벤트', s.parent, list.map((v) => [v.id, v.title]), (v) => { s.parent = v; draw(); })),
          row('답', pick('앞 이벤트의 답', s.answer, answers.map((o) => [o.id, readable(o.label) || '빈 답']), (v) => { s.answer = v; })), h('p.none', {}, TIPS.chain)]
          : h('p.none', {}, '답 고르기가 있는 새 이벤트를 먼저 만들어 주세요. 게임에 있던 이벤트의 답 뒤에는 그 답 아래 「이어지는 이벤트」로 만들어요.')];
    box.replaceChildren(h('div.dhead', {}, h('h2', {}, '새 이벤트'), iconBtn('x', '닫기', close)),
      row('제목', title),
      row('종류', s.type === 'chain' ? h('p.none', {}, '앞 이벤트와 같아요.') : seg('종류', s.ch, CHANNELS.map((c) => [c, chName(c)]), (v) => { s.ch = v; draw(); })),
      row('첫 대사', lineIn('첫 대사', s.line, '나중에 적어도 돼요', (v) => { s.line = v; })),
      sec('when', '언제', whenText(), when),
      canAsk() && sec('ask', '답', labels().join(' / '), () => [s.answers.map((x, n) => lineIn(`답 ${n + 1}`, x, `답 ${n + 1}`, (v) => { s.answers[n] = v; })),
        s.answers.length < 4 && h('button.btn.line', { type: 'button', onclick: () => { s.answers.push(''); draw(); } }, '＋ 답 하나 더')]),
      sec('cond', '조건', s.cond && textOf(s.cond), () => condBox(s.cond, (c) => { s.cond = c; draw(); })),
      sec('set', '지표 바꾸기', s.sets.map(setText).join(' · '), () => [s.sets.map(setLine),
        h('button.btn.line', { type: 'button', onclick: () => { s.sets.push({ c: 'set', stat: 'rapport', who: s.who || MEMBERS[0].id, op: '+', a: 1 }); draw(); } }, '＋ 하나 더')]),
      h('div.dfoot', {}, h('button.btn.line', { type: 'button', onclick: close }, '취소'), h('button.btn.main', { type: 'button', disabled: s.type === 'chain' && !s.answer, onclick: make }, '만들기')));
  }
  /** 창에서 적은 것을 이벤트의 명령으로 */
  function cmdsFor(kind) {
    const line = s.line.trim(), answers = labels();
    return [line && { c: 'say', who: kind === 'PULSE' || kind === 'LINK' ? s.who || MEMBERS[0].id : '', text: keepTokens(line) },
      canAsk() && answers.length && { c: 'ask', opts: answers.map((label) => ({ id: uid(), label: keepTokens(label) })) },
      ...s.sets.map((c) => (isFlag(c.stat) ? { ...c, op: '=' } : c))].filter(Boolean);
  }
  function make() {
    const title = s.title.trim() || '새 이벤트', cond = s.cond ? { cond: s.cond } : {};
    let id = null;
    if (s.type === 'free') {
      const day = (s.week - 1) * 7 + s.dow, until = (s.week2 - 1) * 7 + s.dow2;
      if (s.sub === 'period' && until <= day) return toast('끝이 시작보다 뒤여야 해요.');
      if (s.sub === 'main' && !s.at) {
        const kind = (NEW[s.ch] ?? NEW.본편)[0], who = s.who ? [s.who] : [];
        id = newEvent({ title, kind, who, ...(kind === 'LINK' ? { room: s.who || MEMBERS[0].id } : {}), ...(kind === '장면' ? {} : { art: undefined }), cmds: cmdsFor(kind), ...cond });
        openEvent(id);
      } else group(() => {
        id = newEventAt({ day, spot: s.spot, channel: s.ch });
        if (!id) return;
        if (s.sub === 'period') moveEvent(id, { until });
        if (s.sub === 'cond') moveEvent(id, { day: null });
        edit(() => { const e = draft(id); e.title = title; e.cmds = cmdsFor(e.kind); Object.assign(e, cond); if (s.who) { e.who = [s.who]; if (e.kind === 'LINK') e.room = s.who; } mine.events[id] = e; });
      });
      if (!id) return;
    } else {
      const p = draft(s.parent);
      id = 'e.' + uid();
      edit(() => {
        mine.events[id] = { title, kind: p.kind, who: [...(p.who ?? [])], ...(p.for ? { for: [...p.for] } : {}), ...(p.art ? { art: p.art } : {}), ...(p.room ? { room: p.room } : {}), ...(p.kind === '장면' && !p.art && DATA.arts?.[0] ? { art: DATA.arts[0][0] } : {}), cmds: cmdsFor(p.kind), ...cond };
        p.cmds.flatMap((c) => c.opts ?? []).find((o) => o.id === s.answer).go = id;
        mine.events[s.parent] = p;
      });
      openEvent(id);
    }
    close();
    ui.peek = id; ui.item = id; ui.reveal = true; paint();
  }
  draw();
  document.body.append(box);
  box.addEventListener('cancel', (ev) => { ev.preventDefault(); close(); });
  box.showModal();
}

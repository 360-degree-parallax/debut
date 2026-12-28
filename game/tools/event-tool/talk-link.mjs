// LINK 사건 28 · 첫 팀 전화 20 · 승재 촬영 사건 2 · 보컬 연습 부탁
import { src, data, core } from './load.mjs';
import { NAME, at, T, all, any } from './names.mjs';
import { linkSpan } from './span-data.mjs';
import { have, put, R, who, txt, cut, strip, waitKo, dayKo, reward, eff, linkCond } from './talk-lib.mjs';

const SRC = { l: 'game/data/link-events.json', p: 'game/src/core/first-calls.ts' };
const V = { 칭찬: core.chat.CHAT.first.kinds.find((k) => k.id === 'praise').text };
export const linkEvs = {}, evs = linkEvs;
for (const e of core.link_events.LINK.events) evs[e.id] = { out: 'LINK/' + e.id, title: strip(e.title), beats: e.beats };
for (const e of core.first_calls.firstCalls) evs[e.id] = { out: 'CALL/' + e.id, title: e.title, beats: e.beats };
// 놓친 전화 다시 걸기(chat.ts redialOpen · returnCall)
export const redial = `${R.chat.redial.days === 1 ? '다음 날' : R.chat.redial.days + '일 뒤'} 일정을 시작하기 전까지 그 방에서 다시 걸면 같은 통화를 할 수 있음`;
const roomKo = (r) => r === 'group' ? '단톡' : (who(r) + ' 방');
const line = (l, only) => {
  const [w, t, , x] = l;
  if (x?.kind === 'deleted') return [who(w), data('chat').notes.deleted, ...(only ? [only] : [])];
  const s = txt(t || x?.meta || '사진', V);
  return [who(w), s, only ?? (x?.kind === 'photo' ? '사진' : undefined)].filter((v, i) => i < 2 || v);
};
const KIND = { dm: 'LINK', group: '단톡', call: '전화' };
const evt = (e, src) => {
  const E = evs[e.id], cond = (c) => linkCond(c, E, evs);
  let lo, hi; const gates = [];
  for (const g of e.gate) { const m = /^(!?)day:(\d+)$/.exec(g); if (m) { if (m[1]) hi = +m[2]; else lo = +m[2]; } else gates.push(cond(g)); }
  const beats = [];
  for (const b of e.beats) {
    const room = b.ch === 'group' ? 'group' : b.ch === 'call' ? b.who : b.room;
    const base = b.fxm ?? (NAME[room] ? [room] : e.members);
    const conds = all([...(b.if ?? []), ...(b.req ?? [])].map(cond));
    const ask = (b.opts ?? []).map((o) => {
      const talk = [...new Set((o.lines ?? []).map((l) => l[0]).filter((id) => e.members.includes(id)))];
      const tt = talk.length ? talk : base, bundle = R.link.fx[o.fx ?? 'w'] ?? {};
      return { id: o.id, label: txt(o.label, V),
        fx: [...reward(core.link_events.optCtx(e, b, o, R), tt), ...eff(bundle, base)],
        lines: [...(o.lines ?? []).map((l) => line(l)), ...(o.to ?? []).flatMap((t) => t.lines.map((l) => line(l, roomKo(t.room) + '에 올라감'))), ...(o.pulse ? [['PULSE', txt(o.pulse.text, V), 'PULSE에 올라감'], ...o.pulse.lines.map((t) => ['PULSE 댓글', txt(t, V), 'PULSE에 올라감'])] : [])],
        cond: all((o.if ?? []).map(cond)) };
    });
    const wait = beats.length ? waitKo(b.delay ?? R.link.gap) : undefined;
    if (e.id === 'phone01' && b.id === 'talk') {
      beats.push({ id: 'open', kind: '전화', cond: conds, wait, lines: b.lines.map((l) => line(l)), ask: core.first_calls.firstQuestion.map((o) => ({ id: o.id, label: o.label, lines: o.lines.map((l) => line(l)), cond: o.id === 'seen' ? T('연습실에 가서 승재 연습을 본 적 있음') : undefined })) });
      beats.push({ id: b.id, kind: '전화', lines: core.first_calls.reveal.map((l) => line(l)), ask });
    } else beats.push({ id: b.id, kind: KIND[b.ch], cond: conds, wait, lines: b.lines.length ? b.lines.map((l) => line(l)) : [['', '(말 없이 온 연락)']], ask });
    if (b.missed?.length) beats.push({ id: b.id + '-missed', kind: 'LINK', cond: T('전화를 못 받음', at(E.out, null, b.id)), lines: b.missed.map((l) => line(l)), after: e.id.startsWith('phone') ? [['', redial]] : undefined });
    if (b.unread?.length) beats.push({ id: b.id + '-unread', kind: 'LINK', cond: T('안 읽고 지나감', at(E.out, null, b.id)), lines: b.unread.map((l) => line(l)) });
  }
  const b0 = e.beats[0], room = b0.ch === 'group' ? 'group' : b0.ch === 'call' ? b0.who : b0.room;
  const call = src === 'p' || b0.ch === 'call';
  const lane = call ? '전화' : room === 'group' ? '단톡' : NAME[room] ?? '공용';
  const people = new Set(e.members); 
  for (const b of e.beats) for (const l of [...b.lines, ...(b.opts ?? []).flatMap((o) => o.lines ?? [])]) if (NAME[l[0]]) people.add(l[0]);
  put({ id: E.out, area: 'LINK', lane, sub: call ? (src === 'p' ? NAME[b0.ch === 'call' ? b0.who : room] : '이어지는 사건') : '이어지는 사건', order: lo ?? 7, title: E.title, kind: KIND[b0.ch], when: dayKo(lo, hi) || '조건이 맞는 날', day: lo !== undefined || hi !== undefined ? [lo ?? 0, hi !== undefined ? hi - 1 : null] : undefined,
    who: [...people].sort(), cond: all(gates), beats, src: SRC[src], ...(src === 'l' ? { span: linkSpan(e, R.link, core.rng.hashStr) } : {}) });
};
for (const e of core.link_events.LINK.events) evt(e, 'l');
for (const e of core.first_calls.firstCalls) evt(e, 'p');

// ── 질문지 전화(l01): 도하 말을 듣다가 먼저 하는 답 · 통화 뒤 촬영 질문지 일(call-work.ts · 수첩 할 일 · POST)
{ const W = core.call_work, ev = have.get('LINK/l01'), c = ev.beats.find((b) => b.id === 'c'), raw = core.link_events.LINK.events.find((x) => x.id === 'l01'), b = raw.beats.find((x) => x.id === 'c');
  const cut1 = (f, re) => { const m = src(f.slice(4)).match(re); if (!m) throw Error('질문지 글을 못 찾음 ' + re); return m[1]; }, LE = 'src/core/link-events.ts', PO = 'src/ui/Post.tsx', NB = 'src/ui/NotebookBook.tsx', CW = 'src/core/call-work.ts';
  const o = { ...W.earlyAnswer, fx: 'n' }, say = cut1(LE, /earlyAnswer,fx:'n',lines:\[\['T03','([^']+)'\]\]/);
  c.ask.push({ id: o.id, label: o.label, cond: T('도하가 고글을 챙길 수 있다고 한 바로 다음에 말함(뒷말은 못 들음)'), fx: [...reward(core.link_events.optCtx(raw, b, o, R), ['T03']), ...eff(R.link.fx.n ?? {}, ['T03'])], lines: [[NAME.T03, say], ...b.missed.map((l) => line(l, '끊고 나서 도하 방에 올라감'))] });
  const E = ev.id, pick = (id) => { const x = c.ask.find((y) => y.id === id); return T(`“${cut(x.label)}” 고름`, at(E, id, 'c')); };
  const st = (plan, day, sentDay) => W.workLine({ day }, { at: 0, prop: false, plan, sentDay }), note = (t) => ['수첩', t], box = (t) => ['', t];
  const send = { id: 'send', label: cut1(PO, />(요청 보내기)</) }, draft = { id: 'draft', label: cut1(NB, />(순서 변경 요청 초안 만들기)</) }, hand = { id: 'relay', label: cut1(PO, />(도하에게 현장 소개 맡기기)</) };
  const ask = cut1(PO, /<p>(질문지 마지막 장에[^<]+)<\/p>/), same = cut1(PO, /'(오늘 보내면 도하의[^']+)'/), late = cut1(PO, /'(질문지가 마감돼[^']+)'/), tomorrow = cut1(PO, />(내일 작가에게서[^<]+)</), first = cut1(PO, />(변경 확정[^<]+)</), relay = cut1(PO, />(도하 재연 →[^<]+)</), title = cut1(CW, /id:questionId,kind:'note',title:'([^']+)'/), check = cut1(NB, />(다음 그룹 연습에서[^<]+)</), prop = cut1(NB, />(촬영 소품 · [^<]+)</);
  const re = src(CW.slice(4)).match(/plan==='relay'\?'([^']+)':'([^']+)'/);
  ev.beats.push(
    { id: 'prop', kind: '업무', cond: pick('goggles'), lines: [note(st('prop', 0)), note(cut1(NB, />(질문지 맨 뒷장 · [^<]+)</))], ask: [draft] },
    { id: 'draft', kind: '업무', cond: any([pick('1'), T(`“${draft.label}” 누름`, at(E, 'draft', 'prop'))]), lines: [box(`〔POST · ${title}〕`), box(st('draft', 0)), ['나', ask], ['', same, '전화한 날'], ['', late, '전화한 다음 날부터'], [...note(prop), '고글을 챙기기로 했을 때']], ask: [{ ...send, lines: [box(st('sent', 0, 0)), box(tomorrow)] }] },
    { id: 'first', kind: '메일', wait: '하루 뒤', cond: all([T(`“${send.label}” 누름`, at(E, 'send', 'draft')), T('전화한 바로 그날 보냄')]), lines: [box(st('sent', 1, 0)), box(first), note(check)] },
    { id: 'declined', kind: '메일', wait: '하루 뒤', cond: all([T(`“${send.label}” 누름`, at(E, 'send', 'draft')), T('전화한 다음 날부터 보냄')]), lines: [box(st('sent', 2, 1))], ask: [hand] },
    { id: 'relay', kind: '업무', cond: any([pick('2'), T(`“${hand.label}” 누름`, at(E, 'relay', 'declined'))]), lines: [note(st('relay', 0)), [...box(relay), '작가 답장을 받은 뒤 맡겼을 때'], note(check)] },
    { id: 'done', kind: '결과', wait: '다음 단체 연습이나 합동 연습 때', cond: any([T('현장 소개를 도하에게 맡김', at(E, null, 'relay')), T('작가가 순서를 바꿔 줌', at(E, null, 'first'))]), lines: [['결과', re[1], '도하에게 맡겼을 때'], ['결과', re[2], '순서를 바꿨을 때']] });
}

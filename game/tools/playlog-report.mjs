// 시험 플레이 기록 요약: 「나」 탭 「플레이 기록 받기」로 받은 .json(또는 복사한 글)을 읽어 표로 찍는다.
// 쓰는 법: node tools/playlog-report.mjs 기록.json [--idle 초]   (형식: src/core/playlog.ts)
// 표: 기록 요약 · 어디서 멈췄나 · 단계별 시간 · 화면별 방문 · 고른 것 분포 · 본 사건.
// 시간은 다음 줄까지의 실제 초를 그 줄의 단계 · 화면에 더함. 오래 손을 뗀 틈(--idle, 기본 300초)은 그 값까지만 셈.
import { readFileSync } from 'node:fs';

const PHASE = {
  prologue: '프롤로그', select: '데뷔조 셀렉', trainee: '연습생(하루)', 'trainee-week': '연습생(주)',
  gap: '공백기(하루)', 'gap-week': '공백기(주)', prep: '컴백 준비', live: '활동기',
};

export function summarize(log, idle = 300) {
  const E = Array.isArray(log?.entries) ? log.entries : [];
  const out = { n: E.length, dropped: log?.dropped ?? 0, dev: !!log?.dev, seconds: 0, days: 0, firstDay: null, lastDay: null, stop: null, phases: {}, screens: {}, actions: {}, choices: {}, cards: {}, incidents: {}, errors: {} };
  if (!E.length) return out;
  out.firstDay = E[0].d;
  out.lastDay = E.at(-1).d;
  out.days = new Set(E.map((e) => e.d)).size;
  let screen = null;
  for (let j = 0; j < E.length; j++) {
    const e = E[j], nx = E[j + 1];
    if (e.k === 'screen') screen = e.a;
    const dt = nx ? Math.min(idle, Math.max(0, nx.s - e.s)) : 0;
    out.seconds += dt;
    const ph = (out.phases[e.p] ??= { sec: 0, days: new Set(), acts: 0 });
    ph.sec += dt; ph.days.add(e.d);
    if (e.k === 'act' || e.k === 'day') ph.acts++;
    if (screen) { const sc = (out.screens[screen] ??= { visits: 0, sec: 0 }); sc.sec += dt; if (e.k === 'screen') sc.visits++; }
    if (e.k === 'act' || e.k === 'day') {
      out.actions[e.a] = (out.actions[e.a] ?? 0) + 1;
      if (e.r?.err !== undefined) out.errors[e.a] = (out.errors[e.a] ?? 0) + 1;
      const key = choiceKey(e);
      if (key) out.choices[key] = (out.choices[key] ?? 0) + 1;
      if (e.r?.card) out.cards[`${e.r.cardKind ?? '?'}:${e.r.card}`] = (out.cards[`${e.r.cardKind ?? '?'}:${e.r.card}`] ?? 0) + 1;
    }
    for (const id of [].concat(e.r?.opened ?? [])) bump(out.incidents, id, 'opened');
    if (e.r?.inc) bump(out.incidents, e.r.inc, 'answered');
    if (e.k === 'screen' && e.a.startsWith('incident:')) bump(out.incidents, e.a.slice(9), 'shown');
  }
  const last = E.at(-1);
  const lastScreen = [...E].reverse().find((e) => e.k === 'screen');
  const lastAct = [...E].reverse().find((e) => e.k === 'act' || e.k === 'day');
  out.stop = { day: last.d, minute: last.m, phase: last.p, screen: lastScreen?.a ?? null, action: lastAct ? `${lastAct.a}${lastAct.x?.length ? ` ${lastAct.x.join(' ')}` : ''}` : null, bal: last.r?.bal ?? null };
  return out;
}
function bump(o, id, k) { const x = (o[id] ??= { opened: 0, shown: 0, answered: 0 }); x[k]++; }
/** 고른 것: 행동 + 의미 있는 첫 인자(카드 업무 · 사건 선택지 · 방식 · 칸 고정 등). */
function choiceKey(e) {
  if (e.a === 'choose' || e.a === 'weekChoose') return `${e.a} ${e.r?.inc ?? '?'}.${e.x?.[1] ?? '?'}`;
  if (e.a === 'hand.place') return `hand.place ${e.r?.card ?? '?'}`;
  if (e.a === 'hand.fixed') return `hand.fixed ${e.x?.[1] ?? '?'}`;
  if (e.a === 'hand.approach') return `hand.approach ${e.x?.[1] ?? '?'}`;
  if (e.a === 'settle') return `settle ${e.x?.[1] ?? '?'}`;
  if (['chat.reply', 'chat.first', 'chat.callChoose', 'feed.post', 'feed.review', 'feed.troll', 'weekPreset', 'cast', 'prologue'].includes(e.a)) return `${e.a} ${(e.x ?? []).slice(-1).join('')}`;
  return null;
}

const mmss = (s) => (s >= 3600 ? `${Math.floor(s / 3600)}시간 ${Math.round((s % 3600) / 60)}분` : s >= 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`);
const top = (o, n) => Object.entries(o).sort((a, b) => (typeof b[1] === 'number' ? b[1] - a[1] : b[1].sec - a[1].sec)).slice(0, n);

export function render(sum) {
  const L = [];
  L.push('## 기록 요약', '', '| 항목 | 값 |', '|---|---|');
  L.push(`| 줄 수 | ${sum.n}${sum.dropped ? ` (오래된 ${sum.dropped}줄 지워짐)` : ''} |`);
  L.push(`| 숨김 값 포함 | ${sum.dev ? '예(개발자)' : '아니오'} |`);
  L.push(`| 플레이한 날 | ${sum.days}일 (DAY ${(sum.firstDay ?? 0) + 1} → DAY ${(sum.lastDay ?? 0) + 1}) |`);
  L.push(`| 실제 시간(틈 자름) | ${mmss(sum.seconds)} |`);
  if (sum.stop) {
    L.push('', '## 어디서 멈췄나', '', '| 날 | 단계 | 마지막 화면 | 마지막 행동 | 잔고 |', '|---|---|---|---|---|');
    const t = `${String(Math.floor(sum.stop.minute / 60)).padStart(2, '0')}:${String(sum.stop.minute % 60).padStart(2, '0')}`;
    L.push(`| DAY ${sum.stop.day + 1} ${t} | ${PHASE[sum.stop.phase] ?? sum.stop.phase} | ${sum.stop.screen ?? '-'} | ${sum.stop.action ?? '-'} | ${sum.stop.bal ?? '-'} |`);
  }
  L.push('', '## 단계별 시간', '', '| 단계 | 실제 시간 | 게임 날 | 행동 수 |', '|---|---|---|---|');
  for (const [p, v] of Object.entries(sum.phases)) L.push(`| ${PHASE[p] ?? p} | ${mmss(v.sec)} | ${v.days.size} | ${v.acts} |`);
  L.push('', '## 화면별 방문', '', '| 화면 | 연 횟수 | 머문 시간 |', '|---|---|---|');
  for (const [k, v] of top(sum.screens, 20)) L.push(`| ${k} | ${v.visits} | ${mmss(v.sec)} |`);
  L.push('', '## 고른 것 분포(많은 순 20)', '', '| 고른 것 | 횟수 |', '|---|---|');
  for (const [k, v] of top(sum.choices, 20)) L.push(`| ${k} | ${v} |`);
  L.push('', '## 행동 종류', '', '| 행동 | 횟수 | 막힘 |', '|---|---|---|');
  for (const [k, v] of top(sum.actions, 30)) L.push(`| ${k} | ${v} | ${sum.errors[k] ?? 0} |`);
  L.push('', '## 본 사건', '', '| 사건 | 열림 | 창으로 봄 | 답함 |', '|---|---|---|---|');
  const inc = Object.entries(sum.incidents).sort((a, b) => b[1].opened + b[1].answered - a[1].opened - a[1].answered);
  for (const [k, v] of inc) L.push(`| ${k} | ${v.opened} | ${v.shown} | ${v.answered} |`);
  if (!inc.length) L.push('| (없음) | 0 | 0 | 0 |');
  return L.join('\n');
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isMain) {
  const file = process.argv[2];
  if (!file) { console.error('쓰는 법: node tools/playlog-report.mjs 기록.json [--idle 초]'); process.exit(2); }
  const i = process.argv.indexOf('--idle');
  const idle = i > 0 ? Number(process.argv[i + 1]) || 300 : 300;
  let log;
  try { log = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { console.error(`기록을 읽지 못함: ${e.message}`); process.exit(1); }
  if (log?.game !== 'DEBUT' || log?.kind !== 'playlog') { console.error('DEBUT 플레이 기록이 아님'); process.exit(1); }
  console.log(render(summarize(log, idle)));
}

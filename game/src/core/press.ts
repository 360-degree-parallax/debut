// 기사 대응(DEC-093, con-05-activity §5-2): 스캔들 · 과거 발굴 · SNS 실언 기사 → 덮기 · 밝히기 · 기다리기.
// 기사 사건(data/incidents.json의 press 표시: rumor_article · opinion_drop · live_slip)은 선택지가 셋으로 같다.
// 사건 답(incidents.ts) 뒤 game.ts onIncident가 pressOnIncident를 부름 → 표의 바로 · 나중 효과를 여기서.
// 돈으로 지우고 손해 없는 길은 없다: 덮기는 돈 · 인맥 + 멤버 가드 ↑ + 다시 터질 위험(더 크게, 「덮었다」).
// 사실 여부(truth)는 숨김 — 화면 · 글에 나가지 않음. 화면 층은 pressHint(글)만 씀.
import type { Rules } from './config';
import { addSignal, feedOpen } from './feed';
import { incidentDef } from './incidents';
import type { Delta } from './events';
import type { GameState, Incident } from './model';
import { L, LIFE_TEXT, apply, brief, ensureLife, lifeRng, newsLine, say, type PressCase, type PressChoice, type PressKind } from './life';

const P = () => LIFE_TEXT.press;

/** 이 사건이 기사 대응 사건인지 → 종류. */
export function pressKind(incidentId: string): PressKind | null {
  return (incidentDef(incidentId)?.press as PressKind | undefined) ?? null;
}

/** 사건에 답한 뒤(손으로 고름 · 시한 지나 기다리기). 같은 사건 uid는 한 번만. */
export function pressOnIncident(st: GameState, R: Rules, inc: Incident, optId: string): PressCase | null {
  const kind = pressKind(inc.id);
  if (!kind || !['cover', 'reveal', 'wait'].includes(optId)) return null;
  const life = ensureLife(st);
  if (life.press.some((c) => c.uid === inc.uid)) return null;
  const X = L(R).press;
  const choice = optId as PressChoice;
  const truth = inc.story?.report?.truth ?? (inc.page8?.take ? inc.page8.code==='L4' : lifeRng(st, 'press', inc.uid).next() < X.truth[kind]);
  const c: PressCase = { uid: inc.uid, incident: inc.id, kind, members: [...inc.members], day: st.day, truth, choice, waitLeft: 0, resurfaced: false };
  life.press.push(c);
  if (life.press.length > 30) life.press.splice(0, life.press.length - 30);
  const id = `life:press:${inc.uid}`;
  const mem = c.members.filter((m) => st.members.some((x) => x.id === m));
  if (choice === 'cover') {
    const C = X.cover;
    const byMoney = st.company.balance >= C.cost;
    const deltas: Delta[] = byMoney
      ? [{ kind: 'company', key: 'balance', by: -C.cost, cat: '기사 대응' }]
      : [{ kind: 'company', key: 'trust', by: C.trust }];
    // 「나를 지운 회사」: 기사에 걸린 멤버 가드 ↑(멤버가 없으면 모두 조금)
    const who = mem.length ? mem : st.members.map((m) => m.id);
    const g = mem.length ? C.guard : C.guard / 2;
    for (const m of who) deltas.push({ kind: 'mgr', member: m, axis: 'guard', by: g });
    apply(st, R, id, 'press_cover', deltas);
    brief(st, byMoney ? P().coverMoney : P().coverNetwork);
  } else if (choice === 'reveal') {
    if (truth) {
      const V = X.reveal.true;
      apply(st, R, id, 'press_reveal', [
        { kind: 'group', key: 'popularity', by: V.popularity }, { kind: 'group', key: 'fandom', by: V.fandom }, { kind: 'group', key: 'opinion', by: V.opinion },
        ...mem.flatMap((m) => [{ kind: 'mgr' as const, member: m, axis: 'rapport' as const, by: V.rapport }, { kind: 'state' as const, member: m, stat: 'mental' as const, by: V.mental }]),
      ]);
      brief(st, P().revealTrue);
    } else {
      const V = X.reveal.false;
      apply(st, R, id, 'press_reveal', [
        { kind: 'group', key: 'opinion', by: V.opinion }, { kind: 'group', key: 'popularity', by: V.popularity },
        ...mem.map((m) => ({ kind: 'mgr' as const, member: m, axis: 'rapport' as const, by: V.rapport })),
      ]);
      brief(st, P().revealFalse);
    }
    if (!inc.story?.report&&!inc.page8&&feedOpen(st, R)) addSignal(st, R, 'press_reveal', mem.slice(0, 1));
  } else {
    c.waitLeft = X.wait.days;
    brief(st, P().wait);
  }
  return c;
}

/** 기다리기 하루치 여론 흐름: 사실이면 커짐(팬덤이 클수록 덜), 아니면 가라앉음(팬덤이 클수록 빨리). */
export function waitDrift(st: GameState, c: PressCase, R: Rules): number {
  const W = L(R).press.wait;
  const f = Math.min(1, st.group.fandom / W.fandomRef);
  return c.truth ? W.trueDrift * (1 - W.defend * f) : W.falseDrift * (0.5 + 0.5 * f);
}

/** 밤: 기다리기 흐름 · 덮은 기사가 다시 터짐. */
export function pressNight(st: GameState, R: Rules): void {
  const life = st.life;
  if (!life) return;
  const X = L(R).press;
  for (const c of life.press) {
    if (c.choice === 'wait' && c.waitLeft > 0) {
      const by = waitDrift(st, c, R);
      apply(st, R, `life:press:${c.uid}:wait${c.waitLeft}`, 'press_wait', [{ kind: 'group', key: 'opinion', by }]);
      c.waitLeft--;
      if (c.waitLeft === 0) {
        brief(st, by < 0 ? P().waitGrow : P().waitCalm);
        if (feedOpen(st, R)) addSignal(st, R, by < 0 ? 'press_wait_grow' : 'press_wait_calm', c.members.slice(0, 1));
      }
    }
    if (c.choice === 'cover' && !c.resurfaced) {
      const age = st.day - c.day;
      if (age < X.resurface.after || age > X.resurface.window) continue;
      if (lifeRng(st, 'resurface', c.uid, st.day).next() >= X.resurface.chancePerDay) continue;
      resurface(st, c, R);
    }
  }
}

/** 덮은 기사가 다시 터짐: 처음보다 큰 손해 + 「덮었다」 기사 · BUZZ. */
export function resurface(st: GameState, c: PressCase, R: Rules): void {
  const S = L(R).press.resurface;
  c.resurfaced = true;
  const mem = c.members.filter((m) => st.members.some((x) => x.id === m));
  apply(st, R, `life:press:${c.uid}:resurface`, 'press_resurface', [
    { kind: 'group', key: 'opinion', by: S.opinion }, { kind: 'group', key: 'fandom', by: S.fandom },
    ...mem.flatMap((m) => [{ kind: 'mgr' as const, member: m, axis: 'guard' as const, by: S.guard }, { kind: 'state' as const, member: m, stat: 'mental' as const, by: S.mental }]),
  ]);
  newsLine(st, `press:${c.uid}:resurface`, say(st, P().resurface, mem[0]));
  if (feedOpen(st, R)) addSignal(st, R, 'press_resurface', mem.slice(0, 1));
  brief(st, P().resurfaceBrief);
}

/** 화면용: 기사 대응 사건 카드 위 안내(바로 · 나중, 글만). 비용은 공개 값(장부). */
export function pressHint(st: GameState, incidentId: string, R: Rules): { kind: string; lines: { id: PressChoice; text: string }[]; cost: number; money: boolean } | null {
  const kind = pressKind(incidentId);
  if (!kind) return null;
  const H = P().hint;
  const C = L(R).press.cover;
  return {
    kind: P().kindName[kind],
    lines: (['cover', 'reveal', 'wait'] as PressChoice[]).map((id) => ({ id, text: H[id] })),
    cost: C.cost, money: st.company.balance >= C.cost,
  };
}

import { earn } from './exchange';
import conceptsJson from '../../data/concepts.json';
import { note } from './story-mark';
import { takeAlbumDraft, validAim } from './album-aim';
import { startProduction } from './album-producing';
import { startTeaserPlan } from './teaser-plan';
import { bSideCandidates } from './member-work';
import {approvedAlbum,look,makeBoard,matches,summary} from './album-board';
// 컴백 콘셉트 회의 · 곡마다 센터 · 서브 「분량」 톡(DEC-095 B · C, 08-spec/systems/con-05-debut-album.md §1-3 · §2).
// 화면 · 브라우저 API를 쓰지 않는다. 값은 config/rules.json team(가안), 글은 data/concepts.json(가안).
// 흐름(컴백 준비가 시작되는 아침에 열림, 창업 판): ① 이번 곡 센터(+ 「파트 다시 나누기」 선택) → ② 단톡에서 멤버 의견 → 콘셉트 카드 3장 중
//   한 장 밀기 / 멤버 뜻 전하기 / 대표에 맡기기 — 대표가 늘 최종 → ③ 타이틀곡 1 / 3(대중형 · 실력형 · 팬형) → 결과(대표 말 · 프로듀서 한 줄 · 티저 PULSE).
// 숨은 맞음(0~1) = 콘셉트 실력 축 × 멤버 실력 + 팀 분위기 + 최근 BUZZ 신호 겹침 → activity.ts 앨범 완성도 · 대중 인지 · 코어팬 배율(team.ts conceptEffect).
// 같은 콘셉트를 연달아 하면 대중 반응 ↓. 열리는 길(새 카드 해금)은 없음(사용자 고르기: 안 넣음).
import { ensureActivity } from './activity';
import { ensureChat } from './chat';
import type { ChatThread } from './chat-model';
import type { Rules } from './config';
import { applyEvent, type Delta } from './events';
import { initBudgetMeeting, levelRule, settleBasic, submitBudget, type BudgetLevel } from './budget';
import { centerRivals } from './life/bond';
import { signpostAfterConcept } from './signpost';
import { feedOpen, feedSignals, feedTeaser } from './feed';
import { clamp, type GameState, type Member } from './model';
import { ceoStyleOf } from './notebook';
import { SONG_TEXT, takeKeepForConcept } from './song';
import type { PartRank } from './profile';
import { Rng, hashStr } from './rng';
import {
  CONCEPT_DATA, PART_AXES, TEAM, blankRole, centerId, centerSeed, checkDraft, conceptDef, ensureTeam, fitAlbum, fitBand, leaderId, partChange,
  partsOf, planFor, roleHints, roleOf, titleDef, type ConceptDef, type ConceptMeeting, type PartAxis, type TitleId,
} from './team';
import { render } from '../text/josa';

// team과 서로 불러서, 어느 쪽이 먼저 열려도 되게 자료에서 바로 읽는다
const M = (conceptsJson as unknown as typeof CONCEPT_DATA).meeting;
const nm = (st: GameState, id: string | null | undefined) => (id ? st.members.find((m) => m.id === id)?.name ?? '' : '');
const fillT = (t: string, v: Record<string, string>) => render(t, v) ?? t.replace(/\{[^}]*\}/g, '').trim();
const pickBy = <X>(xs: X[], key: string): X => xs[hashStr(key) % xs.length]!;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const seedOf = (st: GameState, comeback: number) => `${st.activity?.seed ?? 0}|${comeback}|${st.members.map((m) => m.id).join(',')}`;
const nameOfConcept = (id: string | null | undefined) => conceptDef(id)?.name ?? '';

function apply(st: GameState, id: string, deltas: Delta[], R: Rules) {
  if (deltas.length) applyEvent(st, { id, day: st.day, minute: st.minute, kind: 'team', deltas, contacts: [], memories: [] }, R);
}

// ── 열기 ─────────────────────────────────────────────
/** 열어야 하나: 창업 판 · 데뷔 뒤 컴백 준비(하루 모드) · 이번 컴백 콘셉트를 아직 안 정함 · 다른 회의가 안 열림. */
export function conceptDue(st: GameState, R: Rules): boolean {
  if (!st.opening || typeof st.company.debutDay !== 'number' || !st.members.length || st.mode !== 'active') return false;
  if (st.team?.meeting || st.team?.roleOpen) return false;
  const a = ensureActivity(st, R);
  if (!a || a.phase !== 'prep' || a.comeback === null) return false;
  return !planFor(st, a.comeback);
}
export const conceptMeetingOpen = (st: GameState): ConceptMeeting | null => (st.members.length ? st.team?.meeting ?? null : null);

/** 멤버가 하고 싶은 카드: 반은 취향(시드), 반은 자기 실력 축(하고 싶은 것 ≠ 잘 맞는 것). */
function wantOf(st: GameState, m: Member, cards: ConceptDef[], comeback: number): string {
  const score = (c: ConceptDef) => (hashStr(`${seedOf(st, comeback)}|want|${m.id}|${c.id}`) % 100) / 100 + 0.6 * (mean(c.axes.map((k) => m.skills[k])) / 100);
  return cards.reduce((a, b) => (score(b) > score(a) ? b : a)).id;
}

/** 콘셉트 회의를 엶(결정적: 같은 판 · 같은 컴백 = 같은 카드 · 같은 의견). 단톡에 의견을 남김. */
export function openConceptMeeting(st: GameState, R: Rules, comeback?: number, forceBudget = false): ConceptMeeting | null {
  const t = ensureTeam(st);
  if (t.meeting) return t.meeting;
  const a = ensureActivity(st, R);
  const c = comeback ?? a?.comeback ?? null;
  if (c === null || !st.members.length) return null;
  const seed = seedOf(st, c);
  const pool = [...CONCEPT_DATA.concepts].sort((x, y) => hashStr(`${seed}|${x.id}`) - hashStr(`${seed}|${y.id}`));
  // 신호가 없는 동점은 원래 시드 순서를 유지한다.
  const recent=feedSignals(st,st.day-TEAM(R).concept.fit.buzzDays);
  const best=(list:ConceptDef[],score:(d:ConceptDef)=>number)=>list.reduce((a,b)=>score(a)>=score(b)?a:b);
  const trend=best(pool,d=>recent.filter(r=>d.buzz.includes(r.kind)).length);
  const strength=best(pool.filter(d=>d!==trend),d=>mean(st.members.map(m=>mean(d.axes.map(k=>m.skills[k])))));
  const others=pool.filter(d=>d!==trend&&d!==strength);
  const history=t.plans.slice(-2).map(p=>p.concept);
  const fresh=others.find(d=>!history.includes(d.id))??others[0]!;
  pool.splice(0,pool.length,trend,strength,fresh,...others.filter(d=>d!==fresh));
  const cards = pool.slice(0, Math.min(TEAM(R).concept.cards, pool.length));
  const board=makeBoard(st,pool.map(x=>x.id),seed);
  if(recent.some(r=>trend.buzz.includes(r.kind)))board.evidence=trend.id;
  const originalName=(id:string)=>board.originals[id]!.visual;
  const style = ceoStyleOf(st);
  const ceoPick = cards.reduce((x, y) => ((y.ceo[style] ?? 0) > (x.ceo[style] ?? 0) ? y : x)).id;
  const wants: Record<string, string> = {};
  for (const m of st.members) wants[m.id] = wantOf(st, m, cards, c);
  // 단톡
  const ch = ensureChat(st);
  const at = st.day * 1440 + st.minute;
  let k = 0;
  const lines: ChatThread['lines'] = [
    { at: at + k++, from: 'ceo', text: M.ceoOpen },
    { at: at + k++, from: 'ceo', text: fillT(M.ceoPush, { 콘셉트: originalName(ceoPick) }) },
    { at: at + k++, from: 'system', text: `프로듀서: ${M.producer}` },
  ];
  const carry = takeKeepForConcept(st, cards.map((x) => x.id), R); // 데뷔곡 첫 결산에서 가져온 것(첫 회의에 한 번)
  if (carry?.line) lines.push({ at: at + k++, from: 'system', text: `프로듀서: ${carry.line}` });
  for (const m of st.members) lines.push({ at: at + k++, from: m.id, text: fillT(pickBy(M.want, `${seed}|w|${m.id}`), { 콘셉트: originalName(wants[m.id]!) }) });
  const th: ChatThread = {
    id: `c${st.day}.${ch.seq++}:concept:group`, kind: 'group', room: 'group', tpl: 'concept-meeting',
    members: st.members.map((m) => m.id), at, lines, turn: -1, status: 'read', read: false, chosen: [], vars: {},
  };
  ch.threads.push(th);
  t.meeting = {
    board,
    comeback: c, day: st.day, step: 'center', cards: cards.map((x) => x.id), ceoPick, wants, thread: th.id,
    how: null, pushed: null, chosen: null, title: null, lines: [],
    ...(carry ? { keep: carry.keep, recommend: carry.recommend } : {}),
  };
  initBudgetMeeting(st, t.meeting, pool.map((x) => x.id), forceBudget); // DEC-129 ② 새 저장만: 제작 예산 단계 + 크게 예산이 열 카드
  return t.meeting;
}

// ── ① 이번 곡 센터 · 파트 다시 나누기 ───────────────────
/**
 * 센터를 고름(그대로여도 됨). parts를 주면 파트도 다시 나눔(축마다 메인 1 · 리드 몇 명).
 * 센터가 바뀌면 새 센터 의욕 + · 압박(멘탈 −) · 질투 씨앗, 내려온 센터 의욕 −. 파트가 오르면 의욕 + · 압박, 내리면 의욕 −.
 */
export function pickCenter(st: GameState, center: string, parts: Record<PartAxis, Record<string, PartRank>> | null, R: Rules): string | null {
  const mt = st.team?.meeting;
  if (!mt || mt.step !== 'center') return '지금은 센터를 정할 때가 아니다.';
  const before = partsOf(st);
  const err = checkDraft(st, { leader: null, center, parts: parts ?? before }, R, false);
  if (err) return err;
  const t = ensureTeam(st);
  for (const m of st.members) t.roles[m.id] ??= blankRole();
  const C = TEAM(R).center;
  const old = centerId(st);
  const deltas: Delta[] = [];
  const R2 = CONCEPT_DATA.roles;
  if (old !== center) {
    const nc = st.members.find((m) => m.id === center)!;
    deltas.push({ kind: 'state', member: center, stat: 'motivation', by: C.pickMotivation }, { kind: 'state', member: center, stat: 'mental', by: -C.pickPressure * (0.5 + nc.temper.swing / 100) });
    if (old) {
      const om = st.members.find((m) => m.id === old)!;
      deltas.push({ kind: 'state', member: old, stat: 'motivation', by: -C.dropMotivation * (1.5 - om.temper.grit / 100) });
      mt.lines.push(fillT(R2.centerOld, { 이름: om.name }));
    }
    mt.lines.push(fillT(R2.centerNew, { 이름: nc.name }));
    for (const m of st.members) t.roles[m.id]!.center = m.id === center;
    deltas.push(...centerSeed(st, center, R));
  }
  deltas.push(...centerRivals(st, center, old === center, R));
  if (parts) {
    const ch = partChange(st, before, parts, R);
    deltas.push(...ch.deltas);
    for (const m of st.members) for (const ax of PART_AXES) t.roles[m.id]!.parts[ax] = parts[ax]?.[m.id] ?? '서브';
    for (const id of ch.up) mt.lines.push(fillT(R2.partUp, { 이름: nm(st, id) }));
    for (const id of ch.down) mt.lines.push(fillT(R2.partDown, { 이름: nm(st, id) }));
  }
  apply(st, `team:center:${mt.comeback}`, deltas, R);
  note(st, R, 'SHOW/meeting', old === center ? 'keep' : 'change', 'center'); note(st, R, 'SHOW/meeting');
  mt.step = 'concept';
  // DEC-218: 제작 예산은 콘셉트를 고른 뒤. 「크게」가 열던 카드는 처음부터 보이고, 고르면 크게 결재가 나야 확정
  if (mt.budgetOn && mt.extra && !mt.cards.includes(mt.extra)) mt.cards.push(mt.extra);
  return null;
}

// ── ② 콘셉트: 한 장 밀기 / 멤버 뜻 전하기 / 대표에 맡기기 ───────────
/** 멤버 다수가 원하는 카드(같으면 카드 순서). 화면에도 보임(단톡에서 말한 것). */
export function membersPick(mt: ConceptMeeting): string {
  const n = (id: string) => Object.values(mt.wants).filter((w) => w === id).length;
  return mt.cards.reduce((a, b) => (n(b) > n(a) ? b : a));
}

/** 매니저 의견 → 대표가 정함(대표가 늘 최종). 대표 카드와 다르면 대표가 받아 줄 수도 있음(성향 · 신임, 숨김). */
export function decideConcept(st: GameState, how: 'push' | 'members' | 'ceo', card: string | null, R: Rules): string | null {
  const mt = st.team?.meeting;
  if (mt?.step === 'budget' && !mt.chosen) mt.step = 'concept'; // DEC-218 전에 저장한 회의(센터 → 예산 차례)
  if (!mt || mt.step !== 'concept') return '지금은 콘셉트를 정할 때가 아니다.';
  if (mt.budgetOn && mt.extra && !mt.cards.includes(mt.extra) && !mt.extraNo) mt.cards.push(mt.extra); // 옛 중간 저장
  const C = TEAM(R).concept;
  const target = how === 'push' ? card : how === 'members' ? membersPick(mt) : mt.ceoPick;
  if (!target || !mt.cards.includes(target)) return '카드를 골라 주세요.';
  if (mt.budgetOn && target === mt.extra && mt.budget?.level !== 'big') {
    if (mt.extraNo || mt.budget) return '카드를 골라 주세요.';
    mt.extraWanted = true;
    mt.step = 'budget';
    return null;
  }
  const deltas: Delta[] = [];
  const draft=how==='push'?mt.board?.drafts[target]:undefined;
  const proposal=draft?look(draft).family:target;
  const revised=draft&&draft.visual!==mt.board?.originals[target]?.visual;
  let chosen = mt.ceoPick, said = M.ceoSelf;
  if (how !== 'ceo') {
    if (target === mt.ceoPick&&!revised) said = M.ceoSame;
    else {
      const p = (C.accept[ceoStyleOf(st)]?.[how] ?? 0.3) + (st.company.trust - 50) * C.acceptPerTrust;
      const evidence=how==='push'&&mt.board?.evidence===target&&proposal===target?0.05:0;
      const ok = new Rng(hashStr(`${seedOf(st, mt.comeback)}|accept|${how}|${target}`)).next() < clamp(p+evidence, 0, 1);
      if(mt.board)mt.board.rejected=!ok;
      chosen = ok ? target : mt.ceoPick;
      said = ok ? M.ceoAccept : M.ceoKeep;
    }
  }
  mt.trustBefore = st.company.trust;
  if (how === 'ceo') deltas.push({ kind: 'company', key: 'trust', by: C.trust.ceo });
  if (how === 'push' && target !== mt.ceoPick) {
    deltas.push({ kind: 'company', key: 'trust', by: C.trust.push });
    for (const m of st.members) if (mt.wants[m.id] === proposal) deltas.push({ kind: 'mgr', member: m.id, axis: 'rapport', by: C.rapport.pushWanted });
  }
  if (how === 'members') {
    deltas.push({ kind: 'company', key: 'trust', by: C.trust.members });
    for (const m of st.members) deltas.push({ kind: 'mgr', member: m.id, axis: 'rapport', by: C.rapport.members });
  }
  apply(st, `team:concept:${mt.comeback}`, deltas, R);
  mt.how = how;
  mt.pushed = target;
  mt.chosen = chosen;
  earn(st,'ceo','work');
  earn(st,'producer','work');
  mt.lines.push(`대표: ${fillT(said, { 콘셉트: approvedAlbum(mt)?.visual??nameOfConcept(chosen) })}`);
  if (how === 'members') mt.lines.push(chosen === target ? M.membersHappy : M.membersTried);
  delete mt.extraWanted;
  note(st, R, 'SHOW/meeting', how, 'concept'); note(st, R, 'SHOW/meeting');
  mt.step = mt.budgetOn && !mt.budget ? 'budget' : 'title';
  return null;
}

/** 제작 예산 올리기(DEC-218): 「크게」 카드를 골라 둔 상태면, 크게가 결재될 때 그 카드로 확정하고 아니면 셋 중에서 다시 고름. */
export function meetingBudget(st: GameState, level: BudgetLevel, R: Rules): string | null {
  const err = submitBudget(st, level, R);
  const mt = st.team?.meeting;
  if (!err) { note(st, R, 'SHOW/meeting', level, 'budget'); note(st, R, 'SHOW/meeting'); }
  if (err || !mt?.extraWanted || !mt.budget) return err;
  delete mt.extraWanted;
  if (mt.budget.level === 'big') return decideConcept(st, 'push', mt.extra!, R);
  mt.extraNo = true;
  return null;
}

// ── 숨은 맞음 ─────────────────────────────────────────
/** 콘셉트 맞음(0~1, 숨김): 실력 축 · 팀 분위기 · 최근 BUZZ 겹침. */
export function conceptFit(st: GameState, id: string, R: Rules): number {
  const c = conceptDef(id);
  if (!c || !st.members.length) return 0.5;
  const W = TEAM(R).concept.fit;
  const all = mean(st.members.map((m) => mean(Object.values(m.skills))));
  const ax = mean(st.members.map((m) => mean(c.axes.map((k) => m.skills[k]))));
  const skill = clamp(0.5 + (ax - all) / W.skillSpread, 0, 1);
  const pairs = Object.values(st.rel.pairs);
  const rel = pairs.length ? clamp(0.5 + (mean(pairs.map((p) => p.combi)) - mean(pairs.map((p) => p.crack))) / 100, 0, 1) : 0.5;
  const mood = (rel + mean(st.members.map((m) => m.state.motivation)) / 100) / 2;
  const sigs = feedSignals(st, st.day - W.buzzDays);
  const buzz = sigs.length ? sigs.filter((s) => c.buzz.includes(s.kind)).length / sigs.length : 0.5;
  return clamp(W.skill * skill + W.mood * mood + W.buzz * buzz, 0, 1);
}

// ── ③ 타이틀곡 → 결과 ──────────────────────────────────
export function pickTitle(st: GameState, title: TitleId, R: Rules): string | null {
  const mt = st.team?.meeting;
  if (mt?.step === 'budget' && mt.chosen) settleBasic(st); // 예산을 안 정하고 넘어오면 기본(막힘 없음)
  if (!mt || mt.step !== 'title' || !mt.chosen) return '지금은 타이틀곡을 정할 때가 아니다.';
  const td = titleDef(title);
  if (!td) return '타이틀곡을 골라 주세요.';
  const t = ensureTeam(st);
  const C = TEAM(R).concept;
  const album=approvedAlbum(mt);
  const c = conceptDef(album?look(album).family:mt.chosen)!;
  const base=conceptFit(st,c.id,R);
  const fit=album?clamp(base+(matches(album)?0:-0.08),0,1):base;
  const display=album?album.name+' · '+summary(album):c.name;
  const prev = [...t.plans].filter((p) => p.comeback < mt.comeback).sort((x, y) => x.comeback - y.comeback).at(-1);
  const repeat = album&&prev?.album?prev.album.visual===album.visual:prev?.concept === c.id;
  const wantedBy = st.members.filter((m) => mt.wants[m.id] === c.id).map((m) => m.id);
  const band = fitBand(fit, R);
  // 앨범 완성도에 곱(이번 컴백 준비 중일 때)
  const a = st.activity;
  const budget = mt.budget ?? (mt.budgetOn ? { asked: 'basic' as const, level: 'basic' as const, verdict: null, day: st.day } : undefined);
  if (a && a.comeback === mt.comeback && a.phase === 'prep') a.album = clamp(a.album * fitAlbum(fit, R) * levelRule(budget?.level, R).album);
  const deltas: Delta[] = [];
  for (const id of wantedBy) deltas.push({ kind: 'state', member: id, stat: 'motivation', by: C.wantMotivation });
  const tired = (band === 'low' ? C.lowFitStamina : 0) + c.stamina;
  if (tired) for (const m of st.members) deltas.push({ kind: 'state', member: m.id, stat: 'stamina', by: -tired });
  apply(st, `team:title:${mt.comeback}`, deltas, R);
  const aim = validAim(st, mt.aim);
  t.plans.push({ ...(aim ? { aim } : {}), ...(album?{album:{...album}}:{}), comeback: mt.comeback, day: st.day, concept: c.id, title, fit, repeat, wanted: wantedBy.length > 0, how: mt.how ?? 'ceo', ...(budget ? { budget } : {}) });
  if (t.plans.length > 8) t.plans.splice(0, t.plans.length - 8);
  mt.title = title;
  startProduction(st, mt.comeback, R);
  const key = `${seedOf(st, mt.comeback)}|${c.id}`;
  const producer = pickBy(M.producerFit[band], `${key}|pd`);
  mt.lines.push(fillT(M.titlePicked, { 타이틀: td.name, 곡: td.line }), `프로듀서: ${producer}`);
  // 티저(PULSE 공식 글 + BUZZ)
  if (feedOpen(st, R)) {
    const L = C.teaserLikes;
    const mult = (L.min + (L.max - L.min) * fit) * (repeat ? C.repeatPub : 1);
    const lines = [...M.teaserLines[band]];
    if (repeat) lines[lines.length - 1] = M.teaserRepeat;
    const v = { 그룹: st.group.name || '우리 팀', 콘셉트: album?album.visual:c.name };
    feedTeaser(st, R, fillT(M.teaser, v), lines, mult, { tag: band === 'low' ? '비판' : band === 'high' ? '응원' : '분석', title: fillT(M.buzz[band], v) });
  }
  startTeaserPlan(st, mt.comeback, R);
  st.briefing.push(`다음 앨범 콘셉트는 「${display}」, 타이틀곡은 ${td.name}. 프로듀서: ${producer}`);
  st.log.push({ day: st.day, minute: st.minute, eventId: `team:concept:${mt.comeback}`, text: `콘셉트 「${display}」 · 타이틀 ${td.name}` });
  note(st, R, 'SHOW/meeting', title, 'title'); note(st, R, 'SHOW/meeting');
  if (takeAlbumDraft(st, 'aim', mt.comeback) && (!mt.aim || aim)) note(st, R, 'ALBUM/tracks', aim?.kind ?? 'self', 'aim');
  mt.step = 'done';
  signpostAfterConcept(st, R); // DEC-131: 첫 콘셉트 회의가 끝나면 대표가 「다음엔 크게」
  return null;
}

export function closeMeeting(st: GameState): void {
  if (st.team?.meeting?.step === 'done') st.team.meeting = null;
}

// ── 서브 「분량」 톡(밤) ──────────────────────────────
/** 활동 중 밤: 의욕이 낮은 「모두 서브」 멤버(리더 · 센터 아님)가 가끔 서운함 톡. 순환마다 한 번. 시드 난수(게임 난수 안 씀). */
export function teamNight(st: GameState, R: Rules): void {
  const t = st.team;
  const a = st.activity;
  if (!t?.set || !a || a.phase !== 'live' || a.comeback === null) return;
  const S = TEAM(R).sub;
  for (const m of st.members) {
    const r = roleOf(st, m.id);
    if (!r || r.leader || r.center || PART_AXES.some((ax) => r.parts[ax] && r.parts[ax] !== '서브')) continue;
    if (m.state.motivation >= S.motivationBelow) continue;
    const key = `${a.comeback}:${m.id}`;
    if (t.subTold.includes(key)) continue;
    if (new Rng(hashStr(`${a.seed}|sub|${key}|${st.day}`)).next() >= S.chancePerNight) continue;
    t.subTold.push(key);
    if (t.subTold.length > 40) t.subTold.splice(0, t.subTold.length - 40);
    const ch = ensureChat(st);
    const at = st.day * 1440 + Math.max(st.minute, 22 * 60);
    const say = pickBy(CONCEPT_DATA.roles.sub, key);
    ch.threads.push({
      id: `c${st.day}.${ch.seq++}:team-sub:${m.id}`, kind: 'member', room: m.id, tpl: 'team-sub', members: [m.id], at,
      lines: say.map((text, i) => ({ at: at + i, from: m.id, text })), turn: -1, status: 'read', read: false, chosen: [], vars: {},
    });
    apply(st, `team:sub:${key}`, [{ kind: 'state', member: m.id, stat: 'motivation', by: S.motivation }], R);
  }
}

// ── 화면용(숨김 값 없음) ─────────────────────────────
export interface RoleMeetingView {
  open: string;
  hints: string[];
  members: { id: string; name: string }[];
  axes: { key: PartAxis; label: string }[];
}
export function roleMeetingView(st: GameState): RoleMeetingView {
  return {
    open: CONCEPT_DATA.roles.open,
    hints: roleHintsText(st),
    members: st.members.map((m) => ({ id: m.id, name: m.name })),
    axes: PART_AXES.map((k) => ({ key: k, label: CONCEPT_DATA.roles.axes[k] })),
  };
}
const roleHintsText = (st: GameState) => roleHints(st).map((h) => h.text);

export interface ConceptMeetingView {
  step: ConceptMeeting['step'];
  center: string; // 지금 센터 이름(없으면 빈 글)
  leader: string;
  members: { id: string; name: string; center: boolean }[];
  axes: { key: PartAxis; label: string }[];
  chat: { who: string; text: string }[];
  cards: { id: string; name: string; mood: string[]; song: string; risk: string; ceo: boolean; recommended: boolean; wantedBy: string[]; wantedIds: string[]; extra: boolean }[];
  /** 「크게」 카드: 결재가 안 나 닫혔음 · 크게가 잔고에 모자라 지금은 올릴 수 없음 */
  extraClosed: boolean;
  membersPickId: string;
  /** 추천 표시 글(데뷔곡 첫 결산 keep을 이어 받은 회의만, DEC-125 ③) */
  recommendText: string;
  membersPick: string; // 멤버 다수가 원하는 카드 이름
  titles: { id: TitleId; name: string; line: string }[];
  lines: string[];
  chosen: string | null;
  /** PR #238 공백기에 낸 멤버 곡(수록곡 후보 줄). 타이틀은 여전히 대표가 정한다 */
  selfSongs: string[];
}
export function conceptMeetingView(st: GameState): ConceptMeetingView | null {
  const mt = conceptMeetingOpen(st);
  if (!mt) return null;
  const th = mt.thread ? st.chat?.threads.find((x) => x.id === mt.thread) : undefined;
  const who = (id: string) => (id === 'ceo' ? '대표' : id === 'system' ? '' : nm(st, id));
  return {
    step: mt.step,
    center: nm(st, centerId(st)),
    leader: nm(st, leaderId(st)),
    members: st.members.map((m) => ({ id: m.id, name: m.name, center: m.id === centerId(st) })),
    axes: PART_AXES.map((k) => ({ key: k, label: CONCEPT_DATA.roles.axes[k] })),
    chat: (th?.lines ?? []).map((l) => ({ who: who(l.from), text: l.text })),
    cards: mt.cards.map((id) => {
      const c = conceptDef(id)!;
      return { id, name: c.name, mood: [...c.mood], song: c.song, risk: c.risk, ceo: id === mt.ceoPick, recommended: !!mt.recommend && id === mt.recommend, wantedBy: st.members.filter((m) => mt.wants[m.id] === id).map((m) => m.name), wantedIds: st.members.filter((m) => mt.wants[m.id] === id).map((m) => m.id), extra: id === mt.extra };
    }),
    extraClosed: !!mt.extraNo,
    membersPickId: membersPick(mt),
    recommendText: mt.recommend ? SONG_TEXT.concept.recommended : '',
    membersPick: mt.board?.originals[membersPick(mt)]?.visual??nameOfConcept(membersPick(mt)),
    titles: CONCEPT_DATA.titles.map((x) => ({ ...x })),
    lines: [...mt.lines],
    chosen: mt.chosen ? nameOfConcept(mt.chosen) : null,
    selfSongs: [...(st.six?.song?.sold === false ? ['진태건 〈잔상〉 · 네 명이 녹음한 데모'] : []), ...bSideCandidates(st).map((x) => x.text)],
  };
}

/** 개발자 도구: 지금(또는 다음) 컴백으로 콘셉트 회의를 다시 엶. */
export function devConceptMeeting(st: GameState, R: Rules): ConceptMeeting | null {
  const a = ensureActivity(st, R);
  if (!a || a.comeback === null) return null;
  const t = ensureTeam(st);
  t.meeting = null;
  t.plans = t.plans.filter((p) => p.comeback !== a.comeback);
  return openConceptMeeting(st, R, a.comeback, true); // 시험 도구는 옛 판에서도 제작 예산 단계를 보여 줌
}

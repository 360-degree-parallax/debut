// 활동기 순환(DEC-085 · DEC-090): 준비 · 활동 · 공백 전환, 고정 일정 칸, 주간 순위, 결산, 목표, 그늘 사건, 숨김 값 누출, 자동 진행.
import { describe, expect, it } from 'vitest';
import actJson from '../data/activity.json';
import {
  ACT_DATA, activityView, ensureActivity, fansOf, memberLayers, pendingActivity, markSeen, proposeShift, stageChance, todaySchedule,
  weekRanking, windowOf,
} from '../src/core/activity';
import { calOf, modeOn } from '../src/core/calendar';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { endDay } from '../src/core/day';
import { ensureHand, clearSlot, placeFixed, startHandDay } from '../src/core/hand';
import { INCIDENTS, checkIncidents, incidentDef } from '../src/core/incidents';
import { Rng } from '../src/core/rng';
import type { GameState } from '../src/core/model';
import { GOALS, goalMet } from '../src/core/notebook';
import { clone, deserialize, serialize } from '../src/core/save';
import { newGame } from '../src/core/setup';
import {cashFlow} from '../src/core/cash-flow';
import { playDay, playUntil, quickGame } from './activity-sim';

const RA = R.activity;
const C0 = F.calendar.comebacks[0]!; // 시험 달력 첫 컴백 = 28
const days = (st: GameState, n: number) => { for (let i = 0; i < n; i++) endDay(st, R, F); };
const goal = (id: string) => GOALS.find((g) => g.id === id)!;
const HIDDEN = /대중 인지|코어팬|포텐|기질|화법|라포|가드|크랙|콤비|배틀|로열|케미|성향|실리|명분|완성도/;

describe('순환 · 모드', () => {
  it('준비(하루) → 쇼케이스 · 활동 4주(하루) → 결산 → 공백(주) → 대표가 다음 컴백(첫 컴백 약 4~5달) → 다시 준비', () => {
    const st = quickGame(3);
    ensureHand(st, R);
    expect(st.activity!.phase).toBe('prep');
    expect(st.activity!.comeback).toBe(C0);
    days(st, C0);
    expect(st.day).toBe(C0);
    ensureHand(st, R);
    expect(st.activity!.phase).toBe('live');
    expect(st.mode).toBe('active');
    days(st, R.offseason.calendar.activeDays);
    const a = st.activity!;
    expect(a.phase).toBe('gap');
    expect(st.mode).toBe('offseason');
    expect(a.records).toHaveLength(1);
    const next = a.records[0]!.next!;
    expect(next).toBe(C0 + RA.cycle.firstGapDays);
    expect(next - C0).toBeGreaterThanOrEqual(114); // RES-086: 신인 첫 컴백까지 114~210일
    expect(next - C0).toBeLessThanOrEqual(150);
    expect(calOf(st, F).comebacks).toContain(next);
    expect(modeOn(next - R.offseason.calendar.prepDays - 1, calOf(st, F), R)).toBe('offseason');
    expect(modeOn(next - R.offseason.calendar.prepDays, calOf(st, F), R)).toBe('active');
    expect(windowOf(next, calOf(st, F), R)).toEqual({ phase: 'live', comeback: next });
  });

  it('체급이 오르면 대표가 주기를 당김(가안 값)', () => {
    const T = RA.cycle.cycleDaysByTier;
    const tiers = R.company.tiers;
    for (let i = 1; i < tiers.length; i++) expect(T[tiers[i]!]!).toBeLessThan(T[tiers[i - 1]!]!);
  });

  it('데뷔 전(창업 판)에는 활동 상태가 없음', () => {
    const st = newGame(2, F.memberIds, R, F);
    st.company.debutDay = null;
    expect(ensureActivity(st, R, F)).toBeNull();
  });
});

describe('고정 일정 칸', () => {
  it('쇼케이스 날은 두 칸 모두 잠기고, 바꾸거나 비울 수 없음 · 하루 시작하면 쇼케이스 업무가 걸림', () => {
    const st = quickGame(4);
    days(st, C0);
    ensureHand(st, R);
    const h = st.hand!;
    expect(h.slots.am?.type).toBe('fixed');
    expect(h.slots.pm?.type).toBe('fixed');
    expect(placeFixed(st, 'am', { type: 'practice' })).toBe(false);
    clearSlot(st, 'pm');
    expect(h.slots.pm?.type).toBe('fixed');
    startHandDay(st, R);
    expect(st.running!.order.task).toBe('act_showcase_rehearsal');
    expect(st.queue[0]!.task).toBe('act_showcase');
  });

  it('활동 4주: 한 주 틀(음방 4~5 · 팬싸 1~2 · 예능 1~2 · 쉬는 날 0~1) · 사녹은 오전 · 생방 · 팬싸는 오후', () => {
    const st = quickGame(5);
    days(st, C0);
    ensureHand(st, R);
    const a = st.activity!;
    for (let k = 0; k < 4; k++) {
      const ds = Array.from({ length: 7 }, (_, i) => a.sched[C0 + 7 * k + i]!);
      const items = ds.flatMap((d) => [d.am, d.pm].filter(Boolean));
      const shows = items.filter((x) => x!.task === 'act_prerec' || x!.task === 'act_live').length;
      const signs = items.filter((x) => x!.task === 'act_fansign').length;
      const vari = items.filter((x) => x!.task === 'act_variety').length;
      expect(shows, `주 ${k}`).toBeGreaterThanOrEqual(k === 0 ? 3 : 4);
      expect(shows).toBeLessThanOrEqual(5);
      expect(signs).toBeGreaterThanOrEqual(1);
      expect(signs).toBeLessThanOrEqual(2);
      expect(vari).toBeLessThanOrEqual(2);
      expect(ds.filter((d) => d.rest).length).toBeLessThanOrEqual(1);
      for (const d of ds) {
        expect(d.am?.task === 'act_live' || d.am?.task === 'act_fansign').toBe(false);
        expect(d.pm?.task === 'act_prerec').toBe(false);
        if (d.am?.task === 'act_prerec') expect(d.am.time).toContain('06:00');
      }
    }
    // 방송 이름은 가상(DEC-091 가안) — data의 이름만
    const names = new Set(ACT_DATA.shows.map((s) => s.name));
    for (const d of Object.values(a.sched)) for (const it of [d.am, d.pm]) if (it?.show) expect(names.has(ACT_DATA.shows.find((s) => s.id === it.show)!.name)).toBe(true);
  });

  it('사녹 날: 오전만 잠기고 오후는 손패 · 준비 기간 고정 일정은 정한 날 한 칸만', () => {
    const st = quickGame(6);
    days(st, C0);
    ensureHand(st, R);
    const a = st.activity!;
    const pre = Object.entries(a.sched).find(([d, s]) => Number(d) > C0 && s.am?.task === 'act_prerec' && !s.pm);
    if (pre) {
      days(st, Number(pre[0]) - st.day);
      ensureHand(st, R);
      expect(st.hand!.slots.am?.type).toBe('fixed');
      expect(st.hand!.slots.pm).toBeNull();
      expect(placeFixed(st, 'pm', { type: 'practice' })).toBe(true);
    }
    const p = quickGame(6);
    let locked = 0;
    for (let d = 0; d < 14; d++) { ensureHand(p, R); if (Object.keys(todaySchedule(p, R, F)).length) locked++; days(p, 1); }
    expect(locked).toBe(2 * RA.prep.fixedDays.length);
  });
});

describe('주간 순위 · 결산', () => {
  it('같은 상태면 같은 순위(시드 고정) · 게임 난수를 건드리지 않음 · 경쟁 팀은 가상 + 노바 레이블(못 고른 후보)', () => {
    const st = quickGame(7);
    days(st, C0 + 20);
    const a = st.activity!;
    const rng0 = st.rng;
    const x = weekRanking(st, a, 1, R), y = weekRanking(clone(st), clone(st).activity!, 1, R);
    expect(x.list.map((e) => e.name)).toEqual(y.list.map((e) => e.name));
    expect(st.rng).toBe(rng0);
    expect(x.list.some((e) => e.id === 'nova')).toBe(true);
    expect(x.list.filter((e) => e.us)).toHaveLength(1);
  });

  it('노바 레이블 신인조 = 셀렉 탈락 후보 이름 + 남은 24인', () => {
    const st = newGame(8, F.memberIds, R, F);
    st.otherCompany = [{ id: 'T20', name: '가나다', route: null, day: 0, why: '셀렉 탈락' }];
    const a = ensureActivity(st, R, F)!;
    expect(a.nova.members[0]).toBe('가나다');
    expect(a.nova.members).toHaveLength(5);
    expect(a.nova.label).toBe('노바 레이블');
  });

  it('주마다 순위 카드 · 상위 3 = 1위 후보, 1등 = 1위 · 결산 장(최고 순위 · 1위 · 팬 · 음원 · 여론 · 정산 · 늘어난 팬)', () => {
    const st = quickGame(9);
    playUntil(st, C0 + 28);
    const a = st.activity!;
    expect(a.ranks).toHaveLength(4);
    for (const r of a.ranks) {
      expect(r.nominee).toBe(r.rank <= 3 || (r.easy && r.rank <= RA.ranking.easyNomineeRank));
      expect(r.win).toBe(r.rank === 1);
      expect(r.top).toHaveLength(3);
    }
    const rec = a.records[0]!;
    expect(rec.bestRank).toBe(Math.min(...a.ranks.map((r) => r.rank)));
    expect(rec.shows).toBeGreaterThan(10);
    expect(rec.fans.core + rec.fans.light).toBeGreaterThan(0);
    expect(rec.gain.core + rec.gain.light).toBeGreaterThan(0);
    expect(rec.revenue).toBe(rec.albumSales * RA.settle.albumPrice);
    expect(rec.production).toBe(Math.round(RA.settle.productionByTier['신생']! * (rec.debut ? RA.settle.debutProduction ?? 1 : 1))); // 데뷔 앨범은 배율
    expect(st.reports?.some((r) => r.book.in['앨범'] || r.book.out['앨범 제작']) || (st.ledger!.in['앨범'] ?? 0) > 0 || (st.ledger!.out['앨범 제작'] ?? 0) > 0).toBe(true);
    // 손질 2: 데뷔 앨범 제작비는 결산 날 한 번만(debutPayAtSettle), 결산이 끝나면 낼 차례 표시가 없음
    const paid = [...(st.reports ?? []).map((r) => r.book.out['앨범 제작'] ?? 0), st.ledger!.out['앨범 제작'] ?? 0].reduce((x, y) => x + y, 0);
    if (rec.debut && RA.settle.debutPayAtSettle) expect(paid).toBe(rec.production);
    expect(a.productionDue).toBeUndefined();
    // 모달 차례: 안 본 순위 → 결산
    expect(pendingActivity(st)?.kind).toBe('rank');
    markSeen(st, 'rank');
    expect(pendingActivity(st)?.kind).toBe('settle');
    markSeen(st, 'settle');
    expect(pendingActivity(st)).toBeNull();
  });

  it('무대 성공 가능성은 멤버 실력 · 체력 · 앨범으로(매니저 기술 아님) · 사녹 보너스', () => {
    const st = quickGame(10);
    ensureActivity(st, R, F);
    const base = stageChance(st, R);
    expect(stageChance(st, R, { prerec: true })).toBeGreaterThan(base);
    for (const k of Object.keys(st.manager.xp)) st.manager.xp[k] = 100;
    expect(stageChance(st, R)).toBe(base);
    for (const m of st.members) m.skills.vocal += 20;
    expect(stageChance(st, R)).toBeGreaterThan(base);
  });
});

describe('목표 장부는 활동 기록으로', () => {
  it('첫 활동을 마치면 음방 출연이 이뤄짐(인기 문턱 아님) · 1위 후보 · 1위는 실제 순위로', () => {
    const st = quickGame(11);
    playUntil(st, C0 + 28);
    const a = st.activity!;
    expect(goalMet(st, goal('music_show'), R)).toBe(true);
    expect(goalMet(st, goal('first_nominee'), R)).toBe(a.ranks.some((r) => r.nominee));
    expect(goalMet(st, goal('music_show_win'), R)).toBe(a.ranks.some((r) => r.win));
    expect(st.goals?.['music_show']).toBeDefined();
  });

  it('연말 시상식: 해마다 정한 날 밤에 시상식(데이터) 두 개를 판정 · 첫 해는 신인상', () => {
    const st = quickGame(12);
    playUntil(st, RA.award.day + 1);
    const a = st.activity!;
    expect(a.awards.map((x) => x.award)).toEqual(ACT_DATA.awards.map((x) => x.name));
    for (const x of a.awards) expect([null, '신인상', '인기상']).toContain(x.prize); // DEC-093: 인기상 추가
    expect(goalMet(st, goal('year_award'), R)).toBe(a.awards.some((x) => x.prize));
  });
});

describe('당기기 · 미루기', () => {
  it('제안하면 신임을 쓰고, 대표가 받으면 달력이 바뀜 · 준비 중 미루기는 준비가 길어짐(오늘 모드 그대로)', () => {
    let pushed = false;
    for (let seed = 1; seed <= 12 && !pushed; seed++) {
      const st = quickGame(seed);
      ensureHand(st, R);
      st.company.ceoStyle = '인정';
      const t0 = st.company.trust;
      const r = proposeShift(st, 'push', R, F);
      expect(r.ok).toBe(true);
      expect(st.company.trust).toBeLessThan(t0);
      if (!r.accepted) continue;
      pushed = true;
      const cal = calOf(st, F);
      expect(cal.comebacks).toContain(C0 + RA.shift.days);
      expect(modeOn(st.day, cal, R)).toBe('active');
      expect(st.activity!.comeback).toBe(C0 + RA.shift.days);
      days(st, 1);
      expect(st.activity!.cycle).toBe(1); // 같은 순환
    }
    expect(pushed).toBe(true);
  });
  it('활동 중 · 횟수를 넘기면 못 함', () => {
    const st = quickGame(2);
    days(st, C0);
    ensureHand(st, R);
    expect(proposeShift(st, 'pull', R, F).ok).toBe(false);
    const g = quickGame(2);
    ensureHand(g, R);
    for (let i = 0; i < RA.shift.maxPerCycle; i++) proposeShift(g, 'push', R, F);
    expect(proposeShift(g, 'push', R, F).ok).toBe(false);
  });
});

describe('그늘 사건(DEC-085 §5)', () => {
  const ids = ['ceo_fansign_more', 'ceo_prerec_streak', 'ceo_diet_order', 'ceo_overseas_add', 'act_sasaeng_cam', 'act_schedule_cancel', 'act_fan_obsess'];
  it('일곱 장면이 데이터에 있고 데뷔 뒤 사건 · 대표 지시는 성향 배율', () => {
    for (const id of ids) {
      const d = incidentDef(id)!;
      expect(d, id).toBeDefined();
      expect(d.t?.period).toBe('post');
      if (d.family === '대표 지시') expect(d.t?.ceo).toBeTruthy();
    }
  });
  it('숫자로 정답이 없음: 어느 선택지도 회사 · 팬 · 멤버를 모두 좋게 하지 않음', () => {
    for (const id of ids) {
      for (const o of incidentDef(id)!.options) {
        const e = { ...(o.effects ?? {}), ...(o.success ?? {}) };
        const good = (re: RegExp) => Object.entries(e).some(([k, v]) => re.test(k) && v > 0);
        const bad = (re: RegExp) => Object.entries(e).some(([k, v]) => re.test(k) && v < 0);
        const company = /^co\./, people = /^(m|all|others)\./, fans = /^group\./;
        const allGood = good(company) && good(people) && good(fans) && !bad(company) && !bad(people) && !bad(fans);
        expect(allGood, `${id}/${o.id}`).toBe(false);
      }
    }
    expect(INCIDENTS.length).toBeGreaterThanOrEqual(46);
  });
  it('활동 중에만: 사녹 연속 · 일정 취소 · 과몰입 · 금지 촬영은 공백기엔 안 열리고, 활동 중엔 열림', () => {
    const live = ['ceo_prerec_streak', 'act_schedule_cancel', 'act_fan_obsess', 'ceo_fansign_more'];
    const run = (phase: 'gap' | 'live', vit = 5) => {
      const st = quickGame(13);
      ensureActivity(st, R, F);
      st.activity!.phase = phase;
      for (const m of st.members) { m.state.stamina = vit; m.state.mental = vit; }
      const rng = new Rng(5);
      const seen = new Set<string>();
      for (let i = 0; i < 300; i++) {
        st.incidents = []; st.cooldown = {};
        for (const inc of checkIncidents(st, rng, 4, R)) seen.add(inc.id);
      }
      return seen;
    };
    // 하루 가벼운 사건 1건(softPerDay 1)이라 지친 날(문턱 사건)에 가려지니, 멀쩡한 상태(55)도 따로 돌려 합침
    const gap = new Set([...run('gap'), ...run('gap', 55)]), on = new Set([...run('live'), ...run('live', 55)]);
    for (const id of live) expect(gap.has(id), id).toBe(false);
    expect(on.has('act_schedule_cancel')).toBe(true);
    expect(live.some((id) => id !== 'act_schedule_cancel' && on.has(id))).toBe(true);
  });
});

describe('숨김 값 누출 없음 · 세 겹', () => {
  it('화면용 값(activityView · 세 겹 · 순위 카드 · 결산 글 · 준비 카드)에 숨김 값 · 숫자 숨김 이름이 없음', () => {
    const st = quickGame(14);
    playUntil(st, C0 + 28);
    const a = st.activity!;
    const v = activityView(st, R, F)!;
    const json = JSON.stringify(v);
    for (const m of st.members) {
      expect(json).not.toContain(String(Math.round(a.pub[m.id]!)) + '.');
      const L = memberLayers(st, m.id)!;
      for (const t of [L.pub, L.real, L.fan]) { expect(t).not.toMatch(/[0-9]/); expect(t).not.toMatch(HIDDEN); }
    }
    expect(Object.keys(v).sort()).toEqual(['canShift', 'comebackIn', 'fans', 'line', 'phase', 'producer', 'rest', 'today']);
    expect(v.fans).toEqual(fansOf(a, st, R));
    expect(json).not.toMatch(HIDDEN);
    for (const r of a.ranks) expect(Object.keys(r)).not.toContain('score');
    const texts = [
      ...Object.values(ACT_DATA.lines), ...Object.values(ACT_DATA.producer).flat(), ...Object.values(ACT_DATA.cardReason).flat(),
      ...Object.values(ACT_DATA.layers.pub), ...Object.values(ACT_DATA.layers.real), ...Object.values(ACT_DATA.layers.fan),
    ];
    for (const t of texts) { expect(t).not.toMatch(HIDDEN); expect(t.replace(/\{[^}]*\}/g, '').replace(/1위/g, '')).not.toMatch(/[0-9]/); }
    for (const c of st.hand?.cards ?? []) expect(c.reason).not.toMatch(/[0-9{}]/);
  });
  it('실제 방송 · 플랫폼 이름을 쓰지 않음(가상 이름만)', () => {
    const real = /엠카|뮤직뱅크|음악중심|인기가요|쇼챔|더쇼|KBS|MBC|SBS|Mnet|멜론|위버스|버블/;
    expect(JSON.stringify(actJson)).not.toMatch(real);
  });
});

describe('저장 · 자동 진행', () => {
  it('활동 중 저장 → 불러오기 → 같은 입력이면 같은 결과(저장 판 그대로, 선택 칸)', () => {
    const st = quickGame(15);
    playUntil(st, C0 + 9);
    const back = deserialize(serialize(st));
    expect(back.version).toBe(st.version);
    for (let i = 0; i < 6; i++) { playDay(st); playDay(back); }
    expect(serialize(back)).toBe(serialize(st));
  });
  it('옛 저장(활동 칸 없음)도 이어서 활동 상태를 만듦', () => {
    const st = quickGame(16);
    days(st, C0 + 3);
    const old = JSON.parse(serialize(st));
    delete old.activity;
    const back = deserialize(JSON.stringify(old));
    expect(() => playDay(back)).not.toThrow();
    expect(back.activity!.phase).toBe('live');
  });
  it('시드 하나로 첫 컴백(다음 활동)까지 오류 없이 · 순위 · 결산 · 숫자 범위', () => {
    for (const seed of [21, 22, 23]) {
      const st = quickGame(seed);
      const until = C0 + RA.cycle.firstGapDays + R.offseason.calendar.activeDays;
      expect(() => playUntil(st, until)).not.toThrow();
      expect(st.day).toBeGreaterThanOrEqual(until);
      const a = st.activity!;
      expect(a.records.length).toBe(2);
      expect(a.records[1]!.comeback).toBe(C0 + RA.cycle.firstGapDays);
      for (const m of st.members) {
        for (const v of [a.pub[m.id]!, a.core[m.id]!]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(100); }
        for (const k of ['stamina', 'mental', 'motivation'] as const) { expect(m.state[k]).toBeGreaterThanOrEqual(0); expect(m.state[k]).toBeLessThanOrEqual(100); }
      }
      expect(a.album).toBeGreaterThanOrEqual(0);
      expect(a.album).toBeLessThanOrEqual(100);
      expect(Number.isFinite(st.company.balance)).toBe(true);
    }
  });
  it('같은 시드면 같은 판', () => {
    const a = quickGame(30), b = quickGame(30);
    playUntil(a, 70); playUntil(b, 70);
    expect(serialize(a)).toBe(serialize(b));
  });
});

it('컴백 제작비는 결산 주에만 예상 잔고에서 빼고 저장 후에도 한 번만 청구한다',()=>{
 const st=quickGame(21),next=C0+RA.cycle.firstGapDays;
 playUntil(st,next+1);
 const cost=st.activity!.production;
 expect(cost).toBeGreaterThan(0);
 expect(st.activity!.productionDue).toBe(true);
 expect(cashFlow(st,R).production).toBe(0);
 const s=deserialize(serialize(st));
 playUntil(s,next+R.offseason.calendar.activeDays-1);
 const before=cashFlow(s,R);
 expect(before.production).toBe(cost);
 expect(before.remaining).toBe(s.company.balance-before.fixed-before.booked-cost);
 const spent=()=>[...(s.reports??[]).map(r=>r.book.out['앨범 제작']??0),s.ledger!.out['앨범 제작']??0].reduce((a,b)=>a+b,0);
 const paid=spent();
 expect(paid).toBe(st.activity!.records[0]!.production);
 playDay(s);
 expect(spent()-paid).toBe(cost);
 expect(s.activity!.productionDue).toBeUndefined();
 expect(cashFlow(s,R).production).toBe(0);
});

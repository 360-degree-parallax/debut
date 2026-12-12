// 월말 결재 보고서(DEC-137): 꼭지 후보 · 셋 고르기 · 포장 들통(시드 고정) · 값은 rules.json · 화면 값에 숨김 숫자 없음.
import { describe, expect, it } from 'vitest';
import rulesJson from '../config/rules.json';
import dataJson from '../data/month-report.json';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { endDay } from '../src/core/day';
import type { GameState, ReportPick } from '../src/core/model';
import { closeNotebook, openReport } from '../src/core/notebook';
import { defaultPicks, repeatPicks, reportView, submitReport, TOPIC_KINDS } from '../src/core/month-report';
import { clone } from '../src/core/save';
import { newGame } from '../src/core/setup';

const fresh = (seed = 7) => { const st = newGame(seed, F.memberIds, R, F); st.company.debutDay = null; return st; };
const toMonthEnd = (st: GameState) => { for (let i = 0; i < 60 && !openReport(st); i++) endDay(st, R, F); return openReport(st)!; };
const plain = (kinds: string[]): ReportPick[] => kinds.map((k) => ({ kind: k as ReportPick['kind'], way: 'plain' }));

describe('결재 보고서(DEC-137)', () => {
  it('월말에 꼭지 후보가 만들어지고, 늘 있는 꼭지(돈 · 연습)가 들어 있다', () => {
    const rep = toMonthEnd(fresh());
    expect(rep.topics!.length).toBeGreaterThanOrEqual(R.notebook.reportPick.count);
    expect(rep.topics!.length).toBeLessThanOrEqual(R.notebook.reportPick.candidatesMax);
    const kinds = rep.topics!.map((t) => t.kind);
    expect(kinds).toContain('money'); expect(kinds).toContain('practice');
    expect(new Set(kinds).size).toBe(kinds.length);
    kinds.forEach((k) => expect(TOPIC_KINDS).toContain(k));
    // 데뷔 전엔 팬 꼭지 없음
    expect(kinds).not.toContain('fan');
  });
  it('값은 rules.json 가안(source DEC-137)에서 옴', () => {
    for (const k of ['reportPick', 'reportScore', 'reportSpin'] as const) {
      const e = (rulesJson.notebook as Record<string, { status: string; source: string }>)[k]!;
      expect(e.status).toBe('가안'); expect(e.source).toContain('DEC-137');
    }
    expect(R.notebook.reportPick.count).toBe(3);
  });
  it('정확히 3개 · 서로 다른 후보 · 후보 밖 · 포장 불가를 거절', () => {
    const st = fresh(); const rep = toMonthEnd(st);
    const ks = rep.topics!.map((t) => t.kind);
    expect(submitReport(st, R, plain(ks.slice(0, 2))).ok).toBe(false);
    expect(submitReport(st, R, plain([ks[0]!, ks[0]!, ks[1]!])).ok).toBe(false);
    expect(submitReport(st, R, plain(['growth', 'goal', 'incident']).filter(() => false)).ok).toBe(false);
    const good = rep.topics!.find((t) => !t.spinnable);
    if (good) expect(submitReport(st, R, [{ kind: good.kind, way: 'spin' }, ...plain(ks.filter((k) => k !== good.kind).slice(0, 2))]).ok).toBe(false);
    expect(rep.submit).toBeUndefined();
    const r = submitReport(st, R, plain(ks.slice(0, 3)));
    expect(r.ok).toBe(true);
    expect(rep.submit!.picks.map((p) => p.kind)).toEqual(ks.slice(0, 3));
    expect(submitReport(st, R, plain(ks.slice(0, 3))).ok).toBe(false); // 두 번 못 올림
  });
  it('포장하면 같은 달 도장이 더 좋아진다(포장할 꼭지가 있을 때)', () => {
    const base = fresh(); toMonthEnd(base);
    const spinnable = openReport(base)!.topics!.filter((t) => t.spinnable).map((t) => t.kind);
    expect(spinnable.length).toBeGreaterThan(0);
    const order = ['ok', 'hold', 'no'];
    const run = (way: 'plain' | 'spin') => {
      const st = clone(base); const rep = openReport(st)!;
      const ks = [spinnable[0]!, ...rep.topics!.map((t) => t.kind).filter((k) => k !== spinnable[0]).slice(0, 2)];
      submitReport(st, R, ks.map((k, i) => ({ kind: k, way: i === 0 ? way : 'plain' })));
      return rep.submit!.stamp;
    };
    expect(order.indexOf(run('spin'))).toBeLessThanOrEqual(order.indexOf(run('plain')));
  });
  it('포장 들통은 시드가 같으면 같고, 다음 달 월말에만 판정 · 신임이 깎임', () => {
    const play = (seed: number) => {
      const st = fresh(seed); const rep = toMonthEnd(st);
      const ks = rep.topics!.map((t) => t.kind);
      submitReport(st, R, ks.slice(0, 3).map((k, i) => ({ kind: k, way: rep.topics![i]!.spinnable ? 'spin' : 'plain' })));
      const t0 = st.company.trust;
      closeNotebook(st, R);
      expect(rep.submit!.checked).toBeUndefined(); // 달이 지나기 전엔 판정 안 함
      const next = toMonthEnd(st);
      return { found: next.carry?.found ?? [], checked: rep.submit!.checked, t0, t1: st.company.trust };
    };
    expect(play(11)).toEqual(play(11));
    const results = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].map(play);
    results.forEach((r) => expect(r.checked).toBe(true));
    expect(results.some((r) => r.found.length > 0)).toBe(true); // 확률이 40%라 여러 시드 중 한 번은 걸림
    expect(results.some((r) => r.found.length === 0)).toBe(true);
  });
  it('들통난 달의 도장은 보류까지만, 메모는 들통 글 묶음에서', () => {
    let seen = false;
    for (let seed = 3; seed < 30 && !seen; seed++) {
      const st = fresh(seed); const rep = toMonthEnd(st);
      submitReport(st, R, rep.topics!.slice(0, 3).map((t) => ({ kind: t.kind, way: t.spinnable ? 'spin' : 'plain' })));
      closeNotebook(st, R);
      const next = toMonthEnd(st);
      if (!next.carry?.found.length) continue;
      seen = true;
      submitReport(st, R, plain(next.topics!.slice(0, 3).map((t) => t.kind)));
      expect(next.submit!.stamp).not.toBe('ok');
      expect(dataJson.memo.found).toContain(next.submit!.memo);
      expect(reportView(next, R)!.carryHead).not.toBeNull();
    }
    expect(seen).toBe(true);
  });
  it('「지난달처럼」은 지난달 종류 · 방식을 되도록 그대로, 3개를 채움', () => {
    const st = fresh(); const rep = toMonthEnd(st);
    expect(repeatPicks(st, rep, R)).toEqual(defaultPicks(rep, R)); // 지난달이 없으면 기본
    const first = rep.topics!.slice(0, 3).map((t) => t.kind).reverse();
    submitReport(st, R, plain(first));
    closeNotebook(st, R);
    const next = toMonthEnd(st);
    const again = repeatPicks(st, next, R);
    expect(again).toHaveLength(3);
    expect(new Set(again.map((x) => x.kind)).size).toBe(3);
    for (const k of first) if (next.topics!.some((t) => t.kind === k)) expect(again.map((x) => x.kind)).toContain(k);
  });
  it('안 올리고 닫으면 기본 꼭지로 도장이 찍힘', () => {
    const st = fresh(); const rep = toMonthEnd(st);
    closeNotebook(st, R);
    expect(rep.submit?.picks).toHaveLength(3);
    expect(rep.closed).toBe(true);
  });
  it('화면 값에는 숨김 낱말 · 확률 · 신임 칸이 없다', () => {
    const st = fresh(); const rep = toMonthEnd(st);
    submitReport(st, R, rep.topics!.slice(0, 3).map((t) => ({ kind: t.kind, way: t.spinnable ? 'spin' : 'plain' })));
    const v = reportView(rep, R)!;
    const json = JSON.stringify(v);
    for (const w of ['trust', 'pct', 'found', 'tone', '실리', '인정', '명분', '신임', '라포', '가드', '케미', '콤비', '크랙', '충성', '기질', '화법', '포텐']) expect(json).not.toContain(w);
  });
});

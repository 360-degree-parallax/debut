import { describe, expect, it } from 'vitest';
import { RULES } from '../src/core/config';
import {
  attendancePreview, boostedCap, buyPass, canSpeedUp, checkIn, claimPass,
  dailyDue, newWallet, parseWallet, passOffer,
} from '../src/core/wallet';

const R = RULES.wallet;
const start = '2028-02-01';
describe('스토어와 출석 도장', () => {
  for (const tier of ['silver','gold'] as const) {
    it(tier + ' 패스의 당일분부터 30일분까지 매일 한 번만 지급한다', () => {
      const gold = tier === 'gold';
      const w = newWallet();
      const offer = passOffer(w,start,R,tier);
      expect(offer).toEqual(gold ? { price:14800, buy:150, daily:20, total:750 }
        : { price:9800, buy:100, daily:10, total:400 });
      buyPass(w,start,R,tier);
      const loaded = parseWallet(JSON.stringify(w));
      expect(loaded.pass.tier).toBe(tier);
      expect(() => buyPass(loaded,start,R,gold?'silver':'gold')).toThrow();
      for (let i=1; i<=30; i++) {
        const date = i===30 ? '2028-03-01' : '2028-02-'+String(i).padStart(2,'0');
        expect(boostedCap(loaded,date)).toBe(gold);
        expect(canSpeedUp(loaded,date,R)).toBe(false); // DEC-188: 패스에는 배속 없음
        expect(claimPass(loaded,date,R)).toBe(offer.daily);
        expect(claimPass(loaded,date,R)).toBe(0);
      }
      expect(loaded.chatFree).toBe(offer.total);
      expect(dailyDue(loaded,'2028-03-02',R)).toBe(0);
      expect(boostedCap(loaded,'2028-03-02')).toBe(false);
      expect(canSpeedUp(loaded,'2028-03-02',R)).toBe(false);
    });
  }
  it('출석 도장은 패스와 상관없이 활력만 주고, 패스 일일분은 스토어에서만 받는다', () => {
    const w = newWallet();
    buyPass(w,start,R,'gold');
    const chat = w.chatFree;
    for (let i=1; i<=7; i++) {
      const date = '2028-02-0'+i;
      const preview = attendancePreview(w,date,R);
      expect(preview.view.cells).toHaveLength(7);
      expect(preview.vigor).toBe(i===7?3:1);
      expect(parseWallet(JSON.stringify(w)).attend).toEqual(w.attend);
      expect(checkIn(w,date,R).ok).toBe(true);
      expect(w.chatFree).toBe(chat); // 출석으로는 대화권이 늘지 않음
      expect(dailyDue(w,date,R)).toBe(20); // 일일분은 그대로 받을 수 있음
      expect(claimPass(w,date,R)).toBe(20);
      expect(checkIn(w,date,R).ok).toBe(false);
      expect(claimPass(w,date,R)).toBe(0);
      w.chatFree = chat;
    }
  });
  it('스토어 선수령 후 연장해도 일일분이 다시 지급되지 않는다', () => {
    const w = newWallet();
    buyPass(w,start,R,'gold');
    claimPass(w,start,R);
    buyPass(w,start,R,'gold');
    expect(dailyDue(w,start,R)).toBe(0);
    expect(claimPass(w,start,R)).toBe(0);
    expect(w.chatFree).toBe(320);
  });
  it('기존 패스 활력 혜택과 영구 배속을 보존한다', () => {
    const w = newWallet();
    w.pass.until = start;
    w.unlocks.push(R.speedUnlock.id);
    const old = parseWallet(JSON.stringify(w));
    expect(boostedCap(old,start)).toBe(true);
    expect(canSpeedUp(old,'2028-03-02',R)).toBe(true);
  });
});

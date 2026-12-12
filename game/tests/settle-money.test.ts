import { describe, expect, it } from 'vitest';
import { settleMoneyText } from '../src/ui/num';

describe('정산서 작은 금액 표시 (DEC-135)', () => {
  it('1만 원 미만은 「1만 원 미만」으로 묶고 부호 뜻을 지킴', () => {
    expect(settleMoneyText(1667, false, '−')).toBe('−1만 원 미만');
    expect(settleMoneyText(-1667, true)).toBe('−1만 원 미만');
    expect(settleMoneyText(9999, true)).toBe('+1만 원 미만');
    expect(settleMoneyText(500)).toBe('1만 원 미만');
    expect(settleMoneyText(300, false, '+')).toBe('+1만 원 미만');
  });
  it('0원과 1만 원 이상은 그대로(null)', () => {
    expect(settleMoneyText(0)).toBeNull();
    expect(settleMoneyText(10000)).toBeNull();
    expect(settleMoneyText(-10000, true)).toBeNull();
    expect(settleMoneyText(310000, false, '−')).toBeNull();
  });
});

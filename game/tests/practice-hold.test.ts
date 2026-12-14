import {afterEach,expect,it,vi} from 'vitest';
import {practiceHold} from '../src/ui/PracticeNext';

afterEach(()=>{vi.useRealTimers();});
it('짧게 눌렀다 놓으면 한 번만 진행한다',()=>{
  vi.useFakeTimers();
  const step=vi.fn(),h=practiceHold(step);
  h.start(5);vi.advanceTimersByTime(349);h.release(5);h.click(false);
  vi.advanceTimersByTime(1000);
  expect(step).toHaveBeenCalledTimes(1);
});
it('누르는 동안 반복하고 손을 떼는 클릭은 흘려보낸다',()=>{
  vi.useFakeTimers();
  const step=vi.fn(),h=practiceHold(step);
  h.start(3);vi.advanceTimersByTime(350);
  expect(step).toHaveBeenCalledTimes(1);
  h.release(4);vi.advanceTimersByTime(360);
  expect(step).toHaveBeenCalledTimes(3);
  h.release(3);h.click(false);vi.advanceTimersByTime(1200);
  expect(step).toHaveBeenCalledTimes(3);
  h.click(true);expect(step).toHaveBeenCalledTimes(4);
});
it('취소·화면 전환과 일정 경계에서 멈추고 다음 탭을 받는다',()=>{
  vi.useFakeTimers();
  const step=vi.fn(),h=practiceHold(step);
  h.start(2);h.cancel(2);h.click(false);
  expect(step).not.toHaveBeenCalled();
  h.start(3);vi.advanceTimersByTime(350);h.cancel();vi.advanceTimersByTime(1000);h.click(false);
  expect(step).toHaveBeenCalledTimes(1);
  h.start(4);h.release(4);h.click(false);expect(step).toHaveBeenCalledTimes(2);
});
it('안내는 탭과 취소에 남고 첫 반복이 시작될 때만 해제한다',()=>{
  vi.useFakeTimers();
  const learned=vi.fn(),h=practiceHold(vi.fn(),learned);
  h.start(1);vi.advanceTimersByTime(300);h.release(1);h.click(false);
  h.start(2);h.cancel();vi.advanceTimersByTime(500);
  expect(learned).not.toHaveBeenCalled();
  h.start(3);vi.advanceTimersByTime(350);expect(learned).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(900);h.release(3);expect(learned).toHaveBeenCalledTimes(1);
});

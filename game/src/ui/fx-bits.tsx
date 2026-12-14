// 기다림 표시: 돌아가는 원(저장 · 불러오기) · 점 세 개 통통(AI 답 입력 중). 화면 전용.
// 원은 0.3초 안에 끝나면 보이지 않음(깜빡임 막기). 움직임 줄이기면 멈춘 모양. 자동화 브라우저에서도 그대로 그림(자리를 차지하지 않는 작은 인라인 요소).
import { useEffect, useState } from 'preact/hooks';
import '../fx/fx.css';

export const SPINNER_DELAY_MS = 300;
/** busy가 delay 넘게 이어질 때만 true. 짧게 끝나면 한 번도 안 보임. */
export function useDelayed(busy: boolean, delay = SPINNER_DELAY_MS): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!busy) { setOn(false); return; }
    const t = setTimeout(() => setOn(true), delay);
    return () => clearTimeout(t);
  }, [busy, delay]);
  return on;
}

export function Spinner({ busy, label }: { busy: boolean; label?: string }) {
  const show = useDelayed(busy);
  return show ? <span class="fxb-spin" role="status" aria-label={label ?? '…'} /> : null;
}

export function TypingDots({ show }: { show: boolean }) {
  return show ? <span class="fxb-dots" role="status" aria-label="…"><i /><i /><i /></span> : null;
}

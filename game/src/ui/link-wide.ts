import { useEffect, useState } from 'preact/hooks';

/** 가로폰 · 웹: 폭 600px 이상 가로 화면에서만 LINK를 두 열(목록 38% · 상세 62%)로 씀. 세로 · 좁은 화면은 목록 → 상세 → 목록. */
export const WIDE_QUERY = '(min-width: 600px) and (orientation: landscape)';

export function useWide(): boolean {
  const get = () => typeof matchMedia === 'function' && matchMedia(WIDE_QUERY).matches;
  const [wide, setWide] = useState(get);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const q = matchMedia(WIDE_QUERY);
    const on = () => setWide(q.matches);
    on();
    q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, []);
  return wide;
}

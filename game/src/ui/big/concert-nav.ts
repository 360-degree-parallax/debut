// 「공연 준비」 화면을 여는 신호(TEAM 그룹 화면 · POST 대표 메일). App의 ConcertHost가 듣는다.
import { useEffect, useState } from 'preact/hooks';

let open = false;
const subs = new Set<(v: boolean) => void>();
const set = (v: boolean) => { open = v; subs.forEach((f) => f(v)); };
export const openConcertDesk = () => set(true);
export const closeConcertDesk = () => set(false);
export function useConcertDesk(): boolean {
  const [v, show] = useState(open);
  useEffect(() => { subs.add(show); show(open); return () => { subs.delete(show); }; }, []);
  return v;
}

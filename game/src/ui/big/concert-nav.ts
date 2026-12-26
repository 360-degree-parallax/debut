// 「공연 준비」 화면을 여는 신호(컬렉션 「공연」 창 · 회사 통장 · POST 대표 메일). App의 ConcertHost가 듣는다.
import { useEffect, useState } from 'preact/hooks';
import { takeReturn } from '../return-nav';

let open = false;
const subs = new Set<(v: boolean) => void>();
const set = (v: boolean) => { open = v; subs.forEach((f) => f(v)); };
export const openConcertDesk = () => set(true);
export const closeConcertDesk = () => { set(false); takeReturn('concert'); }; // 회사 통장에서 왔으면 통장으로(DEC-239)
export function useConcertDesk(): boolean {
  const [v, show] = useState(open);
  useEffect(() => { subs.add(show); show(open); return () => { subs.delete(show); }; }, []);
  return v;
}

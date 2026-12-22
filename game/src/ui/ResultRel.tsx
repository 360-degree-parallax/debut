// 사건 결과 창의 관계 연출(DEC-195). VN과 같은 판정 · 그림(RelFx)을 화면 위에 한 번 띄움. 작은 변화는 누르기를 막지 않음.
import { useEffect, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import type { GameState, ResultCard } from '../core/model';
import { REL_FX_MS, relFxPlan } from './rel-fx';
import { RelFx } from './RelFx';
import { play } from './sfx';
import { given } from '../core/talk';

export function ResultRel({ c, s }: { c: ResultCard; s: GameState }) {
  const plan = relFxPlan(c.rel?.map((d) => ({ ...d, name: given(s.members.find((m) => m.id === d.id)?.name ?? '') })));
  const [on, setOn] = useState(true);
  useEffect(() => {
    if (!plan) return;
    setOn(true);
    play(plan.dir === 'up' ? 'relUp' : 'relDown');
    const end = setTimeout(() => setOn(false), plan.big ? REL_FX_MS.big : REL_FX_MS.small);
    return () => clearTimeout(end);
  }, [c.id]);
  if (!plan || !on) return null;
  return createPortal(<div class="vn sl vn-cinema result-rel"><RelFx plan={plan} onTap={() => setOn(false)} /></div>, document.body);
}

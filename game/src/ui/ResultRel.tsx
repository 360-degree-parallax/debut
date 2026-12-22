// 사건 결과 창 앞의 관계 연출(DEC-195). VN과 같은 판정 · 그림(RelFx)을 어두운 바탕에서 끝낸 뒤 결과 창을 염.
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import type { GameState, ResultCard } from '../core/model';
import { REL_FX_GUARD_MS, REL_FX_MS, relFxPlan } from './rel-fx';
import { RelFx } from './RelFx';
import { play } from './sfx';
import { given } from '../core/talk';

export function RelFirst({ c, s, children }: { c: ResultCard; s: GameState; children: ComponentChildren }) {
  const plan = relFxPlan(c.rel?.map((d) => ({ ...d, name: given(s.members.find((m) => m.id === d.id)?.name ?? '') })));
  const [done, setDone] = useState(false);
  const from = useRef(performance.now());
  useEffect(() => {
    if (!plan) return;
    from.current = performance.now();
    play(plan.dir === 'up' ? 'relUp' : 'relDown');
    const end = setTimeout(() => setDone(true), plan.big ? REL_FX_MS.big : REL_FX_MS.small);
    return () => clearTimeout(end);
  }, []);
  // 누르면 바로 결과 창으로(답을 연달아 누른 것은 버림)
  const skip = () => { if (performance.now() - from.current >= REL_FX_GUARD_MS) setDone(true); };
  // 결과 창은 밑에 두고 불투명한 연출 층이 덮음(연출이 끝나면 걷힘)
  return <>{children}{plan && !done && createPortal(<div class="vn sl vn-cinema result-rel" onClick={skip}><RelFx plan={plan} onTap={skip} /></div>, document.body)}</>;
}

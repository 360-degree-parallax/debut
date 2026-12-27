// 「멤버마다 하나씩」(for) 이벤트를 멤버별 보통 이벤트로 펼친다: e.x → e.x@T01 …, 'me' = 그 멤버, by = 그 멤버의 글.
// 게임 · 테스트 플레이 · event-find · check-db가 같이 쓸 수 있게 화면 · 저장 코드를 가져오지 않는다(타입만).
import type { EventDef } from './stat';

type Events = Record<string, EventDef>;
export const baseId = (id: string): string => id.split('@')[0]!;
/** 이 이벤트가 게임에서 쓰는 id. for가 없으면 그대로 하나 */
export const copies = (events: Events, id: string): string[] => events[id]?.for?.map((m) => `${id}@${m}`) ?? [id];

function swap(events: Events, m: string, v: unknown, key: string): unknown {
  if (typeof v === 'string') {
    if (v === 'me' && (key === 'who' || key === 'in' || key === 'room')) return m;
    // 받는 이벤트 · 가리키는 이벤트도 멤버마다 하나씩이면 같은 멤버의 것
    if ((key === 'go' || key === 'ev') && events[v]?.for?.includes(m)) return `${v}@${m}`;
    return v.replace(/\{@me(?=[:}])/g, '{@' + m).replace(/(\{@[^{}:]+):me(?=[:}])/g, '$1:' + m);
  }
  if (Array.isArray(v)) return v.map((x) => swap(events, m, x, key));
  if (!v || typeof v !== 'object') return v;
  const { by, ...rest } = v as { by?: Record<string, string> } & Record<string, unknown>;
  if (by?.[m]) rest['label' in rest ? 'label' : 'text'] = by[m];
  return Object.fromEntries(Object.entries(rest).map(([k, x]) => [k, swap(events, m, x, k)]));
}

/** id(e.x 또는 e.x@T01)의 이벤트. 없거나, for에서 빠진 멤버거나, 멤버 없이 물은 for 이벤트면 undefined */
export function expandOne(events: Events, id: string): EventDef | undefined {
  const [base, m] = id.split('@') as [string, string?], e = events[base];
  if (m === undefined) return e?.for ? undefined : e;
  if (!e?.for?.includes(m)) return undefined;
  const { for: _, ...one } = e, out = swap(events, m, one, '') as EventDef;
  return { ...out, who: [...new Set([...out.who ?? [], m])] };
}

/** 자료를 통째로 펼친다. 배치 표의 줄도 멤버마다 하나씩이 되고, 순서는 펼치기 전과 같다 */
export function expand<R extends { order?: number }>(events: Events, days: Record<string, R>): { events: Events; days: Record<string, R> } {
  if (!Object.values(events).some((e) => e.for)) return { events, days };
  return {
    events: Object.fromEntries(Object.keys(events).flatMap((id) => copies(events, id).map((x) => [x, expandOne(events, x)!]))),
    days: Object.fromEntries(Object.entries(days).flatMap(([id, r], i) => copies(events, id).map((x) => [x, { ...r, order: r.order ?? (i + 1) * 10 }]))),
  };
}

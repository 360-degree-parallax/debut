// 며칠에 걸쳐 이어지는 이벤트: LINK는 만들 때 셈해 둔 v.span, 자작곡 · 컴백은 뽑아 온 조건 글과 「얼마 뒤」(wait)에서 읽는다. DOM 없는 순수 함수.
// 「나올 수 있는 기간」(그 안의 하루에 한 번)과 다르다: 시작한 뒤 장면이 날을 두고 차례로 온다. 시작하는 날은 정해져 있지 않다.
/** 「4」 · 「1~3」 */
const range = ([a, b]) => (a === b ? String(a) : `${a}~${b}`);
/** LINK 사건의 셈은 만들 때 자료의 갈래 · 간격으로 해 둔다(span-data.mjs → v.span) */
function linkText({ total, scenes, days }) {
  const meet = `${total}장면 중 ${range(scenes)}번 만나요`;
  return `며칠에 걸쳐 이어져요 · ${meet} · ${days[0] ? `${days[0]}일 이상` : `갈래에 따라 하루에 끝나기도, ${days[1]}일 넘게 가기도 해요`}`;
}
const conds = (c) => (!c ? [] : [c, ...(c.all ?? []).flatMap(conds), ...(c.any ?? []).flatMap(conds)]);
/**
 * → null 또는 { kind, total?, scenes?, days?, weeks?, grows, text }. link의 scenes · days는 [최소, 최대]. 답이나 조건이 늦으면 날은 늘어난다.
 * kind: 'link' LINK 사건 · 'work' 멤버 자작곡(카드 여럿) · 'comeback' 컴백 날짜를 앞두고
 */
/** get(id) = 다른 카드 찾기(자작곡은 공개 카드의 조건에 작업 횟수가 있다) */
function spanOf(v, get) {
  if (v.own || v.old || !v.pages) return null;
  if (v.span) return v.span.days[1] ? { kind: 'link', scenes: v.span.scenes, total: v.span.total, days: v.span.days, grows: true, text: linkText(v.span) } : null;
  const work = /^(WORK\/[^/]+)\//.exec(v.id)?.[1];
  if (work) {
    const all = conds((get?.(work + '/release') ?? v).cond).map((c) => c.t ?? '').join('\n');
    const m = /작업실에 (\d+)번 감 · 한 주에 (\d+)번까지/.exec(all);
    // 마지막 작업 주 다음 주 금요일에 낸다
    const weeks = m ? Math.ceil(+m[1] / +m[2]) : 0;
    return { kind: 'work', weeks: weeks || undefined, grows: true, text: `여러 주에 걸쳐 이어지는 자작곡 · ${weeks ? `공개까지 작업을 시작하고 ${weeks}주 이상` : '작업실에 간 뒤 다음 주 금요일에 공개'}` };
  }
  const before = v.pages.map((p) => +(/^컴백 (\d+)일 전/.exec(p.wait ?? '')?.[1] ?? NaN)).filter(Number.isFinite);
  if (before.length > 1) {
    const first = Math.max(...before), end = Math.min(...before);
    return { kind: 'comeback', scenes: before.length, days: first - end, grows: false, text: `며칠에 걸쳐 이어짐 · 컴백 ${first}일 전부터 ${end}일 전까지` };
  }
  return null;
}

export { spanOf };

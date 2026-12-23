// 고치기 전 글에서 고친 글에 없는 구절(낱말 차이, 이어진 것은 한 덩어리). 문장 전체가 다르면 문장 전체.
const words = (t: string) => t.split(/\s+/).filter(Boolean);

export function wrongPhrases(original: string, fixed: string): string[] {
  const a = words(original), b = words(fixed);
  // 가장 긴 같은 낱말 줄(LCS)
  const n = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--)
    n[i]![j] = a[i] === b[j] ? n[i + 1]![j + 1]! + 1 : Math.max(n[i + 1]![j]!, n[i]![j + 1]!);
  const out: string[] = [];
  let run: string[] = [], j = 0;
  const flush = () => { if (run.length) out.push(run.join(' ')); run = []; };
  for (let i = 0; i < a.length; i++) {
    while (j < b.length && a[i] !== b[j] && n[i]![j + 1]! > n[i + 1]![j]!) j++;
    if (j < b.length && a[i] === b[j]) { flush(); j++; }
    else { run.push(a[i]!); if (/[.?!…]$/.test(a[i]!)) flush(); }
  }
  flush();
  return out;
}

/** 글을 테두리 칠 구절과 나머지로 나눔. */
export function marked(text: string, phrases: string[]): { text: string; bad: boolean }[] {
  const out: { text: string; bad: boolean }[] = [];
  let rest = text;
  for (const p of phrases) {
    const at = rest.indexOf(p);
    if (at < 0) continue;
    if (at) out.push({ text: rest.slice(0, at), bad: false });
    out.push({ text: p, bad: true });
    rest = rest.slice(at + p.length);
  }
  if (rest) out.push({ text: rest, bad: false });
  return out;
}

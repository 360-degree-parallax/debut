// DEC-223 기본 화면에 필요한 읽기 · 작은 기록. 화면 · 브라우저 API 없음.
import type { Rules } from './config';
import { levelView } from './group-level';
import type { GameState } from './model';
import { tutScene, tutView } from './tutscene';

/** 선물 화면 「들은 말」: 그 멤버가 LINK · 본 장면에서 실제로 한 말 중 선물 낱말이 들어간 가장 최근 한 줄. 없으면 null.
 *  낱말 전부에서 찾으므로 좋아함 · 싫어함을 드러내지 않는다. */
export function heardLine(s: GameState, R: Rules, id: string, keywords: readonly string[]): string | null {
  const hit = (t: string) => keywords.some((k) => t.includes(k));
  let best: { at: number; text: string } | null = null;
  for (const th of s.chat?.threads ?? []) for (const l of th.lines) {
    if (l.from === id && !l.kind && l.at <= s.day * 1440 + s.minute && hit(l.text) && (!best || l.at > best.at)) best = { at: l.at, text: l.text };
  }
  for (const seen of s.book?.seen ?? []) {
    const at = seen.day * 1440;
    if (best && best.at >= at) continue;
    const sc = tutScene(seen.id);
    if (!sc) continue;
    const v = tutView(s, R, sc);
    const picked = v.choice?.options.find((o) => o.id === v.choice!.picked)?.lines ?? [];
    const line = [...v.lines, ...picked, ...v.after].find((l) => l.who === id && !l.kind && hit(l.text));
    if (line) best = { at, text: line.text };
  }
  return best?.text ?? null;
}

/** 그룹 레벨이 오른 날, 아직 축하 화면을 안 봤는지. */
export function levelUpDue(s: GameState, R: Rules): boolean {
  const v = levelView(s, R);
  return v.raised && !v.graduation && (s.groupLevel?.celebrated ?? 0) < v.level;
}
export function markLevelSeen(s: GameState, R: Rules): void {
  if (s.groupLevel) s.groupLevel.celebrated = levelView(s, R).level;
}

// 「대표에게 보고」 화면(DEC-217)의 순수 판정: 건넨 사진의 자리 · 카드 한 줄 · 사진 고르기. 화면 · DOM 없음. 점수 · 도장 규칙은 month-report.ts 그대로.
import ui from '../../data/report-ui.json';
import { activityArt } from './activity-art';
import type { GameState, MonthReport, ReportPick, TopicKind, TopicTone } from './model';

/** 대표에게 먼저 건넨 사진이 제목(첫 번째)이 되고, 나머지는 보고판 순서 그대로. */
export function handOrder(picks: ReportPick[], kind: TopicKind): ReportPick[] {
  const first = picks.find((p) => p.kind === kind);
  return first ? [first, ...picks.filter((p) => p !== first)] : picks;
}

/** 작은 사진의 한 줄: 있는 글의 문장 하나만. 좋음은 뒤 문장(구체적인 쪽), 그저 그럼 · 나쁨 · 포장은 앞 문장. */
export function shortLine(text: string, tone: TopicTone, spin = false): string {
  const parts = text.split(/(?<=[.?!])\s+/);
  return (tone === 'good' && !spin ? parts[parts.length - 1] : parts[0]) ?? text;
}

export interface TopicArt { src: string; pos: string }
const ART = ui.art as unknown as Record<TopicKind, Record<TopicTone, [string, string]>>;
/** 이달에 실제로 한 업무의 활동 그림을 먼저 쓰는 꼭지(업무 id 앞 글자). 나쁨에는 쓰지 않음(카드 얼굴이 대부분 웃음). */
const DONE: Partial<Record<TopicKind, RegExp>> = { practice: /^(train_|lesson_|practice_)/, activity: /^(act_live|act_prerec|act_showcase)/ };

/** 그달에 가장 많이 한 해당 업무의 그림. */
function doneArt(st: GameState, rep: MonthReport, kind: TopicKind, has: (p: string) => boolean): string | null {
  const re = DONE[kind];
  if (!re) return null;
  const count = new Map<string, number>();
  for (const p of st.processed) {
    const m = /^d(\d+):([^:]+):/.exec(p);
    if (!m || +m[1]! <= rep.day - rep.book.days || +m[1]! > rep.day || !re.test(m[2]!)) continue;
    count.set(m[2]!, (count.get(m[2]!) ?? 0) + 1);
  }
  for (const [key] of [...count].sort((a, b) => b[1] - a[1])) {
    const [task, approach] = key.split('.');
    const art = activityArt(task!, approach, has);
    if (art) return art;
  }
  return null;
}

export function topicArt(st: GameState, rep: MonthReport, kind: TopicKind, tone: TopicTone, has: (p: string) => boolean): TopicArt {
  const done = tone === 'bad' ? null : doneArt(st, rep, kind, has);
  const [src, pos] = ART[kind][tone];
  return done ? { src: done, pos: '50% 30%' } : { src, pos };
}

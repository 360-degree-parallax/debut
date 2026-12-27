// 이벤트 관리자에서 넣은 새 장면과 고친 줄(data/event-edits.json). 원고를 자르고 다듬은 뒤, 화면에 나오는 글에 마지막으로 적용한다.
import edits from '../../data/event-edits.json';
import type { TutLine, TutOpt, TutScene } from './tutscene';
import { fxText, readFx } from './choice-fx';

export interface LineEdit { at: string; n?: number; keep?: boolean; add: string[] }
const redoOpt = (o: TutOpt, row: string): TutOpt => { const { rel: _r, skill: _s, noExp: _n, free: _f, ...rest } = o; return { ...rest, ...readFx(row) }; };
export const addedScenes = (edits.scenes as TutScene[]).map((x) => (x.choice ? { ...x, choice: { ...x.choice, options: x.choice.options.map((o) => redoOpt(o, o.label)) } } : x));
const table = edits.lines as Record<string, LineEdit[]>;
const NAMES: Record<string, string> = { manager: '나', ceo: '대표', 'ceo-text': '대표', T01: '표승재', T02: '진태건', T03: '남도하', T20: '안준희' };
const WHO: Record<string, string> = { 나: 'manager', 대표: 'ceo', 표승재: 'T01', 진태건: 'T02', 남도하: 'T03', 안준희: 'T20' };
for (const k of ['trainer', 'senior', 'rental', 'planner', 'system', 'all']) WHO[k] = k;

/** 이벤트맵에 적히는 한 줄: 〔조건〕이름　글 */
export const lineText = (l: TutLine) => `${l.when ? `〔${l.when}〕` : ''}${l.who ? `${l.name ?? NAMES[l.who] ?? l.who}　` : ''}${l.text || (l.rec ? '(오늘 기록)' : '')}`;
export function readLine(row: string): TutLine {
  const when = /^〔(.+?)〕/.exec(row), body = when ? row.slice(when[0].length) : row, i = body.indexOf('　');
  const name = i > 0 ? body.slice(0, i) : '', text = i > 0 ? body.slice(i + 1) : body;
  const who = WHO[name] ?? (name ? 'guest' : '');
  return { ...(when ? { when: when[1]! } : {}), who, ...(who === 'guest' ? { name } : {}), text };
}
/** 고친 줄은 말하는 사람이 같으면 표정 · 자세를 그대로 쓴다 */
const redo = (l: TutLine, row: string): TutLine => {
  const next = readLine(row), same = lineText({ ...l, text: '.' }) === lineText({ ...next, text: '.' });
  return { ...(same ? { ...l, text: next.text } : next), n: l.n, was: l.was ?? l.text };
};
/** n = 원래 대본의 몇 번째 줄인가. 줄을 넣거나 빼도 줄이는 대목 · LINK로 보내는 대목 · 원화가 제자리를 찾는다 */
const number = (ls: TutLine[]) => ls.map((l, n) => ({ ...l, n }));
/** 답 한 줄: ▸ 답 {멤버::지표+n}. own = 대본 효과표에 있던 지표 */
export type OwnFx = (o: TutOpt) => string;
export const optionText = (o: TutOpt, own: OwnFx) => { const fx = o.fx ? fxText(o.fx) : own(o); return `▸ ${o.label}${fx ? ' ' + fx : ''}`; };
export function applyEdits(sc: TutScene, own: OwnFx = () => '', list: LineEdit[] | undefined = table[sc.id]): TutScene {
  if (!list?.length) return sc;
  let out: TutScene = { ...sc, raw: sc, lines: number(sc.lines), ...(sc.after ? { after: number(sc.after) } : {}),
    ...(sc.choice ? { choice: { ...sc.choice, options: sc.choice.options.map((o) => (o.lines ? { ...o, lines: number(o.lines) } : o)) } } : {}) };
  for (const e of list) {
    let left = e.n ?? 0, done = false;
    const more = (l: TutLine, t: string): TutLine => ({ ...readLine(t), n: l.n, add: true });
    const hit = (t: string) => !done && t === e.at && (left-- === 0) && (done = true);
    const rows = (ls: TutLine[]) => ls.flatMap((l) => (hit(lineText(l)) ? (e.keep ? [l, ...e.add.map((t) => more(l, t))] : e.add.map((t, i) => (i ? more(l, t) : redo(l, t)))) : [l]));
    out = {
      ...out, lines: rows(out.lines),
      ...(out.choice ? { choice: { ...out.choice, options: out.choice.options.map((o) => ({ ...(hit(optionText(o, own)) && e.add[0] ? redoOpt(o, e.add[0].slice(2)) : o), ...(o.lines ? { lines: rows(o.lines) } : {}) })) } } : {}),
      ...(out.after ? { after: rows(out.after) } : {}),
    };
  }
  return out;
}

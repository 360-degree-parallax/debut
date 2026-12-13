// 매니저 수첩 장(DEC-153 N1): 장면 줄의 page 키 → data/notebook-pages.json의 장. 화면 · 브라우저 API 없음, 숨김 값은 읽지 않는다.
// 글은 모두 데이터(Codex). 이 파일은 다른 엔진 모듈을 불러오지 않는다(순환 방지 — todo · notes가 이 데이터를 읽음). 여기는 「어느 장이 보이나 · 줄이 어떻게 보이나」만 계산한다.
import pagesJson from '../../data/notebook-pages.json';

/** 수첩 안쪽 탭(DEC-153 N2): 업무 · 멤버 · 관계 · 기록 · 대본 */
export type BookTab = 'task' | 'member' | 'rel' | 'rec' | 'script';
export const BOOK_TABS: BookTab[] = ['task', 'member', 'rel', 'rec', 'script'];

export interface PageLineDef {
  text: string;
  /** done = 체크됨 · empty = 빈 칸 · 없음 = 체크 칸 없는 줄 */
  box?: 'done' | 'empty';
  /** 이 키의 장면 줄이 보이기 전에는 before 글을 대신 보임 */
  from?: string;
  before?: string;
}
export interface PageDef {
  key: string;
  /** 같은 장을 가리키는 다른 page 키(예: bought → receipt) */
  also?: string[];
  tab: 'task' | 'member';
  /** 멤버 장이면 그 멤버 id(색 = member-colors, 제목 = 멤버 이름) */
  member?: string;
  title?: string;
  sub: string;
  color?: string;
  lines?: PageLineDef[];
  /** schedule = 오늘 일정(손패) · sceneLines = 이 장 키가 붙은 장면 줄 그대로 */
  builtin?: 'schedule' | 'sceneLines';
}
interface PagesData {
  ui: {
    title: string; close: string; empty: string; aria: string; todayTitle: string;
    tabs: Record<BookTab, string>;
    scene: { title: string; sub: string; fallback: string; read: string };
    member: { title: string; sub: string };
    schedule: { am: string; pm: string; none: string; rest: string; practice: string };
    defaultColor: string;
    replay: { head: string; empty: string; now: string };
    todo: { head: string; carried: string; doneToday: string; empty: string };
  };
  pages: PageDef[];
  /** 다시 읽기 목록에서 뺄 장면 id(채팅 모양 · 입력 칸이 있는 장면) */
  replay: { skip: string[] };
}
export const BOOK = pagesJson as unknown as PagesData;
export const BOOK_UI = BOOK.ui;

const keysOf = (p: PageDef): string[] => [p.key, ...(p.also ?? [])];
/** page 키(별칭 포함) → 장 정의 */
export const pageDef = (key: string | undefined): PageDef | undefined => (key ? BOOK.pages.find((p) => keysOf(p).includes(key)) : undefined);

/** 지금까지 본 줄의 page 키 → 보이는 장(정의 순서, 한 번씩) */
export function shownPages(pageKeys: readonly (string | undefined)[]): PageDef[] {
  const seen = new Set(pageKeys.filter((k): k is string => !!k));
  return BOOK.pages.filter((p) => keysOf(p).some((k) => seen.has(k)));
}

export interface PageLineView { text: string; box?: 'done' | 'empty' }
/** 데이터 줄 → 보이는 줄. from이 아직 안 보였으면 before 글(체크 칸 없음) */
export function pageLines(def: PageDef, pageKeys: readonly (string | undefined)[]): PageLineView[] {
  const seen = new Set(pageKeys.filter((k): k is string => !!k));
  return (def.lines ?? []).map((l): PageLineView => {
    if (l.from && !seen.has(l.from)) return { text: l.before ?? '' };
    return l.box ? { text: l.text, box: l.box } : { text: l.text };
  }).filter((l) => l.text);
}

/** 관계 값은 정수로(수첩 · 장면 속 모두) */
export const relInt = (v: number): number => Math.round(v);

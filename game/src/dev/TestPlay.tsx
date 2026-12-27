// 이벤트 툴의 테스트 플레이(?test=<이벤트>): 고른 이벤트가 나오는 저장으로 진짜 게임을 연다.
// 저장소는 vite.config.ts의 <head> 조각이 이미 메모리로 바꿔 두어 플레이어의 저장에는 아무것도 안 남는다.
import { render } from 'preact';
import { useState } from 'preact/hooks';
import { serialize } from '../core/save';
import type { GameState } from '../core/model';
import { App } from '../ui/App';
import { ErrorScreen } from '../ui/desk/Status';
import { DuoScript } from '../ui/Duo';
import { grantTrial } from '../ui/edition-store';
import { Feedback } from '../ui/Feedback';
import { Sheet } from '../ui/Home';
import { StoryReader } from '../ui/Series';
import { requestLinkRoom, requestPulsePost } from '../ui/shell-nav';
import { StudioEvent } from '../ui/WorkSummary';
import { mountLog } from './EventLog';
import { fix, type TestPlay } from './mine';
import { prepare, type Start, type ToolEvent } from './test-start';

const SIGN = 'debut-test';
/** note = 바깥 표시에 덧붙일 말. 안쪽 게임이 먼저 떠도 남아 있게 바깥 창에 적어 둔다 */
const chosen = (w: Window = window) => (w as unknown as { __debutTest: TestPlay & { note?: string } }).__debutTest;

/** 게임에서 여러 번 눌러야 나오는 이야기는 먼저 펴고, 닫으면 그 저장으로 게임을 이어 간다 */
function Over({ s, over, close }: { s: GameState; over: NonNullable<Start['over']>; close: () => void }) {
  const [, draw] = useState(0), run = (f: (x: GameState) => void) => { f(s); draw((n) => n + 1); };
  return 'series' in over ? <StoryReader s={s} run={run} id={over.series} close={close} />
    : <Sheet label="하루 이야기" onClose={close} night>
        {'duo' in over ? <DuoScript entry={{ id: over.duo, day: s.day, event: '', gains: [] }} /> : <StudioEvent s={s} run={run} />}
      </Sheet>;
}

/** 아직 바로 못 여는 이벤트의 글은 옆에 있는 툴 화면에서 꺼낸다. 툴에서 고친 글도 같이 덮는다 */
async function fromTool({ id, mine }: TestPlay): Promise<ToolEvent | undefined> {
  const page = new DOMParser().parseFromString(await (await fetch('./events.html')).text(), 'text/html');
  const ev = (JSON.parse(page.getElementById('data')!.textContent!).events as ToolEvent[]).find((e) => e.id === id);
  return ev && (fix({ texts: { '': Object.values(mine?.texts ?? {}).flat() } }, '', '', ev) as ToolEvent);
}

/** 게임이 다 그려질 때까지 잠깐씩 다시 해 본다 */
const retry = (go: () => unknown, left = 80): void => { if (!go() && left) setTimeout(retry, 50, go, left - 1); };
const shown = (tab: string) => !!document.querySelector('.app.tab-' + tab);
/** 고른 것이 있는 곳으로 간다 */
function goTo({ room, post, tap = [] }: Start) {
  if (room) retry(() => shown('chat') || void requestLinkRoom(room));
  if (post) retry(() => shown('pulse') || requestPulsePost(post));
  for (const find of tap) {
    let was: HTMLElement | null = null; // 두 번 이어서 보이면 누른다. 갓 그려진 화면은 첫 준비(useEffect)가 누른 것을 되돌린다
    retry(() => { const button = document.querySelector<HTMLElement>(find), ok = button && button === was; if (ok) button.click(); was = button; return ok; });
  }
}

export async function play(root: HTMLElement) {
  const t = chosen();
  const open = (ev?: ToolEvent) => { try { return prepare(t, ev); } catch (e) { console.error('테스트 플레이', e); return null; } };
  const start = open() ?? open(await fromTool(t).catch(() => undefined));
  grantTrial();
  chosen(parent).note = !start ? '이 이벤트를 못 찾아서 처음부터 열었어요' : start.read ? '읽기만 돼요' : t.mode === 'real' ? '발생 테스트' : '';
  parent.dispatchEvent(new Event(SIGN));
  const game = async () => {
    if (start?.s) localStorage.setItem('debut-save', serialize(start.s));
    render(<ErrorScreen><App /><Feedback /></ErrorScreen>, root);
    if (start?.post) await import('../ui/Feed'); // 글을 여는 신호는 잠깐만 기다려 준다
    if (start) goTo(start);
  };
  await game();
  if (window === window.top) mountLog(t.id, () => localStorage.getItem('debut-save')); // 틀 없이 연 때. 틀이 있으면 badge가 그린다
  if (!start?.over || !start.s) return;
  const top = document.body.appendChild(document.createElement('div'));
  render(<Over s={start.s} over={start.over} close={() => { render(null, top); render(null, root); void game(); }} />, top);
}

/** PC 틀 바깥 여백의 작은 표시. 여백이 없으면 게임을 가리지 않게 숨긴다 */
export function badge(root: HTMLElement) {
  const bar = document.createElement('div'), text = document.createElement('span'), again = document.createElement('button');
  const say = () => { text.textContent = ['테스트 플레이', '저장 안 돼요', chosen().note].filter(Boolean).join(' · '); };
  say(); addEventListener(SIGN, say);
  again.type = 'button'; again.textContent = '처음부터'; again.onclick = () => location.reload();
  bar.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:12px;white-space:nowrap;color:#e9e2ff;font:600 14px/1 "Pretendard Variable",sans-serif';
  again.style.cssText = 'height:32px;padding:0 14px;border:1px solid #8a78c8;border-radius:8px;background:none;color:inherit;font:inherit;cursor:pointer';
  bar.append(text, again); root.append(bar);
  // 안쪽 창이 저장소를 메모리로 바꾸기 전(__debutTest 없음)에는 읽지 않는다. 플레이어의 저장이 읽힌다
  const log = mountLog(chosen().id, () => {
    const inner = root.querySelector('iframe')?.contentWindow as (Window & { __debutTest?: unknown }) | null | undefined;
    return inner?.__debutTest ? inner.localStorage.getItem('debut-save') : null;
  });
  if (log) {
    const open = again.cloneNode() as HTMLButtonElement;
    open.textContent = '발생 기록'; open.onclick = log.toggle;
    bar.append(open);
  }
  const stage = root.querySelector('.game-stage')!;
  const fit = () => {
    const gap = stage.getBoundingClientRect().top - root.getBoundingClientRect().top;
    bar.style.top = gap - 44 + 'px';
    bar.style.display = gap < 44 ? 'none' : 'flex';
    log?.place(gap < 44, root.hasAttribute('data-turn'));
  };
  new ResizeObserver(fit).observe(root);
  fit();
}

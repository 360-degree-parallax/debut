// 「할 일과 기록」(DEC-381): 옛 수첩의 업무 · 기록을 「일정과 보고」에서 여는 판. 왼쪽 할 일, 오른쪽 기록.
import text from '../../../data/desk.json';
import type { GameState } from '../../core/model';
import { at, fs } from '../act/kit';
import { RecordsTab } from '../Notebook';
import { TaskTab } from '../NotebookBook';
import { YearRecap } from '../CareerHistory';
import { Full } from '../desk/shell';
import '../notebook-desk.css';

type Run = (f: (s: GameState) => unknown) => void;
/** 시안 좌표의 판을 화면 높이에 맞춰 늘임 */
const tall = (x: number, y: number, w: number, h: number) => ({ ...at(x, y, w, h), top: `calc(var(--u) * ${y} - var(--oy))`, height: `calc(var(--u) * ${h} + var(--oy) * 2)` });

export function WorkLog({ s, run, openMember, openPost, close }: { s: GameState; run: Run; openMember: (id: string) => void; openPost?: (id: string) => void; close: () => void }) {
  return <Full kind="book" label={text.log.title} onCancel={close} bg="art/story/eval1_done.webp" shade="linear-gradient(#120c24b0,#120c24d8)">
    <i class="dk-page left" style={tall(32, 14, 456, 431)} /><i class="dk-page right" style={tall(490, 14, 472, 431)} />
    <div class="dk-panel nb dk-todo" style={tall(52, 22, 420, 415)}>
      <h2>{text.log.title}</h2>
      <TaskTab s={s} run={run} pick={(id) => { close(); openMember(id); }} open={openPost && ((id) => { close(); openPost(id); })} />
    </div>
    <div class="dk-panel nb dk-book2 dk-tab-rec" style={tall(500, 62, 450, 375)}>
      <RecordsTab s={s} run={run} archive={s.annual?.read && <details class="career-log"><summary>데뷔 1주년 결산</summary><YearRecap year={s.annual} /></details>} />
    </div>
    <button type="button" class="sl-close dk-x" style={{ ...at(842, 8, 134, 48), ...fs(17), top: 'calc(var(--u) * 8 - var(--oy))' }} onClick={close}>{text.book.close}</button>
  </Full>;
}

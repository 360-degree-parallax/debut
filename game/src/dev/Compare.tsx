// 이벤트 툴의 「답마다 비교」 화면. 만드는 사람만 보는 표라 게임의 가로 틀 없이 창 전체에 그린다.
import { render } from 'preact';
import { deserialize } from '../core/save';

import { clockText, dayText, titleOf } from '../core/event-why';
import { compareEvent, type Branch } from './branches';
import { SIGN, fromTool } from './TestPlay';
import type { TestPlay } from './mine';

const CSS = `
html,body{height:auto!important;overflow:auto!important;background:#fff!important}
.cmp{color:#1b222c;font:15px/1.5 "Pretendard Variable",sans-serif;padding:20px 24px 40px;word-break:keep-all}
.cmp h1{margin:0;font-size:22px;line-height:30px}.cmp .sub{margin:4px 0 12px;color:#5b6472}
.cmp .warn{margin:0 0 12px;padding:10px 14px;border-radius:8px;background:#fff1d6;color:#7a4700}
.cmp .wrap{overflow-x:auto}.cmp table{border-collapse:collapse;min-width:100%}
.cmp th,.cmp td{padding:10px 12px;border-top:1px solid #dfe3e8;text-align:left;vertical-align:top;min-width:220px;max-width:420px}
.cmp th:first-child{min-width:72px;width:72px;color:#5b6472;font-weight:600;position:sticky;left:0;background:#fff}
.cmp thead th{border-top:0;font-size:16px;font-weight:800}.cmp p{margin:0 0 4px}
.cmp b.up{color:#0c7a4d}.cmp b.dn{color:#b3261e}.cmp .bad{color:#b3261e;font-weight:700}.cmp i{color:#5b6472;font-style:normal}
.cmp .was{margin-top:6px;padding:6px 8px;border-radius:6px;background:#fff1d6;color:#5b4200;font-size:13px}
.cmp button{height:44px;padding:0 14px;border:1px solid #c5ccd6;border-radius:8px;background:#fff;font:inherit;font-weight:700;color:inherit;cursor:pointer}`;

const num = (n: number) => n.toLocaleString('ko-KR');
const none = <i>없음</i>;
const ROWS: [string, (b: Branch) => preact.ComponentChildren][] = [
  ['대사', (b) => (b.lines.length ? b.lines.map((l) => <p>{l}</p>) : none)],
  ['지표', (b) => (b.changes.length ? b.changes.map((c) => <p>{c.who} {c.name} {num(c.from)} → {num(c.to)} <b class={c.to > c.from ? 'up' : 'dn'}>{c.to > c.from ? '+' : '−'}{num(Math.abs(Math.round((c.to - c.from) * 100) / 100))}</b></p>) : b.told?.length ? <>{b.told.map((t) => <p>{t}</p>)}<i>원고에 적힌 값</i></> : none)],
  ['이어짐', (b) => (b.next.length ? b.next.map((t) => <p>{t}</p>) : none)],
  ['그림', (b) => b.art ?? none],
  ['오류', (b) => (b.error ? <span class="bad">{b.error}</span> : none)],
];

/** 다음번에 견줄 글. 난수로 갈리지 않는 것만 있어 자료가 같으면 늘 같다 */
const plain = (b: Branch): Record<string, string> => ({
  대사: b.lines.join('\n'), 지표: b.changes.length ? b.changes.map((c) => `${c.who} ${c.name} ${num(c.from)} → ${num(c.to)}`).join('\n') : (b.told ?? []).join('\n'),
  이어짐: b.next.join('\n'), 그림: b.art ?? '', 오류: b.error ?? '',
});
export async function compareAll(root: HTMLElement) {
  const t = (window as unknown as { __debutTest: TestPlay & { again: (more: Partial<TestPlay>) => void } }).__debutTest;
  const ev = await fromTool(t).catch(() => undefined), { got, read } = compareEvent(t, ev), title = ev?.title ?? titleOf(t.id);
  // 이벤트 맵 탭에 결과를 남겨, 고친 뒤 다시 견줄 때 달라진 칸을 보인다
  if (typeof got !== 'string') { const bus = new BroadcastChannel(SIGN); bus.postMessage({ compared: t.id, rows: Object.fromEntries(got.rows.map((b) => [b.id, plain(b)])) }); setTimeout(() => bus.close(), 1000); }
  const was = (b: Branch, name: string) => { const old = t.prev?.[b.id]?.[name]; return old === undefined || old === plain(b)[name] ? null : <div class="was"><b>지난번</b>{old ? old.split('\n').map((l) => <p>{l}</p>) : <p>없음</p>}</div>; };
  document.title = `답마다 비교 · ${title}`;
  render(<div class="cmp"><style>{CSS}</style>
    <h1>{title}</h1>
    <p class="sub">{typeof got === 'string' ? '' : `${dayText(got.when.day)} ${clockText(got.when.minute)} · 같은 상태를 답마다 따로 복제해 한 번씩 골랐어요. 저장은 안 남아요.`}</p>
    <p class="warn">{read ? '게임에서 바로 열 수 없는 이벤트라 원고의 글과 적힌 수치만 견줘요. 게임이 계산한 결과가 아니에요.' : '조건을 맞춰 연 미리 보기예요. 실제로 플레이해서 여기까지 온다는 뜻은 아니에요.'}</p>
    {(ev?.beats.filter((b) => b.ask?.length).length ?? 0) > 1 && <p class="sub">답을 여러 번 고르는 이벤트예요. 처음 나오는 고르기를 견줘요. 다음 고르기는 「이 답으로 이어서」로 이어 가세요.</p>}
    {t.prev && typeof got !== 'string' && <p class="sub">{got.rows.some((b) => ROWS.some(([name]) => was(b, name))) ? '지난번과 달라진 칸에 지난번 결과를 함께 적었어요.' : '지난번 비교와 결과가 같아요.'}</p>}
    {typeof got === 'string' ? <p>{got}</p> : <div class="wrap"><table>
      <thead><tr><th>답</th>{got.rows.map((b) => <th>{b.label}</th>)}</tr></thead>
      <tbody>{ROWS.map(([name, cell]) => <tr><th>{name}</th>{got.rows.map((b) => <td>{cell(b)}{was(b, name)}</td>)}</tr>)}
        {!read && <tr><th></th>{got.rows.map((b) => <td>{b.save && <button type="button" onClick={() => { deserialize(b.save!); t.again({ mode: 'kept', save: b.save }); }}>이 답으로 이어서</button>}</td>)}</tr>}
      </tbody></table></div>}
  </div>, root);
}

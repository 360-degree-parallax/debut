// 테스트 플레이의 「발생 기록」 칸. 만드는 사람용이라 조건 값까지 보인다.
// 게임의 창(dialog) 뒤에 숨거나 게임 CSS가 섞이지 않게, 게임 바깥 문서의 shadow DOM에 그린다.
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { deserialize } from '../core/save';
import { titleOf, type State } from '../core/event-why';
import { eventOf } from '../core/stat';
import { lateText, planText, record, toolEvents, whenText, type Log, type Row } from './event-log';

const ORDER: State[] = ['진행 중', '대기', '예정', '조건 미충족', '완료', '만료', '취소'];
const CSS = `
:host{all:initial;font:14px/1.45 "Pretendard Variable",sans-serif;color:#efeaff;word-break:keep-all}
.tab{position:fixed;right:0;top:38%;z-index:50;width:28px;height:88px;padding:0;border:1px solid #8a78c8;border-right:0;border-radius:8px 0 0 8px;background:#2b2150e6;color:inherit;font:600 12px/1.2 inherit;writing-mode:vertical-rl;cursor:pointer}
aside{position:fixed;z-index:51;top:0;right:0;bottom:0;width:min(360px,60vw);display:flex;flex-direction:column;background:#1c1534;border-left:1px solid #8a78c8}
header{display:flex;align-items:center;gap:8px;padding:6px 8px 6px 12px;border-bottom:1px solid #43376e}
header b{font-size:15px}header small{flex:1}
button.close{height:40px;min-width:56px;border:1px solid #8a78c8;border-radius:8px;background:none;color:inherit;font:inherit;cursor:pointer}
.body{overflow-y:auto;overscroll-behavior:contain;padding:4px 10px 16px;flex:1}
h3{margin:10px 0 4px;font-size:13px;color:#c4b7f5}
summary{min-height:40px;display:flex;align-items:center;gap:8px;cursor:pointer}
summary::before{content:'▸';width:10px}details[open]>summary::before{content:'▾'}
.card{border:1px solid #43376e;border-radius:8px;padding:0 10px;margin:4px 0}
.card.pick{border-color:#c4b7f5;padding:8px 10px}
.name{flex:1;min-width:0}
.tag{font-size:12px;border:1px solid #8a78c8;border-radius:4px;padding:1px 6px;white-space:nowrap}
ul{margin:4px 0 8px;padding-left:18px}
dl{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;margin:0 0 8px}dt{color:#c4b7f5}dd{margin:0}
p{margin:8px 0}`;

function Body({ row }: { row: Row }) {
  const { why } = row, late = lateText(row.id, row.shown);
  const rows: [string, string][] = [
    ['예정', planText(row.id)],
    ['조건 처음 맞음', row.met ? whenText(row.met) : '아직'],
    ['실제로 나옴', row.shown ? whenText(row.shown) : '아직'],
    ['다 봄', row.done ? whenText(row.done) : '아직'],
    ...(late ? [['예정과 차이', late] as [string, string]] : []),
    ...(why.state === '만료' && row.blocked ? [['막혔던 까닭', row.blocked.join(' / ')] as [string, string]] : []),
  ];
  return <>
    <ul>{(why.reasons.length ? why.reasons : ['막는 것이 없어요. 바로 나와요']).map((r) => <li key={r}>{r}</li>)}</ul>
    <dl>{rows.map(([k, v]) => <><dt>{k}</dt><dd>{v}</dd></>)}</dl>
  </>;
}
const name = (row: Row) => <span class="name">{titleOf(row.id)} <small>{eventOf(row.id)?.kind}</small></span>;

function Panel({ log, chosen, close }: { log: Log; chosen: string; close: () => void }) {
  const picked = log.rows.get(chosen), rest = [...log.rows.values()].filter((r) => r !== picked);
  return <aside role="complementary" aria-label="발생 기록">
    <header><b>발생 기록</b><small>{log.now ? `지금 ${whenText(log.now)}` : ''}</small><button type="button" class="close" onClick={close}>닫기</button></header>
    <div class="body">
      {!log.now && <p>게임이 저장되면 여기에 보여요.</p>}
      {picked && <><h3>고른 이벤트</h3><div class="card pick"><div style="display:flex;gap:8px">{name(picked)}<span class="tag">{picked.why.state}</span></div><Body row={picked} /></div></>}
      {ORDER.map((state) => {
        const list = rest.filter((r) => r.why.state === state);
        return list.length ? <details key={state} open={state === '진행 중' || state === '대기' || state === '예정'}>
          <summary><b>{state}</b> {list.length}개</summary>
          {list.map((r) => <details class="card" key={r.id}><summary>{name(r)}<span class="tag">{r.why.state}</span></summary><Body row={r} /></details>)}
        </details> : null;
      })}
    </div>
  </aside>;
}

/** read = 게임이 마지막으로 저장한 글. 바뀔 때마다 적는다. 툴에서 만든 이벤트가 없으면 null */
export function mountLog(chosen: string, read: () => string | null) {
  if (!toolEvents().length) return null;
  const host = document.body.appendChild(document.createElement('div'));
  const root = host.attachShadow({ mode: 'open' }), log: Log = { rows: new Map() };
  let open = false, tab = true, last = '';
  const draw = () => render(<View />, root);
  const toggle = () => { open = !open; draw(); };
  function View() {
    const [, redraw] = useState(0);
    useEffect(() => {
      const look = () => {
        const text = read();
        if (!text || text === last) return;
        last = text;
        try { record(log, deserialize(text)); } catch (e) { console.warn('발생 기록', e); }
        redraw((n) => n + 1);
      };
      look();
      const id = setInterval(look, 400);
      return () => clearInterval(id);
    }, []);
    return <><style>{CSS}</style>{open ? <Panel log={log} chosen={chosen} close={toggle} /> : tab && <button type="button" class="tab" onClick={toggle}>발생 기록</button>}</>;
  }
  draw();
  return {
    toggle,
    /** 바깥 표시에 단추가 있으면 가장자리 손잡이는 숨긴다. 세로로 든 동안은 칸도 숨긴다 */
    place(edge: boolean, hidden: boolean) { tab = edge; host.hidden = hidden; draw(); },
  };
}

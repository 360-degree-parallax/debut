import {SlotDesk} from './SlotDesk';
import { Toast } from './kit';
// 「나」 탭 저장 칸: 내보내기(파일 받기 · 글 복사) · 불러오기(파일 고르기 · 글 붙여넣기). 엔진은 save.ts exportSave · importSave.
// 불러오기는 바로 바꾸지 않고 한 번 묻는다. 손으로 고친 흔적(검사합 다름)은 막지 않고 알리기만.
import { useEffect, useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { exportSave, importSave } from '../core/save';
import { closedFlowError } from '../core/opening';
import { R } from '../game';
import './company.css';
import { Spinner } from './fx-bits';

type Pending = { state: GameState; notes: string[]; edited: boolean };

export function SaveBox({ s, load, dev = false }: { s: GameState; load: (g: GameState,manual?:boolean) => void; dev?: boolean }) {
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const [paste, setPaste] = useState('');
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false); // 파일 읽는 중(0.3초 넘을 때만 돌아가는 원)

  useEffect(() => {
    if (!msg || msg.bad) return;
    const timer = setTimeout(() => setMsg(null), 5000);
    return () => clearTimeout(timer);
  }, [msg]);
  const download = () => {
    const url = URL.createObjectURL(new Blob([exportSave(s)], { type: 'text/plain' }));
    const a = document.createElement('a');
    a.href = url; a.download = `debut-day${s.day + 1}.txt`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMsg({ text: '저장 파일을 받았다.' });
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(exportSave(s));
      setMsg({ text: '저장 글을 복사했다. 메모장 등에 붙여 두면 된다.' });
    } catch {
      setPaste(exportSave(s));
      setMsg({ text: '복사가 막혀 있다. 아래 칸의 글을 직접 골라 복사해 주세요.', bad: true });
    }
  };
  const read = (text: string) => {
    const r = importSave(text);
    if (!r.ok) { setPending(null); setMsg({ text: r.error, bad: true }); return; }
    const closed = dev ? null : closedFlowError(r.state, R); // DEC-133: 4인 넘는 판 · 옛 셀렉 판은 불러오지 않음
    if (closed) { setPending(null); setMsg({ text: closed, bad: true }); return; }
    setMsg(null);
    setPending({ state: r.state, notes: r.notes, edited: r.edited });
  };
  const pick = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    try { read(await f.text()); } catch { setMsg({ text: '파일을 읽지 못했습니다.', bad: true }); } finally { setBusy(false); }
  };

  return (
    <section class="savebox">
      <h2>저장</h2>
      <SlotDesk s={s} dev={dev} load={load}/>
      <p class="small muted">자동으로 저장된다. 다른 기기로 옮기거나 따로 보관하려면 내보낸다.</p>
      <div class="row">
        <button onClick={download}>파일로 받기</button>
        <button onClick={copy}>글 복사</button>
        <label class="filebtn">파일 불러오기<Spinner busy={busy} label="불러오는 중" /><input type="file" accept=".txt,.json,text/plain,application/json" onChange={(e) => { const el = e.currentTarget as HTMLInputElement; void pick(el.files?.[0]); el.value = ''; }} /></label>
      </div>
      <details class="sv-paste">
        <summary class="small">글로 불러오기</summary>
        <textarea rows={3} value={paste} placeholder="내보낸 저장 글을 여기에 붙여 넣기" onInput={(e) => setPaste((e.target as HTMLTextAreaElement).value)} />
        <button disabled={!paste.trim()} onClick={() => read(paste)}>이 글 불러오기</button>
      </details>
      {pending && (
        <div class="sv-confirm" role="alert">
          <p class="small"><b>DAY {pending.state.day + 1}</b> 저장{pending.state.manager.name ? ` · ${pending.state.manager.name}` : ''}. 지금 판을 이것으로 바꿀까?</p>
          {pending.notes.map((n) => <p key={n} class={`small ${pending.edited && n.includes('고친') ? 'sv-edited' : 'muted'}`}>{n}{pending.edited && n.includes('고친') ? ' 그래도 불러올 수는 있다.' : ''}</p>)}
          <div class="row">
            <button class="primary" onClick={() => { load(pending.state); setPending(null); setPaste(''); setMsg({ text: '불러왔다.' }); }}>바꾼다</button>
            <button onClick={() => setPending(null)}>그만둔다</button>
          </div>
        </div>
      )}
      {msg?.bad && <p class="small err" role="alert">{msg.text}</p>}
      <Toast message={msg && !msg.bad ? msg.text : ''}/>
    </section>
  );
}

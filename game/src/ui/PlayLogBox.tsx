// 「나」 탭 시험 플레이 기록 칸: 켬/끔 · 받기(.json) · 글 복사 · 지우기. 저장 층은 playlog-store.ts, 형식은 core/playlog.ts.
// 개발자 모드면 「숨김 값 포함 받기」가 더 보임(기본 받기는 숨김 값을 뺌).
import { useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { clearPlayLog, playLogCount, playLogDropped, playLogOn, playLogText, setPlayLogOn } from './playlog-store';

export function PlayLogBox({ s, dev }: { s: GameState; dev: boolean }) {
  const [, setN] = useState(0);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const [ask, setAsk] = useState(false);
  const [paste, setPaste] = useState('');
  const on = playLogOn();
  const n = playLogCount(), dropped = playLogDropped();
  const download = (withDev = false) => {
    const url = URL.createObjectURL(new Blob([playLogText(withDev)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = `debut-playlog-day${s.day + 1}${withDev ? '-dev' : ''}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMsg({ text: '플레이 기록 다운로드를 시작했어요.' });
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(playLogText()); setMsg({ text: '플레이 기록을 복사했어요.' }); }
    catch { setPaste(playLogText()); setMsg({ text: '자동으로 복사하지 못했어요. 아래 글을 선택해 복사해 주세요.', bad: true }); }
  };
  return (
    <section class="logbox">
      <div class="theme-row" role="radiogroup" aria-label="시험 플레이 기록">
        <span class="theme-label">플레이 기록</span>
        <div class="theme-seg">
          {([[true, '켬'], [false, '끔']] as const).map(([v, label]) => (
            <button key={label} role="radio" aria-checked={on === v} class={on === v ? 'on' : ''} onClick={() => { setPlayLogOn(v); setN((x) => x + 1); }}>{label}</button>
          ))}
        </div>
      </div>
      <p class="small muted">시험 플레이용. 한 일과 연 화면을 이 기기에 적는다(최근 3,000줄, 지금 {n.toLocaleString('ko-KR')}줄{dropped ? ` · 오래된 ${dropped.toLocaleString('ko-KR')}줄 지움` : ''}). 게임 저장과 따로.</p>
      <div class="row">
        <button disabled={!n} onClick={() => download()}>플레이 기록 받기</button>
        <button disabled={!n} onClick={copy}>글 복사</button>
        {dev && <button disabled={!n} onClick={() => download(true)}>숨김 값 포함 받기</button>}
        <button class="ghost" disabled={!n} onClick={() => setAsk(true)}>플레이 기록 지우기</button>
      </div>
      {ask && (
        <div class="sv-confirm" role="alert">
          <p class="small">플레이 기록 {n.toLocaleString('ko-KR')}줄을 지울까요? 게임 저장 기록은 유지돼요.</p>
          <div class="row">
            <button onClick={() => { clearPlayLog(s); setAsk(false); setMsg({ text: '플레이 기록을 지웠어요.' }); }}>지우기</button>
            <button class="ghost" onClick={() => setAsk(false)}>취소</button>
          </div>
        </div>
      )}
      {paste && <textarea class="lg-paste" rows={3} readOnly value={paste} />}
      {msg && <p class={`small ${msg.bad ? 'err' : 'muted'}`} role="status">{msg.text}</p>}
    </section>
  );
}

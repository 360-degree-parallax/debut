// AI 자유 대화 입력줄(DEC-148 ④) + AI 말풍선 꼬리표(AI · 신고). LINK 멤버 방 맨 아래. 답은 가짜(core/aichat-mock) — 글은 data/aichat-ui.json(자리글, Codex).
import { useRef, useState } from 'preact/hooks';
import uiJson from '../../data/aichat-ui.json';
import { aiGate, sendAi } from '../core/aichat';
import { chatTotal } from '../core/wallet';
import { R } from '../game';
import type { GameState } from '../core/model';
import { addReport, isReported } from './aichat-store';
import { TypingDots } from './fx-bits';
import { isCommitEnter } from './link-drafts';
import { commit, todayStr, useWallet } from './wallet-store';

export const AI_UI = uiJson as unknown as {
  ui: Record<string, string>; notice: { line: string; tag: string }; age: Record<string, string>; empty: Record<string, string>; warn: Record<string, string>; report: Record<string, string>;
};
export type AiSub = 'age' | 'attend' | 'shop';

/** 답 말풍선 하나마다 입력 중을 보이는 시간(ms). 자동 시험(webdriver)에서는 0. */
export const aiDelay = (): number => { try { if (navigator.webdriver) return 0; } catch { /* 환경 없음 */ } return R.aiChat.typingMs; };

/** AI 말풍선 묶음(연속 AI 답)의 마지막 줄 시간 옆 꼬리표 + 신고 버튼(눌러도 서버로 안 감, 이 기기에 기록만). */
export function AiMark({ member, id, text }: { member: string; id: number; text: string }) {
  const [done, setDone] = useState(() => isReported(member, id));
  return (
    <span class="ai-mark">
      <b class="ai-tag">{AI_UI.notice.tag}</b>
      <button class="ai-report" disabled={done} onClick={() => { addReport({ at: new Date().toISOString(), member, lineId: id, text }); setDone(true); }}>{done ? AI_UI.report.done : AI_UI.report.button}</button>
    </span>
  );
}

type Run = (f: (s: GameState) => unknown) => void;

/** 방 맨 아래 입력줄 하나: [＋ 먼저 보내기] [글 칸 = AI 자유 대화] [보내기]. AI를 못 쓰는 방은 ＋가 가로 가득한 「먼저 보내기」 버튼. */
export function AiChatBar({ s, run, room, aiOn, idle, plus, open, onSent }: { s: GameState; run: Run; room: string; aiOn: boolean; idle: boolean; plus: { left: number; onOpen: () => void } | null; open: (p: AiSub) => void; onSent: (n: number) => void }) {
  const w = useWallet();
  const [text, setText] = useState('');
  const [warn, setWarn] = useState<string | null>(null);
  const busy = useRef(false);
  const gate = aiGate(w, R.aiChat);
  const showField = aiOn && (idle || !!plus); // 답할 대본 선택지가 있으면(idle 아님 + ＋ 없음) 입력줄 전체를 숨김
  if (!showField && !plus) return null;
  const U = AI_UI.ui;
  const send = (e: Event) => {
    e.preventDefault();
    if (!idle || busy.current) return;
    busy.current = true; queueMicrotask(() => { busy.current = false; });
    let res: ReturnType<typeof sendAi> | null = null;
    commit((x) => { run((st) => { res = sendAi(st, x, room, text, todayStr(), R); }); });
    const r = res as ReturnType<typeof sendAi> | null;
    if (!r) return;
    if (r.ok) { setText(''); setWarn(null); onSent(r.replies.length); return; }
    setWarn(r.why === 'safety' ? AI_UI.warn.safety ?? null : r.why === 'empty' ? AI_UI.warn.empty ?? null : r.why === 'long' ? AI_UI.warn.long ?? null : null);
  };
  const plusBtn = plus ? (aiOn
    ? <button type="button" class="chat-plus" data-chat-plus aria-haspopup="dialog" aria-label={`먼저 보내기 · 오늘 남은 ${plus.left}번`} onClick={plus.onOpen}>＋</button>
    : <button type="button" class="chat-plus wide" data-chat-plus aria-haspopup="dialog" onClick={plus.onOpen}>먼저 보내기 · 오늘 남은 {plus.left}번</button>) : null;
  if (!aiOn) return <div class="chat-ai chat-composer">{plusBtn}</div>;
  let field;
  let note: preact.ComponentChild = null;
  if (gate === 'age') field = <button type="button" class="chat-ai-input chat-ai-fake" aria-label={AI_UI.age.go} onClick={() => open('age')}>{AI_UI.age.need}</button>;
  else if (gate === 'locked') field = <input class="chat-ai-input" type="text" disabled placeholder={AI_UI.age.locked} aria-label={AI_UI.age.locked} />;
  else if (gate === 'tickets') {
    field = <input class="chat-ai-input" type="text" disabled placeholder={AI_UI.empty.need} aria-label={AI_UI.empty.need} />;
    note = <button type="button" class="chat-ai-chip" onClick={() => open('attend')}>{AI_UI.empty.attend}</button>;
  } else field = <input class="chat-ai-input" type="text" value={text} disabled={!idle} placeholder={idle ? U.placeholder : U.typing} aria-label={U.placeholder} autocomplete="off" onKeyDown={(e) => { if (e.key === 'Enter' && !isCommitEnter(e)) e.preventDefault(); }} onInput={(e) => { setText((e.target as HTMLInputElement).value); setWarn(null); }} />;
  const ok = gate === 'ok';
  return (
    <form class="chat-ai chat-composer" onSubmit={send}>
      {warn && <p class="chat-ai-warn small" role="status">{warn}</p>}
      <div class="chat-ai-row">
        {plusBtn}
        {field}
        {note}
        {ok && <button class="chat-ai-btn primary" type="submit" disabled={!idle}>{U.send}</button>}
      </div>
      {ok && <p class="chat-ai-left small muted">{(U.tickets ?? '').replace('{n}', String(chatTotal(w)))}<TypingDots show={!idle} /></p>}
    </form>
  );
}

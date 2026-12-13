// AI 자유 대화 입력줄(DEC-148 ④) + AI 말풍선 꼬리표(AI · 신고). LINK 멤버 방 맨 아래. 답은 가짜(core/aichat-mock) — 글은 data/aichat-ui.json(자리글, Codex).
import { useState } from 'preact/hooks';
import uiJson from '../../data/aichat-ui.json';
import { aiGate, sendAi } from '../core/aichat';
import { chatTotal } from '../core/wallet';
import { R } from '../game';
import type { GameState } from '../core/model';
import { addReport, isReported } from './aichat-store';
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

export function AiChatBar({ s, run, room, idle, open, onSent }: { s: GameState; run: Run; room: string; idle: boolean; open: (p: AiSub) => void; onSent: (n: number) => void }) {
  const w = useWallet();
  const [text, setText] = useState('');
  const [warn, setWarn] = useState<string | null>(null);
  const gate = aiGate(w, R.aiChat);
  if (!idle) return null;
  const U = AI_UI.ui;
  const send = (e: Event) => {
    e.preventDefault();
    let res: ReturnType<typeof sendAi> | null = null;
    commit((x) => { run((st) => { res = sendAi(st, x, room, text, todayStr(), R); }); });
    const r = res as ReturnType<typeof sendAi> | null;
    if (!r) return;
    if (r.ok) { setText(''); setWarn(null); onSent(r.replies.length); return; }
    setWarn(r.why === 'safety' ? AI_UI.warn.safety ?? null : r.why === 'empty' ? AI_UI.warn.empty ?? null : r.why === 'long' ? AI_UI.warn.long ?? null : null);
  };
  if (gate === 'age') return (
    <div class="chat-ai chat-ai-gate" role="group" aria-label={AI_UI.age.go}>
      <p class="small muted">{AI_UI.age.need}</p>
      <button class="chat-ai-btn" onClick={() => open('age')}>{AI_UI.age.go}</button>
    </div>
  );
  if (gate === 'locked') return <div class="chat-ai chat-ai-gate"><p class="small muted" role="status">{AI_UI.age.locked}</p></div>;
  if (gate === 'tickets') return (
    <div class="chat-ai chat-ai-gate" role="group">
      <p class="small muted">{AI_UI.empty.need}</p>
      <div class="chat-ai-row">
        <button class="chat-ai-btn" onClick={() => open('attend')}>{AI_UI.empty.attend}</button>
        <button class="chat-ai-btn" onClick={() => open('shop')}>{AI_UI.empty.shop}</button>
      </div>
    </div>
  );
  return (
    <form class="chat-ai" onSubmit={send}>
      {warn && <p class="chat-ai-warn small" role="status">{warn}</p>}
      <div class="chat-ai-row">
        <input class="chat-ai-input" type="text" value={text} placeholder={U.placeholder} aria-label={U.placeholder} autocomplete="off" onInput={(e) => { setText((e.target as HTMLInputElement).value); setWarn(null); }} />
        <button class="chat-ai-btn primary" type="submit">{U.send}</button>
      </div>
      <p class="chat-ai-left small muted">{(U.tickets ?? '').replace('{n}', String(chatTotal(w)))}</p>
    </form>
  );
}

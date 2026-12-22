import type { ComponentChildren } from 'preact';
import { CHAT } from '../core/chat';
import type { Choice } from './link-drafts';

/** 답장 칩 하나(눌러도 보내지지 않고 초안만 바뀜). */
export function ChipBtn({ c, on, pick, disabled, line, extra, concealDetail }: { c: Choice; on: boolean; pick: (c: Choice) => void; disabled?: boolean; line?: boolean; extra?: ComponentChildren; concealDetail?:boolean }) {
  return <button type="button" class={`chat-opt lk-chip ${line ? 'line' : ''}`} aria-pressed={on} disabled={disabled} data-chip={c.key} onClick={() => pick(c)}>
    {c.label}{concealDetail&&extra?<span class="lk-choice-detail is-concealed">{extra}</span>:extra}
  </button>;
}

/** 초안 칸 + 보내기. 초안은 고른 답 그대로(고칠 수 없음 — 고치면 그 답의 효과가 붙은 말이 아니게 됨). */
export function ChoiceComposer({ cur, clear, send }: { cur?: Choice; clear: () => void; send: () => void }) {
  const U = CHAT.profiles.ui as unknown as Record<string, string>;
  return (
    <form class="lk-compose chat-composer" onSubmit={(e) => { e.preventDefault(); send(); }}>
      <div class="lk-compose-row">
        <input class="lk-draft-input" type="text" readOnly value={cur?.label ?? ''} placeholder={U.talkPlaceholder} aria-label={U.talkPlaceholder} data-draft={cur ? 'on' : 'off'} />
        {cur && <button type="button" class="lk-compose-btn" onClick={clear}>{U.talkClear}</button>}
        <button class="lk-compose-btn primary" type="submit" disabled={!cur} data-lk-send>{U.talkSend}</button>
      </div>
    </form>
  );
}

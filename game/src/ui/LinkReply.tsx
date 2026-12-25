import type { Choice } from './link-drafts';

/** 답장 하나. 누르면 바로 보냄(DEC-198). 고르기 전에는 효과를 어디에도 안 보임. */
export function ChipBtn({ c, pick, disabled, line }: { c: Choice; pick: (c: Choice) => void; disabled?: boolean; line?: boolean }) {
  return <button type="button" class={`chat-opt lk-chip ${line ? 'line' : ''}`} disabled={disabled} data-chip={c.key} onClick={() => pick(c)}>{c.label}{c.note && <small class="lk-cost">{c.note}</small>}</button>;
}

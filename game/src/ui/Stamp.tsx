// 결재 도장(DEC-217 · 218): 「대표에게 보고」 화면의 도장과 같은 모양. 결재 = 민트 · 보류 = 분홍 · 반려 = 코랄.
import type { ComponentChildren } from 'preact';
import './stamp.css';

export type StampKind = 'ok' | 'hold' | 'no';
export function Stamp({ kind, children, class: cls = '' }: { kind: StampKind; children: ComponentChildren; class?: string }) {
  return <b class={`fl-stamp st-${kind} ${cls}`} role="status">{children}</b>;
}

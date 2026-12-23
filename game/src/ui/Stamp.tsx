// 결재 도장(DEC-217 · 218): 「대표에게 보고」 화면의 도장과 같은 모양. 결재 = 민트 · 보류 = 분홍 · 반려 = 코랄.
import type { CSSProperties, ComponentChildren } from 'preact';
import './stamp.css';

export type StampKind = 'ok' | 'hold' | 'no';
export function Stamp({ kind, children, class: cls = '', style, label }: { kind: StampKind; children: ComponentChildren; class?: string; style?: CSSProperties; /** 읽어 주는 말(있으면 그림으로 읽힘) */ label?: string }) {
  return <b class={`fl-stamp st-${kind} ${cls}`} style={style} role={label ? 'img' : 'status'} aria-label={label}>{children}</b>;
}

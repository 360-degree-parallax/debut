// 기본 화면 공통(DEC-223): 가로 전체 화면 창 + 993×459 무대(act/kit.tsx), 우리 확인창.
import type { ComponentChildren } from 'preact';
import { createPortal } from 'preact/compat';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { Sheet } from '../kit';
import { Stage } from '../act/kit';
import './desk.css';

/** 브라우저 맨 위 층에 뜨는 전체 화면. 뒤로 가기 · Esc = onCancel(없으면 그대로). */
type FullProps = { kind: string; label: string; onCancel?: () => void; bg?: string; shade?: string; pos?: string; children: ComponentChildren; over?: ComponentChildren };
/** body에 붙임: 연 화면(TEAM · 장면)의 글자 · 단추 모양이 새지 않게. */
export function Full(p: FullProps) { return createPortal(<FullDialog {...p} />, document.body); }
function FullDialog({ kind, label, onCancel, bg, shade, pos, children, over }: FullProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => { if (d.open) d.close(); }; }, []);
  return <dialog ref={ref} class={'dk-full dk-' + kind} aria-label={label}
    onCancel={(e) => { if (e.target !== e.currentTarget) return; e.preventDefault(); onCancel?.(); }}
    onKeyDown={(e) => { if (e.key === 'Escape') e.stopPropagation(); }}>
    <Stage kind={'dk ax-dk-' + kind} label={label} bg={bg} shade={shade} pos={pos} over={over}>{children}</Stage>
  </dialog>;
}

/** 덮어쓰기 · 지우기 확인(브라우저 기본 창 대신). */
export function Confirm({ title, note, yes, no, onYes, onNo, danger }: { title: string; note?: string; yes: string; no: string; onYes: () => void; onNo: () => void; danger?: boolean }) {
  return <Sheet class="dk-confirm" label={title} onDismiss={onNo}>
    <h2>{title}</h2>
    {note && <p>{note}</p>}
    <div class="dk-confirm-row">
      <button type="button" class={'dk-yes' + (danger ? ' danger' : '')} onClick={onYes}>{yes}</button>
      <button type="button" class="dk-no" onClick={onNo}>{no}</button>
    </div>
  </Sheet>;
}

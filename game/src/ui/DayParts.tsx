// 와이어프레임 v2(DEC-108) 공통 조각: 얼굴 크롭 · 효과 칩 · 머리줄 · 아래 고정 주 버튼. 화면 상태 · 엔진을 모름(받은 값만 그림).
// 숨김 값은 받지도 내지도 않음. 글 고정 문구는 호출하는 쪽이 data/hand.json home에서 가져옴.
import type { ComponentChildren } from 'preact';
import { MemberFace } from './Face';
import './wf2.css';

/** 둥근/네모 얼굴 칸: 얼굴을 칸 가득 확대(얼굴 중심, 시안 scale 1.4 · 원점 50% 32%). badge = 모서리 「외 n」. */
export function FaceCrop({ id, size, round, badge }: { id: string; size: number; round?: boolean; badge?: string }) {
  return (
    <span class={`fcrop ${round ? 'round' : ''}`} style={{ width: `${size}px`, height: `${size}px` }} aria-hidden="true">
      <MemberFace id={id} size={96} />
      {badge && <em class="fbadge">{badge}</em>}
    </span>
  );
}
/** 얼굴이 없는 대상(나 · 그룹 · 회사 · 대상 없는 업무)의 자리. */
export function FacePh({ label, size, round }: { label: string; size: number; round?: boolean }) {
  return <span class={`fcrop ph ${round ? 'round' : ''}`} style={{ width: `${size}px`, height: `${size}px` }} aria-hidden="true">{label.slice(0, 1)}</span>;
}

export type ChipKind = 'up' | 'down' | 'neutral' | 'warn';
export interface FxChip { kind: ChipKind; text: string }
/** 효과 칩 줄(초록 +, 빨강 −, 옅은 면). 부호는 글자로도 보임(색만으로 구분하지 않음). */
export function Chips({ chips }: { chips: FxChip[] }) {
  if (!chips.length) return null;
  return (
    <span class="fxchips">
      {chips.map((c) => <i key={c.text + c.kind} class={`fxchip ${c.kind}`}>{c.kind === 'up' ? '+' : c.kind === 'down' ? '−' : ''}{c.text}</i>)}
    </span>
  );
}

/** 하위 화면 머리줄: 뒤로(44px) + 제목. */
export function PickHead({ title, back, onBack }: { title: string; back: string; onBack: () => void }) {
  return (
    <div class="pickhead">
      <button type="button" class="pickback" aria-label={back} onClick={onBack}>‹</button>
      <h2>{title}</h2>
    </div>
  );
}

/** 아래 고정 주 버튼 줄(56px). 스크롤하는 칸 안에서 아래에 붙음. 한 화면에 이것 하나만 강조색. */
export function MainBar({ label, onClick, disabled, kind, note, children }: { label: string; onClick: () => void; disabled?: boolean; kind?: 'go'; note?: string; children?: ComponentChildren }) {
  return (
    <div class="mainbar">
      {note && <p class="main-note">{note}</p>}
      {children}
      <button type="button" class={`mainbtn ${kind ?? ''}`} disabled={disabled} onClick={onClick}>{label}</button>
    </div>
  );
}

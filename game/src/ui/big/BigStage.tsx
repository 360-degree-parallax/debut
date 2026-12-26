// 큰 무대와 위기 화면(DEC-221)의 판: 화면 가득 어두운 바탕 + 가운데 993×459 시안 판.
// 좌표 · 크기는 시안 값 그대로(--u = 시안 1px). 숨김 값은 받지 않는다.
import { memberImg, memberBg } from '../member-art';
import type { ComponentChildren, CSSProperties, JSX } from 'preact';
import { useRef } from 'preact/hooks';
import { useScenePause } from '../ScenePause';
import { cssUrl, portraitUrl } from '../Face';
import { memberColor } from '../vn-logic';
import { at, fs, u } from '../report-bits';
import { bust } from './art';
import './big.css';

export { at, fs, u };
export const color = (id: string) => memberColor(id)?.bg ?? '#9B7BF0';

export function Big({ cls = '', label, bg, children, onClose }: {
  cls?: string; label: string; bg?: { art: string; pos?: string; shade?: string }; children: ComponentChildren; onClose?: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const hold = useScenePause(root, { home: false, close: onClose, depth: 10 });
  return (
    <div ref={root} class="modal big-modal" role="dialog" aria-modal="true" aria-label={label}>
      <section class={'bs ' + cls}>
        {bg && <i class="bs-bg" aria-hidden="true" style={{ backgroundImage: (bg.shade ? bg.shade + ',' : '') + cssUrl(bg.art), backgroundPosition: (bg.shade ? 'center,' : '') + (bg.pos ?? '50% 40%') }} />}
        <div class="bs-stage">{children}</div>
      </section>
      {hold.dialog}
    </div>
  );
}

/** 시안 자리의 글. size = 시안 글자 크기. */
export function T({ x, y, size = 18, w, align, color: c, weight = 800, cls = '', children }: {
  x: number; y: number; size?: number; w?: number; align?: 'center' | 'right'; color?: string; weight?: number; cls?: string; children: ComponentChildren;
}) {
  return <p class={'bs-t ' + cls} style={{ ...at(x, y, w), fontSize: fs(size), color: c, fontWeight: weight, textAlign: align }}>{children}</p>;
}

type BtnProps = Omit<JSX.IntrinsicElements['button'], 'style' | 'size'> & { x: number; y: number; w: number; h?: number; r?: number; ghost?: boolean; on?: boolean; size?: number; style?: CSSProperties };
export function Btn({ x, y, w, h = 56, r = 0, ghost, on, size = 20, class: cls, style, children, ...rest }: BtnProps) {
  return <button type="button" {...rest} class={`bs-btn${ghost ? ' ghost' : ''}${on ? ' on' : ''} ${cls ?? ''}`} style={{ ...at(x, y, w, h, r), fontSize: fs(size), ...style }}>{children}</button>;
}

/** 사진 카드(기울임 · 아래 설명). onClick이 있으면 단추. */
export function Pic({ art, x, y, w, h, r = 0, pos = '50% 30%', edge, cap, on, onClick, label, children, cls = '' }: {
  art: string; x: number; y: number; w: number; h: number; r?: number; pos?: string; edge?: string; cap?: ComponentChildren; on?: boolean; onClick?: () => void; label?: string; children?: ComponentChildren; cls?: string;
}) {
  const style = { ...at(x, y, w, h, r), backgroundImage: cssUrl(art), backgroundPosition: pos, ...(edge ? { '--edge': edge } : {}) } as CSSProperties;
  const body = <>{cap && <span class="bs-cap" style={{ fontSize: fs(17) }}>{cap}</span>}{children}</>;
  return onClick
    ? <button type="button" class={`bs-pic ${on ? 'on' : ''} ${cls}`} style={style} onClick={onClick} aria-label={label} aria-pressed={on}>{body}</button>
    : <div class={`bs-pic ${on ? 'on' : ''} ${cls}`} style={style} role={label ? 'img' : undefined} aria-label={label}>{body}</div>;
}

/** 동그란 얼굴(멤버 색 테두리). */
export function Head({ id, x, y, s, edge, name }: { id: string; x: number; y: number; s: number; edge?: string; name?: string }) {
  return <span class="bs-head" role={name ? 'img' : undefined} aria-label={name} style={{ ...at(x, y, s, s), borderColor: edge ?? color(id), backgroundImage: cssUrl(bust(id)), ...memberBg(bust(id), 'face') }} />;
}

export function Bar({ x, y, w, v, c = '#BAFFFC', h = 8 }: { x: number; y: number; w: number; v: number; c?: string; h?: number }) {
  return <span class="bs-bar" style={at(x, y, w, h)} aria-hidden="true"><i style={{ width: `${Math.max(0, Math.min(1, v)) * 100}%`, background: c, boxShadow: `0 0 12px ${c}` }} /></span>;
}

/** 상반신 그림. s = 그림 한 변. */
export function Bust({ id, x, y, s, dark, art, cls = '' }: { id: string; x: number; y: number; s: number; dark?: boolean; art?: string; cls?: string }) {
  const m = memberImg(portraitUrl(art ?? bust(id)), 'chest');
  return <img class={`bs-bust ${dark ? 'dark' : ''} ${cls}`} src={m.src} alt="" style={{ ...at(x, y, s, s), ...m.style }} />;
}

/** 응원봉(자리 고정 · 멤버 색 넷). */
const STICKS = ['T02', 'T01', 'T20', 'T03'];
export function Sticks({ n }: { n: number }) {
  return <div class="bs-sticks" aria-hidden="true">{Array.from({ length: n }, (_, i) =>
    <i key={i} style={{ '--c': color(STICKS[i % 4]!), left: `${(i * 100) / n + ((i * 37) % 13) / 10 - 0.8}%`, bottom: u(27 - ((i * 53) % 46)), height: u(40 + ((i * 29) % 22)), '--r': `${((i * 41) % 34) - 17}deg`, animationDelay: `${((i * 29) % 12) / 10}s` } as never} />)}</div>;
}

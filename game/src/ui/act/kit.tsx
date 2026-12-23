// DEC-220 활동기 화면 공통: 가로 전체 화면 + 993×459 무대(시안 좌표 그대로, 글은 작은 화면에서도 읽히게 바닥값).
import type { ComponentChildren } from 'preact';
import { cssUrl, portraitUrl } from '../Face';
import { SCENES } from '../../core/activity-scenes';
import { vnBust } from '../vn-art';
import { standArt } from '../new-art';
import './act.css';

/** 그 멤버가 나온 활동 그림(없는 멤버는 상반신). */
export const memberCard = (id: string) => {
  const code = (SCENES.memberCard as Record<string, string>)[id];
  return code ? 'activity-cards/' + code + '.webp' : vnBust(id)?.src ?? standArt(id);
};

export const u = (n: number) => `calc(var(--u) * ${n})`;
export const at = (x: number, y: number, w?: number, h?: number, r?: number): Record<string, string> => ({
  left: u(x), top: u(y), ...(w === undefined ? {} : { width: u(w) }), ...(h === undefined ? {} : { height: u(h) }),
  ...(r ? { rotate: r + 'deg' } : {}),
});
export const fs = (n: number) => ({ fontSize: `max(${Math.max(10.5, Math.round(n * 0.62))}px, ${u(n)})` });
export const art = (path: string, pos = '50% 30%') => ({ backgroundImage: cssUrl(path), backgroundPosition: pos });
export const src = (path: string) => portraitUrl(path);

export function Stage({ kind, label, bg, shade, pos, children, over }: {
  kind: string; label: string; bg?: string; shade?: string; pos?: string; children: ComponentChildren; over?: ComponentChildren;
}) {
  return <div class={`axs ax-${kind}`} role="dialog" aria-modal="true" aria-label={label}>
    {bg && <i class="ax-bg" style={art(bg, pos)} />}
    {shade && <i class="ax-bg" style={{ background: shade }} />}
    <div class="ax-stage">{children}</div>
    {over}
  </div>;
}
export const Txt = ({ x, y, w, size, children, soft, center }: { x: number; y: number; w?: number; size: number; children: ComponentChildren; soft?: boolean; center?: boolean }) =>
  <p class={'ax-t' + (soft ? ' soft' : '') + (center ? ' mid' : '')} style={{ ...at(x, y, w), ...fs(size) }}>{children}</p>;
export const Btn = ({ x, y, w, h = 56, on = true, children, onClick, disabled, cls }: { x: number; y: number; w: number; h?: number; on?: boolean; children: ComponentChildren; onClick: () => void; disabled?: boolean; cls?: string }) =>
  <button type="button" class={'ax-btn' + (on ? ' on' : '') + (cls ? ' ' + cls : '')} disabled={disabled} style={{ ...at(x, y, w, h), ...fs(18) }} onClick={onClick}>{children}</button>;
export const Num = ({ x, y, label, value, tone, size = 27 }: { x: number; y: number; label: string; value: string; tone?: 'mint' | 'pink'; size?: number }) =>
  <p class="ax-num" style={at(x, y)}><span style={fs(16)}>{label}</span><b class={tone} style={fs(size)}>{value}</b></p>;
export const signed = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(Math.round(n)).toLocaleString('ko-KR');
export const won = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + (Math.abs(n) >= 10000 ? Math.round(Math.abs(n) / 10000).toLocaleString('ko-KR') + '만' : Math.abs(n).toLocaleString('ko-KR'));

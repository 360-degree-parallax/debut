// DEC-220 활동기 화면 공통: 가로 전체 화면 + 993×459 무대(시안 좌표 그대로, 글은 작은 화면에서도 읽히게 바닥값).
import { memberImg, memberBg } from '../member-art';
import type { ComponentChildren } from 'preact';
import { cssUrl, portraitUrl } from '../Face';
import { SCENES } from '../../core/activity-scenes';
import { vnBust } from '../vn-art';
import { standArt } from '../new-art';
import './act.css';

const shot = (id: string) => src(vnBust(id, undefined, undefined, undefined, 'shoot')?.src ?? standArt(id, 'shoot'));
/** 그 멤버가 나온 활동 그림(없는 멤버는 상반신). */
export const memberCard = (id: string) => {
  const code = (SCENES.memberCard as Record<string, string>)[id];
  return code ? 'activity-cards/' + code + '.webp' : vnBust(id, undefined, undefined, undefined, 'shoot')?.src ?? standArt(id, 'shoot');
};
/** 그 직종의 일을 하는 그림(없으면 활동 그림). */
export const jobCard = (job: string, id: string) => {
  const code = (SCENES.jobCard as unknown as Record<string, Record<string, string>>)[job]?.[id];
  return code ? 'activity-cards/' + code + '.webp' : memberCard(id);
};

export const u = (n: number) => `calc(var(--u) * ${n})`;
export const at = (x: number, y: number, w?: number, h?: number, r?: number): Record<string, string> => ({
  left: u(x), top: u(y), ...(w === undefined ? {} : { width: u(w) }), ...(h === undefined ? {} : { height: u(h) }),
  ...(r ? { rotate: r + 'deg' } : {}),
});
export const fs = (n: number) => ({ fontSize: `max(${Math.max(10.5, Math.round(n * 0.62))}px, ${u(n)})` });
export const art = (path: string, pos = '50% 30%') => ({ backgroundImage: cssUrl(path), backgroundPosition: pos, ...memberBg(path, 'chest') });
export const src = (path: string) => portraitUrl(path);

export function Stage({ kind, label, bg, shade, pos, size, children, over }: {
  kind: string; label: string; bg?: string; shade?: string; pos?: string; size?: string; children: ComponentChildren; over?: ComponentChildren;
}) {
  return <div class={`axs ax-${kind}`} role="dialog" aria-modal="true" aria-label={label}>
    {bg && <i class="ax-bg" style={{ ...art(bg, pos), ...(size ? { backgroundSize: size } : {}) }} />}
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

// 직종별 촬영 장소. 「그때 찍은 사진」= 촬영 배경 + 멤버 상반신(활동 카드와 다른 그림).
const SHOOT_BG: Record<string, string> = {
  advert: 'scene/portrait/backstage.webp', acting: 'scene/portrait/ilshin-stairs.webp', editing: 'scene/portrait/ilshin-office-night.webp',
  lyrics: 'scene/portrait/dorm-rooftop.webp', music: 'scene/portrait/recording-booth.webp',
};
/** 새 그림에 없는 옷 · 표정은 새 기본 그림으로(옛 얼굴 대신). */
const NEW = { screen: 'story' as const };
/** 고른 말에 따라 잡는 거리만 다름(다시 = 가깝게, 짚기 = 조금 옆에서, 맡기기 = 한 걸음 뒤에서). */
const FRAME: Record<string, { height: string; left: string }> = { take: { height: '126%', left: '50%' }, learn: { height: '112%', left: '38%' }, trust: { height: '96%', left: '60%' } };
/** 새 상반신은 머리가 잘리지 않게 칸 높이 안에서 거리만 달리함. */
const FIT: Record<string, string> = { take: '100%', learn: '94%', trust: '86%' };
export function Shot({ job, member, choice, label, cls, style, children }: {
  job: string; member: string; choice?: string; label: string; cls: string; style: Record<string, string>; children?: ComponentChildren;
}) {
  const pic = memberImg(shot(member), 'arms', NEW);
  return <div class={cls} role="img" aria-label={label} style={style}>
    <i class="ax-shot-bg" style={art(SHOOT_BG[job] ?? SHOOT_BG.advert!, '50% 50%')}>
      <img alt="" src={pic.src} style={{ ...(FRAME[choice ?? 'take'] ?? FRAME.take), ...(pic.style ? { height: FIT[choice ?? 'take'] ?? FIT.take } : {}), ...pic.style }} />
    </i>
    {children}
  </div>;
}

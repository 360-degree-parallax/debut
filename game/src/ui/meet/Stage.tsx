// DEC-218 회의실 전체 화면 틀: 시안 993×459 좌표를 --k(시안 1px)로 옮김. 뒤로 가기 = 잠시 멈춤(장면 틀과 같음).
import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { useScenePause } from '../ScenePause';
import { portraitUrl } from '../Face';
import cfg from '../../../data/meeting-room.json';
import '@fontsource-variable/noto-sans-kr';
import './meet.css';
import './room.css';

export const ROOM = cfg;
export const W = cfg.text;
export const px = (n: number) => `calc(var(--k) * ${n})`;
/** 시안 좌표 → 위에 붙임(y) / 아래에 붙임(b = 459 − y − h). */
export const top = (x: number, y: number, w?: number, h?: number) => ({ left: px(x), top: px(y), ...(w != null ? { width: px(w) } : {}), ...(h != null ? { height: px(h) } : {}) });
export const low = (x: number, y: number, h: number, w?: number) => ({ left: px(x), bottom: px(459 - y - h), ...(w != null ? { width: px(w) } : {}) });

export function Stage({ label, kind, attrs, bg, full, room, children }: {
  label: string; kind: string; attrs?: Record<string, string>;
  /** 화면 전체 배경(CSS background) */
  bg?: string;
  /** 화면 전체를 쓰는 것(사선 화면) — 시안 좌표판 밖 */
  full?: ComponentChildren;
  /** 회의실 새 모양(DEC-294): 시안 좌표판 대신 화면 전체를 씀(room.css) */
  room?: boolean | 'fixed';
  children?: ComponentChildren;
}) {
  const root = useRef<HTMLDivElement>(null);
  const hold = useScenePause(root, { title: label });
  useEffect(() => {
    if (hold.paused) return;
    document.documentElement.classList.add('in-meeting');
    return () => document.documentElement.classList.remove('in-meeting');
  }, [hold.paused]);
  return (
    <div ref={root} class={`${hold.paused ? 'ms-held' : 'modal wide'} meet meet-${kind}${room ? ' mroom' : ''}`} style={hold.style} role={hold.paused ? 'region' : 'dialog'} aria-modal={hold.paused ? undefined : 'true'} aria-label={label} {...(attrs ?? {})}>
      {!hold.paused && <div class="meet-in">
        {bg && <div class="meet-bg" style={{ background: bg }} aria-hidden="true" />}
        {full}
        <div class={room === true ? 'mr' : 'meet-cv'}>{children}</div>
      </div>}
      {hold.panel}
      {hold.dialog}
    </div>
  );
}
export const art = (path: string) => `url("${portraitUrl(path)}")`;

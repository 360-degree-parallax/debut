// 픽셀 상반신과 정지 그림을 지원한다.
import { memberImg, memberPath, memberArtOn, parseMember } from './member-art';
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { portraitUrl } from './Face';
import { faceCrop, illustFor } from './illust';
import { stillUrl } from './still-frame';
import { onStillArt, readStillArt, stillArtOn } from './still-art';

const REDUCE = '(prefers-reduced-motion: reduce)';
export function useReducedMotion(): boolean {
  const q = typeof matchMedia === 'function' ? matchMedia(REDUCE) : null;
  const [r, setR] = useState(!!q?.matches);
  useEffect(() => {
    if (!q) return;
    const f = () => setR(q.matches);
    q.addEventListener?.('change', f);
    return () => q.removeEventListener?.('change', f);
  }, []);
  return r;
}

/** 기기의 움직임 줄이기 OR 「그림 움직임 끄기」 설정 = 일러스트를 정지 그림으로 보여야 함. */
export function useStillArt(): boolean {
  const os = useReducedMotion();
  const [on, setOn] = useState(() => readStillArt());
  useEffect(() => { setOn(readStillArt()); return onStillArt(() => setOn(readStillArt())); }, []);
  return stillArtOn(os, on);
}

/** 움직이는 그림 경로 → 지금 보일 주소. 정지여야 하면 정지 그림(풀기 전 null · 못 풀면 onFail), 아니면 원래 그림. 대화 · 수첩 · 전화가 같이 씀. */
export function useArtSrc(src: string | null, onFail?: () => void): { still: boolean; url: string | null } {
  const still = useStillArt();
  const [u, setU] = useState<string | null>(null);
  useEffect(() => {
    if (!still || !src) { setU(null); return; }
    let live = true;
    setU(null);
    stillUrl(src).then((r) => { if (!live) return; if (r) setU(r); else onFail?.(); });
    return () => { live = false; };
  }, [still, src]);
  return { still, url: still ? u : src ? portraitUrl(src) : null };
}

/** 이 사람 · 기분의 일러스트 경로(없으면 null). */
export function useIllust(id: string, mood?: string): string | null {
  return illustFor(id, mood);
}

/** 일러스트 <img>(칸 크기는 CSS가 미리 잡음). 정지여야 하면 정지 그림(풀기 전엔 빈 칸, 못 풀면 onFail). 못 불러오면 onFail. */
export function IllustImg({ src, onFail }: { src: string; onFail?: () => void }) {
  const { still, url } = useArtSrc(src, onFail);
  if (!url) return null;
  const m = memberImg(url, 'face', { style: { imageRendering: 'auto' } });
  return <img class="illust-img" style={{imageRendering:"pixelated", ...m.style}} src={m.src} alt="" aria-hidden="true" decoding="async" {...(still ? {} : { loading: 'lazy' as const, onError: onFail })} />;
}

/** 일러스트가 있으면 그것(class 감싼 칸), 없으면 fallback. */
export function IllustOr({ id, mood, className, fallback }: { id: string; mood?: string; className?: string; fallback: ComponentChildren }) {
  const src = useIllust(id, mood);
  const [bad, setBad] = useState<string | null>(null);
  if (!src || bad === src) return <>{fallback}</>;
  return <span class={`illust ${className ?? ''}`}><IllustImg src={src} onFail={() => setBad(src)} /></span>;
}

/** 채팅 아바타: 일러스트가 있는 사람은 정지 그림의 얼굴 부분(칸 크기는 부른 쪽 CSS 그대로), 없거나 못 불러오면 fallback(도트 얼굴). */
export function ChatFace({ id, mood, fallback, zoom = 1 }: { id: string; mood?: string; fallback: ComponentChildren; /** 이름표 zoom에 곱함(카드처럼 큰 칸은 덜 키움) */ zoom?: number }) {
  const c = faceCrop(id, mood, undefined, undefined, zoom);
  const [bad, setBad] = useState<string | null>(null);
  if (!c || bad === c.src) return <>{fallback}</>;
  return <span class="chat-cropbox"><img class="chat-crop" src={memberPath(portraitUrl(c.src), true)} style={(memberArtOn() && parseMember(c.src) ? 'width:100%;height:100%;left:0;top:0' : c.style)+';image-rendering:pixelated'} alt="" aria-hidden="true" decoding="async" onError={() => setBad(c.src)} /></span>;
}

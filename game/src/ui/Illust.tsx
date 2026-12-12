// 큰 일러스트 한 장. 파일이 없거나 못 불러오면 fallback(도트 얼굴)을 그대로 돌려줌.
// 움직임 줄이기: 움직이는 WebP는 멈출 수 없어 첫 칸 정지 그림으로 바꿔 보임(still-frame.ts).
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { portraitUrl } from './Face';
import { illustFor } from './illust';
import { stillUrl } from './still-frame';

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

/** 이 사람 · 기분의 일러스트 경로(없으면 null). */
export function useIllust(id: string, mood?: string): string | null {
  return illustFor(id, mood);
}

/** 일러스트 <img>(칸 크기는 CSS가 미리 잡음). 움직임 줄이기면 첫 칸 정지 그림(풀기 전엔 빈 칸, 못 풀면 onFail). 못 불러오면 onFail. */
export function IllustImg({ src, onFail }: { src: string; onFail?: () => void }) {
  const reduce = useReducedMotion();
  const [still, setStill] = useState<string | null>(null);
  useEffect(() => {
    if (!reduce) return;
    let live = true;
    setStill(null);
    stillUrl(src).then((u) => { if (!live) return; if (u) setStill(u); else onFail?.(); });
    return () => { live = false; };
  }, [reduce, src]);
  if (reduce) return still ? <img class="illust-img" src={still} alt="" aria-hidden="true" decoding="async" /> : null;
  return <img class="illust-img" src={portraitUrl(src)} alt="" aria-hidden="true" loading="lazy" decoding="async" onError={onFail} />;
}

/** 일러스트가 있으면 그것(class 감싼 칸), 없으면 fallback. */
export function IllustOr({ id, mood, className, fallback }: { id: string; mood?: string; className?: string; fallback: ComponentChildren }) {
  const src = useIllust(id, mood);
  const [bad, setBad] = useState<string | null>(null);
  if (!src || bad === src) return <>{fallback}</>;
  return <span class={`illust ${className ?? ''}`}><IllustImg src={src} onFail={() => setBad(src)} /></span>;
}

// 멤버 전신 도트(64×64 정지 + 5프레임 idle). 움직임 줄이기 설정이면 정지 그림, 그림이 없으면 fallback.
// 정수배(1·2·3)로만 키우고 pixelated로 또렷하게 둔다.
import type { ComponentChildren } from 'preact';
import { hasArt } from '../art';
import { portraitUrl } from './Face';
import { bodyIdlePath, bodySize, bodyStillPath, clampBodyScale } from './bodyPath';

export interface BodySpriteProps {
  id?: string;
  still?: string;
  scale?: number;
  className?: string;
  style?: Record<string, string | number>;
  fallback?: ComponentChildren;
}

export function BodySprite({ id, still, scale = 1, className = '', style, fallback = null }: BodySpriteProps) {
  const path = still ?? (id ? bodyStillPath(id) : '');
  if (!path || !hasArt(path)) return <>{fallback}</>;
  const px = bodySize(clampBodyScale(scale));
  const idle = bodyIdlePath(path);
  const st = { imageRendering: 'pixelated', ...style };
  if (!hasArt(idle)) return <img class={className} src={portraitUrl(path)} width={px} height={px} alt="" style={st} />;
  return (
    <picture class={className} style={st}>
      <source media="(prefers-reduced-motion: no-preference)" srcSet={portraitUrl(idle)} />
      <img src={portraitUrl(path)} width={px} height={px} alt="" style={{ display: 'block', imageRendering: 'pixelated' }} />
    </picture>
  );
}

// 64px 전신 도트. 새 모션이 없으면 기존 대기 그림을 쓴다.
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { hasArt } from '../art';
import { portraitUrl } from './Face';
import { useStillArt } from './Illust';
import { bodyIdlePath, bodyMotionPath, bodySize, bodyStillPath } from './bodyPath';

export interface BodySpriteProps {
  id?: string;
  still?: string;
  scale?: number;
  className?: string;
  style?: Record<string, string | number>;
  fallback?: ComponentChildren;
  motion?: string;
  signature?: boolean;
}

export function BodySprite(props: BodySpriteProps) {
  const {id, still, signature} = props;
  const path = still ?? (id ? bodyStillPath(id) : '');
  if (!path || !hasArt(path)) return <>{props.fallback}</>;
  return <Sprite key={path + (signature ? ':once' : '')} {...props} path={path} />;
}

function Sprite({path, id, motion, signature, scale=1, className='', style, fallback=null}: BodySpriteProps & {path:string}) {
  const calm = useStillArt();
  const [played, setPlayed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState<string[]>([]);
  const [hidden, setHidden] = useState(() => document.hidden);
  useEffect(() => {
    const sync = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);
  const usable = (file:string) => !!file && hasArt(file) && !failed.includes(file);
  const once = id && signature && !played ? bodyMotionPath(id,'signature') : '';
  const action = id && motion ? bodyMotionPath(id,motion) : '';
  const idle = bodyIdlePath(path);
  const file = calm || hidden ? path : [once,action,idle].find(usable) ?? path;
  useEffect(() => {
    if (!loaded || played) return;
    const timer = setTimeout(() => setPlayed(true), 1000);
    return () => clearTimeout(timer);
  }, [loaded,played]);
  if (failed.includes(file)) return <>{fallback}</>;
  const px = bodySize(scale);
  return <picture class={className} style={{imageRendering:'pixelated',...style}}>
    <img key={file} src={portraitUrl(file)} width={px} height={px} alt=""
      style={{display:'block',imageRendering:'pixelated'}}
      onLoad={file===once ? () => setLoaded(true) : undefined}
      onError={() => setFailed(prev => [...prev,file])} />
  </picture>;
}

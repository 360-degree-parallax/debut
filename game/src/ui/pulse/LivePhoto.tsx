import { useEffect, useRef, useState } from 'preact/hooks';
import type { Cut } from '../../core/pulsePhotos';
import { portraitUrl } from '../Face';
import { useStillArt } from '../Illust';
import '../asset-motion.css';

export function LivePhoto({cut, album, loaded, failed}: {
  cut: Cut; album?: () => void; loaded?: () => void; failed?: () => void;
}) {
  const frames = cut.frames!;
  const [frame, select] = useState(0);
  const still = useStillArt();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const held = useRef(false);
  const stop = () => clearTimeout(timer.current);
  useEffect(() => {
    const cancel = () => { stop(); held.current = false; };
    document.addEventListener('visibilitychange', cancel);
    return () => { cancel(); document.removeEventListener('visibilitychange', cancel); };
  }, [still, cut.id]);
  const many = frames.length > 1;
  const advance = () => {
    stop();
    if (held.current) { held.current = false; return; }
    select(i => (i+1)%frames.length);
  };
  return <div class="live-photo">
    <button type="button" aria-label={many ? '다음 사진' : '사진첩 열기'}
      disabled={!many && !album}
      onPointerDown={e => {
        held.current = false;
        if (!many || still || !e.isPrimary) return;
        const play = (i: number) => {
          held.current = true;
          select(i);
          if (i+1 < frames.length) timer.current = setTimeout(() => play(i+1), 380);
        };
        timer.current = setTimeout(() => play(frame === 0 ? 1 : 0), 360);
      }}
      onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
      onContextMenu={e => { if (many && !still) e.preventDefault(); }}
      onClick={e => { e.stopPropagation(); if (!many) album?.(); else advance(); }}>
      {frames.map((src,i) => <img key={src} hidden={i !== frame} src={portraitUrl(src)}
        alt={cut.name+' · '+cut.alt+' '+(i+1)} draggable={false}
        onLoad={i===0 ? loaded : undefined} onError={failed}/>)}
    </button>
    {many && <small aria-live="polite">{frame+1} / {frames.length}　{still ? '탭해서 넘기기' : '길게 눌러 재생'}</small>}
    {album && <button type="button" onClick={e=>{e.stopPropagation();album();}}>무료 · 사진첩 열기 ›</button>}
  </div>;
}

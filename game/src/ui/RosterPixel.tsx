import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import './roster-pixel.css';

export function RosterPixel({ id, kind, fallback }: {
  id: string;
  kind: 'portrait' | 'fullbody';
  fallback: ComponentChildren;
}) {
  const [failedSrc, setFailedSrc] = useState<string>();
  const src = `${import.meta.env.BASE_URL}roster/pixel/${kind}/${id}.${kind === 'fullbody' ? 'webp' : 'png'}`;
  if (!/^T(?:0[1-9]|1[0-9]|2[0-4])$/.test(id) || failedSrc === src) return <>{fallback}</>;
  const size = kind === 'portrait' ? 96 : 64;
  return <img class="roster-pixel" src={src} alt="" width={size} height={size}
    onError={() => setFailedSrc(src)} />;
}

import { memberPath, useMemberScreen } from './member-art';
import { hasArt } from '../art';
import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import './roster-pixel.css';

export function RosterPixel({ id, kind, fallback }: {
  id: string;
  kind: 'portrait';
  fallback: ComponentChildren;
}) {
  const [failedSrc, setFailedSrc] = useState<string>();
  const screen = useMemberScreen();
  const src = memberPath(`${import.meta.env.BASE_URL}roster/pixel/${kind}/${id}.webp`, true, hasArt, screen);
  if (!/^T(?:0[1-9]|1[0-9]|2[0-4])$/.test(id) || failedSrc === src) return <>{fallback}</>;
  const size = 96;
  return <img class="roster-pixel" src={src} alt="" width={size} height={size}
    onError={() => setFailedSrc(src)} />;
}

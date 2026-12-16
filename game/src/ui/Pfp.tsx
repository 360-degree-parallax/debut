import { linkSelfie, linkFocus } from './link-portraits';
import { useState } from 'preact/hooks';
import { photoSample, stageDef } from '../core/chat';
import { portraitOf } from '../core/face';
import { hasArt } from '../art';
import { portraitUrl } from './Face';
import { memberColor } from './vn-logic';

/** 프사 그림 경로(public 기준). 없으면 null */
export const pfpPath = (photo: string, has: (p: string) => boolean = hasArt): string | null => {
  const p = photo ? `art/link-pfp/${photo}.webp` : '';
  return p && has(p) ? p : null;
};

/** 그림이 없을 때 쓰는 작은 그림(산 · 해) 모양. 얼굴 아님 */
export const PhotoGlyph = () => (
  <svg class="pfp-glyph" viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="8" r="2.2" /><path d="M2.5 19.5 9 11l4 5 3-3.5 5.5 7z" /></svg>
);

/** 멤버 밖 사람 얼굴(LINK 인장, 사용자 2026-12-13) */
export const NPC_FACE: Record<string, string> = { ceo: 'roster/pixel/npc-bust/ceo/neutral.webp' };

/** 둥근 칸. who = 멤버 id면 멤버 색 · 사진 / 아니면 중립 색 + 바깥 · 단톡 모양. ring = 프로필 바뀜 고리(멤버 색). */
export function Pfp({ link, who, photo, kind = 'member', ring, size = 44, label, name }: { link?: boolean; who: string; photo?: string; kind?: 'member' | 'group' | 'outsider' | 'junk'; ring?: boolean; size?: number; label?: string; name?: string }) {
  const c = kind === 'member' ? memberColor(who) : null;
  const selfie = link && kind === 'member' ? linkSelfie(who) : undefined;
  const src = selfie ?? (kind === 'member' ? pfpPath(photo ?? '') : null);
  const face = kind === 'member' && (selfie || !src) ? portraitOf(who) : who === 'ceo' ? NPC_FACE.ceo : null;
  const sample = kind === 'member' && !src && !face && photo ? photoSample(photo) : null; // 얼굴도 없으면 예시 픽셀 장면
  const [failed, setFailed] = useState<string[]>([]);
  const fail = (path:string) => setFailed(prev => [...prev,path]);
  const noArt = kind === 'member' && !(src && !failed.includes(src)) && !(face && !failed.includes(face)); // 진짜 그림 전(예시 장면 · 빈 칸): 이름 첫 글자를 덮어 멤버를 구분(U4)
  const initial = noArt && name ? Array.from(name.trim())[0] ?? '' : '';
  const style: Record<string, string> = { '--pfp': `${size}px` };
  if (c) { style['--mc'] = c.bg; style['--mi'] = c.ink; }
  return (
    <span class={`pfp ${kind !== 'member' ? 'neutral' : 'mring'} ${ring ? 'ring' : ''} ${initial ? 'has-ini' : ''}`} style={style} data-photo={photo || undefined} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'}>
      {src && !failed.includes(src)
        ? <img src={portraitUrl(src)} style={selfie ? { objectPosition: linkFocus(who) } : undefined} alt="" decoding="async" loading="lazy" onError={() => fail(src)} />
        : face && !failed.includes(face)
          ? <img class="pfp-face" src={portraitUrl(face)} alt="" decoding="async" loading="lazy" onError={() => fail(face)} />
        : sample && !failed.includes(sample.src)
          ? <img class="pfp-sample" src={portraitUrl(sample.src)} style={{ objectPosition: sample.pos }} alt="" decoding="async" loading="lazy" onError={() => fail(sample.src)} />
          : kind === 'member' ? <PhotoGlyph /> : <i class={`chat-glyph g-${kind === 'group' ? 'group' : 'outsider'}`} />}
      {initial && <b class="pfp-ini" aria-hidden="true">{initial}</b>}
    </span>
  );
}

/** 관계 단계 아이콘(숫자 없음 · 단계마다 모양이 다름). 이름은 보조 글자로만 */
export function StageIcon({ stage }: { stage: number }) {
  const d = stageDef(stage);
  return (
    <svg class={`stage-icon st-${d.icon}`} viewBox="0 0 16 16" role="img" aria-label={d.name} data-stage={stage}>
      {d.icon === 'ring' && <circle cx="8" cy="8" r="5" fill="none" stroke-dasharray="2.2 2" />}
      {d.icon === 'dot' && <circle cx="8" cy="8" r="5" fill="none" />}
      {d.icon === 'half' && <><circle cx="8" cy="8" r="5.5" fill="none" /><path d="M8 2.5a5.5 5.5 0 0 0 0 11z" class="fill" /></>}
      {d.icon === 'diamond' && <path d="M8 1.8 14.2 8 8 14.2 1.8 8z" class="fill" />}
      {d.icon === 'star' && <path d="M8 1 9.9 6.1 15 8 9.9 9.9 8 15 6.1 9.9 1 8 6.1 6.1z" class="fill" />}
    </svg>
  );
}

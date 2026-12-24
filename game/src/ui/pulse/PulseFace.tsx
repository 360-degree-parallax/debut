// PULSE의 네모 프로필 칸(DEC-268). 멤버는 SD 얼굴(PxFace), 팬은 팬 그림 · 이름 첫 글자, 공식 · 기사 · 익명은 표시 칸.
// 사진 없는 글은 같은 칸을 크게 키워 사진 자리를 채움.
import { PxFace } from '../pixel';
import { HeartIcon } from '../Feed';
import { anonArt, fanArt } from './Stories';

export type Who =
  | { kind: 'member'; id: string }
  | { kind: 'official' }
  | { kind: 'news' }
  | { kind: 'anon'; id: string }
  | { kind: 'fan'; id: string | null; name?: string };

const hue = (k: string) => { let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };

export function PulseFace({ who }: { who: Who }) {
  if (who.kind === 'member') return <PxFace id={who.id} />;
  if (who.kind === 'official') return <span class="pf pf-official" aria-hidden="true"><HeartIcon /></span>;
  if (who.kind === 'news') return <span class="pf pf-news pu-sq" aria-hidden="true">S</span>;
  if (who.kind === 'anon') return <img class="pf pf-img" src={anonArt(who.id)} alt="" />;
  const icon = who.id ? fanArt(who.id, 'icon') : undefined;
  if (icon) return <img class="pf pf-img" src={icon} alt="" />;
  const name = (who.name ?? '?').trim();
  return <span class="pf pf-letter" style={{ '--h': String(hue(who.id ?? name)) }} aria-hidden="true">{Array.from(name)[0]}</span>;
}

/** 트렌드 줄의 얼굴 칸 하나: 1명은 통째, 2명은 반씩, 3~4명은 네 칸. */
export function FaceSlot({ ids }: { ids: string[] }) {
  const list = ids.slice(0, 4);
  if (!list.length) return <span class="pf-slot empty" aria-hidden="true" />;
  return <span class={'pf-slot n' + list.length} aria-hidden="true">{list.map((id) => <i key={id}><PxFace id={id} /></i>)}</span>;
}

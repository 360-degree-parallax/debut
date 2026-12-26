// DEC-370 ① LINK 사진첩 「팀」 칸의 목록(화면 없음): 옛 PULSE 사진첩의 게시 사진 · 소장용 컷 + 네 명 단체 연습 사진.
import type { Rules } from '../core/config';
import { GROUP_SHOT } from '../core/gallery';
import { visibleCuts, type Cut } from '../core/pulsePhotos';
import type { GameState } from '../core/model';
import { albumPosts, type AlbumPhoto } from './pulse/album-posts';
import { groupProfile } from './pulse/group-profile';
import { galleryItems, type GalleryItem } from './gallery-defs';

export type TeamShot = GalleryItem & { photo?: AlbumPhoto; cut?: Cut };
export interface Shelf { saved: string[]; owned: string[] }

export function teamShots(s: GameState, R: Rules, cuts: Cut[], shelf: Shelf): TeamShot[] {
  const posts: TeamShot[] = albumPosts(s, R).map((p) => ({
    id: 'team:' + p.key, image: p.image ?? '', who: p.ids.length === 1 ? p.ids[0]! : 'team', title: p.label,
    source: 'PULSE', group: true, at: (p.day - 1) * 1440, heart: false, name: p.author, photo: p,
  }));
  const list = visibleCuts(cuts, s.feed?.photoShelf?.history ?? [], shelf.owned, shelf.saved);
  const posted = list.length ? groupProfile(s, R, '미디어').list : [];
  const kept: TeamShot[] = list.map((c) => ({
    id: 'cut:' + c.id, image: c.preview, who: c.member, title: c.title, source: 'PULSE', group: false,
    at: posted.find((p) => p.cutId === c.id)?.at ?? 0, heart: false, name: c.name, cut: c,
  }));
  return [...posts, ...kept, ...galleryItems(s).filter((x) => x.id === GROUP_SHOT)];
}

import { photoIds } from './PostMedia';
import { feedView, followers } from '../../core/feed';
import type { Rules } from '../../core/config';
import type { GameState } from '../../core/model';
import { cutById } from '../../core/pulsePhotos';

export const profileTabs = ['전체', '공식', '멤버', '미디어'] as const;
export type ProfileTab = typeof profileTabs[number];

export function groupProfile(s: GameState, rules: Rules, tab: ProfileTab, member?: string) {
  const posts = feedView(s, rules, 'group', 200);
  const list = posts.filter(p => {
    switch (tab) {
      case '전체': return true;
      case '공식': return p.kind === 'official';
      case '멤버': return p.kind === 'member' && (!member || p.authorId === member);
      case '미디어':
        if (cutById(p.cutId)) return true;
        if (!p.photo) return false;
        if (p.kind === 'official' && ['단체 연습 영상', '프로필 4장'].includes(p.photo)) return true;
        return photoIds(p, s.members).length > 0;
    }
  });
  return {list, count: posts.length, followers: followers(s, rules)};
}

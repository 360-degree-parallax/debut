import { photoIds } from './PostMedia';
import { personalPhotos } from './PersonalPulse';
import { feedView, followers, pulseView } from '../../core/feed';
import type { Rules } from '../../core/config';
import type { GameState } from '../../core/model';
import { cutById } from '../../core/pulsePhotos';

export const profileTabs = ['전체', '공식', '멤버', '미디어', '인용'] as const;
export type ProfileTab = typeof profileTabs[number];

export function groupProfile(s: GameState, rules: Rules, tab: ProfileTab, member?: string) {
  const posts = feedView(s, rules, 'group', 200);
  if(tab==='미디어' && s.feed){
    const present=new Set(posts.map(p=>p.id));
    const saved=Object.values(s.feed.personal?.archive??{}).filter(p=>
      p.kind==='member' && p.personalId && personalPhotos[p.personalId] && !present.has(p.id));
    const older=pulseView({...s,feed:{...s.feed,posts:saved}},rules,saved.length);
    posts.push(...older.filter(p=>!p.scheduled));
    posts.sort((a,b)=>b.at-a.at);
  }
  if(tab==='인용'){
    const ids=new Set(posts.map(p=>p.id));
    const list=pulseView(s,rules,200).filter(p=>!p.scheduled&&p.kind==='fan'&&p.quote&&ids.has(p.quote.id));
    return {list,count:posts.length,followers:followers(s,rules)};
  }
  const list = posts.filter(p => {
    switch (tab) {
      case '전체': return true;
      case '공식': return p.kind === 'official';
      case '멤버': return p.kind === 'member' && (!member || p.authorId === member);
      case '미디어':
        if (cutById(p.cutId)) return true;
        if (p.kind==='member' && p.personalId && personalPhotos[p.personalId]) return true;
        if (!p.photo) return false;
        if (p.kind === 'official' && ['단체 연습 영상', '프로필 4장'].includes(p.photo)) return true;
        return photoIds(p, s.members).length > 0;
    }
  });
  return {list, count: posts.length, followers: followers(s, rules)};
}

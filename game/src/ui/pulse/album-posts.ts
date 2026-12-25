import type { Rules } from '../../core/config';
import type { GameState } from '../../core/model';
import { personalPath, personalPhotos } from './PersonalPulse';
import { groupProfile } from './group-profile';
import { photoIds } from './PostMedia';
import { articleShown } from '../../core/road';

// 첫 인사에 공개한 순서. 이후 합류·탈퇴로 프로필 사진이 바뀌지 않는다.
export const firstProfiles = [
  ['T01', '표승재'], ['T02', '진태건'], ['T03', '남도하'], ['T20', '안준희'],
] as const;

export interface AlbumPhoto {
  key: string;
  post: string;
  day: number;
  author: string;
  label: string;
  caption: string;
  portrait?: string;
  image?: string;
  ids: string[];
}

export function albumPosts(s: GameState, rules: Rules): AlbumPhoto[] {
  const shown=new Set<string>();
  return groupProfile(s, rules, '미디어').list.flatMap<AlbumPhoto>(p => {
    // 전용 컷은 별도 소장 권한과 미리보기를 사용한다.
    if (p.cutId || p.photo === '단체 연습 영상') return [];
    const info = { post:p.id, author:p.author, day:Math.floor(p.at/1440)+1, caption:p.text };
    const id=p.personalId;
    if(p.kind==='member' && id && personalPhotos[id]){
      return personalPhotos[id]!.flatMap((label,i)=>{
        const image=personalPath(id,i);
        if(shown.has(image))return [];
        shown.add(image);
        return [{...info,key:image,image,label,ids:[]}];
      });
    }
    if(!p.photo)return [];
    // 첫 기사 사진(DEC-276): 앨범에도 고른 그 사진
    if (p.material?.startsWith('article:')) return [{ ...info, key: p.id, label: p.photo, image: articleShown(p.material.slice(8)), ids: photoIds(p, s.members) }];
    if (p.kind === 'official' && p.photo === '프로필 4장') {
      return firstProfiles.map(([id,name]) => ({
        ...info, key:p.id+'-'+id, label:name+' 프로필', portrait:id, ids:[id],
      }));
    }
    const ids = photoIds(p, s.members);
    return ids.length ? [{...info, key:p.id, label:p.photo, ids}] : [];
  });
}

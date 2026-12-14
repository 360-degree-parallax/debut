import { RosterPixel } from '../RosterPixel';
import { portraitUrl } from '../Face';
import type { PostView } from '../../core/feed';

type Member = {id: string; name: string};

// 단체 게시물도 게시 당시 사진 대상만 쓴다. 댓글에서 지목한 멤버는 사진 대상이 아니다.
export function photoIds(p: Pick<PostView, 'subjects' | 'photo'>, members: Member[]) {
  const names = p.subjects?.photo;
  if (names?.length) return names.flatMap(name => members.find(m => m.name === name)?.id ?? []);
  return members.filter(m => p.photo?.includes(m.name)).map(m => m.id);
}

export function Snapshot({ids, label}: {ids: string[]; label: string}) {
  const bg = ids.length > 1 || label.includes('연습') ? 'practice-room' : 'backstage';
  return <span class="pu-snapshot" role="img" aria-label={label}
    style={{backgroundImage:'url('+portraitUrl('scene/portrait/'+bg+'.webp')+')'}}>
    {ids.map(id => <RosterPixel key={id} id={id} kind="portrait" fallback={null}/>)}
  </span>;
}

export function Verified() {
  return <span class="pu-verified" role="img" aria-label="공식 인증">✓</span>;
}

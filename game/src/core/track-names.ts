import type { GameState } from './model';
import demos from '../../data/songs.json';
import names from '../../data/track-names.json';

// 기존 앨범과 직접 지은 앨범의 이름은 변경하지 않는다. 곡은 비주얼과 고정 트랙 ID로 찾는다.
export function trackTitle(album: {visual:string} | undefined, id:string): string | undefined {
  if (!album || !Object.hasOwn(names,album.visual)) return;
  const tracks=names[album.visual as keyof typeof names];
  return Object.hasOwn(tracks,id) ? tracks[id as keyof typeof tracks] : undefined;
}
// 데뷔한 날의 타이틀은 플레이어가 선택한 데모를 우선한다.
export function debutTitle(s: GameState,day: number) {
  const record=s.song?.record;
  const id=record ? (record.day===day ? record.song : undefined)
    : !s.activity?.records.length && s.activity?.comeback===day ? s.song?.picked : undefined;
  return demos.songs.find(song=>song.id===id)?.title;
}
export function trackLabel(album: {visual:string} | undefined,id:string,index:number,debut?:string) {
  const kind=index===0?'타이틀곡':'수록곡 '+index;
  const title=(id==='t1' && debut) || trackTitle(album,id);
  return title ? kind+' · '+title : kind;
}

import { extraPhoto, extraPhotos } from './link-extra';
import { posterId, STAGES } from '../core/team-record';
// LINK 사진첩 그림 정의(정적) + 얻은 것 찾기(회차 상태는 core/gallery.ts). DOM 없음.
// 얻는 때 = 받은 사진 말풍선이 실제로 도착했을 때 · 깜짝 생일 파티 답을 받았을 때. 기존 영구 기록(chat.threads · incidents)에서 도출하므로 따로 저장하지 않고,
// 최초 시점과 하트만 GameState.gallery에 둠. 아직 못 만난 인물의 그림은 얻은 것이 아니라 목록에 없음.
import { absNow, arrived, roomName } from '../core/chat';
import { RECORD_PHOTO } from '../core/first-takes';
import { acquire, GROUP_SHOT, restorePractice } from '../core/gallery';
import { BOND, bondShots, CHAIN_MEMBERS } from '../core/bond-scenes';
import { bondPath, PRACTICE_GROUP_VN_ART } from './StoryArt';
import type { GameState } from '../core/model';
import { castArt } from './link-cast';
import { photos } from './link-frames';
import { general, hobbies } from './StoryArt';
import { takeArt } from './new-art';
import BDAY from '../../data/birthday.json';
import { BIRTHDAY_CAST, photoIdOf } from '../core/birthday';
import { vnBust } from './vn-art';

export interface GalleryDef {
  id: string; image: string; who: string; title: string; source: string; group: boolean;
  /** 투명 상반신 뒤에 까는 배경 */
  bg?: string;
}
const M = ['T01', 'T02', 'T03', 'T20'] as const;
const live = (key: string) => 'art/link-live/' + key + '.webp';
const story = (key: string) => 'art/story/' + key + '.webp';
const SRC = { photo: '받은 사진', hobby: '취미 사진', party: '깜짝 생일 파티', cast: 'LINK 원화', bond: '관계 장면' } as const;

/** 관계 장면 원화 25장(core/bond-scenes.ts): 장면을 다 본 날 얻음. */
const bondDef = (cut: string, who: string, title: string): GalleryDef => ({ id: 'bond:' + cut, image: bondPath(cut), who, title, source: SRC.bond, group: false });
const BOND_DEFS: GalleryDef[] = [
  ...BOND.scenes.flatMap((x) => (x.cut ? [bondDef(x.cut, x.member, x.title)] : [])),
  ...[...new Set(Object.values(BOND.drink.branches).map((b) => b.cut))].map((cut) => bondDef(cut, BOND.drink.member, BOND.drink.title)),
  ...CHAIN_MEMBERS.flatMap((m) => [bondDef(BOND.chains[m]!.distance.cut, m, BOND.chains[m]!.topic + ' · 거리감'), bondDef(BOND.chains[m]!.repair.cut, m, BOND.chains[m]!.topic + ' · 회복')]),
];

/** 받은 사진 말풍선 템플릿 → 그림(link-frames.attachment와 같은 짝) */
const TPL_LIVE: Record<string, 'cat' | 'bus' | 'tea'> = { lf_cat: 'cat', lf_window: 'bus', mem_rest: 'tea' };

export const GALLERY: GalleryDef[] = [
  {id:GROUP_SHOT,image:PRACTICE_GROUP_VN_ART,who:'단체',title:'첫 합동 연습',source:'스토리',group:true},
  {id:'firstweek:photo',image:'art/story/monthly-great.webp',who:'단체',title:'첫 주의 사진',source:'스토리',group:true}, // DEC-214
  {id:RECORD_PHOTO,image:takeArt('T01'),who:'T01',title:'첫 녹음',source:'스토리',group:false},
  ...(Object.entries(TPL_LIVE).flatMap(([tpl, key]) => M.map((m) => ({ id: `live:${key}:${m}`, image: live(key), who: m, title: photos[key][0], source: SRC.photo, group: false, tpl })))),
  ...M.map((m) => ({ id: `live:${m}`, image: live(m), who: m, title: photos[m][0], source: SRC.photo, group: false })),
  ...[...general.entries()].flatMap(([tpl, title]) => M.map((m) => ({ id: `story:${tpl}:${m}`, image: story(tpl), who: m, title, source: SRC.photo, group: false }))),
  ...M.flatMap((m) => (hobbies.get(m) ?? []).map((h, i) => ({ id: `hobby:${m}:${i}`, image: story(`${m}-${i}`), who: m, title: h, source: SRC.hobby, group: false }))),
  ...M.map((m) => ({ id: `party:${m}`, image: story(`bday-${m}`), who: m, title: '깜짝 생일 파티', source: SRC.party, group: true })),
  ...castArt.map(([key, who, label]) => ({ id: `cast:${key}`, image: 'art/link-cast/' + key + '.webp', who, title: label, source: SRC.cast, group: false })),
  ...extraPhotos.map(d => ({...d, source:SRC.photo, group:false})),
  ...BOND_DEFS,
  // DEC-225 팀 기록 「완성한 포스터」(꾸미기 전용, 그림은 data/poster.json)
  ...STAGES.flatMap(x=>Object.entries(x.art).map(([who,image])=>({id:posterId(who,x.id),image,who,title:'완성한 포스터',source:'팀 기록',group:false}))),
];
/** 생일 하루 묶음(DEC-232): 00:00 · 14:00 · 저녁. 해마다 따로 남음(10년 치). */
const BDAY_DEFS: GalleryDef[] = BIRTHDAY_CAST.flatMap((who) => Array.from({ length: 10 }, (_, year) => {
  const def = (at: 'eve' | 'noon' | 'evening', time: string, image: string, bg?: string): GalleryDef => ({
    id: photoIdOf(who, year, at), image, who, source: '생일', group: false, ...(bg ? { bg } : {}),
    title: (year ? BDAY.ui.galleryLater.replace('{n}', String(year + 1)) : BDAY.ui.gallery).replace('{시각}', time),
  });
  const bust = vnBust(who)?.src ?? story('bday-' + who);
  return [def('eve', '00:00', bust, story('dorm-night')), def('noon', '14:00', bust, 'scene/portrait/practice-room.webp'), def('evening', '20:00', story('bday-' + who))];
}).flat());
GALLERY.push(...BDAY_DEFS);
const BY_ID = new Map(GALLERY.map((d) => [d.id, d]));
export const galleryDef = (id: string): GalleryDef | undefined => BY_ID.get(id);

/** 받은 사진 한 줄이 어느 그림인지(없으면 null). tpl · 보낸 사람 · 취미. */
export function photoId(tpl: string | undefined, from: string, hobby?: string): string | null {
  if (!tpl || !(M as readonly string[]).includes(from)) return null;
  if (TPL_LIVE[tpl]) return `live:${TPL_LIVE[tpl]}:${from}`;
  if (tpl === 'sl_great_photo') return `live:${from}`;
  if (general.has(tpl)) return `story:${tpl}:${from}`;
  if (tpl === 'lf_hobby_photo' && hobby) { const i = hobbies.get(from)?.indexOf(hobby) ?? -1; return i >= 0 ? `hobby:${from}:${i}` : null; }
  return null;
}

/** 아직 만난 인물인가(원화 모음용): 그 이름의 방이 도착한 대화에 있음 */
const castMet = (st: GameState, who: string): boolean => (st.chat?.threads ?? []).some((t) => arrived(st, t) && !(t.room === 'junk') && roomName(st, t.room) === who);

/** 지금까지 받은 것을 사진첩에 얻음으로 기록(최초 시점 유지). 새로 얻은 수를 돌려줌. 화면이 사진첩을 열 때 부름. */
export function syncGallery(st: GameState): number {
  let n = Number(restorePractice(st));
  const now = absNow(st);
  for (const t of st.chat?.threads ?? []) {
    if (!arrived(st, t) || t.room === 'junk') continue;
    t.lines.forEach((l) => {
      if (l.kind !== 'photo' || l.from === 'manager' || l.at > now) return;
      const id = extraPhoto(t.tpl,l.from,l.meta)?.id ?? photoId(t.tpl, l.from, t.vars?.['취미']);
      if (id && acquire(st, id, l.at)) n++;
    });
  }
  for (const m of st.inbox) {
    if (m.channel !== 'group' || !m.id.endsWith('#reply') || !(M as readonly string[]).includes(m.from)) continue;
    const inc = st.incidents.find((i) => i.uid + '#reply' === m.id);
    if (inc?.id === 'birthday' && inc.status === 'done' && inc.chosen === 'party' && inc.members[0] === m.from && acquire(st, `party:${m.from}`, m.day * 1440 + m.minute)) n++;
  }
  for (const x of bondShots(st)) if (acquire(st, 'bond:' + x.cut, x.day * 1440)) n++; // 관계 장면을 본 기록(옛 사진첩 복원)
  if (st.day >= 7) for (const [key, who] of castArt) if (castMet(st, who) && acquire(st, `cast:${key}`, now)) n++; // 원화 모음은 현행대로 DAY 8부터, 만난 인물만
  return n;
}

export interface GalleryItem extends GalleryDef { at: number; heart: boolean; name: string }
export type GalleryFilter = { kind: 'all' } | { kind: 'who'; who: string } | { kind: 'group' } | { kind: 'heart' };

/** 얻은 것만(미획득은 없음), 얻은 순. 필터 적용. */
export function galleryItems(st: GameState, f: GalleryFilter = { kind: 'all' }): GalleryItem[] {
  const out: GalleryItem[] = [];
  for (const d of GALLERY) {
    const e = st.gallery?.[d.id];
    if (!e) continue;
    const name = st.members.some((m) => m.id === d.who) ? roomName(st, d.who) : d.who;
    out.push({ ...d, at: e.at, heart: e.heart, name });
  }
  out.sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));
  return out.filter((x) => f.kind === 'all' || (f.kind === 'who' ? x.who === f.who : f.kind === 'group' ? x.group : x.heart));
}

export function homePhoto(s:GameState){
  const chosen=Object.keys(s.gallery??{}).find(id=>s.gallery?.[id]?.home&&BY_ID.has(id));
  return BY_ID.get(chosen??GROUP_SHOT)!;
}
export function setHomePhoto(s:GameState,id:string){
  const entry=s.gallery?.[id];
  if(!entry||!BY_ID.has(id))return false;
  for(const it of Object.values(s.gallery!))delete it.home;
  entry.home=true;
  return true;
}

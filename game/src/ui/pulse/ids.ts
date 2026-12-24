// PULSE에 사람이 보이는 자리마다 붙는 @아이디(DEC-268). 표는 data/pulse-ids.json 한 곳, 팬은 게임 데이터의 handle 그대로.
import IDS from '../../../data/pulse-ids.json';
import { fanRecord } from '../../core/pulseStories';

export const memberHandle = (id: string): string | undefined => (IDS.members as Record<string, string>)[id];
export const newsHandle: string = IDS.news;
export const officialHandle = (team: string | null | undefined) => (team || '우리팀').replace(/\s+/g, '') + IDS.officialSuffix;
/** 익명 글: 같은 글은 늘 같은 네 자리. */
export function anonHandle(key: string) {
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) % 10000;
  return `${IDS.anon}_${String(h).padStart(4, '0')}`;
}

export interface Poster { kind: 'official' | 'member' | 'fan'; authorId: string | null; handle?: string | null; byline?: { handle?: string } | null }

/** 글쓴이의 아이디. 팬 아이디를 모르면 undefined(지어내지 않음). */
export function postHandle(team: string | null | undefined, p: Poster): string | undefined {
  if (p.kind === 'official') return officialHandle(team);
  if (p.kind === 'member' && p.authorId) return memberHandle(p.authorId) ?? p.handle ?? p.byline?.handle;
  return p.handle ?? p.byline?.handle ?? (p.authorId ? fanRecord(p.authorId)?.handle : undefined);
}

// PULSE 계정 · 글 상세가 함께 쓰는 조각(DEC-380): 둥근 프로필, 팔로우, 글 한 줄, 글 사진.
import type { ComponentChildren } from 'preact';
import UI from '../../../data/pulse-ui.json';
import { endingPhoto, type PostView } from '../../core/feed';
import { followers, fanProfile, fansView } from '../../core/feed';
import { accountReach, memberFollowers, OFFICIAL } from '../../core/pulse-follow';
import { fanRecord } from '../../core/pulseStories';
import { cutById } from '../../core/pulsePhotos';
import type { Article } from '../../core/scoop';
import type { GameState } from '../../core/model';
import { act, R } from '../../game';
import { portraitUrl } from '../Face';
import { PxFace } from '../pixel';
import { scoopArt } from '../StoryArt';
import { ReactIcon } from '../Feed';
import { Num } from '../num';
import { anonArt, fanArt, OfficialPhoto } from './Stories';
import { photoIds, Verified } from './PostMedia';
import { personalPath, personalPhotos } from './PersonalPulse';
import { memberHandle, officialHandle, postHandle } from './ids';
import { shortName } from './short-name';

export const A = UI.account;
export type Run = (f: (s: GameState) => unknown) => void;

/** 멤버 얼굴 사진(LINK와 같은 새 그림). 없는 멤버는 undefined. */
const FIRST = ['T01', 'T02', 'T03', 'T20']; // art/link-team · link-live에 그림이 있는 멤버
export const teamArt = (id: string) => FIRST.includes(id) ? 'art/link-team/' + id + '.webp' : undefined;
export const liveArt = (id: string) => FIRST.includes(id) ? 'art/link-live/' + id + '.webp' : undefined;
/** 공식 계정 그림: 처음 네 명이 그대로면 넷 사진, 아니면 첫 멤버. */
export const firstFour = (s: GameState) => s.members.length === 4 && FIRST.every((id) => s.members.some((m) => m.id === id));

export interface Account { id: string; kind: 'official' | 'member' | 'fan'; name: string; handle?: string; bio?: string }
export function accountOf(s: GameState, id: string): Account | null {
  if (id === OFFICIAL) return { id, kind: 'official', name: s.group.name || '우리 팀', handle: officialHandle(s.group.name) };
  const m = s.members.find((x) => x.id === id);
  if (m) return { id, kind: 'member', name: shortName(m.name), handle: memberHandle(id) };
  const f = fanProfile(s, R, id);
  if (f) return { id, kind: 'fan', name: f.nick, handle: f.handle, bio: f.bio && f.bio !== '—' ? f.bio : undefined };
  return null;
}

/** 글쓴이의 계정 id. 계정이 없는 글(이름만 있는 팬)은 undefined. */
export function accountId(s: GameState, p: Pick<PostView, 'kind' | 'authorId' | 'byline'>): string | undefined {
  if (p.kind === 'official') return OFFICIAL;
  if (p.kind === 'member') return p.authorId && s.members.some((m) => m.id === p.authorId) ? p.authorId : undefined;
  return p.authorId && (!p.byline || fanRecord(p.authorId)) ? p.authorId : undefined;
}

export type Face = { kind: 'official' } | { kind: 'member'; id: string } | { kind: 'fan'; id: string | null; name: string } | { kind: 'anon'; id: string } | { kind: 'news' };
export const faceOfAccount = (a: Account): Face => a.kind === 'official' ? { kind: 'official' } : a.kind === 'member' ? { kind: 'member', id: a.id } : { kind: 'fan', id: a.id, name: a.name };
export const faceOfPost = (p: Pick<PostView, 'kind' | 'authorId' | 'author'>): Face =>
  p.kind === 'member' && p.authorId ? { kind: 'member', id: p.authorId } : p.kind === 'official' ? { kind: 'official' } : { kind: 'fan', id: p.authorId, name: p.author };

const hue = (k: string) => { let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };

/** 둥근 프로필. 크기는 CSS(--av)로. */
export function Avatar({ s, who, class: cls = '' }: { s: GameState; who: Face; class?: string }) {
  const c = 'pa-av ' + cls;
  if (who.kind === 'news') return <span class={c + ' news'} aria-hidden="true">S</span>;
  if (who.kind === 'member') {
    const art = teamArt(who.id);
    return art ? <img class={c} src={portraitUrl(art)} alt="" /> : <span class={c} aria-hidden="true"><PxFace id={who.id} /></span>;
  }
  if (who.kind === 'official') {
    const art = firstFour(s) ? 'art/link-team/group.webp' : s.members[0] && teamArt(s.members[0].id);
    return art ? <img class={c} src={portraitUrl(art)} alt="" /> : <span class={c + ' letter'} aria-hidden="true">{Array.from(s.group.name || '우')[0]}</span>;
  }
  if (who.kind === 'anon') return <img class={c} src={anonArt(who.id)} alt="" />;
  const icon = who.id ? fanArt(who.id, 'icon') : undefined;
  return icon ? <img class={c} src={icon} alt="" /> : <span class={c + ' letter'} style={{ '--h': String(hue(who.id ?? who.name)) }} aria-hidden="true">{Array.from(who.name.trim() || '?')[0]}</span>;
}

/** 팔로우 단추. 팬 계정만(매니저 계정은 공식 · 멤버를 늘 팔로우). 동작은 예전 「관심 등록」 그대로. */
export function FollowButton({ s, run, fan }: { s: GameState; run: Run; fan: string }) {
  const on = !!fansView(s, R).find((f) => f.id === fan)?.fav;
  return <button type="button" class={'pa-follow' + (on ? ' on' : '')} aria-pressed={on} data-follow={fan} onClick={() => run((x) => act.feed.interest(x, fan, !on))}>{on ? A.following : A.follow}</button>;
}

/** 계정 한 줄(팔로워 · 팔로잉 · 오른쪽 칸). 줄을 누르면 그 계정으로. */
export function AccountRow({ s, run, id, open, sub, side }: { s: GameState; run: Run; id: string; open: (id: string) => void; sub?: ComponentChildren; side?: ComponentChildren }) {
  const a = accountOf(s, id);
  if (!a) return null;
  return <div class="pa-acct" data-row={id}>
    <button type="button" class="pa-acct-go" onClick={() => open(id)}>
      <Avatar s={s} who={faceOfAccount(a)} />
      <span class="pa-acct-tx"><span class="pa-l1"><b>{a.name}</b>{a.kind === 'official' && <Verified />}{a.handle && <small>@{a.handle}</small>}</span>{sub ?? (a.bio && <span class="pa-bio">{a.bio}</span>)}</span>
    </button>
    {side ?? (a.kind === 'fan' && <FollowButton s={s} run={run} fan={id} />)}
  </div>;
}

export function Tabs<K extends string>({ tabs, on, pick, label, children }: { tabs: [K, ComponentChildren][]; on: K; pick: (k: K) => void; label: string; children?: ComponentChildren }) {
  return <div class="pa-tabs">
    <div role="group" aria-label={label}>{tabs.map(([k, v]) => <button type="button" key={k} data-tab={k} aria-pressed={on === k} onClick={() => pick(k)}>{v}</button>)}</div>
    {children}
  </div>;
}

/** 글에 붙은 사진 한 장의 주소(없으면 undefined). */
export function postImage(p: PostView) {
  return p.reviewPhoto === 'selfie' ? personalPath('J14', 2) : p.personalId && personalPhotos[p.personalId] ? personalPath(p.personalId, 0) : cutById(p.cutId)?.preview;
}
/** 글의 정사각 사진. 실제로 사진이 있는 글만(없으면 undefined, 대신 채우는 그림 없음). */
export function thumbOf(s: GameState, p: PostView) {
  const path = postImage(p);
  if (path) return <img src={portraitUrl(path)} alt="" />;
  if (p.kind === 'official' && p.photo === '단체 연습 영상') return <img src={portraitUrl('art/stand/sq-practice.webp')} alt="" />;
  if (p.kind === 'official' && p.photo === '프로필 4장') return <img src={portraitUrl('art/link-team/group.webp')} alt="" />;
  if (p.photo && p.photo !== endingPhoto && p.material && p.material !== 'intro08') return <OfficialPhoto material={p.material} ids={photoIds(p, s.members)} label={p.photo} />;
  return undefined;
}

/** 기사 그림: 기사 그림 → 함께 나온 멤버 → 기사 속 멤버. 없으면 undefined(배경만). */
export function newsPicture(s: GameState, a: Article): string | undefined {
  const art = scoopArt(a.message.id);
  if (art) return art;
  if (a.lineup?.length === 4 && firstFour(s)) return 'art/stand/four-stage.webp';
  return a.member ? teamArt(a.member) : undefined;
}

/** 글 한 줄: 프로필 · 이름 @아이디 · 글 · 답글 · 좋아요, 사진 있는 글은 오른쪽 정사각. */
export function PostLine({ s, p, open, profile, clamp = true }: { s: GameState; p: PostView; open: (id: string) => void; profile: (id: string) => void; clamp?: boolean }) {
  const acct = accountId(s, p), handle = postHandle(s.group.name, p), thumb = thumbOf(s, p);
  const name = p.kind === 'member' ? shortName(p.author) : p.author;
  return <article class={'pa-post k-' + p.kind} data-post={p.id}>
    <button type="button" class="pa-avbtn" data-acct={acct} disabled={!acct} aria-label={p.author + ' 프로필 보기'} onClick={() => acct && profile(acct)}><Avatar s={s} who={faceOfPost(p)} /></button>
    <button type="button" class={'pa-postbody' + (clamp ? ' clamp' : '')} onClick={() => open(p.id)}>
      <span class="pa-l1"><b data-m={p.kind === 'member' ? p.authorId : undefined}>{name}</b>{p.kind === 'official' && <Verified />}<small>{handle ? '@' + handle + ' · ' : ''}{p.when}</small></span>
      <span class="pa-text">{p.text || p.attachment || p.photo}</span>
      <span class="pa-counts"><span><ReactIcon kind="comment" /><Num value={p.comments} /></span><span class="h"><ReactIcon kind="like" /><Num value={p.likes} /></span>{p.quote && <span class="q">{p.quote.author} {A.quotes}</span>}</span>
    </button>
    {thumb && <button type="button" class="pa-thumb" tabIndex={-1} aria-hidden="true" onClick={() => open(p.id)}>{thumb}</button>}
  </article>;
}

export const followerCount = (s: GameState, id: string) => id === OFFICIAL ? followers(s, R) : memberFollowers(s, R, id);
export const postCount = (s: GameState, id: string) => accountReach(s, R, id).posts;

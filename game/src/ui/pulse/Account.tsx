// PULSE 계정(공식 · 멤버 · 팬, DEC-380): 위 배경, 둥근 프로필, 팔로워 · 팔로잉 · 글 수, 탭, 오른쪽 칸.
import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import UI from '../../../data/pulse-ui.json';
import { fanProfile, feedView, pulseView, type PostView } from '../../core/feed';
import { followersOf, followingOf } from '../../core/pulse-follow';
import { lineAuthor } from '../../core/pulseStories';
import { cutById } from '../../core/pulsePhotos';
import type { GameState } from '../../core/model';
import { R } from '../../game';
import { render } from '../../text/josa';
import { Num } from '../num';
import { portraitUrl } from '../Face';
import { isScene, scenePos } from '../scene-focus';
import { fanArt } from './Stories';
import { groupProfile } from './group-profile';
import { Verified } from './PostMedia';
import { personalPath, personalPhotos } from './PersonalPulse';
import { WeekAudience } from './WeekAudience';
import { A, AccountRow, accountOf, Avatar, faceOfAccount, firstFour, FollowButton, followerCount, liveArt, PostLine, postCount, Tabs, thumbOf, type Run } from './parts';
import { shortName } from './short-name';

/** 배경 속 얼굴이 보이는 세로 자리(눈 · 코 · 입). */
const COVER_Y: Record<string, string> = { T01: '27%', T02: '27%', T03: '22%', T20: '32%' };

export function BackButton({ back }: { back: () => void }) {
  return <button type="button" class="pa-back" aria-label={A.back} onClick={back}>‹ PULSE</button>;
}

interface Props { s: GameState; run: Run; id: string; back: () => void; openPost: (id: string) => void; openAccount: (id: string) => void; openFollow: (id: string, tab: number) => void; album: () => void }

const replyBy = (s: GameState, p: PostView, id: string) => {
  const m = s.members.find((x) => x.id === id);
  return p.lines.some((l) => {
    if (!m) return lineAuthor(s, l)?.id === id;
    const who = l.slice(0, l.indexOf('　'));
    return who === m.name || who === shortName(m.name);
  });
};

export function AccountScreen({ s, run, id, back, openPost, openAccount, openFollow, album }: Props) {
  const a = accountOf(s, id);
  const [tab, setTab] = useState<string>('posts');
  if (!a) return <div class="pa pa-account"><BackButton back={back} /><p class="pa-empty">{A.noPosts}</p></div>;
  const fan = a.kind === 'fan' ? fanProfile(s, R, id) : null;
  const all = () => pulseView(s, R, 200).filter((p) => !p.scheduled).sort((x, y) => y.at - x.at);
  const posts = a.kind === 'fan' ? all().filter((p) => p.kind === 'fan' && p.authorId === id)
    : feedView(s, R, 'group', 200).filter((p) => a.kind === 'official' ? p.kind === 'official' : p.kind === 'member' && p.authorId === id);
  const list = tab === 'replies' ? all().filter((p) => replyBy(s, p, id)) : tab === 'quotes' ? posts.filter((p) => p.quote) : posts;
  const followers = a.kind === 'fan' ? null : followersOf(s, R, id);
  const following = followingOf(s, id);
  const tabs: [string, string][] = a.kind === 'official' ? [['posts', A.posts], ['photos', A.photos], ['members', A.members]]
    : a.kind === 'member' ? [['posts', A.posts], ['photos', A.photos], ['replies', A.replies]]
      : [['posts', A.posts], ['photos', A.photos], ['quotes', A.quotes], ['replies', A.replies]];
  const cover = a.kind === 'member' ? liveArt(id) : a.kind === 'official' && firstFour(s) ? 'art/stand/four-stage.webp' : undefined;
  const fanCover = a.kind === 'fan' ? fanArt(id, 'cover') : undefined;
  const changes = fan ? (s.feed?.notes ?? []).filter((n) => n.fan === id).slice(-2).reverse() : [];
  const H = UI.fanPage;
  const when = (day: number) => day >= s.day ? H.today : H.ago.replace('{n}', String(s.day - day));
  // 팬 계정의 지난 글(#404): 피드 · 알림에는 세지 않고 이 계정의 글 탭에만 보임
  const archive = fan && tab === 'posts' ? fan.archive : [];
  const rows = [
    ...list.map((p) => ({ at: p.at, node: <li key={p.id} class="pa-item"><PostLine s={s} p={p} open={openPost} profile={(x) => { if (x !== id) openAccount(x); }} /></li> })),
    ...archive.map((row) => ({ at: row.at, node: <li key={'archive' + row.at} class="pa-item" data-archive><article class="pa-post k-fan">
      <span class="pa-avbtn"><Avatar s={s} who={faceOfAccount(a)} /></span>
      <div class="pa-postbody"><span class="pa-l1"><b>{row.nick}</b><small>{when(Math.floor(row.at / 1440))}</small></span><span class="pa-text">{row.text}</span></div>
    </article></li> })),
  ].sort((x, y) => y.at - x.at);
  const empty = tab === 'replies' ? A.noReplies : tab === 'quotes' ? A.noQuotes : a.kind === 'member' ? a.name + ' 님이 아직 글을 올리지 않았어요.' : A.noPosts;
  return <div class={'pa pa-account k-' + a.kind} data-account={id}>
    <BackButton back={back} />
    <div class="pa-scroll" data-noswipe>
      <div class="pa-head">
        {cover && <img class="pa-cover" src={portraitUrl(cover)} alt="" style={a.kind === 'member' ? { objectPosition: '50% ' + (COVER_Y[id] ?? '25%') } : undefined} />}
        {fanCover && <img class="pa-cover blur" src={fanCover} alt="" />}
        <div class="pa-profile">
          <Avatar s={s} who={faceOfAccount(a)} class="big" />
          <div class="pa-who">
            <h2>{a.name}{a.kind === 'official' && <Verified />}</h2>
            <p class="pa-handle">{a.handle && '@' + a.handle}{a.bio && <span class="pa-bio"> · {a.bio}</span>}</p>
          </div>
          {a.kind === 'fan' && <FollowButton s={s} run={run} fan={id} />}
          {a.kind !== 'fan' && <button type="button" class="pa-link pa-album" data-pulse-album onClick={album}>{A.album} ›</button>}
        </div>
        <p class="pa-stats">
          {a.kind !== 'fan' && <button type="button" data-follow-open="0" onClick={() => openFollow(id, 0)}><b><Num value={followerCount(s, id)} /></b> {A.followers}</button>}
          <button type="button" data-follow-open="1" onClick={() => openFollow(id, 1)}><b>{following.length}</b> {A.following}</button>
          {a.kind !== 'fan' && <span><b><Num value={postCount(s, id)} /></b> {A.posts}</span>}
          {fan && <button type="button" class="pa-change" data-fan-change aria-pressed={tab === 'change'} onClick={() => setTab(tab === 'change' ? 'posts' : 'change')}>{fan.type} · {fan.status} ›</button>}
          {fan && <span class="pa-sub">{A.official}</span>}
        </p>
      </div>
      <div class="pa-cols">
        <div class="pa-main">
          <Tabs tabs={tabs} on={tab} pick={setTab} label={a.name} />
          {tab === 'change' && fan ? <ol class="pa-history">
            <li><small>{H.now}</small>{fan.status}</li>
            {fan.archive.length > 1 && <li><small>{when(Math.floor(fan.archive[0]!.at / 1440))} · 프로필 변경</small>{fan.nick}{fan.bio && ' · ' + fan.bio}</li>}
            {changes.map((n, i) => <li key={i}><small>{when(n.day)}</small>{n.text}</li>)}
            {fan.first && <li><small>첫 피드 글 · {when(fan.first.day)}</small>{fan.first.text}</li>}
          </ol> : tab === 'photos' ? <Photos s={s} id={id} kind={a.kind} posts={posts} openPost={openPost} />
            : tab === 'members' ? <div>{following.map((m) => <AccountRow key={m} s={s} run={run} id={m} open={openAccount} side={<span class="pa-num"><Num value={followerCount(s, m)} /></span>} />)}</div>
              : <>
                {a.kind === 'official' && tab === 'posts' && s.day >= 7 && <WeekAudience s={s} open={openPost} />}
                {!rows.length && <p class="pa-empty">{empty}</p>}
                <ul>{rows.map((r) => r.node)}</ul>
              </>}
        </div>
        <aside class="pa-aside">
          <h3>{render(a.kind === 'fan' ? A.followsOf : A.fansOf, { name: a.name })}</h3>
          {followers ? <>
            {followers.named.map((f) => <AccountRow key={f} s={s} run={run} id={f} open={openAccount} />)}
            {!followers.named.length && <p class="pa-empty">{A.noFans}</p>}
            {followers.more > 0 && <p class="pa-more">{render(A.more, { n: followers.more.toLocaleString() })}</p>}
          </> : following.map((m) => <AccountRow key={m} s={s} run={run} id={m} open={openAccount}
            sub={<span class="pa-bio">{A.followers} {followerCount(s, m).toLocaleString()}</span>} side={<span class="pa-on">{A.following}</span>} />)}
        </aside>
      </div>
    </div>
  </div>;
}

function Photos({ s, id, kind, posts, openPost }: { s: GameState; id: string; kind: string; posts: PostView[]; openPost: (id: string) => void }) {
  // 멤버는 지난 개인 사진(목록에서 밀려난 것)까지, 공식은 공식 글 사진.
  const media = kind === 'member' ? groupProfile(s, R, '미디어').list.filter((p) => p.authorId === id && p.kind === 'member') : posts;
  const bonus = kind === 'fan' ? [] : (s.feed?.bonusPhotos ?? []).filter((path) => kind === 'official' || path.includes('/' + id));
  const tiles = [
    ...bonus.map((path) => <img key={path} src={portraitUrl(path)} alt={UI.profile.bonus} loading="lazy" style={isScene(path) ? { objectPosition: scenePos(path, 1) } : undefined} />),
    ...media.flatMap((p) => {
      const cut = cutById(p.cutId), pid = p.personalId;
      const img = !cut && pid && personalPhotos[pid] ? <img src={portraitUrl(personalPath(pid, 0))} alt={personalPhotos[pid]![0]} loading="lazy" /> : thumbOf(s, p);
      return img ? [<button type="button" key={p.id} data-photo={p.id} onClick={() => openPost(p.id)} aria-label={p.author + ' · ' + (cut?.title ?? p.photo ?? '')}>{img}</button>] : [];
    }),
  ];
  if (!tiles.length) return <p class="pa-empty">{A.noPhotos}</p>;
  return <div class="pa-grid">{tiles}</div>;
}

export function FollowPanel({ s, run, id, tab, pick, close, openAccount }: { s: GameState; run: Run; id: string; tab: number; pick: (t: number) => void; close: () => void; openAccount: (id: string) => void }) {
  const a = accountOf(s, id);
  if (!a) return null;
  const followers = a.kind === 'fan' ? null : followersOf(s, R, id);
  const following = followingOf(s, id);
  const cur = followers ? tab : 1;
  const tabs: [string, ComponentChildren][] = [
    ...(followers ? [['0', <>{A.followers} <Num value={followers.count} /></>] as [string, ComponentChildren]] : []),
    ['1', <>{A.following} {following.length}</>],
  ];
  return <div class="pa pa-follow-layer" data-follow-panel={id}>
    <button type="button" class="pa-dim" aria-label="닫기" onClick={close} />
    <section class="pa-panel" role="dialog" aria-label={a.name + ' ' + (cur === 0 ? A.followers : A.following)}>
      <button type="button" class="pa-back" aria-label={A.back} onClick={close}>‹</button>
      <Tabs tabs={tabs} on={String(cur)} pick={(k) => pick(Number(k))} label={a.name} />
      <div class="pa-scroll" data-noswipe>
        {cur === 0 && followers ? <>
          {followers.named.map((f) => <AccountRow key={f} s={s} run={run} id={f} open={openAccount} />)}
          {!followers.named.length && <p class="pa-empty">{A.noFans}</p>}
          {followers.more > 0 && <p class="pa-more">{render(A.more, { n: followers.more.toLocaleString() })}</p>}
        </> : following.map((f) => <AccountRow key={f} s={s} run={run} id={f} open={openAccount}
          side={<span class="pa-on">{A.following}</span>} />)}
      </div>
    </section>
  </div>;
}

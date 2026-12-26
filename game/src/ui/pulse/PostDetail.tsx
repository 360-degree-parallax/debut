// PULSE 글 상세 · 기사 상세(DEC-380): 왼쪽에 글, 오른쪽에 답글 · 인용 · 이어지는 글. 매니저는 좋아요 · 댓글을 달지 않음.
import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import feedUi from '../../../data/feed-ui.json';
import UI from '../../../data/pulse-ui.json';
import { archivedPersonal, endingPhoto, fanProfile, feedView, pulseView, type PostView } from '../../core/feed';
import { fanRecord, lineAuthor, toggleScrap } from '../../core/pulseStories';
import { cutById, type Cut } from '../../core/pulsePhotos';
import type { StreamItem } from '../../core/pulse-stream';
import type { Article } from '../../core/scoop';
import type { GameState } from '../../core/model';
import { R } from '../../game';
import { render } from '../../text/josa';
import { Num } from '../num';
import { portraitUrl, cssUrl } from '../Face';
import { memberImg } from '../member-art';
import { bustArt } from '../new-art';
import { ReactIcon } from '../Feed';
import { LinkShare } from '../LinkShare';
import { BuzzClip } from '../PublicMotion';
import { PersonalPulse, personalPath, personalPhotos } from './PersonalPulse';
import { LivePhoto } from './LivePhoto';
import { Snapshot, Verified, photoIds } from './PostMedia';
import { fanArt, OfficialPhoto } from './Stories';
import { publicFanPost } from './fan-profile';
import { firstProfiles } from './album-posts';
import { commentFans } from './Desks';
import { anonHandle, memberHandle, newsHandle, postHandle } from './ids';
import { shortName } from './short-name';
import { A, accountId, Avatar, faceOfPost, firstFour, liveArt, newsPicture, PostLine, Tabs, type Face, type Run } from './parts';
import { BackButton } from './Account';

const P = feedUi.pulse;

export interface DetailNav { openAccount: (id: string) => void; openPost: (id: string) => void; album: (cut: Cut) => void; openItem: (item: StreamItem) => void }

function Selfie() {
  const src = portraitUrl(personalPath('J14', 2));
  return <div class="pu-personal"><div class="pu-frame"><img class="wr-photo" src={src} alt="안준희 셀카" /></div></div>;
}

function PostMedia({ p, s, album }: { p: PostView; s: GameState; album: (cut: Cut) => void }) {
  if (p.personalId && personalPhotos[p.personalId]) return <PersonalPulse key={p.id} id={p.personalId} fallback={p.attachment ?? p.author + ' 사진'} />;
  if (p.reviewPhoto === 'selfie') return <Selfie />;
  const cut = cutById(p.cutId);
  if (cut?.frames?.length && !cut.paid) return <LivePhoto key={cut.id} cut={cut} album={() => album(cut)} />;
  if (cut) return <button type="button" class="pu-cut" onClick={() => album(cut)}>
    <img src={portraitUrl(cut.preview)} alt={p.author + ' 사진'} /><span>{cut.paid ? '소장컷' : '무료'} · 사진첩 열기 ›</span></button>;
  if (p.kind === 'official' && p.photo === endingPhoto) return <div class="bz-body"><BuzzClip clip={{ kind: 'stage', shot: 'film', ids: ['T02'] }} /></div>;
  if (!p.photo) return null;
  const video = p.photo === '단체 연습 영상';
  if (p.kind !== 'official' || (!video && p.photo !== '프로필 4장')) {
    const ids = photoIds(p, s.members);
    if (p.material && p.material !== 'intro08' && ids.length) return <OfficialPhoto material={p.material} ids={ids} label={p.photo} />;
    return ids.length ? <Snapshot ids={ids} label={p.photo} /> : null;
  }
  // 첫 인사 게시물은 당시 네 명을 유지한다. 게시 후 구성원이 달라져도 사진은 같다.
  return <div class={'pu-debut-media ' + (video ? 'pu-rehearsal' : 'pu-profiles')} style={video ? { backgroundImage: cssUrl('scene/portrait/practice-room.webp') } : undefined}>
    {firstProfiles.map(([id]) => <img key={id} {...memberImg(portraitUrl(bustArt(id, 'photo')), 'chest', { aspect: .6 })} alt="" />)}
    <span>{p.photo}</span>
  </div>;
}

const has = (p: PostView) => !!(cutById(p.cutId) || (p.personalId && personalPhotos[p.personalId]) || p.reviewPhoto === 'selfie' || (p.kind === 'official' && p.photo === endingPhoto) || (p.photo && (p.kind === 'official' || p.material || p.members.length)));

/** 왼쪽 그림: 글 사진 → 멤버 큰 얼굴 → 팬 배경(흐리게) → 글에 나온 멤버 사진(흐리게). */
function Media({ s, p, album }: { s: GameState; p: PostView; album: (cut: Cut) => void }) {
  if (has(p)) {
    const media = PostMedia({ p, s, album });
    if (media) return <div class="pa-media pic">{media}</div>;
  }
  if (p.kind === 'member' && p.authorId) {
    const art = liveArt(p.authorId);
    if (art) return <div class="pa-media face"><img src={portraitUrl(art)} alt="" /></div>;
  }
  if (p.kind === 'official' && firstFour(s)) return <div class="pa-media face"><img src={portraitUrl('art/stand/four-stage.webp')} alt="" /></div>;
  const cover = p.kind === 'fan' && p.authorId ? fanArt(p.authorId, 'cover') : undefined;
  return <Backdrop s={s} names={p.members} cover={cover} />;
}

/** 글 사진이 없을 때 까는 흐린 배경: 팬 배경 → 글에 나온 멤버 → 첫 네 명. */
export function Backdrop({ s, names, cover }: { s: GameState; names: string[]; cover?: string }) {
  const subject = s.members.find((m) => names.includes(m.name));
  const art = cover ?? (subject && liveArt(subject.id) && portraitUrl(liveArt(subject.id)!)) ?? (firstFour(s) ? portraitUrl('art/stand/four-night.webp') : undefined);
  return <div class="pa-media blur">{art && <img src={art} alt="" />}</div>;
}

export function PostDetail({ s, run, id, back, nav }: { s: GameState; run: Run; id: string; back: () => void; nav: DetailNav }) {
  const [quoted, setQuoted] = useState(false);
  const p = feedView(s, R, 'all', 200).find((x) => x.id === id) ?? archivedPersonal(s, R, id) ?? publicFanPost(s, R, id);
  if (!p) return <div class="pa pa-detail"><BackButton back={back} /><p class="pa-empty">{P.empty.feed}</p></div>;
  const quotes = pulseView(s, R, 200).filter((x) => !x.scheduled && x.quote?.id === id).sort((a, b) => b.at - a.at);
  const saved = s.feed?.scraps?.includes(id) ?? false;
  const acct = accountId(s, p), handle = postHandle(s.group.name, p);
  const voices = commentFans(s).filter((f) => f.id !== p.authorId);
  const others = p.kind === 'member' ? feedView(s, R, 'group', 200).filter((x) => x.kind === 'member' && x.authorId === p.authorId && x.id !== id).slice(0, 2) : [];
  const replies = p.lines.map((l, i) => {
    // 이름이 붙은 줄은 그 계정, 이름 없는 줄은 결과 화면과 같은 순서의 팬 계정. 모르는 사람은 지어내지 않음.
    const cut = l.indexOf('　'), named = lineAuthor(s, l, s.feed?.posts.find((row) => row.id === p.id)?.replyAt?.[i] ?? p.at);
    const fan = named ?? (cut > 0 ? undefined : voices[i % Math.max(1, voices.length)]);
    const nick = fan?.nick ?? (cut > 0 ? l.slice(0, cut) : UI.anonName);
    const member = !fan && cut > 0 ? s.members.find((m) => m.name === nick || shortName(m.name) === nick) : undefined;
    const at = fan ? fanRecord(fan.id)?.handle ?? fanProfile(s, R, fan.id)?.handle : member ? memberHandle(member.id) : cut > 0 ? undefined : anonHandle(p.id + i);
    const who: Face = member ? { kind: 'member', id: member.id } : fan ? { kind: 'fan', id: fan.id, name: nick } : { kind: 'anon', id: p.id + i };
    const to = member?.id ?? (fan && fanProfile(s, R, fan.id) ? fan.id : undefined);
    const own = member ? member.id === p.authorId && p.kind === 'member' : !!fan && p.kind === 'fan' && fan.id === p.authorId;
    return { key: i, nick, at, who, to, own, text: cut > 0 ? l.slice(cut + 1) : l };
  });
  return <div class={'pa pa-detail k-' + p.kind} data-post={p.id}>
    <div class="pa-stage">
      <Media s={s} p={p} album={nav.album} />
      <div class="pa-caption">
        <button type="button" class="pa-author" disabled={!acct} aria-label={p.author + ' ' + P.post.profile} onClick={() => acct && nav.openAccount(acct)}>
          <Avatar s={s} who={faceOfPost(p)} />
          <span><span class="pa-l1"><b data-m={p.kind === 'member' ? p.authorId : undefined}>{p.kind === 'member' ? shortName(p.author) : p.author}</b>{p.kind === 'official' && <Verified />}</span>
            <small>{handle ? '@' + handle + ' · ' : ''}{p.when}</small></span>
        </button>
        <div class="pa-bodytext" data-noswipe>
          <p class="pa-msg">{p.text}</p>
          {p.attachment && !has(p) && <p class="pa-attach">{p.attachment}</p>}
        </div>
        <p class="pa-counts"><span class="h"><ReactIcon kind="like" /><Num value={p.likes} /></span><span><ReactIcon kind="comment" />{A.replies} <Num value={p.comments} /></span></p>
      </div>
      <BackButton back={back} />
    </div>
    <div class="pa-side-col">
      <Tabs tabs={[['r', <>{A.replies} {p.comments}</>], ['q', <>{A.quotes} {quotes.length}</>]]} on={quoted ? 'q' : 'r'} pick={(k) => setQuoted(k === 'q')} label={A.replies}>
        <span class="pa-acts"><button type="button" class="pa-link pa-keep" aria-pressed={saved} onClick={() => run((x) => toggleScrap(x, id))}>{saved ? '저장 취소' : '글 저장'}</button>
          <LinkShare s={s} run={run} share={{ kind: 'post', id }} title={p.text} /></span>
      </Tabs>
      <div class="pa-scroll" data-noswipe>
        {p.quote && <Quote s={s} q={p.quote} open={() => nav.openPost(p.quote!.id)} profile={nav.openAccount} />}
        {quoted ? <>
          {!quotes.length && <p class="pa-empty">{A.noQuotes}</p>}
          <ul>{quotes.map((x) => <li key={x.id} class="pa-item"><PostLine s={s} p={x} open={nav.openPost} profile={nav.openAccount} /></li>)}</ul>
        </> : <>
          {!replies.length && <p class="pa-empty">{P.detail.noComments}</p>}
          <ul class="pa-replies">{replies.map((r) => <li key={r.key} class={'pa-reply' + (r.own ? ' own' : '')}>
            <button type="button" class="pa-avbtn" data-acct={r.to} disabled={!r.to} aria-label={r.nick + ' 프로필 보기'} onClick={() => r.to && nav.openAccount(r.to)}><Avatar s={s} who={r.who} /></button>
            <span class="pa-replytx"><span class="pa-l1"><b>{r.nick}</b>{r.at && <small>@{r.at}</small>}</span><span class="pa-text">{r.text}</span></span>
          </li>)}</ul>
          {p.similar > 0 && <p class="pa-more">{render(A.moreReplies, { n: String(p.similar) })}</p>}
          {others.length > 0 && <section class="pa-others">
            <h3>{render(A.otherPosts, { name: shortName(p.author) })}</h3>
            <ul>{others.map((x) => <li key={x.id} class="pa-item"><PostLine s={s} p={x} open={nav.openPost} profile={nav.openAccount} /></li>)}</ul>
          </section>}
        </>}
      </div>
    </div>
  </div>;
}

function Quote({ s, q, open, profile }: { s: GameState; q: NonNullable<PostView['quote']>; open: () => void; profile: (id: string) => void }) {
  const cut = cutById(q.cutId);
  const to = q.fan && fanProfile(s, R, q.fan) ? q.fan : undefined;
  return <div class="pa-quote">
    <button type="button" class="pa-quote-go" onClick={open} aria-label={P.post.quote + ' ' + q.author}>
      {q.fan ? <Avatar s={s} who={{ kind: 'fan', id: q.fan, name: q.author }} /> : cut ? <img class="pa-av" src={portraitUrl(cut.preview)} alt="" /> : <Avatar s={s} who={{ kind: 'anon', id: q.id }} />}
      <span><b>{q.author}{q.fan && fanRecord(q.fan)?.handle && <small> @{fanRecord(q.fan)!.handle}</small>}</b><span>{q.text}</span></span>
    </button>
    {to && <button type="button" class="pa-link" onClick={() => profile(to)}>{q.author} {P.post.profile} ›</button>}
  </div>;
}

/** 기사 상세(답할 일이 없는 기사). 급한 기사는 Pulse의 ArticleScreen이 그대로. */
export function ArticleDetail({ s, run, a, saved, save, answered, back, nav, related, trendRelated }: {
  s: GameState; run: Run; a: Article; saved: boolean; save: () => void; answered: ComponentChildren; back: () => void; nav: DetailNav; related: StreamItem[]; trendRelated: boolean;
}) {
  const id = a.message.id;
  const art = newsPicture(s, a) ?? 'scene/portrait/' + a.scene + '.webp';
  const inc = a.incident;
  const h = Math.floor((s.day * 1440 + s.minute - a.message.day * 1440 - a.message.minute) / 60);
  return <div class="pa pa-detail news" data-article={id}>
    <div class="pa-stage">
      <div class="pa-media pic"><img src={portraitUrl(art)} alt="" /></div>
      <div class="pa-caption">
        <div class="pa-author"><Avatar s={s} who={{ kind: 'news' }} /><span><span class="pa-l1"><b>{a.byline ?? 'SCOOP'}</b></span><small>@{newsHandle} · {a.category} · {h < 1 ? '방금' : h < 24 ? `${h}시간 전` : `${Math.floor(h / 24)}일 전`}</small></span></div>
        <div class="pa-bodytext" data-noswipe><h2>{a.title}</h2></div>
        <p class="pa-acts"><button type="button" class="pa-link pa-save" aria-pressed={saved} onClick={save}>{saved ? UI.article.saved : UI.article.save}</button>
          {!inc && <LinkShare s={s} run={run} share={{ kind: 'news', id }} title={a.title} />}</p>
      </div>
      <BackButton back={back} />
    </div>
    <div class="pa-side-col">
      <div class="pa-scroll" data-noswipe>
        {a.body && <p class="pa-lead">{a.body}</p>}
        {answered}
        {related.length > 0 && <section class="pa-others">
          <h3>{trendRelated ? A.related : '다른 기사'}</h3>
          <ul>{related.map((item) => <li key={item.kind + item.id} class="pa-item">{item.kind === 'post'
            ? <PostLine s={s} p={item.post} open={nav.openPost} profile={nav.openAccount} />
            : <article class="pa-post" data-rel={item.id}><span class="pa-avbtn"><Avatar s={s} who={item.kind === 'news' ? { kind: 'news' } : { kind: 'anon', id: item.id }} /></span>
              <button type="button" class="pa-postbody clamp" onClick={() => nav.openItem(item)}><span class="pa-l1"><b>{item.kind === 'news' ? item.article.byline ?? 'SCOOP' : UI.anonName}</b></span>
                <span class="pa-text">{item.kind === 'news' ? item.article.title : item.buzz.title}</span></button></article>}</li>)}</ul>
        </section>}
      </div>
    </div>
  </div>;
}

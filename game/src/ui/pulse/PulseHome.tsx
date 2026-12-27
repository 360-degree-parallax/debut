// PULSE 첫 화면(DEC-380, 트위터 모양): 왼쪽 공식 계정과 멤버, 가운데 글 줄, 오른쪽 글쓰기 · 트렌드 · 새 팔로워.
import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import UI from '../../../data/pulse-ui.json';
import feedUi from '../../../data/feed-ui.json';
import { feedView } from '../../core/feed';
import { followingOf, newFollowers, OFFICIAL } from '../../core/pulse-follow';
import type { StreamItem, Trend } from '../../core/pulse-stream';
import type { GameState } from '../../core/model';
import { R } from '../../game';
import { render } from '../../text/josa';
import { Num } from '../num';
import { portraitUrl } from '../Face';
import { ReactIcon } from '../Feed';
import { A, accountOf, Avatar, faceOfAccount, firstFour, followerCount, newsPicture, PostLine, Tabs, type Run } from './parts';
import { anonHandle, newsHandle } from './ids';
import { shortIn } from './short-name';
import WR from '../../../data/world-rival.json';
import { labelPost, rivalBoard } from '../../core/life/nova';

export interface HomeProps {
  s: GameState; run: Run; open: boolean; readable: boolean; intro: boolean; badge: number;
  stream: StreamItem[]; trends: Trend[];
  strip: ComponentChildren; extra: ComponentChildren; canWrite: boolean;
  openItem: (item: StreamItem) => void; openPost: (id: string) => void; openAccount: (id: string) => void;
  openFollow: (id: string, tab: number) => void; openTrend: (word: string) => void; openSaved: () => void; write: () => void;
}

const trendCount = (t: Trend) => [t.posts && render(UI.trendPosts, { n: String(t.posts) }), t.news && render(UI.trendNews, { n: String(t.news) })].filter(Boolean).join(' · ');

export function PulseHome(p: HomeProps) {
  const { s } = p;
  const [tab, setTab] = useState<'all' | 'follow'>('all');
  const official = accountOf(s, OFFICIAL)!;
  const fresh = p.open ? newFollowers(s, R) : [];
  const now = s.day * 1440 + s.minute;
  // 「팔로잉」 = 공식 · 멤버 글과 팔로우한 팬의 글
  const favs = tab === 'follow' && p.open ? new Set(feedView(s, R, 'fav', 200).map((x) => x.id)) : new Set<string>();
  const followed = tab === 'follow' && p.open ? feedView(s, R, 'all', 200).filter((x) => x.kind !== 'fan' || favs.has(x.id)) : [];
  const board = rivalBoard(s, R);
  const chart = board ? [{ n: board.us, name: s.group.name || official.name, act: WR.board.us, mine: true }, { n: board.nova, name: board.name, act: WR.board.act[board.act], mine: false }].sort((a, b) => (a.n ?? 99) - (b.n ?? 99)) : [];
  const banner = firstFour(s) ? 'art/stand/four-stage.webp' : null;
  return <div class="pa pa-home">
    <aside class="pa-side pa-left" data-noswipe>
      <h1 class="pa-logo">PULSE</h1>
      <button type="button" class="pa-official" data-acct={OFFICIAL} onClick={() => p.openAccount(OFFICIAL)}>
        {banner && <img class="pa-banner" src={portraitUrl(banner)} alt="" />}
        <b>{official.name}</b><small>@{official.handle}</small>
      </button>
      <p class="pa-stats">
        <button type="button" data-follow-open="0" onClick={() => p.openFollow(OFFICIAL, 0)}><b><Num value={followerCount(s, OFFICIAL)} /></b> {A.followers}</button>
        <button type="button" data-follow-open="1" onClick={() => p.openFollow(OFFICIAL, 1)}><b>{followingOf(s, OFFICIAL).length}</b> {A.following}</button>
      </p>
      <ul class="pa-members">{followingOf(s, OFFICIAL).map((id) => { const a = accountOf(s, id); if (!a) return null; return <li key={id}>
        <button type="button" data-acct={id} onClick={() => p.openAccount(id)}><Avatar s={s} who={faceOfAccount(a)} /><b>{a.name}</b><em><Num value={followerCount(s, id)} /></em></button>
      </li>; })}</ul>
    </aside>
    <section class="pa-mid">
      {p.strip}
      <Tabs tabs={[['all', A.recommend], ['follow', A.following]]} on={tab} pick={setTab} label="PULSE" />
      <div class="pa-list" data-noswipe>
        {p.extra}
        <ul>
          {tab === 'all' ? p.stream.map((item) => <li key={item.kind + item.id} class="pa-item">
            {item.kind === 'post' ? <PostLine s={s} p={item.post} open={p.openPost} profile={p.openAccount} />
              : item.kind === 'buzz' ? <article class="pa-post anon" data-buzz={item.id}>
                <span class="pa-avbtn"><Avatar s={s} who={{ kind: 'anon', id: item.id }} /></span>
                <button type="button" class="pa-postbody clamp" onClick={() => p.openItem(item)}>
                  <span class="pa-l1"><b>{UI.anonName}</b><small>@{anonHandle(item.id)} · {item.buzz.when}</small>{item.buzz.unread && <i class="pa-unread" role="img" aria-label="안 읽음" />}</span>
                  <span class="pa-text">{item.buzz.title}</span>
                  <span class="pa-counts"><span><ReactIcon kind="comment" />{item.buzz.replies.length}</span><span class="h"><ReactIcon kind="like" /><Num value={item.buzz.up} /></span></span>
                </button>
              </article> : <NewsLine s={s} item={item} now={now} open={() => p.openItem(item)} />}
          </li>) : followed.map((x) => <li key={x.id} class="pa-item"><PostLine s={s} p={x} open={p.openPost} profile={p.openAccount} /></li>)}
          {tab === 'all' && !p.stream.length && p.readable && !p.intro && <li class="pa-empty">{feedUi.pulse.empty.feed}</li>}
          {tab === 'follow' && !followed.length && <li class="pa-empty">{A.noFollowing}</li>}
        </ul>
      </div>
    </section>
    <aside class="pa-side pa-right" data-noswipe>
      <div class="pa-actions">
        <button type="button" class="pa-link" data-pulse-saved disabled={!p.open} onClick={p.openSaved}>{UI.saved}{p.badge > 0 && <i class="pa-unread" aria-hidden="true" />}</button>
        <button type="button" class="pa-write" data-pulse-write disabled={!p.canWrite} onClick={p.write}>{UI.write}</button>
      </div>
      {board && <section class="pa-board" aria-label={board.fresh ? WR.board.title : WR.board.last} data-rank-board>
        <h2>{board.fresh ? WR.board.title : WR.board.last}</h2>
        <ol>{chart.map((x) => <li key={x.name} class={x.mine ? 'mine' : 'them'}>{x.n && <em>{x.n}</em>}<b>{x.name}</b><small>{x.act}</small></li>)}</ol>
        {!board.us && <p>{WR.board.none}</p>}
      </section>}
      {p.open && p.trends.length > 0 && <section class="pa-trends" aria-label={UI.trends}>
        <h2>{UI.trends}</h2>
        <ol>{p.trends.slice(0, fresh.length || board ? 3 : 5).map((t, i) => <li key={t.word}><button type="button" data-trend={t.word} onClick={() => p.openTrend(t.word)}>
          <em>{i + 1}</em><b>{shortIn(t.word, s.members)}</b><small>{trendCount(t)}</small></button></li>)}</ol>
      </section>}
      {fresh.length > 0 && <section class="pa-newfans" aria-label={A.newFollowers}>
        <h2>{A.newFollowers}</h2>
        <ul>{fresh.map((id) => { const a = accountOf(s, id); if (!a) return null; return <li key={id}>
          <button type="button" data-acct={id} onClick={() => p.openAccount(id)}><Avatar s={s} who={faceOfAccount(a)} /><span><b>{a.name}</b><small>@{a.handle}</small></span></button>
        </li>; })}</ul>
      </section>}
    </aside>
  </div>;
}

function NewsLine({ s, item, now, open }: { s: GameState; item: Extract<StreamItem, { kind: 'news' }>; now: number; open: () => void }) {
  const a = item.article, h = Math.floor((now - item.at) / 60);
  const art = newsPicture(s, a);
  // 노바 레이블이 직접 올린 소식: 기사 말투 대신 그 계정의 글로
  const label = labelPost(s, a.message.id, a.message.day, R);
  if (label) return <article class="pa-post news" data-scoop={a.message.id} data-label-post>
    <span class="pa-avbtn"><span class="pa-av pa-label" aria-hidden="true">N</span></span>
    <button type="button" class="pa-postbody clamp" onClick={open}>
      <span class="pa-l1"><b>{WR.label.name}</b><small>@{WR.label.handle} · {h < 1 ? '방금' : h < 24 ? `${h}시간 전` : `${Math.floor(h / 24)}일 전`}</small>{!a.message.read && <i class="pa-unread" role="img" aria-label="안 읽음" />}</span>
      <span class="pa-text">{label.text}</span>
      {label.overlap && <span class="pa-overlap">{WR.board.overlap}</span>}
    </button>
  </article>;
  return <article class="pa-post news" data-scoop={a.message.id}>
    <span class="pa-avbtn"><Avatar s={s} who={{ kind: 'news' }} /></span>
    <button type="button" class="pa-postbody clamp" onClick={open}>
      <span class="pa-l1"><b>{a.byline ?? 'SCOOP'}</b><small>@{newsHandle} · {a.category} · {h < 1 ? '방금' : h < 24 ? `${h}시간 전` : `${Math.floor(h / 24)}일 전`}</small>
        {a.pending && <em class="pa-due">대응 필요</em>}{!a.message.read && <i class="pa-unread" role="img" aria-label="안 읽음" />}</span>
      <span class="pa-text">{a.title}</span>
    </button>
    {art && <button type="button" class="pa-thumb" tabIndex={-1} aria-hidden="true" onClick={open}><img src={portraitUrl(art)} alt="" /></button>}
  </article>;
}

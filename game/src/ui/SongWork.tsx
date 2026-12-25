// 데뷔곡 제작 화면(07-ideation/debut-song-production-flow.md). 엔진(core/song.ts)의 화면용 값만 읽는다.
// 대화 장면(데모 회의 · 편곡 확인)은 VnStage, 이어지는 고르기 · 파트는 DEC-218 회의실 화면(meet/). 정리 · 첫 결산은 카드.
// 글은 모두 data/songs.json(곡 설명은 기획 문서 원고, 나머지는 자리글). 숨김 값 · 성공 확률은 받지도 그리지도 않음.
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import bgmList from 'virtual:bgm';
import { ROOM, Stage, W, art } from './meet/Stage';
import { Wave } from './meet/Split';
import { Posters, type PosterSide } from './meet/Poster';
import { Lineup } from './meet/Lineup';
import { TakeScreen } from './road/Take';
import { songView, SONG_TEXT as T, type SongDef, type SongView } from '../core/song';
import type { GameState } from '../core/model';
import { act, R } from '../game';
import { vnClock } from './vn-logic';
import { MeetingScene } from './MeetingScene';
import { VnStage, type VnCast, type VnLine } from './VnStage';
import './team.css';
import './song.css';

type Run = (f: (s: GameState) => unknown) => void;

/** 곡 카드 한 장(눌러 고르기 — 확정은 아래 버튼). */
function Opt({ on, head, rows, onClick, disabled }: { on?: boolean; head: string; rows: { k?: string; v: string }[]; onClick: () => void; disabled?: boolean }) {
  return (
    <button class={`song-opt ${on ? 'on' : ''}`} aria-pressed={on} disabled={disabled} onClick={onClick}>
      <b>{head}</b>
      {rows.map((r, i) => <span key={i} class="song-row">{r.k && <i>{r.k}</i>}{r.v}</span>)}
    </button>
  );
}

/** 대화 줄: 곡 데이터의 말 → VnLine. 멤버 줄은 지금 팀에 있는 사람만(없는 사람 줄은 뺌). */
function talkLines(s: GameState, d: SongDef): { lines: VnLine[]; cast: VnCast[] } {
  const lines: VnLine[] = [];
  const cast: VnCast[] = [];
  for (const l of d.talk) {
    if (l.who === 'producer') { lines.push({ who: 'producer', name: T.producer, text: l.text }); continue; }
    const m = s.members.find((x) => x.id === l.who);
    if (!m) continue;
    lines.push({ who: m.id, name: m.name, text: l.text });
    if (!cast.some((c) => c.id === m.id)) cast.push({ id: m.id, kind: 'member' });
  }
  return { lines, cast };
}

/** 포스터에 그릴 사람 · 색(data/meeting-room.json art.poster). 편곡의 원안 · 수정안은 그 곡의 사람. */
const POSTER = ROOM.art.poster as Record<string, { who?: string[]; bg: string }>;
const whoOf = (s: GameState, song: string) => POSTER[song]?.who ?? s.members.map((m) => m.id);

/** 무대 위 포스터 두 장(DEC-294): 누르거나 밀어 고름. 소리 파일이 있을 때만 재생 버튼. */
function SongPosters({ sides, audio, once, go, onGo, kind, step, label }: {
  sides: (PosterSide & { big: ComponentChildren; more: ComponentChildren })[]; audio?: (string | null | undefined)[]; once?: string; go: (i: number) => string; onGo: (i: number) => void; kind: string; step: string; label: string;
}) {
  const [on, set] = useState(0);
  const [asking, setAsking] = useState(false);
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const player = useRef<HTMLAudioElement | null>(null);
  const file = audio?.[on] && bgmList.includes(audio[on]!) ? audio[on]! : null;
  const stop = () => { player.current?.pause(); setPlaying(false); };
  useEffect(() => stop, []);
  const toggle = () => {
    if (playing) return stop();
    player.current = new Audio(import.meta.env.BASE_URL + file);
    player.current.onended = () => setPlaying(false);
    void player.current.play();
    setPlaying(true);
  };
  return (
    <Stage room label={label} kind={kind} attrs={{ 'data-step': step }} bg={`linear-gradient(0deg, #120c24 8%, #120c2400 60%), linear-gradient(#22144ae6, #180f36b8), ${art(ROOM.art.stage)} 50% 34% / cover`}>
      <Posters sides={sides} on={on} pick={(i) => { stop(); setOpen(false); set(i); }} />
      <div class="mr-panel" data-on={sides[on]!.id}>
        <div class="po-text">{sides[on]!.big}</div>
        <span class="sp-sound">{file && <button type="button" class="sp-play" aria-label={W.listen} onClick={toggle}>{playing ? '■' : '▶'}</button>}<Wave n={34} seed={1.3 + on * .9} playing={playing} /></span>
        <span class="sp-more"><button type="button" class="m-chip" data-more aria-expanded={open} onClick={() => setOpen(!open)}>{W.more}</button></span>
        <button type="button" class="m-go song-ok" data-pick={sides[on]!.id} disabled={!go(on)} onClick={() => (once ? setAsking(true) : onGo(on))}>{go(on) || sides[on]!.name}</button>
      </div>
      {open && <div class="sp-detail" data-detail>
        <button type="button" class="m-chip" data-close onClick={() => setOpen(false)}>{W.close}</button>{sides[on]!.more}</div>}
      {asking && <div class="sp-ask" role="alertdialog" aria-label={once} data-ask>
        <p><b>{sides[on]!.name}</b><br />{once}</p>
        <span><button type="button" class="m-chip" data-back onClick={() => setAsking(false)}>{W.back}</button>
          <button type="button" class="m-go" data-confirm onClick={() => { setAsking(false); onGo(on); }}>{go(on)}</button></span>
      </div>}
    </Stage>
  );
}

function Demo({ s, v, run }: { s: GameState; v: SongView; run: Run }) {
  const [heard, setHeard] = useState(false);
  const D = T.demo;
  if (!heard) return (
    <VnStage state={s}
      key="song-demo"
      label={D.head}
      modal="wide"
      class="song-vn"
      attrs={{ 'data-step': 'demo-talk' }}
      art="song/demo"
      chapter={T.chapter}
      clock={vnClock(s)}
      cast={[]}
      lines={D.intro.slice(0, -1).map((text) => ({ who: 'producer', name: T.producer, text }))}
      onFinish={() => setHeard(true)}
    />
  );
  return (
    <SongPosters kind="song" step="demo" label={D.head} once={D.intro.at(-1)} audio={v.cands.map((c) => c.audio)}
      go={() => D.pick} onGo={(i) => run((x) => act.song.demo(x, v.cands[i]!.id))}
      sides={v.cands.map((c) => ({
        id: c.id, name: c.title, who: whoOf(s, c.id), bg: POSTER[c.id]?.bg ?? POSTER.original!.bg,
        big: <><h2>{c.title}</h2><p class="sp-line">{c.line}</p></>,
        more: <><p>{c.line}</p><p><b>{D.goodHead}</b>　{c.good}</p><p class="warn"><b>{D.burdenHead}</b>　{c.caution}</p></>,
      }))} />
  );
}

function Arrange({ s, v, run }: { s: GameState; v: SongView; run: Run }) {
  const [heard, setHeard] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const d = v.picked!;
  const A = T.arrange;
  const t = talkLines(s, d);
  if (!heard) return (
    <VnStage state={s}
      key="song-arrange"
      label={A.head}
      modal="wide"
      class="song-vn"
      attrs={{ 'data-step': 'arrange-talk' }}
      art="song/arrange"
      chapter={d.title}
      clock={vnClock(s)}
      cast={t.cast}
      lines={t.lines.length ? t.lines : [{ who: 'producer', name: T.producer, text: d.reviseNote }]}
      onFinish={() => setHeard(true)}
    />
  );
  const side = (id: 'original' | 'revised', head: string, note: string, what?: string, locked?: string) => ({
    id, name: head, who: whoOf(s, d.id), bg: POSTER[id]!.bg, note: locked,
    big: <><p class="sp-good">{d.title}</p><h2>{head}</h2><p class="sp-line">{note}</p>{locked && <p class="sp-warn">{locked}</p>}{err && <p class="sp-warn" role="alert">{err}</p>}</>,
    more: <><p>{note}</p>{what && <p>{what}</p>}</>,
  });
  const ids = ['original', 'revised'] as const;
  return (
    <SongPosters kind="song" step="arrange" label={A.head} audio={[d.audio, null]}
      go={(i) => (i === 1 ? (v.locked ? '' : A.pickRevise) : A.pickOriginal)} onGo={(i) => run((x) => setErr(act.song.arrange(x, ids[i]!)))}
      sides={[
        side('original', A.originalHead, d.originalNote, A.originalWhat),
        side('revised', A.reviseHead, d.reviseNote, undefined, v.locked ? A.locked : undefined),
      ]} />
  );
}

function Parts({ s, v, run }: { s: GameState; v: SongView; run: Run }) {
  const P = T.parts;
  const [err, setErr] = useState<string | null>(null);
  return (
    <Lineup s={s} mode="parts" kind="song-parts" label={P.head} say={P.intro} ok={P.ok} err={err} attrs={{ 'data-step': 'parts' }}
      song={{ needsExtra: v.needsExtra, recommend: v.recommend, title: v.picked?.title ?? '' }}
      submit={(r) => run((x) => setErr(act.song.parts(x, r.song)))} />
  );
}

/** 녹음 · 테이크 장면(DEC-125 ④): 이야기 대사 뒤 DEC-219 녹음 화면(정리까지 한 화면). 센터는 여기서 안 정함. */
function Take({ s, v, run }: { s: GameState; v: SongView; run: Run }) {
  const [heard, setHeard] = useState(false);
  const K = T.take;
  const lines: VnLine[] = [];
  const cast: VnCast[] = [];
  for (const l of K.lines) {
    if (l.who === 'producer') { lines.push({ who: 'producer', name: T.producer, text: l.text }); continue; }
    const m = s.members.find((x) => x.id === l.who);
    if (!m) continue;
    lines.push({ who: m.id, name: m.name, text: l.text });
    if (!cast.some((c) => c.id === m.id)) cast.push({ id: m.id, kind: 'member' });
  }
  if (!heard && lines.length) return (
    <VnStage state={s}
      key="song-take"
      label={K.head}
      modal="wide"
      class="song-vn"
      attrs={{ 'data-step': 'take-talk' }}
      art="song/take"
      chapter={v.picked?.title ?? T.chapter}
      clock={vnClock(s)}
      cast={cast}
      lines={lines}
      onFinish={() => setHeard(true)}
    />
  );
  return <TakeScreen s={s} v={v} run={run} />;
}

function Review({ s, v, run }: { s: GameState; v: SongView; run: Run }) {
  const W = T.review;
  const [sel, setSel] = useState<string | null>(null);
  const rec = v.record;
  const r = v.review;
  if (!rec || !r) return null;
  const song = v.cands.find((c) => c.id === rec.song) ?? v.picked;
  const nm = (id: string | null) => s.members.find((m) => m.id === id)?.name ?? '';
  return (
    <MeetingScene kind="song-review" label={W.head} name={T.producer} cardClass="tm-card song-card" attrs={{ 'data-step': 'review' }}>
      <>
        <h2>{W.head}</h2>
        <dl class="song-dl">
          <div><dt>{T.summary.song}</dt><dd>{song?.title}</dd></div>
          <div><dt>{T.summary.arrange}</dt><dd>{rec.arrange === 'revised' ? T.summary.revised : T.summary.original}</dd></div>
          <div><dt>{T.summary.firstVerse}</dt><dd>{nm(rec.firstVerse)}</dd></div>
          <div><dt>{T.summary.ending}</dt><dd>{nm(rec.ending)}</dd></div>
          {rec.extra && <div><dt>{T.summary.extra}</dt><dd>{nm(rec.extra)}</dd></div>}
          <div><dt>{W.credit}</dt><dd>{W.creditSong}{rec.credit.arrange ? ` · ${W.creditArrange}` : ''}</dd></div>
        </dl>
        <div class="song-obs">
          <b class="muted small">{r.landed ? W.steady : W.shaky}</b>
          <p>{r.observation}</p>
          {r.fan && <p class="song-fan"><i class="muted small">{W.fanHead}</i>{r.fan}</p>}
        </div>
        <p class="song-keep-head"><b>{W.keepHead}</b></p>
        <div class="song-opts">
          {r.keep.map((k) => <Opt key={k.id} on={sel === k.id} head={k.text} onClick={() => setSel(k.id)} rows={[]} />)}
        </div>
        <button class="primary wide tm-ok" disabled={!sel} onClick={() => run((x) => act.song.keep(x, sel!))}>{W.ok}</button>
      </>
    </MeetingScene>
  );
}

/** 지금 곡 단계에 맞는 화면 하나. */
export function SongWork({ s, run }: { s: GameState; run: Run }) {
  const v = songView(s, R);
  if (!v) return null;
  if (v.stage === 'demo') return <Demo s={s} v={v} run={run} />;
  if (v.stage === 'arrange' && v.picked) return <Arrange s={s} v={v} run={run} />;
  if (v.stage === 'parts') return <Parts s={s} v={v} run={run} />;
  if (v.stage === 'take') return <Take s={s} v={v} run={run} />;
  if (v.stage === 'summary') return <TakeScreen s={s} v={v} run={run} />;
  if (v.stage === 'review') return <Review s={s} v={v} run={run} />;
  return null;
}

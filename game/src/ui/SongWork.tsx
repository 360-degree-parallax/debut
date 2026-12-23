// 데뷔곡 제작 화면(07-ideation/debut-song-production-flow.md). 엔진(core/song.ts)의 화면용 값만 읽는다.
// 대화 장면(데모 회의 · 편곡 확인)은 VnStage, 이어지는 고르기 · 파트는 DEC-218 회의실 화면(meet/). 정리 · 첫 결산은 카드.
// 글은 모두 data/songs.json(곡 설명은 기획 문서 원고, 나머지는 자리글). 숨김 값 · 성공 확률은 받지도 그리지도 않음.
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import bgmList from 'virtual:bgm';
import { Stage, W, low, top } from './meet/Stage';
import { Split, Wave, type Side } from './meet/Split';
import { Lineup } from './meet/Lineup';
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

/** 사선으로 나눈 두 곡(시안 YA1x): 누르거나 밀어 고름. 소리 파일이 있을 때만 재생 버튼. */
function SongSplit({ sides, audio, once, go, onGo, kind, step, label }: {
  sides: (Side & { more: ComponentChildren })[]; audio?: (string | null | undefined)[]; once?: string; go: (i: number) => string; onGo: (i: number) => void; kind: string; step: string; label: string;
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
    <Stage label={label} kind={kind} attrs={{ 'data-step': step }} full={<>
      <Split on={on} pick={(i) => { stop(); setOpen(false); set(i); }} sides={sides.map((x, i) => ({ ...x, big: <>{x.big}
        <span class="sp-more"><button type="button" class="m-chip" data-more aria-expanded={open} onClick={() => setOpen(!open)}>{W.more}</button></span>
        <span class="sp-sound">{file && <button type="button" class="sp-play" aria-label={W.listen} onClick={toggle}>{playing ? '■' : '▶'}</button>}<Wave seed={1.3 + i * .9} playing={playing} /></span></> }))} />
    </>}>
      {open && <div class="sp-detail" style={top(500, 20, 462)} data-detail>
        <button type="button" class="m-chip" data-close onClick={() => setOpen(false)}>{W.close}</button>{sides[on]!.more}</div>}
      <button type="button" class="m-go song-ok" data-pick={sides[on]!.id} disabled={!go(on)} style={low(752, 376, 56, 210)} onClick={() => (once ? setAsking(true) : onGo(on))}>{go(on) || sides[on]!.name}</button>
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
    <SongSplit kind="song" step="demo" label={D.head} once={D.intro.at(-1)} audio={v.cands.map((c) => c.audio)}
      go={() => D.pick} onGo={(i) => run((x) => act.song.demo(x, v.cands[i]!.id))}
      sides={v.cands.map((c) => ({
        id: c.id, name: c.title, art: c.art ?? 'song/demo',
        big: <><h2>{c.title}</h2><p class="sp-line">{c.line}</p></>,
        more: <><p>{c.line}</p><p><b>{D.goodHead}</b>　{c.good}</p><p class="warn"><b>{D.burdenHead}</b>　{c.caution}</p></>,
        small: <><h3>{c.title}</h3><p>{c.line}</p></>,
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
  const side = (id: 'original' | 'revised', head: string, art: string, note: string, what?: string, locked?: string) => ({
    id, name: head, art,
    big: <><p class="sp-good">{d.title}</p><h2>{head}</h2><p class="sp-line">{note}</p>{locked && <p class="sp-warn">{locked}</p>}{err && <p class="sp-warn" role="alert">{err}</p>}</>,
    more: <><p>{note}</p>{what && <p>{what}</p>}</>,
    small: <><h3>{head}</h3><p>{id === 'revised' && v.locked ? A.locked : note}</p></>,
  });
  const ids = ['original', 'revised'] as const;
  return (
    <SongSplit kind="song" step="arrange" label={A.head} audio={[d.audio, null]}
      go={(i) => (i === 1 ? (v.locked ? '' : A.pickRevise) : A.pickOriginal)} onGo={(i) => run((x) => setErr(act.song.arrange(x, ids[i]!)))}
      sides={[
        side('original', A.originalHead, d.art ?? 'song/arrange', d.originalNote, A.originalWhat),
        side('revised', A.reviseHead, d.artRevised ?? 'song/arrange', d.reviseNote, undefined, v.locked ? A.locked : undefined),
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

/** 녹음 · 테이크 장면(DEC-125 ④): T01 테이크 → 이대로 / 한 번 더. 센터는 여기서 안 정함. */
function Take({ s, v, run }: { s: GameState; v: SongView; run: Run }) {
  const K = T.take;
  const [err, setErr] = useState<string | null>(null);
  const can = !!v.take?.canRetake;
  const lines: VnLine[] = [];
  const cast: VnCast[] = [];
  for (const l of K.lines) {
    if (l.who === 'producer') { lines.push({ who: 'producer', name: T.producer, text: l.text }); continue; }
    const m = s.members.find((x) => x.id === l.who);
    if (!m) continue;
    lines.push({ who: m.id, name: m.name, text: l.text });
    if (!cast.some((c) => c.id === m.id)) cast.push({ id: m.id, kind: 'member' });
  }
  return (
    <VnStage state={s}
      key="song-take"
      label={K.head}
      modal="wide"
      class="song-vn"
      attrs={{ 'data-step': 'take' }}
      art="song/take"
      chapter={v.picked?.title ?? T.chapter}
      clock={vnClock(s)}
      cast={cast}
      lines={lines.length ? lines : [{ who: 'producer', name: T.producer, text: K.centerNote }]}
      choices={(
        <div class="song-pick">
          <div class="song-opts">
            <Opt head={K.keepHead} onClick={() => run((x) => setErr(act.song.take(x, 'keep')))} rows={[{ v: K.centerNote }]} />
            <Opt head={K.retakeHead} disabled={!can} onClick={() => run((x) => setErr(act.song.take(x, 'retake')))} rows={[{ v: can ? K.retakeNote : K.noRetake }]} />
          </div>
          {err && <p class="err small" role="alert">{err}</p>}
        </div>
      )}
    />
  );
}

function Summary({ v, run }: { v: SongView; run: Run }) {
  const S = T.summary;
  return (
    <MeetingScene kind="song-summary" label={S.head} name={T.producer} line={S.note} cardClass="tm-card song-card" attrs={{ 'data-step': 'summary' }}>
      <>
        <h2>{S.head}</h2>
        <dl class="song-dl">
          <div><dt>{S.song}</dt><dd>{v.picked?.title}</dd></div>
          <div><dt>{S.arrange}</dt><dd>{v.arrange === 'revised' ? S.revised : S.original}</dd></div>
          <div><dt>{S.firstVerse}</dt><dd>{v.firstVerse}</dd></div>
          <div><dt>{S.ending}</dt><dd>{v.ending}</dd></div>
          {v.extra && <div><dt>{S.extra}</dt><dd>{v.extra}</dd></div>}
        </dl>
        {v.rehearsalPending && <p class="muted small" data-note="rehearsal">{T.rehearsal.summaryNote}</p>}
        <button class="primary wide tm-ok" onClick={() => run((x) => act.song.summary(x))}>{S.ok}</button>
      </>
    </MeetingScene>
  );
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
  if (v.stage === 'summary') return <Summary v={v} run={run} />;
  if (v.stage === 'review') return <Review s={s} v={v} run={run} />;
  return null;
}

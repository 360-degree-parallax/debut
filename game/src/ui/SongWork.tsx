// 데뷔곡 제작 화면(07-ideation/debut-song-production-flow.md). 엔진(core/song.ts)의 화면용 값만 읽는다.
// 대화 장면(데모 회의 · 편곡 확인)은 VnStage에 props만 넘겨 쓰고, 파트 · 정리 · 첫 결산은 역할 회의와 같은 카드.
// 글은 모두 data/songs.json(곡 설명은 기획 문서 원고, 나머지는 자리글). 숨김 값 · 성공 확률은 받지도 그리지도 않음.
import { useState } from 'preact/hooks';
import { songView, SONG_TEXT as T, type PartDraft, type SongDef, type SongView } from '../core/song';
import type { GameState } from '../core/model';
import { act, R } from '../game';
import { vnClock } from './vn-logic';
import { MeetingScene } from './MeetingScene';
import { VnStage, type VnCast, type VnLine } from './VnStage';
import './team.css';
import './song.css';

type Run = (f: (s: GameState) => unknown) => void;

/** 곡 카드 한 장(눌러 고르기 — 확정은 아래 버튼). */
function Opt({ on, head, rows, onClick, disabled }: { on: boolean; head: string; rows: { k?: string; v: string }[]; onClick: () => void; disabled?: boolean }) {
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

function Demo({ s, v, run }: { s: GameState; v: SongView; run: Run }) {
  const [sel, setSel] = useState<string | null>(null);
  const D = T.demo;
  return (
    <VnStage state={s}
      key="song-demo"
      label={D.head}
      modal="wide"
      class="song-vn"
      attrs={{ 'data-step': 'demo' }}
      art="song/demo"
      chapter={T.chapter}
      clock={vnClock(s)}
      cast={[]}
      lines={D.intro.map((text) => ({ who: 'producer', name: T.producer, text }))}
      choices={(
        <div class="song-pick">
          <div class="song-opts">
            {v.cands.map((c) => (
              <Opt key={c.id} on={sel === c.id} head={c.title} onClick={() => setSel(c.id)}
                rows={[{ k: D.lineHead, v: c.line }, { k: D.goodHead, v: c.good }, { k: D.burdenHead, v: c.caution }]} />
            ))}
          </div>
          <button class="primary wide song-ok" disabled={!sel} onClick={() => run((x) => act.song.demo(x, sel!))}>{D.pick}</button>
        </div>
      )}
    />
  );
}

function Arrange({ s, v, run }: { s: GameState; v: SongView; run: Run }) {
  const [sel, setSel] = useState<'original' | 'revised' | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const d = v.picked!;
  const A = T.arrange;
  const t = talkLines(s, d);
  return (
    <VnStage state={s}
      key="song-arrange"
      label={A.head}
      modal="wide"
      class="song-vn"
      attrs={{ 'data-step': 'arrange' }}
      art="song/arrange"
      chapter={d.title}
      clock={vnClock(s)}
      cast={t.cast}
      lines={t.lines.length ? t.lines : [{ who: 'producer', name: T.producer, text: d.reviseNote }]}
      choices={(
        <div class="song-pick">
          <div class="song-opts">
            <Opt on={sel === 'original'} head={A.originalHead} onClick={() => { setSel('original'); setErr(null); }}
              rows={[{ v: d.originalNote }, { v: A.originalWhat }]} />
            <Opt on={sel === 'revised'} head={A.reviseHead} disabled={v.locked} onClick={() => { setSel('revised'); setErr(null); }}
              rows={[{ v: d.reviseNote }, ...(v.locked ? [{ v: A.locked }] : [])]} />
          </div>
          {err && <p class="err small" role="alert">{err}</p>}
          <button class="primary wide song-ok" disabled={!sel} onClick={() => run((x) => setErr(act.song.arrange(x, sel!)))}>{sel === 'revised' ? A.pickRevise : A.pickOriginal}</button>
        </div>
      )}
    />
  );
}

function ChipRow({ label, value, set, members, rec }: { label: string; value: string | null; set: (id: string) => void; members: { id: string; name: string }[]; rec: string | null }) {
  return (
    <div class="tm-row" role="group" aria-label={label}>
      <span class="tm-label">{label}</span>
      <div class="tm-chips">
        {members.map((m) => (
          <button key={m.id} class={`tm-chip ${value === m.id ? 'on' : ''}`} aria-pressed={value === m.id} onClick={() => set(m.id)}>
            {m.name}{rec === m.id && <small>{T.parts.recommend}</small>}
          </button>
        ))}
      </div>
    </div>
  );
}

function Parts({ v, run }: { v: SongView; run: Run }) {
  const P = T.parts;
  const [d, setD] = useState<PartDraft>(() => v.recommend);
  const [err, setErr] = useState<string | null>(null);
  const ready = !!d.firstVerse && !!d.ending && (!v.needsExtra || (!!d.extra && d.extra !== d.ending));
  const set = (k: keyof PartDraft) => (id: string) => { setD({ ...d, [k]: id }); setErr(null); };
  return (
    <MeetingScene kind="song-parts" label={P.head} name={T.producer} line={P.intro} cardClass="tm-card song-card" attrs={{ 'data-step': 'parts' }}>
      <>
        <h2>{P.head}</h2>
        <p class="muted small">{v.picked?.title}</p>
        <ChipRow label={P.firstVerse} value={d.firstVerse} set={set('firstVerse')} members={v.members} rec={v.recommend.firstVerse} />
        <ChipRow label={P.ending} value={d.ending} set={set('ending')} members={v.members} rec={v.recommend.ending} />
        {v.needsExtra && (
          <>
            <ChipRow label={P.extra} value={d.extra} set={set('extra')} members={v.members.filter((m) => m.id !== d.ending)} rec={v.recommend.extra} />
            <p class="muted small">{P.extraHint}</p>
          </>
        )}
        <p class="muted small tm-help">{P.same}</p>
        {err && <p class="err small" role="alert">{err}</p>}
        <button class="primary wide tm-ok" disabled={!ready} onClick={() => run((x) => setErr(act.song.parts(x, d)))}>{P.ok}</button>
      </>
    </MeetingScene>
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
            <Opt on={false} head={K.keepHead} onClick={() => run((x) => setErr(act.song.take(x, 'keep')))} rows={[{ v: K.centerNote }]} />
            <Opt on={false} head={K.retakeHead} disabled={!can} onClick={() => run((x) => setErr(act.song.take(x, 'retake')))} rows={[{ v: can ? K.retakeNote : K.noRetake }]} />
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
  if (v.stage === 'parts') return <Parts v={v} run={run} />;
  if (v.stage === 'take') return <Take s={s} v={v} run={run} />;
  if (v.stage === 'summary') return <Summary v={v} run={run} />;
  if (v.stage === 'review') return <Review s={s} v={v} run={run} />;
  return null;
}

import { background } from '../backgrounds';
// 컴백 콘셉트 회의(DEC-218): ① 센터(노래 줄) → ② 콘셉트(시안 YA3x, 뜻이 갈리면 YB3x) → 제작 예산 + 품의 도장 → ③ 타이틀(사선) → ④ 결과 · 공개 일정.
// 숨김 값(결재 확률 · 신임 · 대표 성향 · 맞음)은 쓰지 않음.
import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { budgetView, type BudgetLevel } from '../../core/budget';
import { BUDGET_TEXT } from '../../core/budget-state';
import { conceptMeetingView, type ConceptMeetingView } from '../../core/concept';
import { approvedAlbum, changed, fields, look, sounds, summary, themes, visuals, type Album } from '../../core/album-board';
import { conceptDef } from '../../core/team';
import { checkTeaserPlan, setTeaserDay, type TeaserStep } from '../../core/teaser-plan';
import type { GameState } from '../../core/model';
import { FW } from '../../core/firstweek';
import { act, R } from '../../game';
import { PxFace } from '../pixel';
import { memberColor } from '../vn-logic';
import { Half } from './Half';
import { PartEditor } from '../ReleaseDesk';
import { portraitUrl } from '../Face';
import { Stamp, type StampKind } from '../Stamp';
import { useAim, useTeaserScene } from '../AlbumScene';
import { Lineup } from './Lineup';
import { Posters } from './Poster';
import { ROOM, Stage, W, art } from './Stage';

type Run = (f: (s: GameState) => unknown) => void;
type Call = (f: (x: GameState) => string | null) => void;
interface Look { who: string[]; bg: string; tone: string }
/** 콘셉트마다 포스터에 세울 사람과 색(data/meeting-room.json). 콘셉트 의상 그림이 오면 표만 바꿈. */
const artOf = ROOM.art.concept as unknown as Record<string, Look>;
const POSTER = ROOM.art.poster as Record<string, { who?: string[]; bg: string }>;
/** 대사 앞 이름표가 겹친 옛 글 정리(대표: 대표: …) */
const say = (l: string) => l.replace(/^(대표: )+/, '대표: ');
const color = (id: string) => memberColor(id)?.bg ?? '#b794ff';
const office = (veil: string) => `${veil}, ${art(background('BG13-01'))} 70% 50% / cover`;
const labels = { theme: '테마', visual: '이미지', sound: '음악' };
const choices = { theme: themes, visual: visuals.map((v) => v.visual), sound: Object.keys(sounds) };
/** 고른 콘셉트 포스터의 사람들 */
const People = ({ who, z = 1.7, y = 40 }: { who: string[]; z?: number; y?: number }) => <>{who.length === 1
  ? <Half id={who[0]!} z={z} y={y} />
  : who.map((id, n) => <Half key={id} id={id} z={z * .72} x={32 + n * 38} y={y + n * 4} />)}</>;

/** 뜻이 갈림(대표 · 멤버 다수 · 수정안): 세 갈래 장면으로. */
interface Clash { card: string; result?: string[] }

export function ConceptMeeting({ s, run }: { s: GameState; run: Run }) {
  const v = conceptMeetingView(s);
  const [err, setErr] = useState<string | null>(null);
  const [clash, setClash] = useState<Clash | null>(null);
  const [stamp, setStamp] = useState<{ kind: StampKind; lines: string[] } | null>(null);
  const aim = useAim(s, run);
  if (!v) return null;
  const call: Call = (f) => run((x) => setErr(f(x)));
  const mt = s.team!.meeting!;
  if (clash) return <Conflict s={s} v={v} run={run} clash={clash} set={setClash} err={err} setErr={setErr} />;
  if (stamp) return <Stamped stamp={stamp} close={() => setStamp(null)} />;
  if (v.step === 'center') return (
    <Lineup s={s} mode="center" kind="concept-center" aside={aim.chip} sheet={aim.sheet} label="콘셉트 회의" attrs={{ 'data-step': 'center' }} err={err} ok="센터 확정"
      say={`${FW.roles.ceo}　센터는 곡마다 다시 정한다.${v.center ? ` 지금 센터는 ${v.center}.` : ''}`}
      note="내려간 멤버는 서운해하고, 올라간 멤버는 부담을 느낀다."
      submit={(r) => call((x) => act.team.center(x, r.center!, r.redo ? r.parts : null))} />
  );
  if (v.step === 'concept') return <Cards s={s} v={v} call={call} err={err} aim={aim} clash={(card) => { setErr(null); setClash({ card }); }} />;
  if (v.step === 'budget') return <Budget s={s} v={v} run={run} err={err} setErr={setErr} stamped={setStamp} />;
  if (v.step === 'title') return <Titles s={s} v={v} call={call} err={err} aim={aim} />;
  return <Done s={s} v={v} run={run} comeback={mt.comeback} />;
}

// ── ② 콘셉트 ─────────────────────────────────────────
type AimUi = ReturnType<typeof useAim>;
function Cards({ s, v, call, err, clash, aim }: { s: GameState; v: ConceptMeetingView; call: Call; err: string | null; clash: (card: string) => void; aim: AimUi }) {
  const mt = s.team!.meeting!;
  const b = mt.board;
  const shown = v.cards.filter((c) => !(c.extra && v.extraClosed));
  const [picked, setPicked] = useState(() => (b && shown.some((c) => c.id === b.active) ? b.active : (shown.find((c) => c.recommended) ?? shown[0]!).id));
  const [editing, setEditing] = useState(false);
  const card = shown.find((c) => c.id === picked) ?? shown[0]!;
  const id = card.id;
  const base = b?.originals[id];
  const saved = b?.drafts[id] ?? base;
  const select = (next: string) => { setPicked(next); if (b) call((x) => act.team.editAlbum(x, next)); };
  const revised = !!base && !!saved && saved.visual !== base.visual;
  const differs = id !== mt.ceoPick || id !== v.membersPickId || revised;
  const locked = card.extra && mt.budgetOn && !mt.budget && !!budgetLock(s);
  const go = () => (differs ? clash(id) : call((x) => act.team.concept(x, 'push', id)));
  const i = shown.findIndex((c) => c.id === id);
  // 고른 것은 가운데 앞, 나머지는 자리(왼쪽부터). 순서(DOM)는 그대로 둠
  const others = shown.filter((c) => c.id !== id).map((c) => c.id);
  const slotOf = (cid: string) => (cid === id ? 'c' : String(others.indexOf(cid)));
  const look_ = saved ? look(saved) : null;
  const shownLook = artOf[look_?.family ?? id] ?? artOf[id]!;
  if (editing && b && base && saved) return <Editor key={id} base={base} saved={saved} close={() => setEditing(false)}
    save={(a) => call((x) => { const e = act.team.editAlbum(x, id, a); if (!e) setEditing(false); return e; })} err={err} />;
  return (
    <Stage room label="콘셉트 회의" kind="concept" attrs={{ 'data-step': 'concept', 'data-card': id }} bg={`linear-gradient(0deg, #120c24 6%, #120c2400 62%), linear-gradient(#120c2447, #120c2447), ${shownLook.bg}`}>
      <i class="mr-dots" aria-hidden="true" />
      <div class={`cc-fan cc-${shown.length}`}>
        {shown.map((c) => {
          const a = b?.drafts[c.id] ?? b?.originals[c.id];
          const l = artOf[a ? look(a).family : c.id] ?? artOf[c.id]!;
          return (
            <button key={c.id} type="button" class={`cc-thumb s${slotOf(c.id)}` + (c.id === id ? ' on' : '')} data-card={c.id} aria-pressed={c.id === id} style={{ background: l.bg }} onClick={() => select(c.id)}>
              <People who={l.who} z={1.75} y={40} />
              {c.extra && <small aria-hidden="true">＋</small>}<span>{c.name}</span>
            </button>
          );
        })}
      </div>
      <div class="mr-panel cc-panel">
        <div class="cc-head">
          {saved && <span class="cc-kicker">〈{saved.name}〉　{saved.visual}</span>}
          <h2 class="cc-title">{card.name}</h2>
          <p class="cc-desc">{card.song}</p>
          <p class="cc-mood">{card.mood.join(' · ')}</p>
          {(card.ceo || card.recommended || card.extra) && <p class="cc-tags">
            {card.ceo && <span class="cc-tag">대표가 미는 카드</span>}
            {card.recommended && <span class="cc-tag">{v.recommendText}</span>}
            {card.extra && <span class="cc-tag">{BUDGET_TEXT.ui.extraTag}</span>}
          </p>}
          <p class="cc-danger">위험: {card.risk}</p>
          {locked && <p class="cc-risk" data-lock>{budgetLock(s)}</p>}
          {err && <p class="cc-risk" role="alert">{err}</p>}
        </div>
        {card.wantedIds.length > 0 && <div class="cc-want">
          <span class="cc-faces">{card.wantedIds.map((m) => <PxFace key={m} id={m} />)}</span>{W.want}
        </div>}
        <div class="cc-side">
          {aim.chip}
          {b && <button type="button" class="m-chip" data-edit onClick={() => setEditing(true)}>수정하기</button>}
          <button type="button" class="m-go" data-go disabled={locked} onClick={go}>{W.confirm}</button>
        </div>
      </div>
      {aim.sheet}
    </Stage>
  );
}
const budgetLock = (s: GameState): string | null => {
  const view = budgetView({ ...s, team: { ...s.team!, meeting: { ...s.team!.meeting!, step: 'budget' } } }, R);
  return view?.levels.find((l) => l.id === 'big')?.lockWhy ?? null;
};

// ── 앨범 재킷(DEC-384): 고치기와 결과가 같이 씀 ─────────
type Visual = (typeof visuals)[number];
/** 이미지마다 재킷에 넣을 그림(data/meeting-room.json) */
const JACKET = ROOM.art.jacket as Record<string, { src: string; pos: string }>;
/** 그 이미지의 색이 재킷 뒤로 번짐 */
const glow = (v: Visual) => `radial-gradient(circle at 24% 46%, color-mix(in srgb, #${v.tint} 42%, #4a2f9a), color-mix(in srgb, #${v.tint} 18%, #3a2474) 48%, #1a1036 84%)`;
function Jacket({ v, children }: { v: Visual; children: ComponentChildren }) {
  const j = JACKET[v.visual]!;
  return <div class="jk-art" data-jacket={v.visual} style={{ backgroundImage: art(j.src), backgroundPosition: j.pos }}>{children}</div>;
}

/** 테마 · 이미지 · 음악 한 줄씩. 지금 것을 맨 앞에 크게, 셋 중 하나를 바꿨으면 다른 줄은 잠김(editAlbum 규칙). */
function Editor({ base, saved, save, close, err }: { base: Album; saved: Album; save: (a: Album) => void; close: () => void; err: string | null }) {
  const [edit, set] = useState<Album>({ ...saved });
  const field = changed(edit, base)[0];
  const v = look(edit);
  return (
    <Stage room="fixed" label="콘셉트 회의" kind="jacket" attrs={{ 'data-step': 'edit' }} bg={glow(v)}>
      <Jacket v={v}><input class="jk-name" aria-label="앨범명" maxLength={24} value={edit.name} onInput={(e) => set({ ...edit, name: e.currentTarget.value })} /></Jacket>
      <div class="jk-side">
        <h2 class="jk-title">{conceptDef(v.family)!.name}</h2>
        <p class="jk-sub">{W.oneOfThree}</p>
        {fields.map((k) => <div key={k} class="jk-field" data-field={k}>
          <b>{labels[k]}</b>
          <div class="jk-opts" role="group" aria-label={labels[k]} onWheel={(e) => { e.currentTarget.scrollLeft += e.deltaY; }}>
            {[edit[k], ...choices[k].filter((o) => o !== edit[k])].map((o) => <button type="button" key={o} data-value={o} aria-pressed={o === edit[k]}
              disabled={!!field && field !== k && o !== edit[k]} onClick={(e) => { e.currentTarget.parentElement!.scrollLeft = 0; set({ ...edit, [k]: o }); }}>{o}</button>)}
          </div>
        </div>)}
        {err && <p class="cc-risk" role="alert">{err}</p>}
        <div class="jk-foot">
          <button type="button" class="m-chip" data-cancel onClick={close}>{W.back}</button>
          {(field || edit.name !== base.name) && <button type="button" class="m-chip" data-reset onClick={() => set({ ...base })}>원안 불러오기</button>}
          <button type="button" class="m-go jk-go" data-save onClick={() => save(edit)}>{W.decide}</button>
        </div>
      </div>
    </Stage>
  );
}

// ── ②' 뜻이 갈릴 때(YB3x) ─────────────────────────────
function Conflict({ s, v, run, clash, set, err, setErr }: { s: GameState; v: ConceptMeetingView; run: Run; clash: Clash; set: (c: Clash | null) => void; err: string | null; setErr: (e: string | null) => void }) {
  const mt = s.team!.meeting ?? null;
  const chosen = v.cards.find((c) => c.id === clash.card)!;
  const ceo = v.cards.find((c) => c.ceo)!;
  const other = ceo.id !== chosen.id ? ceo : v.cards.find((c) => c.id === v.membersPickId && c.id !== chosen.id) ?? null;
  const ab = (id: string) => mt?.board?.drafts[id] ?? mt?.board?.originals[id];
  const lookOf = (id: string) => artOf[ab(id) ? look(ab(id)!).family : id] ?? artOf[id]!;
  // 말하는 멤버: 내 카드를 원하는 사람(없으면 멤버 다수 카드를 원하는 사람)
  const draft = mt?.board?.drafts[clash.card];
  const revised = !!draft && draft.visual !== mt?.board?.originals[clash.card]?.visual;
  const canPush = revised || (clash.card !== mt?.ceoPick && clash.card !== v.membersPickId);
  const ways = [['ceo', W.ceoWay], ['members', '멤버 뜻 전하기'], ...(canPush ? [['push', W.mine]] as const : [])] as const;
  const fan = chosen.wantedIds[0] ?? v.cards.find((c) => c.id === v.membersPickId)?.wantedIds[0] ?? s.members[0]!.id;
  const chat = s.chat?.threads.find((t) => t.id === mt?.thread)?.lines ?? [];
  const ceoSays = chat.filter((l) => l.from === 'ceo').at(-1)?.text ?? '';
  const fanSays = chat.find((l) => l.from === fan)?.text ?? '';
  const done = clash.result;
  const pick = (how: 'push' | 'members' | 'ceo') => run((x) => {
    const before = x.team!.meeting!.lines.length;
    const e = act.team.concept(x, how, how === 'push' ? clash.card : null);
    setErr(e);
    if (e) return;
    const m = x.team!.meeting!;
    // 「크게」 카드는 결재 뒤에 확정(바로 예산으로)
    if (m.extraWanted) set(null);
    else set({ ...clash, result: m.lines.slice(before) });
  });
  const fanName = s.members.find((m) => m.id === fan)?.name ?? '';
  const theirs = chosen.wantedIds.includes(fan) ? chosen.id : v.membersPickId ?? chosen.id;
  const mine = lookOf(chosen.id);
  return (
    <Stage room label="콘셉트 회의" kind="conflict" attrs={{ 'data-step': 'conflict' }} bg="#120c24">
      <div class="cf-half left" style={{ background: lookOf(ceo.id).bg }} data-tone={ceo.id}><i /><Half id="ceo" z={1.12} x={46} y={40} /></div>
      <div class="cf-half right" style={{ background: (other || theirs !== chosen.id ? lookOf(theirs) : mine).bg }} data-tone={theirs}><Half id={fan} z={1.12} x={52} y={38} /></div>
      <i class="cf-fade" aria-hidden="true" />
      {done ? <>
        <div class="cf-say on" data-result>{done.map((l, i) => <p key={i}>{say(l)}</p>)}</div>
        <button type="button" class="m-go cf-next" data-next onClick={() => set(null)}>{W.next}</button>
      </> : <>
        <div class="cf-say left"><b>{FW.roles.ceo}</b><p>{ceoSays}</p></div>
        <div class="cf-say right"><b style={{ color: color(fan) }}>{fanName}</b><p>{fanSays}</p></div>
        {err && <p class="cf-err" role="alert">{err}</p>}
        <div class="cf-ways">
          <button type="button" class="m-chip" data-back onClick={() => set(null)}>{W.back}</button>
          {ways.map(([how, name]) => <button type="button" key={how} class={'m-go' + (how === 'members' ? '' : ' off')} data-how={how} onClick={() => pick(how)}>
            <span>{name}</span>{how === 'push' && <small>「{chosen.name}」</small>}
          </button>)}
        </div>
      </>}
    </Stage>
  );
}

// ── 제작 예산 + 품의 도장 ─────────────────────────────
function Stamped({ stamp, close }: { stamp: { kind: StampKind; lines: string[] }; close: () => void }) {
  return (
    <Stage room label="콘셉트 회의" kind="stamp" attrs={{ 'data-step': 'stamp', 'data-stamp': stamp.kind }} bg={office('linear-gradient(#1a0f3ac4, #120c24e0)')}>
      <div class="bd-ceo"><Half id="ceo" z={1.45} x={54} y={42} /></div>
      <i class="cf-fade" aria-hidden="true" />
      <div class="bd-stamp"><Stamp kind={stamp.kind}>{W.stamp[stamp.kind]}</Stamp></div>
      <div class="bd-memo">{stamp.lines.map((l, i) => <p key={i}>{say(l)}</p>)}</div>
      <button type="button" class="m-go cf-next" data-next onClick={close}>{W.next}</button>
    </Stage>
  );
}

function Budget({ s, v, run, err, setErr, stamped }: { s: GameState; v: ConceptMeetingView; run: Run; err: string | null; setErr: (e: string | null) => void; stamped: (x: { kind: StampKind; lines: string[] }) => void }) {
  const b = budgetView(s, R)!;
  const mt = s.team!.meeting!;
  const want = mt.extraWanted ? v.cards.find((c) => c.extra) : undefined;
  const [pick, setPick] = useState<BudgetLevel>(want ? 'big' : 'basic');
  const cur = b.levels.find((l) => l.id === pick && !l.held && !l.locked) ? pick : 'basic';
  const lv = b.levels.find((l) => l.id === cur)!;
  const send = () => run((x) => {
    const before = x.team!.meeting!.lines.length;
    const e = act.team.budget(x, cur);
    setErr(e);
    if (e || cur === 'basic') return;
    const m = x.team!.meeting!;
    const lines = m.lines.slice(before);
    const kind: StampKind = m.budgetHeld ? 'hold' : m.budget?.level === cur ? 'ok' : 'no';
    stamped({ kind, lines: m.budgetHeld ? [m.budgetHeld.line, ...lines] : lines });
  });
  return (
    <Stage room label="콘셉트 회의" kind="budget" attrs={{ 'data-step': 'budget' }} bg={office('linear-gradient(0deg, #120c24 6%, #120c2400 46%), linear-gradient(90deg, #120c24c0, #120c2400 78%), linear-gradient(#1a0f3ab8, #1a0f3ab8)')}>
      <div class="bd-ceo"><Half id="ceo" z={1.45} x={54} y={42} /></div>
      <i class="cf-fade" aria-hidden="true" />
      <div class="bd-head">
        <h2>{BUDGET_TEXT.ui.head}</h2>
        <p>{want ? `${want.name} · ${BUDGET_TEXT.ui.extraTag}` : b.intro}</p>
      </div>
      <div class="bd-cards">
        {b.levels.map((l, i) => (
          <button key={l.id} type="button" class={`bd-card at${i}` + (l.id === cur ? ' on' : '')} data-level={l.id} aria-pressed={l.id === cur} disabled={l.held || l.locked} onClick={() => setPick(l.id)}>
            <b>{l.name}</b>
            <span class="bd-cost">{l.cost}</span>
            <small>{l.what}</small>
            {l.locked && l.lockWhy && <small data-lock>{l.lockWhy}</small>}
            {l.held && <small>{W.stamp.hold}</small>}
          </button>
        ))}
      </div>
      <div class="bd-note">
        {b.lines.slice(-2).map((l, i) => <p key={i}>{say(l)}</p>)}
        {b.held && <p class="held" role="status">{b.held} {BUDGET_TEXT.ui.hold}</p>}
        <p>{b.reportHint}</p>
        {err && <p class="held" role="alert">{err}</p>}
      </div>
      <button type="button" class="m-go tm-ok bd-go" data-go onClick={send}>{lv.approval ? b.sendLabel : '기본 예산 확정'}</button>
    </Stage>
  );
}

// ── ③ 타이틀(세 쪽 사선) ─────────────────────────────
function Titles({ s, v, call, err, aim }: { s: GameState; v: ConceptMeetingView; call: Call; err: string | null; aim: AimUi }) {
  const [on, set] = useState(0);
  const mt = s.team!.meeting!;
  const ab = mt.board && mt.chosen ? (mt.how === 'push' && !mt.board.rejected && mt.chosen === mt.pushed ? mt.board.drafts[mt.chosen] : undefined) ?? mt.board.originals[mt.chosen] : undefined;
  const t = v.titles[on]!;
  return (
    <Stage room label="콘셉트 회의" kind="title" attrs={{ 'data-step': 'title' }} bg={`linear-gradient(0deg, #120c24 8%, #120c2400 60%), linear-gradient(#22144ae6, #180f36b8), ${art(ROOM.art.stage)} 50% 34% / cover`}>
      <Posters on={on} pick={set} sides={v.titles.map((x) => ({ id: x.id, name: x.name, who: POSTER[x.id]!.who!, bg: POSTER[x.id]!.bg }))} />
      <div class="mr-panel" data-on={t.id}>
        <div class="po-text">
          <p class="cc-kicker">{ab ? `〈${ab.name}〉　${summary(ab)}` : v.chosen}</p>
          {v.lines.filter((l) => l.startsWith('대표:')).slice(0, 1).map((l, i) => <p key={i} class="po-ceo">{l}</p>)}
          <h2>{t.name}</h2>
          <p class="sp-line">{t.line}</p>
          {err && <p class="sp-warn" role="alert">{err}</p>}
        </div>
        {aim.chip}
        <button type="button" class="m-go" data-title={t.id} onClick={() => call((x) => act.team.title(x, t.id))}>타이틀곡 선택</button>
      </div>
      {aim.sheet}
    </Stage>
  );
}

// ── ④ 결과 · 공개 일정 ───────────────────────────────
const releaseLabels: Record<string, string> = { concept_photo: '콘셉트 포토', tracklist: '트랙리스트', teaser: '영상 티저', mv: '뮤직비디오' };

/** 새 화풍 얼굴이 있는 첫 팀은 둥근 그림, 그 밖은 도트 얼굴 */
const Face = ({ id }: { id: string }) => (['T01', 'T02', 'T03', 'T20'].includes(id)
  ? <img class="jk-face" src={portraitUrl(`art/link-team/${id}.webp`)} alt="" /> : <PxFace id={id} />);

function Done({ s, v, run, comeback }: { s: GameState; v: ConceptMeetingView; run: Run; comeback: number }) {
  const [sheet, setSheet] = useState(false);
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState<TeaserStep | null>(null);
  const [notice, setNotice] = useState('');
  const scene = useTeaserScene(s, run, comeback, {});
  const mt = s.team!.meeting!;
  const plan = s.teasers?.[String(comeback)];
  const production = s.producing?.[String(comeback)];
  const parts = production?.tracks.find((t) => t.kind === 'title')?.parts;
  const album = approvedAlbum(mt);
  const cover = album ? look(album) : visuals.find((x) => x.family === mt.chosen)!;
  const title = v.titles.find((t) => t.id === mt.title)?.name ?? '';
  const move = (step: TeaserStep, day: number) => run((st) => {
    const error = setTeaserDay(st, comeback, step, day, R);
    setNotice(error ? '공개 순서와 날짜를 확인해 주세요.' : releaseLabels[step] + ' · DAY ' + (day + 1) + '에 공개할 예정이에요.');
  });
  const status = notice || (!plan ? '공개 일정을 잡을 수 있는 날짜가 부족해요.' : plan.items.some((it, i) => it.day === plan.items[i - 1]?.day) ? '트랙리스트와 영상 티저를 같은 날 공개해요.' : '');
  return (
    <Stage room="fixed" label="콘셉트 회의" kind="jacket" attrs={{ 'data-step': 'done' }} bg={glow(cover)}>
      <Jacket v={cover}><b class="jk-name">{album?.name ?? v.chosen}</b></Jacket>
      <div class="jk-side">
        <p class="jk-sub">{album ? [album.visual, album.theme, album.sound].join(' · ') : v.chosen}</p>
        <h2 class="jk-title">{W.titleSong} {title}</h2>
        {parts && <button type="button" class="jk-parts" data-parts aria-label={W.parts} onClick={() => setSheet(true)}>
          {s.members.map((m) => <span key={m.id} class="jk-part" data-member={m.id} style={{ '--c': color(m.id) } as never}>
            <Face id={m.id} /><span>{m.name}</span><i aria-hidden="true"><i style={{ width: `${Math.min(100, (parts[m.id] ?? 0) * 3)}%` }} /></i><em>{parts[m.id] ?? 0}%</em>
          </span>)}
        </button>}
        {plan && <div class="jk-line" style={{ gridTemplateColumns: `repeat(${plan.items.length}, minmax(0, 1fr))` }}>
          {plan.items.map((item) => (
            <div key={item.step} class="jk-day" data-release={item.step}>
              <button type="button" class="jk-date" disabled={item.published} aria-expanded={item.published ? undefined : open === item.step} onClick={() => setOpen(open === item.step ? null : item.step)}>
                <b>{releaseLabels[item.step]}</b><i aria-hidden="true" />
                <span>DAY {(item.publishedDay ?? item.day) + 1}</span>
              </button>
              {item.published ? <small>공개 완료</small> : open === item.step && <span class="jk-move">{[-1, 1].map((delta) => {
                const day = item.day + delta;
                const label = releaseLabels[item.step] + (delta < 0 ? ' 하루 앞당기기' : ' 하루 미루기');
                const blocked = day < s.day || checkTeaserPlan({ ...plan, items: plan.items.map((t) => (t === item ? { ...t, day } : t)) }, R).length > 0;
                return <button type="button" key={delta} aria-label={label} disabled={blocked} onClick={() => move(item.step, day)}>{delta < 0 ? '−' : '+'}</button>;
              })}</span>}
            </div>
          ))}
        </div>}
        <p class="jk-status" role="status">{status}</p>
        <div class="jk-foot">
          {scene.chip}
          <button type="button" class="m-go jk-go" data-close-meeting onClick={() => run((x) => act.team.close(x))}>회의 마치기</button>
        </div>
      </div>
      {scene.sheet}
      {sheet && <div class="dn-sheet" data-sheet="parts">
        <button type="button" class="m-chip dn-close" data-close disabled={editing} onClick={() => setSheet(false)}>{editing ? '파트 편집을 마쳐 주세요' : W.close}</button>
        <PartEditor s={s} comeback={comeback} run={run} onEdit={setEditing} />
      </div>}
    </Stage>
  );
}

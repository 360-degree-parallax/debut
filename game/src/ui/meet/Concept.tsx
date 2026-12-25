// 컴백 콘셉트 회의(DEC-218): ① 센터(노래 줄) → ② 콘셉트(시안 YA3x, 뜻이 갈리면 YB3x) → 제작 예산 + 품의 도장 → ③ 타이틀(사선) → ④ 결과 · 공개 일정.
// 숨김 값(결재 확률 · 신임 · 대표 성향 · 맞음)은 쓰지 않음.
import { ceoImg } from '../ceo-art';
import { memberImg, FILL } from '../member-art';
import { useState } from 'preact/hooks';
import { budgetView, type BudgetLevel } from '../../core/budget';
import { BUDGET_TEXT } from '../../core/budget-state';
import { conceptMeetingView, type ConceptMeetingView } from '../../core/concept';
import { changed, fields, look, matches, sounds, summary, themes, visuals, type Album } from '../../core/album-board';
import { conceptDef } from '../../core/team';
import { conceptHint } from '../../core/hint';
import { checkTeaserPlan, setTeaserDay, type TeaserStep } from '../../core/teaser-plan';
import type { GameState } from '../../core/model';
import { FW } from '../../core/firstweek';
import { act, R } from '../../game';
import { Fx } from '../Fx';
import { portraitUrl } from '../Face';
import { memberColor } from '../vn-logic';
import { bust } from './bust';
import { PartEditor } from '../ReleaseDesk';
import { Stamp, type StampKind } from '../Stamp';
import { Lineup } from './Lineup';
import { Split } from './Split';
import { ROOM, Stage, W, art, low, px, top } from './Stage';

type Run = (f: (s: GameState) => unknown) => void;
type Call = (f: (x: GameState) => string | null) => void;
const artOf = ROOM.art.concept as Record<string, string>;
const titleArt = ROOM.art.title as Record<string, string>;
/** 대사 앞 이름표가 겹친 옛 글 정리(대표: 대표: …) */
const say = (l: string) => l.replace(/^(대표: )+/, '대표: ');
const color = (id: string) => memberColor(id)?.bg ?? '#b794ff';
const scrim = (url: string, pos = '50% 26%') => `linear-gradient(90deg, #120c24c8, transparent 58%), linear-gradient(transparent 44%, #120c24f4 94%), ${art(url)} ${pos} / cover`;
const booth = () => `linear-gradient(#120c24d0, #120c24ea), ${art(ROOM.art.booth)} center / cover`;
const labels = { theme: '테마', visual: '이미지', sound: '음악' };
const choices = { theme: themes, visual: visuals.map((v) => v.visual), sound: Object.keys(sounds) };
const Face = ({ id }: { id: string }) => <span class="cc-face" style={{ '--c': color(id) } as never}><img {...memberImg(portraitUrl(bust(id)), 'face', { style: FILL })} alt="" /></span>;

/** 뜻이 갈림(대표 · 멤버 다수 · 수정안): 세 갈래 장면으로. */
interface Clash { card: string; result?: string[] }

export function ConceptMeeting({ s, run }: { s: GameState; run: Run }) {
  const v = conceptMeetingView(s);
  const [err, setErr] = useState<string | null>(null);
  const [clash, setClash] = useState<Clash | null>(null);
  const [stamp, setStamp] = useState<{ kind: StampKind; lines: string[] } | null>(null);
  if (!v) return null;
  const call: Call = (f) => run((x) => setErr(f(x)));
  const mt = s.team!.meeting!;
  if (clash) return <Conflict s={s} v={v} run={run} clash={clash} set={setClash} err={err} setErr={setErr} />;
  if (stamp) return <Stamped stamp={stamp} close={() => setStamp(null)} />;
  if (v.step === 'center') return (
    <Lineup s={s} mode="center" kind="concept-center" label="콘셉트 회의" attrs={{ 'data-step': 'center' }} err={err} ok="센터 확정"
      say={`${FW.roles.ceo}　센터는 곡마다 다시 정한다.${v.center ? ` 지금 센터는 ${v.center}.` : ''}`}
      note="내려간 멤버는 서운해하고, 올라간 멤버는 부담을 느낀다."
      submit={(r) => call((x) => act.team.center(x, r.center!, r.redo ? r.parts : null))} />
  );
  if (v.step === 'concept') return <Cards s={s} v={v} call={call} err={err} clash={(card) => { setErr(null); setClash({ card }); }} />;
  if (v.step === 'budget') return <Budget s={s} v={v} run={run} err={err} setErr={setErr} stamped={setStamp} />;
  if (v.step === 'title') return <Titles s={s} v={v} call={call} err={err} />;
  return <Done s={s} v={v} run={run} comeback={mt.comeback} />;
}

// ── ② 콘셉트 ─────────────────────────────────────────
function Cards({ s, v, call, err, clash }: { s: GameState; v: ConceptMeetingView; call: Call; err: string | null; clash: (card: string) => void }) {
  const mt = s.team!.meeting!;
  const b = mt.board;
  const shown = v.cards.filter((c) => !(c.extra && v.extraClosed));
  const [picked, setPicked] = useState(() => (b && shown.some((c) => c.id === b.active) ? b.active : (shown.find((c) => c.recommended) ?? shown[0]!).id));
  const [sheet, setSheet] = useState<'records' | 'edit' | null>(null);
  const [menu, setMenu] = useState(false);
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
  const four = shown.length > 3;
  const thumb = four ? { w: 136, x: [34, 177, 320, 463], y: [312, 320, 314, 322], r: [-3, 1, 3, -1] } : { w: 156, x: [40, 208, 376], y: [312, 320, 314], r: [-4, 1, 4] };
  const look_ = saved ? look(saved) : null;
  const picture = artOf[look_?.family ?? id] ?? artOf[id]!;
  return (
    <Stage label="콘셉트 회의" kind="concept" attrs={{ 'data-step': 'concept', 'data-card': id }} bg={scrim(picture)}>
      <div class="cc-head" style={{ ...top(38, 26, 560) }}>
        {saved && <span class="cc-kicker">〈{saved.name}〉　{saved.visual}</span>}
        <h2 class="cc-title">{card.name}</h2>
        <p class="cc-desc">{card.song}</p>
        <p class="cc-mood">{card.mood.map((m) => <span key={m}>{m}</span>)}
          {card.ceo && <span class="cc-tag">대표가 미는 카드</span>}
          {card.recommended && <span class="cc-tag">{v.recommendText}</span>}
          {card.extra && <span class="cc-tag">{BUDGET_TEXT.ui.extraTag}</span>}
          <span class="cc-danger">위험: {card.risk}</span>
        </p>
        {locked && <p class="cc-risk" data-lock>{budgetLock(s)}</p>}
        {err && <p class="cc-risk" role="alert">{err}</p>}
      </div>
      <div class="cc-side" style={top(560, 14, 400)}>
        {menu && <>
          {b && <button type="button" class="m-chip" data-edit onClick={() => { setMenu(false); setSheet('edit'); }}>수정하기</button>}
          <button type="button" class="m-chip" data-records onClick={() => { setMenu(false); setSheet('records'); }}>{W.records}</button>
        </>}
        <button type="button" class="m-chip cc-menu" data-menu aria-label={W.menu} aria-expanded={menu} onClick={() => setMenu(!menu)}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 6h14M5 12h14M5 18h9" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none" /></svg>
        </button>
      </div>
      {shown.map((c, n) => {
        const a = b?.drafts[c.id] ?? b?.originals[c.id];
        return (
          <button key={c.id} type="button" class={'cc-thumb' + (c.id === id ? ' on' : '')} data-card={c.id} aria-pressed={c.id === id}
            style={{ ...low(thumb.x[n]!, thumb.y[n]!, 112, thumb.w), height: px(112), transform: `rotate(${thumb.r[n]}deg)`, backgroundImage: `linear-gradient(transparent 50%, #120c24e8), ${art(artOf[a ? look(a).family : c.id]!)}` }}
            onClick={() => select(c.id)}>{c.extra && <small aria-hidden="true">＋</small>}<span>{c.name}</span></button>
        );
      })}
      {card.wantedIds.length > 0 && <div class="cc-want" style={low(four ? 604 : 540, 346, 90, 140)}>
        <span class="cc-faces">{card.wantedIds.map((m) => <Face key={m} id={m} />)}</span>{W.want}
      </div>}
      <button type="button" class="m-go" data-go style={low(752, 376, 56, 210)} disabled={locked} onClick={go}>{W.confirm}</button>
      {sheet === 'records' && <Records s={s} v={v} card={card} close={() => setSheet(null)} />}
      {sheet === 'edit' && b && base && saved && <Editor key={id} letter={String.fromCharCode(65 + i)} base={base} saved={saved} close={() => setSheet(null)}
        save={(a) => call((x) => { const e = act.team.editAlbum(x, id, a); if (!e) setSheet(null); return e; })} err={err} />}
    </Stage>
  );
}
const budgetLock = (s: GameState): string | null => {
  const view = budgetView({ ...s, team: { ...s.team!, meeting: { ...s.team!.meeting!, step: 'budget' } } }, R);
  return view?.levels.find((l) => l.id === 'big')?.lockWhy ?? null;
};

/** 의상 · 음악 · 지난 앨범 비교 · 근거 · 단톡 · 회의 기록(옛 기획안 판의 글 그대로). */
function Records({ s, v, card, close }: { s: GameState; v: ConceptMeetingView; card: ConceptMeetingView['cards'][number]; close: () => void }) {
  const mt = s.team!.meeting!;
  const b = mt.board;
  const base = b?.originals[card.id];
  const a = b?.drafts[card.id] ?? base;
  const visual = a ? look(a) : null;
  const field = a && base ? changed(a, base)[0] : undefined;
  const previous = s.team?.plans.at(-1)?.album;
  const rec = v.cards.findIndex((c) => c.recommended);
  return (
    <div class="dn-sheet" data-sheet="records">
      <button type="button" class="m-chip dn-close" data-close onClick={close}>{W.close}</button>
      <h3>회의 기록과 멤버 의견</h3>
      {a && visual && <>
        <p><b>{summary(a)}</b></p>
        {card.id === b!.evidence && visual.family === card.id && <p>최근 PULSE 반응을 제안 근거로 첨부해요.</p>}
        {field && <p>{labels[field]} 수정　{base![field]} → {a[field]}</p>}
        <p>{a.theme !== visual.theme && field !== 'visual' ? a.theme + ' 테마로 장면 재구성 예정' : visual.scene}</p>
        <p>착장　{visual.outfit}</p>
        <p>사운드　{sounds[a.sound]}</p>
        <p>확인　{matches(a) ? conceptDef(visual.family)!.risk : '음악과 동선이 잘 맞는지 편곡 회의에서 한 번 더 확인해야 해요.'}</p>
        {previous && <p>전작 〈{previous.name}〉와 {previous.visual === a.visual ? '같은 이미지예요.' : '이미지가 달라요.'}</p>}
        <p>{base!.visual} 원안 선호　{[card.ceo ? '대표' : '', ...card.wantedBy].filter(Boolean).join(' · ') || '아직 없음'}</p>
        <p>다른 원안으로 결정되면 수정 내용은 적용되지 않아요.</p>
      </>}
      {rec >= 0 && <p>{v.cards[rec]!.name} · {v.recommendText}</p>}
      {v.selfSongs.map((l, i) => <p key={'self' + i}>{l}</p>)}
      {v.lines.map((l, i) => <p key={'l' + i}>{say(l)}</p>)}
      {v.chat.map((l, i) => <p key={'c' + i}>{l.who && <b>{l.who}　</b>}{l.text}</p>)}
      <p>마지막은 대표가 정한다.</p>
    </div>
  );
}

function Editor({ letter, base, saved, save, close, err }: { letter: string; base: Album; saved: Album; save: (a: Album) => void; close: () => void; err: string | null }) {
  const [edit, set] = useState<Album>({ ...saved });
  const field = changed(edit, base)[0];
  return (
    <div class="dn-sheet" data-sheet="edit">
      <div class="ab-editor">
        <h3>{letter}안 수정</h3>
        <p>원안　{summary(base)}</p>
        <label>앨범명<input value={edit.name} onInput={(e) => set({ ...edit, name: e.currentTarget.value })} /></label>
        <p>앨범명은 24자까지, 아래 세 항목은 하나만 바꿀 수 있어요.</p>
        {fields.map((k) => <label key={k}>{labels[k]}
          <select disabled={!!field && field !== k} value={edit[k]} onChange={(e) => set({ ...edit, [k]: e.currentTarget.value })}>
            {choices[k].map((o) => <option key={o} value={o}>{o}</option>)}
          </select></label>)}
        {err && <p role="alert">{err}</p>}
        <div class="rd-row">
          <button type="button" data-reset onClick={() => set({ ...base })}>원안 불러오기</button>
          <button type="button" data-cancel onClick={close}>취소</button>
          <button type="button" data-save onClick={() => save(edit)}>수정 저장</button>
        </div>
      </div>
    </div>
  );
}

// ── ②' 뜻이 갈릴 때(YB3x) ─────────────────────────────
function Conflict({ s, v, run, clash, set, err, setErr }: { s: GameState; v: ConceptMeetingView; run: Run; clash: Clash; set: (c: Clash | null) => void; err: string | null; setErr: (e: string | null) => void }) {
  const mt = s.team!.meeting ?? null;
  const chosen = v.cards.find((c) => c.id === clash.card)!;
  const ceo = v.cards.find((c) => c.ceo)!;
  const other = ceo.id !== chosen.id ? ceo : v.cards.find((c) => c.id === v.membersPickId && c.id !== chosen.id) ?? null;
  const ab = (id: string) => mt?.board?.drafts[id] ?? mt?.board?.originals[id];
  const picture = (id: string) => artOf[ab(id) ? look(ab(id)!).family : id]!;
  // 말하는 멤버: 내 카드를 원하는 사람(없으면 멤버 다수 카드를 원하는 사람)
  const draft = mt?.board?.drafts[clash.card];
  const revised = !!draft && draft.visual !== mt?.board?.originals[clash.card]?.visual;
  const canPush = revised || (clash.card !== mt?.ceoPick && clash.card !== v.membersPickId);
  const ways = [['ceo', W.ceoWay], ['members', '멤버 뜻 전하기'], ...(canPush ? [['push', W.mine]] as const : [])] as const;
  const fan = chosen.wantedIds[0] ?? v.cards.find((c) => c.id === v.membersPickId)?.wantedIds[0] ?? s.members[0]!.id;
  const back = s.members.find((m) => m.id !== fan && !chosen.wantedIds.includes(m.id))?.id ?? s.members.find((m) => m.id !== fan)?.id;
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
  const card = (c: ConceptMeetingView['cards'][number], x: number, y: number, w: number, h: number, rot: number, on: boolean, pos: string) => (
    <div class={'cf-card' + (on ? ' on' : '')} style={{ ...top(x, y, w, h), transform: `rotate(${rot}deg)`, backgroundImage: `linear-gradient(transparent 55%, #120c24f0), ${art(picture(c.id))}`, backgroundPosition: pos, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center', paddingBottom: px(10), borderRadius: px(16), backgroundSize: 'cover', boxShadow: on ? '0 0 0 2.6px var(--fl-mint), 0 0 30px #bafffc80' : '0 0 0 2px #ffffff60', fontWeight: 800, fontSize: `max(16.5px, ${px(on ? 24 : 22)})` }}>{c.name}</div>
  );
  return (
    <Stage label="콘셉트 회의" kind="conflict" attrs={{ 'data-step': 'conflict' }} bg={`linear-gradient(#1a0f3a90, #120c24d8), ${art(ROOM.art.office)} 92% 50% / cover`}>
      <img class="cf-art" alt={FW.roles.ceo} {...ceoImg('talk', 1.28, { ...top(-104, 116, 440, 344), filter: 'drop-shadow(0 0 34px #7142ca90)' })} />
      <img class="cf-art" src={memberImg(portraitUrl(bust(fan)), 'chest').src} alt="" style={{ ...top(700, 120, 340, 340), ...memberImg(portraitUrl(bust(fan)), 'chest').style }} />
      {back && <img class="cf-art" src={memberImg(portraitUrl(bust(back)), 'chest').src} alt="" style={{ ...top(604, 180, 280, 280), filter: 'brightness(.92)', ...memberImg(portraitUrl(bust(back)), 'chest').style }} />}
      {other ? card(other, 292, 50, 200, 236, -5, false, '50% 40%') : null}
      {card(chosen, other ? 478 : 385, 32, 220, 260, 3, true, '76% 30%')}
      <div class="cf-fade" style={{ position: 'absolute', height: px(139) }} />
      {done ? <>
        <div class="cf-say on" style={top(58, 34, 230)} data-result>{done.map((l, i) => <p key={i}>{say(l)}</p>)}</div>
        <button type="button" class="m-go" data-next style={low(752, 378, 56, 210)} onClick={() => set(null)}>{W.next}</button>
      </> : <>
        <div class="cf-say" style={top(58, 34, 204)}><b>{FW.roles.ceo}</b>{ceoSays}</div>
        <div class="cf-say" style={top(752, 40, 212)}><b>{s.members.find((m) => m.id === fan)?.name}</b>{fanSays}</div>
        <button type="button" class="m-chip" data-back style={low(40, 392, 30)} onClick={() => set(null)}>{W.back}</button>
        <div class="cf-ways" style={low(112, 366, 80, 852)}>
          {ways.map(([how, name]) => <button type="button" key={how} class={'m-go' + (how === 'members' ? '' : ' off')} data-how={how} onClick={() => pick(how)}>
            <span>{name}</span><Fx text={conceptHint(s, how, how === 'push' ? clash.card : null, R)} />
          </button>)}
        </div>
        {err && <p class="ln-miss err" role="alert" style={low(300, 290, 26, 400)}>{err}</p>}
      </>}
    </Stage>
  );
}

// ── 제작 예산 + 품의 도장 ─────────────────────────────
function Stamped({ stamp, close }: { stamp: { kind: StampKind; lines: string[] }; close: () => void }) {
  return (
    <Stage label="콘셉트 회의" kind="stamp" attrs={{ 'data-step': 'stamp', 'data-stamp': stamp.kind }} bg={`linear-gradient(#120c24a0, #120c24f0), ${art(ROOM.art.office)} 92% 50% / cover`}>
      <img class="cf-art" alt={FW.roles.ceo} {...ceoImg('talk', 1.28, top(530, 56, 516, 403))} />
      <div style={top(180, 92, 140, 140)}><Stamp kind={stamp.kind}>{W.stamp[stamp.kind]}</Stamp></div>
      <div class="cf-fade" style={{ position: 'absolute', height: px(159) }} />
      <div class="bd-memo" style={low(60, 290, 150, 640)}>{stamp.lines.map((l, i) => <p key={i}>{say(l)}</p>)}</div>
      <button type="button" class="m-go" data-next style={low(752, 390, 56, 210)} onClick={close}>{W.next}</button>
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
  const picture = artOf[mt.chosen ?? want?.id ?? mt.ceoPick] ?? artOf[mt.ceoPick]!;
  return (
    <Stage label="콘셉트 회의" kind="budget" attrs={{ 'data-step': 'budget' }} bg={`linear-gradient(#120c24c0, #120c24f4), ${art(picture)} 50% 30% / cover`}>
      <div class="bd-head" style={top(40, 18, 913)}>
        <h2>{BUDGET_TEXT.ui.head}</h2>
        <p>{want ? `${want.name} · ${BUDGET_TEXT.ui.extraTag}` : b.intro}</p>
      </div>
      {b.levels.map((l, i) => (
        <button key={l.id} type="button" class={'bd-card' + (l.id === cur ? ' on' : '')} data-level={l.id} aria-pressed={l.id === cur} disabled={l.held || l.locked}
          style={top(82 + i * 284, 104, 260, 208)} onClick={() => setPick(l.id)}>
          <b>{l.name}</b>
          <span class="bd-cost">{l.cost}</span>
          <small>{l.what}</small>
          {l.locked && l.lockWhy && <small data-lock>{l.lockWhy}</small>}
          {l.held && <small>{W.stamp.hold}</small>}
        </button>
      ))}
      <div class="bd-note" style={low(40, 322, 122, 670)}>
        {b.lines.slice(-2).map((l, i) => <p key={i}>{say(l)}</p>)}
        {b.held && <p class="held" role="status">{b.held} {BUDGET_TEXT.ui.hold}</p>}
        <p>{b.reportHint}</p>
        {err && <p class="held" role="alert">{err}</p>}
      </div>
      <button type="button" class="m-go tm-ok" data-go style={low(736, 376, 56, 224)} onClick={send}>{lv.approval ? b.sendLabel : '기본 예산 확정'}</button>
    </Stage>
  );
}

// ── ③ 타이틀(세 쪽 사선) ─────────────────────────────
function Titles({ s, v, call, err }: { s: GameState; v: ConceptMeetingView; call: Call; err: string | null }) {
  const [on, set] = useState(0);
  const mt = s.team!.meeting!;
  const ab = mt.board && mt.chosen ? (mt.how === 'push' && !mt.board.rejected && mt.chosen === mt.pushed ? mt.board.drafts[mt.chosen] : undefined) ?? mt.board.originals[mt.chosen] : undefined;
  const t = v.titles[on]!;
  return (
    <Stage label="콘셉트 회의" kind="title" attrs={{ 'data-step': 'title' }} full={
      <Split on={on} pick={set} sides={v.titles.map((x) => ({
        id: x.id, name: x.name, art: titleArt[x.id]!,
        big: <><h2>{x.name}</h2><p class="sp-line">{x.line}</p></>,
        small: <><h3>{x.name}</h3></>,
      }))} />}>
      <div class="cc-head" style={top(38, 14, 700)}>
        <span class="cc-kicker">{ab ? `〈${ab.name}〉　${summary(ab)}` : v.chosen}</span>
        {v.lines.filter((l) => l.startsWith('대표:')).slice(0, 1).map((l, i) => <p key={i} class="cc-risk" style={{ color: '#fff' }}>{l}</p>)}
        {err && <p class="cc-risk" role="alert">{err}</p>}
      </div>
      <button type="button" class="m-go" data-title={t.id} style={low(752, 390, 56, 210)} onClick={() => call((x) => act.team.title(x, t.id))}>타이틀곡 선택</button>
    </Stage>
  );
}

// ── ④ 결과 · 공개 일정 ───────────────────────────────
const releaseLabels: Record<string, string> = { concept_photo: '콘셉트 포토', tracklist: '트랙리스트', teaser: '영상 티저', mv: '뮤직비디오' };

function Done({ s, v, run, comeback }: { s: GameState; v: ConceptMeetingView; run: Run; comeback: number }) {
  const [sheet, setSheet] = useState(false);
  const [editing, setEditing] = useState(false);
  const [log, setLog] = useState(false);
  const [notice, setNotice] = useState('');
  const mt = s.team!.meeting!;
  const plan = s.teasers?.[String(comeback)];
  const production = s.producing?.[String(comeback)];
  const move = (step: TeaserStep, day: number) => run((st) => {
    const error = setTeaserDay(st, comeback, step, day, R);
    setNotice(error ? '공개 순서와 날짜를 확인해 주세요.' : releaseLabels[step] + ' · DAY ' + (day + 1) + '에 공개할 예정이에요.');
  });
  return (
    <Stage label="콘셉트 회의" kind="done" attrs={{ 'data-step': 'done' }} bg={scrim(artOf[mt.chosen!] ?? artOf[mt.ceoPick]!)}>
      <div class="dn-panel" style={top(24, 14, 945)}>
        <h2 class="cc-title" style={{ fontSize: `max(20px, ${px(34)})` }}>회의 결과</h2>
        <p class="dn-line">{say(v.lines.at(-1) ?? '')}</p>
        <button type="button" class="m-chip" data-records onClick={() => setLog(true)}>{W.records}</button>
      </div>
      <div class="dn-panel" style={top(24, 200, 945, 184)} aria-hidden="true" />
      {plan && <>
        <p class="cc-kicker" style={top(40, 204, 600)}>공개 계획 · 컴백 DAY {comeback + 1}</p>
        <div class="dn-dots" style={top(38, 240, 917, 142)}>
          {plan.items.map((item) => (
            <div key={item.step} class="dn-dot" data-release={item.step}>
              <b>{releaseLabels[item.step]}</b><i />
              <span>DAY {(item.publishedDay ?? item.day) + 1}</span>
              {item.published ? <span>공개 완료</span> : <span class="dn-move">{[-1, 1].map((delta) => {
                const day = item.day + delta;
                const label = releaseLabels[item.step] + (delta < 0 ? ' 하루 앞당기기' : ' 하루 미루기');
                const blocked = day < s.day || checkTeaserPlan({ ...plan, items: plan.items.map((t) => (t === item ? { ...t, day } : t)) }, R).length > 0;
                return <button type="button" key={delta} aria-label={label} disabled={blocked} onClick={() => move(item.step, day)}>{delta < 0 ? '−' : '+'}</button>;
              })}</span>}
            </div>
          ))}
        </div>
      </>}
      <p class="dn-status" role="status" style={low(250, 396, 40, 440)}>{notice || (!plan ? '공개 일정을 잡을 수 있는 날짜가 부족해요.' : plan.items.some((it, i) => it.day === plan.items[i - 1]?.day) ? '트랙리스트와 영상 티저를 같은 날 공개해요.' : '')}</p>
      {production && <button type="button" class="m-go off" data-parts style={low(38, 388, 50, 190)} onClick={() => setSheet(true)}>{W.parts}</button>}
      <button type="button" class="m-go tm-ok" data-close-meeting style={low(752, 388, 50, 210)} onClick={() => run((x) => act.team.close(x))}>회의 마치기</button>
      {log && <div class="dn-sheet" data-sheet="records">
        <button type="button" class="m-chip dn-close" data-close onClick={() => setLog(false)}>{W.close}</button>
        <h3>{W.records}</h3>
        <ul>{v.lines.map((l, i) => <li key={i}><p>{say(l)}</p></li>)}</ul>
      </div>}
      {sheet && <div class="dn-sheet" data-sheet="parts">
        <button type="button" class="m-chip dn-close" data-close disabled={editing} onClick={() => setSheet(false)}>{editing ? '파트 편집을 마쳐 주세요' : W.close}</button>
        <PartEditor s={s} comeback={comeback} run={run} onEdit={setEditing} />
      </div>}
    </Stage>
  );
}

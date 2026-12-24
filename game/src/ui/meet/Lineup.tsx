// 노래 한 줄에 사람 세우기(시안 YC2x): 역할 회의 · 데뷔곡 파트 · 컴백 센터가 같이 씀. 규칙은 엔진 것 그대로.
import { memberImg } from '../member-art';
import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { GameState } from '../../core/model';
import type { PartRank } from '../../core/profile';
import { CONCEPT_DATA, PART_AXES, centerId, partsOf, roleHints, type PartAxis } from '../../core/team';
import { SONG_TEXT, type PartDraft } from '../../core/song';
import { SKILL_LABEL } from '../../core/labels';
import { skillDetail } from '../practice-result';
import { Grade } from '../pixel';
import { memberColor } from '../vn-logic';
import { bust } from './bust';
import { portraitUrl } from '../Face';
import { render } from '../../text/josa';
import { R } from '../../game';
import { ROOM, Stage, W, art, low, top } from './Stage';
import { Wave } from './Split';

type Parts = Record<PartAxis, Record<string, PartRank>>;
type Song = 'firstVerse' | 'ending' | 'extra';
export type SlotKey = Song | PartAxis;
export interface LineupResult { leader: string | null; center: string | null; parts: Parts; song: PartDraft; redo: boolean }

export interface LineupProps {
  s: GameState;
  /** role = 역할 회의 · parts = 데뷔곡 파트만 · center = 컴백 센터 */
  mode: 'role' | 'parts' | 'center';
  /** 데뷔곡 칸(첫 소절 · 엔딩 · 화음)이 있는가 */
  song?: { needsExtra: boolean; recommend: PartDraft | null; title: string };
  label: string;
  say: string;
  ok: string;
  note?: string;
  err: string | null;
  submit: (r: LineupResult) => void;
  attrs: Record<string, string>;
  kind: string;
}

const SONG_KEYS: Song[] = ['firstVerse', 'ending', 'extra'];
const isSong = (k: SlotKey): k is Song => (SONG_KEYS as string[]).includes(k);
const HINT: Record<PartAxis, string> = { vocal: 'vocal', rap: 'rap', dance: 'dance' };
const SEED: Record<SlotKey, number> = { firstVerse: 1.3, rap: 2.6, vocal: 0.9, extra: 3.4, dance: 1.9, ending: 4.2 };

export function Lineup(p: LineupProps) {
  const { s, mode, song } = p;
  const color = (id: string) => memberColor(id)?.bg ?? '#b794ff';
  const nameOf = (id: string | null | undefined) => s.members.find((m) => m.id === id)?.name ?? '';
  const [parts, setParts] = useState<Parts>(() => {
    if (mode !== 'role') return partsOf(s);
    const x = {} as Parts;
    for (const ax of PART_AXES) x[ax] = Object.fromEntries(s.members.map((m) => [m.id, '서브' as PartRank]));
    return x;
  });
  const [center, setCenter] = useState<string | null>(() => (mode === 'role' ? null : centerId(s)));
  const [leader, setLeader] = useState<string | null>(null);
  const [over, setOver] = useState<Partial<PartDraft>>({});
  const [redo, setRedo] = useState(false);
  const mainOf = (ax: PartAxis) => s.members.find((m) => parts[ax]?.[m.id] === '메인')?.id ?? null;
  // 추천 = 엔진 recommendParts와 같은 규칙(지금 고른 자리 기준)
  const rec: PartDraft | null = !song ? null : mode === 'parts' ? song.recommend : (() => {
    const first = mainOf('vocal'), end = center;
    const lead = s.members.find((m) => parts.vocal[m.id] === '리드' && m.id !== end)?.id;
    return { firstVerse: first, ending: end, extra: song.needsExtra ? lead ?? s.members.find((m) => m.id !== end)?.id ?? null : null };
  })();
  const songVal = (k: Song): string | null => {
    const v = k in over ? over[k]! : rec?.[k] ?? null;
    return k === 'extra' && v && v === songVal('ending') ? null : v;
  };
  const keys: SlotKey[] = song
    ? ['firstVerse', 'rap', 'vocal', ...(song.needsExtra ? ['extra' as const] : []), 'dance', 'ending']
    : ['rap', 'vocal', 'dance'];
  const editable = (k: SlotKey) => (isSong(k) ? true : mode === 'role' || (mode === 'center' && redo));
  const who = (k: SlotKey) => (isSong(k) ? songVal(k) : mainOf(k));
  const [active, setActive] = useState<SlotKey | 'center' | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [bubble, setBubble] = useState<{ x: number; id: string; text: string } | null>(null);
  const [backing, setBacking] = useState(false);
  const label: Record<SlotKey, string> = { firstVerse: SONG_TEXT.parts.firstVerse, rap: CONCEPT_DATA.roles.axes.rap, vocal: '후렴', dance: '춤', ending: '엔딩', extra: '+화음' };
  const boxes: Partial<Record<SlotKey, [number, number]>> = !song ? { rap: [120, 210], vocal: [346, 300], dance: [662, 210] }
    : song.needsExtra ? { firstVerse: [40, 130], rap: [182, 138], vocal: [332, 186], extra: [530, 118], dance: [660, 138], ending: [810, 143] }
      : { firstVerse: [40, 130], rap: [194, 170], vocal: [368, 240], dance: [612, 150], ending: [766, 190] };
  const slotX = (k: SlotKey) => boxes[k]![0] + boxes[k]![1] / 2;

  const speak = (t: string, id: string, x: number) => setBubble({ x, id, text: render(t, { 이름: nameOf(id) }) ?? '' });
  const pickCenter = (id: string) => {
    setCenter(id);
    speak(CONCEPT_DATA.roles.centerNew, id, slotX('vocal'));
  };
  const assign = (k: SlotKey, id: string) => {
    if (!editable(k)) return;
    if (isSong(k)) {
      setOver((o) => ({ ...o, [k]: id }));
    } else {
      const old = mainOf(k);
      if (old === id) return;
      const row = { ...parts[k] };
      if (old) row[old] = '서브';
      row[id] = '메인';
      setParts({ ...parts, [k]: row });
      speak(CONCEPT_DATA.roles.partUp, id, slotX(k));
    }
    const next = keys.find((x) => x !== k && editable(x) && !who(x));
    setActive(next ?? k);
    setBacking(false);
  };
  const choose = (id: string) => {
    setSel(id);
    if (active === 'center') pickCenter(id);
    else if (active) assign(active, id);
  };
  const openSlot = (k: SlotKey) => {
    setActive(k);
    setBubble(null);
    setBacking(false);
    const cur = who(k);
    if (cur) setSel(cur);
  };
  // 끌어다 놓기: 얼굴에서 손을 떼는 곳이 자리면 거기에
  const drag = (id: string) => (e: PointerEvent) => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-slot]');
    if (!el) return;
    setSel(id);
    assign(el.dataset.slot as SlotKey, id);
  };
  const bump = (ax: PartAxis, id: string) => {
    const leads = s.members.filter((m) => parts[ax][m.id] === '리드').length;
    const cur = parts[ax][id];
    if (cur !== '리드' && leads >= R.team.parts.leadMax) return;
    setParts({ ...parts, [ax]: { ...parts[ax], [id]: cur === '리드' ? '서브' : '리드' } });
  };

  const missing: string[] = [];
  if (mode === 'role') {
    if (!leader) missing.push('리더');
    if (!center) missing.push('센터');
    for (const ax of PART_AXES) if (!mainOf(ax)) missing.push('메인' + CONCEPT_DATA.roles.word[ax]);
  }
  if (song) for (const k of keys) if (isSong(k) && !songVal(k)) missing.push(label[k]);
  const ready = !missing.length && (mode !== 'center' || !!center);

  const hintKey = active === 'center' ? 'center' : active && !isSong(active) ? HINT[active] : null;
  const hint = hintKey ? roleHints(s).find((h) => h.key === hintKey)?.text : active === 'extra' ? SONG_TEXT.parts.extraHint : null;
  const me = sel ?? center;
  const m = s.members.find((x) => x.id === me);
  const held = !me ? [] : [...(center === me ? ['센터'] : []), ...(leader === me ? ['리더'] : []), ...keys.filter((k) => who(k) === me).map((k) => label[k]),
    ...PART_AXES.filter((ax) => parts[ax][me] === '리드').map((ax) => '리드' + CONCEPT_DATA.roles.word[ax])];
  // 무대 위 상반신: 자리에 선 사람마다 한 번(센터는 크게)
  const stand: { id: string; x: number; big: boolean }[] = [];
  for (const k of ['vocal', 'rap', 'dance', 'firstVerse', 'ending', 'extra'] as SlotKey[]) {
    if (!boxes[k]) continue;
    const id = who(k);
    if (id && !stand.some((x) => x.id === id) && !stand.some((x) => Math.abs(x.x - slotX(k)) < 110)) stand.push({ id, x: slotX(k), big: id === center });
  }
  const chip = (on: boolean, text: ComponentChildren, click: () => void, key: string) =>
    <button type="button" key={key} class={'m-chip' + (on ? ' on' : '')} aria-pressed={on} data-chip={key} onClick={click}>{text}</button>;

  return (
    <Stage label={p.label} kind={p.kind} attrs={p.attrs} bg={`linear-gradient(#120c24d0, #120c24ea), ${art(ROOM.art.booth)} center / cover`}>
      {!bubble && <p class="ln-say" style={top(40, 6, 913)} role="status">{hint ?? p.say}</p>}
      {stand.map((x) => {
        const src = bust(x.id), size = x.big ? 160 : 128;
        const m = src ? memberImg(portraitUrl(src), 'chest') : null;
        return m ? <img key={x.id} class="ln-bust" src={m.src} alt="" style={{ ...top(x.x - size / 2, x.big ? 34 : 52, size, size), filter: `drop-shadow(0 0 22px ${color(x.id)}90)`, ...m.style }} /> : null;
      })}
      {keys.map((k) => {
        const [x, w] = boxes[k]!, id = who(k);
        return (
          <button key={k} type="button" class={'ln-slot' + (id ? ' full' : '') + (active === k ? ' on' : '') + (editable(k) ? '' : ' fixed')} data-slot={k} data-who={id ?? ''}
            aria-label={`${label[k]} ${nameOf(id)}`} aria-pressed={active === k} style={{ ...top(x, 176, k === 'firstVerse' && !song?.needsExtra ? w - 10 : w - 6, 112), '--c': id ? color(id) : '#bafffc' } as never}
            onClick={() => openSlot(k)}>
            <Wave n={Math.max(8, Math.floor((w - 36) / 7))} seed={SEED[k]} />
          </button>
        );
      })}
      {keys.map((k) => <span key={'t' + k} class={'ln-label' + (who(k) ? '' : ' empty')} style={top(boxes[k]![0], 292, boxes[k]![1] - 8)}><b>{label[k]}</b><small>{nameOf(who(k))}</small></span>)}
      {bubble && <p class="ln-bubble" role="status" style={top(40, 4, 913)} onClick={() => setBubble(null)}><span>{bubble.text}</span></p>}

      <div class="ln-me" style={low(40, 326, 124, 336)}>
        {m && <>
          <span class="ln-row"><b class="ln-name">{m.name}</b>
            <span class="ln-skill">{(['vocal', 'rap', 'dance'] as const).map((k) => <i key={k}>{SKILL_LABEL[k]} <Grade g={skillDetail(m.skills[k]).grade} /></i>)}</span></span>
          <span class="ln-held">{held.join(' · ')}</span>
        </>}
        <span class="ln-chips">
          {m && mode !== 'parts' && chip(center === m.id, '센터', () => { setActive('center'); pickCenter(m.id); }, 'center')}
          {m && mode === 'role' && chip(leader === m.id, '리더', () => setLeader(m.id), 'leader')}
          {active && active !== 'center' && !isSong(active) && editable(active) && <button type="button" class="m-chip" data-backing aria-expanded={backing} onClick={() => setBacking(!backing)}>{W.backing}</button>}
          {mode === 'center' && chip(redo, '파트 다시 나누기', () => { if (redo) setParts(partsOf(s)); setRedo(!redo); setActive(null); }, 'redo')}
        </span>
      </div>
      <div class="ln-faces" style={low(380, 368, 76, 340)} role="group" aria-label="멤버">
        {s.members.map((x) => (
          <button key={x.id} type="button" class={'ln-face' + (sel === x.id ? ' on' : '')} data-face={x.id} aria-pressed={sel === x.id} style={{ '--c': color(x.id) } as never}
            onClick={() => choose(x.id)} onPointerUp={drag(x.id)}>
            <span>{bust(x.id) && <img {...memberImg(portraitUrl(bust(x.id)!), 'face')} alt="" />}</span>
            <small>{x.name.slice(-2)}{active && active !== 'center' && isSong(active) && rec?.[active] === x.id && <em>{SONG_TEXT.parts.recommend}</em>}</small>
          </button>
        ))}
      </div>
      {backing && active && active !== 'center' && !isSong(active) && (
        <div class="ln-back" style={low(40, 150, 172, 340)} role="group" aria-label={W.backing}>
          <b>{label[active]} · {W.backing}</b>
          {s.members.filter((x) => x.id !== mainOf(active)).map((x) => (
            <span key={x.id} class="ln-back-row"><i>{x.name}</i>
              {(['서브', '리드'] as const).map((rank) => <button type="button" key={rank} class={'m-chip' + (parts[active][x.id] === rank ? ' on' : '')} aria-pressed={parts[active][x.id] === rank} data-rank={rank} data-id={x.id}
                onClick={() => { if (parts[active][x.id] !== rank) bump(active, x.id); }}>{rank}</button>)}
            </span>
          ))}
        </div>
      )}
      {p.note && <p class="ln-note" style={low(740, 318, 54, 220)}>{mode === 'center' && !redo ? '' : p.note}</p>}
      {(p.err || missing.length > 0) && <p class={'ln-miss' + (p.err ? ' err' : '')} role={p.err ? 'alert' : 'status'} style={low(740, 318, 54, 220)}>{p.err ?? `아직 정할 것: ${missing.join(' · ')}`}</p>}
      <button type="button" class="m-go ln-ok" style={low(736, 376, 56, 210)} disabled={!ready}
        onClick={() => p.submit({ leader, center, parts, redo, song: { firstVerse: song ? songVal('firstVerse') : null, ending: song ? songVal('ending') : null, extra: song?.needsExtra ? songVal('extra') : null } })}>{p.ok}</button>
    </Stage>
  );
}

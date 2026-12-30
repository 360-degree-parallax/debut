import { background, locationArt, storyBackground } from './backgrounds';
import { ceoImg, CEO_HALF } from './ceo-art';
import { memberImg, memberArtOn, parseMember, memberPath, MemberScreen } from './member-art';
import { bondPath, storyPath } from './StoryArt';
import { pictureRatio } from './vn-picture';
import { sceneArt } from './scene-art';
import { isRetired, sceneShot } from './scene-stand';
import { MonthlyLights, RoomLight } from './AssetMotion';
import { faceRig } from './face-rigs';
import { StandingFace } from './JunheeFace';
import { junheeBase, junheeSurprised, speechOf } from './face-motion';
import { standingBeat, standingTrack } from './standing-motion';
import { useStillArt } from './Illust';
import { SignalIcon } from './SignalIcon';
import { PastLines } from './PastLines';
import { BOOK_UI } from '../core/book';
import deskText from '../../data/desk.json';
// 수첩은 장면 안에서 가끔 열림 → 늦게 받음(첫 로딩에 Feed · PULSE까지 끌려오지 않게)
import type { GameState } from '../core/model';
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { hasArt } from '../art';
import { FW } from '../core/firstweek';
import { RULES } from '../core/config';
import { dayTitle as titleForDay } from './chapter';
import uiJson from '../../data/script-log-ui.json';
import { portraitUrl } from './Face';
import { npcBodyPath } from './Npc';
import { faceArt } from './new-art';
import { EmoteIcon } from './EmoteIcon';
import { readResultLines } from './result-pref';
import { VnGauge, VnGaugeMe } from './VnGauge';
import { outsideName } from '../core/outside';
import { given } from '../core/talk';
import { REL_FX_GUARD_MS, REL_FX_MS, relFxPlan, type RelFxPlan } from './rel-fx';
import { RelFx } from './RelFx';
import { tintBgm } from './bgm';
import { playSign } from './member-sign';
import { TINT0, nextTint } from './scene-tint';
import { play } from './sfx';
import { speakLine, stopVoice, warmLine } from './voice';
import { autoDelay, buildRows, camZoom, emoteOf, groupSteps, sceneHeader, readingBlocks, skipTarget } from './script-log';
import { vnBust, vnImage } from './vn-art';
import { guestHalf, guestImg } from './guest-art';
import { storyEnter } from './story-enter';
import { lineBust, lineMood } from './vn-expression';
import { SpeakerSign } from './SpeakerSign';
import { stripSpeaker, type VnLine } from './vn-logic';
import '@fontsource-variable/noto-sans-kr';
import '@fontsource-variable/space-grotesk';
import '@fontsource/dm-mono/latin-500.css';
import './pixel.css';
import './vn.css';
import './vn-pixel.css';
import { PixelIcon, vnVoice } from './pixel';
import { VN_FACE_UP } from './vn-face-up';

export type { VnLine, VnRel } from './vn-logic';
import { useScenePause } from './ScenePause';

export interface VnCast { id: string; kind: 'member' | 'npc' }
export interface VnStageProps {
  state?: GameState;
  initialStep?:number; initialSeen?:number; onStep?:(index:number)=>void;
  label: string;
  /** 배경 그림 경로(없으면 테마 색 그라데이션) — 장소 그림(vn-art)이 없을 때만 보임 */
  bg?: string | null;
  /** 장소가 아니라 사람이 그려진 그림: 배경으로 채우지 않고 통째로 보임(DEC-348) */
  picture?: string | null;
  /** 배경 그림 위 · 인물 아래에 덧그리는 장면(DEC-222 객석). 멤버는 그 장면 속 무대에 있으므로 앞에 따로 세우지 않음 */
  scenery?: ComponentChildren;
  /** HOME에서 여는 이야기: 들어가는 옮김을 보임(story-enter.ts) */
  enter?: boolean;
  /** 장면 키(예: scene/day1-intake). data/vn-art.json 규칙으로 장소 그림을 찾음 */
  art?: string;
  cast?: VnCast[];
  lines: VnLine[];
  /** 마지막 줄을 다 보인 뒤 나타나는 선택지. 가로형은 오른쪽, 좁은 세로폰은 아래쪽. */
  choices?: ComponentChildren;
  /** 장면 표지(대본 맨 위 가운데 굵은 줄)에 쓰는 장면 제목(예: DAY 1 · 출근 첫날) */
  chapter?: string;
  /** 무대 위 시계 글(게임 시각 · DAY). 없으면 chapter를 보임 */
  clock?: string;
  /** 답 기한. 시계 옆에 붙여 보임(급한 사건) */
  due?: string;
  /** 대본 기둥 위쪽의 작은 안내 줄(급한 연락 알림 등) */
  banner?: ComponentChildren;
  /** false면 ⏵ · ▶▶ 버튼을 모두 숨김(이름 입력처럼 넘기면 안 되는 곳) */
  controls?: boolean;
  /** 마지막 줄에서 화면을 한 번 더 누르면(Enter · Space도) 부르는 함수. 「다음」 버튼 없이 이어지는 장면용 — ▼ 표시가 그 자리에 남음 */
  onFinish?: () => void;
  /** false면 수첩(☰ · 아래 장 · 기록 버튼)을 안 그림 — 지난 장면 다시 읽기 */
  book?: boolean;
  /** 주면 ☰ 수첩 자리에 닫기 버튼 · Esc도 이 함수(다시 읽기용) */
  onClose?: () => void;
  /** 주면 ▶▶가 이 함수를 부름(없으면 마지막 줄 · 선택지로 건너뜀) */
  onSkip?: () => void;
  skipClass?: string;
  class?: string;
  attrs?: Record<string, string>;
  /** 창 모양(.modal 클래스를 같이 달아 예전 검사 선택자 유지) */
  modal?: 'wide' | 'urgent' | boolean;
  /** DEC-234: 옷이 정해진 장면 id(data/wardrobe.json fixed). 있으면 입힌 옷을 쓰지 않음 */
  fixedOutfit?: string;
  /** 루트 안 덧씌움(프로필 카드 등) */
  children?: ComponentChildren;
}

const L = FW.ui.vn;
const UI = uiJson;
const INTERACTIVE = 'button, input, a, label, select, textarea, [data-vn-stop]';
const hasPixelBust = (w: string) => vnBust(w)?.pixel === true || !!guestHalf(w);
/** 누르면 바로 넘어가는 답 줄. aria-pressed가 있는 고르기(곡 후보 등)는 뺌 — 확정 버튼이 따로 있음. */
const ANSWER = '.vn-choices :is(.choices .choice, .opts .opt, .life-acts button, .song-choices button, .song-opt, .wm-routes button):not([aria-pressed])';
/** 응원봉 불이 켜진 채 머무는 시간(ms) */
export const VN_LIT_MS = 250;
const ICON = {
  next: 'm9.5 6 6 6-6 6',
};
const Icon = (p: { d: string }) => <svg class="vn-ico" viewBox="0 0 24 24" aria-hidden="true"><path d={p.d}/></svg>;

/** 무대에 선 사람 한 명: 상반신 클로즈업, 없으면 얼굴 그림. 일러스트 큰 그림은 쓰지 않음 */
function Fig(p: { line: number; speech: string; animateFace: boolean; who: string; mood?: string; cast: VnCast | undefined; at: number; front: boolean; emote: ReturnType<typeof emoteOf>; fixedOutfit?: string }) {
  const b = lineBust(p.who, p.mood, p.fixedOutfit);
  const body = p.cast ? (p.cast.kind === 'member' ? faceArt(p.cast.id) : npcBodyPath(p.cast.id)) : '';
  const cls = `sl-fig ${p.front ? 'front' : 'back'}`;
  const pos = { '--sl-x': `${p.at}%` } as never;
  if (b?.pixel) {
    const url = portraitUrl(b.src);
    const rig = faceRig(b.src);
    // DEC-253 · 289 새 그림이 켜진 화면이면 눈 · 입 좌표(옛 그림용)를 쓰지 않음. 팔까지 보이게 칸을 넓힘
    const guest = guestImg(b.src, 'talk', 1.3, { width: '130%', marginLeft: '-15%', maxWidth: 'none' });
    const fresh = guest ?? (p.who === 'ceo' ? ceoImg('talk', 1.3, { width: '130%', marginLeft: '-15%', maxWidth: 'none' }) : memberArtOn('story') && parseMember(b.src) ? memberImg(url, 'talk', { screen: 'story', aspect: 1.3, style: { width: '130%', marginLeft: '-15%', maxWidth: 'none' } }) : null);
    return <div class={cls} style={pos}>
      {fresh ? <img class="sl-bust" {...fresh} alt=""/> : (rig || b.src === junheeBase || b.src === junheeSurprised) ? <span class="sl-bust sl-animated-bust">
        <img key={url} src={url} alt="" onLoad={e => e.currentTarget.dataset.ready = 'yes'}/>
        <StandingFace rig={rig} key={`face-${b.src}`} surprised={b.src === junheeSurprised}
          paused={!p.animateFace} line={p.line} speech={p.speech}
          budget={autoDelay(p.speech, RULES.scriptLog.autoCharMs, RULES.scriptLog.autoBaseMs) - 180}/>
      </span> : <img class="sl-bust" src={url} alt=""/>}
      {p.emote && <span class="sl-emo"><EmoteIcon kind={p.emote} /></span>}
    </div>;
  }
  // 상반신이 없는 사람(이사 · 트레이너 · 첫 팀 밖 멤버)은 얼굴 그림을 사진처럼 세움. 그림도 없으면 이름표만
  if (p.cast) {
    return hasArt(body) ? <div class={`${cls} sl-npc-photo`} style={pos}><img src={portraitUrl(body)} alt=""/>{p.emote && <span class="sl-emo"><EmoteIcon kind={p.emote} /></span>}</div> : null;
  }
  return null;
}

export function VnStage(p: VnStageProps) {
  // 한 줄 = 탭 한 번. 사람 줄 앞의 「이름:」 · 바깥 「」는 뗌(이름 줄이 따로 있으니). 결과 줄은 앞 줄에 붙어 같이 나옴
  const steps = useMemo(() => groupSteps(p.lines.map((l): VnLine => (l.who && l.who !== 'manager' && !l.kind ? { ...l, text: stripSpeaker(l.text, l.name) } : l))), [p.lines]);
  const cast = p.cast ?? [];
  const last = skipTarget(steps);
  const root = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<'script' | null>(null); // 열린 지난 대사(닫힘 = null)
  const bound = (n?: number) => Number.isSafeInteger(n) ? Math.max(0, Math.min(last, n!)) : 0;
  const [seen, setSeen] = useState(() => bound(p.initialSeen));
  const [artOnly, setArtOnly] = useState(false);
  const [menu, setMenu] = useState(false);
  const startY = useRef(0);
  const hold = useScenePause(root, {title: p.chapter, close: p.onClose, inner: () => {
    if (artOnly) showArt(false); else if (tab !== null) open(null); else if (menu) setMenu(false); else return false;
    return true;
  }});
  useEffect(() => { if (hold.paused) { setAuto(false); } }, [hold.paused]);
  const [idx, setIdx] = useState(() => bound(p.initialStep));
  const [auto, setAuto] = useState(false); // 자동 넘김은 기본 꺼짐(DEC-150)

  const open = (next: 'script' | null) => { setMenu(false); setAuto(false); setTab(next); };
  const showArt = (value: boolean) => {
    setAuto(false);
    setMenu(false);
    setArtOnly(value);
    root.current?.focus({ preventScroll: true });
  };
  const [showResult] = useState(() => readResultLines());
  const atEnd = steps.length === 0 || idx >= last;
  const hasChoices = atEnd && !!p.choices;
  const step = steps[Math.min(idx, last)] ?? [];
  const cur = step[0];
  const still = useStillArt();

  useEffect(() => { root.current?.focus({ preventScroll: true }); }, []); // 열릴 때 초점(키보드로 바로 넘김)
  // DEC-269: HOME에서 이야기로 들어갈 때의 옮김(보이기만)
  useLayoutEffect(() => (p.enter && root.current ? storyEnter(root.current) : undefined), []);
  // DEC-289: 이 장면에 나오는 멤버의 새 상반신을 미리 받음. 표정이 달라도 같은 파일이라 다시 받지 않음
  useEffect(() => {
    for (const id of new Set([...cast.map((c) => c.id), ...p.lines.map((l) => l.who)])) {
      if (id === 'ceo') new Image().src = portraitUrl(CEO_HALF);
      if (!/^T(0[123]|20)$/.test(id ?? '')) continue;
      const path = memberPath(`roster/pixel/vn-1221/${id}.png`, false, hasArt, 'story');
      if (hasArt(path)) new Image().src = portraitUrl(path);
    }
  }, []);
  useLayoutEffect(() => {
    if(idx!==(p.initialStep??0))p.onStep?.(idx);
    setSeen(x => Math.max(x, idx));
    if (atEnd) setAuto(false);
    root.current?.querySelectorAll('.sl-reading, .sl-scroll').forEach(el => el.scrollTo(0, 0));
  }, [idx, atEnd]);
  useEffect(() => {
    if (tab === null) root.current?.focus({ preventScroll: true });
    else root.current?.querySelector<HTMLButtonElement>('.sl-close')?.focus();
  }, [tab]);

  // 관계 변화 연출(DEC-195): 이번에 고른 답이 덧붙인 결과 줄에서 한 번. 처음부터 있던 줄(새로고침 · 다시 보기)과 이미 본 줄은 다시 안 함
  const born = useRef(steps.length);
  const shown = useRef(new Set<number>());
  const relAt = useRef(0);
  const [relFx, setRelFx] = useState<(RelFxPlan & { at: number }) | null>(null);
  useLayoutEffect(() => {
    let next: typeof relFx = null;
    if (showResult && idx >= born.current && !shown.current.has(idx)) {
      const plan = relFxPlan(steps[idx]?.flatMap((l) => (l.kind === 'result' ? l.rel ?? [] : [])));
      if (plan) { shown.current.add(idx); next = { ...plan, at: idx }; }
    }
    relAt.current = performance.now();
    setRelFx(next);
  }, [idx]);
  useEffect(() => {
    if (!relFx) return;
    // 소리는 기존 relUp · relDown 하나. 값 변화 감시(sfx-watch)보다 먼저 내서 겹치지 않게 함
    const sound = setTimeout(() => { play(relFx.dir === 'up' ? 'relUp' : 'relDown'); if (relFx.big && relFx.dir === 'up') playSign(relFx.id, 750); }, 0);
    const end = setTimeout(() => setRelFx(null), relFx.big ? REL_FX_MS.big : REL_FX_MS.small);
    return () => { clearTimeout(sound); clearTimeout(end); };
  }, [relFx]);
  // 감정 보이스(DEC-258): 앞으로 한 줄 나아갈 때만. 이전 · 건너뛰기 · 기록에서 옮겨 간 줄은 조용히. 지문 · 속말 · 결과 줄은 소리 없음
  const heard = useRef(idx - 1);
  const lineAt = (i: number) => { const l = steps[i]?.[0]; return l && !l.kind && l.who ? l : undefined; };
  useEffect(() => {
    const next = idx === heard.current + 1;
    heard.current = idx;
    const l = lineAt(idx), n = lineAt(idx + 1);
    if (l && next) speakLine(l.who, l.text, lineMood(l.who, l.text, l.mood, l.was)); else stopVoice();
    if (n) warmLine(n.who, n.text, lineMood(n.who, n.text, n.mood, n.was));
  }, [idx]);
  useEffect(() => { if (hold.paused || tab !== null) stopVoice(); }, [hold.paused, tab]);
  useEffect(() => stopVoice, []);
  // 장면 안에서 변하는 음악: 새로 읽은 멤버 대사의 표정 · 공개된 관계 변화만 따라감(되돌아가 읽을 때는 그대로)
  const tint = useRef({ ...TINT0, at: -1 });
  useEffect(() => {
    if (idx <= tint.current.at || !cur) return;
    const said = !!cur.who && /^T\d/.test(cur.who) && !cur.kind;
    const plan = showResult && idx >= born.current ? relFxPlan(step.flatMap((l) => (l.kind === 'result' ? l.rel ?? [] : []))) : null;
    const next = said || plan ? nextTint(tint.current, { mood: said ? lineMood(cur.who, cur.text, cur.mood, cur.was) : undefined, rel: plan?.dir }) : tint.current;
    tint.current = { ...next, at: idx };
    tintBgm(next.tint);
  }, [idx, steps.length]);
  useEffect(() => () => tintBgm(null), []);
  const relNow = relFx && relFx.at === idx && !artOnly && tab === null && !hold.paused ? relFx : null;
  const relBig = !!relNow?.big;
  // 이번에 고른 답이 바꾼 지표. 돌아가 읽을 때와 새로 고친 뒤에는 기록의 결과 줄로만 남는다
  const read = useRef(new Set<number>());
  useEffect(() => () => { read.current.add(idx); }, [idx]);
  const gauges = showResult && idx >= born.current && !read.current.has(idx) && !artOnly && tab === null && !hold.paused ? steps[idx]?.flatMap((l) => l.gauges ?? []) ?? [] : [];
  const mine = gauges.filter((x) => x.who === 'manager'), theirs = gauges.filter((x) => x.who !== 'manager');
  const endRel = () => { if (performance.now() - relAt.current >= REL_FX_GUARD_MS) setRelFx(null); };

  const fired = useRef(false); // 끝 누르기 한 번만
  const go = () => {
    if (idx < last) setIdx(idx + 1);
    else if (atEnd && p.onFinish && !fired.current) { fired.current = true; p.onFinish(); }
  };
  // 손으로 넘길 때만 소리(자동 넘김은 조용히): 다음 줄 = tap, 장면 끝 = page
  const advance = () => {
    if (relBig) { endRel(); return; }
    if (idx < last) play('tap');
    else if (atEnd && p.onFinish && !fired.current) play('page');
    go();
  };
  const prevLen = useRef(steps.length);
  useEffect(() => { // 이어지는 글이 덧붙으면(고른 답 · 탈퇴 대화의 답 뒤) 첫 새 줄로
    const before = prevLen.current;
    prevLen.current = steps.length;
    if (steps.length > before && before > 0 && idx >= before - 1) setIdx(before);
  }, [steps.length]);
  useLayoutEffect(() => { // 자동: 글자 수 × 60ms + 0.8초 뒤 다음 줄. 마지막 줄(선택지)에서는 멈춤
    if (!auto || idx >= last || tab !== null || relBig) return;
    const stop = () => setAuto(false);
    const pause = () => { if (document.hidden) stop(); };
    document.addEventListener('visibilitychange', pause);
    window.addEventListener('pagehide', stop);
    pause();
    const text = step.map((l) => l.text).join('');
    // 같은 순간에 직접 넘겼으면 다음 줄이나 장면 끝을 또 누르지 않는다.
    const t = setTimeout(() => {
      if (!document.hidden) setIdx(current => current === idx ? idx + 1 : current);
    }, autoDelay(text, RULES.scriptLog.autoCharMs, RULES.scriptLog.autoBaseMs));
    return () => {
      clearTimeout(t);
      document.removeEventListener('visibilitychange', pause);
      window.removeEventListener('pagehide', stop);
    };
  }, [auto, idx, last, tab, relBig]);

  const skip = () => {
    setAuto(false);
    if (p.onSkip) { p.onSkip(); return; }
    setIdx(last);
  };
  // 답 하나뿐인 진행 버튼(solo) · 입력 칸이 있는 장면(form)은 답 목록 화면이 아니라 대사 화면 그대로 둠
  const chwrap = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<'' | 'vn-solo' | 'vn-form' | 'vn-pick'>('');
  useLayoutEffect(() => {
    const box = chwrap.current;
    let next: typeof layout = '';
    if (box) {
      const buttons = [...box.querySelectorAll('button')].filter(b => b.getClientRects().length);
      const extra = (box.textContent ?? '').length - [...box.querySelectorAll('button, .fw-result, .we-scene-end > p, .meet-profiles')].reduce((n, el) => n + (el.textContent ?? '').length, 0);
      if (box.querySelector('input, textarea, select')) next = 'vn-form';
      else if (buttons.length === 1 && extra <= 0) next = 'vn-solo';
      // 답 줄 화면(DEC-263). 팀 소개 얼굴처럼 답 줄이 아닌 특수 내용은 자기 배치 그대로
      else if (box.querySelector(ANSWER) && !box.querySelector('.team-intro') && !p.class?.includes('eval-cinema')) next = 'vn-pick';
      box.parentElement!.style.setProperty('--vn-go-w', next === 'vn-solo' ? buttons[0]!.offsetWidth + 'px' : '0px');
    }
    if (next !== layout) setLayout(next);
  });
  // 답 줄(DEC-263): 누르면 불이 켜지고, 누른 채 옮기면 불도 따라가고, 뗀 줄이 골라짐. 줄 밖에서 떼면 취소
  const swallow = useRef(0);
  const drop = useRef<() => void>(undefined);
  useEffect(() => () => drop.current?.(), []);
  const rows = () => [...(chwrap.current?.querySelectorAll<HTMLButtonElement>(ANSWER) ?? [])].filter((b) => !b.disabled);
  const press = (e: PointerEvent) => {
    if (layout !== 'vn-pick' || pending.current !== undefined || e.button > 0) return;
    const from = (e.target as Element).closest<HTMLButtonElement>(ANSWER);
    if (!from || from.disabled) return;
    drop.current?.();
    let at: HTMLButtonElement | null = from, moved = false;
    const x = e.clientX, y = e.clientY, id = e.pointerId;
    const light = (row: HTMLButtonElement | null) => {
      chwrap.current?.querySelector('[data-press]')?.removeAttribute('data-press');
      row?.setAttribute('data-press', '');
    };
    const under = (ev: PointerEvent) => {
      const hit = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLButtonElement>(ANSWER);
      return hit && rows().includes(hit) ? hit : null;
    };
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return;
      const row = under(ev);
      if (row !== from || Math.hypot(ev.clientX - x, ev.clientY - y) > 10) moved = true;
      if (row !== at) light(at = row);
    };
    const end = (ev?: PointerEvent) => {
      if (ev && ev.pointerId !== id) return;
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', end);
      removeEventListener('pointercancel', end);
      drop.current = undefined;
      light(null);
      if (ev?.type !== 'pointerup' || !moved) return; // 제자리에서 떼면 보통 누름이 처리
      const row = under(ev);
      swallow.current = performance.now() + 400;
      if (row) setTimeout(() => row.click(), 0);
    };
    light(from);
    addEventListener('pointermove', move);
    addEventListener('pointerup', end);
    addEventListener('pointercancel', end);
    drop.current = () => end();
  };
  // 답: 한 번 누르면 그 줄에 불이 켜지고 잠깐 뒤 그대로 눌림. 그동안의 다른 누름은 버림(효과는 한 번)
  const pending = useRef<ReturnType<typeof setTimeout>>(undefined);
  const passing = useRef(false);
  const unlight = () => {
    clearTimeout(pending.current);
    pending.current = undefined;
    root.current?.querySelector('[data-lit]')?.removeAttribute('data-lit');
  };
  useEffect(() => unlight, []);
  useEffect(() => { if (hold.paused) unlight(); }, [hold.paused]);
  const answer = (e: MouseEvent) => {
    if (passing.current) return;
    const stopHere = () => { e.preventDefault(); e.stopPropagation(); };
    // 손가락을 다른 줄로 옮겨 뗀 뒤 따라오는 누름은 버림(뗀 줄만 확정)
    if (e.isTrusted && performance.now() < swallow.current) { stopHere(); return; }
    if (pending.current !== undefined) { stopHere(); return; }
    const b = (e.target as Element).closest?.<HTMLButtonElement>(ANSWER);
    if (!b || b.disabled || layout === 'vn-solo' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    stopHere();
    b.dataset.lit = '';
    pending.current = setTimeout(() => {
      unlight();
      if (!b.isConnected) return;
      passing.current = true;
      b.dataset.sfxSkip = ''; // 소리는 처음 누를 때 이미 남
      try { b.click(); } finally { passing.current = false; setTimeout(() => delete b.dataset.sfxSkip, 0); }
    }, VN_LIT_MS);
  };
  const tap = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest(INTERACTIVE)) return;
    if (menu) { setMenu(false); return; }
    if (hasChoices) return;
    advance();
  };
  const key = (e: KeyboardEvent) => {
    if (hold.paused) return;
    if (artOnly) {
      if (['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); e.stopPropagation(); showArt(false); }
      return;
    }
    if (menu && e.key === 'Escape') { e.stopPropagation(); setMenu(false); return; }
    if (layout === 'vn-pick' && tab === null && !menu && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { // 화살표로 답 옮기기
      const list = rows(), step = e.key === 'ArrowDown' ? 1 : -1, i = list.indexOf(document.activeElement as HTMLButtonElement);
      if (list.length) { e.preventDefault(); list[i < 0 ? (step > 0 ? 0 : list.length - 1) : (i + step + list.length) % list.length]!.focus(); }
      return;
    }
    if (relBig && ['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) endRel(); return; }
    if ((e.key === 'Enter' || e.key === ' ') && e.target === root.current) { e.preventDefault(); if (!e.repeat && !hasChoices && !menu && tab === null) advance(); }
    else if (e.key === 'Escape' && tab !== null) { e.stopPropagation(); open(null); }
    else if (e.key === 'Escape' && p.onClose) { e.stopPropagation(); p.onClose(); }
  };

  const header = sceneHeader(p.clock, p.chapter);
  const blocks = readingBlocks(buildRows(steps, idx, {showResult, me: 'manager', meName: L.me}));
  const now = blocks.at(-1);
  // 긴 글 표시(is-long): 글이 바뀔 때만 잼(그릴 때마다 높이를 읽으면 화면이 다시 계산됨)
  const readEl = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = readEl.current;
    if (!el) return;
    const scroll = el.querySelector<HTMLElement>('.sl-scroll')!;
    const body = el.querySelector<HTMLElement>('.sl-text')!;
    const measure = () => {
      el.classList.toggle('is-long', el.scrollHeight > el.clientHeight + 1 || scroll.scrollHeight > scroll.clientHeight + 1);
      el.classList.toggle('is-tall', scroll.scrollHeight > parseFloat(getComputedStyle(body).lineHeight) * 2.5);
      el.classList.toggle('is-four', scroll.scrollHeight > parseFloat(getComputedStyle(body).lineHeight) * 3.5);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    observer.observe(body);
    document.fonts?.ready.then(measure);
    return () => observer.disconnect();
  }, [now?.text, now?.note, now?.results.length, hasChoices, layout]);
  // 대사 높이 → 그 아래 답 자리 · 위 검은 층의 시작점
  useLayoutEffect(() => {
    const el = readEl.current, base = el?.parentElement?.parentElement;
    if (!el || !base) { root.current?.querySelector<HTMLElement>('.sl-base')?.style.setProperty('--vn-read', '0px'); return; }
    const measure = () => base.style.setProperty('--vn-read', el.offsetHeight + 'px');
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [!now]);
  // 답이 다 안 들어가면 글자 · 판을 차례로 줄이고(data-fit 1 · 2), 그래도 넘치면 답 자리 안에서 스크롤
  useLayoutEffect(() => {
    const el = root.current, box = chwrap.current;
    if (!el || !box || layout !== 'vn-pick') return;
    const fit = () => {
      const read = readEl.current;
      for (const level of ['', '1', '2']) {
        el.dataset.fit = level;
        if (read) el.querySelector<HTMLElement>('.sl-base')!.style.setProperty('--vn-read', read.offsetHeight + 'px');
        if (box.scrollHeight <= box.clientHeight + 1) break;
      }
      box.classList.toggle('is-scroll', box.scrollHeight > box.clientHeight + 1);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    document.fonts?.ready.then(fit);
    return () => { observer.disconnect(); delete el.dataset.fit; };
  }, [layout, hasChoices, now?.text]);
  const past = blocks.at(-2);
  const flat = useMemo(() => steps.slice(0, idx + 1).flat(), [steps, idx]);
  const castOf = (w: string) => cast.find((c) => c.id === w);
  const hasFig = (w: string) => hasPixelBust(w) || !!castOf(w);
  const lastPerson = [...flat].reverse().find(l => l.focus || hasFig(l.who));
  // 옛 얼굴이 든 장면 그림이면 그림 대신 장소 + 새 멤버(DEC-296). 말하는 사람이 있으면 그 사람, 지문이면 표에 적힌 멤버
  const drawn = cur?.bondCut ? sceneShot(bondPath(cur.bondCut)) : cur?.storyCut ? sceneShot(storyPath(cur.storyCut)) : null;
  const stand = drawn?.kind === 'stand' ? drawn : null;
  const crowd = stand && !cur?.focus && !hasFig(cur?.who ?? '') ? stand.who.filter(id => cast.some(c => c.id === id) || hasPixelBust(id)) : [];
  const front = crowd[0] ?? (lastPerson?.focus || lastPerson?.who || (cast.length === 1 ? cast[0]!.id : ''));
  const lastFace = [...flat].reverse().find(l => l.who === front);
  const mood = lineMood(front, lastFace?.text ?? '', (lastPerson?.focus ? lastPerson.mood : undefined) ?? lastFace?.mood, lastFace?.was);
  const quotes = useMemo(() => steps.map((st) => readingBlocks(buildRows([st], 0, { showResult, me: 'manager', meName: L.me }))[0] ?? { name: '', text: '', note: false, results: [] as string[] }), [steps, showResult]);
  const img = vnImage(p.art, null);
  const bond = stand ? undefined : cur?.bondCut;
  const story = stand ? undefined : bond ? 'bond/' + bond : cur?.storyCut;
  const ceo = story || stand ? undefined : cur?.ceoCut;
  const cut = ceo && isRetired(`scene/ceo/ceo-${ceo}.webp`) ? undefined : ceo; // 뺀 대표 그림은 장소와 인물로(DEC-386)
  const [failed, setFailed] = useState<string[]>([]);
  const available = (path: string) => hasArt(path) && !failed.includes(path);
  const shot = sceneArt(drawn?.kind === 'art' ? drawn.src : cut && cut !== 'stairs' ? `scene/ceo/ceo-${cut}.webp` : p.picture ?? '');
  // 주말 그림(weekend/)은 그림 목록에 없어 이야기 컷처럼 읽기 실패만 봄
  const showShot = shot && (story || shot === p.picture ? !failed.includes(shot) : available(shot));
  const insert = !!story || cut === '01-phone' || cut === '03-cafe' || cut === '04-tape' || (!!shot && shot === p.picture);
  const ratio = showShot ? pictureRatio(shot, story, cut, p.picture ?? undefined) : undefined;
  const stage = useRef<HTMLDivElement>(null);
  const running = useRef<Animation[]>([]);
  const beat = standingBeat(flat, front);
  const actor = front;
  const staticArt = !!showShot || img?.kind === 'cg';
  const motion = still || staticArt || insert || cut === 'stairs' || hasChoices ||
    !actor || ['d1.dm', 'd1.group'].includes(p.attrs?.['data-scene'] ?? '') ? undefined : beat.cue;
  const start = beat.start;
  const previousPose = useRef<{ el: HTMLElement; actor: string; transform: string } | null>(null);
  const visibleArt = showShot ? shot : '';
  useLayoutEffect(() => {
    const el = stage.current?.querySelector<HTMLElement>('.sl-fig.front > .sl-bust');
    const prev = previousPose.current;
    previousPose.current = null;
    if (!motion || motion === 'freeze' || !el?.animate) return;
    const height = el.offsetHeight;
    const from = prev?.actor === actor && prev.el === el ? prev.transform : 'none';
    const play = (which: typeof motion, delay = 0) => {
      const { frames, offsets, duration, hold } = standingTrack(which, actor, height);
      if (which !== 'idle' && from !== 'none') {
        frames[0] = from;
        if (which === 'tilt') frames[1] = from;
      }
      const anim = el.animate(frames.map((transform, i) => ({
        transform, offset: offsets[i], easing: 'cubic-bezier(.32,0,.24,1)',
      })), { duration, delay, iterations: which === 'idle' ? Infinity : 1, fill: hold ? 'forwards' : 'none' });
      anim.id = which;
      running.current.push(anim);
      return { duration, hold };
    };
    if (motion === 'idle' && from !== 'none') {
      const settle = el.animate([{ transform: from }, { transform: 'none' }],
        { duration: 320, easing: 'ease-out' });
      settle.id = 'settle';
      running.current.push(settle);
      play('idle', 320);
    } else {
      const action = play(motion);
      if (motion !== 'idle' && !action.hold) play('idle', action.duration);
    }
    return () => {
      previousPose.current = { el, actor, transform: getComputedStyle(el).transform };
      running.current.forEach(a => a.cancel());
      running.current = [];
    };
  }, [motion, actor, start, visibleArt]);
  useLayoutEffect(() => {
    for (const anim of running.current) {
      if (tab !== null && anim.playState === 'running') anim.pause();
      else if (tab === null && anim.playState === 'paused') anim.play();
    }
  }, [tab, motion, actor, start, visibleArt]);

  const minute = p.state?.minute ?? 840;
  const room = storyBackground(p.attrs?.['data-scene'], p.art, minute, cur?.sourceLine);
  const base = stand?.bg && available(stand.bg) ? stand.bg : img?.kind === 'layer' ? img.bg : p.bg;
  const bgSrc = img?.kind === 'cg' ? img.cg : ceo === '03-cafe' ? background('BG25-01')
    : room ?? (base ? locationArt(base, minute) : null);
  const zoom = camZoom(cur?.cam === front, RULES.scriptLog.zoomMax);
  const modalCls = p.modal ? `modal ${p.modal === 'wide' ? 'wide' : p.modal === 'urgent' ? 'urgent' : ''}` : ''; // 예전 검사 · 모양 선택자(.modal.urgent · .modal.wide) 유지
  const book = p.book !== false;
  const showCtl = p.controls !== false && steps.length > 0;
  // 대사 판(DEC-262): 답 여러 개가 뜨는 화면만 예전 배치. 답 하나 · 입력 칸 · 평가 장면은 판 그대로
  const panel = !hasChoices || !!layout || !!p.class?.includes('eval-cinema');
  const voice = vnVoice(now);
  // 고른 답의 색 = 마지막으로 말한 멤버. 없으면 중립 보라
  const more = !atEnd || (!!p.onFinish && !hasChoices);
  const chapterDay = header[0]?.match(/^WEEK (\d+)$/)?.[1];
  const dayTitle = chapterDay ? titleForDay(Number(chapterDay)) : undefined;
  return (<MemberScreen.Provider value="story">
    <div ref={root} class={`${hold.paused ? 'vn-held' : modalCls} vn sl vn-cinema ${steps.length ? '' : 'vn-nolines'} ${hasChoices ? `vn-has-ch ${layout}` : ''} ${panel ? 'vn-panel' : ''} ${p.class ?? ''}`} style={hold.style} role={hold.paused ? 'region' : 'dialog'} aria-modal={hold.paused ? undefined : 'true'} aria-label={p.label} tabIndex={-1} onKeyDown={key} onClickCapture={answer} {...(p.attrs ?? {})}>
      <div class="sl-base" inert={tab !== null || artOnly}>
        <div ref={stage} class={`sl-stage${now && !staticArt && !artOnly ? ' fit-dialogue' : ''}`} data-scene-art={ratio?'':undefined} style={ratio?{'--scene-ar':ratio}:undefined} data-standing={motion} data-crowd={crowd.length > 1 || undefined} data-cut={showShot ? story ?? cut ?? 'picture' : undefined} aria-hidden="true">
          {(bgSrc || p.bg) && <img class="sl-bgimg" src={portraitUrl(bgSrc || p.bg!)} alt=""/>}
          {p.scenery}
          {!still && !staticArt && !insert && !hasChoices && <RoomLight src={bgSrc || p.bg || ""}/>}
          <div class="sl-world" style={staticArt ? {transitionProperty: 'translate'} : {transform: `scale(${zoom})`}}>
            {showShot ? (
              <div class={insert ? 'sl-insert' : 'sl-fig front'}>
                <img key={shot} class="sl-bust" style={{ '--px-up': VN_FACE_UP[story ?? ''] ?? 0 }} src={portraitUrl(shot)} alt="" onError={() => setFailed(prev => [...prev, shot])}/>
              </div>
            ) : crowd.length > 1 ? crowd.map((id, i) => <Fig key={id} fixedOutfit={p.fixedOutfit} line={idx} speech="" animateFace={false} who={id} cast={castOf(id)} at={13 + i * 74 / (crowd.length - 1)} front emote={null} />)
            : cut !== 'stairs' && front && img?.kind !== 'cg' && !(p.scenery && /^T\d/.test(front)) && <Fig fixedOutfit={p.fixedOutfit} line={idx} speech={speechOf(cur, front)} animateFace={!!motion && motion !== 'freeze' && tab === null} who={front} mood={mood} cast={castOf(front)} at={50} front emote={emoteOf(cur)} />}
          </div>
          {!still && !staticArt && p.attrs?.["data-monthly"] && <MonthlyLights/>}
          <div class="sl-veil px-fade-bottom"/>
          {hasChoices && layout === 'vn-pick' && <i class="px-fade-side"/>}
        </div>
        <div class="sl-bar">
          {/* 요일 제목은 같은 윗줄에 같은 크기로. 자리가 모자라면 말줄임 */}
          <div class="sl-clock">{header.flatMap((part,i) => [<span key={i}>{part}{p.due && i === header.length - 1 && <em class="vn-due"> · {p.due}</em>}</span>,
            ...(i === 0 && dayTitle ? [<span key="day" class="sl-subtitle">{dayTitle}</span>] : [])])}</div>
          {book ? <button class="vn-book" aria-label={deskText.log.lines} onClick={() => open('script')}><PixelIcon name="note"/><span>{deskText.log.linesShort}</span></button> : p.onClose && <button onClick={p.onClose}>{BOOK_UI.close}</button>}
          <button class="vn-view" aria-label="그림만 보기" onClick={() => showArt(true)}>
            <PixelIcon name="eye"/>
          </button>
          <button class="vn-menu" aria-label="장면 메뉴" aria-expanded={menu} onClick={() => {setAuto(false);setMenu(!menu);}}>
            <PixelIcon name="menu"/>
          </button>
          {menu && <div class="vn-actions">
            <button onClick={() => showArt(true)}>그림만 보기</button>
            {book && <button onClick={() => open('script')}>대화 기록</button>}
            <button onClick={() => showArt(false)}>닫기</button>
          </div>}
        </div>
        {p.banner && <div class="vn-banner" data-vn-stop>{p.banner}</div>}
        <div class="sl-col" onClick={tap} onTouchStart={e => startY.current = e.touches[0]?.clientY ?? 0}
          onTouchEnd={e => { if (startY.current - (e.changedTouches[0]?.clientY ?? 0) > 55 && !e.currentTarget.querySelector('.sl-reading.is-long') && book) open('script'); }}>
          {past && <div class={`sl-past ${past.note?'note':''}`}><small>{past.name}</small>{past.text}</div>}
          {now && <div class={`sl-reading ${now.note?'note':''}${now.text.length > 70 ? ' lengthy' : ''}${more ? ' has-more' : ''}`} data-voice={voice} data-who={now.who || undefined} aria-live="polite" ref={readEl}>
            <b class="sl-name">{now.name && <><span>{now.phone && <SignalIcon name="call-speaker"/>}{now.name}</span><SpeakerSign name={now.name}/></>}{mine.length > 0 && <VnGaugeMe key={'m' + idx} rows={mine} named={!!now.name}/>}</b>
            <div class="sl-scroll">
              <div class="sl-text">{now.text}</div>
              {now.results.map((r,i) => <div key={i} class="sl-result">{r}</div>)}
            </div>
          </div>}
          {more && <button class={`vn-next ${atEnd?'vn-end':'fw-next'}`} data-vn-end={atEnd?'':undefined} aria-label={FW.ui.next} onClick={advance}><span class="vn-next-label">{atEnd ? '계속' : '다음'}</span><Icon d={ICON.next}/></button>}
        </div>
        {hasChoices && <div ref={chwrap} class="vn-chwrap" onPointerDown={press}><div class="vn-choices">{p.choices}</div></div>}
        <div class="sl-controls">
          <div class="sl-progress"><i style={{width: (idx+1)/(last+1)*100+'%'}}/></div>
          <button class="vn-prev" disabled={!idx} onClick={() => {setAuto(false);setIdx(idx-1);}}>이전</button>
          {book && <button class="vn-log" onClick={() => open('script')}>기록</button>}
          {showCtl && <><button aria-pressed={auto} title={auto?UI.autoOn:L.auto} disabled={atEnd} onClick={()=>setAuto(!auto)}>{L.auto}</button>
            <button class={`vn-skip ${p.skipClass??''}`} disabled={atEnd && !p.onSkip} onClick={skip} title={p.onSkip?'건너뛰기':p.choices?'선택까지':'끝까지'}>건너뛰기</button></>}
        </div>
        {theirs.length > 0 && <VnGauge key={'g' + idx} rows={theirs} nameOf={(id) => id === 'team' ? p.state?.group.name || '우리 팀' : given(p.state?.members.find((m) => m.id === id)?.name ?? outsideName(id) ?? '')} />}
        {relNow && <RelFx key={relNow.at} plan={relNow} onTap={endRel}/>}
      </div>
      {artOnly && <button class="vn-return" aria-label="대화 화면으로 돌아가기" onClick={() => showArt(false)}/>}
      {tab !== null && p.state && <div class="sl-drawer">
        <PastLines quotes={quotes.slice(0, seen + 1)} idx={idx} jump={(i) => { setIdx(i); open(null); }} close={() => open(null)} />
      </div>}
      {p.children}
      {hold.panel}
      {hold.dialog}
    </div>
  </MemberScreen.Provider>);
}

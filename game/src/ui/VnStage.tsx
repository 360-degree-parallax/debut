import { SignalIcon } from './SignalIcon';
// 비주얼 노벨 대화 화면(공통): 그림(배경 + 말하는 사람 일러스트)이 화면을 가득 채우고, 대사 · 해설은 아래 그라데이션 위에 상자 없이(DEC-127: 멤버 컬러 이름표),
// 선택지는 그림 위 가운데, 시계 · 장면 제목은 왼쪽 위, 지난 대화 · 메뉴는 오른쪽 위 아이콘 버튼(2026-12-13). 탭해서 넘기기 · 타자 효과 · 로그 · 자동 · 건너뛰기는 그대로.
// 대화형 장면(첫 7일 · 첫 출근 · 사건 창 · 탈퇴 대화 · 평가)이 같이 쓴다. 글 · 선택지 · 효과는 부르는 쪽 것을 그대로 그린다(여기서 새 글을 쓰지 않음).
// 숨김 값은 받지도 그리지도 않음. 색은 tokens.css 변수만(그림 필터만 예외).
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { hasArt } from '../art';
import { FW } from '../core/firstweek';
import { BodySprite } from './BodySprite';
import { bodyStillPath } from './bodyPath';
import { MemberFace, portraitUrl } from './Face';
import { npcBodyPath } from './Npc';
import { useArtSrc } from './Illust';
import { graphemes, typingOn } from './typing';
import { hasBust, vnBust, vnImage, vnPlace } from './vn-art';
import { guessMood } from './illust';
import { chunkMax, chunkText, isStagePlace, memberColor, mergeNarration, narrLines, narrMax, narrPerLine, pairSlots, spriteScale, stripSpeaker, tapStep, typeNext, typeSplit, vnLayout, type Slot, type VnLine } from './vn-logic';
import './vn.css';

export type { VnLine } from './vn-logic';
export interface VnCast { id: string; kind: 'member' | 'npc' }
export interface VnStageProps {
  label: string;
  /** 배경 그림 경로(없으면 테마 색 그라데이션) — 큰 그림(vn-art)이 없을 때만 보임 */
  bg?: string | null;
  /** 큰 그림 장면 키(예: scene/day1-intake). data/vn-art.json 규칙으로 public/vn/에서 찾음 */
  art?: string;
  cast?: VnCast[];
  lines: VnLine[];
  /** 마지막 줄을 다 보인 뒤 버튼 묶음 아래에 뜨는 선택지 칸 */
  choices?: ComponentChildren;
  /** 틀 위 모서리 스티커 글(예: DAY 1 · 출근 첫날) */
  chapter?: string;
  /** 버튼 묶음의 시계 글(게임 시각 · DAY). 없으면 chapter를 보임 */
  clock?: string;
  /** 틀 위쪽의 작은 안내 줄(급한 연락 알림 등) */
  banner?: ComponentChildren;
  /** false면 메뉴 · 로그 · SKIP을 모두 숨김(이름 입력처럼 넘기면 안 되는 곳) */
  controls?: boolean;
  /** 마지막 줄에서 화면을 한 번 더 누르면(Enter · Space도) 부르는 함수. 「다음」 버튼 없이 이어지는 장면용 — ▼ 표시가 그 자리에 남음 */
  onFinish?: () => void;
  /** 주면 「건너뛰기」가 이 함수를 부름(없으면 마지막 줄 · 선택지로 건너뜀) */
  onSkip?: () => void;
  skipClass?: string;
  class?: string;
  attrs?: Record<string, string>;
  /** 창 모양(.modal 클래스를 같이 달아 예전 검사 선택자 유지) */
  modal?: 'wide' | 'urgent' | boolean;
  /** 루트 안 덧씌움(프로필 카드 등) */
  children?: ComponentChildren;
}

const L = FW.ui.vn;

/** 상반신 한 장. 큰 일러스트(pixel=false)는 움직임 줄이기 · 「그림 움직임 끄기」일 때 정지 그림(풀기 전엔 빈 칸). */
function Bust(p: { sl: Slot; front: boolean; solo: boolean; src: string; pixel: boolean; px: boolean; k: number; onBig: () => void }) {
  const art = useArtSrc(p.pixel ? null : p.src);
  const url = p.pixel ? portraitUrl(p.src) : art.url;
  if (!url) return null;
  const cls = `vn-bust slot-${p.sl} ${p.front ? 'front' : 'back'} ${p.solo ? 'solo' : ''} ${p.px ? 'vn-bust-px' : ''} vn-bust-il ${p.pixel ? 'vn-bust-dot' : ''}`; // 새 도트 상반신은 얼굴 클로즈업이라 일러스트처럼 틀 높이에 맞춤(2026-12-13)
  return <img class={cls} src={url} alt="" {...(p.px ? { width: 256 * p.k, height: 256 * p.k } : {})} onLoad={(e) => { if (p.pixel && (e.target as HTMLImageElement).naturalHeight >= 600) p.onBig(); }} />;
}
const INTERACTIVE = 'button, input, a, label, select, textarea, [data-vn-stop]';

export function VnStage(p: VnStageProps) {
  const vw0 = typeof innerWidth === 'number' ? innerWidth : 390;
  const [vp, setVp] = useState(() => ({ w: vw0, h: typeof innerHeight === 'number' ? innerHeight : 800 }));
  // 한 줄 글을 탭 한 번(글 상자 1~2줄: 폭에 맞춰 24~44자) 분량으로 쪼갬
  const cmax = chunkMax(vp.w);
  // 이어지는 해설 줄은 한 상자로 합쳐(줄바꿈) 한 번 탭으로 넘김. 너무 길면 상자를 나눔. 로그는 원래 줄 그대로.
  const nlines = narrLines(vp.h, vp.w);
  const nmax = narrMax(vp.w, nlines);
  const nper = narrPerLine(vp.w);
  const { lines, chunkCount } = useMemo(() => {
    const cnt: number[] = [];
    const flat = p.lines.flatMap((l, src) => {
      const parts = chunkText(l.who && l.who !== 'manager' ? stripSpeaker(l.text, l.name) : l.text, cmax);
      cnt[src] = parts.length;
      return parts.map((text) => ({ ...l, text, src }));
    });
    return { lines: mergeNarration(flat, nmax, nper, nlines), chunkCount: cnt };
  }, [p.lines, cmax, nmax, nper, nlines]);
  const cast = p.cast ?? [];
  const last = Math.max(0, lines.length - 1);
  const root = useRef<HTMLDivElement>(null);
  const [st, setSt] = useState(() => ({ idx: 0, n: typingOn() || !lines[0] ? 0 : graphemes(lines[0].text).length }));
  const [auto, setAuto] = useState(false);
  const [log, setLog] = useState(false);
  const [menu, setMenu] = useState(false);
  const [bigPx, setBigPx] = useState<string | null>(null); // 도트 폴더에 큰 일러스트(높이 600px↑)가 들어오면 부드럽게 맞춤
  const line = lines[st.idx];
  const chars = useMemo(() => graphemes(line?.text ?? ''), [line?.text]);
  const typing = st.n < chars.length;
  const atEnd = lines.length === 0 || (st.idx >= last && !typing);

  useEffect(() => { // 열릴 때 무대에 초점(키보드로 바로 넘김)
    root.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    // 휴대폰 글자판이 열리면 높이만 줄어듦 → 그대로 따르면 틀이 작아져 상반신이 사라짐. 글자 칸에 초점이 있는 동안 높이 줄어듦은 무시
    const typingNow = () => !!(document.activeElement as HTMLElement | null)?.matches?.('input, textarea, [contenteditable="true"]');
    const f = () => setVp((v) => (innerWidth === v.w && innerHeight < v.h && typingNow() ? v : { w: innerWidth, h: innerHeight }));
    // 글자판이 닫힌 뒤 실제 높이로 + iOS가 밀어 올린 화면을 처음 자리로
    const out = () => setTimeout(() => { f(); if (scrollX || scrollY) scrollTo(0, 0); }, 300);
    addEventListener('resize', f);
    document.addEventListener('focusout', out);
    return () => { removeEventListener('resize', f); document.removeEventListener('focusout', out); };
  }, []);
  useEffect(() => { // 타자: 30ms에 한 글자
    if (!typing) return;
    const t = setTimeout(() => setSt((s) => (s.idx === st.idx ? { ...s, n: typeNext(s.n, chars.length) } : s)), 30);
    return () => clearTimeout(t);
  }, [st.idx, st.n, typing, chars.length]);

  const go = () => { // 탭 · Enter · Space
    const step = tapStep(st.idx, last, typing);
    if (typing) { setSt({ idx: st.idx, n: chars.length }); return; }
    if (step.idx !== st.idx) {
      const next = lines[step.idx]!;
      setSt({ idx: step.idx, n: typingOn() ? 0 : graphemes(next.text).length });
    } else if (atEnd && p.onFinish && !fired.current) { fired.current = true; p.onFinish(); }
  };
  const fired = useRef(false); // 끝 누르기 한 번만
  const prevLen = useRef(lines.length);
  useEffect(() => { // 이어지는 글이 덧붙으면(탈퇴 대화의 답 뒤) 첫 새 줄로
    const before = prevLen.current;
    prevLen.current = lines.length;
    if (lines.length > before && before > 0 && st.idx >= before - 1) {
      const next = lines[before]!;
      setSt({ idx: before, n: typingOn() ? 0 : graphemes(next.text).length });
    }
  }, [lines.length]);
  const goRef = useRef(go);
  goRef.current = go;
  useEffect(() => { // 자동: 줄을 다 보인 1.6초 뒤 다음 줄. 마지막 줄(선택지)에서는 멈춤
    if (!auto || typing || st.idx >= last) return;
    const t = setTimeout(() => goRef.current(), 1600);
    return () => clearTimeout(t);
  }, [auto, typing, st.idx, last]);

  const skip = () => {
    if (p.onSkip) { p.onSkip(); return; }
    setSt({ idx: last, n: graphemes(lines[last]?.text ?? '').length });
  };
  const tap = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest(INTERACTIVE)) return;
    go();
  };
  const key = (e: KeyboardEvent) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target === root.current && !log) { e.preventDefault(); go(); }
  };
  useEffect(() => { // Esc: 메뉴 → 로그 순으로 닫음(초점이 어디 있든)
    if (!menu && !log) return;
    const f = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation(); e.preventDefault();
      if (menu) setMenu(false); else { setLog(false); root.current?.focus({ preventScroll: true }); }
    };
    document.addEventListener('keydown', f, true);
    return () => document.removeEventListener('keydown', f, true);
  }, [menu, log]);


  const who = line?.who ?? '';
  const castIds = cast.map((c) => c.id);
  const isMe = who === 'manager';
  const isNarr = !who;
  const plate = isMe ? L.me : who ? line?.name ?? '' : ''; // 해설(말하는 사람 없음)은 이름표 없음
  const mc = memberColor(who);
  const [shown, rest] = typeSplit(chars, st.n);
  // 로그: 지금 상자까지 나온 원래 줄. 아직 다 안 나온(쪼개진) 줄만 나온 만큼 보임
  const seen = new Map<number, string[]>();
  for (const u of lines.slice(0, st.idx + 1)) for (const q of u.parts) seen.set(q.src, [...(seen.get(q.src) ?? []), q.text]);
  const logItems = p.lines.slice(0, Math.max(0, ...seen.keys()) + (seen.size ? 1 : 0)).map((l, i) => ((seen.get(i)?.length ?? 0) < (chunkCount[i] ?? 0) ? { ...l, text: (seen.get(i) ?? []).join(' ') } : l));
  // 그림: 통그림 → 틀을 통그림으로 채움 / 배경 + 상반신(틀 밖으로) / 없으면 장면 그림 + 도트 전신
  const cgScene = vnImage(p.art, null)?.kind === 'cg';
  const sceneBust = !cgScene && lines.some((l) => !!l.who && l.who !== 'manager' && hasBust(l.who));
  const moodOf = (w: string): string | undefined => { for (let i = Math.min(st.idx, lines.length - 1); i >= 0; i--) if (lines[i]!.who === w) return lines[i]!.mood ?? guessMood(lines[i]!.text); return undefined; }; // 대본 기분이 먼저, 없으면 대사로 짐작
  const slots = pairSlots(lines, st.idx, (w) => hasBust(w));
  let sp = slots.front ?? ''; // 마지막으로 말한 사람(매니저 · 해설 줄은 그대로 둠)
  if (!sp && cast.length === 1 && hasBust(cast[0]!.id)) sp = cast[0]!.id; // 아직 아무도 말 안 했어도 무대에 한 명뿐이면 그 사람
  if (sp && !slots.L && !slots.R) slots.L = sp;
  const img = vnImage(p.art, sp || null, moodOf(sp));
  const bgOf = img?.kind === 'layer' ? img.bg : null;
  const sprites = !cgScene && !sceneBust;
  const hasChoices = atEnd && !!p.choices;
  const wide = vp.w >= 768;
  const reserved = 0; // 전체 화면 그림: 글 · 선택지는 그림 위에 얹음
  const anyPixel = false; // 도트 상반신도 얼굴 클로즈업(2026-12-13) — 예전 「틀 밖으로 정수 배율」 배치는 쓰지 않음
  const lay = vnLayout({ vw: vp.w, vh: vp.h, reserved, bust: sceneBust, pixel: anyPixel });
  const scale = spriteScale(lay.frameW, vp.h / 0.58 * 0.5, cast.length);
  const stage = isStagePlace(vnPlace(p.art));
  const modalCls = p.modal ? `modal ${p.modal === 'wide' ? 'wide' : p.modal === 'urgent' ? 'urgent' : ''}` : '';
  // 스탠딩 일러는 한 번에 한 명만(사용자 2026-12-13): 마지막으로 말한 사람, 없으면 먼저 선 사람 하나를 가운데에
  const one = (slots.front && (slots.L === slots.front || slots.R === slots.front) ? slots.front : slots.L || slots.R) || '';
  const oneB = one ? vnBust(one, moodOf(one)) : null;
  const figs = oneB ? [{ sl: 'L' as Slot, w: one, b: oneB, front: true, solo: true }] : [];
  const clockText = p.clock ?? p.chapter ?? '';
  const hasText = lines.length > 0;
  const shownText = line?.text.replace(/\n/g, ' ');

  const tl = p.chapter && p.chapter !== clockText ? p.chapter : '';
  return (
    <div ref={root} class={`${modalCls} vn ${lines.length ? '' : 'vn-nolines'} ${p.banner ? 'vn-has-banner' : ''} ${wide ? 'vn-wide' : ''} ${hasChoices ? 'vn-has-ch' : ''} ${clockText || tl ? 'vn-has-tl' : ''} ${tl && clockText ? 'vn-has-tl2' : ''} ${p.class ?? ''}`} role="dialog" aria-modal="true" aria-label={p.label} tabIndex={-1} onKeyDown={key} style={{ '--vn-out': '0px', '--vn-fw': `${wide ? Math.min(lay.frameW, 560) : lay.frameW}px` } as never} {...(p.attrs ?? {})}>
      <div class="vn-tap" onClick={tap}>
        <div class="vn-frame" data-compact={lay.compact ? '1' : undefined}>
          <div class="vn-frame-in">
            {img?.kind === 'cg' && <img class="vn-cg" src={portraitUrl(img.cg)} alt="" aria-hidden="true" />}
            {bgOf && wide && <img class="vn-cg vn-bgimg-blur" src={portraitUrl(bgOf)} alt="" aria-hidden="true" />}
            {bgOf && <img class={`vn-cg vn-bgimg ${wide ? 'is-fit' : ''}`} src={portraitUrl(bgOf)} alt="" aria-hidden="true" />}
            {(!img || (img.kind === 'layer' && !img.bg)) && <div class="vn-bg" style={p.bg ? { backgroundImage: `url("${portraitUrl(p.bg)}")` } : undefined} aria-hidden="true" />}
            <div class="vn-veil" aria-hidden="true" />
            {stage && (
              <div class="vn-fx" aria-hidden="true">
                <i class="vn-beam b1" /><i class="vn-beam b2" /><i class="vn-beam b3" />
                <i class="vn-spark s1" /><i class="vn-spark s2" /><i class="vn-spark s3" /><i class="vn-spark s4" /><i class="vn-spark s5" /><i class="vn-spark s6" />
              </div>
            )}
            {sprites && (
              <div class="vn-actors" aria-hidden="true">
                {cast.map((c, i) => {
                  const path = c.kind === 'member' ? bodyStillPath(c.id) : npcBodyPath(c.id);
                  if (!hasArt(path) && c.kind !== 'member') return null;
                  const on = who && who !== 'manager' && castIds.includes(who) ? c.id === who : false;
                  const cls = on ? 'on' : who && who !== 'manager' && castIds.includes(who) ? 'dim' : '';
                  return (
                    <div key={c.id} class={`vn-actor ${cls}`} style={{ left: `${((i + 1) * 100) / (cast.length + 1)}%` }}>
                      <div class="vn-sprite" style={{ transform: `scale(${scale})` }}>
                        <BodySprite still={path} scale={1} fallback={c.kind === 'member' ? <MemberFace id={c.id} size={64} /> : null} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          {sceneBust && !lay.compact && (
            <div class={`vn-figs ${anyPixel ? '' : 'il'}`} aria-hidden="true">
              {figs.map((f) => {
                const px = false && bigPx !== f.b.src; // 정수 배율 배치 안 씀(위 anyPixel)
                return <Bust key={f.b.src} sl={f.sl} front={f.front} solo={f.solo} src={f.b.src} pixel={f.b.pixel} px={!!px} k={lay.k} onBig={() => setBigPx(f.b.src)} />;
              })}
            </div>
          )}
          {hasChoices && <div class="vn-dim" aria-hidden="true" />}
          {hasText && <div class="vn-scrim" aria-hidden="true" />}
          <div class="vn-ui">
            {p.banner && <div class="vn-banner" data-vn-stop>{p.banner}</div>}
            {hasChoices ? <div class="vn-chwrap"><div class="vn-choices" data-vn-stop>{p.choices}</div></div> : <div class="vn-gap" />}
            {hasText && (
              <div class={`vn-box ${isNarr ? 'is-narr' : isMe ? 'is-me' : ''}`} style={mc ? ({ '--vn-c': mc.bg, '--vn-ink': mc.ink } as never) : undefined}>
                {plate && <span class="vn-plate">{line?.speakerphone && <><SignalIcon name="call-speaker" />스피커폰 · </>}{plate}</span>}
                <p class="vn-text" aria-hidden="true">{shown}<span class="vn-rest">{rest}</span></p>
                <p class="vn-sr" aria-live="polite">{shownText}</p>
                {st.idx < last && (
                  <button type="button" class={`vn-next fw-next ${typing ? '' : 'blink'}`} aria-label={FW.ui.next} onClick={() => go()}><span aria-hidden="true">▼</span></button>
                )}
                {st.idx >= last && p.onFinish && !hasChoices && (
                  <button type="button" class={`vn-next vn-end ${typing ? '' : 'blink'}`} data-vn-end aria-label={FW.ui.next} onClick={() => go()}><span aria-hidden="true">▼</span></button>
                )}
              </div>
            )}
          </div>
          <div class="vn-tl" data-vn-stop>
            {clockText && <span class="vn-clock"><i class="vn-clock-i" aria-hidden="true" />{clockText}</span>}
            {tl && <span class="vn-chip"><i class="vn-chip-i" aria-hidden="true" />{tl}</span>}
          </div>
          {p.controls !== false && lines.length > 0 && (
            <div class="vn-btns" data-vn-stop>
              <button type="button" class="vn-ctl vn-ico" aria-label={L.log} title={L.log} onClick={() => setLog(true)}>
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="1" fill="currentColor" /><circle cx="4.5" cy="12" r="1" fill="currentColor" /><circle cx="4.5" cy="18" r="1" fill="currentColor" /></svg>
              </button>
              <div class="vn-menuwrap">
                <button type="button" class="vn-ctl vn-ico vn-menu-btn" aria-label={L.menu} title={L.menu} aria-expanded={menu} onClick={() => setMenu(!menu)}>
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>
                </button>
                {menu && (
                  <div class="vn-menu" role="menu">
                    <button type="button" class={`vn-ctl vn-px ${auto ? 'on' : ''}`} role="menuitemcheckbox" aria-checked={auto} aria-pressed={auto} onClick={() => setAuto(!auto)}>{L.auto}</button>
                    <button type="button" class={`vn-ctl vn-px vn-skip ${p.skipClass ?? ''}`} role="menuitem" onClick={() => { setMenu(false); skip(); }}>{L.skip}</button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      {log && (
        <div class="vn-log" role="dialog" aria-modal="true" aria-label={L.logHead}>
          <div class="vn-log-head"><b>{L.logHead}</b><button type="button" class="vn-ctl vn-x" aria-label={L.close} onClick={() => { setLog(false); root.current?.focus({ preventScroll: true }); }}>✕</button></div>
          <ol class="vn-log-list">
            {logItems.map((l, i) => {
              const c = memberColor(l.who);
              return (
                <li key={i}><b class={`vn-log-who ${l.who === 'manager' ? 'me' : ''}`}><i class="vn-log-dot" style={c ? { background: c.bg } : undefined} aria-hidden="true" />{l.who === 'manager' ? L.me : l.name ?? ''}</b><span>{l.text}</span></li>
              );
            })}
          </ol>
        </div>
      )}
      {p.children}
    </div>
  );
}

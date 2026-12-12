// 비주얼 노벨 대화 화면(공통): 화면 전체를 덮는 장면 — 배경 그림 · 큰 전신 도트 · 아래 글 상자 · 탭해서 넘기기 · 타자 효과 · 로그 · 자동 · 건너뛰기.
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
import { graphemes, typingOn } from './typing';
import { vnImage } from './vn-art';
import { activeSpeaker, chunkMax, chunkText, spriteScale, stripSpeaker, tapStep, toneOf, typeNext, typeSplit, type VnLine } from './vn-logic';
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
  /** 마지막 줄을 다 보인 뒤 글 상자 위에 뜨는 선택지 칸 */
  choices?: ComponentChildren;
  /** 위 왼쪽 장(章) 이름표 글(예: DAY 1 · 출근 첫날) */
  chapter?: string;
  /** 이름표 밑 작은 안내 줄(급한 연락 알림 등) */
  banner?: ComponentChildren;
  /** false면 메뉴 · 로그 · SKIP을 모두 숨김(이름 입력처럼 넘기면 안 되는 곳) */
  controls?: boolean;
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
const INTERACTIVE = 'button, input, a, label, select, textarea, [data-vn-stop]';

export function VnStage(p: VnStageProps) {
  const vw0 = typeof innerWidth === 'number' ? innerWidth : 390;
  const [vp, setVp] = useState(() => ({ w: vw0, h: typeof innerHeight === 'number' ? innerHeight : 800 }));
  // 한 줄 글을 탭 한 번(글 상자 1~2줄: 폭에 맞춰 24~44자) 분량으로 쪼갬
  const cmax = chunkMax(vp.w);
  const flat = useMemo(() => p.lines.flatMap((l, src) => chunkText(l.who && l.who !== 'manager' ? stripSpeaker(l.text, l.name) : l.text, cmax).map((text) => ({ ...l, text, src }))), [p.lines, cmax]);
  const lines: (VnLine & { src: number })[] = flat;
  const cast = p.cast ?? [];
  const last = Math.max(0, lines.length - 1);
  const root = useRef<HTMLDivElement>(null);
  const [st, setSt] = useState(() => ({ idx: 0, n: typingOn() || !lines[0] ? 0 : graphemes(lines[0].text).length }));
  const [auto, setAuto] = useState(false);
  const [log, setLog] = useState(false);
  const [menu, setMenu] = useState(false);
  const [bigPx, setBigPx] = useState<string | null>(null); // 도트 폴더에 큰 일러스트(높이 600px↑)가 들어오면 부드럽게 맞춤
  const line = lines[st.idx] as (VnLine & { src: number }) | undefined;
  const chars = useMemo(() => graphemes(line?.text ?? ''), [line?.text]);
  const typing = st.n < chars.length;
  const atEnd = lines.length === 0 || (st.idx >= last && !typing);

  useEffect(() => { // 열릴 때 무대에 초점(키보드로 바로 넘김)
    root.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const f = () => setVp({ w: innerWidth, h: innerHeight });
    addEventListener('resize', f);
    return () => removeEventListener('resize', f);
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
    }
  };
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
  const active = activeSpeaker(lines, st.idx, castIds);
  const tone = toneOf(who, castIds);
  const isMe = who === 'manager';
  const plate = isMe ? L.me : who ? line?.name ?? '' : ''; // 해설(말하는 사람 없음)은 이름표 없음
  const [shown, rest] = typeSplit(chars, st.n);
  const scale = spriteScale(vp.w, vp.h, cast.length);
  const logItems = p.lines.slice(0, (line?.src ?? -1) + 1).map((l, i) => (i === line?.src ? { ...l, text: lines.filter((x) => x.src === i && lines.indexOf(x) <= st.idx).map((x) => x.text).join(' ') } : l));
  // 큰 그림: 통그림 → 배경 + 마지막으로 말한 사람 상반신(매니저 · 해설 줄은 그대로 둠) → 없으면 장면 그림 + 도트 전신
  let sp = ''; let spMood: string | undefined;
  for (let i = Math.min(st.idx, lines.length - 1); i >= 0; i--) { const w = lines[i]!.who; if (w && w !== 'manager') { sp = w; spMood = lines[i]!.mood; break; } }
  if (!sp && cast.length === 1) sp = cast[0]!.id; // 아직 아무도 말 안 했어도 무대에 한 명뿐이면 그 사람 상반신
  const img = vnImage(p.art, sp || null, spMood);
  const sprites = !(img && (img.kind === 'cg' || img.bust));
  const bustK = img?.kind === 'layer' && img.bust?.pixel && bigPx !== img.bust.src ? Math.max(1, Math.round((0.58 * vp.h) / 256)) : 0; // 도트 상반신 정수 배율
  const modalCls = p.modal ? `modal ${p.modal === 'wide' ? 'wide' : p.modal === 'urgent' ? 'urgent' : ''}` : '';

  return (
    <div ref={root} class={`${modalCls} vn ${lines.length ? '' : 'vn-nolines'} ${p.banner ? 'vn-has-banner' : ''} ${p.class ?? ''}`} role="dialog" aria-modal="true" aria-label={p.label} tabIndex={-1} onKeyDown={key} {...(p.attrs ?? {})}>
      <div class="vn-tap" onClick={tap}>
        <div class="vn-scene">
          {img?.kind === 'cg' && <img class="vn-cg" src={portraitUrl(img.cg)} alt="" aria-hidden="true" />}
          {img?.kind === 'layer' && img.bg && <img class="vn-cg vn-bgimg" src={portraitUrl(img.bg)} alt="" aria-hidden="true" />}
          {(!img || (img.kind === 'layer' && !img.bg)) && <div class="vn-bg" style={p.bg ? { backgroundImage: `url("${portraitUrl(p.bg)}")` } : undefined} aria-hidden="true" />}
          <div class="vn-veil" aria-hidden="true" />
        </div>
        <div class="vn-top" data-vn-stop>
          {p.chapter && <span class="vn-chip"><i class="vn-chip-i" aria-hidden="true" />{p.chapter}</span>}
          {p.controls !== false && (
            <button type="button" class="vn-ctl vn-menu-btn" aria-label={L.menu} aria-expanded={menu} onClick={() => setMenu(!menu)}>☰</button>
          )}
          {menu && p.controls !== false && (
            <div class="vn-menu" role="menu">
              <button type="button" class="vn-ctl" role="menuitem" onClick={() => { setMenu(false); setLog(true); }}>{L.log}</button>
              <button type="button" class={`vn-ctl ${auto ? 'on' : ''}`} role="menuitemcheckbox" aria-checked={auto} aria-pressed={auto} onClick={() => setAuto(!auto)}>{L.auto}</button>
            </div>
          )}
        </div>
        {p.banner && <div class="vn-banner" data-vn-stop>{p.banner}</div>}
        <div class="vn-stage">
          {img?.kind === 'layer' && img.bust && (img.bust.pixel
            ? (bustK ? <img key={img.bust.src} class="vn-bust vn-bust-px" src={portraitUrl(img.bust.src)} width={256 * bustK} height={256 * bustK} alt="" aria-hidden="true" onLoad={(e) => { if ((e.target as HTMLImageElement).naturalHeight >= 600) setBigPx(img.bust!.src); }} />
              : <img key={img.bust.src} class="vn-bust" src={portraitUrl(img.bust.src)} alt="" aria-hidden="true" />)
            : <img key={img.bust.src} class="vn-bust" src={portraitUrl(img.bust.src)} alt="" aria-hidden="true" />)}
          {sprites && (
            <div class="vn-actors" aria-hidden="true">
              {cast.map((c, i) => {
                const path = c.kind === 'member' ? bodyStillPath(c.id) : npcBodyPath(c.id);
                if (!hasArt(path) && c.kind !== 'member') return null;
                const cls = active ? (c.id === active ? 'on' : 'dim') : '';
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
          {atEnd && p.choices && <div class="vn-dim" aria-hidden="true" />}
          {atEnd && p.choices && <div class="vn-choices" data-vn-stop>{p.choices}</div>}
          {!(atEnd && p.choices) && p.controls !== false && lines.length > 0 && (
            <button type="button" class="vn-ctl vn-logb" aria-label={L.log} onClick={() => setLog(true)}>…</button>
          )}
        </div>
        {lines.length > 0 && (
          <div class={`vn-box ${tone === null ? 'tone-none' : `tone-${tone}`} ${isMe ? 'is-me' : ''} ${who ? '' : 'is-narr'}`}>
            {plate && <span class="vn-plate">{plate}</span>}
            <p class="vn-text" aria-hidden="true">{shown}<span class="vn-rest">{rest}</span></p>
            <p class="vn-sr" aria-live="polite">{line?.text}</p>
            {st.idx < last && (
              <button type="button" class={`vn-next fw-next ${typing ? '' : 'blink'}`} aria-label={FW.ui.next} onClick={() => go()}><span aria-hidden="true">▶</span></button>
            )}
          </div>
        )}
        <div class="vn-foot" data-vn-stop>
          {p.controls !== false && <button type="button" class={`vn-ctl vn-skip ${p.skipClass ?? ''}`} onClick={skip}>{L.skip}</button>}
        </div>
      </div>
      {log && (
        <div class="vn-log" role="dialog" aria-modal="true" aria-label={L.logHead}>
          <div class="vn-log-head"><b>{L.logHead}</b><button type="button" class="vn-ctl vn-x" aria-label={L.close} onClick={() => { setLog(false); root.current?.focus({ preventScroll: true }); }}>✕</button></div>
          <ol class="vn-log-list">
            {logItems.map((l, i) => (
              <li key={i}><b class={`vn-log-who ${l.who === 'manager' ? 'me' : ''}`}>{l.who === 'manager' ? L.me : l.name ?? ''}</b><span>{l.text}</span></li>
            ))}
          </ol>
        </div>
      )}
      {p.children}
    </div>
  );
}

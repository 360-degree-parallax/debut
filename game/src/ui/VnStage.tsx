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
import { FLOOR_PX, activeSpeaker, chunkText, frameSize, spriteScale, tapStep, toneOf, typeNext, typeSplit, type VnLine } from './vn-logic';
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
  banner?: ComponentChildren;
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
  // 한 줄 글을 탭 한 번(≤40자, 글 상자 1~2줄) 분량으로 쪼갬
  const flat = useMemo(() => p.lines.flatMap((l, src) => chunkText(l.text).map((text) => ({ ...l, text, src }))), [p.lines]);
  const lines: (VnLine & { src: number })[] = flat;
  const cast = p.cast ?? [];
  const last = Math.max(0, lines.length - 1);
  const root = useRef<HTMLDivElement>(null);
  const [st, setSt] = useState(() => ({ idx: 0, n: typingOn() || !lines[0] ? 0 : graphemes(lines[0].text).length }));
  const [auto, setAuto] = useState(false);
  const [log, setLog] = useState(false);
  const [vp, setVp] = useState(() => ({ w: innerWidth, h: innerHeight }));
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
    if (e.key === 'Escape' && log) { e.stopPropagation(); e.preventDefault(); setLog(false); root.current?.focus({ preventScroll: true }); return; }
    if ((e.key === 'Enter' || e.key === ' ') && e.target === root.current && !log) { e.preventDefault(); go(); }
  };

  const who = line?.who ?? '';
  const castIds = cast.map((c) => c.id);
  const active = activeSpeaker(lines, st.idx, castIds);
  const tone = toneOf(who, castIds);
  const isMe = who === 'manager';
  const plate = isMe ? L.me : line?.name ?? '';
  const [shown, rest] = typeSplit(chars, st.n);
  const scale = spriteScale(vp.w, vp.h, cast.length);
  const fr = frameSize(vp.w, vp.h);
  const logItems = p.lines.slice(0, (line?.src ?? -1) + 1).map((l, i) => (i === line?.src ? { ...l, text: lines.filter((x) => x.src === i && lines.indexOf(x) <= st.idx).map((x) => x.text).join(' ') } : l));
  // 큰 그림: 통그림 → 배경 + 마지막으로 말한 사람 상반신(매니저 · 해설 줄은 그대로 둠) → 없으면 장면 그림 + 도트 전신
  let sp = ''; let spMood: string | undefined;
  for (let i = Math.min(st.idx, lines.length - 1); i >= 0; i--) { const w = lines[i]!.who; if (w && w !== 'manager') { sp = w; spMood = lines[i]!.mood; break; } }
  const img = vnImage(p.art, sp || null, spMood);
  const sprites = !(img && (img.kind === 'cg' || img.bust));
  const modalCls = p.modal ? `modal ${p.modal === 'wide' ? 'wide' : p.modal === 'urgent' ? 'urgent' : ''}` : '';

  return (
    <div ref={root} class={`${modalCls} vn ${lines.length ? '' : 'vn-nolines'} ${p.class ?? ''}`} role="dialog" aria-modal="true" aria-label={p.label} tabIndex={-1} onKeyDown={key} {...(p.attrs ?? {})}>
      {p.banner && <div class="vn-banner" data-vn-stop>{p.banner}</div>}
      <div class="vn-tap" onClick={tap}>
        <div class="vn-frame" style={{ width: `${fr.w}px`, height: `${fr.h}px` }}>
          <div class="vn-scene">
            {img?.kind === 'cg' && <img class="vn-cg" src={portraitUrl(img.cg)} alt="" aria-hidden="true" />}
            {img?.kind === 'layer' && <img class="vn-cg vn-bgimg" src={portraitUrl(img.bg)} alt="" aria-hidden="true" />}
            {img?.kind === 'layer' && img.bust && <img key={img.bust} class="vn-bust" src={portraitUrl(img.bust)} alt="" aria-hidden="true" />}
            {!img && <div class="vn-bg" style={p.bg ? { backgroundImage: `url("${portraitUrl(p.bg)}")` } : undefined} aria-hidden="true" />}
            {sprites && (
              <div class="vn-actors" aria-hidden="true" style={{ bottom: `${FLOOR_PX}px` }}>
                {cast.map((c, i) => {
                  const path = c.kind === 'member' ? bodyStillPath(c.id) : npcBodyPath(c.id);
                  if (!hasArt(path) && c.kind !== 'member') return null;
                  const cls = active ? (c.id === active ? 'on' : 'dim') : '';
                  return (
                    <div key={c.id} class={`vn-actor ${cls}`} style={{ left: `${((i + 1) * 100) / (cast.length + 1)}%` }}>
                      <BodySprite still={path} scale={scale} fallback={c.kind === 'member' ? <MemberFace id={c.id} size={96} /> : null} />
                    </div>
                  );
                })}
              </div>
            )}
            <div class="vn-top" data-vn-stop>
              <div class="vn-ctls">
                <button type="button" class="vn-ctl" onClick={() => setLog(true)}>{L.log}</button>
                <button type="button" class={`vn-ctl ${auto ? 'on' : ''}`} aria-pressed={auto} onClick={() => setAuto(!auto)}>{L.auto}</button>
                {(p.onSkip || !atEnd) && <button type="button" class={`vn-ctl ${p.skipClass ?? ''}`} onClick={skip}>{L.skip}</button>}
              </div>
            </div>
            {lines.length > 0 && (
              <div class={`vn-box ${tone === null ? 'tone-none' : `tone-${tone}`} ${isMe ? 'is-me' : ''}`}>
                {plate && <span class="vn-plate">{plate}</span>}
                <p class="vn-text" aria-hidden="true">{shown}<span class="vn-rest">{rest}</span></p>
                <p class="vn-sr" aria-live="polite">{line?.text}</p>
                {st.idx < last && (
                  <button type="button" class={`vn-next fw-next ${typing ? '' : 'blink'}`} aria-label={FW.ui.next} onClick={() => go()}><span aria-hidden="true">▼</span></button>
                )}
              </div>
            )}
          </div>
        </div>
        <div class="vn-below" data-vn-stop>
          {atEnd && p.choices && <div class="vn-choices">{p.choices}</div>}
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

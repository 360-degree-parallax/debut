import { useEffect, useRef, useState } from 'preact/hooks';
import type { FirstChart } from '../core/activity';
import { prefersReduced } from './fx-core';
import { firstShowRenderer } from './first-show-render';
import { playJingle } from './jingle';
import type { JingleName } from './jingle-map';

const story = (id: string) => 'art/story/' + id + '.webp';
/** 사진 · 글꼴을 기다리는 최대 시간(ms). 그동안은 첫 장면을 멈춘 채 보여 줌. */
const WAIT_MS = 2500;
/** 기다리는 동안 그릴 시각(초): 첫 장면 페이드(0.55초)가 끝난 모습. 본 재생은 여기서 이어 감. */
const HOLD_T = 0.6;
const photos = {
  debut: [
    ...['home', 'w1-01', 'w1-10', 'w1-16', 'w1-09', 'w1-11', 'debut'].map(story),
    ...['T01', 'T02', 'T03', 'T20'].map((id) => 'first-takes/' + id + '.webp'),
  ],
  win: [story('monthly-great'), story('debut')],
};
const cues: Record<'debut' | 'win', [number, JingleName][]> = {
  debut: [
    [0, 'memory'],
    [7.32, 'debut-fanfare'],
  ],
  win: [
    [0, 'news'],
    [3.12, 'suspense'],
    [7.8, 'first-place'],
  ],
};

const FONT_TEXT =
  ' 데뷔 확정 첫 1위 첫 주 연습실 표승재 진태건 남도하 안준희 이번 후보 점수 집계 음원 앨범 방송 투표 총점 경쟁 팀 선두 최종 점 차 채널 오로라';
const cache = new Map<string, { images: HTMLImageElement[]; ready: Promise<unknown> }>();
/**
 * 첫 무대 · 첫 1위 연출의 사진과 글꼴을 미리 받아 둠(같은 종류는 한 번만). 데뷔가 가까워지면 fx-stage가 미리 부르고,
 * 연출이 열릴 때 다시 불러도 이미 받은 것을 씀 — 느린 망에서 연출 첫 몇 초가 검게 보이던 문제(2026-12-18 한 판 해 보기).
 */
export function preloadFirstShow(kind: 'debut' | 'win', name = ''): { images: HTMLImageElement[]; ready: Promise<unknown> } {
  const key = kind + '|' + name;
  const hit = cache.get(key) ?? cache.get(kind + '|');
  if (hit && (!name || cache.has(key))) return hit;
  const images = hit?.images ?? photos[kind].map((file) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = import.meta.env.BASE_URL + file;
    return img;
  });
  const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
  const ready = Promise.allSettled([
    ...images.map((img) => img.decode()),
    fonts?.load('700 36px "Noto Sans KR Variable"', name + FONT_TEXT),
    fonts?.load('500 20px "DM Mono"'),
    fonts?.load('700 30px "Space Grotesk Variable"'),
  ]);
  const out = { images, ready };
  cache.set(key, out);
  if (!cache.has(kind + '|')) cache.set(kind + '|', out);
  return out;
}

interface Props {
  kind: 'debut' | 'win';
  title: string;
  chart?: FirstChart;
  onEnd: () => void;
}

export function FirstShow({ kind, title, chart, onEnd }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const finish = useRef(onEnd);
  finish.current = onEnd;
  const [final, setFinal] = useState(() => prefersReduced() || (kind === 'win' && !chart));
  const [award, setAward] = useState(false);
  const label = (chart?.name ?? title) + (kind === 'win' ? ' 첫 1위' : ' 데뷔 확정');
  const advance = () => (final ? finish.current() : setFinal(true));
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d', { alpha: false });
    if (!ctx) {
      finish.current();
      return;
    }
    const audio = new AbortController();
    let trophyVisible = false;
    const duration = kind === 'win' ? 13 : 12;
    let frame = 0,
      timer = 0,
      index = 0;
    const { images, ready } = preloadFirstShow(kind, (chart?.name ?? title) + (chart?.rivals.map((r) => r.name).join('') ?? ''));
    const draw = firstShowRenderer(ctx, images, kind, chart?.name ?? title, chart);
    const close = () => finish.current();
    const timeout = new Promise<void>((resolve) => {
      timer = window.setTimeout(resolve, WAIT_MS);
    });
    // 기다리는 동안 검은 화면 대신 첫 장면(페이드가 끝난 모습)을 멈춘 채 그림 — 사진이 들어오는 대로 보임
    let waiting = true;
    const hold = () => {
      if (!waiting) return;
      try { draw(final ? duration : HOLD_T); } catch { /* 그리기 실패는 아래 본 재생에서 처리 */ }
      frame = requestAnimationFrame(hold);
    };
    hold();
    void Promise.race([ready, timeout]).then(() => {
      waiting = false;
      cancelAnimationFrame(frame);
      if (audio.signal.aborted) return;
      clearTimeout(timer);
      const start = performance.now() - HOLD_T * 1000; // 멈춰 둔 첫 장면에서 이어서
      const tick = (now: number) => {
        const t = final ? duration : Math.min(duration, (now - start) / 1000);
        try {
          if (!trophyVisible && kind === 'win' && t >= 7.8) {
            trophyVisible = true;
            setAward(true);
          }
          draw(t);
        } catch {
          close();
          return;
        }
        if (final) {
          timer = window.setTimeout(close, 4500);
          return;
        }
        if (t >= duration) {
          close();
          return;
        }
        const cue = cues[kind][index];
        if (cue && t >= cue[0]) {
          playJingle(cue[1], audio.signal);
          index++;
        }
        frame = requestAnimationFrame(tick);
      };
      tick(start);
    });
    const hide = () => {
      if (document.hidden) setFinal(true);
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      audio.abort();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [kind, title, chart, final]);

  return (
    <dialog
      ref={dialog}
      class="first-show"
      aria-label={label}
      style="position:fixed;inset:0;margin:auto;width:100%;height:100%;max-width:none;max-height:none;background:#08060f;color:white;padding:0;border:0;overflow:hidden;pointer-events:auto"
      onCancel={(e) => {
        e.preventDefault();
        advance();
      }}
      onClick={advance}
    >
      <canvas
        ref={canvas}
        width={1280}
        height={720}
        style="display:block;width:100%;height:100%;object-fit:contain"
        aria-label={label}
      />
      <button
        type="button"
        style={{
          position: 'absolute',
          right: award ? '40%' : 'max(10px,env(safe-area-inset-right))',
          bottom: award ? 'auto' : 'env(safe-area-inset-bottom,0px)',
          top: award ? 'max(4px,env(safe-area-inset-top))' : 'auto',
          minHeight: 44,
          padding: '0 8px',
          border: 'none',
          borderRadius: 16,
          background: '#100b238c',
          color: 'white',
          textShadow: '0 1px 4px black',
          font: '600 13px var(--font-ko)',
        }}
      >
        {final ? '닫기' : '건너뛰기'}
      </button>
    </dialog>
  );
}

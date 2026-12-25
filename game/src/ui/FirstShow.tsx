import { useEffect, useRef, useState } from 'preact/hooks';
import { prefersReduced } from './fx-core';
import { firstShowRenderer } from './first-show-render';
import { playCrowd } from './crowd';
import { playJingle } from './jingle';
import type { JingleName } from './jingle-map';
import { takeArt } from './new-art';
import { sceneArt } from './scene-art';

const story = (id: string) => sceneArt('art/story/' + id + '.webp');
const photos = [
  ...['home', 'w1-01', 'w1-10', 'w1-16', 'w1-09', 'w1-11', 'debut'].map(story),
  ...['T01', 'T02', 'T03', 'T20'].map(takeArt),
];
const cues: [number, JingleName][] = [
  [0, 'memory'],
  [7.32, 'debut-fanfare'],
];
const duration = 12;

interface Props {
  title: string;
  onEnd: () => void;
}

/** 데뷔 확정 연출. 음악방송 첫 1위는 StageDay의 「네 얼굴」이 맡음(DEC-333). */
export function FirstShow({ title, onEnd }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const finish = useRef(onEnd);
  finish.current = onEnd;
  const [final, setFinal] = useState(prefersReduced);
  const label = title + ' 데뷔 확정';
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
    let frame = 0,
      timer = 0,
      index = 0;
    const images = photos.map((file) => {
      const img = new Image();
      img.src = import.meta.env.BASE_URL + file;
      return img;
    });
    const draw = firstShowRenderer(ctx, images, title);
    const fonts = document.fonts;
    const ready = Promise.allSettled([
      ...images.map((img) => img.decode()),
      fonts.load(
        '700 36px "Noto Sans KR Variable"',
        label + ' 첫 주 연습실 표승재 진태건 남도하 안준희',
      ),
      fonts.load('500 20px "DM Mono"'),
      fonts.load('700 30px "Space Grotesk Variable"'),
    ]);
    const close = () => finish.current();
    const timeout = new Promise<void>((resolve) => {
      timer = window.setTimeout(resolve, 3000);
    });
    void Promise.race([ready, timeout]).then(() => {
      if (audio.signal.aborted) return;
      clearTimeout(timer);
      const start = performance.now();
      const tick = (now: number) => {
        const t = final ? duration : Math.min(duration, (now - start) / 1000);
        try {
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
        const cue = cues[index];
        if (cue && t >= cue[0]) {
          playJingle(cue[1], audio.signal);
          if (cue[1] === 'debut-fanfare') playCrowd('mid', audio.signal);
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
  }, [title, final]);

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
          right: 'max(10px,env(safe-area-inset-right))',
          bottom: 'env(safe-area-inset-bottom,0px)',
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

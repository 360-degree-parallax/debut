// 빈 화면 「채워진 모습 미리 보기」(DEC-233): 왼쪽에 채우는 방법 · 단추 하나, 오른쪽에 누를 수 없는 예시 그림.
import type { ComponentChildren } from 'preact';
import data from '../../data/empty-preview.json';
import { portraitUrl } from './Face';
import './empty-preview.css';

export type EmptyKind = 'saved' | 'road' | 'scene';
export const EMPTY = data;

const ICON: Record<EmptyKind, string> = {
  saved: 'M14 6h20v36l-10-8-10 8z',
  road: 'M11 9h26a5 5 0 0 1 5 5v22a5 5 0 0 1-5 5H11a5 5 0 0 1-5-5V14a5 5 0 0 1 5-5zM6 18h36M15 5v8M33 5v8M17 29l5 5 9-10',
  scene: 'M10 9h28a5 5 0 0 1 5 5v20a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5V14a5 5 0 0 1 5-5zM20 17v14l12-7z',
};
const pct = (v: number, all: number) => `${(v / all * 100).toFixed(3)}%`;

/** back이 있으면 화면 전체(제목 줄 포함, 아래 메뉴 숨김), 없으면 지금 화면의 내용 자리를 채움. */
export function EmptyPreview({ kind, go, back, extra }: { kind: EmptyKind; go: () => void; back?: () => void; extra?: ComponentChildren }) {
  const t = data[kind];
  const cards = data.art[kind] as { src: string; pos: string; box: number[]; tilt?: number; label?: string }[];
  return (
    <div class={'ep ep-' + kind + (back ? ' ep-full' : ' ep-in')} data-empty={kind} role={back ? 'dialog' : 'region'} aria-label={t.title} data-noswipe>
      <div class="ep-art" aria-hidden="true">
        {cards.map((c) => <div key={c.src} class="ep-card" style={{ left: pct(c.box[0]!, 993), top: pct(c.box[1]!, 459), width: pct(c.box[2]!, 993), height: pct(c.box[3]!, 459), transform: c.tilt ? `rotate(${c.tilt}deg)` : undefined }}>
          <img src={portraitUrl(c.src, c.box[2]! / 993)} style={{ objectPosition: c.pos }} alt="" loading="lazy" decoding="async" />
          {c.label && <b>{c.label}</b>}
        </div>)}
        {kind === 'road' && <svg viewBox="0 0 993 459" preserveAspectRatio="none"><path d="M420 440C520 440 560 220 700 230S880 330 1000 130" fill="none" vector-effect="non-scaling-stroke" /></svg>}
      </div>
      <div class="ep-veil" aria-hidden="true" />
      {back && <div class="ep-head">
        <button class="ep-back" type="button" aria-label={data.back} onClick={back}><i aria-hidden="true">‹</i>{t.title}</button>
        {extra}
      </div>}
      <p class="ep-tag">{data.tag}</p>
      <div class="ep-side">
        <span class="ep-icon" aria-hidden="true"><svg viewBox="0 0 48 48"><path d={ICON[kind]} /></svg></span>
        <h2>{t.head}</h2>
        <p class="ep-how">{t.how[0]}<br />{t.how[1]}</p>
        <button class="ep-go" type="button" data-empty-go onClick={go}>{t.go}</button>
      </div>
    </div>
  );
}

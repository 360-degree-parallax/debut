// 「대표에게 보고」(DEC-217) 화면 조각. 자리 · 크기는 승인 시안(993×459) 기준: --u = 시안의 1px.
import type { ComponentChildren, CSSProperties } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import ui from '../../data/report-ui.json';
import { moneyParts } from './num';
import { portraitUrl } from './Face';
import { CEO_HALF } from './ceo-art';

export const RT = ui.text;
export const RUI = ui;
export const u = (n: number) => `calc(var(--u) * ${n})`;
/** 시안 글자 크기. 작은 화면에서는 읽히는 크기(--rp-min) 아래로 줄이지 않음. */
export const fs = (n: number) => `max(calc(var(--u) * ${n}), var(--rp-min))`;
export const at = (x: number, y: number, w?: number, h?: number, r = 0): CSSProperties => ({
  left: u(x), top: u(y), ...(w === undefined ? {} : { width: u(w) }), ...(h === undefined ? {} : { height: u(h) }),
  ...(r ? { transform: `rotate(${r}deg)` } : {}),
});
export const img = (p: string) => `url("${new URL(portraitUrl(p), document.baseURI).href}")`;
/** 「+12만」 · 「월 231만」처럼 짧은 돈(만원 미만은 원). */
export const man = (v: number, sign = false) => { const p = moneyParts(v, sign); return p.sign + p.num + (p.unit === '만원' ? '만' : p.unit); };

/** 좁은 창(작은 가로 폰 · 게임 안쪽 720×406)은 자리를 따로 잡음. */
export function useSmall() {
  const read = () => typeof window !== 'undefined' && window.innerWidth < 900;
  const [v, set] = useState(read);
  useEffect(() => { const on = () => set(read()); window.addEventListener('resize', on); return () => window.removeEventListener('resize', on); }, []);
  return v;
}

/** 화면 한 장: 바탕(가득) + 시안 판(DEC-293: 1040×480, 좁으면 720×406). */
export function Screen({ bg, cls, label, design, children }: { bg?: ComponentChildren; cls: string; label: string; design?: [number, number]; children: ComponentChildren }) {
  const small = useSmall();
  const [w, h] = design ?? (small ? [720, 406] : [1040, 480]);
  return <section class={'rp-screen ' + cls} aria-label={label}>{bg}<div class="rp-stage" style={{ '--dw': w, '--dh': h } as CSSProperties}>{children}</div></section>;
}
export const Desk = () => <div class="rp-desk" style={{ backgroundImage: `linear-gradient(#24164ea0,#120c24d0),${img(ui.desk)}` }} />;
export const Office = () => <div class="rp-office" style={{ backgroundImage: `linear-gradient(0deg,#120c24 6%,#120c2400 56%),linear-gradient(90deg,#120c24d9 8%,#120c2466 36%,#120c2400 60%),linear-gradient(#1a0f3a8c,#1a0f3a8c),${img(ui.office)}` }} />;

/** 꼭지 사진 한 장의 표(DEC-293): 사람이 나오지 않는 물건 · 장소 그림만. */
export const topicPic = (kind: string, tone: string) => {
  const [src, pos] = (ui.art as unknown as Record<string, Record<string, [string, string]>>)[kind]![tone]!;
  return { src, pos };
};

/** 대표(새 그림 하나). 왼쪽 · 위 · 너비만 정하고 아래는 화면 밖으로 이어짐. */
export const Ceo = ({ x, y, w }: { x: number; y: number; w: number }) => <img class="rp-ceo" src={portraitUrl(CEO_HALF)} alt="대표" draggable={false} style={at(x, y, w)} />;

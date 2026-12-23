// 「대표에게 보고」(DEC-217) 화면 조각. 자리 · 크기는 승인 시안(993×459) 기준: --u = 시안의 1px.
import type { ComponentChildren, CSSProperties } from 'preact';
import ui from '../../data/report-ui.json';
import { moneyParts } from './num';
import { portraitUrl } from './Face';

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

/** 화면 한 장: 바탕(가득) + 시안 판(가운데 993×459). */
export function Screen({ bg, cls, label, children }: { bg?: ComponentChildren; cls: string; label: string; children: ComponentChildren }) {
  return <section class={'rp-screen ' + cls} aria-label={label}>{bg}<div class="rp-stage">{children}</div></section>;
}
export const Desk = () => <div class="rp-desk" style={{ backgroundImage: `linear-gradient(#120c24c4,#120c24dc),${img(ui.desk)}` }} />;

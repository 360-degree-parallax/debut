// 폰에서 가볍게(2026-12-14): 화면 코드를 고치지 않고 한곳에서 처리하는 것들. App.tsx가 한 번 불러옴.
//  1) 큰 그림(<img>)은 화면에 가까워질 때 받고(loading=lazy) 그리기는 뒤로(decoding=async) — preact vnode 훅이라 모든 화면에 적용.
//     도트 · 장면 배경 · 얼굴은 바로 보여야 하므로 큰 그림 폴더만. 이미 loading · decoding을 적은 곳은 그대로 둠.
//  2) 탭이 가려지면 루트에 `is-hidden`(CSS 애니메이션 멈춤), 데이터 절약이 켜져 있으면 `is-saver`(상시 도는 장식 애니메이션 끔). 모양은 src/fx/perf.css.
// 큰 Image() 미리 받기 캐시는 없음(Face.tsx · PreloadArt는 받는 동안만 잡고 놓음). 배경음은 bgm.ts가 스트리밍.
import { options, type VNode } from 'preact';
import '../fx/perf.css';

/** 지연 로딩 대상: 큰 그림이 모인 폴더(art-size.ts 작은 판 대상과 같은 계열 + studio). */
export const LAZY_SRC = /(^|\/)(activity-cards|first-takes|weekend|studio)\/[^?#]*\.webp(\?|#|$)/i;

/** <img> 속성에 loading · decoding 기본값을 채움(이미 있으면 그대로). 바꿀 것이 없으면 null. */
export function lazyProps(type: unknown, props: Record<string, unknown> | null | undefined): Record<string, string> | null {
  if (type !== 'img' || !props) return null;
  const src = props.src;
  if (typeof src !== 'string' || !LAZY_SRC.test(src)) return null;
  const add: Record<string, string> = {};
  if (props.loading == null) add.loading = 'lazy';
  if (props.decoding == null) add.decoding = 'async';
  return Object.keys(add).length ? add : null;
}

const prev = options.vnode;
options.vnode = (vnode: VNode) => {
  try {
    const add = lazyProps(vnode.type, vnode.props as Record<string, unknown>);
    if (add) Object.assign(vnode.props as object, add);
  } catch { /* 지연 로딩은 없어도 됨 */ }
  prev?.(vnode);
};

interface Conn extends EventTarget { saveData?: boolean }
const conn = (): Conn | undefined => { try { return (navigator as Navigator & { connection?: Conn }).connection; } catch { return undefined; } };
/** 데이터 절약 모드인가(브라우저가 알려 줄 때만). */
export const saveData = (): boolean => !!conn()?.saveData;

if (typeof document !== 'undefined') {
  const root = document.documentElement;
  const hid = () => root.classList.toggle('is-hidden', document.hidden);
  const sav = () => root.classList.toggle('is-saver', saveData());
  hid(); sav();
  document.addEventListener('visibilitychange', hid);
  try { conn()?.addEventListener('change', sav); } catch { /* 무시 */ }
}

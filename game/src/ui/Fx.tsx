// 선택지 효과 한 줄(DEC-099 D안). 글은 엔진(core/hint.ts)이 만들고 화면은 그리기만. 빈 글이면 안 그림. 모양은 style.css .fx.
export function Fx({ text }: { text: string | null | undefined }) {
  return text ? <span class="fx">{text}</span> : null;
}

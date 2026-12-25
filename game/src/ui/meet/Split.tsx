// 소리 모양 막대(시안 w12): 노래 줄 · 포스터 · 녹음 화면이 같이 씀.
/** 소리 모양 막대(시안 w12): 소리 파일이 없으면 흐린 모양만. */
export function Wave({ n = 70, seed, playing, lit = 0 }: { n?: number; seed: number; playing?: boolean; /** 0~1: 앞에서부터 밝힌 몫(DEC-219 노래 줄) */ lit?: number }) {
  return (
    <span class={'wave' + (playing ? ' on' : '')} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => <i key={i} class={i / n < lit ? 'lit' : undefined} style={{ height: Math.max(9, Math.abs(Math.sin(i * seed) * Math.sin(i * 1.73 + 0.7)) * 100) + '%', animationDelay: (i % 9) * -0.11 + 's' }} />)}
    </span>
  );
}

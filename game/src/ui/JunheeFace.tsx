import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { lipBeats, type Lip } from './face-motion';

// T20 neutral 원화의 128칸 격자. 앞머리 사이에 보이는 오른쪽 눈은 따로 그린다.
function Lids({ closed }: { closed: boolean }) {
  return <g>
    <path fill="#e5bdc8" d="M53 62h14v1h2v2H54v-2h-1zM82 66h8v2h-9v-1h1z"/>
    <path fill="#d3a5b4" d="M54 63h12v1h3v1H55zM82 67h8v1h-8z"/>
    {closed && <path fill="#e4b8c3" d="M54 64h16v2h-2v1H56v-1h-2zM81 67h9v2h-9z"/>}
    {closed
      ? <path fill="#623950" d="M53 64h2v1h3v1h8v-1h3v1h-2v1h-9v-1h-3v-1h-2zM81 68h3v1h4v-1h2v1h-2v1h-5v-1h-2z"/>
      : <path fill="#64384f" d="M53 63h3v1h10v1h3v1h-4v-1h-9v-1h-3zM81 67h8v1h-8z"/>}
  </g>;
}

function Lips({ lip }: {lip: Lip}) {
  if (lip === 'round') return <g>
    <path fill="#f1d2da" d="M58 84h11v2h9v4H64v-2h-6z"/>
    <path fill="#98546a" d="M65 86h7v1h1v2h-1v1h-6v-1h-2v-2h1z"/>
    <path fill="#603047" d="M65 87h7v1h-6z"/>
    <path fill="#df8796" d="M66 88h6v1h-6z"/>
  </g>;
  const wide = lip === 'open';
  return <g>
    <path fill="#9f576d" d={wide
      ? 'M59 84h3v1h4v1h10v2h-1v2h-2v1h-6v-1h-2v-1h-2v-2h-2v-2h-2z'
      : 'M59 84h3v1h4v1h10v1h-2v1h-2v1h-6v-1h-2v-1h-2v-1h-2z'}/>
    <path fill="#642d47" d={wide
      ? 'M63 86h3v1h9v1h-1v1h-2v1h-5v-1h-2v-1h-1v-1h-1z'
      : 'M64 86h2v1h8v1h-8v-1h-2z'}/>
    {wide && <><path fill="#ffe4e0" d="M64 86h2v1h8v1h-8v-1h-2z"/>
      <path fill="#dd8796" d="M67 89h6v1h-6z"/></>}
  </g>;
}

export function JunheeFace({ speech, line, budget, paused }: { paused: boolean; speech: string; line: number; budget: number }) {
  const spoken = useRef<number | null>(null);
  const [eye, setEye] = useState(0);
  const [lip, setLip] = useState<Lip>('rest');
  useLayoutEffect(() => {
    if (paused) { setEye(0); return; }
    let timer: ReturnType<typeof setTimeout>;
    const blink = (step: number) => {
      setEye([1,2,1,0][step]!);
      timer = step === 3 ? setTimeout(() => blink(0), 3000 + Math.random()*3000)
        : setTimeout(() => blink(step+1), step === 1 ? 85 : 48);
    };
    timer = setTimeout(() => blink(0), 3000 + Math.random()*3000);
    return () => clearTimeout(timer);
  }, [paused]);
  useLayoutEffect(() => {
    // 수첩을 닫거나 정지 설정을 풀어도 읽던 줄을 반복하지 않는다.
    if (paused || spoken.current === line) { setLip('rest'); return; }
    spoken.current = line;
    const beats = lipBeats(speech, budget);
    let timer: ReturnType<typeof setTimeout>;
    const play = (index: number) => {
      const beat = beats[index];
      setLip(beat?.lip ?? 'rest');
      if (beat) timer = setTimeout(() => play(index+1), beat.ms);
    };
    play(0);
    return () => clearTimeout(timer);
  }, [speech, line, budget, paused]);
  if (paused) return null;
  return <svg class="sl-face-detail" viewBox="0 0 128 128" shape-rendering="crispEdges"
    aria-hidden="true" data-eye={eye} data-lip={lip}>
    {eye > 0 && <Lids closed={eye === 2}/>}
    {lip !== 'rest' && <Lips lip={lip}/>}
  </svg>;
}

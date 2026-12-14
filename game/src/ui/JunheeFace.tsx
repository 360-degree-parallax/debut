import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { lipBeats, type Lip } from './face-motion';
// 놀람은 눈이 더 크게 열리고 입꼬리가 짧아서 기본 표정과 좌표를 공유하지 않는다.
function SurprisedFace({ eye, lip }: { eye: number; lip: Lip }) {
  const closed = eye === 2;
  return <>
    {eye > 0 && <g>
      <path fill="#e6bec9" d="M51 61h3v-1h13v1h2v3H54v-1h-3zM83 64h8v3H82v-1h1z"/>
      {closed && <path fill="#dfb4c0" d="M54 63h16v2h-2v1H56v-1h-2zM82 66h9v2H81v-1h1z"/>}
      <path fill="#60354d" d={closed
        ? 'M52 63h2v1h2v1h10v-1h3v1h-2v1H56v-1h-2v-1h-2zM81 67h3v1h5v-1h2v1h-2v1h-6v-1h-2z'
        : 'M52 62h3v1h11v1h3v1h-4v-1H55v-1h-3zM82 66h9v1h-9z'}/>
    </g>}
    {lip !== 'rest' && <g>
      <path fill="#9b5367" d={lip === 'open' ? 'M67 87h8v3h-1v1h-6v-1h-1z' : 'M68 87h6v3h-6z'}/>
      <path fill="#68334a" d={lip === 'round' ? 'M70 87h3v2h-3z' : 'M68 87h6v2h-6z'}/>
      <path fill="#dc8997" d="M69 89h4v1h-4z"/>
    </g>}
  </>;
}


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

export function JunheeFace({ speech, line, budget, paused, surprised }: { surprised: boolean; paused: boolean; speech: string; line: number; budget: number }) {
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
    {surprised ? <SurprisedFace eye={eye} lip={lip}/> : <>
      {eye > 0 && <Lids closed={eye === 2}/>}
      {lip !== 'rest' && <Lips lip={lip}/>}
    </>}
  </svg>;
}

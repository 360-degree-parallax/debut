import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { lipBeats, type Lip } from './face-motion';
import type { FaceRig } from './face-rigs';

// 같은 색을 크게 덮지 않도록 128칸 격자에서 세로 한 칸씩 쌓는다.
function strip(x: number, y: number, height = 1) {
  return height > 0 ? `M${x} ${y}h1v${height}h-1z` : '';
}
function PixelFace({ rig, eye, lip, speaking }: { rig: FaceRig; eye: number; lip: Lip; speaking: boolean }) {
  const boss = rig.id === 'ceo';
  const skin = boss ? '#cc876b' : rig.id === 'T03' ? '#f6c6bb' : '#efcfd7';
  const lid = boss ? '#b37159' : rig.id === 'T03' ? '#e5ae9f' : rig.id === 'T01' ? '#d9bbc8' : '#e4b5c1';
  let shadow = '', cover = '', lashes = '', seal = '', edge = '', inside = '', tongue = '';
  if (eye) for (const [x,y,w,h,dy] of rig.eyes) {
    for (let i = 0; i < w; i++) {
      const t = i / (w-1);
      const arc = 4*t*(1-t);
      const top = y + Math.round(dy*t);
      const bottom = top + Math.round(h*(.67+.33*arc));
      const lash = eye === 2 ? bottom-1 : top + Math.floor(h*.45);
      cover += strip(x+i, top, lash-top);
      shadow += strip(x+i, lash+1);
      lashes += strip(x+i, lash, i > 2 && i < w-3 && h > 4 && rig.id !== 'T01' ? 2 : 1);
    }
  }
  const [x,y,w,dy,bend,depth] = rig.mouth;
  // 입을 벌린 원화는 그 자체가 발화 프레임이다. 발화 후 같은 컷을 유지하는 동안에는 다시 열지 않는다.
  if (depth ? speaking && lip === 'rest' : lip !== 'rest') {
    for (let i = 0; i < w; i++) {
      const t = i / (w-1);
      const arc = 4*t*(1-t);
      const line = y + Math.round(dy*t + bend*arc);
      if (depth) {
        const start = line - Math.ceil(depth*.45) - 1;
        const bottom = boss && depth === 7 ? 74 : line + Math.ceil(depth*.6) + 1;
        seal += strip(x+i, start, bottom-start);
        shadow += strip(x+i,line+1);
        edge += strip(x+i, line);
      } else {
        const span = lip === 'round' ? .37 : .78;
        const height = lip === 'part' ? 1 : w < 11 || bend > 1 ? 2 : 3;
        const gap = Math.round(height * Math.min(1, Math.max(0, span - Math.abs(2*t-1)) * 3));
        edge += strip(x+i,line,gap+1);
        inside += strip(x+i,line,gap);
        if (gap > 1) tongue += strip(x+i,line+gap-1);
      }
    }
  }
  return <>
    {cover && <path fill={lid} d={cover}/>}
    {seal && <path fill={skin} d={seal}/>}
    {shadow && <path fill={boss ? '#9a5747' : '#bd7e8c'} opacity=".45" d={shadow}/>}
    {lashes && <path fill={boss ? '#492836' : '#573449'} d={lashes}/>}

    {edge && <path fill={boss ? '#733d34' : '#9c586e'} d={edge}/>}
    {inside && <path fill={boss ? '#46202a' : '#612d45'} d={inside}/>}
    {tongue && <path fill={boss ? '#b36056' : '#d98390'} d={tongue}/>}
  </>;
}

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

export function StandingFace({ speech, line, budget, paused, rig, surprised }: { rig?: FaceRig; surprised: boolean; paused: boolean; speech: string; line: number; budget: number }) {
  const hasSpoken = useRef(false);
  const spoken = useRef<number | null>(null);
  const [eye, setEye] = useState(0);
  const [lip, setLip] = useState<Lip>('rest');
  const blinkable = !rig || rig.eyes.length > 0;
  useLayoutEffect(() => {
    if (!blinkable || paused) { setEye(0); return; }
    let timer: ReturnType<typeof setTimeout>;
    const blink = (step: number) => {
      setEye([1,2,1,0][step]!);
      timer = step === 3 ? setTimeout(() => blink(0), 3000 + Math.random()*3000)
        : setTimeout(() => blink(step+1), step === 1 ? 85 : 48);
    };
    timer = setTimeout(() => blink(0), 3000 + Math.random()*3000);
    return () => clearTimeout(timer);
  }, [paused, blinkable]);
  useLayoutEffect(() => {
    // 수첩을 닫거나 정지 설정을 풀어도 읽던 줄을 반복하지 않는다.
    if (paused || spoken.current === line) { setLip('rest'); return; }
    spoken.current = line;
    const beats = lipBeats(speech, budget);
    if (beats.length) hasSpoken.current = true;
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
    {rig ? <PixelFace rig={rig} eye={eye} lip={lip} speaking={hasSpoken.current || /[\p{L}\p{N}]/u.test(speech)}/> : surprised ? <SurprisedFace eye={eye} lip={lip}/> : <>
      {eye > 0 && <Lids closed={eye === 2}/>}
      {lip !== 'rest' && <Lips lip={lip}/>}
    </>}
  </svg>;
}

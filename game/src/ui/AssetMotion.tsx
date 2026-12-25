import { portraitUrl } from './Face';
import { useStillArt } from './Illust';
import './asset-motion.css';
import { takeArt } from './new-art';

// 540×960 세로 원화 기준. 한 장에서 동시에 보이는 효과는 둘까지.
export const roomEffects: Record<string,string[]> = {
  'ilshin-office':['leaves','dust'], 'ilshin-office-night':['monitor'],
  'ilshin-stairs':['traffic'], 'ilshin-stairs-dusk':['dusk'],
  'practice-small':['sun'], 'practice-small-night':['tube'],
  'practice-room':['mirror'], 'recording-booth':['led'],
  'dorm-rooftop':['windows'], backstage:['stage'], cafe:['leaves'],
};
export function RoomLight({src}:{src:string}) {
  const room = src.split('/').pop()?.split('.')[0] ?? '';
  const effects = roomEffects[room];
  if (!effects) return null;
  return <svg class="art-fx" viewBox="0 0 540 960" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    {effects.map(effect=><g key={effect} class={'light-'+effect} fill="#ffe5a4">
      {effect==='leaves' && <g fill="#423227" transform={room==='cafe'?'translate(42,46)':'translate(0,0)'}>
        {[0,1,2,3,4,5,6,7,8].map(i=><path key={i} transform={`translate(${108+(i*71)%180},${502+(i*29)%110})`} d="M0 0h18v4h13v6H14V7H0zM34 12h16v4h10v6H38z"/>)}
      </g>}
      {effect==='dust' && Array.from({length:14},(_,i)=><rect key={i} x={32+i*113%240} y={234+i*83%280} width="3" height="3"/>)}
      {effect==='monitor' && <path fill="#addefc" d="M430 338h92v111h-92zM350 443h150l36 24H323z"/>}
      {effect==='traffic' && <path d="M0 350l115-72v388L0 736z"/>}
      {effect==='dusk' && <path fill="#ff905a" d="M0 0h157L0 373zM0 791l142-126h198L0 908z"/>}
      {effect==='sun' && <path d="M0 537l414 103 38 24L0 573zM0 599l278 76 17 14L0 620z"/>}
      {effect==='tube' && <rect x="132" y="56" width="261" height="19" fill="#d4fff5"/>}
      {effect==='mirror' && <path fill="#fff" d="M52 284h32L42 435H10zM93 284h7L58 435h-7z"/>}
      {effect==='led' && <path fill="#ff7044" d="M477 394h5v5h-5zM486 394h5v5h-5zM495 394h5v5h-5z"/>}
      {effect==='windows' && <path d="M46 323h9v8h-9zM180 357h7v6h-7zM319 317h8v7h-8z"/>}
      {effect==='stage' && <path fill="#edd5ff" d="M65 52h16l303 567H165z"/>}
    </g>)}
  </svg>;
}

export function Film({id,alt}:{id:string;alt:string}) {
  const still=useStillArt();
  return <div class="take-art">
    <img class="ft-film" src={portraitUrl(takeArt(id))} alt={alt}/>
    {!still && <div class={'art-fx take-'+id} aria-hidden="true"/>}
  </div>;
}

// 월말에만 대표의 한마디 아래에서 재생한다. 다음 줄이나 결과를 기다리게 하지 않는다.
export function MonthlyLights() {
  return <svg class="art-fx monthly-lights" viewBox="0 0 540 960" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <image href={portraitUrl('scene/portrait/monthly-stage.webp')} width="540" height="960" preserveAspectRatio="xMidYMid slice"/>
    {[98,213,334,453].map((x,i)=><g key={x} class="monthly-lamp" style={{animationDelay:i*145+'ms'}}>
      <rect x={[0,155,274,394][i]} y="0" width={[156,120,121,146][i]} height="960" fill="#0f0b16"/>
    </g>)}
  </svg>;
}

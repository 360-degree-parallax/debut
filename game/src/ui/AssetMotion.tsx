import { portraitUrl } from './Face';
import { useStillArt } from './Illust';
import './asset-motion.css';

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

// 256칸 원화에서 움직이는 부분만 별도로 그린다. 끝 프레임은 원화에 맞춘다.
export function ShotDetail({cut,src}:{cut:string;src:string}) {
  const phone = cut==='01-phone';
  const patch = (points:string, name:string) => <image href={portraitUrl(src)} width="256" height="256"
    class={name} style={{clipPath:'polygon('+points+')'}}/>;
  return <svg class="art-fx" viewBox="0 0 256 256" aria-hidden="true">
    {(phone || cut==='03-cafe') && <g class="shot-lid" transform={phone?'translate(114 92)':'translate(123 94)'}>
      <path fill="#bf7c64" d="M0 8l10-6 20-2 4 9-10 5H4z"/>
      <path fill="#502a39" d="M0 9h10V8h10V6h9V4h4v4h-5v2H17v2H4z"/>
    </g>}
    {phone && patch('3% 98%,10% 86%,23% 80%,29% 89%,32% 98%','shot-shoulder')}
    {cut==='03-cafe' && <path class="shot-gaze" fill="#573142" d="M136 97h8v9h-8z"/>}
    {cut==='02-door' && <>
      <path class="shot-paper" fill="#d6bda1" d="M34 137l40 36H32z"/>
      {patch('82% 45%,100% 39%,100% 59%,93% 52%,92% 49%,82% 49%','shot-point')}
    </>}
    {cut==='04-tape' && <g class="shot-peel">
      <path fill="#453033" d="M130 155l10 3 8-2 5 6-24 3z"/>
      <path class="shot-strip" fill="none" stroke="#ff9947" stroke-width="4" d="M141 160l-11-2-8-6"/>
      {patch('43% 52%,48% 52%,52% 57%,50% 61%,46% 61%,43% 57%','shot-hand')}
    </g>}
    {cut==='05-earbud' && <g class="shot-floor">
      <defs><linearGradient id="earbud-floor" x2="0" y2="1">
        <stop stop-color="#674e58"/><stop offset="1" stop-color="#836466"/>
      </linearGradient></defs>
      <path fill="url(#earbud-floor)" d="M46 111h71l58 20 23 25-14 28H45z"/>
      <path fill="#efb985" d="M58 190L183 135 225 152 136 191z"/>
      <path fill="#fac48d" d="M59 190L178 141 221 155 136 191z"/>
      <path fill="#563c47" opacity=".4" d="M45 157h160v3H45z"/>
      <path fill="#4c3344" class="bud-shadow" d="M59 162l70-27 65 21-28 17-95 8z"/>
      {patch('21% 61%,23% 53%,31% 44%,38% 44%,46% 55%,66% 59%,70% 63%,68% 70%,61% 70%,44% 67%,34% 72%,28% 71%,22% 67%','shot-bud')}
    </g>}
  </svg>;
}

export function Film({id,alt}:{id:string;alt:string}) {
  const still=useStillArt();
  return <div class="take-art">
    <img class="ft-film" src={portraitUrl('first-takes/'+id+'.webp')} alt={alt}/>
    {!still && <div class={'art-fx take-'+id} aria-hidden="true"/>}
  </div>;
}

// 월말에만 대표의 한마디 아래에서 재생한다. 다음 줄이나 결과를 기다리게 하지 않는다.
export function MonthlyLights() {
  return <svg class="art-fx monthly-lights" viewBox="0 0 540 960" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <image href={portraitUrl('scene/portrait/monthly-stage.webp')} width="540" height="960"/>
    {[98,213,334,453].map((x,i)=><g key={x} class="monthly-lamp" style={{animationDelay:i*145+'ms'}}>
      <rect x={[0,155,274,394][i]} y="0" width={[156,120,121,146][i]} height="960" fill="#0f0b16"/>
    </g>)}
  </svg>;
}

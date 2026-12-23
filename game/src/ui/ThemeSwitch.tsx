// 「나」 탭 기기 설정 칸: 타이핑 · 정지 그림 · 효과음 · 배경음. 기기 설정(localStorage), 게임 저장과 따로. (화면 테마는 흑백 하나라 고르기 없음)
import { useState } from 'preact/hooks';
import { bgmOn, bgmVol, setBgm, setBgmVol } from './bgm';
import { haptic, hapticOn, setHaptic } from './haptic';
import { play, setSfx, setSfxVol, sfxOn, sfxVol } from './sfx';
import { readTyping, saveTyping } from './typing';
import { readStillArt, saveStillArt } from './still-art';
import { readResultLines, saveResultLines } from './result-pref';
import aliasJson from '../../data/expression-alias.json';
import logUi from '../../data/script-log-ui.json';

const STILL_LABEL = (aliasJson as unknown as { ui: { stillArt: string } }).ui.stillArt; // 「(자리글)」 → Codex
const RESULT_LABEL = logUi.resultSetting; // 「(자리글)」 → Codex

export function ThemeSwitch({audio=true,showState=false,credits=true,onChange}:{audio?:boolean;showState?:boolean;credits?:boolean;onChange?:()=>void}) {
  const [typing, setTyping] = useState(() => readTyping());
  const [still, setStill] = useState(() => readStillArt());
  const [resultLine, setResultLine] = useState(() => readResultLines());
  const [sfx, setSfxState] = useState(() => sfxOn());
  const [vol, setVol] = useState(() => sfxVol());
  const [vib, setVib] = useState(() => hapticOn());
  const [bgm, setBgmState] = useState(() => bgmOn());
  const [bvol, setBvol] = useState(() => bgmVol());
  function control(label:string,on:boolean,change:(v:boolean)=>void,level?:number,adjust?:(v:number)=>void){
    const percent=Math.round((level??0)*100);
    return <div class="pref-line">
      <span>{label}</span>
      {adjust&&<>
        <input aria-label={label+' 크기'} type="range" min="0" max="100" step="5" value={percent} disabled={!on}
          onInput={e=>{adjust(Number(e.currentTarget.value)/100);onChange?.()}} onChange={()=>{if(label==='효과음')play('receive')}}/>
        <output>{percent}{showState ? '%' : ''}</output>
      </>}
      <button type="button" role="switch" aria-label={label} aria-checked={on} onClick={()=>{change(!on);onChange?.()}}>
        {showState && <span aria-hidden="true">{on ? '켜짐' : '꺼짐'}</span>}
      </button>
    </div>;
  }
  return audio?<>
    {control('효과음',sfx,v=>{setSfx(v);setSfxState(v);if(v)play('tap')},vol,v=>{setVol(v);setSfxVol(v)})}
    {control('배경음',bgm,v=>{setBgm(v);setBgmState(v)},bvol,v=>{setBvol(v);setBgmVol(v)})}
    {control('진동',vib,v=>{setHaptic(v);setVib(v);if(v)haptic('tok')})}
    {credits&&<MusicCredits/>}
  </>:<>
    {control('대화 타이핑 효과',typing,v=>{saveTyping(v);setTyping(v)})}
    {control(STILL_LABEL,still,v=>{saveStillArt(v);setStill(v)})}
    {control(RESULT_LABEL,resultLine,v=>{saveResultLines(v);setResultLine(v)})}
  </>;
}

export function MusicCredits() {
  return (
    <details class="music-credits" style={{display:'block',height:'auto',padding:'10px 0',lineHeight:1.6}}>
      <summary style={{cursor:'pointer'}}>음악 제작진과 라이선스</summary>
      <p>DEBUT 오리지널 음악</p>
      <p>Salamander Grand Piano V3 · Alexander Holm<br/>
        타이틀 · 무대 · 긴장 · 평가 곡의 <a href="https://freepats.zenvoid.org/Piano/acoustic-grand-piano.html" target="_blank" rel="noopener noreferrer">피아노 샘플</a>. 음높이와 음색을 조정해 믹싱했습니다.{' '}
        <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener noreferrer">CC BY 3.0</a>
      </p>
      <p>Upright Piano KW · Spanish Classical Guitar · Finger Bass YR · Electric Guitar FSBS · Synthesizer Percussion (FreePats) · VSCO 2 Community Edition (Versilian Studios)<br/>
        <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0 1.0</a>
      </p>
      <p>Salamander Grand Piano V2 · Alexander Holm<br/>
        <a href="https://tonejs.github.io/audio/salamander/" target="_blank" rel="noopener noreferrer">피아노 샘플</a>을 리샘플링하고 게임 음악에 믹싱했습니다.{' '}
        <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener noreferrer">CC BY 3.0</a>
      </p>
      <p>FluidR3 GM · Frank Wen and contributors<br/>
        Copyright © 2000–2002, 2008 Frank Wen ·{' '}
        <a href="https://opensource.org/license/mit" target="_blank" rel="noopener noreferrer">MIT License</a>
      </p>
    </details>
  );
}

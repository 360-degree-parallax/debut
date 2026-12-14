// 「나」 탭 기기 설정 칸: 타이핑 · 정지 그림 · 효과음 · 배경음. 기기 설정(localStorage), 게임 저장과 따로. (화면 테마는 흑백 하나라 고르기 없음)
import { useState } from 'preact/hooks';
import { ambiencePref, saveDataOn, setAmbienceOn } from './ambience';
import { bgmOn, bgmVol, setBgm, setBgmVol } from './bgm';
import { haptic, hapticOn, setHaptic } from './haptic';
import { play, setSfx, setSfxVol, sfxOn, sfxVol } from './sfx';
import { readTyping, saveTyping } from './typing';
import { readStillArt, saveStillArt } from './still-art';
import { readResultLines, saveResultLines } from './result-pref';
import aliasJson from '../../data/expression-alias.json';
import logUi from '../../data/script-log-ui.json';
import soundUi from '../../data/sound-ui.json';

const STILL_LABEL = (aliasJson as unknown as { ui: { stillArt: string } }).ui.stillArt; // 「(자리글)」 → Codex
const RESULT_LABEL = logUi.resultSetting; // 「(자리글)」 → Codex
const AMBIENCE_LABEL = soundUi.ambience; // 「(자리글)」 → Codex

export function ThemeSwitch() {
  const [typing, setTyping] = useState(() => readTyping());
  const [still, setStill] = useState(() => readStillArt());
  const [resultLine, setResultLine] = useState(() => readResultLines());
  const [sfx, setSfxState] = useState(() => sfxOn());
  const [vol, setVol] = useState(() => sfxVol());
  const [vib, setVib] = useState(() => hapticOn());
  const [bgm, setBgmState] = useState(() => bgmOn());
  const [bvol, setBvol] = useState(() => bgmVol());
  const [amb, setAmb] = useState(() => ambiencePref());
  const saver = saveDataOn(); // 데이터 절약이면 켜 두어도 환경음은 꺼짐
  return (
    <section class="themebox">
      <div class="theme-row" role="radiogroup" aria-label="대화 타이핑 효과">
        <span class="theme-label">대화 타이핑 효과</span>
        <div class="theme-seg">
          {([[true, '켜기'], [false, '끄기']] as const).map(([v, label]) => (
            <button key={label} role="radio" aria-checked={typing === v} class={typing === v ? 'on' : ''} onClick={() => { saveTyping(v); setTyping(v); }}>{label}</button>
          ))}
        </div>
      </div>
      <div class="theme-row" role="radiogroup" aria-label={STILL_LABEL}>
        <span class="theme-label">{STILL_LABEL}</span>
        <div class="theme-seg">
          {([[true, '켜기'], [false, '끄기']] as const).map(([v, label]) => (
            <button key={label} role="radio" aria-checked={still === v} class={still === v ? 'on' : ''} onClick={() => { saveStillArt(v); setStill(v); }}>{label}</button>
          ))}
        </div>
      </div>
      <div class="theme-row" role="radiogroup" aria-label={RESULT_LABEL}>
        <span class="theme-label">{RESULT_LABEL}</span>
        <div class="theme-seg">
          {([[true, '켜기'], [false, '끄기']] as const).map(([v, label]) => (
            <button key={label} role="radio" aria-checked={resultLine === v} class={resultLine === v ? 'on' : ''} onClick={() => { saveResultLines(v); setResultLine(v); }}>{label}</button>
          ))}
        </div>
      </div>
      <div class="theme-row" role="radiogroup" aria-label="효과음">
        <span class="theme-label">효과음</span>
        <div class="theme-seg">
          {([[true, '켜기'], [false, '끄기']] as const).map(([v, label]) => (
            <button key={label} role="radio" aria-checked={sfx === v} class={sfx === v ? 'on' : ''} onClick={() => { setSfx(v); setSfxState(v); if (v) play('tap'); }}>{label}</button>
          ))}
        </div>
      </div>
      <div class="theme-row">
        <label class="theme-label" for="sfx-vol">효과음 크기</label>
        <input id="sfx-vol" class="sfx-vol" type="range" min="0" max="100" step="5" value={Math.round(vol * 100)} disabled={!sfx} aria-valuetext={`${Math.round(vol * 100)}%`}
          onInput={(e) => { const v = Number((e.currentTarget as HTMLInputElement).value) / 100; setVol(v); setSfxVol(v); }}
          onChange={() => play('receive')} />
      </div>
      <div class="theme-row" role="radiogroup" aria-label="진동">
        <span class="theme-label">진동</span>
        <div class="theme-seg">
          {([[true, '켜기'], [false, '끄기']] as const).map(([v, label]) => (
            <button key={label} role="radio" aria-checked={vib === v} class={vib === v ? 'on' : ''} onClick={() => { setHaptic(v); setVib(v); if (v) haptic('tok'); }}>{label}</button>
          ))}
        </div>
      </div>
      <div class="theme-row" role="radiogroup" aria-label="배경음">
        <span class="theme-label">배경음</span>
        <div class="theme-seg">
          {([[true, '켜기'], [false, '끄기']] as const).map(([v, label]) => (
            <button key={label} role="radio" aria-checked={bgm === v} class={bgm === v ? 'on' : ''} onClick={() => { setBgm(v); setBgmState(v); }}>{label}</button>
          ))}
        </div>
      </div>
      <div class="theme-row">
        <label class="theme-label" for="bgm-vol">배경음 크기</label>
        <input id="bgm-vol" class="sfx-vol" type="range" min="0" max="100" step="5" value={Math.round(bvol * 100)} disabled={!bgm} aria-valuetext={`${Math.round(bvol * 100)}%`}
          onInput={(e) => { const v = Number((e.currentTarget as HTMLInputElement).value) / 100; setBvol(v); setBgmVol(v); }} />
      </div>
      <div class="theme-row" role="radiogroup" aria-label={AMBIENCE_LABEL}>
        <span class="theme-label">{AMBIENCE_LABEL}</span>
        <div class="theme-seg">
          {([[true, '켜기'], [false, '끄기']] as const).map(([v, label]) => (
            <button key={label} role="radio" aria-checked={amb === v} class={amb === v ? 'on' : ''} disabled={saver} onClick={() => { setAmbienceOn(v); setAmb(v); }}>{label}</button>
          ))}
        </div>
      </div>
      <p class="small muted">이 기기에만 적용된다. 게임 저장과는 따로.</p>
    </section>
  );
}

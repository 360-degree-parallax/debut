// 「나」 탭 화면 칸: 화면 테마 고르기(시스템 · 다크 · 라이트). 기기 설정(localStorage), 게임 저장과 따로.
import { useEffect, useState } from 'preact/hooks';
import { bgmOn, bgmVol, setBgm, setBgmVol } from './bgm';
import { play, setSfx, setSfxVol, sfxOn, sfxVol } from './sfx';
import { readTyping, saveTyping } from './typing';
import { readStillArt, saveStillArt } from './still-art';
import aliasJson from '../../data/expression-alias.json';
import { THEME_CHOICES, applyTheme, readTheme, saveTheme, watchSystemTheme, type ThemeChoice } from './theme';

const STILL_LABEL = (aliasJson as unknown as { ui: { stillArt: string } }).ui.stillArt; // 「(자리글)」 → Codex
const store = () => { try { return localStorage; } catch { return null; } };

export function ThemeSwitch() {
  const [choice, setChoice] = useState<ThemeChoice>(() => readTheme(store()));
  const [typing, setTyping] = useState(() => readTyping());
  const [still, setStill] = useState(() => readStillArt());
  const [sfx, setSfxState] = useState(() => sfxOn());
  const [vol, setVol] = useState(() => sfxVol());
  const [bgm, setBgmState] = useState(() => bgmOn());
  const [bvol, setBvol] = useState(() => bgmVol());
  useEffect(() => watchSystemTheme(() => readTheme(store())), []);
  const pick = (c: ThemeChoice) => { saveTheme(store(), c); applyTheme(c); setChoice(c); };
  return (
    <section class="themebox">
      <div class="theme-row" role="radiogroup" aria-label="화면 테마">
        <span class="theme-label">화면</span>
        <div class="theme-seg">
          {THEME_CHOICES.map(([c, label]) => (
            <button key={c} role="radio" aria-checked={choice === c} class={choice === c ? 'on' : ''} onClick={() => pick(c)}>{label}</button>
          ))}
        </div>
      </div>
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
      <p class="small muted">이 기기에만 적용된다. 게임 저장과는 따로.</p>
    </section>
  );
}

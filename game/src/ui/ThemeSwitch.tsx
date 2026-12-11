// 「나」 탭 화면 칸: 화면 테마 고르기(시스템 · 다크 · 라이트). 기기 설정(localStorage), 게임 저장과 따로.
import { useEffect, useState } from 'preact/hooks';
import { THEME_CHOICES, applyTheme, readTheme, saveTheme, watchSystemTheme, type ThemeChoice } from './theme';

const store = () => { try { return localStorage; } catch { return null; } };

export function ThemeSwitch() {
  const [choice, setChoice] = useState<ThemeChoice>(() => readTheme(store()));
  useEffect(() => watchSystemTheme(() => readTheme(store())), []);
  const pick = (c: ThemeChoice) => { saveTheme(store(), c); applyTheme(c); setChoice(c); };
  return (
    <section class="pane pane-me themebox">
      <div class="theme-row" role="radiogroup" aria-label="화면 테마">
        <span class="theme-label">화면</span>
        <div class="theme-seg">
          {THEME_CHOICES.map(([c, label]) => (
            <button key={c} role="radio" aria-checked={choice === c} class={choice === c ? 'on' : ''} onClick={() => pick(c)}>{label}</button>
          ))}
        </div>
      </div>
      <p class="small muted">이 기기에만 적용된다. 게임 저장과는 따로.</p>
    </section>
  );
}

// 「나」 탭 화면 칸: 화면 테마 고르기(시스템 · 다크 · 라이트). 기기 설정(localStorage), 게임 저장과 따로.
import { useEffect, useState } from 'preact/hooks';
import { readTyping, saveTyping } from './typing';
import { THEME_CHOICES, applyTheme, readTheme, saveTheme, watchSystemTheme, type ThemeChoice } from './theme';

const store = () => { try { return localStorage; } catch { return null; } };

export function ThemeSwitch() {
  const [choice, setChoice] = useState<ThemeChoice>(() => readTheme(store()));
  const [typing, setTyping] = useState(() => readTyping());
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
      <p class="small muted">이 기기에만 적용된다. 게임 저장과는 따로.</p>
    </section>
  );
}

// 이름 짓기 · 팀 이름 짓기 「태건의 휴대폰」(DEC-212): 한 부품의 두 상태. 왼쪽 묻는 멤버, 가운데 같은 휴대폰, 오른쪽 말과 주 버튼.
// 화면 전체를 덮어야 해서 대화 창 위 모달로 띄운다. 글자 규칙은 cleanName(매니저 이름은 저장 길이까지 보는 checkStartName).
import { memberImg, memberPath } from './member-art';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { cleanName } from '../core/naming';
import { given } from '../core/talk';
import { R } from '../game';
import { FEEDBACK_CHANNEL, signalFeedbackHost } from '../feedback-rail';
import memberColors from '../../data/member-colors.json';
import T from '../../data/name-phone.json';
import { bustArt, faceArt, PRACTICE_BG } from './new-art';
import { checkStartName, submitOnEnter } from './start-form';
import './name-phone.css';

const colors = memberColors.colors as Record<string, string>;
const DONE_MS = 300;
const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * 화면 자판이 떠서 보이는 높이가 줄었는지. 줄었으면 보이는 영역의 위치 · 높이를 게임 좌표로 돌려준다.
 * 터치 기기에서는 게임이 바깥 문서의 프레임 안에 있고(mobile-landscape) 자판은 바깥 문서의 visualViewport만 줄인다.
 */
function useKeyboard(): { top: number; height: number } | null {
  const [area, setArea] = useState<{ top: number; height: number } | null>(null);
  const host = () => { try { return window.parent.document ? window.parent : window; } catch { return window; } };
  useLayoutEffect(() => {
    const w = host(), vv = w.visualViewport;
    const read = () => {
      // 자판은 문서 높이를 두고 보이는 영역만 줄인다(interactive-widget=resizes-visual).
      const height = vv?.height ?? w.innerHeight;
      const frame = w === window ? null : window.frameElement;
      const scale = frame ? frame.getBoundingClientRect().width / window.innerWidth : 1;
      const next = height * (vv?.scale ?? 1) < w.innerHeight * 0.75 ? { top: (vv?.offsetTop ?? 0) / scale, height: height / scale } : null;
      setArea(a => (a?.top === next?.top && a?.height === next?.height ? a : next));
    };
    read();
    vv?.addEventListener('resize', read); vv?.addEventListener('scroll', read); w.addEventListener('resize', read);
    return () => { vv?.removeEventListener('resize', read); vv?.removeEventListener('scroll', read); w.removeEventListener('resize', read); };
  }, []);
  // 바깥 문서는 바뀌기 전 입력 칸 자리에 맞춰 프레임을 밀어 둔다. 다시 배치한 뒤 한 번 더 맞추게 한다.
  useEffect(() => { const w = host(); if (w !== window) w.dispatchEvent(new Event('resize')); }, [area?.height, area?.top]);
  return area;
}

export function NamePhone({ s, side, line, onSubmit }: {
  s: GameState; side: 'manager' | 'team';
  /** 원래 장면에서 읽은 묻는 말 */
  line: string;
  onSubmit: (name: string) => string | null;
}) {
  const team = side === 'team';
  const speaker = team ? 'T20' : 'T02';
  const C = team ? T.team : T.manager;
  const [raw, setRaw] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const kb = useKeyboard();
  // 글자를 치는 동안에는 바깥 화면의 「제보」 손잡이가 휴대폰 제목에 닿지 않게 숨김
  const typing = !!kb;
  useEffect(() => {
    if (!typing) return;
    signalFeedbackHost(FEEDBACK_CHANNEL.cover);
    return () => signalFeedbackHost(FEEDBACK_CHANNEL.uncover);
  }, [typing]);
  const ref = useRef<HTMLDialogElement>(null);
  const timer = useRef(0);
  useLayoutEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); d.focus(); return () => { d.close(); }; }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  const trimmed = raw.trim().replace(/\s+/g, ' ');
  const check = team ? cleanName(raw, R) : null;
  const field = team
    ? { name: check!.ok ? check!.name : '', length: [...trimmed].length, error: trimmed && !check!.ok ? check!.error : '' }
    : checkStartName(raw, R);
  const problem = field.error || error;
  const submit = () => {
    if (done || !field.name) return;
    setDone(true);
    const go = () => { const e = onSubmit(field.name); if (e) { setError(e); setDone(false); } };
    if (still()) go(); else timer.current = window.setTimeout(go, DONE_MS);
  };
  const mine = `${team ? s.manager.name : field.name} ${T.honorific}`.trim();
  const button = (
    <button type="button" class="primary np-go" disabled={!field.name || done} onPointerDown={e => e.preventDefault()} onClick={submit}>{C.confirm}</button>
  );
  const who = s.members.find(m => m.id === speaker);
  return (
    <dialog ref={ref} class="np t4-name" data-side={side} data-kb={kb ? '' : undefined} data-done={done ? '' : undefined} tabIndex={-1}
      aria-label={C.head} style={{ backgroundImage: `url(${PRACTICE_BG})`, ...(kb ? { top: kb.top + 'px', height: kb.height + 'px' } : {}) }}
      onCancel={e => e.preventDefault()} onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}>
      <img class="np-cut" {...memberImg(bustArt(speaker), 'talk')} alt="" draggable={false} />
      <div class="np-phone">
        <b class="np-head">{C.head}</b>
        {!team && <img class="np-photo" src="art/manager-id.png" alt="" draggable={false} />}
        <div class="np-row">
          <label class="np-field">
            <input value={raw} aria-label={C.label} placeholder={C.placeholder} maxLength={R.naming.maxLen * 2} autocomplete="off" enterkeyhint="done"
              aria-invalid={!!problem} aria-describedby="np-error"
              onInput={e => { setRaw(e.currentTarget.value); setError(null); }}
              onKeyDown={e => { if (submitOnEnter(e)) { e.preventDefault(); submit(); } }} />
            <small class="np-count">{field.length} / {R.naming.maxLen}</small>
          </label>
          {kb && button}
        </div>
        <p id="np-error" class="np-error" role="alert">{problem}</p>
        {!team && <p class="np-preview">{mine}</p>}
        {team && (
          <ul class="np-list">
            <li><img class="np-face me" src="art/manager-id.png" alt="" /><span>{mine}</span></li>
            {s.members.map(m => (
              <li key={m.id}><img class="np-face" src={memberPath(faceArt(m.id), true)} alt="" style={{ background: colors[m.id] ?? memberColors.neutral }} /><span>{given(m.name)}</span></li>
            ))}
          </ul>
        )}
      </div>
      <div class="np-side">
        <div class="np-say">
          <b style={{ color: colors[speaker] }}>{given(who?.name ?? '')}</b>
          <p>{line}</p>
        </div>
        {!kb && button}
      </div>
    </dialog>
  );
}

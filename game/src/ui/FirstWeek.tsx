// 첫 7일 대화형 튜토리얼 화면(DEC-100 · Codex 대본). 말풍선을 한 줄씩 보이고, 끝에서 기존 화면을 여는 버튼 하나.
// 어느 장면 · 분기는 core/firstweek.ts(fwPick)가 상태에서 고름. 여기는 그리고 「봤음」만 저장 — 난수 · 효과 없음, 버튼은 이동만.
// 대화 도중 새로고침하면 그 날 장면을 처음부터 다시 읽음(저장은 마지막 버튼 · 건너뛰기 때만).
import { useEffect, useState } from 'preact/hooks';
import { FW, fwPick, fwResolve, type FwTarget, type FwView } from '../core/firstweek';
import type { GameState } from '../core/model';
import { act, R } from '../game';
import { NpcFace, SceneArt, npcHas, sceneArtOf } from './Npc';
import './firstweek.css';

type Run = (f: (s: GameState) => unknown) => void;

export function FirstWeek({ s, run, go, view, modal }: { s: GameState; run: Run; go: (t: FwTarget) => void; view?: FwView | null; modal?: boolean }) {
  const v = view === undefined ? fwPick(s, R) : view;
  const [shown, setShown] = useState(1); // 보인 말풍선 수
  const key = v?.key ?? '';
  useEffect(() => { setShown(1); }, [key]);
  if (!v || v.modal !== !!modal) return null; // 보고서 앞 대화(modal)는 창에서만, 나머지는 오늘 화면 안에서만
  const last = shown >= v.lines.length;
  // 장면에 서는 사람: 이 장면 대사에 나오는 NPC(매니저 제외), 말하는 쪽 = 지금까지 보인 줄 중 마지막 NPC
  const cast = [...new Set(v.lines.map((l) => l.who).filter((w) => w !== 'manager'))];
  const active = [...v.lines.slice(0, shown)].reverse().find((l) => l.who !== 'manager')?.who;
  const done = () => run((x) => act.fw.seen(x, v.key));
  return (
    <section class={`fw ${v.modal ? 'fw-modal' : ''}`} aria-label={FW.ui.head} data-scene={v.scene} data-variant={v.variant}>
      {sceneArtOf(v.scene) && <SceneArt src={sceneArtOf(v.scene)!} cast={cast} active={active} />}
      <ol class="fw-log" aria-live="polite">
        {v.lines.slice(0, shown).map((l, i) => (
          <li key={i} class={`fw-b w-${l.who} ${l.who === 'manager' ? 'me' : ''} ${npcHas(l.who) ? 'has-face' : ''}`}>
            <NpcFace who={l.who} size={48} />
            <div class="fw-body">
              <span class="fw-who">{l.role}</span>
              <p>{l.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <ol class="choices fw-acts">
        {last
          ? v.actions.map((a) => (
              <li key={a.go + a.label}>
                <button class="choice k-go fw-go" onClick={() => { const t = fwResolve(s, R, a.go); done(); go(t); }}>
                  <span class="c-body"><span class="c-label">{a.label}{a.n > 0 && <em class="fw-n"> · {a.n}</em>}</span></span>
                </button>
              </li>
            ))
          : (
              <li>
                <button class="choice k-back fw-next" onClick={() => setShown(shown + 1)}>
                  <span class="c-body"><span class="c-label">{FW.ui.next}</span></span>
                </button>
              </li>
            )}
      </ol>
      <button class="link fw-skip" onClick={done}>{FW.ui.skip}</button>
    </section>
  );
}

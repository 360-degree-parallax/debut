// 첫 7일 대화형 튜토리얼 화면(DEC-100 · Codex 대본). 비주얼 노벨 화면(VnStage): 전신 도트 + 아래 글 상자, 탭해서 한 줄씩, 끝에서 기존 화면을 여는 버튼.
// 어느 장면 · 분기는 core/firstweek.ts(fwPick)가 상태에서 고름. 여기는 그리고 「봤음」만 저장 — 난수 · 효과 없음, 버튼은 이동만.
// 대화 도중 새로고침하면 그 날 장면을 처음부터 다시 읽음(저장은 마지막 버튼 · 건너뛰기 때만).
import { vnClock } from './vn-logic';
import { FW, fwPick, fwResolve, type FwTarget, type FwView } from '../core/firstweek';
import type { GameState } from '../core/model';
import { act, R } from '../game';
import { npcBodyHas, sceneArtOf } from './Npc';
import { VnStage, type VnCast } from './VnStage';
import './firstweek.css';

type Run = (f: (s: GameState) => unknown) => void;

export function FirstWeek({ s, run, go, view, modal }: { s: GameState; run: Run; go: (t: FwTarget) => void; view?: FwView | null; modal?: boolean }) {
  const v = view === undefined ? fwPick(s, R) : view;
  if (!v || v.modal !== !!modal) return null; // 보고서 앞 대화(modal)는 창에서만, 나머지는 오늘 화면 안에서만
  // 장면에 서는 사람: 이 장면 대사에 나오는 NPC(매니저 제외, 전신 그림이 있는 사람만)
  const cast: VnCast[] = [...new Set(v.lines.map((l) => l.who).filter((w) => w !== 'manager'))].filter(npcBodyHas).map((id) => ({ id, kind: 'npc' as const }));
  const done = () => run((x) => act.fw.seen(x, v.key));
  const scene = sceneArtOf(v.scene);
  return (
    <VnStage state={s}
      key={v.key}
      label={FW.ui.head}
      class={`fw ${v.modal ? 'fw-modal' : ''}`}
      attrs={{ 'data-scene': v.scene, 'data-variant': v.variant }}
      bg={scene}
      art={`scene/${v.scene}`}
      chapter={FW.ui.vn.chapterDay.replace('{n}', String(s.day + 1))}
      clock={vnClock(s)}
      cast={cast}
      lines={v.lines.map((l) => ({ who: l.who, name: l.role, text: l.text, mood: l.mood }))}
      onSkip={done}
      skipClass="fw-skip"
      choices={
        <ol class="choices fw-acts">
          {v.actions.map((a) => (
            <li key={a.go + a.label}>
              <button class="choice k-go fw-go" onClick={() => { const t = fwResolve(s, R, a.go); done(); go(t); }}>
                <span class="c-body"><span class="c-label">{a.label}{a.n > 0 && <em class="fw-n"> · {a.n}</em>}</span></span>
              </button>
            </li>
          ))}
        </ol>
      }
    />
  );
}
